import { subDays } from 'date-fns';
import { dateKeysBetween, toDateKey, type DateKey } from '../domain/dates';
import { activeRun, validateSlip, validateStart } from '../domain/streak';
import type { CheckIn, Habit, HabitKind, Run } from '../domain/types';
import { db } from './db';

const uid = () => crypto.randomUUID();
const checkInId = (habitId: string, date: DateKey) => `${habitId}:${date}`;

export class ActionError extends Error {}

/** Ask the browser not to evict our data. Safe to call repeatedly. */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    return (await navigator.storage.persisted()) || (await navigator.storage.persist());
  } catch {
    return false;
  }
}

export interface NewHabit {
  name: string;
  kind: HabitKind;
  startAt: Date;
  /** Mark every calendar day before today, since the start, as checked in. */
  backfill: boolean;
}

export async function createHabit(input: NewHabit, now = new Date()): Promise<string> {
  const name = input.name.trim();
  if (!name) throw new ActionError('Give the streak a name.');
  const err = validateStart([], input.startAt, now.getTime());
  if (err) throw new ActionError(err);

  const habitId = uid();
  await db.transaction('rw', db.habits, db.runs, db.checkIns, async () => {
    const last = await db.habits.orderBy('order').last();
    const habit: Habit = { id: habitId, name, kind: input.kind, createdAt: now.toISOString(), order: (last?.order ?? 0) + 1 };
    const run: Run = { id: uid(), habitId, startAt: input.startAt.toISOString(), endAt: null };
    await db.habits.add(habit);
    await db.runs.add(run);
    if (input.backfill) {
      const yesterday = subDays(now, 1);
      if (input.startAt <= yesterday) {
        const at = now.toISOString();
        const rows: CheckIn[] = dateKeysBetween(input.startAt, yesterday).map((date) => ({
          id: checkInId(habitId, date), habitId, date, status: 'done', at,
        }));
        await db.checkIns.bulkPut(rows);
      }
    }
  });
  void requestPersistence();
  return habitId;
}

export async function updateHabit(id: string, patch: Partial<Pick<Habit, 'name' | 'kind'>>): Promise<void> {
  if (patch.name !== undefined) {
    patch.name = patch.name.trim();
    if (!patch.name) throw new ActionError('Give the streak a name.');
  }
  await db.habits.update(id, patch);
}

export async function deleteHabit(id: string): Promise<void> {
  await db.transaction('rw', db.habits, db.runs, db.checkIns, db.meta, async () => {
    const runIds = (await db.runs.where('habitId').equals(id).primaryKeys()) as string[];
    await db.meta.bulkDelete(runIds.map((r) => `milestoneSeen:${r}`));
    await db.runs.where('habitId').equals(id).delete();
    await db.checkIns.where('habitId').equals(id).delete();
    await db.habits.delete(id);
  });
}

/** Swap a habit with its neighbour on the home screen. */
export async function moveHabit(id: string, direction: -1 | 1): Promise<void> {
  await db.transaction('rw', db.habits, async () => {
    const all = await db.habits.orderBy('order').toArray();
    const i = all.findIndex((h) => h.id === id);
    const j = i + direction;
    const a = all[i];
    const b = all[j];
    if (!a || !b) return;
    await db.habits.update(a.id, { order: b.order });
    await db.habits.update(b.id, { order: a.order });
  });
}

/** Mark a day as checked in. Only today or earlier days of the active run are allowed. */
export async function checkIn(habitId: string, date: DateKey, now = new Date()): Promise<void> {
  if (date > toDateKey(now)) throw new ActionError("You can't check in for a future day.");
  await db.checkIns.put({ id: checkInId(habitId, date), habitId, date, status: 'done', at: now.toISOString() });
}

export async function clearCheckIn(habitId: string, date: DateKey): Promise<void> {
  await db.checkIns.delete(checkInId(habitId, date));
}

/** End the active run at `at` and start the next one from the same instant. */
export async function slip(habitId: string, at: Date, note: string | undefined, now = new Date()): Promise<void> {
  await db.transaction('rw', db.runs, async () => {
    const runs = await db.runs.where('habitId').equals(habitId).toArray();
    const err = validateSlip(runs, at, now.getTime());
    if (err) throw new ActionError(err);
    const active = activeRun(runs)!;
    const iso = at.toISOString();
    const trimmed = note?.trim();
    await db.runs.update(active.id, { endAt: iso, ...(trimmed ? { note: trimmed } : {}) });
    await db.runs.add({ id: uid(), habitId, startAt: iso, endAt: null });
  });
}

/** Correct the start of the active run. */
export async function editStart(habitId: string, start: Date, now = new Date()): Promise<void> {
  await db.transaction('rw', db.runs, async () => {
    const runs = await db.runs.where('habitId').equals(habitId).toArray();
    const err = validateStart(runs, start, now.getTime());
    if (err) throw new ActionError(err);
    const active = activeRun(runs);
    if (active) await db.runs.update(active.id, { startAt: start.toISOString() });
  });
}

export async function eraseAll(): Promise<void> {
  await db.transaction('rw', db.habits, db.runs, db.checkIns, db.meta, async () => {
    await Promise.all([db.habits.clear(), db.runs.clear(), db.checkIns.clear(), db.meta.clear()]);
  });
}
