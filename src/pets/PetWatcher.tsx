import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect } from 'react';
import { db } from '../data/db';
import { MetaKey } from '../data/meta';
import { savePetNames } from '../data/actions';
import { releaseDue, unnamedPets } from '../domain/pets';
import { displayName } from '../domain/streak';
import { useNow } from '../hooks/useNow';
import { announce } from './moments';

/**
 * Gives every pet its own name, and celebrates each release once. The first time a run is looked at, only a release
 * from the last two days is shown (see `releaseDue`).
 */
export function PetWatcher() {
  const now = useNow();
  const state = useLiveQuery(async () => {
    const [habits, allRuns] = await Promise.all([db.habits.toArray(), db.runs.toArray()]);
    const runs = allRuns.filter((r) => r.endAt === null);
    const seen = await db.meta.bulkGet(runs.map((r) => MetaKey.petsSeen(r.id)));
    return {
      names: habits.map((habit) => ({ habit, runs: allRuns.filter((r) => r.habitId === habit.id) })),
      watch: runs.flatMap((run, i) => {
        const habit = habits.find((h) => h.id === run.habitId);
        return habit ? [{ habit, run, seen: seen[i]?.value as number | undefined }] : [];
      }),
    };
  }, []);

  useEffect(() => {
    if (!state) return;
    void savePetNames(unnamedPets(state.names, now));
    for (const { habit, run, seen } of state.watch) {
      const due = releaseDue(habit, run, seen, now);
      if (due.mark !== seen && !habit.archivedAt) void db.meta.put({ key: MetaKey.petsSeen(run.id), value: due.mark });
      if (due.pet) announce({ kind: 'release', pet: due.pet, habitId: habit.id, habitName: displayName(habit) });
    }
  }, [state, now]);

  return null;
}
