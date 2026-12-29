// Dates are stored as text, such as "2026-12-29", in the device's own time zone.
// Text in this form sorts correctly and has no time-of-day surprises.
export function toDay(date = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}
// Noon avoids errors on days when the clocks change.
function toDate(day) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}
export function isDay(text) {
  return typeof text === 'string' && /^\d{4}-\d\d-\d\d$/.test(text) && toDay(toDate(text)) === text;
}
export function addDays(day, n) {
  const d = toDate(day);
  d.setDate(d.getDate() + n);
  return toDay(d);
}
export function daysBetween(from, to) {
  return Math.round((toDate(to) - toDate(from)) / 86400000);
}
// "29 Dec", with the year only when it is not this year.
export function showDay(day, today = toDay()) {
  const o = { day: 'numeric', month: 'short' };
  if (day.slice(0, 4) !== today.slice(0, 4)) o.year = 'numeric';
  return toDate(day).toLocaleDateString('en-GB', o);
}
