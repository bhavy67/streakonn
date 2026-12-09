import { addDays, differenceInCalendarDays, format, parse, startOfDay } from 'date-fns';

/** Local calendar date key, e.g. '2026-12-09'. */
export type DateKey = string;

export function toDateKey(d: Date): DateKey {
  return format(d, 'yyyy-MM-dd');
}

/** Local midnight of a date key. */
export function fromDateKey(key: DateKey): Date {
  return parse(key, 'yyyy-MM-dd', new Date());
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
