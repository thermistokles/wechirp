const dateFormat = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const monthYearFormat = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });
const monthDayFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });
const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

const toDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

// "12 Mar 2026"
export function formatDate(value) {
  const date = toDate(value);
  return date ? dateFormat.format(date) : '';
}

// "December 2026", e.g. for "Joined December 2026"
export function formatMonthYear(value) {
  const date = toDate(value);
  return date ? monthYearFormat.format(date) : '';
}

// "23 Dec 2026, 14:05", for tooltips
export function formatDateTime(value) {
  const date = toDate(value);
  return date ? dateTimeFormat.format(date) : '';
}

// Short time since, for feeds: "now", "12m", "5h", "3d"; then "4 Nov" ("4 Nov 2025" in other years)
export function formatTimeAgo(value) {
  const date = toDate(value);
  if (!date) return '';

  const elapsed = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));

  if (elapsed < MINUTE) return 'now';
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)}m`;
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)}h`;
  if (elapsed < WEEK) return `${Math.floor(elapsed / DAY)}d`;
  return date.getFullYear() === new Date().getFullYear()
    ? monthDayFormat.format(date)
    : dateFormat.format(date);
}
