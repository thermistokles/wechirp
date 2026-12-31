const dollarFormat = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' });

// 2.5 => "$2.50"
export const formatDollars = (amount) => dollarFormat.format(amount);

const MIN_BUDGET = 1;
const MAX_BUDGET = 10_000;

// The dollars someone typed, or null if it can't be a budget. The backend checks the same.
export function toBudget(text) {
  const budget = /^\d+(\.\d{0,2})?$/.test(text.trim()) ? Number(text) : NaN;
  return budget >= MIN_BUDGET && budget <= MAX_BUDGET ? budget : null;
}

// How many views a budget pays for. In cents, because 0.29 * 1000 is a little less than 290.
export const getMaxViews = (budget, price) =>
  Math.floor((Math.round(budget * 100) * 1000) / Math.round(price * 100));
