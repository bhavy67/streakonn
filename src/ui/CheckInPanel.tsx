import { kindCopy } from '../copy';
import { checkIn, clearCheckIn } from '../data/actions';
import type { Habit } from '../domain/types';
import { Icon } from './Icon';

/** Today's yes/no question, or the "checked in" line with undo. */
export function CheckInPanel({ habit, todayKey, done, onSlip }: {
  habit: Habit;
  todayKey: string;
  done: boolean;
  onSlip: () => void;
}) {
  const c = kindCopy[habit.kind];
  return (
    <div className="checkin">
      {done ? (
        <div className="checkin-done">
          <b><span className="check-badge"><Icon name="check" size={13} stroke={2.6} /></span>Checked in today</b>
          <button className="link-btn" onClick={() => clearCheckIn(habit.id, todayKey)}>Undo</button>
        </div>
      ) : (
        <>
          <p className="checkin-q">{c.question}</p>
          <div className="checkin-btns">
            <button className="btn btn-primary" onClick={() => checkIn(habit.id, todayKey)}>{c.yes}</button>
            <button className="btn" onClick={onSlip}>{c.no}</button>
          </div>
        </>
      )}
    </div>
  );
}
