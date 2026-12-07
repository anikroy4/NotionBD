import { useDispatch, useSelector } from 'react-redux';
import { Keyboard, Sparkles, X } from 'lucide-react';
import ModalDialog from '../ui/ModalDialog';
import { setShortcutsModalOpen } from '../../store/slices/uiSlice';

const SHORTCUTS = [
  { keys: ['Ctrl', 'K'], desc: 'Open Quick Command Palette & Search' },
  { keys: ['N'], desc: 'Focus Natural-Language Quick Add Bar' },
  { keys: ['1', '2', '3', '4'], desc: 'Switch views: List, Board, Week, Table' },
  { keys: ['B'], desc: 'Collapse or expand left sidebar' },
  { keys: ['?'], desc: 'Open this shortcuts cheatsheet' },
  { keys: ['Esc'], desc: 'Close drawer, modal, or clear multi-selection' },
];

const TOKENS = [
  { token: '@today / @tomorrow / @fri', desc: 'Schedule due date automatically' },
  { token: '!urgent / !high / !low', desc: 'Set task priority inline' },
  { token: '#design #work', desc: 'Attach one or more tags' },
  { token: '~25m / ~1.5h', desc: 'Set time estimate for focus & week planning' },
];

export default function ShortcutsModal() {
  const dispatch = useDispatch();
  const open = useSelector((s) => s.ui.shortcutsModalOpen);

  const close = () => dispatch(setShortcutsModalOpen(false));

  return (
    <ModalDialog
      open={open}
      onClose={close}
      labelledBy="shortcuts-modal-title"
      className="w-[490px]"
    >
      <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Keyboard aria-hidden="true" className="h-4 w-4 text-accent" />
          <h1 id="shortcuts-modal-title" className="text-[15px] font-bold text-ink">
            Speed Shortcuts &amp; Smart Syntax
          </h1>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Close shortcuts guide"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-hover hover:text-ink"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      <div className="p-5 space-y-5 overflow-y-auto">
        <div>
          <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
            Keyboard Navigation
          </p>
          <ul className="space-y-2">
            {SHORTCUTS.map((row) => (
              <li
                key={row.desc}
                className="flex items-center justify-between gap-3 text-[13px] text-ink"
              >
                <span className="text-ink-secondary">{row.desc}</span>
                <span className="flex items-center gap-1 shrink-0">
                  {row.keys.map((k) => (
                    <kbd
                      key={k}
                      className="rounded-md border border-hairline bg-kbd px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink"
                    >
                      {k}
                    </kbd>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-hairline bg-subtle p-3.5">
          <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-accent">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
            Smart Quick-Capture Syntax
          </p>
          <ul className="space-y-2">
            {TOKENS.map((t) => (
              <li
                key={t.token}
                className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]"
              >
                <code className="rounded bg-canvas border border-hairline px-1.5 py-0.5 font-mono text-[11.5px] text-accent">
                  {t.token}
                </code>
                <span className="text-ink-secondary">{t.desc}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </ModalDialog>
  );
}
