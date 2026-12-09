import { calendarDaysInclusive } from './dates';
import type { CheckIn, Run } from './types';

const t = (iso: string) => new Date(iso).getTime();

/** Runs oldest first. */
export function sortRuns(runs: readonly Run[]): Run[] {
  return [...runs].sort((a, b) => t(a.startAt) - t(b.startAt));
}

export function activeRun(runs: readonly Run[]): Run | undefined {
  return runs.find((r) => r.endAt === null);
}

/** Length of a run in ms; the active run is measured up to `now`. */
export function runDuration(run: Run, now: number): number {
  const end = run.endAt === null ? now : t(run.endAt);
  return Math.max(0, end - t(run.startAt));
}

export interface StreakStats {
  /** ms of the active run */
  current: number;
  /** ms of the longest run, active one included */
  best: number;
  /** ms across all runs */
  total: number;
  attempts: number;
  /** 0..1, days checked in ÷ calendar days since the first run started; null before any day has passed */
  checkInRate: number | null;
}

export function streakStats(runs: readonly Run[], checkIns: readonly CheckIn[], now: number): StreakStats {
  const sorted = sortRuns(runs);
  const durations = sorted.map((r) => runDuration(r, now));
  const active = activeRun(sorted);
  const first = sorted[0];
  const days = first ? calendarDaysInclusive(new Date(first.startAt), new Date(now)) : 0;
  return {
    current: active ? runDuration(active, now) : 0,
    best: durations.length ? Math.max(...durations) : 0,
    total: durations.reduce((a, b) => a + b, 0),
    attempts: sorted.length,
    checkInRate: days > 0 ? Math.min(1, checkIns.length / days) : null,
  };
}

/** The run that ended just before the active one, if any. */
export function previousRun(runs: readonly Run[]): Run | undefined {
  const ended = sortRuns(runs).filter((r) => r.endAt !== null);
  return ended[ended.length - 1];
}

/**
 * Checks a new start time for the active run.
 * Returns an error message for the user, or null if valid.
 */
export function validateStart(runs: readonly Run[], start: Date, now: number): string | null {
  const s = start.getTime();
  if (Number.isNaN(s)) return 'Pick a valid date and time.';
  if (s > now) return "The start can't be in the future.";
  const prev = previousRun(runs);
  if (prev?.endAt && s < t(prev.endAt)) return 'The start has to be after your previous run ended.';
  return null;
}

/**
 * Checks a slip time against the active run.
 * Returns an error message for the user, or null if valid.
 */
export function validateSlip(runs: readonly Run[], at: Date, now: number): string | null {
  const a = at.getTime();
  const active = activeRun(runs);
  if (!active) return 'This streak has no running stretch.';
  if (Number.isNaN(a)) return 'Pick a valid date and time.';
  if (a > now) return "A slip can't be in the future.";
  if (a < t(active.startAt)) return 'That time is before this streak started.';
  return null;
}
