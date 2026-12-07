import { useEffect, useRef } from 'react';
import { EMOJI_PRESETS } from '../../lib/constants';

export default function EmojiPickerPopover({ open, onClose, onSelect, currentEmoji, allowClear = false }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        onClose();
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="Choose an icon"
      className="absolute left-0 top-full z-40 mt-1.5 w-[248px] rounded-lg border border-hairline bg-elevated p-2.5 shadow-[var(--shadow-popover)]"
    >
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
          Icons
        </span>
        {allowClear && (
          <button
            type="button"
            onClick={() => {
              onSelect('');
              onClose();
            }}
            className="rounded px-1.5 py-0.5 text-[11px] text-ink-secondary hover:bg-hover hover:text-ink"
          >
            Remove
          </button>
        )}
      </div>
      <div className="grid grid-cols-6 gap-1">
        {EMOJI_PRESETS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => {
              onSelect(emoji);
              onClose();
            }}
            aria-label={`Select icon ${emoji}`}
            className={`flex h-9 w-9 items-center justify-center rounded-md text-[18px] transition-colors hover:bg-hover ${
              currentEmoji === emoji ? 'bg-active ring-1 ring-strong' : ''
            }`}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
