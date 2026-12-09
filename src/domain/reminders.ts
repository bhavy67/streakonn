import { addDays, startOfDay } from 'date-fns';
import { toDateKey } from './dates';
import { DAY, splitDuration } from './duration';
import { milestoneLabel, nextMilestone } from './milestones';
import { activeRun, displayName, openPause, runDuration } from './streak';
import type { CheckIn, Habit, Run } from './types';

export interface ReminderSettings {
  /** A daily nudge to answer today's check-ins. */
  checkIn: boolean;
  /** 'HH:mm', local time */
  time: string;
  /** A notification at the moment a streak crosses its next milestone. */
  milestones: boolean;
}

export const DEFAULT_REMINDERS: ReminderSettings = { checkIn: false, time: '21:00', milestones: false };

export interface PlannedNotification {
  id: number;
  at: Date;
  title: string;
  body: string;
  /** Where tapping it opens the app. */
  route: string;
}

/** Daily reminders are planned this many days ahead, so they keep coming if the app isn't opened for a while. */
export const PLAN_DAYS = 14;
const CHECK_IN_ID = 1000;
const MILESTONE_ID = 2000;

/**
 * Every notification to schedule from `now`, replacing whatever was scheduled before.
 * Check-in reminders never name a streak, only a count. Milestones use the
 * name shown on Home, so private streaks stay private.
 */
export function planReminders(
  all: readonly { habit: Habit; runs: Run[]; checkIns: CheckIn[] }[],
  s: ReminderSettings,
  now: number,
): PlannedNotification[] {
  // Running = on Home and not paused. Archived and paused streaks get no reminders.
  const running = all.filter((d) => !d.habit.archivedAt && activeRun(d.runs) && !openPause(activeRun(d.runs)));
  const out: PlannedNotification[] = [];

  if (s.checkIn && running.length) {
    const [h, m] = s.time.split(':').map(Number);
    const today = toDateKey(new Date(now));
    for (let d = 0; d < PLAN_DAYS; d++) {
      const at = addDays(startOfDay(new Date(now)), d);
      at.setHours(h ?? 21, m ?? 0, 0, 0);
      if (at.getTime() <= now) continue;
      // Today, only streaks not answered yet; later days, all of them.
      const waiting = d === 0 ? running.filter((x) => !x.checkIns.some((c) => c.date === today && c.status !== 'partial')).length : running.length;
      if (!waiting) continue;
      out.push({
        id: CHECK_IN_ID + d,
        at,
        title: 'Time to check in',
        body: waiting === 1 ? "1 streak is waiting for today's answer." : `${waiting} streaks are waiting for today's answer.`,
        route: '/',
      });
    }
  }

  if (s.milestones) {
    running.forEach((d, i) => {
      const run = activeRun(d.runs)!;
      const kept = runDuration(run, now);
      const next = nextMilestone(splitDuration(kept).totalDays);
      out.push({
        id: MILESTONE_ID + i,
        at: new Date(now + next * DAY - kept),
        title: `${milestoneLabel(next)}. Still on.`,
        body: displayName(d.habit),
        route: `/s/${d.habit.id}`,
      });
    });
  }

  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}
