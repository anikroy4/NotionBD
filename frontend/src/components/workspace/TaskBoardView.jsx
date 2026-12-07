import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Calendar, CheckSquare, Clock, Play, Plus } from 'lucide-react';
import NotionCheckbox from '../ui/NotionCheckbox';
import {
  createTask,
  optimisticReorderTasks,
  optimisticUpdateTask,
  reorderTasks,
  updateTask,
} from '../../store/slices/tasksSlice';
import { addToast, openTaskDrawer, startFocusTimer } from '../../store/slices/uiSlice';
import {
  formatDueDate,
  formatMinutes,
  PRIORITY_META,
  STATUS_META,
  STATUS_ORDER,
} from '../../lib/constants';

export default function TaskBoardView({
  tasks,
  pagesById,
  showPageBadge = false,
  defaultPageId = null,
  defaultDueDate = null,
  defaultFavorite = false,
}) {
  const dispatch = useDispatch();
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverStatus, setDragOverStatus] = useState(null);
  const [addingColumn, setAddingColumn] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');

  const handleToggleDone = (task) => {
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    dispatch(optimisticUpdateTask({ id: task.id, changes: { status: nextStatus } }));
    dispatch(updateTask({ id: task.id, changes: { status: nextStatus } }));
  };

  const handleDropOnColumn = (targetStatus) => {
    setDragOverStatus(null);
    if (!draggedId) return;
    const draggedTask = tasks.find((t) => t.id === draggedId);
    setDraggedId(null);
    if (!draggedTask || draggedTask.status === targetStatus) return;

    const targetColumnTasks = tasks
      .filter((t) => t.status === targetStatus && t.id !== draggedId)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    const items = [
      ...targetColumnTasks.map((t, idx) => ({ id: t.id, order: idx })),
      { id: draggedTask.id, order: targetColumnTasks.length, status: targetStatus },
    ];

    dispatch(optimisticReorderTasks(items));
    dispatch(reorderTasks(items));
  };

  const handleCreateCard = async (status) => {
    const title = draftTitle.trim();
    if (!title) {
      setAddingColumn(null);
      return;
    }
    const res = await dispatch(
      createTask({
        title,
        status,
        page: defaultPageId ?? null,
        dueDate: defaultDueDate ?? null,
        isFavorite: Boolean(defaultFavorite),
      })
    );
    if (createTask.fulfilled.match(res)) {
      setDraftTitle('');
      setAddingColumn(null);
    } else {
      dispatch(addToast({ message: res.payload || 'Could not create task', tone: 'error' }));
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3 items-start">
      {STATUS_ORDER.map((status) => {
        const meta = STATUS_META[status];
        const columnTasks = tasks.filter((t) => t.status === status);
        const isOver = dragOverStatus === status;

        return (
          <section
            key={status}
            aria-label={`${meta.label} column`}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOverStatus !== status) setDragOverStatus(status);
            }}
            onDragLeave={() => {
              if (dragOverStatus === status) setDragOverStatus(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              handleDropOnColumn(status);
            }}
            className={`rounded-2xl border p-3 transition-colors ${
              isOver
                ? 'border-accent bg-accent-soft/40'
                : 'border-hairline bg-subtle/80'
            }`}
          >
            {/* Column Header */}
            <div className="mb-3 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${meta.pillClass}`}
                >
                  <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                  {meta.label}
                </span>
                <span className="font-mono text-[12px] text-ink-muted tabular-nums">
                  {columnTasks.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAddingColumn(status);
                  setDraftTitle('');
                }}
                aria-label={`Add task to ${meta.label}`}
                className="flex h-6 w-6 items-center justify-center rounded-lg text-ink-muted hover:bg-canvas hover:text-ink"
              >
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Cards */}
            <div className="space-y-2.5 min-h-[48px]">
              {columnTasks.map((task) => {
                const due = formatDueDate(task.dueDate);
                const prio = PRIORITY_META[task.priority];
                const doneSubs = (task.subtasks || []).filter((s) => s.completed).length;
                const totalSubs = (task.subtasks || []).length;
                const subPct = totalSubs > 0 ? Math.round((doneSubs / totalSubs) * 100) : 0;
                const pageObj = task.page ? pagesById.get(task.page) : null;

                return (
                  <article
                    key={task.id}
                    draggable
                    onDragStart={() => setDraggedId(task.id)}
                    onDragEnd={() => {
                      setDraggedId(null);
                      setDragOverStatus(null);
                    }}
                    onClick={() => dispatch(openTaskDrawer(task.id))}
                    className={`group cursor-pointer rounded-xl border border-l-[3px] border-hairline ${prio.barClass} bg-elevated p-3 shadow-[var(--shadow-card)] transition-all hover:border-strong hover:-translate-y-[1px] ${
                      draggedId === task.id ? 'opacity-45' : ''
                    }`}
                  >
                    <div className="flex items-start gap-1.5">
                      <div className="-ml-1 -mt-0.5">
                        <NotionCheckbox
                          size="sm"
                          checked={task.status === 'done'}
                          onChange={() => handleToggleDone(task)}
                          label={`Toggle ${task.title}`}
                        />
                      </div>
                      <h2
                        className={`flex-1 font-sans text-[13.5px] font-medium leading-snug ${
                          task.status === 'done' ? 'text-ink-muted line-through' : 'text-ink'
                        }`}
                      >
                        {task.icon && (
                          <span aria-hidden="true" className="mr-1">
                            {task.icon}
                          </span>
                        )}
                        {task.title}
                      </h2>

                      {task.status !== 'done' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const mins = task.estimateMinutes > 0 ? Math.min(60, task.estimateMinutes) : 25;
                            dispatch(startFocusTimer({ taskId: task.id, minutes: mins }));
                          }}
                          aria-label={`Focus on ${task.title}`}
                          title="Start Focus Timer"
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-muted opacity-0 group-hover:opacity-100 hover:bg-accent-soft hover:text-accent transition-all"
                        >
                          <Play aria-hidden="true" className="h-3 w-3" />
                        </button>
                      )}
                    </div>

                    {task.notes && (
                      <p className="mt-1.5 pl-6 text-[12px] text-ink-secondary line-clamp-2 leading-relaxed">
                        {task.notes}
                      </p>
                    )}

                    {totalSubs > 0 && (
                      <div className="mt-2.5 pl-6 flex items-center gap-2">
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-subtle">
                          <div
                            className="h-full rounded-full bg-accent transition-[width]"
                            style={{ width: `${subPct}%` }}
                          />
                        </div>
                        <span className="inline-flex items-center gap-0.5 font-mono text-[10.5px] text-ink-muted">
                          <CheckSquare aria-hidden="true" className="h-2.5 w-2.5" />
                          {doneSubs}/{totalSubs}
                        </span>
                      </div>
                    )}

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 pl-6">
                      <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${prio.pillClass}`}>
                        {prio.label}
                      </span>

                      {due && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
                            due.isOverdue && task.status !== 'done'
                              ? 'bg-danger-soft text-danger'
                              : due.tone === 'today' && task.status !== 'done'
                                ? 'bg-accent-soft text-accent'
                                : 'bg-subtle text-ink-secondary border border-hairline'
                          }`}
                        >
                          <Calendar aria-hidden="true" className="h-2.5 w-2.5" />
                          {due.label}
                        </span>
                      )}

                      {task.estimateMinutes > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-subtle px-1.5 py-0.5 font-mono text-[10.5px] text-ink-muted border border-hairline">
                          <Clock aria-hidden="true" className="h-2.5 w-2.5" />
                          {formatMinutes(task.estimateMinutes)}
                        </span>
                      )}

                      {showPageBadge && pageObj && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-subtle px-1.5 py-0.5 text-[11px] text-ink-secondary border border-hairline">
                          <span aria-hidden="true">{pageObj.icon}</span>
                          <span className="max-w-[90px] truncate">{pageObj.title}</span>
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Bottom Add Card */}
            <div className="mt-2.5">
              {addingColumn === status ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleCreateCard(status);
                  }}
                  className="rounded-xl border border-accent bg-elevated p-2.5 space-y-2 shadow-[0_0_0_2px_var(--accent-ring)]"
                >
                  <input
                    type="text"
                    autoFocus
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setAddingColumn(null);
                        setDraftTitle('');
                      }
                    }}
                    placeholder="Card title…"
                    aria-label={`New card in ${meta.label}`}
                    className="w-full bg-transparent text-[13.5px] text-ink placeholder:text-ink-muted outline-none"
                  />
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAddingColumn(null)}
                      className="h-6 rounded-md px-2 text-[12px] text-ink-secondary hover:bg-hover"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="h-6 rounded-md bg-accent px-2.5 text-[12px] font-medium text-white hover:bg-accent-hover"
                    >
                      Add
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAddingColumn(status);
                    setDraftTitle('');
                  }}
                  className="flex h-8 w-full items-center gap-1.5 rounded-xl px-2.5 text-[12.5px] text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
                >
                  <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Add card</span>
                </button>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
