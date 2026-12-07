import { useDispatch, useSelector } from 'react-redux';
import { Calendar, CheckCircle2, Flag, FolderInput, Trash2, X } from 'lucide-react';
import {
  bulkUpdateTasks,
  optimisticBulkUpdate,
} from '../../store/slices/tasksSlice';
import { addToast, clearSelectedTasks } from '../../store/slices/uiSlice';
import { offsetDateInput, PRIORITY_META, PRIORITY_ORDER } from '../../lib/constants';

export default function BulkActionBar() {
  const dispatch = useDispatch();
  const selectedIds = useSelector((s) => s.ui.selectedTaskIds);
  const pages = useSelector((s) => s.pages.items);

  if (!selectedIds.length) return null;

  const runBulk = async (changes, successMsg) => {
    const ids = [...selectedIds];
    dispatch(optimisticBulkUpdate({ ids, changes }));
    dispatch(clearSelectedTasks());
    const res = await dispatch(bulkUpdateTasks({ ids, changes }));
    if (bulkUpdateTasks.fulfilled.match(res)) {
      dispatch(addToast({ message: successMsg }));
    } else {
      dispatch(addToast({ message: res.payload || 'Bulk update failed', tone: 'error' }));
    }
  };

  return (
    <div
      role="region"
      aria-label="Bulk task actions"
      className="fixed bottom-5 left-1/2 z-30 -translate-x-1/2 flex flex-wrap items-center gap-1.5 rounded-2xl border border-hairline bg-elevated px-3 py-2 text-[12.5px] text-ink shadow-[var(--shadow-popover)] max-w-[calc(100vw-24px)]"
    >
      <span className="inline-flex h-6 items-center rounded-lg bg-accent px-2 font-mono text-[11.5px] font-semibold text-white">
        {selectedIds.length} selected
      </span>

      <button
        type="button"
        onClick={() => runBulk({ status: 'done' }, `Completed ${selectedIds.length} task(s)`)}
        className="inline-flex h-7 items-center gap-1 rounded-lg px-2.5 font-medium text-ink hover:bg-hover"
      >
        <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 text-[var(--status-done-dot)]" />
        <span>Done</span>
      </button>

      <button
        type="button"
        onClick={() =>
          runBulk({ dueDate: offsetDateInput(0) }, `Moved ${selectedIds.length} task(s) to Today`)
        }
        className="inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-ink hover:bg-hover"
      >
        <Calendar aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
        <span>Today</span>
      </button>

      <label className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-ink hover:bg-hover cursor-pointer">
        <Flag aria-hidden="true" className="h-3.5 w-3.5 text-ink-muted" />
        <select
          aria-label="Set priority for selected tasks"
          defaultValue=""
          onChange={(e) => {
            if (!e.target.value) return;
            runBulk(
              { priority: e.target.value },
              `Updated priority to ${PRIORITY_META[e.target.value].label}`
            );
            e.target.value = '';
          }}
          className="bg-transparent text-[12.5px] text-ink outline-none cursor-pointer"
        >
          <option value="" disabled className="bg-elevated">Priority</option>
          {PRIORITY_ORDER.map((p) => (
            <option key={p} value={p} className="bg-elevated">
              {PRIORITY_META[p].label}
            </option>
          ))}
        </select>
      </label>

      <label className="hidden sm:inline-flex h-7 items-center gap-1 rounded-lg px-2 text-ink hover:bg-hover cursor-pointer">
        <FolderInput aria-hidden="true" className="h-3.5 w-3.5 text-ink-muted" />
        <select
          aria-label="Move selected tasks to page"
          defaultValue=""
          onChange={(e) => {
            if (!e.target.value) return;
            const target = e.target.value === '__inbox__' ? null : e.target.value;
            runBulk({ page: target }, `Moved ${selectedIds.length} task(s)`);
            e.target.value = '';
          }}
          className="bg-transparent text-[12.5px] text-ink outline-none cursor-pointer max-w-[120px]"
        >
          <option value="" disabled className="bg-elevated">Move to</option>
          <option value="__inbox__" className="bg-elevated">Inbox</option>
          {pages.map((p) => (
            <option key={p.id} value={p.id} className="bg-elevated">
              {p.icon} {p.title}
            </option>
          ))}
        </select>
      </label>

      <button
        type="button"
        onClick={() => runBulk({ isTrashed: true }, `Moved ${selectedIds.length} task(s) to Trash`)}
        className="inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-danger hover:bg-danger-soft"
      >
        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
        <span>Trash</span>
      </button>

      <button
        type="button"
        onClick={() => dispatch(clearSelectedTasks())}
        aria-label="Clear selection"
        className="ml-0.5 flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-hover hover:text-ink"
      >
        <X aria-hidden="true" className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
