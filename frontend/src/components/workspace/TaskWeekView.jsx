import { useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Clock, Inbox, Play, Plus } from 'lucide-react';
import NotionCheckbox from '../ui/NotionCheckbox';
import {
  createTask,
  optimisticUpdateTask,
  updateTask,
} from '../../store/slices/tasksSlice';
import { addToast, openTaskDrawer, startFocusTimer } from '../../store/slices/uiSlice';
import {
  formatMinutes,
  getNextWeekDays,
  PRIORITY_META,
  toDateInputValue,
} from '../../lib/constants';

/**
 * 7-Day Visual Week Planner — drag & drop tasks across days to timebox effortlessly.
 */
export default function TaskWeekView({
  tasks,
  defaultPageId = null,
  defaultFavorite = false,
}) {
  const dispatch = useDispatch();
  const days = useMemo(() => getNextWeekDays(7), []);
  const dayKeySet = useMemo(() => new Set(days.map((d) => d.dateKey)), [days]);

  const [draggedId, setDraggedId] = useState(null);
  const [dragTargetKey, setDragTargetKey] = useState(null);
  const [addingDayKey, setAddingDayKey] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');

  const grouped = useMemo(() => {
    const byDay = new Map(days.map((d) => [d.dateKey, []]));
    const unscheduled = [];

    for (const t of tasks) {
      const key = toDateInputValue(t.dueDate);
      if (key && dayKeySet.has(key)) {
        byDay.get(key).push(t);
      } else if (!t.dueDate) {
        unscheduled.push(t);
      } else if (t.status !== 'done' && key < days[0].dateKey) {
        // Show overdue tasks in Today so nothing slips through cracks
        byDay.get(days[0].dateKey).unshift(t);
      }
    }

    return { byDay, unscheduled };
  }, [tasks, days, dayKeySet]);

  const handleToggleDone = (task) => {
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    dispatch(optimisticUpdateTask({ id: task.id, changes: { status: nextStatus } }));
    dispatch(updateTask({ id: task.id, changes: { status: nextStatus } }));
  };

  const handleDropOnDay = (dateKey) => {
    setDragTargetKey(null);
    if (!draggedId) return;
    const taskId = draggedId;
    setDraggedId(null);

    const dueDate = dateKey === '__unscheduled__' ? null : dateKey;
    dispatch(
      optimisticUpdateTask({
        id: taskId,
        changes: { dueDate: dueDate ? `${dueDate}T12:00:00.000Z` : null },
      })
    );
    dispatch(updateTask({ id: taskId, changes: { dueDate } }));
  };

  const handleQuickAddForDay = async (dateKey) => {
    const title = draftTitle.trim();
    if (!title) {
      setAddingDayKey(null);
      return;
    }
    const res = await dispatch(
      createTask({
        title,
        dueDate: dateKey === '__unscheduled__' ? null : dateKey,
        page: defaultPageId ?? null,
        isFavorite: Boolean(defaultFavorite),
      })
    );
    if (createTask.fulfilled.match(res)) {
      setDraftTitle('');
      setAddingDayKey(null);
    } else {
      dispatch(addToast({ message: res.payload || 'Could not add task', tone: 'error' }));
    }
  };

  const renderTaskChip = (task) => {
    const prio = PRIORITY_META[task.priority];
    return (
      <div
        key={task.id}
        draggable
        onDragStart={() => setDraggedId(task.id)}
        onDragEnd={() => {
          setDraggedId(null);
          setDragTargetKey(null);
        }}
        onClick={() => dispatch(openTaskDrawer(task.id))}
        className={`group cursor-pointer rounded-xl border border-l-[3px] border-hairline ${prio.barClass} bg-elevated p-2.5 shadow-[var(--shadow-card)] transition-all hover:border-strong ${
          draggedId === task.id ? 'opacity-40' : ''
        }`}
      >
        <div className="flex items-start gap-1">
          <div className="-ml-1 -mt-0.5">
            <NotionCheckbox
              size="sm"
              checked={task.status === 'done'}
              onChange={() => handleToggleDone(task)}
              label={`Toggle ${task.title}`}
            />
          </div>
          <p
            className={`flex-1 text-[12.5px] font-medium leading-snug ${
              task.status === 'done' ? 'text-ink-muted line-through' : 'text-ink'
            }`}
          >
            {task.icon ? `${task.icon} ` : ''}
            {task.title}
          </p>
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-1 pl-5">
          <div className="flex items-center gap-1.5">
            {task.estimateMinutes > 0 && (
              <span className="inline-flex items-center gap-0.5 font-mono text-[10.5px] text-ink-muted">
                <Clock aria-hidden="true" className="h-2.5 w-2.5" />
                {formatMinutes(task.estimateMinutes)}
              </span>
            )}
            <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${prio.pillClass}`}>
              {prio.label}
            </span>
          </div>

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
              className="flex h-5 w-5 items-center justify-center rounded text-ink-muted opacity-0 group-hover:opacity-100 hover:bg-accent-soft hover:text-accent"
            >
              <Play aria-hidden="true" className="h-2.5 w-2.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <p className="text-[12.5px] text-ink-secondary">
        Drag any task onto a day to reschedule it instantly.
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {days.map((day) => {
          const dayTasks = grouped.byDay.get(day.dateKey) || [];
          const totalMins = dayTasks
            .filter((t) => t.status !== 'done')
            .reduce((acc, t) => acc + (t.estimateMinutes || 0), 0);
          const isOver = dragTargetKey === day.dateKey;

          return (
            <section
              key={day.dateKey}
              aria-label={`${day.weekday}, ${day.monthShort} ${day.dayNum}`}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragTargetKey !== day.dateKey) setDragTargetKey(day.dateKey);
              }}
              onDragLeave={() => {
                if (dragTargetKey === day.dateKey) setDragTargetKey(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                handleDropOnDay(day.dateKey);
              }}
              className={`flex min-h-[210px] flex-col rounded-2xl border p-3 transition-colors ${
                isOver
                  ? 'border-accent bg-accent-soft/40'
                  : day.isToday
                    ? 'border-accent/40 bg-accent-soft/15'
                    : 'border-hairline bg-subtle/75'
              }`}
            >
              <div className="mb-2.5 flex items-baseline justify-between">
                <div className="flex items-baseline gap-1.5">
                  <span
                    className={`font-display text-[13.5px] font-bold ${
                      day.isToday ? 'text-accent' : 'text-ink'
                    }`}
                  >
                    {day.weekday}
                  </span>
                  <span className="text-[12px] text-ink-muted">
                    {day.monthShort} {day.dayNum}
                  </span>
                </div>
                {totalMins > 0 && (
                  <span className="font-mono text-[11px] text-ink-muted">
                    {formatMinutes(totalMins)}
                  </span>
                )}
              </div>

              <div className="flex-1 space-y-2">
                {dayTasks.length === 0 ? (
                  <p className="py-6 text-center text-[12px] text-ink-muted">Open day</p>
                ) : (
                  dayTasks.map(renderTaskChip)
                )}
              </div>

              <div className="mt-2 pt-1">
                {addingDayKey === day.dateKey ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleQuickAddForDay(day.dateKey);
                    }}
                    className="rounded-lg border border-accent bg-canvas p-2"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setAddingDayKey(null);
                          setDraftTitle('');
                        }
                      }}
                      placeholder="Add task…"
                      aria-label={`Add task for ${day.weekday}`}
                      className="w-full bg-transparent text-[12.5px] text-ink placeholder:text-ink-muted outline-none"
                    />
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAddingDayKey(day.dateKey);
                      setDraftTitle('');
                    }}
                    className="flex h-7 w-full items-center gap-1 rounded-lg px-2 text-[12px] text-ink-muted hover:bg-canvas hover:text-ink"
                  >
                    <Plus aria-hidden="true" className="h-3 w-3" />
                    <span>Add</span>
                  </button>
                )}
              </div>
            </section>
          );
        })}

        {/* Unscheduled Backlog Column */}
        <section
          aria-label="Unscheduled backlog"
          onDragOver={(e) => {
            e.preventDefault();
            if (dragTargetKey !== '__unscheduled__') setDragTargetKey('__unscheduled__');
          }}
          onDragLeave={() => {
            if (dragTargetKey === '__unscheduled__') setDragTargetKey(null);
          }}
          onDrop={(e) => {
            e.preventDefault();
            handleDropOnDay('__unscheduled__');
          }}
          className={`flex min-h-[210px] flex-col rounded-2xl border border-dashed p-3 transition-colors ${
            dragTargetKey === '__unscheduled__'
              ? 'border-accent bg-accent-soft/40'
              : 'border-strong/70 bg-subtle/40'
          }`}
        >
          <div className="mb-2.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-display text-[13.5px] font-bold text-ink-secondary">
              <Inbox aria-hidden="true" className="h-3.5 w-3.5" />
              Unscheduled
            </span>
            <span className="font-mono text-[11px] text-ink-muted">
              {grouped.unscheduled.length}
            </span>
          </div>

          <div className="flex-1 space-y-2">
            {grouped.unscheduled.length === 0 ? (
              <p className="py-6 text-center text-[12px] text-ink-muted">
                All tasks are scheduled!
              </p>
            ) : (
              grouped.unscheduled.map(renderTaskChip)
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
