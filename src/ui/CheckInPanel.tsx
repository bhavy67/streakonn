import { format } from 'date-fns';
import { checkInCopy, petAtRisk } from '../copy';
import { checkIn, clearCheckIn, restoreHabit, resumeHabit, slip } from '../data/actions';
import { MetaKey, setMeta } from '../data/meta';
import { petLostBySlip } from '../domain/pets';
import { activeRun, displayName, openPause } from '../domain/streak';
import { announce } from '../pets/moments';
import { lastWeekShort } from '../domain/weeks';
import { useMeta, type HabitData } from '../hooks/useData';
import type { DayModel } from './days';
import { Icon } from './Icon';
import { showToast } from './toast';

/** Today's yes/no question, or what today already holds, with undo. */
export function CheckInPanel({ data, model, now, onSlip }: {
  data: HabitData;
  model: DayModel;
  now: number;
  onSlip: () => void;
}) {
  const { habit, runs } = data;
  const c = checkInCopy(habit);
  const active = activeRun(runs);
  const pause = openPause(active);
  const today = model.todayKey;

  if (habit.archivedAt) {
    return (
      <div className="checkin">
        <div className="checkin-done">
          <span className="checkin-q">Archived {format(new Date(habit.archivedAt), 'd MMM')}. The clock is stopped.</span>
          <button className="btn" onClick={() => restoreHabit(habit.id)}>Restore</button>
        </div>
      </div>
    );
  }

  if (pause) {
    return (
      <div className="checkin">
        <div className="checkin-done">
          <span className="checkin-q">Paused since {format(new Date(pause.start), 'd MMM, h:mm a')}.</span>
          <button className="btn btn-primary" onClick={() => resumeHabit(habit.id)}>Resume</button>
        </div>
      </div>
    );
  }

  return (
    <div className="checkin">
      {active && habit.weeklyTarget && <WeekReview data={data} runId={active.id} now={now} />}
      {model.done.has(today) || model.rest.has(today) ? (
        <div className="checkin-done">
          {model.done.has(today)
            ? <b><span className="check-badge"><Icon name="check" size={13} stroke={2.6} /></span>Checked in today</b>
            : <b><span className="rest-badge" aria-hidden="true" />Rest day today</b>}
          <button className="link-btn" onClick={() => clearCheckIn(habit.id, today)}>Undo</button>
        </div>
      ) : (
        <>
          <p className="checkin-q">{c.question}</p>
          <div className="checkin-btns">
            <button className="btn btn-primary" onClick={() => checkIn(habit.id, today)}>{c.yes}</button>
            <button className="btn btn-quiet" onClick={habit.weeklyTarget ? () => checkIn(habit.id, today, new Date(), 'rest') : onSlip}>{c.no}</button>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * After a week that fell short of the target, ask once whether to keep going
 * or start again from the end of that week. Never decided for the user.
 */
function WeekReview({ data, runId, now }: { data: HabitData; runId: string; now: number }) {
  const active = activeRun(data.runs)!;
  const short = lastWeekShort(active, data.checkIns, data.habit.weeklyTarget!, now);
  const atRisk = short ? petLostBySlip(data.habit, data.runs, short.endedAt, now) : undefined;
  const kept = useMeta<string>(short ? MetaKey.weekKept(runId, short.week) : 'none');
  if (!short || kept !== null) return null;

  const restart = async () => {
    const lost = petLostBySlip(data.habit, data.runs, new Date(short.endedAt), Date.now());
    await slip(data.habit.id, short.endedAt, `${short.done} of ${short.target} that week`);
    if (lost) announce({ kind: 'loss', pet: lost, habitName: displayName(data.habit) });
    else showToast({ title: 'Back on.', body: 'This week is day one.' });
  };

  return (
    <div className="week-review">
      <p>Last week: {short.done} of {short.target}. Keep the streak going?</p>
      {atRisk && <p className="field-hint">{petAtRisk(atRisk)}</p>}
      <div className="checkin-btns">
        <button className="btn" onClick={() => setMeta(MetaKey.weekKept(runId, short.week), 'kept')}>Keep going</button>
        <button className="btn btn-ghost" onClick={restart}>Start again</button>
      </div>
    </div>
  );
}
