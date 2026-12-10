import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../data/db';
import { MetaKey } from '../data/meta';
import { splitDuration } from '../domain/duration';
import { highestMilestone, milestoneLabel } from '../domain/milestones';
import { displayName, runDuration } from '../domain/streak';
import { useNow } from '../hooks/useNow';
import { showToast } from '../ui/toast';

/**
 * Celebrates each milestone once per run. The first time a run is seen, its
 * current milestone is recorded silently, so creating a back-dated streak or
 * importing a backup doesn't trigger a burst of old milestones.
 */
export function MilestoneWatcher() {
  const now = useNow();
  const navigate = useNavigate();
  const state = useLiveQuery(async () => {
    const [habits, runs] = await Promise.all([db.habits.toArray(), db.runs.filter((r) => r.endAt === null).toArray()]);
    const seen = await db.meta.bulkGet(runs.map((r) => MetaKey.milestoneSeen(r.id)));
    return runs.map((run, i) => {
      const habit = habits.find((h) => h.id === run.habitId);
      return { run, name: habit ? displayName(habit) : '', seen: seen[i]?.value as number | undefined };
    });
  }, []);

  useEffect(() => {
    if (!state) return;
    for (const { run, name, seen } of state) {
      const reached = highestMilestone(splitDuration(runDuration(run, now)).totalDays);
      if (seen === undefined) {
        void db.meta.put({ key: MetaKey.milestoneSeen(run.id), value: reached });
      } else if (reached > seen) {
        void db.meta.put({ key: MetaKey.milestoneSeen(run.id), value: reached });
        const habitId = run.habitId;
        // A pet hatches on day 1, and that moment says it. A toast on top would only repeat it.
        if (reached === 1) continue;
        showToast({
          title: `${milestoneLabel(reached)}. Still on.`, body: name, milestone: true,
          action: { label: 'Share', onClick: () => navigate(`/s/${habitId}?share=1`) },
        }, 8000);
      }
    }
  }, [state, now, navigate]);

  return null;
}
