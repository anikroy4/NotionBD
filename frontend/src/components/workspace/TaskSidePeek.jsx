import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Calendar,
  ChevronsRight,
  Clock,
  Copy,
  FolderOpen,
  Mail,
  Play,
  Plus,
  Smile,
  Star,
  Tag,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import NotionCheckbox from '../ui/NotionCheckbox';
import EmojiPickerPopover from '../ui/EmojiPickerPopover';
import {
  addToast,
  closeTaskDrawer,
  startFocusTimer,
} from '../../store/slices/uiSlice';
import {
  addSubtask,
  deleteSubtask,
  duplicateTask,
  optimisticUpdateTask,
  sendTaskReminder,
  trashTask,
  updateSubtask,
  updateTask,
} from '../../store/slices/tasksSlice';
import {
  formatMinutes,
  formatRelativeTime,
  offsetDateInput,
  PRIORITY_META,
  PRIORITY_ORDER,
  STATUS_META,
  STATUS_ORDER,
  toDateInputValue,
} from '../../lib/constants';

export default function TaskSidePeek() {
  const dispatch = useDispatch();
  const selectedTaskId = useSelector((s) => s.ui.selectedTaskId);
  const task = useSelector((s) =>
    selectedTaskId ? s.tasks.items.find((t) => t.id === selectedTaskId && !t.isTrashed) : null
  );
  const pages = useSelector((s) => s.pages.items);

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [tagDraft, setTagDraft] = useState('');
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [saveState, setSaveState] = useState('saved');
  const [sendingReminder, setSendingReminder] = useState(false);
  const saveTimerRef = useRef(null);

  useEffect(() => {
    if (!task) return;
    setTitle(task.title || '');
    setNotes(task.notes || '');
    setTagDraft('');
    setSubtaskDraft('');
    setEmojiOpen(false);
    setSaveState('saved');
  }, [task?.id]);

  useEffect(() => {
    if (!selectedTaskId) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !emojiOpen) {
        dispatch(closeTaskDrawer());
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedTaskId, emojiOpen, dispatch]);

  if (!task) return null;

  const commitChanges = (changes) => {
    setSaveState('saving');
    dispatch(optimisticUpdateTask({ id: task.id, changes }));
    dispatch(updateTask({ id: task.id, changes })).finally(() => {
      setSaveState('saved');
    });
  };

  const scheduleTextSave = (nextTitle, nextNotes) => {
    setSaveState('saving');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      const trimmedTitle = nextTitle.trim() || 'Untitled task';
      commitChanges({ title: trimmedTitle, notes: nextNotes });
    }, 450);
  };

  const handleAddTag = (e) => {
    e.preventDefault();
    const cleaned = tagDraft.trim().toLowerCase().replace(/^#/, '');
    if (!cleaned) return;
    if ((task.tags || []).includes(cleaned)) {
      setTagDraft('');
      return;
    }
    const nextTags = [...(task.tags || []), cleaned].slice(0, 10);
    setTagDraft('');
    commitChanges({ tags: nextTags });
  };

  const handleRemoveTag = (tagToRemove) => {
    commitChanges({ tags: (task.tags || []).filter((t) => t !== tagToRemove) });
  };

  const handleAddSubtask = async (e) => {
    e.preventDefault();
    const trimmed = subtaskDraft.trim();
    if (!trimmed) return;
    setSubtaskDraft('');
    await dispatch(addSubtask({ taskId: task.id, title: trimmed }));
  };

  const handleStartFocus = () => {
    const mins = task.estimateMinutes > 0 ? Math.min(60, task.estimateMinutes) : 25;
    dispatch(startFocusTimer({ taskId: task.id, minutes: mins }));
    if (task.status === 'todo') commitChanges({ status: 'in_progress' });
    dispatch(addToast({ message: `Focus started (${mins}m) for "${task.title}"` }));
  };

  const handleDuplicate = async () => {
    const res = await dispatch(duplicateTask(task.id));
    if (duplicateTask.fulfilled.match(res)) {
      dispatch(addToast({ message: `Duplicated "${task.title}"` }));
    }
  };

  const handleSendReminder = async () => {
    if (sendingReminder) return;
    setSendingReminder(true);
    const res = await dispatch(sendTaskReminder(task.id));
    setSendingReminder(false);
    if (sendTaskReminder.fulfilled.match(res)) {
      dispatch(
        addToast({
          message: res.payload.message,
          tone: 'mail',
          actionLabel: res.payload.emailPreviewUrl ? 'Preview reminder email' : null,
          actionUrl: res.payload.emailPreviewUrl || null,
        })
      );
    } else {
      dispatch(addToast({ message: res.payload || 'Failed to send reminder', tone: 'error' }));
    }
  };

  const handleTrash = async () => {
    const id = task.id;
    const taskTitle = task.title;
    const res = await dispatch(trashTask(id));
    if (trashTask.fulfilled.match(res)) {
      dispatch(closeTaskDrawer());
      dispatch(addToast({ message: `Moved "${taskTitle}" to Trash`, undoTaskId: id }));
    }
  };

  const doneSubs = (task.subtasks || []).filter((s) => s.completed).length;
  const totalSubs = (task.subtasks || []).length;
  const subPct = totalSubs > 0 ? Math.round((doneSubs / totalSubs) * 100) : 0;

  return (
    <>
      <div
        aria-hidden="true"
        onClick={() => dispatch(closeTaskDrawer())}
        className="fixed inset-0 z-30 bg-slate-950/25 lg:bg-transparent"
      />

      <aside
        aria-label="Task inspector"
        className="fixed right-0 top-0 bottom-0 z-40 flex w-full sm:w-[480px] flex-col border-l border-hairline bg-canvas shadow-[var(--shadow-drawer)]"
      >
        {/* Top Bar */}
        <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-hairline px-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => dispatch(closeTaskDrawer())}
              aria-label="Close inspector"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-hover hover:text-ink"
            >
              <ChevronsRight aria-hidden="true" className="h-4 w-4" />
            </button>
            <span className="rounded-full bg-subtle border border-hairline px-2 py-0.5 text-[11px] font-medium text-ink-muted">
              {saveState === 'saving' ? 'Saving…' : 'Saved'}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleSendReminder}
              disabled={sendingReminder}
              className="inline-flex h-7.5 items-center gap-1.5 rounded-lg border border-hairline bg-subtle px-2.5 text-[12px] font-medium text-ink transition-colors hover:bg-hover disabled:opacity-50"
            >
              <Mail aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
              <span>{sendingReminder ? 'Sending…' : 'Remind'}</span>
            </button>

            <button
              type="button"
              onClick={handleDuplicate}
              aria-label="Duplicate task"
              title="Duplicate task"
              className="flex h-7.5 w-7.5 items-center justify-center rounded-lg text-ink-secondary hover:bg-hover hover:text-ink"
            >
              <Copy aria-hidden="true" className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => commitChanges({ isFavorite: !task.isFavorite })}
              aria-label={task.isFavorite ? 'Remove from starred' : 'Star task'}
              aria-pressed={task.isFavorite}
              className="flex h-7.5 w-7.5 items-center justify-center rounded-lg text-ink-secondary hover:bg-hover hover:text-ink"
            >
              <Star
                aria-hidden="true"
                className={`h-4 w-4 ${task.isFavorite ? 'fill-amber-400 text-amber-500' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={handleTrash}
              aria-label="Move task to trash"
              className="flex h-7.5 w-7.5 items-center justify-center rounded-lg text-ink-secondary hover:bg-danger-soft hover:text-danger"
            >
              <Trash2 aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Inspector Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Icon + Title */}
          <div>
            <div className="relative mb-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEmojiOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] text-ink-muted transition-colors hover:bg-hover hover:text-ink"
              >
                {task.icon ? (
                  <span className="text-[22px] leading-none">{task.icon}</span>
                ) : (
                  <>
                    <Smile aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Add icon</span>
                  </>
                )}
              </button>
              <EmojiPickerPopover
                open={emojiOpen}
                onClose={() => setEmojiOpen(false)}
                currentEmoji={task.icon}
                allowClear
                onSelect={(emoji) => commitChanges({ icon: emoji })}
              />
            </div>

            <div className="flex items-start gap-2">
              <div className="pt-1">
                <NotionCheckbox
                  checked={task.status === 'done'}
                  onChange={(checked) => commitChanges({ status: checked ? 'done' : 'todo' })}
                  label="Toggle task completion"
                />
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  scheduleTextSave(e.target.value, notes);
                }}
                aria-label="Task title"
                placeholder="Untitled task"
                className={`w-full bg-transparent font-display text-[21px] font-bold tracking-[-0.02em] leading-snug outline-none placeholder:text-ink-muted ${
                  task.status === 'done' ? 'text-ink-muted line-through' : 'text-ink'
                }`}
              />
            </div>
          </div>

          {/* Built-in Focus Session Card */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-subtle p-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                <Timer aria-hidden="true" className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-semibold text-ink">Focus Timer</p>
                <p className="text-[11.5px] text-ink-muted">
                  {task.timeSpentMinutes > 0
                    ? `${formatMinutes(task.timeSpentMinutes)} logged`
                    : 'No focus time logged yet'}
                  {task.estimateMinutes > 0 ? ` · Est. ${formatMinutes(task.estimateMinutes)}` : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleStartFocus}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 text-[12.5px] font-medium text-white hover:bg-accent-hover shrink-0"
            >
              <Play aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Start {task.estimateMinutes > 0 ? `${Math.min(60, task.estimateMinutes)}m` : '25m'}</span>
            </button>
          </div>

          {/* Tactile Pill Properties (Faster than Notion dropdown menus!) */}
          <div className="space-y-4 text-[13px]">
            {/* Status Segmented Pills */}
            <div>
              <span className="block text-[11.5px] font-semibold uppercase tracking-[0.05em] text-ink-muted mb-1.5">
                Status
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {STATUS_ORDER.map((s) => {
                  const active = task.status === s;
                  const meta = STATUS_META[s];
                  return (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={active}
                      onClick={() => commitChanges({ status: s })}
                      className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border text-[12.5px] font-medium transition-all ${
                        active
                          ? `border-accent ${meta.pillClass}`
                          : 'border-hairline bg-canvas text-ink-secondary hover:bg-hover hover:text-ink'
                      }`}
                    >
                      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Priority Segmented Pills */}
            <div>
              <span className="block text-[11.5px] font-semibold uppercase tracking-[0.05em] text-ink-muted mb-1.5">
                Priority
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {[...PRIORITY_ORDER].reverse().map((p) => {
                  const active = task.priority === p;
                  const meta = PRIORITY_META[p];
                  return (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={active}
                      onClick={() => commitChanges({ priority: p })}
                      className={`h-8 rounded-lg border text-[12px] font-semibold transition-all ${
                        active
                          ? `border-accent ${meta.pillClass}`
                          : 'border-hairline bg-canvas text-ink-secondary hover:bg-hover hover:text-ink'
                      }`}
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Due Date + Quick Chips */}
            <div>
              <label
                htmlFor="peek-due"
                className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.05em] text-ink-muted mb-1.5"
              >
                <Calendar aria-hidden="true" className="h-3 w-3" />
                <span>Schedule</span>
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  id="peek-due"
                  type="date"
                  value={toDateInputValue(task.dueDate)}
                  onChange={(e) => commitChanges({ dueDate: e.target.value || null })}
                  className="h-8 rounded-lg border border-hairline bg-canvas px-2.5 text-[12.5px] text-ink"
                />
                {[
                  { label: 'Today', offset: 0 },
                  { label: 'Tomorrow', offset: 1 },
                  { label: '+1 Week', offset: 7 },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => commitChanges({ dueDate: offsetDateInput(opt.offset) })}
                    className="h-8 rounded-lg border border-hairline bg-subtle px-2.5 text-[12px] text-ink-secondary hover:border-strong hover:text-ink"
                  >
                    {opt.label}
                  </button>
                ))}
                {task.dueDate && (
                  <button
                    type="button"
                    onClick={() => commitChanges({ dueDate: null })}
                    className="h-8 rounded-lg px-2 text-[12px] text-ink-muted hover:bg-danger-soft hover:text-danger"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Time Estimate Pills */}
            <div>
              <span className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.05em] text-ink-muted mb-1.5">
                <Clock aria-hidden="true" className="h-3 w-3" />
                <span>Time Estimate</span>
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {[15, 25, 45, 60, 90].map((mins) => {
                  const active = task.estimateMinutes === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => commitChanges({ estimateMinutes: active ? 0 : mins })}
                      className={`h-7 rounded-lg border px-2.5 font-mono text-[12px] transition-colors ${
                        active
                          ? 'border-accent bg-accent-soft text-accent font-semibold'
                          : 'border-hairline bg-canvas text-ink-secondary hover:bg-hover hover:text-ink'
                      }`}
                    >
                      {formatMinutes(mins)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Space Selector & Tags */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="peek-page"
                  className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.05em] text-ink-muted mb-1.5"
                >
                  <FolderOpen aria-hidden="true" className="h-3 w-3" />
                  <span>Space</span>
                </label>
                <select
                  id="peek-page"
                  value={task.page || ''}
                  onChange={(e) => commitChanges({ page: e.target.value || null })}
                  className="h-8 w-full rounded-lg border border-hairline bg-canvas px-2.5 text-[12.5px] text-ink cursor-pointer"
                >
                  <option value="">📥 Inbox</option>
                  {pages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.icon} {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="peek-tag-input"
                  className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.05em] text-ink-muted mb-1.5"
                >
                  <Tag aria-hidden="true" className="h-3 w-3" />
                  <span>Tags</span>
                </label>
                <form onSubmit={handleAddTag}>
                  <input
                    id="peek-tag-input"
                    type="text"
                    value={tagDraft}
                    onChange={(e) => setTagDraft(e.target.value)}
                    placeholder="+ Add tag & Enter"
                    className="h-8 w-full rounded-lg border border-hairline bg-canvas px-2.5 text-[12.5px] text-ink placeholder:text-ink-muted focus:border-accent"
                  />
                </form>
              </div>
            </div>

            {(task.tags || []).length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {task.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-md border border-hairline bg-subtle px-2 py-0.5 text-[12px] text-ink"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      aria-label={`Remove tag ${tag}`}
                      className="text-ink-muted hover:text-ink"
                    >
                      <X aria-hidden="true" className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <hr className="border-hairline" />

          {/* Subtasks Checklist */}
          <section aria-label="Subtasks checklist">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-ink-muted">
                Checklist
              </h2>
              {totalSubs > 0 && (
                <span className="font-mono text-[11.5px] text-ink-muted tabular-nums">
                  {doneSubs}/{totalSubs} ({subPct}%)
                </span>
              )}
            </div>

            {totalSubs > 0 && (
              <div className="mb-2.5 h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                <div
                  className="h-full rounded-full bg-accent transition-[width] duration-300"
                  style={{ width: `${subPct}%` }}
                />
              </div>
            )}

            <div className="space-y-1">
              {(task.subtasks || []).map((sub) => (
                <div
                  key={sub.id}
                  className="group flex items-center gap-1.5 rounded-lg px-1.5 py-1 hover:bg-hover"
                >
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
                    label={`Toggle subtask "${sub.title}"`}
                  />
                  <span
                    className={`flex-1 text-[13.5px] ${
                      sub.completed ? 'text-ink-muted line-through' : 'text-ink'
                    }`}
                  >
                    {sub.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => dispatch(deleteSubtask({ taskId: task.id, subId: sub.id }))}
                    aria-label={`Delete subtask "${sub.title}"`}
                    className="flex h-6 w-6 items-center justify-center rounded-md text-ink-muted opacity-0 group-hover:opacity-100 hover:bg-danger-soft hover:text-danger"
                  >
                    <X aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddSubtask} className="mt-2 flex items-center gap-2 rounded-lg border border-hairline bg-subtle/70 px-2.5 focus-within:border-accent focus-within:bg-canvas">
              <Plus aria-hidden="true" className="h-3.5 w-3.5 text-ink-muted shrink-0" />
              <input
                type="text"
                value={subtaskDraft}
                onChange={(e) => setSubtaskDraft(e.target.value)}
                placeholder="Add step and press Enter…"
                aria-label="New checklist item"
                className="h-8 flex-1 bg-transparent text-[13px] text-ink placeholder:text-ink-muted outline-none"
              />
            </form>
          </section>

          <hr className="border-hairline" />

          {/* Notes Block */}
          <section aria-label="Task notes">
            <label
              htmlFor="peek-notes"
              className="mb-2 block text-[11.5px] font-semibold uppercase tracking-[0.05em] text-ink-muted"
            >
              Notes
            </label>
            <textarea
              id="peek-notes"
              rows={7}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                scheduleTextSave(title, e.target.value);
              }}
              placeholder="Write context, links, or scratchpad notes…"
              className="w-full resize-y rounded-xl border border-hairline bg-subtle/50 p-3 text-[13.5px] leading-relaxed text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:bg-canvas outline-none"
            />
          </section>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between border-t border-hairline bg-subtle px-5 py-2.5 text-[11.5px] text-ink-muted">
          <span>Created {formatRelativeTime(task.createdAt)}</span>
          {task.reminderSentAt ? (
            <span>Reminded {formatRelativeTime(task.reminderSentAt)}</span>
          ) : (
            <span>Updated {formatRelativeTime(task.updatedAt)}</span>
          )}
        </div>
      </aside>
    </>
  );
}
