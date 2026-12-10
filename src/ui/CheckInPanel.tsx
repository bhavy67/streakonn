import { format } from '../domain/format-date';
import { checkInCopy, petAtRisk, petRests } from '../copy';
import { checkIn, clearCheckIn, logAmount, restoreHabit, resumeHabit, slip } from '../data/actions';
import { formatAmount, stepFor } from '../domain/amounts';
import { AmountSheet } from '../screens/AmountSheet';
import { MetaKey, setMeta } from '../data/meta';
import { PET_DAYS, carryOnSlip, petLostBySlip } from '../domain/pets';
import { useState } from 'react';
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
  const goal = habit.goal;
  const [typing, setTyping] = useState(false);
  const logged = model.amount.get(today) ?? 0;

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
            ? <b><span className="check-badge"><Icon name="check" size={13} stroke={2.6} /></span>{goal ? `Done · ${formatAmount(logged, goal)}` : 'Checked in today'}</b>
            : <b><span className="rest-badge" aria-hidden="true" />Rest day today</b>}
          <span className="checkin-side">
            {goal && model.done.has(today) && <button className="link-btn" onClick={() => setTyping(true)}>Change</button>}
            <button className="link-btn" onClick={() => clearCheckIn(habit.id, today)}>Undo</button>
          </span>
        </div>
      ) : goal ? (
        <>
          <div className="amount-head">
            <p className="checkin-q">{c.question}</p>
            <button className="amount-now" onClick={() => setTyping(true)} aria-label={`Logged ${formatAmount(logged, goal)}. Change`}>{formatAmount(logged, goal)}</button>
          </div>
          <div className="amount-bar" role="img" aria-label={`${Math.min(100, Math.round((logged / goal.amount) * 100))}% of today's goal`}><span style={{ width: `${Math.min(100, (logged / goal.amount) * 100)}%` }} /></div>
          <div className="checkin-btns">
            <button className="btn btn-primary" onClick={() => logAmount(habit.id, today, logged + stepFor(goal.amount))}>+ {stepFor(goal.amount)}{stepFor(goal.amount) > 1 ? ` ${goal.unit}` : ''}</button>
            <button className="btn btn-quiet" onClick={habit.weeklyTarget ? () => checkIn(habit.id, today, new Date(), 'rest') : onSlip}>{c.no}</button>
          </div>
        </>
      ) : (
        <>
          <p className="checkin-q">{c.question}</p>
          <div className="checkin-btns">
            <button className="btn btn-primary" onClick={() => checkIn(habit.id, today)}>{c.yes}</button>
            <button className="btn btn-quiet" onClick={habit.weeklyTarget ? () => checkIn(habit.id, today, new Date(), 'rest') : onSlip}>{c.no}</button>
          </div>
        </>
      )}
      {goal && <AmountSheet habitId={habit.id} date={today} goal={goal} current={logged} open={typing} onClose={() => setTyping(false)} />}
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
  const gentle = useMeta<boolean>(MetaKey.gentlePets) === true;
  const atRisk = short ? (gentle ? carryOnSlip(data.habit, data.runs, short.endedAt, now)?.pet : petLostBySlip(data.habit, data.runs, short.endedAt, now)) : undefined;
  const kept = useMeta<string>(short ? MetaKey.weekKept(runId, short.week) : 'none');
  if (!short || kept !== null) return null;

  const restart = async () => {
    const lost = gentle ? undefined : petLostBySlip(data.habit, data.runs, new Date(short.endedAt), Date.now());
    const rested = gentle ? carryOnSlip(data.habit, data.runs, new Date(short.endedAt), Date.now())?.pet : undefined;
    await slip(data.habit.id, short.endedAt, `${short.done} of ${short.target} that week`, new Date(), gentle);
    if (lost) announce({ kind: 'loss', pet: lost, habitName: displayName(data.habit) });
    else showToast({ title: 'Back on.', body: rested ? `${rested.name} slept through it. Day ${rested.day} of ${PET_DAYS}.` : 'This week is day one.' });
  };

  return (
    <div className="week-review">
      <p>Last week: {short.done} of {short.target}. Keep the streak going?</p>
      {atRisk && <p className="field-hint">{gentle ? petRests(atRisk) : petAtRisk(atRisk)}</p>}
      <div className="checkin-btns">
        <button className="btn" onClick={() => setMeta(MetaKey.weekKept(runId, short.week), 'kept')}>Keep going</button>
        <button className="btn btn-ghost" onClick={restart}>Start again</button>
      </div>
    </div>
  );
}
