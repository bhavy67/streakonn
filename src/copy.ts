import type { HabitKind } from './domain/types';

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

export const quickPicks: Record<HabitKind, string[]> = {
  quit: ['Sugar', 'Porn', 'Smoking', 'Alcohol', 'Social media'],
  build: ['Gym', 'Reading', 'Wake up early', 'Meditation', 'Walk'],
};
