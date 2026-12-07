export const STATUS_META = {
  todo: {
    id: 'todo',
    label: 'To Do',
    pillClass: 'pill-status-todo',
    dotClass: 'dot-status-todo',
  },
  in_progress: {
    id: 'in_progress',
    label: 'In Progress',
    pillClass: 'pill-status-in_progress',
    dotClass: 'dot-status-in_progress',
  },
  done: {
    id: 'done',
    label: 'Done',
    pillClass: 'pill-status-done',
    dotClass: 'dot-status-done',
  },
};

export const STATUS_ORDER = ['todo', 'in_progress', 'done'];

export const PRIORITY_META = {
  low: { id: 'low', label: 'Low', rank: 1, pillClass: 'pill-priority-low', barClass: 'bar-priority-low' },
  medium: { id: 'medium', label: 'Medium', rank: 2, pillClass: 'pill-priority-medium', barClass: 'bar-priority-medium' },
  high: { id: 'high', label: 'High', rank: 3, pillClass: 'pill-priority-high', barClass: 'bar-priority-high' },
  urgent: { id: 'urgent', label: 'Urgent', rank: 4, pillClass: 'pill-priority-urgent', barClass: 'bar-priority-urgent' },
};

export const PRIORITY_ORDER = ['urgent', 'high', 'medium', 'low'];

export const PAGE_ACCENTS = {
  indigo: { id: 'indigo', label: 'Indigo', dot: '#6366F1' },
  emerald: { id: 'emerald', label: 'Emerald', dot: '#10B981' },
  sky: { id: 'sky', label: 'Sky', dot: '#0EA5E9' },
  amber: { id: 'amber', label: 'Amber', dot: '#F59E0B' },
  rose: { id: 'rose', label: 'Rose', dot: '#F43F5E' },
  slate: { id: 'slate', label: 'Slate', dot: '#64748B' },
};

export const COVER_PRESETS = [
  { id: null, label: 'None', className: 'bg-subtle border border-hairline' },
  { id: 'mist', label: 'Indigo Mist', className: 'notion-cover-mist' },
  { id: 'sage', label: 'Emerald Sage', className: 'notion-cover-sage' },
  { id: 'sand', label: 'Warm Sand', className: 'notion-cover-sand' },
  { id: 'rose', label: 'Soft Rose', className: 'notion-cover-rose' },
  { id: 'slate', label: 'Cool Slate', className: 'notion-cover-slate' },
  { id: 'ink', label: 'Deep Indigo', className: 'notion-cover-ink' },
];

export const EMOJI_PRESETS = [
  '⚡', '🌿', '🎯', '🗓️', '✨', '🚀', '📝', '💡',
  '🗂️', '☀️', '🔧', '🎨', '📌', '🌱', '📖', '✉️',
  '🏁', '🔍', '📦', '🧠', '💼', '🏠', '🔥', '🧩',
];

export function formatMinutes(mins) {
  if (!mins || mins <= 0) return '';
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatCountdown(totalSeconds) {
  const safe = Math.max(0, totalSeconds || 0);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatDueDate(dateValue) {
  if (!dateValue) return null;
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return null;

  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((startTarget - startToday) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return { label: 'Today', tone: 'today', isOverdue: false };
  if (diffDays === 1) return { label: 'Tomorrow', tone: 'upcoming', isOverdue: false };
  if (diffDays === -1) return { label: 'Yesterday', tone: 'overdue', isOverdue: true };
  if (diffDays < -1) {
    return {
      label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      tone: 'overdue',
      isOverdue: true,
    };
  }
  return {
    label: date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
    }),
    tone: 'upcoming',
    isOverdue: false,
  };
}

export function toDateInputValue(dateValue) {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function offsetDateInput(daysFromToday) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return toDateInputValue(d);
}

export function getNextWeekDays(count = 7) {
  const result = [];
  const base = new Date();
  base.setHours(12, 0, 0, 0);

  for (let i = 0; i < count; i += 1) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    result.push({
      dateKey: toDateInputValue(d),
      weekday: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: d.getDate(),
      monthShort: d.toLocaleDateString('en-US', { month: 'short' }),
      isToday: i === 0,
    });
  }
  return result;
}

export function isOverdueOpen(task) {
  if (!task.dueDate || task.status === 'done' || task.isTrashed) return false;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  return new Date(task.dueDate) < startOfToday;
}

export function isDueTodayOrOverdue(task) {
  if (!task.dueDate || task.status === 'done' || task.isTrashed) return false;
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  return new Date(task.dueDate) <= endOfToday;
}

export function isTodayViewTask(task) {
  if (!task.dueDate || task.isTrashed) return false;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  const due = new Date(task.dueDate);
  if (due >= startOfToday && due <= endOfToday) return true;
  if (due < startOfToday && task.status !== 'done') return true;
  return false;
}

export function isUpcoming(task) {
  if (!task.dueDate || task.status === 'done' || task.isTrashed) return false;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  return new Date(task.dueDate) >= startOfToday;
}

export function isUpcomingViewTask(task) {
  if (!task.dueDate || task.isTrashed) return false;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  return new Date(task.dueDate) >= startOfToday;
}

export function formatRelativeTime(dateValue) {
  if (!dateValue) return '';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
