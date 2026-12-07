import { useDispatch, useSelector } from 'react-redux';
import { Keyboard, Menu, PanelLeftOpen, Search, Star } from 'lucide-react';
import {
  setCommandPaletteOpen,
  setMobileSidebarOpen,
  setShortcutsModalOpen,
  toggleSidebar,
} from '../../store/slices/uiSlice';
import { updatePage } from '../../store/slices/pagesSlice';
import FocusTimerPill from '../workspace/FocusTimerPill';

export default function Topbar({ icon, title, page, subtitleChip }) {
  const dispatch = useDispatch();
  const sidebarCollapsed = useSelector((s) => s.ui.sidebarCollapsed);

  return (
    <header className="sticky top-0 z-20 flex h-[52px] shrink-0 items-center justify-between gap-3 border-b border-hairline bg-canvas/92 px-4 md:px-6 backdrop-blur-md">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={() => dispatch(setMobileSidebarOpen(true))}
          aria-label="Open navigation menu"
          className="flex lg:hidden h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-hover hover:text-ink"
        >
          <Menu aria-hidden="true" className="h-4 w-4" />
        </button>

        {sidebarCollapsed && (
          <button
            type="button"
            onClick={() => dispatch(toggleSidebar())}
            aria-label="Expand sidebar"
            title="Expand sidebar (B)"
            className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-hover hover:text-ink"
          >
            <PanelLeftOpen aria-hidden="true" className="h-4 w-4" />
          </button>
        )}

        <div className="flex min-w-0 items-center gap-2">
          {icon && (
            <span aria-hidden="true" className="text-[16px] leading-none shrink-0">
              {icon}
            </span>
          )}
          <span className="truncate font-display text-[14px] font-semibold tracking-[-0.015em] text-ink">
            {title}
          </span>
          {subtitleChip && (
            <span className="hidden md:inline-flex items-center rounded-full bg-subtle border border-hairline px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
              {subtitleChip}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <FocusTimerPill />

        {page && (
          <button
            type="button"
            onClick={() =>
              dispatch(updatePage({ id: page.id, changes: { isFavorite: !page.isFavorite } }))
            }
            aria-label={page.isFavorite ? 'Unpin space' : 'Pin space to favorites'}
            aria-pressed={page.isFavorite}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-hover hover:text-ink"
          >
            <Star
              aria-hidden="true"
              className={`h-4 w-4 ${page.isFavorite ? 'fill-amber-400 text-amber-500' : ''}`}
            />
          </button>
        )}

        <button
          type="button"
          onClick={() => dispatch(setShortcutsModalOpen(true))}
          aria-label="Keyboard shortcuts"
          title="Keyboard shortcuts (?)"
          className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-hover hover:text-ink"
        >
          <Keyboard aria-hidden="true" className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => dispatch(setCommandPaletteOpen(true))}
          aria-label="Open command palette"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-hairline bg-subtle px-2.5 text-[12px] text-ink-secondary transition-colors hover:border-strong hover:text-ink"
        >
          <Search aria-hidden="true" className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="hidden md:inline font-mono text-[10px] text-ink-muted">⌘K</kbd>
        </button>
      </div>
    </header>
  );
}
