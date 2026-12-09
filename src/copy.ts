import type { Habit, HabitKind } from './domain/types';

export const kindCopy: Record<HabitKind, {
  kindLabel: string;
  question: string;
  yes: string;
  no: string;
  counterLabel: string;
}> = {
  quit: { kindLabel: 'Quitting', question: 'Stayed off it today?', yes: 'Yes', no: 'I slipped', counterLabel: 'Off it for' },
  build: { kindLabel: 'Building', question: 'Did it today?', yes: 'Done', no: 'Missed', counterLabel: 'Going for' },
};

/** A habit with a weekly target has rest days, so "no" today isn't a miss. */
export function checkInCopy(habit: Pick<Habit, 'kind' | 'weeklyTarget'>) {
  const c = kindCopy[habit.kind];
  return habit.weeklyTarget ? { ...c, no: 'Rest day', restart: 'Start again' } : { ...c, restart: c.no };
}

export const targetLabel = (n: number) => `${n}× a week`;

export const quickPicks: Record<HabitKind, string[]> = {
  quit: ['Sugar', 'Porn', 'Smoking', 'Alcohol', 'Social media'],
  build: ['Gym', 'Reading', 'Wake up early', 'Meditation', 'Walk'],
};
