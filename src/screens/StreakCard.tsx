import { Link } from 'react-router-dom';
import { kindCopy } from '../copy';
import { activeRun, displayName, isPaused, runDuration } from '../domain/streak';
import { doneThisWeek } from '../domain/weeks';
import type { HabitData } from '../hooks/useData';
import { CheckInPanel } from '../ui/CheckInPanel';
import { Counter } from '../ui/Counter';
import { DayDots } from '../ui/DayDots';
import { dayModel } from '../ui/days';

export function StreakCard({ data, now, onSlip }: { data: HabitData; now: number; onSlip: () => void }) {
  const { habit, runs, checkIns } = data;
  const active = activeRun(runs);
  const paused = isPaused(runs);
  const model = dayModel(runs, checkIns, now);
  return (
    <article className={`card${paused ? ' is-paused' : ''}`} aria-label={displayName(habit)}>
      <Link to={`/s/${habit.id}`} className="card-link">
        <div className="card-head">
          <div className="card-name"><span className="on-dot" aria-hidden="true" /><span>{displayName(habit)}</span></div>
          <div className="label">{paused ? 'Paused' : kindCopy[habit.kind].counterLabel}</div>
        </div>
        <Counter ms={active ? runDuration(active, now) : 0} size="m" />
        <div className="card-foot">
          <DayDots model={model} now={now} />
          {habit.weeklyTarget && <span className="label">{doneThisWeek(checkIns, now)} of {habit.weeklyTarget} this week</span>}
        </div>
      </Link>
      <CheckInPanel data={data} model={model} now={now} onSlip={onSlip} />
    </article>
  );
}
