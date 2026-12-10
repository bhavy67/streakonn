import { addDays, differenceInCalendarDays, startOfDay } from 'date-fns';
import { format } from './format-date';

/** Local calendar date key, e.g. '2026-12-09'. */
export type DateKey = string;

export function toDateKey(d: Date): DateKey {
  return format(d, 'yyyy-MM-dd');
}

/** Local midnight of a date key. */
export function fromDateKey(key: DateKey): Date {
  // date-fns `parse` would pull its whole parser (and a locale) into the first download for this one line.
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return new Date(NaN);
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  return date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d ? date : new Date(NaN);
}

/**
 * Every local calendar day from `from` up to and including `to`.
 * Works on calendar dates, so daylight-saving changes never skip or repeat a day.
 */
export function dateKeysBetween(from: Date, to: Date): DateKey[] {
  const keys: DateKey[] = [];
  const end = startOfDay(to);
  for (let d = startOfDay(from); d <= end; d = addDays(d, 1)) keys.push(toDateKey(d));
  return keys;
}

/** Calendar days from `from` to `to` counting both ends (same day = 1). */
export function calendarDaysInclusive(from: Date, to: Date): number {
  return Math.max(0, differenceInCalendarDays(to, from) + 1);
}
