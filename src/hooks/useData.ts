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

/** All habits with their runs and check-ins, in home-screen order. */
export function useAllHabitData(): HabitData[] | undefined {
  return useLiveQuery(async () => {
    const [habits, runs, checkIns] = await Promise.all([db.habits.orderBy('order').toArray(), db.runs.toArray(), db.checkIns.toArray()]);
    return habits.map((habit) => ({
      habit,
      runs: runs.filter((r) => r.habitId === habit.id),
      checkIns: checkIns.filter((c) => c.habitId === habit.id),
    }));
  }, []);
}

