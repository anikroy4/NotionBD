import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  CalendarClock,
  CalendarDays,
  Columns3,
  Inbox,
  Layers,
  List,
  Mail,
  Plus,
  Search,
  Settings,
  Sparkles,
  Star,
  Sun,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import ModalDialog from '../ui/ModalDialog';
import {
  addToast,
  openTaskDrawer,
  setActiveViewMode,
  setCommandPaletteOpen,
  setCreatePageModalOpen,
} from '../../store/slices/uiSlice';
import { createTask, sendDailyDigest } from '../../store/slices/tasksSlice';
import { STATUS_META } from '../../lib/constants';
import { parseQuickTaskInput } from '../../lib/quickParser';

export default function CommandPaletteModal() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const open = useSelector((s) => s.ui.commandPaletteOpen);
  const pages = useSelector((s) => s.pages.items);
  const tasks = useSelector((s) => s.tasks.items);

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  const close = () => {
    setQuery('');
    setActiveIndex(0);
    dispatch(setCommandPaletteOpen(false));
  };

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo(() => {
    const rawTrimmed = query.trim();
    const q = rawTrimmed.toLowerCase();
    const result = [];

    // Instant Smart Task Creation right inside Command Palette!
    if (rawTrimmed.length >= 2) {
      const parsed = parseQuickTaskInput(rawTrimmed);
      result.push({
        id: 'quick-create-task',
        group: 'Create',
        label: `Add task "${parsed.title || rawTrimmed}"`,
        meta: [
          parsed.priority ? `!${parsed.priority}` : null,
          parsed.dueDate ? `@${parsed.dueDate}` : null,
          parsed.estimateMinutes ? `~${parsed.estimateMinutes}m` : null,
        ]
          .filter(Boolean)
          .join(' '),
        icon: Sparkles,
        action: async () => {
          const res = await dispatch(
            createTask({
              title: parsed.title || rawTrimmed,
              priority: parsed.priority || 'medium',
              dueDate: parsed.dueDate || null,
              estimateMinutes: parsed.estimateMinutes || 0,
              tags: parsed.tags,
            })
          );
          if (createTask.fulfilled.match(res)) {
            dispatch(addToast({ message: `Created "${res.payload.title}"` }));
            dispatch(openTaskDrawer(res.payload.id));
          }
        },
      });
    }

    const actions = [
      {
        id: 'act-new-page',
        group: 'Actions',
        label: 'Create a new space',
        icon: Plus,
        action: () => dispatch(setCreatePageModalOpen(true)),
      },
      {
        id: 'act-digest',
        group: 'Actions',
        label: 'Send daily focus digest email (Nodemailer)',
        icon: Mail,
        action: async () => {
          const res = await dispatch(sendDailyDigest());
          if (sendDailyDigest.fulfilled.match(res)) {
            dispatch(
              addToast({
                message: res.payload.message,
                tone: 'mail',
                actionLabel: res.payload.emailPreviewUrl ? 'Preview email' : null,
                actionUrl: res.payload.emailPreviewUrl || null,
              })
            );
          }
        },
      },
      {
        id: 'view-list',
        group: 'Switch Layout',
        label: 'Switch to List view',
        meta: 'Key 1',
        icon: List,
        action: () => dispatch(setActiveViewMode('list')),
      },
      {
        id: 'view-board',
        group: 'Switch Layout',
        label: 'Switch to Kanban Board view',
        meta: 'Key 2',
        icon: Columns3,
        action: () => dispatch(setActiveViewMode('board')),
      },
      {
        id: 'view-week',
        group: 'Switch Layout',
        label: 'Switch to 7-Day Week Planner',
        meta: 'Key 3',
        icon: CalendarDays,
        action: () => dispatch(setActiveViewMode('week')),
      },
      {
        id: 'view-table',
        group: 'Switch Layout',
        label: 'Switch to Database Table view',
        meta: 'Key 4',
        icon: Table2,
        action: () => dispatch(setActiveViewMode('table')),
      },
    ];

    for (const act of actions) {
      if (!q || act.label.toLowerCase().includes(q)) result.push(act);
    }

    for (const p of pages) {
      if (!q || p.title.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q)) {
        result.push({
          id: `page-${p.id}`,
          group: 'Spaces',
          label: p.title,
          emoji: p.icon || '📄',
          meta: 'Space',
          action: () => navigate(`/workspace/page/${p.id}`),
        });
      }
    }

    const activeTasks = tasks.filter((t) => !t.isTrashed);
    const matchingTasks = activeTasks
      .filter((t) => {
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          (t.notes || '').toLowerCase().includes(q) ||
          (t.tags || []).some((tag) => tag.toLowerCase().includes(q))
        );
      })
      .slice(0, q ? 12 : 5);

    for (const t of matchingTasks) {
      result.push({
        id: `task-${t.id}`,
        group: 'Tasks',
        label: t.title,
        status: t.status,
        meta: STATUS_META[t.status]?.label,
        action: () => dispatch(openTaskDrawer(t.id)),
      });
    }

    const quickNav = [
      { id: 'nav-today', group: 'Navigate', label: 'My Day', icon: Sun, action: () => navigate('/workspace/today') },
      { id: 'nav-inbox', group: 'Navigate', label: 'Inbox', icon: Inbox, action: () => navigate('/workspace/inbox') },
      { id: 'nav-upcoming', group: 'Navigate', label: 'Upcoming', icon: CalendarClock, action: () => navigate('/workspace/upcoming') },
      { id: 'nav-all', group: 'Navigate', label: 'All Tasks', icon: Layers, action: () => navigate('/workspace/all') },
      { id: 'nav-favorites', group: 'Navigate', label: 'Starred', icon: Star, action: () => navigate('/workspace/favorites') },
      { id: 'nav-trash', group: 'Navigate', label: 'Trash', icon: Trash2, action: () => navigate('/workspace/trash') },
      { id: 'nav-settings', group: 'Navigate', label: 'Workspace Settings', icon: Settings, action: () => navigate('/workspace/settings') },
    ];

    for (const nav of quickNav) {
      if (!q || nav.label.toLowerCase().includes(q)) result.push(nav);
    }

    return result;
  }, [query, pages, tasks, navigate, dispatch]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[activeIndex]) {
      e.preventDefault();
      const chosen = items[activeIndex];
      close();
      chosen.action();
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={close}
      ariaLabel="Quick search and command palette"
      className="w-[580px]"
    >
      <div className="flex flex-col max-h-[72dvh]" onKeyDown={handleKeyDown}>
        <div className="flex items-center gap-2.5 border-b border-hairline px-4 py-3">
          <Search aria-hidden="true" className="h-4 w-4 text-accent shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to anything, or type a new task (e.g. Call client @today !high)…"
            aria-label="Search or create task"
            className="h-7 flex-1 bg-transparent text-[14px] text-ink placeholder:text-ink-muted outline-none"
          />
          <button
            type="button"
            onClick={close}
            aria-label="Close palette"
            className="flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:bg-hover hover:text-ink"
          >
            <X aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-y-auto p-2 flex-1">
          {items.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-ink-muted">No matches found.</p>
          ) : (
            items.map((item, idx) => {
              const showGroup = idx === 0 || items[idx - 1].group !== item.group;
              const Icon = item.icon;
              const isSelected = idx === activeIndex;

              return (
                <div key={item.id}>
                  {showGroup && (
                    <div className="px-2.5 pt-2.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      close();
                      item.action();
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13.5px] transition-colors ${
                      isSelected ? 'bg-active text-ink' : 'text-ink-secondary hover:bg-hover hover:text-ink'
                    }`}
                  >
                    {item.emoji ? (
                      <span aria-hidden="true" className="text-[14px] leading-none shrink-0">
                        {item.emoji}
                      </span>
                    ) : item.status ? (
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-full shrink-0 ${STATUS_META[item.status]?.dotClass}`}
                      />
                    ) : Icon ? (
                      <Icon
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 ${
                          item.id === 'quick-create-task' ? 'text-accent' : 'opacity-75'
                        }`}
                      />
                    ) : null}

                    <span className="flex-1 truncate text-ink">{item.label}</span>
                    {item.meta && (
                      <span className="font-mono text-[11px] text-ink-muted shrink-0">
                        {item.meta}
                      </span>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-hairline bg-subtle px-4 py-2 text-[11.5px] text-ink-muted">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="rounded bg-kbd px-1 py-0.5 font-mono text-[10px] border border-hairline">↑↓</kbd>{' '}
              move
            </span>
            <span>
              <kbd className="rounded bg-kbd px-1 py-0.5 font-mono text-[10px] border border-hairline">↵</kbd>{' '}
              select
            </span>
          </div>
          <span>
            <kbd className="rounded bg-kbd px-1 py-0.5 font-mono text-[10px] border border-hairline">Esc</kbd>{' '}
            close
          </span>
        </div>
      </div>
    </ModalDialog>
  );
}
