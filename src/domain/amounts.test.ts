import { describe, expect, it } from 'vitest';
import { amountStats, cleanGoal, formatAmount, statusFor, stepFor } from './amounts';
import { DEFAULT_REMINDERS, planReminders } from './reminders';
import { dayModel, dayState } from '../ui/days';
import type { CheckIn, Habit, Run } from './types';

const ci = (date: string, status: CheckIn['status'], amount?: number): CheckIn => ({ id: `h:${date}`, habitId: 'h', date, status, at: date, ...(amount !== undefined ? { amount } : {}) });

describe('goals', () => {
  it('only build habits can have a goal, and it must be a whole amount with a unit', () => {
    expect(cleanGoal('build', { amount: 20, unit: ' pages ' })).toEqual({ amount: 20, unit: 'pages' });
    expect(cleanGoal('quit', { amount: 20, unit: 'pages' })).toBeUndefined();
    expect(cleanGoal('build', { amount: 0, unit: 'pages' })).toBeUndefined();
    expect(cleanGoal('build', { amount: 20, unit: '  ' })).toBeUndefined();
    expect(cleanGoal('build', { amount: 99999, unit: 'x' })).toBeUndefined();
    expect(cleanGoal('build', { amount: 7.6, unit: 'x' })).toEqual({ amount: 8, unit: 'x' });
    expect(cleanGoal('build', undefined)).toBeUndefined();
    expect(cleanGoal('build', { amount: 5, unit: 'a'.repeat(40) })!.unit).toHaveLength(16);
  });
  it('picks a step that fits the goal', () => {
    expect([8, 20, 45, 120, 600, 10000].map(stepFor)).toEqual([1, 5, 5, 10, 50, 500]);
  });
  it('reaching the goal makes the day done; below it is partial; zero clears', () => {
    const g = { amount: 8, unit: 'glasses' };
    expect([0, 3, 8, 11].map((n) => statusFor(g, n))).toEqual([null, 'partial', 'done', 'done']);
  });
  it('writes amounts for people', () => {
    expect(formatAmount(12, { amount: 20, unit: 'pages' })).toBe('12 of 20 pages');
    expect(formatAmount(5000, { amount: 10000, unit: 'steps' })).toBe('5,000 of 10,000 steps');
  });
});

describe('amount stats', () => {
  it('totals what was logged, partial days included', () => {
    const s = amountStats([ci('2026-01-01', 'done', 20), ci('2026-01-02', 'partial', 5), ci('2026-01-03', 'rest'), ci('2026-01-04', 'done', 25)]);
    expect(s).toEqual({ total: 50, days: 3, average: 17 });
  });
  it('is zero with nothing logged', () => {
    expect(amountStats([])).toEqual({ total: 0, days: 0, average: 0 });
  });
});

describe('a partial day', () => {
  const run: Run = { id: 'r', habitId: 'h', startAt: '2026-01-01T00:00:00.000Z', endAt: null };
  it('stays open: not done, not rest', () => {
    const now = Date.parse('2026-01-05T12:00:00.000Z');
    const m = dayModel([run], [ci('2026-01-02', 'partial', 5), ci('2026-01-03', 'done', 20)], now);
    expect(dayState(m, '2026-01-02')).toBe('partial');
    expect(dayState(m, '2026-01-03')).toBe('done');
    expect(m.amount.get('2026-01-02')).toBe(5);
    expect(m.done.has('2026-01-02')).toBe(false);
  });
  it('still leaves today waiting for a daily reminder', () => {
    const now = new Date(2026, 0, 5, 12, 0).getTime();
    const habit: Habit = { id: 'h', name: 'Reading', kind: 'build', createdAt: run.startAt, order: 1, goal: { amount: 20, unit: 'pages' } };
    const plan = (c: CheckIn[]) => planReminders([{ habit, runs: [{ ...run, startAt: new Date(2026, 0, 1).toISOString() }], checkIns: c }], { ...DEFAULT_REMINDERS, checkIn: true }, now);
    expect(plan([ci('2026-01-05', 'partial', 5)])[0]?.body).toMatch(/waiting/);
    expect(plan([ci('2026-01-05', 'done', 20)])[0]?.at.getDate()).toBe(6);
  });
});
