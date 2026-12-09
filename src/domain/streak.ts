import { calendarDaysInclusive, dateKeysBetween } from './dates';
import type { CheckIn, Habit, Pause, Run } from './types';

const t = (iso: string) => new Date(iso).getTime();

/** Runs oldest first. */
export function sortRuns(runs: readonly Run[]): Run[] {
  return [...runs].sort((a, b) => t(a.startAt) - t(b.startAt));
}

export function activeRun(runs: readonly Run[]): Run | undefined {
  return runs.find((r) => r.endAt === null);
}

/** The pause still running on a run, if any. */
export function openPause(run: Run | undefined): Pause | undefined {
  return run?.pauses?.find((p) => p.end === null);
}

export function isPaused(runs: readonly Run[]): boolean {
  return openPause(activeRun(runs)) !== undefined;
}

/** Paused ms inside the run, measured up to `end`. */
function pausedWithin(run: Run, end: number): number {
  const from = t(run.startAt);
  let ms = 0;
  for (const p of run.pauses ?? []) {
    const a = Math.max(from, t(p.start));
    const b = Math.min(end, p.end === null ? end : t(p.end));
    if (b > a) ms += b - a;
  }
  return ms;
}

/** Counted length of a run in ms, paused time left out; the active run is measured up to `now`. */
export function runDuration(run: Run, now: number): number {
  const end = run.endAt === null ? now : t(run.endAt);
  return Math.max(0, end - t(run.startAt) - pausedWithin(run, end));
}

export interface StreakStats {
  /** ms of the active run */
  current: number;
  /** ms of the longest run, active one included */
  best: number;
  /** ms across all runs */
  total: number;
  attempts: number;
  /** 0..1, days checked in ÷ calendar days since the first run started (paused days left out); null before any day has passed */
  checkInRate: number | null;
}

export function streakStats(runs: readonly Run[], checkIns: readonly CheckIn[], now: number): StreakStats {
  const sorted = sortRuns(runs);
  const durations = sorted.map((r) => runDuration(r, now));
  const active = activeRun(sorted);
  const first = sorted[0];
  const done = new Set(checkIns.filter((c) => c.status === 'done').map((c) => c.date));
  const excused = new Set([...pausedDays(sorted, now), ...checkIns.filter((c) => c.status === 'rest').map((c) => c.date)]);
  let days = first ? calendarDaysInclusive(new Date(first.startAt), new Date(now)) : 0;
  for (const d of excused) if (!done.has(d)) days--;
  return {
    current: active ? runDuration(active, now) : 0,
    best: durations.length ? Math.max(...durations) : 0,
    total: durations.reduce((a, b) => a + b, 0),
    attempts: sorted.length,
    checkInRate: days > 0 ? Math.min(1, done.size / days) : null,
  };
}

/** Calendar days touched by a pause, as date keys. */
export function pausedDays(runs: readonly Run[], now: number): Set<string> {
  const keys = new Set<string>();
  for (const r of runs) {
    for (const p of r.pauses ?? []) {
      const end = p.end === null ? now : t(p.end);
      for (const k of dateKeysBetween(new Date(p.start), new Date(end))) keys.add(k);
    }
  }
  return keys;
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
  const firstPause = activeRun(runs)?.pauses?.[0];
  if (firstPause && s > t(firstPause.start)) return 'The start has to be before the streak was first paused.';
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
  if (openPause(active)) return 'Resume the streak first.';
  if (Number.isNaN(a)) return 'Pick a valid date and time.';
  if (a > now) return "A slip can't be in the future.";
  if (a < t(active.startAt)) return 'That time is before this streak started.';
  return null;
}

/** The name shown on Home and in notifications. The real name only appears on the streak's own screen. */
export function displayName(habit: Pick<Habit, 'name' | 'private' | 'alias'>): string {
  if (!habit.private) return habit.name;
  return habit.alias?.trim() || 'Private';
}
