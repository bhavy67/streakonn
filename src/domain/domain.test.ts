import { describe, expect, it } from 'vitest';
import { calendarDaysInclusive, dateKeysBetween, fromDateKey, toDateKey } from './dates';
import { DAY, HOUR, MINUTE, SECOND, headline, splitDuration, spokenDuration } from './duration';
import { highestMilestone, isMilestone, milestoneLabel, nextMilestone } from './milestones';
import { activeRun, streakStats, validateSlip, validateStart } from './streak';
import type { CheckIn, Run } from './types';

const run = (id: string, startAt: string, endAt: string | null): Run => ({ id, habitId: 'h', startAt, endAt });
const ci = (date: string): CheckIn => ({ id: `h:${date}`, habitId: 'h', date, status: 'done', at: date });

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
