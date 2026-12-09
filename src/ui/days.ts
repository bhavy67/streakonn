import { toDateKey, type DateKey } from '../domain/dates';
import { pausedDays, sortRuns } from '../domain/streak';
import type { CheckIn, Run } from '../domain/types';

export type DayState = 'done' | 'rest' | 'paused' | 'today' | 'slip' | 'blank' | 'before';

/** Everything needed to draw a habit's days, computed once per render. */
export interface DayModel {
  done: Set<DateKey>;
  rest: Set<DateKey>;
  paused: Set<DateKey>;
  slips: Set<DateKey>;
  firstKey: DateKey | undefined;
  /** First day of the active run; days from here to today can be toggled. */
  activeKey: DateKey | undefined;
  todayKey: DateKey;
}

export function dayModel(runs: readonly Run[], checkIns: readonly CheckIn[], now: number): DayModel {
  const sorted = sortRuns(runs);
  const active = sorted.find((r) => r.endAt === null);
  return {
    done: new Set(checkIns.filter((c) => c.status === 'done').map((c) => c.date)),
    rest: new Set(checkIns.filter((c) => c.status === 'rest').map((c) => c.date)),
    paused: pausedDays(sorted, now),
    slips: new Set(sorted.filter((r) => r.endAt).map((r) => toDateKey(new Date(r.endAt!)))),
    firstKey: sorted[0] && toDateKey(new Date(sorted[0].startAt)),
    activeKey: active && toDateKey(new Date(active.startAt)),
    todayKey: toDateKey(new Date(now)),
  };
}

export function dayState(m: DayModel, key: DateKey): DayState {
  if (m.firstKey && key < m.firstKey) return 'before';
  // A slip day shows as a slip even if it was checked in earlier that day.
  if (m.slips.has(key)) return 'slip';
  if (m.done.has(key)) return 'done';
  if (m.rest.has(key)) return 'rest';
  if (m.paused.has(key)) return 'paused';
  if (key === m.todayKey) return 'today';
  return 'blank';
}

export const dayStateLabel: Record<DayState, string> = {
  done: 'checked in',
  rest: 'rest day',
  paused: 'paused',
  today: 'today, not checked in yet',
  slip: 'started again',
  blank: 'not checked in',
  before: 'before this streak',
};
