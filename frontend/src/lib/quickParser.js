import { offsetDateInput } from './constants';

const WEEKDAY_MAP = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

function nextWeekdayDate(targetDay) {
  const now = new Date();
  const current = now.getDay();
  let diff = targetDay - current;
  if (diff <= 0) diff += 7;
  return offsetDateInput(diff);
}

/**
 * Natural-language quick capture parser:
 * Examples:
 *   "Ship landing page !high @today #design ~30m"
 *   "Prepare client deck @fri !urgent #work ~1.5h"
 */
export function parseQuickTaskInput(raw) {
  let working = raw || '';
  let priority = null;
  let dueDate = null;
  let estimateMinutes = 0;
  const tags = [];

  // 1. Priority: !urgent, !high, !medium, !low, p1..p4
  working = working.replace(/(?:^|\s)(!(urgent|u|high|h|medium|med|m|low|l)|p([1-4]))(?=\s|$)/gi, (match, _full, bangVal, pNum) => {
    const key = (bangVal || `p${pNum}`).toLowerCase();
    if (key === 'urgent' || key === 'u' || key === 'p1') priority = 'urgent';
    else if (key === 'high' || key === 'h' || key === 'p2') priority = 'high';
    else if (key === 'medium' || key === 'med' || key === 'm' || key === 'p3') priority = 'medium';
    else if (key === 'low' || key === 'l' || key === 'p4') priority = 'low';
    return ' ';
  });

  // 2. Due dates: @today, @tomorrow, @tmrw, @nextweek, @mon..@sun, @YYYY-MM-DD
  working = working.replace(/(?:^|\s)@([a-z0-9-]+)(?=\s|$)/gi, (match, token) => {
    const lower = token.toLowerCase();
    if (lower === 'today' || lower === 'tod') {
      dueDate = offsetDateInput(0);
      return ' ';
    }
    if (lower === 'tomorrow' || lower === 'tmrw' || lower === 'tom') {
      dueDate = offsetDateInput(1);
      return ' ';
    }
    if (lower === 'nextweek' || lower === 'nw') {
      dueDate = offsetDateInput(7);
      return ' ';
    }
    if (Object.hasOwn(WEEKDAY_MAP, lower)) {
      dueDate = nextWeekdayDate(WEEKDAY_MAP[lower]);
      return ' ';
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(lower)) {
      dueDate = lower;
      return ' ';
    }
    return match;
  });

  // 3. Time estimate: ~25m, ~1h, ~1.5h, ~90min
  working = working.replace(/(?:^|\s)~(\d+(?:\.\d+)?)(h|hr|hrs|m|min|mins)?(?=\s|$)/gi, (match, numStr, unit) => {
    const num = parseFloat(numStr);
    if (Number.isNaN(num) || num <= 0) return match;
    const u = (unit || 'm').toLowerCase();
    const mins = u.startsWith('h') ? Math.round(num * 60) : Math.round(num);
    estimateMinutes = Math.min(1440, Math.max(1, mins));
    return ' ';
  });

  // 4. Tags: #design, #backend
  working = working.replace(/(?:^|\s)#([a-z0-9_-]{1,24})(?=\s|$)/gi, (_match, tag) => {
    const clean = tag.toLowerCase();
    if (!tags.includes(clean) && tags.length < 6) tags.push(clean);
    return ' ';
  });

  const title = working.replace(/\s+/g, ' ').trim();

  return {
    title,
    priority,
    dueDate,
    estimateMinutes,
    tags,
    hasMetadata: Boolean(priority || dueDate || estimateMinutes > 0 || tags.length > 0),
  };
}
