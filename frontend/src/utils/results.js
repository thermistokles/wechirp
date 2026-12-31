const numberFormat = new Intl.NumberFormat();
const percentFormat = new Intl.NumberFormat(undefined, {
  style: 'percent',
  maximumFractionDigits: 1,
});
// The server counts days in UTC. In the browser's own time zone they could show as the day before.
const dayFormat = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

// 1234 => "1,234"
export const formatNumber = (number) => numberFormat.format(number);

// (5, 40) => "12.5%"; "–" when there is nothing to compare with
export const formatRate = (part, whole) => (whole ? percentFormat.format(part / whole) : '–');

// "2026-12-30" => "30 Dec"
export const formatDay = (day) => dayFormat.format(new Date(day));

export const sum = (rows, name) => rows.reduce((total, row) => total + row[name], 0);
