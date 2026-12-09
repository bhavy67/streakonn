import type { CheckIn, Goal, Habit, HabitKind } from './types';

export const MAX_AMOUNT = 10_000;
export const MAX_UNIT = 16;

/** A sensible "+" step for a goal: 8 glasses go up by 1, 20 pages by 5, 10 000 steps by 500. */
export function stepFor(amount: number): number {
  if (amount <= 12) return 1;
  if (amount <= 60) return 5;
  if (amount <= 300) return 10;
  if (amount <= 1000) return 50;
  return 500;
}

/** A goal only applies to build habits, with a whole amount of 1 to 10 000 and a unit. Anything else means yes or no. */
export function cleanGoal(kind: HabitKind, goal: Partial<Goal> | undefined): Goal | undefined {
  if (kind !== 'build' || !goal) return undefined;
  const amount = Math.round(Number(goal.amount));
  const unit = (goal.unit ?? '').trim().slice(0, MAX_UNIT);
  if (!Number.isFinite(amount) || amount < 1 || amount > MAX_AMOUNT || !unit) return undefined;
  return { amount, unit };
}

/** What a logged amount means for the day. Nothing logged removes the check-in. */
export function statusFor(goal: Goal, amount: number): CheckIn['status'] | null {
  if (amount <= 0) return null;
  return amount >= goal.amount ? 'done' : 'partial';
}

export function cleanAmount(n: number): number {
  return Math.min(MAX_AMOUNT * 10, Math.max(0, Math.round(n)));
}

export const formatGoal = (g: Goal) => `${g.amount.toLocaleString('en')} ${g.unit}`;
export const formatAmount = (n: number, g: Goal) => `${n.toLocaleString('en')} of ${g.amount.toLocaleString('en')} ${g.unit}`;

export interface AmountStats {
  /** Sum of everything logged. */
  total: number;
  /** Days with something logged. */
  days: number;
  /** Mean per day with something logged, rounded. */
  average: number;
}

export function amountStats(checkIns: readonly CheckIn[]): AmountStats {
  const logged = checkIns.filter((c) => (c.status === 'done' || c.status === 'partial') && (c.amount ?? 0) > 0);
  const total = logged.reduce((n, c) => n + (c.amount ?? 0), 0);
  return { total, days: logged.length, average: logged.length ? Math.round(total / logged.length) : 0 };
}

export const hasGoal = (h: Pick<Habit, 'goal'>): h is { goal: Goal } => Boolean(h.goal);
