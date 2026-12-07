import { useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  Calendar,
  Clock,
  CornerDownLeft,
  Flag,
  Hash,
  Plus,
  Sparkles,
} from 'lucide-react';
import { createTask } from '../../store/slices/tasksSlice';
import { addToast } from '../../store/slices/uiSlice';
import { parseQuickTaskInput } from '../../lib/quickParser';
import {
  formatDueDate,
  formatMinutes,
  offsetDateInput,
  PRIORITY_META,
} from '../../lib/constants';

export default function SmartCaptureBar({
  inputRef,
  defaultPageId = null,
  defaultDueDate = null,
  defaultFavorite = false,
  placeholder = 'Add a task… try "Ship hero section @today !high #ui ~30m"',
}) {
  const dispatch = useDispatch();
  const [raw, setRaw] = useState('');
  const [manualPriority, setManualPriority] = useState(null);
  const [manualDue, setManualDue] = useState(null);
  const [manualEstimate, setManualEstimate] = useState(0);
  const [focused, setFocused] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const parsed = useMemo(() => parseQuickTaskInput(raw), [raw]);

  const effectivePriority = parsed.priority || manualPriority || 'medium';
  const effectiveDue = parsed.dueDate ?? manualDue ?? defaultDueDate ?? null;
  const effectiveEstimate = parsed.estimateMinutes || manualEstimate || 0;

  const dueDisplay = formatDueDate(effectiveDue);

  const cyclePriority = () => {
    const seq = ['medium', 'high', 'urgent', 'low'];
    const next = seq[(seq.indexOf(effectivePriority) + 1) % seq.length];
    setManualPriority(next);
  };

  const toggleDuePreset = (days) => {
    const target = offsetDateInput(days);
    setManualDue((prev) => (prev === target ? null : target));
  };

  const cycleEstimate = () => {
    const seq = [0, 15, 25, 45, 60];
    const next = seq[(seq.indexOf(effectiveEstimate) + 1) % seq.length];
    setManualEstimate(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanTitle = parsed.title || raw.trim();
    if (!cleanTitle || submitting) return;

    setSubmitting(true);
    const res = await dispatch(
      createTask({
        title: cleanTitle,
        page: defaultPageId ?? null,
        priority: effectivePriority,
        dueDate: effectiveDue,
        estimateMinutes: effectiveEstimate,
        tags: parsed.tags,
        isFavorite: Boolean(defaultFavorite),
      })
    );
    setSubmitting(false);

    if (createTask.fulfilled.match(res)) {
      setRaw('');
      setManualPriority(null);
      setManualDue(null);
      setManualEstimate(0);
    } else {
      dispatch(addToast({ message: res.payload || 'Could not add task', tone: 'error' }));
    }
  };

  const showToolbar = focused || raw.length > 0 || manualPriority || manualDue || manualEstimate > 0;

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-xl border transition-all duration-150 ${
        focused
          ? 'border-accent bg-canvas shadow-[0_0_0_3px_var(--accent-ring)]'
          : 'border-hairline bg-subtle/85 hover:border-strong hover:bg-canvas'
      }`}
    >
      <div className="flex items-center gap-2.5 px-3.5 py-2.5">
        <span
          aria-hidden="true"
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors ${
            focused ? 'bg-accent text-white' : 'bg-accent-soft text-accent'
          }`}
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
        </span>

        <input
          ref={inputRef}
          type="text"
          value={raw}
          onFocus={() => setFocused(true)}
          onBlur={() => window.setTimeout(() => setFocused(false), 160)}
          onChange={(e) => setRaw(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setRaw('');
              e.currentTarget.blur();
            }
          }}
          placeholder={placeholder}
          aria-label="Quick add task with natural language"
          className="h-7 flex-1 bg-transparent text-[14px] text-ink placeholder:text-ink-muted outline-none"
        />

        {!raw && !focused && (
          <kbd className="hidden sm:inline-flex items-center rounded-md border border-hairline bg-kbd px-1.5 py-0.5 font-mono text-[11px] text-ink-muted">
            N
          </kbd>
        )}

        {raw.trim() && (
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-7 items-center gap-1 rounded-lg bg-accent px-3 text-[12.5px] font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            <span>{submitting ? 'Adding…' : 'Add'}</span>
            <CornerDownLeft aria-hidden="true" className="h-3 w-3 opacity-85" />
          </button>
        )}
      </div>

      {/* Live Parsed Chips & One-Click Controls */}
      {showToolbar && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline/80 px-3.5 py-2 text-[12px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toggleDuePreset(0)}
              className={`inline-flex h-6 items-center gap-1 rounded-md border px-2 font-medium transition-colors ${
                dueDisplay?.tone === 'today'
                  ? 'border-accent/30 bg-accent-soft text-accent'
                  : 'border-hairline bg-canvas text-ink-secondary hover:bg-hover hover:text-ink'
              }`}
            >
              <Calendar aria-hidden="true" className="h-3 w-3" />
              <span>{dueDisplay && dueDisplay.tone !== 'today' ? dueDisplay.label : 'Today'}</span>
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toggleDuePreset(1)}
              className={`inline-flex h-6 items-center gap-1 rounded-md border px-2 transition-colors ${
                manualDue === offsetDateInput(1)
                  ? 'border-accent/30 bg-accent-soft text-accent font-medium'
                  : 'border-hairline bg-canvas text-ink-secondary hover:bg-hover hover:text-ink'
              }`}
            >
              Tomorrow
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={cyclePriority}
              className={`inline-flex h-6 items-center gap-1 rounded-md px-2 font-medium transition-opacity hover:opacity-85 ${PRIORITY_META[effectivePriority].pillClass}`}
            >
              <Flag aria-hidden="true" className="h-3 w-3" />
              <span>{PRIORITY_META[effectivePriority].label}</span>
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={cycleEstimate}
              className={`inline-flex h-6 items-center gap-1 rounded-md border px-2 transition-colors ${
                effectiveEstimate > 0
                  ? 'border-accent/30 bg-accent-soft text-accent font-medium'
                  : 'border-hairline bg-canvas text-ink-secondary hover:bg-hover hover:text-ink'
              }`}
            >
              <Clock aria-hidden="true" className="h-3 w-3" />
              <span>{effectiveEstimate > 0 ? formatMinutes(effectiveEstimate) : 'Estimate'}</span>
            </button>

            {parsed.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex h-6 items-center gap-0.5 rounded-md border border-hairline bg-subtle px-2 text-ink-secondary"
              >
                <Hash aria-hidden="true" className="h-3 w-3 text-accent" />
                {tag}
              </span>
            ))}
          </div>

          <span className="hidden md:inline-flex items-center gap-1 text-[11px] text-ink-muted">
            <Sparkles aria-hidden="true" className="h-3 w-3 text-accent" />
            <span>Shortcuts: @today !high #tag ~25m</span>
          </span>
        </div>
      )}
    </form>
  );
}
