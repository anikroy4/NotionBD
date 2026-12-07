import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Mail,
  Play,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import NotionCheckbox from '../ui/NotionCheckbox';
import {
  createTask,
  duplicateTask,
  optimisticUpdateTask,
  sendTaskReminder,
  trashTask,
  updateSubtask,
  updateTask,
} from '../../store/slices/tasksSlice';
import {
  addToast,
  openTaskDrawer,
  startFocusTimer,
  toggleSelectTask,
} from '../../store/slices/uiSlice';
import {
  formatDueDate,
  formatMinutes,
  PRIORITY_META,
  PRIORITY_ORDER,
  STATUS_META,
  STATUS_ORDER,
} from '../../lib/constants';

function InlineQuickAdd({ status, defaultPageId, defaultDueDate, defaultFavorite }) {
  const dispatch = useDispatch();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const trimmed = title.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    const res = await dispatch(
      createTask({
        title: trimmed,
        status,
        page: defaultPageId ?? null,
        dueDate: defaultDueDate ?? null,
        isFavorite: Boolean(defaultFavorite),
      })
    );
    setSaving(false);
    if (createTask.fulfilled.match(res)) {
      setTitle('');
    } else {
      dispatch(addToast({ message: res.payload || 'Could not create task', tone: 'error' }));
    }
  };

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-[12.5px] text-ink-muted transition-colors hover:bg-hover hover:text-ink"
      >
        <Plus aria-hidden="true" className="h-3.5 w-3.5" />
        <span>Add to {STATUS_META[status].label}</span>
      </button>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex h-9 items-center gap-2 rounded-xl border border-accent bg-canvas px-3 shadow-[0_0_0_2px_var(--accent-ring)]"
    >
      <Plus aria-hidden="true" className="h-3.5 w-3.5 text-accent shrink-0" />
      <input
        type="text"
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setTitle('');
            setEditing(false);
          }
        }}
        onBlur={() => {
          if (!title.trim()) setEditing(false);
        }}
        placeholder="Type task title and press Enter…"
        aria-label={`New ${STATUS_META[status].label} task title`}
        className="flex-1 bg-transparent text-[13.5px] text-ink placeholder:text-ink-muted outline-none"
      />
      <button
        type="submit"
        disabled={!title.trim() || saving}
        className="h-6 rounded-md bg-accent px-2.5 text-[12px] font-medium text-white hover:bg-accent-hover disabled:opacity-45"
      >
        Add
      </button>
    </form>
  );
}

export default function TaskListView({
  tasks,
  pagesById,
  showPageBadge = false,
  defaultPageId = null,
  defaultDueDate = null,
  defaultFavorite = false,
}) {
  const dispatch = useDispatch();
  const selectedIds = useSelector((s) => s.ui.selectedTaskIds);
  const activeFocusTaskId = useSelector((s) => s.ui.focusTimer.taskId);

  const [collapsed, setCollapsed] = useState({});
  const [expandedSubs, setExpandedSubs] = useState({});
  const [remindingId, setRemindingId] = useState(null);

  const toggleGroup = (status) => {
    setCollapsed((prev) => ({ ...prev, [status]: !prev[status] }));
  };

  const toggleSubExpand = (e, taskId) => {
    e.stopPropagation();
    setExpandedSubs((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  const handleToggleDone = (task) => {
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    dispatch(optimisticUpdateTask({ id: task.id, changes: { status: nextStatus } }));
    dispatch(updateTask({ id: task.id, changes: { status: nextStatus } }));
  };

  const handleCyclePriority = (e, task) => {
    e.stopPropagation();
    const seq = [...PRIORITY_ORDER].reverse();
    const nextPriority = seq[(seq.indexOf(task.priority) + 1) % seq.length];
    dispatch(optimisticUpdateTask({ id: task.id, changes: { priority: nextPriority } }));
    dispatch(updateTask({ id: task.id, changes: { priority: nextPriority } }));
  };

  const handleToggleFavorite = (e, task) => {
    e.stopPropagation();
    const nextFav = !task.isFavorite;
    dispatch(optimisticUpdateTask({ id: task.id, changes: { isFavorite: nextFav } }));
    dispatch(updateTask({ id: task.id, changes: { isFavorite: nextFav } }));
  };

  const handleDuplicate = async (e, task) => {
    e.stopPropagation();
    const res = await dispatch(duplicateTask(task.id));
    if (duplicateTask.fulfilled.match(res)) {
      dispatch(addToast({ message: `Duplicated "${task.title}"` }));
    }
  };

  const handleStartFocus = (e, task) => {
    e.stopPropagation();
    const mins = task.estimateMinutes > 0 ? Math.min(60, task.estimateMinutes) : 25;
    dispatch(startFocusTimer({ taskId: task.id, minutes: mins }));
    if (task.status === 'todo') {
      dispatch(optimisticUpdateTask({ id: task.id, changes: { status: 'in_progress' } }));
      dispatch(updateTask({ id: task.id, changes: { status: 'in_progress' } }));
    }
    dispatch(addToast({ message: `Focus started (${mins}m) for "${task.title}"` }));
  };

  const handleSendReminder = async (e, task) => {
    e.stopPropagation();
    if (remindingId) return;
    setRemindingId(task.id);
    const res = await dispatch(sendTaskReminder(task.id));
    setRemindingId(null);
    if (sendTaskReminder.fulfilled.match(res)) {
      dispatch(
        addToast({
          message: res.payload.message,
          tone: 'mail',
          actionLabel: res.payload.emailPreviewUrl ? 'Preview email' : null,
          actionUrl: res.payload.emailPreviewUrl || null,
        })
      );
    } else {
      dispatch(addToast({ message: res.payload || 'Failed to send reminder', tone: 'error' }));
    }
  };

  const handleTrash = async (e, task) => {
    e.stopPropagation();
    const res = await dispatch(trashTask(task.id));
    if (trashTask.fulfilled.match(res)) {
      dispatch(
        addToast({
          message: `Moved "${task.title}" to Trash`,
          undoTaskId: task.id,
        })
      );
    }
  };

  const hasAnySelected = selectedIds.length > 0;

  return (
    <div className="space-y-6">
      {STATUS_ORDER.map((status) => {
        const meta = STATUS_META[status];
        const groupTasks = tasks.filter((t) => t.status === status);
        const isCollapsed = Boolean(collapsed[status]);

        return (
          <section key={status} aria-label={meta.label}>
            <div className="mb-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleGroup(status)}
                aria-expanded={!isCollapsed}
                className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 transition-colors hover:bg-hover"
              >
                {isCollapsed ? (
                  <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 text-ink-muted" />
                ) : (
                  <ChevronDown aria-hidden="true" className="h-3.5 w-3.5 text-ink-muted" />
                )}
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${meta.pillClass}`}
                >
                  <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                  {meta.label}
                </span>
              </button>
              <span className="font-mono text-[12px] text-ink-muted tabular-nums">
                {groupTasks.length}
              </span>
            </div>

            {!isCollapsed && (
              <div className="space-y-1.5">
                {groupTasks.map((task) => {
                  const due = formatDueDate(task.dueDate);
                  const prio = PRIORITY_META[task.priority];
                  const doneSubs = (task.subtasks || []).filter((s) => s.completed).length;
                  const totalSubs = (task.subtasks || []).length;
                  const isSubOpen = Boolean(expandedSubs[task.id]);
                  const isSelected = selectedIds.includes(task.id);
                  const isFocused = activeFocusTaskId === task.id;
                  const pageObj = task.page ? pagesById.get(task.page) : null;

                  return (
                    <div
                      key={task.id}
                      className={`group rounded-xl border border-l-[3px] transition-all ${prio.barClass} ${
                        isSelected
                          ? 'border-accent bg-accent-soft/35'
                          : isFocused
                            ? 'border-accent/50 bg-accent-soft/20'
                            : 'border-hairline bg-canvas hover:border-strong hover:shadow-[var(--shadow-card)]'
                      }`}
                    >
                      <div
                        onClick={() => dispatch(openTaskDrawer(task.id))}
                        className="flex min-h-[46px] cursor-pointer items-center gap-2 px-2.5 py-2"
                      >
                        {/* Multi-Select Trigger */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            dispatch(toggleSelectTask(task.id));
                          }}
                          aria-label={isSelected ? `Deselect ${task.title}` : `Select ${task.title} for bulk actions`}
                          aria-pressed={isSelected}
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all ${
                            isSelected
                              ? 'border-accent bg-accent text-white opacity-100'
                              : hasAnySelected
                                ? 'border-strong bg-canvas opacity-100 hover:border-accent'
                                : 'border-strong bg-canvas opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:border-accent'
                          }`}
                        >
                          {isSelected && <Check aria-hidden="true" className="h-3 w-3" strokeWidth={3} />}
                        </button>

                        {/* Complete Checkbox */}
                        <NotionCheckbox
                          checked={task.status === 'done'}
                          onChange={() => handleToggleDone(task)}
                          label={`Mark "${task.title}" as ${task.status === 'done' ? 'incomplete' : 'complete'}`}
                        />

                        {/* Title + Inline Chips */}
                        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              dispatch(openTaskDrawer(task.id));
                            }}
                            className={`min-w-0 max-w-full truncate text-left text-[14px] tracking-[-0.006em] ${
                              task.status === 'done'
                                ? 'text-ink-muted line-through'
                                : 'text-ink font-medium'
                            }`}
                          >
                            {task.icon && (
                              <span aria-hidden="true" className="mr-1.5">
                                {task.icon}
                              </span>
                            )}
                            {task.title}
                          </button>

                          {totalSubs > 0 && (
                            <button
                              type="button"
                              onClick={(e) => toggleSubExpand(e, task.id)}
                              aria-expanded={isSubOpen}
                              title="Toggle inline subtasks"
                              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[11px] transition-colors ${
                                isSubOpen
                                  ? 'border-accent/40 bg-accent-soft text-accent'
                                  : 'border-hairline bg-subtle text-ink-secondary hover:border-strong hover:text-ink'
                              }`}
                            >
                              <CheckSquare aria-hidden="true" className="h-3 w-3" />
                              {doneSubs}/{totalSubs}
                            </button>
                          )}

                          {task.estimateMinutes > 0 && (
                            <span className="hidden sm:inline-flex items-center gap-1 rounded-md bg-subtle border border-hairline px-1.5 py-0.5 font-mono text-[11px] text-ink-muted">
                              <Clock aria-hidden="true" className="h-2.5 w-2.5" />
                              {formatMinutes(task.estimateMinutes)}
                            </span>
                          )}

                          {showPageBadge && pageObj && (
                            <span className="hidden md:inline-flex items-center gap-1 rounded-md bg-subtle px-1.5 py-0.5 text-[11.5px] text-ink-secondary border border-hairline">
                              <span aria-hidden="true">{pageObj.icon}</span>
                              <span className="max-w-[100px] truncate">{pageObj.title}</span>
                            </span>
                          )}

                          {task.tags?.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="hidden lg:inline-flex items-center rounded-md bg-subtle px-1.5 py-0.5 text-[11px] text-ink-secondary border border-hairline"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>

                        {/* Right Metadata & Quick Hover Toolbar */}
                        <div className="flex shrink-0 items-center gap-1.5">
                          {due && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11.5px] font-medium ${
                                due.isOverdue && task.status !== 'done'
                                  ? 'bg-danger-soft text-danger'
                                  : due.tone === 'today' && task.status !== 'done'
                                    ? 'bg-accent-soft text-accent'
                                    : 'text-ink-secondary'
                              }`}
                            >
                              <Calendar aria-hidden="true" className="h-3 w-3" />
                              {due.label}
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={(e) => handleCyclePriority(e, task)}
                            title="Click to cycle priority"
                            className={`hidden sm:inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold transition-opacity hover:opacity-80 ${prio.pillClass}`}
                          >
                            {prio.label}
                          </button>

                          {/* Fast Action Icons */}
                          <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                            {task.status !== 'done' && (
                              <button
                                type="button"
                                onClick={(e) => handleStartFocus(e, task)}
                                aria-label={`Start focus timer for ${task.title}`}
                                title="Start Focus Timer"
                                className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-accent-soft hover:text-accent"
                              >
                                <Play aria-hidden="true" className="h-3.5 w-3.5" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={(e) => handleDuplicate(e, task)}
                              aria-label={`Duplicate ${task.title}`}
                              title="Duplicate task"
                              className="hidden md:flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-hover hover:text-ink"
                            >
                              <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={(e) => handleSendReminder(e, task)}
                              disabled={remindingId === task.id}
                              aria-label={`Send email reminder for ${task.title}`}
                              title="Send email reminder"
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-hover hover:text-accent disabled:opacity-40"
                            >
                              <Mail aria-hidden="true" className="h-3.5 w-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={(e) => handleToggleFavorite(e, task)}
                              aria-label={task.isFavorite ? `Unstar ${task.title}` : `Star ${task.title}`}
                              aria-pressed={task.isFavorite}
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-hover hover:text-ink"
                            >
                              <Star
                                aria-hidden="true"
                                className={`h-3.5 w-3.5 ${
                                  task.isFavorite ? 'fill-amber-400 text-amber-500' : ''
                                }`}
                              />
                            </button>

                            <button
                              type="button"
                              onClick={(e) => handleTrash(e, task)}
                              aria-label={`Move ${task.title} to trash`}
                              title="Move to Trash"
                              className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger"
                            >
                              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Inline Expandable Subtasks (Zero clicks to drawer!) */}
                      {isSubOpen && totalSubs > 0 && (
                        <div className="border-t border-hairline/75 bg-subtle/50 px-11 py-2 space-y-1 rounded-b-xl">
                          {task.subtasks.map((sub) => (
                            <div key={sub.id} className="flex items-center gap-2 py-0.5">
                              <NotionCheckbox
                                size="sm"
                                checked={sub.completed}
                                onChange={(completed) =>
                                  dispatch(
                                    updateSubtask({
                                      taskId: task.id,
                                      subId: sub.id,
                                      changes: { completed },
                                    })
                                  )
                                }
                                label={`Toggle subtask ${sub.title}`}
                              />
                              <span
                                className={`text-[13px] ${
                                  sub.completed ? 'text-ink-muted line-through' : 'text-ink-secondary'
                                }`}
                              >
                                {sub.title}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="pt-1">
                  <InlineQuickAdd
                    status={status}
                    defaultPageId={defaultPageId}
                    defaultDueDate={defaultDueDate}
                    defaultFavorite={defaultFavorite}
                  />
                </div>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
