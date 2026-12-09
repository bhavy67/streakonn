import { useState } from 'react';
import { ActionError, logAmount } from '../data/actions';
import { MAX_AMOUNT } from '../domain/amounts';
import type { Goal } from '../domain/types';
import { Sheet } from '../ui/Sheet';

/** Type an exact amount for today, or say the goal is reached. */
export function AmountSheet({ habitId, date, goal, current, open, onClose }: {
  habitId: string; date: string; goal: Goal; current: number; open: boolean; onClose: () => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} label="Log an amount">
      <AmountForm habitId={habitId} date={date} goal={goal} current={current} onClose={onClose} />
    </Sheet>
  );
}

function AmountForm({ habitId, date, goal, current, onClose }: {
  habitId: string; date: string; goal: Goal; current: number; onClose: () => void;
}) {
  const [value, setValue] = useState(current > 0 ? String(current) : '');
  const [error, setError] = useState<string | null>(null);

  const save = async (n: number) => {
    try {
      await logAmount(habitId, date, n);
      onClose();
    } catch (err) {
      setError(err instanceof ActionError ? err.message : 'Something went wrong. Try again.');
    }
  };
  const n = Number(value);
  const valid = value.trim() !== '' && Number.isFinite(n) && n >= 0 && n <= MAX_AMOUNT * 10;

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (valid) void save(n); }} noValidate>
      <h2 className="sheet-title" style={{ marginBottom: 4 }}>How much today?</h2>
      <p className="sheet-text">Your goal is {goal.amount.toLocaleString('en')} {goal.unit}.</p>
      <label className="field">
        <span className="label">{goal.unit}</span>
        <input value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" autoComplete="off" placeholder="0" />
      </label>
      {error && <p className="field-error">{error}</p>}
      <div className="sheet-actions">
        <button className="btn btn-ink btn-block" disabled={!valid}>Save</button>
        <button type="button" className="btn btn-block" onClick={() => void save(Math.max(goal.amount, current))}>Goal reached</button>
      </div>
    </form>
  );
}
