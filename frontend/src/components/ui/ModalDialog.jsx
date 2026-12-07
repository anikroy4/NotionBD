import { useEffect, useRef } from 'react';

/**
 * Native <dialog> modal wrapper following Modern Web Guidance:
 * - Uses showModal() for built-in top layer, focus containment, inert page, and Esc dismissal
 * - Uses closedby="any" for declarative light-dismiss with pointerdown/pointerup fallback
 * - Resets dialog.returnValue on close
 */
export default function ModalDialog({
  open,
  onClose,
  labelledBy,
  ariaLabel,
  lightDismiss = true,
  className = '',
  children,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      if (open) onClose?.();
    };

    dialog.addEventListener('close', handleClose);

    // Fallback for browsers without native HTMLDialogElement.prototype.closedBy (e.g. Safari)
    let cleanupFallback = () => {};
    if (lightDismiss && !('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      const onPointerDown = (e) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e) => {
        if (pressedOutside && isOutside(e) && dialog.open) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupFallback();
    };
  }, [open, onClose, lightDismiss]);

  return (
    <dialog
      ref={dialogRef}
      closedby={lightDismiss ? 'any' : 'closerequest'}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : ariaLabel}
      className={`notion-dialog ${className}`}
    >
      {open ? children : null}
    </dialog>
  );
}
