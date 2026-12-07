import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpDown,
  CalendarDays,
  CheckCircle2,
  Columns3,
  Filter,
  Image,
  List,
  Search,
  Sparkles,
  Table2,
  X,
} from 'lucide-react';
import Topbar from '../../components/layout/Topbar';
import SmartCaptureBar from '../../components/workspace/SmartCaptureBar';
import TaskListView from '../../components/workspace/TaskListView';
import TaskBoardView from '../../components/workspace/TaskBoardView';
import TaskWeekView from '../../components/workspace/TaskWeekView';
import TaskTableView from '../../components/workspace/TaskTableView';
import EmojiPickerPopover from '../../components/ui/EmojiPickerPopover';
import { updatePage } from '../../store/slices/pagesSlice';
import { bulkUpdateTasks, optimisticBulkUpdate } from '../../store/slices/tasksSlice';
import { addToast, clearSelectedTasks, setActiveViewMode } from '../../store/slices/uiSlice';
import {
  COVER_PRESETS,
  getGreeting,
  isOverdueOpen,
  isTodayViewTask,
  isUpcomingViewTask,
  offsetDateInput,
  PRIORITY_META,
  PRIORITY_ORDER,
} from '../../lib/constants';

const SMART_VIEWS = {
  inbox: {
    icon: '📥',
    title: 'Inbox',
    description: 'Zero-friction capture zone. Process items into spaces or schedule them onto your week.',
  },
  today: {
    icon: '☀️',
    title: 'My Day',
    description: 'A focused view of everything due today and overdue items needing attention.',
  },
  upcoming: {
    icon: '🗓️',
    title: 'Upcoming',
    description: 'Plan ahead across the next 7 days and beyond.',
  },
  all: {
    icon: '🗂️',
    title: 'All Tasks',
    description: 'Every active task across Inbox and all spaces in one fast view.',
  },
  favorites: {
    icon: '⭐',
    title: 'Starred',
    description: 'High-leverage tasks you pinned for instant access.',
  },
};

export default function TasksWorkspacePage({ smartView = null }) {
  const { pageId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const user = useSelector((s) => s.auth.user);
  const pages = useSelector((s) => s.pages.items);
  const pagesLoading = useSelector((s) => s.pages.loading);
  const allTasks = useSelector((s) => s.tasks.items);
  const viewMode = useSelector((s) => s.ui.activeViewMode);

  const page = useMemo(
    () => (pageId ? pages.find((p) => p.id === pageId) || null : null),
    [pageId, pages]
  );
  const pagesById = useMemo(() => new Map(pages.map((p) => [p.id, p])), [pages]);

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('manual');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);

  const [pageTitleDraft, setPageTitleDraft] = useState('');
  const [pageDescDraft, setPageDescDraft] = useState('');

  const captureInputRef = useRef(null);

  // Press 'N' anywhere to focus Smart Capture immediately
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) {
        return;
      }
      if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        captureInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    dispatch(clearSelectedTasks());
    if (page) {
      setPageTitleDraft(page.title || '');
      setPageDescDraft(page.description || '');
      if (page.defaultView) dispatch(setActiveViewMode(page.defaultView));
      document.title = `${page.title} | NotionBD`;
    } else if (smartView && SMART_VIEWS[smartView]) {
      if (smartView === 'upcoming') dispatch(setActiveViewMode('week'));
      document.title = `${SMART_VIEWS[smartView].title} | NotionBD`;
    }
    setSearch('');
    setPriorityFilter('all');
    setStatusFilter('all');
    setCoverPickerOpen(false);
    setEmojiOpen(false);
  }, [page?.id, smartView, dispatch]);

  useEffect(() => {
    if (pageId && !pagesLoading && pages.length > 0 && !page) {
      navigate('/workspace/today', { replace: true });
    }
  }, [pageId, pagesLoading, pages.length, page, navigate]);

  const meta = page
    ? { icon: page.icon || '📄', title: page.title, description: page.description }
    : SMART_VIEWS[smartView] || SMART_VIEWS.all;

  const baseTasks = useMemo(() => {
    const active = allTasks.filter((t) => !t.isTrashed);
    if (pageId) return active.filter((t) => t.page === pageId);
    if (smartView === 'inbox') return active.filter((t) => !t.page);
    if (smartView === 'today') return active.filter(isTodayViewTask);
    if (smartView === 'upcoming') return active.filter(isUpcomingViewTask);
    if (smartView === 'favorites') return active.filter((t) => t.isFavorite);
    return active;
  }, [allTasks, pageId, smartView]);

  const overdueTasks = useMemo(() => baseTasks.filter(isOverdueOpen), [baseTasks]);

  const dashboardMetrics = useMemo(() => {
    const total = baseTasks.length;
    const done = baseTasks.filter((t) => t.status === 'done').length;
    const inProgress = baseTasks.filter((t) => t.status === 'in_progress').length;
    const open = total - done;
    return {
      total,
      done,
      inProgress,
      open,
      overdue: overdueTasks.length,
      percent: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  }, [baseTasks, overdueTasks]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = baseTasks.filter((t) => {
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (statusFilter === 'overdue' && !isOverdueOpen(t)) return false;
      if (
        statusFilter !== 'all' &&
        statusFilter !== 'overdue' &&
        t.status !== statusFilter
      ) {
        return false;
      }
      if (q) {
        const hitTitle = t.title.toLowerCase().includes(q);
        const hitNotes = (t.notes || '').toLowerCase().includes(q);
        const hitTag = (t.tags || []).some((tag) => tag.toLowerCase().includes(q));
        if (!hitTitle && !hitNotes && !hitTag) return false;
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sortBy === 'due') {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      }
      if (sortBy === 'priority') {
        return (PRIORITY_META[b.priority]?.rank || 0) - (PRIORITY_META[a.priority]?.rank || 0);
      }
      if (sortBy === 'newest') {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      return (a.order ?? 0) - (b.order ?? 0);
    });

    return list;
  }, [baseTasks, search, priorityFilter, statusFilter, sortBy]);

  const handleRescheduleOverdueToToday = async () => {
    if (!overdueTasks.length) return;
    const ids = overdueTasks.map((t) => t.id);
    const todayStr = offsetDateInput(0);
    dispatch(
      optimisticBulkUpdate({
        ids,
        changes: { dueDate: `${todayStr}T12:00:00.000Z` },
      })
    );
    const res = await dispatch(bulkUpdateTasks({ ids, changes: { dueDate: todayStr } }));
    if (bulkUpdateTasks.fulfilled.match(res)) {
      dispatch(addToast({ message: `Rescheduled ${ids.length} overdue task(s) to Today` }));
    }
  };

  const commitPageMeta = (changes) => {
    if (!page) return;
    dispatch(updatePage({ id: page.id, changes }));
  };

  const handleViewChange = (nextMode) => {
    dispatch(setActiveViewMode(nextMode));
    if (page && page.defaultView !== nextMode) {
      commitPageMeta({ defaultView: nextMode });
    }
  };

  const defaultDueDate = smartView === 'today' ? offsetDateInput(0) : null;
  const coverClass = page?.cover ? `notion-cover-${page.cover}` : null;
  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  const firstName = (user?.name || 'there').split(' ')[0];

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <Topbar
        icon={meta.icon}
        title={meta.title}
        page={page}
        subtitleChip={
          dashboardMetrics.total > 0
            ? `${dashboardMetrics.done}/${dashboardMetrics.total} done`
            : null
        }
      />

      <main id="workspace-main" className="flex-1 overflow-y-auto">
        {page && coverClass && (
          <div className={`group relative h-[116px] w-full border-b border-hairline ${coverClass}`}>
            <div className="mx-auto flex h-full max-w-[1040px] items-end justify-end px-6 pb-3 sm:px-10">
              <div className="flex items-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                <button
                  type="button"
                  onClick={() => setCoverPickerOpen((o) => !o)}
                  className="rounded-lg border border-hairline bg-elevated/92 px-2.5 py-1 text-[12px] font-medium text-ink backdrop-blur-sm hover:bg-elevated"
                >
                  Change cover
                </button>
                <button
                  type="button"
                  onClick={() => {
                    commitPageMeta({ cover: null });
                    setCoverPickerOpen(false);
                  }}
                  className="rounded-lg border border-hairline bg-elevated/92 px-2.5 py-1 text-[12px] text-ink-secondary backdrop-blur-sm hover:bg-elevated hover:text-ink"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mx-auto w-full max-w-[1040px] px-4 sm:px-8 md:px-10 pt-7 pb-24 space-y-6">
          {/* Header Block */}
          <div className="group">
            {page && !page.cover && (
              <div className="mb-1.5 flex items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                <button
                  type="button"
                  onClick={() => {
                    commitPageMeta({ cover: 'mist' });
                    setCoverPickerOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[12px] text-ink-muted hover:bg-hover hover:text-ink"
                >
                  <Image aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Add cover banner</span>
                </button>
              </div>
            )}

            {page && coverPickerOpen && (
              <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-hairline bg-subtle p-2.5">
                <span className="text-[11.5px] font-medium text-ink-secondary mr-1">Cover:</span>
                {COVER_PRESETS.map((preset) => (
                  <button
                    key={String(preset.id)}
                    type="button"
                    onClick={() => commitPageMeta({ cover: preset.id })}
                    className={`h-6 w-10 rounded-md ${preset.className} ${
                      page.cover === preset.id
                        ? 'ring-2 ring-accent ring-offset-1 ring-offset-[var(--bg-subtle)]'
                        : ''
                    }`}
                    aria-label={`Set cover ${preset.label}`}
                    title={preset.label}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setCoverPickerOpen(false)}
                  aria-label="Close cover picker"
                  className="ml-auto flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:bg-hover hover:text-ink"
                >
                  <X aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div className="relative">
                  {page ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setEmojiOpen((o) => !o)}
                        aria-label="Change space icon"
                        className="flex h-12 w-12 items-center justify-center rounded-xl border border-hairline bg-subtle text-[28px] leading-none transition-colors hover:border-strong"
                      >
                        {page.icon || '📄'}
                      </button>
                      <EmojiPickerPopover
                        open={emojiOpen}
                        onClose={() => setEmojiOpen(false)}
                        currentEmoji={page.icon}
                        onSelect={(emoji) => commitPageMeta({ icon: emoji })}
                      />
                    </>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex h-12 w-12 items-center justify-center rounded-xl border border-hairline bg-subtle text-[26px] leading-none select-none"
                    >
                      {meta.icon}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  {page ? (
                    <>
                      <h1 className="sr-only">{page.title}</h1>
                      <input
                        type="text"
                        value={pageTitleDraft}
                        onChange={(e) => setPageTitleDraft(e.target.value)}
                        onBlur={() => {
                          const clean = pageTitleDraft.trim() || 'Untitled';
                          setPageTitleDraft(clean);
                          if (clean !== page.title) commitPageMeta({ title: clean });
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                        }}
                        aria-label="Space title"
                        placeholder="Untitled space"
                        className="w-full bg-transparent font-display text-[26px] sm:text-[28px] font-bold tracking-[-0.025em] leading-tight text-ink placeholder:text-ink-muted outline-none"
                      />
                      <input
                        type="text"
                        value={pageDescDraft}
                        onChange={(e) => setPageDescDraft(e.target.value)}
                        onBlur={() => {
                          const clean = pageDescDraft.trim();
                          if (clean !== (page.description || '')) commitPageMeta({ description: clean });
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                        }}
                        aria-label="Space description"
                        placeholder="Add a short purpose for this space…"
                        className="mt-0.5 w-full bg-transparent text-[13.5px] text-ink-secondary placeholder:text-ink-muted outline-none"
                      />
                    </>
                  ) : (
                    <>
                      <h1
                        tabIndex={-1}
                        className="font-display text-[26px] sm:text-[28px] font-bold tracking-[-0.025em] leading-tight text-ink"
                      >
                        {smartView === 'today' ? `${getGreeting()}, ${firstName}` : meta.title}
                      </h1>
                      <p className="mt-0.5 text-[13.5px] text-ink-secondary">
                        {smartView === 'today' ? todayLabel : meta.description}
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* Completion Ring on My Day / Spaces with tasks */}
              {dashboardMetrics.total > 0 && (
                <div className="hidden sm:flex items-center gap-3 rounded-xl border border-hairline bg-subtle/80 px-3.5 py-2">
                  <svg aria-hidden="true" viewBox="0 0 36 36" className="h-9 w-9 -rotate-90">
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="var(--border-hairline)"
                      strokeWidth="3.2"
                    />
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="var(--accent-primary)"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeDasharray={88}
                      strokeDashoffset={88 - (88 * dashboardMetrics.percent) / 100}
                    />
                  </svg>
                  <div>
                    <p className="font-mono text-[13px] font-bold text-ink leading-tight">
                      {dashboardMetrics.percent}%
                    </p>
                    <p className="text-[11px] text-ink-muted leading-tight">
                      {dashboardMetrics.done} of {dashboardMetrics.total} done
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Focus Metrics Strip on My Day */}
          {smartView === 'today' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                {
                  id: 'all',
                  label: 'Total Today',
                  value: dashboardMetrics.total,
                  accent: 'text-ink',
                },
                {
                  id: 'in_progress',
                  label: 'In Progress',
                  value: dashboardMetrics.inProgress,
                  accent: 'text-accent',
                },
                {
                  id: 'overdue',
                  label: 'Overdue',
                  value: dashboardMetrics.overdue,
                  accent: dashboardMetrics.overdue > 0 ? 'text-danger' : 'text-ink-muted',
                },
                {
                  id: 'done',
                  label: 'Completed',
                  value: dashboardMetrics.done,
                  accent: 'text-[var(--status-done-dot)]',
                },
              ].map((card) => {
                const active = statusFilter === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() =>
                      setStatusFilter((prev) => (prev === card.id ? 'all' : card.id))
                    }
                    className={`flex flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                      active
                        ? 'border-accent bg-accent-soft/45'
                        : 'border-hairline bg-subtle/60 hover:border-strong hover:bg-canvas'
                    }`}
                  >
                    <span className="text-[11.5px] font-medium text-ink-secondary">
                      {card.label}
                    </span>
                    <span className={`mt-0.5 font-mono text-[20px] font-bold leading-tight ${card.accent}`}>
                      {card.value}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* 1-Click Overdue Rescue Banner */}
          {overdueTasks.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--danger-ink)]/25 bg-danger-soft px-4 py-2.5">
              <div className="flex items-center gap-2 text-[13px] text-danger">
                <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span className="font-medium">
                  {overdueTasks.length} overdue {overdueTasks.length === 1 ? 'task' : 'tasks'} waiting from earlier
                </span>
              </div>
              <button
                type="button"
                onClick={handleRescheduleOverdueToToday}
                className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-canvas border border-[var(--danger-ink)]/30 px-3 text-[12px] font-semibold text-danger shadow-2xs transition-colors hover:bg-danger hover:text-white"
              >
                <Sparkles aria-hidden="true" className="h-3 w-3" />
                Reschedule all to Today
              </button>
            </div>
          )}

          {/* Natural-Language Smart Quick Capture Bar */}
          <SmartCaptureBar
            inputRef={captureInputRef}
            defaultPageId={pageId || null}
            defaultDueDate={defaultDueDate}
            defaultFavorite={smartView === 'favorites'}
          />

          {/* 4-View Accessible Tab Bar + Fast Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline">
            <div
              role="tablist"
              aria-label="Workspace layout views"
              className="flex flex-nowrap items-center gap-1 overflow-x-auto"
            >
              {[
                { id: 'list', label: 'List', icon: List, keyHint: '1' },
                { id: 'board', label: 'Board', icon: Columns3, keyHint: '2' },
                { id: 'week', label: 'Week', icon: CalendarDays, keyHint: '3' },
                { id: 'table', label: 'Table', icon: Table2, keyHint: '4' },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = viewMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleViewChange(tab.id)}
                    title={`${tab.label} view (${tab.keyHint})`}
                    className="view-tab inline-flex h-10 items-center gap-1.5 px-3 text-[13px] font-medium text-ink-secondary transition-colors hover:text-ink"
                  >
                    <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 pb-2">
              <div className="relative flex items-center">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-muted"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter…"
                  aria-label="Filter tasks in current view"
                  className="h-7.5 w-[140px] sm:w-[168px] rounded-lg border border-hairline bg-subtle pl-7 pr-2 text-[12.5px] text-ink placeholder:text-ink-muted focus:border-accent focus:bg-canvas"
                />
              </div>

              <div className="inline-flex h-7.5 items-center gap-1 rounded-lg border border-hairline bg-subtle px-2">
                <Filter aria-hidden="true" className="h-3 w-3 text-ink-muted" />
                <select
                  aria-label="Filter by priority"
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="bg-transparent text-[12px] text-ink-secondary outline-none cursor-pointer"
                >
                  <option value="all" className="bg-elevated text-ink">All priorities</option>
                  {PRIORITY_ORDER.map((p) => (
                    <option key={p} value={p} className="bg-elevated text-ink">
                      {PRIORITY_META[p].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="inline-flex h-7.5 items-center gap-1 rounded-lg border border-hairline bg-subtle px-2">
                <ArrowUpDown aria-hidden="true" className="h-3 w-3 text-ink-muted" />
                <select
                  aria-label="Sort tasks"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-transparent text-[12px] text-ink-secondary outline-none cursor-pointer"
                >
                  <option value="manual" className="bg-elevated text-ink">Manual</option>
                  <option value="due" className="bg-elevated text-ink">Due date</option>
                  <option value="priority" className="bg-elevated text-ink">Priority</option>
                  <option value="newest" className="bg-elevated text-ink">Newest</option>
                </select>
              </div>
            </div>
          </div>

          {/* Active View Canvas */}
          {viewMode === 'list' && (
            <TaskListView
              tasks={filteredTasks}
              pagesById={pagesById}
              showPageBadge={!pageId}
              defaultPageId={pageId || null}
              defaultDueDate={defaultDueDate}
              defaultFavorite={smartView === 'favorites'}
            />
          )}

          {viewMode === 'board' && (
            <TaskBoardView
              tasks={filteredTasks}
              pagesById={pagesById}
              showPageBadge={!pageId}
              defaultPageId={pageId || null}
              defaultDueDate={defaultDueDate}
              defaultFavorite={smartView === 'favorites'}
            />
          )}

          {viewMode === 'week' && (
            <TaskWeekView
              tasks={filteredTasks}
              defaultPageId={pageId || null}
              defaultFavorite={smartView === 'favorites'}
            />
          )}

          {viewMode === 'table' && (
            <TaskTableView
              tasks={filteredTasks}
              caption={`${meta.title} task database`}
              defaultPageId={pageId || null}
              defaultDueDate={defaultDueDate}
              defaultFavorite={smartView === 'favorites'}
            />
          )}

          {filteredTasks.length === 0 && (search || priorityFilter !== 'all' || statusFilter !== 'all') && (
            <div className="rounded-2xl border border-dashed border-strong p-8 text-center">
              <CheckCircle2 aria-hidden="true" className="mx-auto h-6 w-6 text-ink-muted mb-2" />
              <p className="text-[13.5px] text-ink-secondary">No tasks match your active filters.</p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPriorityFilter('all');
                  setStatusFilter('all');
                }}
                className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg border border-hairline bg-canvas px-3 text-[12.5px] font-medium text-ink hover:bg-hover"
              >
                Reset filters
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
