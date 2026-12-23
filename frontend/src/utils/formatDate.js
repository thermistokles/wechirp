const dateFormat = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const relativeFormat = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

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

// "just now", "5 minutes ago", "yesterday"; the full date after a week
export function formatRelativeTime(value) {
  const date = toDate(value);
  if (!date) return '';

  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const elapsed = Math.abs(seconds);

  if (elapsed < MINUTE) return 'just now';
  if (elapsed < HOUR) return relativeFormat.format(Math.round(seconds / MINUTE), 'minute');
  if (elapsed < DAY) return relativeFormat.format(Math.round(seconds / HOUR), 'hour');
  if (elapsed < WEEK) return relativeFormat.format(Math.round(seconds / DAY), 'day');
  return dateFormat.format(date);
}
