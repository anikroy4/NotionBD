import { useDispatch, useSelector } from 'react-redux';
import { Check, Coffee, Pause, Play, Square } from 'lucide-react';
import {
  openTaskDrawer,
  stopFocusTimer,
  switchFocusMode,
  toggleFocusTimer,
  addToast,
} from '../../store/slices/uiSlice';
import { logFocusSession } from '../../store/slices/tasksSlice';
import { formatCountdown } from '../../lib/constants';

export default function FocusTimerPill() {
  const dispatch = useDispatch();
  const focusTimer = useSelector((s) => s.ui.focusTimer);
  const task = useSelector((s) =>
    focusTimer.taskId ? s.tasks.items.find((t) => t.id === focusTimer.taskId) : null
  );

  if (!focusTimer.taskId || !task) return null;

  const elapsedMinutes = Math.max(
    1,
    Math.round((focusTimer.totalSeconds - focusTimer.remainingSeconds) / 60)
  );

  const handleFinishAndLog = async (markDone) => {
    const taskId = task.id;
    const mode = focusTimer.mode;
    dispatch(stopFocusTimer());
    if (mode === 'focus') {
      const res = await dispatch(logFocusSession({ taskId, minutes: elapsedMinutes, markDone }));
      if (logFocusSession.fulfilled.match(res)) {
        dispatch(
          addToast({
            message: markDone
              ? `Completed "${task.title}" (+${elapsedMinutes}m focus logged)`
              : `Saved ${elapsedMinutes}m focus on "${task.title}"`,
          })
        );
      }
    }
  };

  const progress =
    focusTimer.totalSeconds > 0
      ? Math.round(((focusTimer.totalSeconds - focusTimer.remainingSeconds) / focusTimer.totalSeconds) * 100)
      : 0;

  return (
    <div
      role="region"
      aria-label="Active focus timer"
      className="flex items-center gap-2 rounded-full border border-accent/35 bg-accent-soft pl-2.5 pr-1.5 py-1 text-[12px] text-ink"
    >
      <span
        aria-hidden="true"
        className={`h-2 w-2 rounded-full shrink-0 ${
          focusTimer.running
            ? focusTimer.mode === 'break'
              ? 'bg-[var(--status-done-dot)] animate-pulse'
              : 'bg-accent animate-pulse'
            : 'bg-ink-muted'
        }`}
      />

      <button
        type="button"
        onClick={() => dispatch(openTaskDrawer(task.id))}
        className="hidden sm:inline max-w-[130px] truncate font-medium text-ink hover:text-accent"
        title={task.title}
      >
        {focusTimer.mode === 'break' ? 'Short Break' : task.title}
      </button>

      <span className="font-mono font-semibold text-accent tabular-nums">
        {formatCountdown(focusTimer.remainingSeconds)}
      </span>

      <div className="hidden md:block h-1 w-10 overflow-hidden rounded-full bg-canvas/70">
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={() => dispatch(toggleFocusTimer())}
          aria-label={focusTimer.running ? 'Pause focus timer' : 'Resume focus timer'}
          className="flex h-6 w-6 items-center justify-center rounded-full text-ink hover:bg-canvas/75"
        >
          {focusTimer.running ? (
            <Pause aria-hidden="true" className="h-3 w-3" />
          ) : (
            <Play aria-hidden="true" className="h-3 w-3" />
          )}
        </button>

        {focusTimer.mode === 'focus' && (
          <>
            <button
              type="button"
              onClick={() => handleFinishAndLog(true)}
              aria-label="Complete task and log focus time"
              title="Complete task & log focus"
              className="flex h-6 w-6 items-center justify-center rounded-full text-[var(--status-done-dot)] hover:bg-canvas/75"
            >
              <Check aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.5} />
            </button>
            <button
              type="button"
              onClick={() => dispatch(switchFocusMode('break'))}
              aria-label="Take a 5 minute break"
              title="5m break"
              className="flex h-6 w-6 items-center justify-center rounded-full text-ink-secondary hover:bg-canvas/75 hover:text-ink"
            >
              <Coffee aria-hidden="true" className="h-3 w-3" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => handleFinishAndLog(false)}
          aria-label="Stop focus timer"
          title="Stop & save session"
          className="flex h-6 w-6 items-center justify-center rounded-full text-ink-secondary hover:bg-danger-soft hover:text-danger"
        >
          <Square aria-hidden="true" className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
