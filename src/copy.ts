import { PET_DAYS, type Pet } from './domain/pets';
import type { Goal, Habit, HabitKind } from './domain/types';

export const kindCopy: Record<HabitKind, {
  kindLabel: string;
  question: string;
  yes: string;
  no: string;
  counterLabel: string;
}> = {
  quit: { kindLabel: 'Quitting', question: 'Stayed off it today?', yes: 'Yes', no: 'I slipped', counterLabel: 'Off it for' },
  build: { kindLabel: 'Building', question: 'Did it today?', yes: 'Done', no: 'I missed it', counterLabel: 'Going for' },
};

/** A habit with a weekly target has rest days, so "no" today isn't a miss. */
export function checkInCopy(habit: Pick<Habit, 'kind' | 'weeklyTarget'>) {
  const c = kindCopy[habit.kind];
  return habit.weeklyTarget ? { ...c, no: 'Rest day', restart: 'Start again' } : { ...c, restart: c.no };
}

export const targetLabel = (n: number) => `${n}× a week`;

/** Ideas shown in the new-streak sheet. Picking one also sets the kind. */
export const quickPicks: { name: string; kind: HabitKind; goal?: Goal }[] = [
  { name: 'Gym', kind: 'build' },
  { name: 'Sugar', kind: 'quit' },
  { name: 'Reading', kind: 'build' },
  { name: 'Smoking', kind: 'quit' },
  { name: 'Wake up early', kind: 'build' },
  { name: 'Social media', kind: 'quit' },
  { name: 'Meditation', kind: 'build' },
  { name: 'Alcohol', kind: 'quit' },
  { name: 'Walk', kind: 'build' },
  { name: 'Porn', kind: 'quit' },
  { name: 'Water', kind: 'build', goal: { amount: 8, unit: 'glasses' } },
];

/** Said before a slip, so nobody loses a pet by surprise. */
export const petAtRisk = (pet: Pick<Pet, 'name' | 'day'>) => `${pet.name}, at day ${pet.day} of ${PET_DAYS}, will be gone.`;

/** Gentle pets: said before a slip instead of petAtRisk. */
export const petRests = (pet: Pick<Pet, 'name' | 'day'>) => `${pet.name} will sleep, and carry on from day ${pet.day} of ${PET_DAYS}.`;

/** The two lines a pet's card shows: a big one and a small one. */
export function petLines(pet: Pick<Pet, 'state' | 'day' | 'name' | 'mood'>, streak: string): { big: string; of?: string; small: string } {
  if (pet.mood === 'asleep') return { big: 'Asleep', small: `${pet.name} waits while you're paused` };
  if (pet.day === 0) return { big: 'Egg', small: 'Hatches tomorrow' };
  return { big: `Day ${pet.day}`, of: ` of ${PET_DAYS}`, small: `${pet.name}${pet.mood === 'hungry' ? ' is hungry' : ''} · ${streak}` };
}
