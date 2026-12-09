import { getHours, getISODay } from 'date-fns';
import { DAY } from './duration';
import { activeRun, runDuration } from './streak';
import type { CheckIn, Habit, Run } from './types';

export const WEEKDAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
export const BANDS = [
  { name: 'Night', short: 'Night', phrase: 'at night', from: 0, to: 6 },
  { name: 'Morning', short: 'Morn.', phrase: 'in the morning', from: 6, to: 12 },
  { name: 'Afternoon', short: 'Aft.', phrase: 'in the afternoon', from: 12, to: 18 },
  { name: 'Evening', short: 'Eve.', phrase: 'in the evening', from: 18, to: 24 },
] as const;

/** Below this many slips there's no pattern worth showing. */
export const MIN_SLIPS = 3;

export interface SlipPatterns {
  total: number;
  /** Monday first */
  byWeekday: number[];
  /** Night, morning, afternoon, evening */
  byBand: number[];
  /** Index of a weekday or band with strictly more slips than any other, if there is one. */
  topWeekday: number | null;
  topBand: number | null;
  /** Words that come up in two or more slip notes, most common first. */
  words: { word: string; count: number }[];
}

const clearLead = (counts: number[]): number | null => {
  const max = Math.max(...counts);
  return max > 0 && counts.filter((c) => c === max).length === 1 ? counts.indexOf(max) : null;
};

const STOP = new Set(('a an the and or but so to of in on at for with from by as is was were be been am are it its it\'s this that ' +
  'i me my we our you your he she they them his her their just very really too then than there here not no had have has ' +
  'did do does got get after before when while again some out up off about into over today').split(' '));

/** Words used in two or more different notes. Counted once per note, in the device's language as typed. */
export function noteWords(notes: readonly string[], limit = 5): { word: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const note of notes) {
    const words = new Set(note.toLowerCase().match(/\p{L}[\p{L}'-]+/gu) ?? []);
    for (const w of words) if (w.length > 2 && !STOP.has(w)) counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return [...counts]
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([word, count]) => ({ word, count }));
}

/** When slips happen, from the end times of finished runs (local time). */
export function slipPatterns(runs: readonly Run[]): SlipPatterns {
  const ended = runs.filter((r) => r.endAt !== null);
  const byWeekday = Array<number>(7).fill(0);
  const byBand = Array<number>(4).fill(0);
  for (const r of ended) {
    const at = new Date(r.endAt!);
    byWeekday[getISODay(at) - 1]!++;
    byBand[BANDS.findIndex((b) => getHours(at) >= b.from && getHours(at) < b.to)]!++;
  }
  return {
    total: ended.length,
    byWeekday,
    byBand,
    topWeekday: clearLead(byWeekday),
    topBand: clearLead(byBand),
    words: noteWords(ended.flatMap((r) => (r.note ? [r.note] : []))),
  };
}

export interface HabitTotals {
  habit: Habit;
  current: number;
  best: number;
  total: number;
}

export interface Totals {
  /** Whole days across every run of every habit, paused time left out. */
  daysKept: number;
  /** Streaks on Home (not archived). */
  running: number;
  /** Longest current streak among running ones. */
  longestNow: HabitTotals | null;
  /** Longest run ever, any habit. */
  bestEver: HabitTotals | null;
  checkIns: number;
}

export function totals(all: readonly { habit: Habit; runs: Run[]; checkIns: CheckIn[] }[], now: number): Totals {
  const rows: HabitTotals[] = all.map(({ habit, runs }) => {
    const active = activeRun(runs);
    const durations = runs.map((r) => runDuration(r, now));
    return {
      habit,
      current: active ? runDuration(active, now) : 0,
      best: durations.length ? Math.max(...durations) : 0,
      total: durations.reduce((a, b) => a + b, 0),
    };
  });
  const live = rows.filter((r) => !r.habit.archivedAt);
  const top = (list: HabitTotals[], key: 'current' | 'best') =>
    list.reduce<HabitTotals | null>((a, b) => (!a || b[key] > a[key] ? b : a), null);
  return {
    daysKept: Math.floor(rows.reduce((a, r) => a + r.total, 0) / DAY),
    running: live.length,
    longestNow: top(live, 'current'),
    bestEver: top(rows, 'best'),
    checkIns: all.reduce((a, d) => a + d.checkIns.filter((c) => c.status === 'done').length, 0),
  };
}
