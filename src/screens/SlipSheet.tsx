import { useState } from 'react';
import { ActionError, slip } from '../data/actions';
import { MetaKey } from '../data/meta';
import { DAY, headline } from '../domain/duration';
import { petAtRisk, petRests } from '../copy';
import { PET_DAYS, carryOnSlip, petLostBySlip } from '../domain/pets';
import { activeRun, displayName, runDuration, streakStats, validateSlip } from '../domain/streak';
import { announce } from '../pets/moments';
import { useMeta, type HabitData } from '../hooks/useData';
import { Sheet } from '../ui/Sheet';
import { fromLocalInput, toLocalInput } from '../ui/time-input';
import { showToast } from '../ui/toast';

export function SlipSheet({ data, open, onClose }: { data: HabitData | undefined; open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open && Boolean(data)} onClose={onClose} label="Start again">
      {data && <SlipForm data={data} onClose={onClose} />}
    </Sheet>
  );
}

function SlipForm({ data, onClose }: { data: HabitData; onClose: () => void }) {
  const [atInput, setAtInput] = useState(() => toLocalInput(new Date()));
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const now = Date.now();
  const at = fromLocalInput(atInput);
  const atError = validateSlip(data.runs, at, now + 60_000); // the input has minute precision
  const active = activeRun(data.runs);
  const stats = streakStats(data.runs, data.checkIns, now);
  const stretch = active && !atError ? runDuration({ ...active, endAt: at.toISOString() }, now) : stats.current;
  const gentle = useMeta<boolean>(MetaKey.gentlePets) === true;
  const atRisk = atError ? undefined : (gentle ? carryOnSlip(data.habit, data.runs, at, now)?.pet : petLostBySlip(data.habit, data.runs, at, now));
  const bestBefore = Math.max(stretch, ...data.runs.filter((r) => r.endAt !== null).map((r) => runDuration(r, now)));

  const confirm = async () => {
    setBusy(true);
    try {
      // A time in the current minute means "now".
      const when = at.getTime() > Date.now() ? new Date() : at;
      const lost = gentle ? undefined : petLostBySlip(data.habit, data.runs, when, Date.now());
      const rested = gentle ? carryOnSlip(data.habit, data.runs, when, Date.now())?.pet : undefined;
      await slip(data.habit.id, when, note, new Date(), gentle);
      onClose();
      // Best after the slip: the active run counts only up to the slip time.
      const prevBest = Math.max(0, ...data.runs.filter((r) => r.endAt !== null).map((r) => runDuration(r, now)));
      const ended = active ? runDuration({ ...active, endAt: when.toISOString() }, now) : 0;
      const body = ended >= DAY && ended >= prevBest ? `That was your best yet: ${headline(ended)}.`
        : prevBest >= DAY ? `Your best is still ${headline(prevBest)}.`
        : 'Day one starts now.';
      if (lost) announce({ kind: 'loss', pet: lost, habitName: displayName(data.habit), note: ended >= DAY || prevBest >= DAY ? body : undefined });
      else showToast({ title: 'Back on.', body: rested ? `${rested.name} slept through it. Day ${rested.day} of ${PET_DAYS}.` : body });
    } catch (err) {
      setError(err instanceof ActionError ? err.message : 'Something went wrong. Try again.');
      setBusy(false);
    }
  };

  return (
    <>
      <h2 className="sheet-title">Start again?</h2>
      <p className="sheet-text">
        {stretch >= DAY ? `Your ${headline(stretch)} ${stretch < 2 * DAY ? 'stays' : 'stay'} in your history.` : 'This stretch stays in your history.'}
        {bestBefore >= DAY && bestBefore > stretch && ` Your best is ${headline(bestBefore)}.`}
      </p>
      {atRisk && <p className="sheet-text">{gentle ? petRests(atRisk) : petAtRisk(atRisk)}</p>}
      <label className="field">
        <span className="label">When</span>
        <input type="datetime-local" value={atInput} max={toLocalInput(new Date(now))} min={active ? toLocalInput(new Date(active.startAt)) : undefined} onChange={(e) => setAtInput(e.target.value)} />
      </label>
      {atError && <p className="field-error">{atError}</p>}
      <label className="field">
        <span className="label">What happened · optional</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Late night, stressed after work" autoComplete="off" />
      </label>
      {error && <p className="field-error">{error}</p>}
      <div className="sheet-actions">
        <button className="btn btn-ink btn-block" disabled={busy || Boolean(atError)} onClick={confirm}>Start again</button>
        <button className="btn btn-ghost btn-block" onClick={onClose}>Cancel</button>
      </div>
    </>
  );
}
