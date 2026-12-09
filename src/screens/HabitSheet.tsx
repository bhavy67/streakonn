import { startOfDay, subDays } from 'date-fns';
import { useState } from 'react';
import { kindCopy, quickPicks, targetLabel } from '../copy';
import { cleanGoal, formatGoal } from '../domain/amounts';
import { SPECIES } from '../domain/pets';
import { ActionError, createHabit, editStart, updateHabit } from '../data/actions';
import { headline } from '../domain/duration';
import { activeRun, validateStart } from '../domain/streak';
import type { HabitKind, PetSpecies } from '../domain/types';
import { PetPicker } from '../pets/PetPicker';
import type { HabitData } from '../hooks/useData';
import { Sheet } from '../ui/Sheet';
import { fromLocalInput, toLocalInput } from '../ui/time-input';

type Props = { open: boolean; onClose: () => void } & (
  | { mode: 'new'; onCreated: (id: string) => void }
  | { mode: 'edit'; data: HabitData }
);

export function HabitSheet(props: Props) {
  return (
    <Sheet open={props.open} onClose={props.onClose} label={props.mode === 'new' ? 'New streak' : 'Edit streak'}>
      <HabitForm {...props} />
    </Sheet>
  );
}

function HabitForm(props: Props) {
  const editing = props.mode === 'edit' ? props.data : undefined;
  const active = editing ? activeRun(editing.runs) : undefined;

  const [kind, setKind] = useState<HabitKind>(editing?.habit.kind ?? 'quit');
  const [name, setName] = useState(editing?.habit.name ?? '');
  const [earlier, setEarlier] = useState(Boolean(editing));
  const [initialStart] = useState(() =>
    toLocalInput(active ? new Date(active.startAt) : startOfDay(subDays(new Date(), 7))));
  const [startInput, setStartInput] = useState(initialStart);
  const [backfill, setBackfill] = useState(true);
  const [target, setTarget] = useState<number | undefined>(editing?.habit.weeklyTarget);
  const [hidden, setHidden] = useState(Boolean(editing?.habit.private));
  const [alias, setAlias] = useState(editing?.habit.alias ?? '');
  const [pet, setPet] = useState<PetSpecies>(() => editing?.habit.pet ?? SPECIES[Math.floor(Math.random() * SPECIES.length)]!);
  const [goalOn, setGoalOn] = useState(Boolean(editing?.habit.goal));
  const [goalAmount, setGoalAmount] = useState(editing?.habit.goal ? String(editing.habit.goal.amount) : '');
  const [goalUnit, setGoalUnit] = useState(editing?.habit.goal?.unit ?? '');
  const [more, setMore] = useState(Boolean(editing));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const goal = kind === 'build' && goalOn ? cleanGoal('build', { amount: Number(goalAmount), unit: goalUnit }) : undefined;
  const goalError = kind === 'build' && goalOn && !goal ? 'Enter an amount and what it counts, like 20 pages.' : null;
  const picked = quickPicks.some((q) => q.name === name && q.kind === kind);
  const now = Date.now();
  const start = earlier ? fromLocalInput(startInput) : new Date(now);
  const startError = earlier ? validateStart(editing?.runs ?? [], start, now) : null;
  const already = earlier && !startError ? now - start.getTime() : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (startError) return setError(startError);
    if (goalError) return setError(goalError);
    setBusy(true);
    setError(null);
    try {
      if (props.mode === 'new') {
        const id = await createHabit({ name, kind, weeklyTarget: target, goal, pet, startAt: start, backfill: earlier && backfill });
        if (hidden) await updateHabit(id, { private: true, alias });
        props.onClose();
        props.onCreated(id);
      } else {
        await updateHabit(props.data.habit.id, { name, kind, weeklyTarget: target, goal, private: hidden, alias, pet });
        // Compare the inputs, not instants: the input drops seconds and would shift an untouched start.
        if (active && startInput !== initialStart) {
          await editStart(props.data.habit.id, start);
        }
        props.onClose();
      }
    } catch (err) {
      setError(err instanceof ActionError ? err.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const submitLabel = props.mode === 'edit'
    ? 'Save'
    : already >= 60_000 ? `Start · ${headline(already)} already` : 'Start';

  return (
    <form onSubmit={submit} noValidate>
      <h2 className="sheet-title" style={{ marginBottom: 16 }}>{props.mode === 'new' ? 'New streak' : 'Edit streak'}</h2>

      {props.mode === 'new' && (
        <div className="chips" role="group" aria-label="Ideas">
          {quickPicks.map((p) => (
            <button key={p.name} type="button" className="chip" aria-pressed={name === p.name} onClick={() => { setName(p.name); setKind(p.kind); if (p.kind === 'quit') setTarget(undefined); setGoalOn(Boolean(p.goal)); setGoalAmount(p.goal ? String(p.goal.amount) : ''); setGoalUnit(p.goal?.unit ?? ''); }}>{p.name}</button>
          ))}
        </div>
      )}

      <label className="field">
        <span className="label">{props.mode === 'new' ? 'Or your own' : 'Name'}</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={kind === 'quit' ? 'What are you quitting?' : 'What are you building?'} autoComplete="off" />
      </label>

      {(props.mode === 'edit' || (name.trim() !== '' && !picked)) && (
        <div className="seg" role="group" aria-label="Kind">
          {(['quit', 'build'] as const).map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{kindCopy[k].kindLabel}</button>
          ))}
        </div>
      )}

      <span className="label section-label">Your pet</span>
      <PetPicker value={pet} onChange={setPet} />

      {props.mode === 'new' && !more && goal && <p className="field-hint">Goal: {formatGoal(goal)} a day.</p>}

      {props.mode === 'new' && (
        <button type="button" className="more-toggle" aria-expanded={more} onClick={() => setMore(!more)}>
          {more ? 'Fewer options' : 'More options'}
        </button>
      )}

      {more && <>
      <label className="switch-row">
        <span>Private name<small>Home and notifications show another name</small></span>
        <input type="checkbox" className="switch" checked={hidden} onChange={(e) => setHidden(e.target.checked)} />
      </label>
      {hidden && (
        <label className="field">
          <span className="label">Shown as</span>
          <input value={alias} onChange={(e) => setAlias(e.target.value)} maxLength={40} placeholder="Private" autoComplete="off" />
        </label>
      )}

      {kind === 'build' && (
        <>
          <span className="label section-label">How often</span>
          <div className="seg" role="group" aria-label="How often">
            <button type="button" aria-pressed={!target} onClick={() => setTarget(undefined)}>Every day</button>
            <button type="button" aria-pressed={Boolean(target)} onClick={() => setTarget(target ?? 4)}>Some days a week</button>
          </div>
          {target && (
            <>
              <div className="chips" role="group" aria-label="Times a week">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <button key={n} type="button" className="chip chip-num" aria-pressed={target === n} aria-label={targetLabel(n)} onClick={() => setTarget(n)}>{n}×</button>
                ))}
              </div>
              <p className="field-hint">{targetLabel(target)}. Other days are rest days and don't break the streak. After a short week, you choose whether to start again.</p>
            </>
          )}
        </>
      )}

      {kind === 'build' && (
        <>
          <span className="label section-label">How much</span>
          <div className="seg" role="group" aria-label="How much">
            <button type="button" aria-pressed={!goalOn} onClick={() => setGoalOn(false)}>Yes or no</button>
            <button type="button" aria-pressed={goalOn} onClick={() => setGoalOn(true)}>An amount</button>
          </div>
          {goalOn && (
            <>
              <div className="goal-fields">
                <label className="field">
                  <span className="label">Amount a day</span>
                  <input value={goalAmount} onChange={(e) => setGoalAmount(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" placeholder="20" autoComplete="off" />
                </label>
                <label className="field">
                  <span className="label">Of what</span>
                  <input value={goalUnit} onChange={(e) => setGoalUnit(e.target.value)} maxLength={16} placeholder="pages" autoComplete="off" />
                </label>
              </div>
              <p className="field-hint">A day counts once you reach it. Log a little at a time.</p>
            </>
          )}
        </>
      )}

      <span className="label section-label">{props.mode === 'new' ? 'Started' : 'Current stretch started'}</span>
      {props.mode === 'new' && (
        <div className="seg" role="group" aria-label="Start time">
          <button type="button" aria-pressed={!earlier} onClick={() => setEarlier(false)}>Now</button>
          <button type="button" aria-pressed={earlier} onClick={() => setEarlier(true)}>Earlier</button>
        </div>
      )}

      {earlier && (
        <>
          <label className="field">
            <span className="label">Date and time</span>
            <input type="datetime-local" value={startInput} max={toLocalInput(new Date(now))} onChange={(e) => setStartInput(e.target.value)} />
          </label>
          {startError && <p className="field-error">{startError}</p>}
          {props.mode === 'new' && (
            <label className="switch-row">
              <span>Count past days as checked in</span>
              <input type="checkbox" className="switch" checked={backfill} onChange={(e) => setBackfill(e.target.checked)} />
            </label>
          )}
        </>
      )}

      </>}

      {error && <p className="field-error">{error}</p>}
      <button className="btn btn-ink btn-block" disabled={busy || !name.trim() || Boolean(startError) || Boolean(goalError)} style={{ marginTop: 8 }}>
        {submitLabel}
      </button>
    </form>
  );
}
