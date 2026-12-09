import { currentPet, type Pet } from '../domain/pets';
import type { HabitData } from '../hooks/useData';
import type { DayModel } from '../ui/days';

/** The pet growing for a habit right now. Build habits show hunger until today is checked in. */
export function petOf(data: HabitData, model: DayModel, now: number): Pet | undefined {
  const fed = model.done.has(model.todayKey) || model.rest.has(model.todayKey);
  return currentPet(data.habit, data.runs, now, data.habit.kind === 'build' ? { fedToday: fed } : {});
}
