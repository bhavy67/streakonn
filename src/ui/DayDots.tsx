import { subDays } from 'date-fns';
import { toDateKey } from '../domain/dates';
import { dayState, dayStateLabel, type DayModel } from './days';

/** The last seven days, oldest first. */
export function DayDots({ model, now }: { model: DayModel; now: number }) {
  const keys = Array.from({ length: 7 }, (_, i) => toDateKey(subDays(new Date(now), 6 - i)));
  const states = keys.map((k) => dayState(model, k));
  const doneCount = states.filter((s) => s === 'done').length;
  return (
    <div className="day-dots" role="img" aria-label={`Last 7 days: ${doneCount} checked in`}>
      {keys.map((k, i) => (
        <span key={k} className={`day is-${states[i]}`} title={`${k}: ${dayStateLabel[states[i]!]}`} />
      ))}
    </div>
  );
}
