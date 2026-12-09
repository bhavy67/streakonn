import { Link } from 'react-router-dom';
import { kindCopy } from '../copy';
import { runDuration, activeRun } from '../domain/streak';
import type { HabitData } from '../hooks/useData';
import { CheckInPanel } from '../ui/CheckInPanel';
import { Counter } from '../ui/Counter';
import { DayDots } from '../ui/DayDots';
import { dayModel } from '../ui/days';

export function StreakCard({ data, now, onSlip }: { data: HabitData; now: number; onSlip: () => void }) {
  const { habit, runs, checkIns } = data;
  const active = activeRun(runs);
  const model = dayModel(runs, checkIns, now);
  return (
    <article className="card" aria-label={habit.name}>
      <Link to={`/s/${habit.id}`} className="card-link">
        <div className="card-head">
          <div className="card-name"><span className="on-dot" aria-hidden="true" /><span>{habit.name}</span></div>
          <div className="label">{kindCopy[habit.kind].counterLabel}</div>
        </div>
        <Counter ms={active ? runDuration(active, now) : 0} size="m" />
        <DayDots model={model} now={now} />
      </Link>
      <CheckInPanel habit={habit} todayKey={model.todayKey} done={model.done.has(model.todayKey)} onSlip={onSlip} />
    </article>
  );
}
