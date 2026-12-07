import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarClock,
  ChevronsLeft,
  Inbox,
  Keyboard,
  Layers,
  Mail,
  Plus,
  Search,
  Settings,
  Star,
  Sun,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import {
  addToast,
  setCommandPaletteOpen,
  setCreatePageModalOpen,
  setMobileSidebarOpen,
  setShortcutsModalOpen,
  toggleSidebar,
} from '../../store/slices/uiSlice';
import { deletePage, updatePage } from '../../store/slices/pagesSlice';
import { sendDailyDigest } from '../../store/slices/tasksSlice';
import {
  formatMinutes,
  isDueTodayOrOverdue,
  isTodayViewTask,
  isUpcoming,
  PAGE_ACCENTS,
} from '../../lib/constants';
import ModalDialog from '../ui/ModalDialog';

function SidebarItem({ to, icon: Icon, iconColor, label, count, badgeHighlight, onClick }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        `group flex h-[34px] items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] no-underline transition-colors ${
          isActive
            ? 'bg-active font-semibold text-accent'
            : 'text-ink-secondary hover:bg-hover hover:text-ink'
        }`
      }
    >
      <Icon
        aria-hidden="true"
        className={`h-[16px] w-[16px] shrink-0 ${iconColor || ''}`}
        strokeWidth={1.85}
      />
      <span className="truncate flex-1">{label}</span>
      {count > 0 && (
        <span
          className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
            badgeHighlight
              ? 'bg-accent-soft text-accent font-semibold'
              : 'text-ink-muted'
          }`}
        >
          {count}
        </span>
      )}
    </NavLink>
  );
}

export default function Sidebar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const user = useSelector((s) => s.auth.user);
  const pages = useSelector((s) => s.pages.items);
  const tasks = useSelector((s) => s.tasks.items);
  const { sidebarCollapsed, mobileSidebarOpen } = useSelector((s) => s.ui);

  const [sendingDigest, setSendingDigest] = useState(false);
  const [pageToDelete, setPageToDelete] = useState(null);

  const stats = useMemo(() => {
    const active = tasks.filter((t) => !t.isTrashed);
    const open = active.filter((t) => t.status !== 'done');
    const byPage = new Map();
    for (const t of open) {
      if (t.page) byPage.set(t.page, (byPage.get(t.page) || 0) + 1);
    }

    const todayAll = active.filter(isTodayViewTask);
    const todayDone = todayAll.filter((t) => t.status === 'done').length;
    const totalFocusMins = active.reduce((sum, t) => sum + (t.timeSpentMinutes || 0), 0);

    return {
      inbox: open.filter((t) => !t.page).length,
      today: active.filter(isDueTodayOrOverdue).length,
      upcoming: active.filter(isUpcoming).length,
      all: open.length,
      favorites: open.filter((t) => t.isFavorite).length,
      trash: tasks.filter((t) => t.isTrashed).length,
      todayTotal: todayAll.length,
      todayDone,
      totalFocusMins,
      byPage,
    };
  }, [tasks]);

  const favoritePages = useMemo(() => pages.filter((p) => p.isFavorite), [pages]);

  const closeMobile = () => dispatch(setMobileSidebarOpen(false));

  const handleSendDigest = async () => {
    if (sendingDigest) return;
    setSendingDigest(true);
    const res = await dispatch(sendDailyDigest());
    setSendingDigest(false);
    if (sendDailyDigest.fulfilled.match(res)) {
      dispatch(
        addToast({
          message: res.payload.message,
          tone: 'mail',
          actionLabel: res.payload.emailPreviewUrl ? 'Preview digest email' : null,
          actionUrl: res.payload.emailPreviewUrl || null,
        })
      );
    } else {
      dispatch(addToast({ message: res.payload || 'Failed to send digest', tone: 'error' }));
    }
  };

  const handleConfirmDeletePage = async () => {
    if (!pageToDelete) return;
    const id = pageToDelete.id;
    setPageToDelete(null);
    const res = await dispatch(deletePage(id));
    if (deletePage.fulfilled.match(res)) {
      dispatch(addToast({ message: 'Space deleted. Its tasks were moved to Trash.' }));
      if (location.pathname === `/workspace/page/${id}`) {
        navigate('/workspace/today', { replace: true });
      }
    }
  };

  const initials = (user?.name || 'N')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const todayPercent =
    stats.todayTotal > 0 ? Math.round((stats.todayDone / stats.todayTotal) * 100) : 100;

  const renderPageRow = (page) => {
    const openCount = stats.byPage.get(page.id) || 0;
    const accentDot = PAGE_ACCENTS[page.accentColor]?.dot || '#6366F1';
    return (
      <div key={page.id} className="group relative flex items-center">
        <NavLink
          to={`/workspace/page/${page.id}`}
          onClick={closeMobile}
          className={({ isActive }) =>
            `flex h-[34px] w-full items-center gap-2 rounded-lg px-2.5 pr-14 text-[13.5px] no-underline transition-colors ${
              isActive
                ? 'bg-active font-semibold text-accent'
                : 'text-ink-secondary hover:bg-hover hover:text-ink'
            }`
          }
        >
          <span
            aria-hidden="true"
            style={{ backgroundColor: accentDot }}
            className="h-1.5 w-1.5 rounded-full shrink-0"
          />
          <span aria-hidden="true" className="text-[14px] leading-none shrink-0">
            {page.icon || '📄'}
          </span>
          <span className="truncate flex-1">{page.title}</span>
        </NavLink>

        <div className="pointer-events-none absolute right-2 flex items-center gap-0.5">
          {openCount > 0 && (
            <span className="font-mono text-[11px] text-ink-muted tabular-nums group-hover:hidden">
              {openCount}
            </span>
          )}
          <div className="pointer-events-auto hidden items-center gap-0.5 group-hover:flex group-focus-within:flex">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                dispatch(updatePage({ id: page.id, changes: { isFavorite: !page.isFavorite } }));
              }}
              aria-label={page.isFavorite ? `Unpin ${page.title}` : `Pin ${page.title}`}
              className="flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:bg-canvas hover:text-ink"
            >
              <Star
                aria-hidden="true"
                className={`h-3.5 w-3.5 ${page.isFavorite ? 'fill-amber-400 text-amber-500' : ''}`}
              />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPageToDelete(page);
              }}
              aria-label={`Delete space ${page.title}`}
              className="flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:bg-danger-soft hover:text-danger"
            >
              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-sidebar text-ink select-none">
      {/* Brand + User Header */}
      <div className="flex h-[54px] shrink-0 items-center justify-between gap-2 px-3">
        <button
          type="button"
          onClick={() => {
            navigate('/workspace/settings');
            closeMobile();
          }}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-left transition-colors hover:bg-hover"
        >
          <span
            aria-hidden="true"
            style={{ backgroundColor: user?.avatarColor || '#4F46E5' }}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white shadow-xs"
          >
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[13.5px] font-bold tracking-[-0.015em] text-ink leading-tight">
              {user?.name || 'Workspace'}
            </p>
            <p className="truncate text-[11px] text-ink-muted leading-tight">NotionBD Pro</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => dispatch(toggleSidebar())}
          aria-label="Collapse sidebar"
          title="Toggle sidebar (B)"
          className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-hover hover:text-ink"
        >
          <ChevronsLeft aria-hidden="true" className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={closeMobile}
          aria-label="Close navigation menu"
          className="flex lg:hidden h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-hover hover:text-ink"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      {/* Quick Search Pill */}
      <div className="px-3 pb-3">
        <button
          type="button"
          onClick={() => {
            dispatch(setCommandPaletteOpen(true));
            closeMobile();
          }}
          className="flex h-9 w-full items-center gap-2 rounded-lg border border-hairline bg-canvas px-2.5 text-[13px] text-ink-muted shadow-[var(--shadow-card)] transition-colors hover:border-strong hover:text-ink"
        >
          <Search aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
          <span className="flex-1 text-left truncate">Quick jump…</span>
          <kbd className="rounded bg-kbd px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Scrollable Navigation */}
      <nav aria-label="Workspace" className="flex-1 overflow-y-auto px-2.5 space-y-5 pb-3">
        {/* Core Smart Views */}
        <div className="space-y-0.5">
          <SidebarItem
            to="/workspace/today"
            icon={Sun}
            iconColor="text-amber-500"
            label="My Day"
            count={stats.today}
            badgeHighlight
            onClick={closeMobile}
          />
          <SidebarItem
            to="/workspace/inbox"
            icon={Inbox}
            iconColor="text-sky-500"
            label="Inbox"
            count={stats.inbox}
            onClick={closeMobile}
          />
          <SidebarItem
            to="/workspace/upcoming"
            icon={CalendarClock}
            iconColor="text-indigo-500"
            label="Upcoming"
            count={stats.upcoming}
            onClick={closeMobile}
          />
          <SidebarItem
            to="/workspace/all"
            icon={Layers}
            label="All Tasks"
            count={stats.all}
            onClick={closeMobile}
          />
          <SidebarItem
            to="/workspace/favorites"
            icon={Star}
            iconColor="text-amber-500"
            label="Starred"
            count={stats.favorites}
            onClick={closeMobile}
          />
        </div>

        {/* Pinned Spaces */}
        {favoritePages.length > 0 && (
          <div className="space-y-0.5">
            <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
              Pinned
            </p>
            {favoritePages.map(renderPageRow)}
          </div>
        )}

        {/* Custom Spaces / Lists */}
        <div className="space-y-0.5">
          <div className="flex items-center justify-between px-2.5 pb-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
              Spaces
            </p>
            <button
              type="button"
              onClick={() => {
                dispatch(setCreatePageModalOpen(true));
                closeMobile();
              }}
              aria-label="Create a new space"
              className="flex h-5 w-5 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-hover hover:text-ink"
            >
              <Plus aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
            </button>
          </div>

          {pages.length === 0 ? (
            <p className="px-2.5 py-1.5 text-[12px] text-ink-muted">No spaces yet</p>
          ) : (
            pages.map(renderPageRow)
          )}

          <button
            type="button"
            onClick={() => {
              dispatch(setCreatePageModalOpen(true));
              closeMobile();
            }}
            className="mt-1 flex h-[32px] w-full items-center gap-2 rounded-lg px-2.5 text-[13px] text-ink-muted transition-colors hover:bg-hover hover:text-ink"
          >
            <Plus aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span>New space</span>
          </button>
        </div>
      </nav>

      {/* Daily Progress Micro-Card */}
      <div className="mx-3 mb-2 rounded-xl border border-hairline bg-canvas p-3 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between text-[12px]">
          <span className="font-medium text-ink">Today&apos;s flow</span>
          <span className="font-mono text-[11.5px] font-semibold text-accent tabular-nums">
            {stats.todayDone}/{stats.todayTotal}
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-subtle">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-[width] duration-300"
            style={{ width: `${todayPercent}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <Timer aria-hidden="true" className="h-3 w-3 text-accent" />
            {stats.totalFocusMins > 0 ? `${formatMinutes(stats.totalFocusMins)} focused` : 'Ready to focus'}
          </span>
          <button
            type="button"
            onClick={handleSendDigest}
            disabled={sendingDigest}
            className="inline-flex items-center gap-1 font-medium text-accent hover:underline disabled:opacity-50"
          >
            <Mail aria-hidden="true" className="h-3 w-3" />
            {sendingDigest ? 'Sending…' : 'Digest'}
          </button>
        </div>
      </div>

      {/* Compact Footer Actions */}
      <div className="shrink-0 border-t border-hairline px-2.5 py-2 flex items-center gap-1">
        <NavLink
          to="/workspace/settings"
          onClick={closeMobile}
          className={({ isActive }) =>
            `flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg text-[12.5px] no-underline transition-colors ${
              isActive ? 'bg-active font-medium text-accent' : 'text-ink-secondary hover:bg-hover hover:text-ink'
            }`
          }
        >
          <Settings aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Settings</span>
        </NavLink>

        <NavLink
          to="/workspace/trash"
          onClick={closeMobile}
          className={({ isActive }) =>
            `flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg text-[12.5px] no-underline transition-colors ${
              isActive ? 'bg-active font-medium text-accent' : 'text-ink-secondary hover:bg-hover hover:text-ink'
            }`
          }
        >
          <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Trash{stats.trash > 0 ? ` (${stats.trash})` : ''}</span>
        </NavLink>

        <button
          type="button"
          onClick={() => dispatch(setShortcutsModalOpen(true))}
          aria-label="Keyboard shortcuts"
          title="Keyboard shortcuts (?)"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-hover hover:text-ink"
        >
          <Keyboard aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside
        aria-label="Primary sidebar"
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ease-out overflow-hidden ${
          sidebarCollapsed ? 'w-0' : 'w-[252px]'
        }`}
      >
        <div className="h-full w-[252px]">{sidebarContent}</div>
      </aside>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button
            type="button"
            aria-label="Close sidebar overlay"
            onClick={closeMobile}
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 h-full w-[272px] max-w-[84vw] border-r border-hairline shadow-[var(--shadow-popover)]">
            {sidebarContent}
          </aside>
        </div>
      )}

      <ModalDialog
        open={Boolean(pageToDelete)}
        onClose={() => setPageToDelete(null)}
        labelledBy="delete-page-title"
        className="w-[390px]"
      >
        <div className="p-5">
          <h1 id="delete-page-title" className="text-[16px] font-bold text-ink">
            Delete &ldquo;{pageToDelete?.title}&rdquo;?
          </h1>
          <p className="mt-1.5 text-[13.5px] text-ink-secondary leading-relaxed">
            This removes the space from your sidebar. Tasks inside it are moved safely to Trash so you can restore them anytime.
          </p>
          <div className="mt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => setPageToDelete(null)}
              className="h-8.5 rounded-lg border border-hairline bg-canvas px-3.5 text-[13px] font-medium text-ink hover:bg-hover"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDeletePage}
              className="h-8.5 rounded-lg bg-danger px-3.5 text-[13px] font-medium text-white hover:opacity-90"
            >
              Delete space
            </button>
          </div>
        </div>
      </ModalDialog>
    </>
  );
}
