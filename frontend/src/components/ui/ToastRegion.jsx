import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, AlertCircle, ExternalLink, RotateCcw, X, Mail } from 'lucide-react';
import { removeToast } from '../../store/slices/uiSlice';
import { restoreTask } from '../../store/slices/tasksSlice';

export default function ToastRegion() {
  const dispatch = useDispatch();
  const toasts = useSelector((state) => state.ui.toasts);

  useEffect(() => {
    if (!toasts.length) return undefined;
    const timers = toasts.map((toast) =>
      window.setTimeout(() => {
        dispatch(removeToast(toast.id));
      }, toast.actionUrl || toast.undoTaskId ? 9000 : 4200)
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [toasts, dispatch]);

  const handleUndo = async (toast) => {
    dispatch(removeToast(toast.id));
    await dispatch(restoreTask(toast.undoTaskId));
  };

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-[390px] pointer-events-none"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'error'
            ? AlertCircle
            : toast.tone === 'mail'
              ? Mail
              : CheckCircle2;

        return (
          <div
            key={toast.id}
            role={toast.tone === 'error' ? 'alert' : 'status'}
            className="pointer-events-auto flex items-start gap-2.5 rounded-xl border border-hairline bg-elevated px-3.5 py-2.5 text-[13px] text-ink shadow-[var(--shadow-popover)]"
          >
            <Icon
              aria-hidden="true"
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                toast.tone === 'error'
                  ? 'text-danger'
                  : toast.tone === 'mail'
                    ? 'text-accent'
                    : 'text-[var(--status-done-dot)]'
              }`}
            />
            <div className="min-w-0 flex-1">
              <p className="leading-snug">{toast.message}</p>
              <div className="mt-1 flex items-center gap-3">
                {toast.undoTaskId && (
                  <button
                    type="button"
                    onClick={() => handleUndo(toast)}
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-accent hover:underline"
                  >
                    <RotateCcw aria-hidden="true" className="h-3 w-3" />
                    Undo
                  </button>
                )}
                {toast.actionUrl && (
                  <a
                    href={toast.actionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-accent hover:underline"
                  >
                    {toast.actionLabel || 'Open email preview'}
                    <ExternalLink aria-hidden="true" className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => dispatch(removeToast(toast.id))}
              aria-label="Dismiss notification"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-hover hover:text-ink"
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
