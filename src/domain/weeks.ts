import { addWeeks, startOfDay, startOfISOWeek, subWeeks } from 'date-fns';
import { toDateKey, type DateKey } from './dates';
import type { CheckIn, Run } from './types';

/** Monday of the ISO week containing `d`, as a date key. */
export function weekKey(d: Date): DateKey {
  return toDateKey(startOfISOWeek(d));
}

/** Days checked in as done in the week containing `now`. */
export function doneThisWeek(checkIns: readonly CheckIn[], now: number): number {
  const from = weekKey(new Date(now));
  const to = toDateKey(addWeeks(startOfISOWeek(new Date(now)), 1));
  return checkIns.filter((c) => c.status === 'done' && c.date >= from && c.date < to).length;
}

export interface ShortWeek {
  /** Monday of the short week */
  week: DateKey;
  done: number;
  target: number;
  /** When the week ended (next Monday 00:00), where a new stretch would start. */
  endedAt: Date;
}

/**
 * The last finished week, if it fell short of the weekly target.
 * Only whole weeks inside the active run count: a week the run started in the
 * middle of, or one with a pause in it, is never called short.
 */
export function lastWeekShort(run: Run, checkIns: readonly CheckIn[], target: number, now: number): ShortWeek | null {
  const monday = startOfISOWeek(subWeeks(new Date(now), 1));
  const endedAt = addWeeks(monday, 1);
  if (monday < startOfDay(new Date(run.startAt))) return null;
  const paused = (run.pauses ?? []).some((p) => new Date(p.start) < endedAt && (p.end === null || new Date(p.end) > monday));
  if (paused) return null;
  const from = toDateKey(monday);
  const to = toDateKey(endedAt);
  const done = checkIns.filter((c) => c.status === 'done' && c.date >= from && c.date < to).length;
  return done < target ? { week: from, done, target, endedAt } : null;
}
