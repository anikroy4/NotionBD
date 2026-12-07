import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Calendar, Clock, Copy, Mail, Play, Plus, Trash2 } from 'lucide-react';
import NotionCheckbox from '../ui/NotionCheckbox';
import {
  createTask,
  duplicateTask,
  optimisticUpdateTask,
  sendTaskReminder,
  trashTask,
  updateTask,
} from '../../store/slices/tasksSlice';
import { addToast, openTaskDrawer, startFocusTimer } from '../../store/slices/uiSlice';
import {
  formatDueDate,
  formatMinutes,
  PRIORITY_META,
  PRIORITY_ORDER,
  STATUS_META,
  STATUS_ORDER,
} from '../../lib/constants';

export default function TaskTableView({
  tasks,
  caption = 'Workspace tasks database',
  defaultPageId = null,
  defaultDueDate = null,
  defaultFavorite = false,
}) {
  const dispatch = useDispatch();
  const [newTitle, setNewTitle] = useState('');
  const [savingNew, setSavingNew] = useState(false);

  const cycleStatus = (e, task) => {
    e.stopPropagation();
    const nextStatus = STATUS_ORDER[(STATUS_ORDER.indexOf(task.status) + 1) % STATUS_ORDER.length];
    dispatch(optimisticUpdateTask({ id: task.id, changes: { status: nextStatus } }));
    dispatch(updateTask({ id: task.id, changes: { status: nextStatus } }));
  };

  const cyclePriority = (e, task) => {
    e.stopPropagation();
    const order = [...PRIORITY_ORDER].reverse();
    const nextPriority = order[(order.indexOf(task.priority) + 1) % order.length];
    dispatch(optimisticUpdateTask({ id: task.id, changes: { priority: nextPriority } }));
    dispatch(updateTask({ id: task.id, changes: { priority: nextPriority } }));
  };

  const handleToggleDone = (task) => {
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    dispatch(optimisticUpdateTask({ id: task.id, changes: { status: nextStatus } }));
    dispatch(updateTask({ id: task.id, changes: { status: nextStatus } }));
  };

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title || savingNew) return;
    setSavingNew(true);
    const res = await dispatch(
      createTask({
        title,
        page: defaultPageId ?? null,
        dueDate: defaultDueDate ?? null,
        isFavorite: Boolean(defaultFavorite),
      })
    );
    setSavingNew(false);
    if (createTask.fulfilled.match(res)) setNewTitle('');
  };

  const handleSendReminder = async (e, task) => {
    e.stopPropagation();
    const res = await dispatch(sendTaskReminder(task.id));
    if (sendTaskReminder.fulfilled.match(res)) {
      dispatch(
        addToast({
          message: res.payload.message,
          tone: 'mail',
          actionLabel: res.payload.emailPreviewUrl ? 'Preview reminder email' : null,
          actionUrl: res.payload.emailPreviewUrl || null,
        })
      );
    }
  };

  const handleTrash = async (e, task) => {
    e.stopPropagation();
    const res = await dispatch(trashTask(task.id));
    if (trashTask.fulfilled.match(res)) {
      dispatch(addToast({ message: `Moved "${task.title}" to Trash`, undoTaskId: task.id }));
    }
  };

  return (
    <div className="space-y-2.5">
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="tasks-table-caption"
        className="notion-table-wrapper"
      >
        <table className="notion-table">
          <caption id="tasks-table-caption" className="visually-hidden">
            {caption}
          </caption>
          <thead>
            <tr>
              <th scope="col" className="min-w-[240px]">Task</th>
              <th scope="col" className="w-[130px]">Status</th>
              <th scope="col" className="w-[105px]">Priority</th>
              <th scope="col" className="w-[125px]">Due</th>
              <th scope="col" className="w-[110px]">Time</th>
              <th scope="col" className="w-[140px]">Tags</th>
              <th scope="col" className="w-[115px]">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tasks.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[13px] text-ink-muted">
                  No tasks in this view yet. Add one above or below.
                </td>
              </tr>
            ) : (
              tasks.map((task) => {
                const statusMeta = STATUS_META[task.status];
                const prioMeta = PRIORITY_META[task.priority];
                const due = formatDueDate(task.dueDate);

                return (
                  <tr
                    key={task.id}
                    onClick={() => dispatch(openTaskDrawer(task.id))}
                    className="cursor-pointer"
                  >
                    <th scope="row">
                      <div className="flex items-center gap-1.5">
                        <NotionCheckbox
                          size="sm"
                          checked={task.status === 'done'}
                          onChange={() => handleToggleDone(task)}
                          label={`Toggle ${task.title}`}
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            dispatch(openTaskDrawer(task.id));
                          }}
                          className={`truncate text-left text-[13.5px] ${
                            task.status === 'done'
                              ? 'text-ink-muted line-through font-normal'
                              : 'text-ink font-medium'
                          }`}
                        >
                          {task.icon ? `${task.icon} ` : ''}
                          {task.title}
                        </button>
                      </div>
                    </th>

                    <td>
                      <button
                        type="button"
                        onClick={(e) => cycleStatus(e, task)}
                        title="Click to cycle status"
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold transition-opacity hover:opacity-80 ${statusMeta.pillClass}`}
                      >
                        <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} />
                        {statusMeta.label}
                      </button>
                    </td>

                    <td>
                      <button
                        type="button"
                        onClick={(e) => cyclePriority(e, task)}
                        title="Click to cycle priority"
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold transition-opacity hover:opacity-80 ${prioMeta.pillClass}`}
                      >
                        {prioMeta.label}
                      </button>
                    </td>

                    <td>
                      {due ? (
                        <span
                          className={`inline-flex items-center gap-1 text-[12.5px] ${
                            due.isOverdue && task.status !== 'done'
                              ? 'text-danger font-semibold'
                              : due.tone === 'today' && task.status !== 'done'
                                ? 'text-accent font-semibold'
                                : 'text-ink-secondary'
                          }`}
                        >
                          <Calendar aria-hidden="true" className="h-3 w-3" />
                          {due.label}
                        </span>
                      ) : (
                        <span className="text-[12px] text-ink-muted">—</span>
                      )}
                    </td>

                    <td>
                      {task.estimateMinutes > 0 || task.timeSpentMinutes > 0 ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[11.5px] text-ink-secondary">
                          <Clock aria-hidden="true" className="h-3 w-3 text-ink-muted" />
                          {task.timeSpentMinutes > 0 ? formatMinutes(task.timeSpentMinutes) : '0m'}
                          {task.estimateMinutes > 0 ? ` / ${formatMinutes(task.estimateMinutes)}` : ''}
                        </span>
                      ) : (
                        <span className="text-[12px] text-ink-muted">—</span>
                      )}
                    </td>

                    <td>
                      {task.tags?.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {task.tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md bg-subtle px-1.5 py-0.5 text-[11px] text-ink-secondary border border-hairline"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[12px] text-ink-muted">—</span>
                      )}
                    </td>

                    <td>
                      <div className="flex items-center gap-0.5">
                        {task.status !== 'done' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              dispatch(
                                startFocusTimer({
                                  taskId: task.id,
                                  minutes: task.estimateMinutes > 0 ? Math.min(60, task.estimateMinutes) : 25,
                                })
                              );
                            }}
                            aria-label={`Focus on ${task.title}`}
                            title="Start Focus Timer"
                            className="flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:bg-accent-soft hover:text-accent"
                          >
                            <Play aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            dispatch(duplicateTask(task.id));
                          }}
                          aria-label={`Duplicate ${task.title}`}
                          title="Duplicate"
                          className="flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:bg-hover hover:text-ink"
                        >
                          <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleSendReminder(e, task)}
                          aria-label={`Send email reminder for ${task.title}`}
                          title="Send reminder"
                          className="flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:bg-hover hover:text-accent"
                        >
                          <Mail aria-hidden="true" className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleTrash(e, task)}
                          aria-label={`Move ${task.title} to trash`}
                          title="Trash"
                          className="flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:bg-danger-soft hover:text-danger"
                        >
                          <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <form
        onSubmit={handleQuickAdd}
        className="flex h-9 items-center gap-2 rounded-xl border border-hairline bg-subtle/70 px-3 focus-within:border-accent focus-within:bg-canvas"
      >
        <Plus aria-hidden="true" className="h-3.5 w-3.5 text-ink-muted shrink-0" />
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add row directly into table…"
          aria-label="Add new task row"
          className="flex-1 bg-transparent text-[13.5px] text-ink placeholder:text-ink-muted outline-none"
        />
        {newTitle.trim() && (
          <button
            type="submit"
            disabled={savingNew}
            className="h-6 rounded-md bg-accent px-2.5 text-[12px] font-medium text-white hover:bg-accent-hover"
          >
            Add
          </button>
        )}
      </form>
    </div>
  );
}
