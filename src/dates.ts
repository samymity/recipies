/** Dates are local calendar days written as YYYY-MM-DD, so they sort as text. */
const pad = (n: number) => String(n).padStart(2, '0');

export const toDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const parse = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const today = () => toDay(new Date());

export function addDays(day: string, n: number) {
  const d = parse(day);
  d.setDate(d.getDate() + n);
  return toDay(d);
}

/** Weeks start on Monday. */
export function weekStart(day: string) {
  return addDays(day, -((parse(day).getDay() + 6) % 7));
}

export const weekDays = (start: string) => Array.from({ length: 7 }, (_, i) => addDays(start, i));

const format = (day: string, options: Intl.DateTimeFormatOptions) =>
  parse(day).toLocaleDateString('en-GB', options);

export const weekdayShort = (day: string) => format(day, { weekday: 'short' });
export const dayNumber = (day: string) => String(parse(day).getDate());
export const shortDate = (day: string) => format(day, { day: 'numeric', month: 'short' });
export const longDate = (day: string) => format(day, { weekday: 'long', day: 'numeric', month: 'long' });

export function weekName(start: string, now: string) {
  const current = weekStart(now);
  if (start === current) return 'This week';
  if (start === addDays(current, 7)) return 'Next week';
  if (start === addDays(current, -7)) return 'Last week';
  return `Week of ${shortDate(start)}`;
}
