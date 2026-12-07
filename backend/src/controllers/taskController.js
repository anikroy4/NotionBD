import { z } from 'zod';
import { Page } from '../models/Page.js';
import { Task } from '../models/Task.js';
import {
  sendDailyDigestEmail,
  sendTaskReminderEmail,
} from '../services/mailer.js';

const dateField = z
  .string()
  .datetime({ offset: true })
  .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
  .nullable()
  .optional();

const subtaskInputSchema = z.object({
  title: z.string().trim().min(1, 'Subtask title cannot be empty').max(240),
  completed: z.boolean().optional().default(false),
});

const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(240),
  page: z.string().nullable().optional().default(null),
  icon: z.string().max(16).optional().default(''),
  notes: z.string().max(20000).optional().default(''),
  status: z.enum(['todo', 'in_progress', 'done']).optional().default('todo'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional().default('medium'),
  dueDate: dateField.default(null),
  estimateMinutes: z.number().int().min(0).max(1440).optional().default(0),
  tags: z.array(z.string().trim().min(1).max(28)).max(10).optional().default([]),
  subtasks: z.array(subtaskInputSchema).max(50).optional().default([]),
  isFavorite: z.boolean().optional().default(false),
});

const updateTaskSchema = z.object({
  title: z.string().trim().min(1).max(240).optional(),
  page: z.string().nullable().optional(),
  icon: z.string().max(16).optional(),
  notes: z.string().max(20000).optional(),
  status: z.enum(['todo', 'in_progress', 'done']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  dueDate: dateField,
  estimateMinutes: z.number().int().min(0).max(1440).optional(),
  timeSpentMinutes: z.number().int().min(0).max(100000).optional(),
  tags: z.array(z.string().trim().min(1).max(28)).max(10).optional(),
  subtasks: z
    .array(
      z.object({
        _id: z.string().optional(),
        id: z.string().optional(),
        title: z.string().trim().min(1).max(240),
        completed: z.boolean().default(false),
      })
    )
    .max(50)
    .optional(),
  isFavorite: z.boolean().optional(),
  order: z.number().int().optional(),
});

const reorderSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        order: z.number().int(),
        status: z.enum(['todo', 'in_progress', 'done']).optional(),
      })
    )
    .min(1),
});

const bulkUpdateSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(200),
  changes: z.object({
    status: z.enum(['todo', 'in_progress', 'done']).optional(),
    priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
    dueDate: dateField,
    page: z.string().nullable().optional(),
    isTrashed: z.boolean().optional(),
  }),
});

const focusSessionSchema = z.object({
  minutes: z.number().int().min(1).max(480),
  markDone: z.boolean().optional().default(false),
});

function serializeTask(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    ...obj,
    id: obj._id.toString(),
    page: obj.page ? obj.page.toString() : null,
    estimateMinutes: obj.estimateMinutes || 0,
    timeSpentMinutes: obj.timeSpentMinutes || 0,
    subtasks: (obj.subtasks || []).map((st) => ({
      id: st._id.toString(),
      title: st.title,
      completed: st.completed,
    })),
  };
}

function parseDueDate(value) {
  if (value === null) return null;
  if (value === undefined) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T12:00:00.000Z`);
  }
  return new Date(value);
}

export async function listTasks(req, res, next) {
  try {
    const { view, page, status, priority, tag, search, includeTrashed } = req.query;
    const filter = { user: req.user._id };

    if (view === 'trash') {
      filter.isTrashed = true;
    } else if (includeTrashed !== 'true') {
      filter.isTrashed = false;
    }

    if (page === 'inbox' || view === 'inbox') {
      filter.page = null;
    } else if (page && page !== 'all') {
      filter.page = page;
    }

    if (view === 'favorites') {
      filter.isFavorite = true;
    }

    if (view === 'today') {
      const endOfToday = new Date();
      endOfToday.setHours(23, 59, 59, 999);
      filter.dueDate = { $ne: null, $lte: endOfToday };
      filter.status = { $ne: 'done' };
    }

    if (view === 'upcoming') {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      filter.dueDate = { $gte: startOfToday };
      filter.status = { $ne: 'done' };
    }

    if (status && ['todo', 'in_progress', 'done'].includes(status)) {
      filter.status = status;
    }

    if (priority && ['low', 'medium', 'high', 'urgent'].includes(priority)) {
      filter.priority = priority;
    }

    if (tag) {
      filter.tags = tag;
    }

    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { notes: regex }, { tags: regex }];
    }

    const tasks = await Task.find(filter)
      .sort({ order: 1, createdAt: -1 })
      .lean();

    res.json({ tasks: tasks.map(serializeTask) });
  } catch (err) {
    next(err);
  }
}

export async function getTask(req, res, next) {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id }).lean();
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    res.json({ task: serializeTask(task) });
  } catch (err) {
    next(err);
  }
}

export async function createTask(req, res, next) {
  try {
    const data = createTaskSchema.parse(req.body);

    let pageId = null;
    if (data.page) {
      const ownedPage = await Page.findOne({
        _id: data.page,
        user: req.user._id,
        isArchived: false,
      });
      if (!ownedPage) {
        return res.status(404).json({ message: 'Target page not found' });
      }
      pageId = ownedPage._id;
    }

    const count = await Task.countDocuments({
      user: req.user._id,
      page: pageId,
      status: data.status,
      isTrashed: false,
    });

    const task = await Task.create({
      user: req.user._id,
      page: pageId,
      title: data.title,
      icon: data.icon,
      notes: data.notes,
      status: data.status,
      priority: data.priority,
      dueDate: parseDueDate(data.dueDate),
      estimateMinutes: data.estimateMinutes,
      tags: [...new Set(data.tags.map((t) => t.toLowerCase()))],
      subtasks: data.subtasks,
      isFavorite: data.isFavorite,
      order: count,
      completedAt: data.status === 'done' ? new Date() : null,
    });

    res.status(201).json({ task: serializeTask(task) });
  } catch (err) {
    next(err);
  }
}

export async function updateTask(req, res, next) {
  try {
    const data = updateTaskSchema.parse(req.body);
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (data.page !== undefined) {
      if (data.page === null) {
        task.page = null;
      } else {
        const ownedPage = await Page.findOne({
          _id: data.page,
          user: req.user._id,
          isArchived: false,
        });
        if (!ownedPage) {
          return res.status(404).json({ message: 'Target page not found' });
        }
        task.page = ownedPage._id;
      }
    }

    if (data.title !== undefined) task.title = data.title;
    if (data.icon !== undefined) task.icon = data.icon;
    if (data.notes !== undefined) task.notes = data.notes;
    if (data.priority !== undefined) task.priority = data.priority;
    if (data.isFavorite !== undefined) task.isFavorite = data.isFavorite;
    if (data.order !== undefined) task.order = data.order;
    if (data.dueDate !== undefined) task.dueDate = parseDueDate(data.dueDate);
    if (data.estimateMinutes !== undefined) task.estimateMinutes = data.estimateMinutes;
    if (data.timeSpentMinutes !== undefined) task.timeSpentMinutes = data.timeSpentMinutes;
    if (data.tags !== undefined) {
      task.tags = [...new Set(data.tags.map((t) => t.toLowerCase()))];
    }
    if (data.subtasks !== undefined) {
      task.subtasks = data.subtasks.map((st) => ({
        ...(st._id || st.id ? { _id: st._id || st.id } : {}),
        title: st.title,
        completed: Boolean(st.completed),
      }));
    }
    if (data.status !== undefined) {
      task.status = data.status;
      task.completedAt = data.status === 'done' ? task.completedAt || new Date() : null;
    }

    await task.save();
    res.json({ task: serializeTask(task) });
  } catch (err) {
    next(err);
  }
}

export async function bulkUpdateTasks(req, res, next) {
  try {
    const { ids, changes } = bulkUpdateSchema.parse(req.body);
    const patch = {};

    if (changes.status !== undefined) {
      patch.status = changes.status;
      patch.completedAt = changes.status === 'done' ? new Date() : null;
    }
    if (changes.priority !== undefined) patch.priority = changes.priority;
    if (changes.dueDate !== undefined) patch.dueDate = parseDueDate(changes.dueDate);
    if (changes.isTrashed !== undefined) {
      patch.isTrashed = changes.isTrashed;
      patch.trashedAt = changes.isTrashed ? new Date() : null;
    }
    if (changes.page !== undefined) {
      if (changes.page === null) {
        patch.page = null;
      } else {
        const ownedPage = await Page.findOne({
          _id: changes.page,
          user: req.user._id,
          isArchived: false,
        });
        if (!ownedPage) return res.status(404).json({ message: 'Target page not found' });
        patch.page = ownedPage._id;
      }
    }

    await Task.updateMany(
      { _id: { $in: ids }, user: req.user._id },
      { $set: patch }
    );

    const updated = await Task.find({ _id: { $in: ids }, user: req.user._id }).lean();
    res.json({
      tasks: updated.map(serializeTask),
      updatedCount: updated.length,
    });
  } catch (err) {
    next(err);
  }
}

export async function duplicateTask(req, res, next) {
  try {
    const original = await Task.findOne({
      _id: req.params.id,
      user: req.user._id,
      isTrashed: false,
    }).lean();

    if (!original) return res.status(404).json({ message: 'Task not found' });

    const copy = await Task.create({
      user: req.user._id,
      page: original.page,
      title: `${original.title} (copy)`.slice(0, 240),
      icon: original.icon,
      notes: original.notes,
      status: 'todo',
      priority: original.priority,
      dueDate: original.dueDate,
      estimateMinutes: original.estimateMinutes || 0,
      timeSpentMinutes: 0,
      tags: original.tags || [],
      subtasks: (original.subtasks || []).map((s) => ({
        title: s.title,
        completed: false,
      })),
      isFavorite: false,
      order: (original.order ?? 0) + 1,
    });

    res.status(201).json({ task: serializeTask(copy), message: 'Task duplicated' });
  } catch (err) {
    next(err);
  }
}

export async function logFocusSession(req, res, next) {
  try {
    const { minutes, markDone } = focusSessionSchema.parse(req.body);
    const task = await Task.findOne({
      _id: req.params.id,
      user: req.user._id,
      isTrashed: false,
    });
    if (!task) return res.status(404).json({ message: 'Task not found' });

    task.timeSpentMinutes = (task.timeSpentMinutes || 0) + minutes;
    if (markDone) {
      task.status = 'done';
      task.completedAt = new Date();
    }
    await task.save();

    res.json({
      task: serializeTask(task),
      message: `Logged ${minutes}m focus session`,
    });
  } catch (err) {
    next(err);
  }
}

export async function reorderTasks(req, res, next) {
  try {
    const { items } = reorderSchema.parse(req.body);

    const ops = items.map((item) => {
      const update = { order: item.order };
      if (item.status) {
        update.status = item.status;
        update.completedAt = item.status === 'done' ? new Date() : null;
      }
      return {
        updateOne: {
          filter: { _id: item.id, user: req.user._id },
          update: { $set: update },
        },
      };
    });

    await Task.bulkWrite(ops);
    res.json({ message: 'Task order updated' });
  } catch (err) {
    next(err);
  }
}

export async function addSubtask(req, res, next) {
  try {
    const data = subtaskInputSchema.parse(req.body);
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found' });

    task.subtasks.push({ title: data.title, completed: data.completed });
    await task.save();

    res.status(201).json({ task: serializeTask(task) });
  } catch (err) {
    next(err);
  }
}

export async function updateSubtask(req, res, next) {
  try {
    const data = z
      .object({
        title: z.string().trim().min(1).max(240).optional(),
        completed: z.boolean().optional(),
      })
      .parse(req.body);

    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const sub = task.subtasks.id(req.params.subId);
    if (!sub) return res.status(404).json({ message: 'Subtask not found' });

    if (data.title !== undefined) sub.title = data.title;
    if (data.completed !== undefined) sub.completed = data.completed;

    await task.save();
    res.json({ task: serializeTask(task) });
  } catch (err) {
    next(err);
  }
}

export async function deleteSubtask(req, res, next) {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const sub = task.subtasks.id(req.params.subId);
    if (!sub) return res.status(404).json({ message: 'Subtask not found' });

    sub.deleteOne();
    await task.save();
    res.json({ task: serializeTask(task) });
  } catch (err) {
    next(err);
  }
}

export async function trashTask(req, res, next) {
  try {
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: { isTrashed: true, trashedAt: new Date() } },
      { new: true }
    );
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ task: serializeTask(task), message: 'Moved to Trash' });
  } catch (err) {
    next(err);
  }
}

export async function restoreTask(req, res, next) {
  try {
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: { isTrashed: false, trashedAt: null } },
      { new: true }
    );
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ task: serializeTask(task), message: 'Task restored' });
  } catch (err) {
    next(err);
  }
}

export async function deleteTaskPermanently(req, res, next) {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ id: task._id.toString(), message: 'Task permanently deleted' });
  } catch (err) {
    next(err);
  }
}

export async function emptyTrash(req, res, next) {
  try {
    const result = await Task.deleteMany({ user: req.user._id, isTrashed: true });
    res.json({
      deletedCount: result.deletedCount,
      message: `Cleared ${result.deletedCount} item(s) from Trash`,
    });
  } catch (err) {
    next(err);
  }
}

export async function sendTaskReminder(req, res, next) {
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      user: req.user._id,
      isTrashed: false,
    });
    if (!task) return res.status(404).json({ message: 'Task not found' });

    let pageTitle = 'Inbox';
    if (task.page) {
      const page = await Page.findById(task.page).lean();
      if (page) pageTitle = `${page.icon} ${page.title}`.trim();
    }

    const mailResult = await sendTaskReminderEmail({
      user: req.user,
      task,
      pageTitle,
    });

    task.reminderSentAt = new Date();
    await task.save();

    res.json({
      message: `Reminder email sent to ${req.user.email}`,
      task: serializeTask(task),
      emailPreviewUrl: mailResult.previewUrl,
      mailMode: mailResult.mode,
    });
  } catch (err) {
    next(err);
  }
}

export async function sendDailyDigest(req, res, next) {
  try {
    const openTasks = await Task.find({
      user: req.user._id,
      isTrashed: false,
      status: { $ne: 'done' },
      dueDate: { $ne: null },
    })
      .sort({ dueDate: 1 })
      .lean();

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const overdueTasks = openTasks.filter((t) => new Date(t.dueDate) < startOfToday);
    const todayTasks = openTasks.filter(
      (t) => new Date(t.dueDate) >= startOfToday && new Date(t.dueDate) <= endOfToday
    );
    const upcomingTasks = openTasks.filter((t) => new Date(t.dueDate) > endOfToday);

    const mailResult = await sendDailyDigestEmail({
      user: req.user,
      overdueTasks,
      todayTasks,
      upcomingTasks,
    });

    res.json({
      message: `Daily focus digest sent to ${req.user.email}`,
      counts: {
        overdue: overdueTasks.length,
        today: todayTasks.length,
        upcoming: upcomingTasks.length,
      },
      emailPreviewUrl: mailResult.previewUrl,
      mailMode: mailResult.mode,
    });
  } catch (err) {
    next(err);
  }
}
