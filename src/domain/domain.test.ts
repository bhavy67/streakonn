import { describe, expect, it } from 'vitest';
import { calendarDaysInclusive, dateKeysBetween, fromDateKey, toDateKey } from './dates';
import { DAY, HOUR, MINUTE, SECOND, headline, splitDuration, spokenDuration } from './duration';
import { highestMilestone, isMilestone, milestoneLabel, nextMilestone } from './milestones';
import { activeRun, displayName, isPaused, runDuration, streakStats, validateSlip, validateStart } from './streak';
import { doneThisWeek, lastWeekShort } from './weeks';
import { noteWords, slipPatterns, totals } from './insights';
import { DEFAULT_REMINDERS, planReminders } from './reminders';
import type { CheckIn, Habit, Run } from './types';

const run = (id: string, startAt: string, endAt: string | null): Run => ({ id, habitId: 'h', startAt, endAt });
const ci = (date: string, status: CheckIn['status'] = 'done'): CheckIn => ({ id: `h:${date}`, habitId: 'h', date, status, at: date });

describe('duration', () => {
  it('splits elapsed time', () => {
    const p = splitDuration(47 * DAY + 6 * HOUR + 12 * MINUTE + 38 * SECOND + 999);
    expect(p).toMatchObject({ totalDays: 47, days: 47, years: 0, hours: 6, minutes: 12, seconds: 38 });
  });
  it('treats negative time as zero', () => {
    expect(splitDuration(-5000).totalDays).toBe(0);
    expect(splitDuration(-5000).seconds).toBe(0);
  });
  it('splits years from days', () => {
    expect(splitDuration(400 * DAY)).toMatchObject({ years: 1, days: 35, totalDays: 400 });
  });
  it('writes headlines and spoken text', () => {
    expect(headline(30 * SECOND)).toBe('Just started');
    expect(headline(5 * HOUR)).toBe('5 hours');
    expect(headline(DAY)).toBe('1 day');
    expect(headline(47 * DAY + HOUR)).toBe('47 days');
    expect(spokenDuration(47 * DAY + 6 * HOUR + 12 * MINUTE)).toBe('47 days, 6 hours, 12 minutes');
    expect(spokenDuration(10 * SECOND)).toBe('0 minutes');
  });
});

describe('dates', () => {
  it('round-trips date keys in local time', () => {
    expect(toDateKey(fromDateKey('2026-03-29'))).toBe('2026-03-29');
  });
  it('lists every calendar day inclusive', () => {
    const keys = dateKeysBetween(new Date(2026, 9, 30, 22), new Date(2026, 10, 2, 1));
    expect(keys).toEqual(['2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02']);
  });
  it('counts calendar days', () => {
    expect(calendarDaysInclusive(new Date(2026, 0, 1, 23), new Date(2026, 0, 1, 1))).toBe(1);
    expect(calendarDaysInclusive(new Date(2026, 0, 1), new Date(2026, 0, 10))).toBe(10);
  });
});

describe('milestones', () => {
  it('knows fixed and yearly milestones', () => {
    expect([1, 3, 7, 30, 365, 730].every(isMilestone)).toBe(true);
    expect([0, 2, 31, 400].some(isMilestone)).toBe(false);
  });
  it('finds the highest and next milestone', () => {
    expect(highestMilestone(0)).toBe(0);
    expect(highestMilestone(47)).toBe(30);
    expect(highestMilestone(800)).toBe(730);
    expect(nextMilestone(0)).toBe(1);
    expect(nextMilestone(47)).toBe(60);
    expect(nextMilestone(365)).toBe(730);
  });
  it('labels milestones', () => {
    expect(milestoneLabel(1)).toBe('1 day');
    expect(milestoneLabel(30)).toBe('30 days');
    expect(milestoneLabel(730)).toBe('2 years');
  });
});

describe('streak stats', () => {
  const now = new Date('2026-12-09T12:00:00Z').getTime();
  const runs = [
    run('a', '2026-10-01T00:00:00Z', '2026-10-11T00:00:00Z'), // 10 days
    run('c', '2026-11-30T12:00:00Z', null), // 9 days, active
    run('b', '2026-10-11T00:00:00Z', '2026-11-30T12:00:00Z'), // 50.5 days
  ];

  it('finds the active run regardless of order', () => {
    expect(activeRun(runs)?.id).toBe('c');
  });
  it('computes current, best, total and attempts', () => {
    const s = streakStats(runs, [], now);
    expect(s.current).toBe(9 * DAY);
    expect(s.best).toBe(50.5 * DAY);
    expect(s.total).toBe(69.5 * DAY);
    expect(s.attempts).toBe(3);
  });
  it('computes check-in rate over calendar days', () => {
    const s = streakStats([run('x', '2026-12-01T00:00:00', null)], [ci('2026-12-01'), ci('2026-12-02')], new Date('2026-12-04T10:00:00').getTime());
    expect(s.checkInRate).toBe(0.5);
  });
  it('handles a habit with no runs', () => {
    expect(streakStats([], [], now)).toMatchObject({ current: 0, best: 0, total: 0, attempts: 0, checkInRate: null });
  });
});

describe('validation', () => {
  const now = new Date('2026-12-09T12:00:00Z').getTime();
  const runs = [run('a', '2026-10-01T00:00:00Z', '2026-11-01T00:00:00Z'), run('b', '2026-11-01T00:00:00Z', null)];

  it('rejects a start in the future or before the previous run ended', () => {
    expect(validateStart(runs, new Date('2026-12-10T00:00:00Z'), now)).toMatch(/future/);
    expect(validateStart(runs, new Date('2026-10-15T00:00:00Z'), now)).toMatch(/previous run/);
    expect(validateStart(runs, new Date('2026-11-05T00:00:00Z'), now)).toBeNull();
    expect(validateStart(runs, new Date('nope'), now)).toMatch(/valid/);
  });
  it('rejects a slip outside the active run', () => {
    expect(validateSlip(runs, new Date('2026-12-10T00:00:00Z'), now)).toMatch(/future/);
    expect(validateSlip(runs, new Date('2026-10-20T00:00:00Z'), now)).toMatch(/before/);
    expect(validateSlip(runs, new Date(now), now)).toBeNull();
    expect(validateSlip([], new Date(now), now)).toMatch(/no running/);
  });
});

describe('pauses', () => {
  const base = run('p', '2026-12-01T00:00:00Z', null);
  const now = new Date('2026-12-09T00:00:00Z').getTime();

  it('leaves closed and open pauses out of the count', () => {
    const closed = { ...base, pauses: [{ start: '2026-12-03T00:00:00Z', end: '2026-12-05T00:00:00Z' }] };
    expect(runDuration(closed, now)).toBe(6 * DAY);
    const open = { ...closed, pauses: [...closed.pauses, { start: '2026-12-07T00:00:00Z', end: null }] };
    expect(runDuration(open, now)).toBe(4 * DAY);
    expect(runDuration(open, now + 5 * DAY)).toBe(4 * DAY); // frozen while paused
    expect(isPaused([open])).toBe(true);
  });
  it('clips a pause that runs past the end of a finished run', () => {
    const ended = { ...base, endAt: '2026-12-04T00:00:00Z', pauses: [{ start: '2026-12-03T00:00:00Z', end: '2026-12-06T00:00:00Z' }] };
    expect(runDuration(ended, now)).toBe(2 * DAY);
  });
  it('refuses a slip while paused and a start after the first pause', () => {
    const paused = { ...base, pauses: [{ start: '2026-12-05T00:00:00Z', end: null }] };
    expect(validateSlip([paused], new Date(now), now)).toMatch(/Resume/);
    expect(validateStart([paused], new Date('2026-12-06T00:00:00Z'), now)).toMatch(/paused/);
    expect(validateStart([paused], new Date('2026-12-04T00:00:00Z'), now)).toBeNull();
  });
  it('leaves paused and rest days out of the check-in rate', () => {
    const r = { ...run('x', '2026-12-01T09:00:00', null), pauses: [{ start: '2026-12-03T09:00:00', end: '2026-12-04T09:00:00' }] };
    // 1–6 Dec = 6 days; 3 and 4 paused, 5 rest → 3 days counted, 2 done
    const s = streakStats([r], [ci('2026-12-01'), ci('2026-12-02'), ci('2026-12-05', 'rest')], new Date('2026-12-06T10:00:00').getTime());
    expect(s.checkInRate).toBeCloseTo(2 / 3);
  });
});

describe('weekly targets', () => {
  // Wed 9 Dec 2026; last week is Mon 30 Nov – Sun 6 Dec.
  const now = new Date(2026, 11, 9, 12).getTime();
  const r = run('w', new Date(2026, 10, 20).toISOString(), null);

  it('counts done days in the current week only', () => {
    expect(doneThisWeek([ci('2026-12-06'), ci('2026-12-07'), ci('2026-12-08', 'rest'), ci('2026-12-09')], now)).toBe(2);
  });
  it('flags a short last week, with the restart at the following Monday', () => {
    const short = lastWeekShort(r, [ci('2026-11-30'), ci('2026-12-02'), ci('2026-12-03', 'rest')], 3, now);
    expect(short).toMatchObject({ week: '2026-11-30', done: 2, target: 3 });
    expect(short?.endedAt.getTime()).toBe(new Date(2026, 11, 7).getTime());
  });
  it('passes a week that met the target', () => {
    expect(lastWeekShort(r, [ci('2026-11-30'), ci('2026-12-02'), ci('2026-12-06')], 3, now)).toBeNull();
  });
  it('never judges a week the run started in or one with a pause', () => {
    expect(lastWeekShort(run('n', new Date(2026, 11, 2).toISOString(), null), [], 3, now)).toBeNull();
    const paused = { ...r, pauses: [{ start: new Date(2026, 11, 1).toISOString(), end: new Date(2026, 11, 2).toISOString() }] };
    expect(lastWeekShort(paused, [], 3, now)).toBeNull();
  });
});

describe('display name', () => {
  it('hides private names behind an alias or "Private"', () => {
    expect(displayName({ name: 'Porn' })).toBe('Porn');
    expect(displayName({ name: 'Porn', private: true })).toBe('Private');
    expect(displayName({ name: 'Porn', private: true, alias: ' Focus ' })).toBe('Focus');
  });
});

describe('insights', () => {
  const at = (y: number, m: number, d: number, h: number) => new Date(y, m, d, h).toISOString();
  const ended = (id: string, endAt: string, note?: string): Run => ({ id, habitId: 'h', startAt: '2026-01-01T00:00:00Z', endAt, note });

  it('groups slips by local weekday and time of day', () => {
    const p = slipPatterns([
      ended('a', at(2026, 11, 4, 23)), // Fri evening
      ended('b', at(2026, 11, 11, 22)), // Fri evening
      ended('c', at(2026, 11, 6, 2)), // Sun night
      run('d', '2026-12-07T00:00:00Z', null),
    ]);
    expect(p.total).toBe(3);
    expect(p.byWeekday).toEqual([0, 0, 0, 0, 2, 0, 1]);
    expect(p.topWeekday).toBe(4);
    expect(p.byBand).toEqual([1, 0, 0, 2]);
    expect(p.topBand).toBe(3);
  });
  it('names no top when there is a tie', () => {
    const p = slipPatterns([ended('a', at(2026, 11, 4, 23)), ended('b', at(2026, 11, 5, 9))]);
    expect(p.topWeekday).toBeNull();
    expect(p.topBand).toBeNull();
  });
  it('finds words that come up in more than one note', () => {
    expect(noteWords(['Stressed after work', 'work drinks, stressed', 'Late night scrolling', 'WORK again'])).toEqual([
      { word: 'work', count: 3 },
      { word: 'stressed', count: 2 },
    ]);
  });
  it('adds up totals across habits and leaves archived ones out of "running"', () => {
    const now = new Date('2026-12-09T00:00:00Z').getTime();
    const h = (id: string, archivedAt?: string): Habit => ({ id, name: id, kind: 'quit', createdAt: '', order: 1, ...(archivedAt ? { archivedAt } : {}) });
    const t = totals([
      { habit: h('a'), runs: [run('1', '2026-11-29T00:00:00Z', null)], checkIns: [ci('2026-12-01')] },
      { habit: h('b', '2026-12-01T00:00:00Z'), runs: [{ ...run('2', '2026-10-01T00:00:00Z', null), pauses: [{ start: '2026-11-30T00:00:00Z', end: null }] }], checkIns: [] },
    ], now);
    expect(t.daysKept).toBe(10 + 60);
    expect(t.running).toBe(1);
    expect(t.longestNow?.habit.id).toBe('a');
    expect(t.bestEver?.habit.id).toBe('b');
    expect(t.checkIns).toBe(1);
  });
});

describe('reminders', () => {
  const now = new Date(2026, 11, 9, 12, 0).getTime(); // local noon
  const habit = (id: string, extra: Partial<Habit> = {}): Habit => ({ id, name: id, kind: 'quit', createdAt: '', order: 1, ...extra });
  const on = { checkIn: true, time: '21:00', milestones: true };

  it('plans nothing when both are off or nothing is running', () => {
    const d = [{ habit: habit('a'), runs: [run('1', new Date(2026, 11, 1).toISOString(), null)], checkIns: [] }];
    expect(planReminders(d, DEFAULT_REMINDERS, now)).toEqual([]);
    expect(planReminders([], on, now)).toEqual([]);
  });

  it('reminds daily at the chosen time, counting only unanswered streaks today', () => {
    const d = [
      { habit: habit('a'), runs: [run('1', new Date(2026, 11, 1).toISOString(), null)], checkIns: [ci('2026-12-09')] },
      { habit: habit('b'), runs: [run('2', new Date(2026, 11, 1).toISOString(), null)], checkIns: [] },
    ];
    const daily = planReminders(d, { ...on, milestones: false }, now);
    expect(daily).toHaveLength(14);
    expect(daily[0]).toMatchObject({ at: new Date(2026, 11, 9, 21, 0), body: "1 streak is waiting for today's answer." });
    expect(daily[1]!.body).toBe("2 streaks are waiting for today's answer.");
  });

  it('skips today once the time has passed or every streak is answered', () => {
    const d = [{ habit: habit('a'), runs: [run('1', new Date(2026, 11, 1).toISOString(), null)], checkIns: [ci('2026-12-09', 'rest')] }];
    expect(planReminders(d, { ...on, milestones: false }, now)[0]!.at).toEqual(new Date(2026, 11, 10, 21, 0));
    const late = new Date(2026, 11, 9, 22, 0).getTime();
    expect(planReminders([{ ...d[0]!, checkIns: [] }], { ...on, milestones: false }, late)[0]!.at).toEqual(new Date(2026, 11, 10, 21, 0));
  });

  it('schedules the next milestone at the moment it is crossed, without naming the streak', () => {
    const start = new Date(now - 6.5 * DAY);
    const d = [{ habit: habit('a', { name: 'Secret', private: true, alias: 'Focus' }), runs: [run('1', start.toISOString(), null)], checkIns: [] }];
    const [m] = planReminders(d, { ...on, checkIn: false }, now);
    expect(m).toMatchObject({ title: '7 days. Still on.', body: 'Tap to see the streak.', route: '/s/a' });
    expect(JSON.stringify(m)).not.toMatch(/Secret|Focus/);
    expect(m!.at.getTime()).toBe(start.getTime() + 7 * DAY);
  });

  it('leaves paused and archived streaks out', () => {
    const r = run('1', new Date(2026, 11, 1).toISOString(), null);
    const d = [
      { habit: habit('a'), runs: [{ ...r, pauses: [{ start: new Date(2026, 11, 5).toISOString(), end: null }] }], checkIns: [] },
      { habit: habit('b', { archivedAt: new Date(2026, 11, 6).toISOString() }), runs: [{ ...r, id: '2', habitId: 'b' }], checkIns: [] },
    ];
    expect(planReminders(d, on, now)).toEqual([]);
  });
});
