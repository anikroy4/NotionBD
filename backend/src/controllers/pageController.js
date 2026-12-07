import { z } from 'zod';
import { Page } from '../models/Page.js';
import { Task } from '../models/Task.js';

const createPageSchema = z.object({
  title: z.string().trim().min(1).max(120).optional().default('Untitled'),
  icon: z.string().max(16).optional().default('📄'),
  accentColor: z.enum(['indigo', 'emerald', 'amber', 'rose', 'sky', 'slate']).optional().default('indigo'),
  cover: z.enum(['sand', 'mist', 'sage', 'rose', 'slate', 'ink']).nullable().optional().default(null),
  description: z.string().max(400).optional().default(''),
  defaultView: z.enum(['list', 'board', 'week', 'table']).optional().default('list'),
  isFavorite: z.boolean().optional().default(false),
});

const updatePageSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  icon: z.string().max(16).optional(),
  accentColor: z.enum(['indigo', 'emerald', 'amber', 'rose', 'sky', 'slate']).optional(),
  cover: z.enum(['sand', 'mist', 'sage', 'rose', 'slate', 'ink']).nullable().optional(),
  description: z.string().max(400).optional(),
  defaultView: z.enum(['list', 'board', 'week', 'table']).optional(),
  isFavorite: z.boolean().optional(),
  order: z.number().int().optional(),
});

export async function listPages(req, res, next) {
  try {
    const pages = await Page.find({ user: req.user._id, isArchived: false })
      .sort({ order: 1, createdAt: 1 })
      .lean();

    const counts = await Task.aggregate([
      { $match: { user: req.user._id, isTrashed: false, page: { $ne: null } } },
      {
        $group: {
          _id: '$page',
          total: { $sum: 1 },
          done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
        },
      },
    ]);

    const countMap = new Map(counts.map((c) => [c._id.toString(), { total: c.total, done: c.done }]));

    const enriched = pages.map((p) => {
      const stats = countMap.get(p._id.toString()) || { total: 0, done: 0 };
      return {
        ...p,
        id: p._id.toString(),
        taskCount: stats.total,
        doneCount: stats.done,
        openCount: stats.total - stats.done,
      };
    });

    res.json({ pages: enriched });
  } catch (err) {
    next(err);
  }
}

export async function createPage(req, res, next) {
  try {
    const data = createPageSchema.parse(req.body);
    const count = await Page.countDocuments({ user: req.user._id, isArchived: false });

    const page = await Page.create({
      ...data,
      user: req.user._id,
      order: count,
    });

    const obj = page.toObject();
    res.status(201).json({
      page: {
        ...obj,
        id: obj._id.toString(),
        taskCount: 0,
        doneCount: 0,
        openCount: 0,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updatePage(req, res, next) {
  try {
    const data = updatePageSchema.parse(req.body);
    const page = await Page.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id, isArchived: false },
      { $set: data },
      { new: true, runValidators: true }
    ).lean();

    if (!page) {
      return res.status(404).json({ message: 'Page not found' });
    }

    const [total, done] = await Promise.all([
      Task.countDocuments({ user: req.user._id, page: page._id, isTrashed: false }),
      Task.countDocuments({ user: req.user._id, page: page._id, isTrashed: false, status: 'done' }),
    ]);

    res.json({
      page: {
        ...page,
        id: page._id.toString(),
        taskCount: total,
        doneCount: done,
        openCount: total - done,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function deletePage(req, res, next) {
  try {
    const page = await Page.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!page) {
      return res.status(404).json({ message: 'Page not found' });
    }

    await Task.updateMany(
      { user: req.user._id, page: page._id, isTrashed: false },
      { $set: { page: null, isTrashed: true, trashedAt: new Date() } }
    );

    res.json({ message: 'Page deleted and its tasks moved to Trash', id: page._id.toString() });
  } catch (err) {
    next(err);
  }
}
