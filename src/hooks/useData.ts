import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../data/db';
import { getMeta } from '../data/meta';
import type { CheckIn, Habit, Run } from '../domain/types';

export function useHabits(): Habit[] | undefined {
  return useLiveQuery(() => db.habits.orderBy('order').toArray(), []);
}

export interface HabitData {
  habit: Habit;
  runs: Run[];
  checkIns: CheckIn[];
}

/** undefined while loading, null if the habit doesn't exist. */
export function useHabitData(id: string | undefined): HabitData | null | undefined {
  return useLiveQuery(async () => {
    if (!id) return null;
    const habit = await db.habits.get(id);
    if (!habit) return null;
    const [runs, checkIns] = await Promise.all([
      db.runs.where('habitId').equals(id).toArray(),
      db.checkIns.where('habitId').equals(id).toArray(),
    ]);
    return { habit, runs, checkIns };
  }, [id]);
}

export function useMeta<T>(key: string): T | undefined | null {
  // null = loaded and absent, undefined = loading
  return useLiveQuery(async () => (await getMeta<T>(key)) ?? null, [key]);
}
