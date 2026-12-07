import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RotateCcw, Search, Trash2 } from 'lucide-react';
import Topbar from '../../components/layout/Topbar';
import ModalDialog from '../../components/ui/ModalDialog';
import {
  deleteTaskPermanently,
  emptyTrash,
  restoreTask,
} from '../../store/slices/tasksSlice';
import { addToast } from '../../store/slices/uiSlice';
import { formatRelativeTime } from '../../lib/constants';

export default function TrashPage() {
  const dispatch = useDispatch();
  const tasks = useSelector((s) => s.tasks.items);
  const [query, setQuery] = useState('');
  const [confirmEmptyOpen, setConfirmEmptyOpen] = useState(false);

  useEffect(() => {
    document.title = 'Trash | NotionBD';
  }, []);

  const trashedTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks
      .filter((t) => t.isTrashed)
      .filter((t) => !q || t.title.toLowerCase().includes(q));
  }, [tasks, query]);

  const handleRestore = async (task) => {
    const res = await dispatch(restoreTask(task.id));
    if (restoreTask.fulfilled.match(res)) {
      dispatch(addToast({ message: `Restored "${task.title}"` }));
    }
  };

  const handleDelete = async (task) => {
    const res = await dispatch(deleteTaskPermanently(task.id));
    if (deleteTaskPermanently.fulfilled.match(res)) {
      dispatch(addToast({ message: `Permanently deleted "${task.title}"` }));
    }
  };

  const handleEmptyTrash = async () => {
    setConfirmEmptyOpen(false);
    const res = await dispatch(emptyTrash());
    if (emptyTrash.fulfilled.match(res)) {
      dispatch(addToast({ message: res.payload.message || 'Trash emptied' }));
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <Topbar icon="🗑️" title="Trash" />

      <main id="workspace-main" className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[820px] px-5 sm:px-12 py-10">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 tabIndex={-1} className="text-[28px] font-bold tracking-[-0.025em] text-ink">
                Trash
              </h1>
              <p className="mt-1 text-[13.5px] text-ink-secondary">
                Deleted tasks remain here until you restore them or permanently clear them.
              </p>
            </div>

            {trashedTasks.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmEmptyOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--danger-ink)]/30 bg-danger-soft px-3 text-[12.5px] font-medium text-danger hover:opacity-90"
              >
                <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                Empty trash
              </button>
            )}
          </div>

          <div className="relative mb-5">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-muted"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search trashed tasks..."
              aria-label="Search trashed tasks"
              className="h-9 w-full rounded-[6px] border border-hairline bg-canvas pl-8 pr-3 text-[13.5px] text-ink placeholder:text-ink-muted focus:border-accent"
            />
          </div>

          {trashedTasks.length === 0 ? (
            <div className="rounded-lg border border-hairline bg-subtle p-10 text-center">
              <p className="text-[14px] font-medium text-ink">Trash is empty</p>
              <p className="mt-1 text-[13px] text-ink-muted">
                Items you delete from any page or view will appear here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-hairline rounded-lg border border-hairline bg-canvas">
              {trashedTasks.map((task) => (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-hover transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] text-ink">
                      {task.icon ? `${task.icon} ` : ''}
                      {task.title}
                    </p>
                    <p className="text-[12px] text-ink-muted">
                      Moved to Trash {formatRelativeTime(task.trashedAt || task.updatedAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleRestore(task)}
                      className="inline-flex h-7 items-center gap-1 rounded-[5px] border border-hairline bg-canvas px-2.5 text-[12px] font-medium text-ink hover:bg-hover"
                    >
                      <RotateCcw aria-hidden="true" className="h-3 w-3" />
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(task)}
                      aria-label={`Permanently delete ${task.title}`}
                      className="flex h-7 w-7 items-center justify-center rounded-[5px] text-ink-muted hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>

      <ModalDialog
        open={confirmEmptyOpen}
        onClose={() => setConfirmEmptyOpen(false)}
        labelledBy="empty-trash-title"
        className="w-[380px]"
      >
        <div className="p-5">
          <h1 id="empty-trash-title" className="text-[16px] font-semibold text-ink">
            Permanently empty Trash?
          </h1>
          <p className="mt-1.5 text-[13px] text-ink-secondary">
            This will permanently delete all {trashedTasks.length} item(s) in Trash. This action cannot be undone.
          </p>
          <div className="mt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => setConfirmEmptyOpen(false)}
              className="h-8 rounded-[6px] border border-hairline bg-canvas px-3 text-[13px] font-medium text-ink hover:bg-hover"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleEmptyTrash}
              className="h-8 rounded-[6px] bg-danger px-3 text-[13px] font-medium text-white hover:opacity-90"
            >
              Delete forever
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
