import { subDays } from 'date-fns';
import { cleanAmount, cleanGoal, statusFor } from '../domain/amounts';
import { dateKeysBetween, toDateKey, type DateKey } from '../domain/dates';
import { carryOnSlip } from '../domain/pets';
import { activeRun, openPause, validateSlip, validateStart } from '../domain/streak';
import type { CheckIn, Goal, Habit, HabitKind, PetSpecies, Run } from '../domain/types';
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
  /** Build habits only: times a week (1–6); absent = every day. */
  weeklyTarget?: number;
  /** Companion species; absent = picked from the habit id. */
  pet?: PetSpecies;
  /** Build habits only: a day is done once this amount is logged. */
  goal?: Goal;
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
    const target = cleanTarget(input.kind, input.weeklyTarget);
    if (target) habit.weeklyTarget = target;
    if (input.pet) habit.pet = input.pet;
    const goal = cleanGoal(input.kind, input.goal);
    if (goal) habit.goal = goal;
    const run: Run = { id: uid(), habitId, startAt: input.startAt.toISOString(), endAt: null };
    await db.habits.add(habit);
    await db.runs.add(run);
    if (input.backfill) {
      const yesterday = subDays(now, 1);
      if (input.startAt <= yesterday) {
        const at = now.toISOString();
        const rows: CheckIn[] = dateKeysBetween(input.startAt, yesterday).map((date) => ({
          id: checkInId(habitId, date), habitId, date, status: 'done', at, ...(goal ? { amount: goal.amount } : {}),
        }));
        await db.checkIns.bulkPut(rows);
      }
    }
  });
  void requestPersistence();
  return habitId;
}

/** A weekly target only applies to build habits and must be 1–6; anything else means every day. */
function cleanTarget(kind: HabitKind, target: number | undefined): number | undefined {
  if (kind !== 'build' || target === undefined) return undefined;
  const n = Math.round(target);
  return n >= 1 && n <= 6 ? n : undefined;
}

export type HabitPatch = Partial<Pick<Habit, 'name' | 'kind' | 'weeklyTarget' | 'private' | 'alias' | 'pet' | 'goal'>>;

/** Updates editable fields. A field set to undefined is removed. */
export async function updateHabit(id: string, patch: HabitPatch, now = new Date()): Promise<void> {
  if (patch.name !== undefined) {
    patch.name = patch.name.trim();
    if (!patch.name) throw new ActionError('Give the streak a name.');
  }
  await db.habits.where('id').equals(id).modify((h) => {
    Object.assign(h, patch);
    const target = cleanTarget(h.kind, h.weeklyTarget);
    if (target) h.weeklyTarget = target;
    else delete h.weeklyTarget;
    const alias = h.alias?.trim();
    if (h.private && alias) h.alias = alias.slice(0, 40);
    else delete h.alias;
    if (!h.private) delete h.private;
    if (h.pet === undefined) delete h.pet;
    const goal = cleanGoal(h.kind, h.goal);
    if (goal) h.goal = goal;
    else delete h.goal;
  });
  await reviewToday(id, now);
}

/**
 * After the goal changes: no goal means no partial amounts, and today is judged against the new goal.
 * Days before today keep what they were; history isn't rewritten.
 */
async function reviewToday(habitId: string, now = new Date()): Promise<void> {
  const habit = await db.habits.get(habitId);
  if (!habit) return;
  const today = toDateKey(now);
  await db.transaction('rw', db.checkIns, async () => {
    const rows = await db.checkIns.where('habitId').equals(habitId).toArray();
    for (const c of rows) {
      if (!habit.goal) {
        if (c.status === 'partial') await db.checkIns.delete(c.id);
        else if (c.amount !== undefined) await db.checkIns.put({ ...c, amount: undefined });
      } else if (c.date === today && c.amount !== undefined) {
        const status = statusFor(habit.goal, c.amount);
        if (status && status !== c.status) await db.checkIns.put({ ...c, status });
      }
    }
  });
}

/** Stores generated names, never over a name that is already there. */
export async function savePetNames(assignments: { runId: string; chapter: number; name: string }[]): Promise<void> {
  if (assignments.length === 0) return;
  await db.transaction('rw', db.runs, async () => {
    for (const a of assignments) {
      await db.runs.where('id').equals(a.runId).modify((r) => {
        const names = { ...(r.petNames ?? {}) };
        if (names[String(a.chapter)] === undefined) names[String(a.chapter)] = a.name;
        r.petNames = names;
      });
    }
  });
}

/** Names the pet of one chapter of a run. An empty name goes back to the default one. */
export async function renamePet(runId: string, chapter: number, name: string): Promise<void> {
  const clean = name.trim().slice(0, 24);
  await db.runs.where('id').equals(runId).modify((r) => {
    const names = { ...(r.petNames ?? {}) };
    if (clean) names[String(chapter)] = clean;
    else delete names[String(chapter)];
    if (Object.keys(names).length) r.petNames = names;
    else delete r.petNames;
  });
}

export async function deleteHabit(id: string): Promise<void> {
  await db.transaction('rw', db.habits, db.runs, db.checkIns, db.meta, async () => {
    const runIds = (await db.runs.where('habitId').equals(id).primaryKeys()) as string[];
    const runKeys = new Set(runIds);
    const metaKeys = (await db.meta.toCollection().primaryKeys()) as string[];
    await db.meta.bulkDelete(metaKeys.filter((k) => runKeys.has(k.split(':')[1] ?? '')));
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

/** Mark a day as done, or as a planned rest day. Only today or earlier. For a habit with a goal, done means the goal reached. */
export async function checkIn(habitId: string, date: DateKey, now = new Date(), status: CheckIn['status'] = 'done'): Promise<void> {
  if (date > toDateKey(now)) throw new ActionError("You can't check in for a future day.");
  const goal = status === 'done' ? (await db.habits.get(habitId))?.goal : undefined;
  const row: CheckIn = { id: checkInId(habitId, date), habitId, date, status, at: now.toISOString() };
  if (goal) row.amount = Math.max(goal.amount, (await db.checkIns.get(row.id))?.amount ?? 0);
  await db.checkIns.put(row);
}

/** Sets the amount logged for a day. Reaching the goal makes the day done; zero clears it. */
export async function logAmount(habitId: string, date: DateKey, amount: number, now = new Date()): Promise<void> {
  if (date > toDateKey(now)) throw new ActionError("You can't log for a future day.");
  const goal = (await db.habits.get(habitId))?.goal;
  if (!goal) throw new ActionError('This streak has no goal.');
  const value = cleanAmount(amount);
  const status = statusFor(goal, value);
  const id = checkInId(habitId, date);
  if (!status) return void (await db.checkIns.delete(id));
  await db.checkIns.put({ id, habitId, date, status, amount: value, at: now.toISOString() });
}

export async function clearCheckIn(habitId: string, date: DateKey): Promise<void> {
  await db.checkIns.delete(checkInId(habitId, date));
}

/** End the active run at `at` and start the next one from the same instant. */
export async function slip(habitId: string, at: Date, note: string | undefined, now = new Date(), gentle = false): Promise<void> {
  await db.transaction('rw', db.runs, db.habits, async () => {
    const runs = await db.runs.where('habitId').equals(habitId).toArray();
    const err = validateSlip(runs, at, now.getTime());
    if (err) throw new ActionError(err);
    const active = activeRun(runs)!;
    const iso = at.toISOString();
    const trimmed = note?.trim();
    const habit = gentle ? await db.habits.get(habitId) : undefined;
    const kept = habit ? carryOnSlip(habit, runs, at, now.getTime()) : undefined;
    await db.runs.update(active.id, { endAt: iso, ...(trimmed ? { note: trimmed } : {}), ...(kept ? { petKept: true } : {}) });
    await db.runs.add({ id: uid(), habitId, startAt: iso, endAt: null, ...(kept ? { petCarry: kept.carry, petNames: { '1': kept.pet.name } } : {}) });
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

/** Stop the clock. Paused time doesn't count towards the streak. */
export async function pauseHabit(habitId: string, now = new Date()): Promise<void> {
  await db.transaction('rw', db.runs, async () => {
    const active = activeRun(await db.runs.where('habitId').equals(habitId).toArray());
    if (!active || openPause(active)) return;
    await db.runs.update(active.id, { pauses: [...(active.pauses ?? []), { start: now.toISOString(), end: null }] });
  });
}

export async function resumeHabit(habitId: string, now = new Date()): Promise<void> {
  await db.transaction('rw', db.runs, async () => {
    const active = activeRun(await db.runs.where('habitId').equals(habitId).toArray());
    if (!active || !openPause(active)) return;
    await db.runs.update(active.id, { pauses: active.pauses!.map((p) => (p.end === null ? { ...p, end: now.toISOString() } : p)) });
  });
}

/** Hide from Home and pause. Restoring picks the streak up where it stopped. */
export async function archiveHabit(habitId: string, now = new Date()): Promise<void> {
  await db.transaction('rw', db.habits, db.runs, async () => {
    await pauseHabit(habitId, now);
    await db.habits.update(habitId, { archivedAt: now.toISOString() });
  });
}

export async function restoreHabit(habitId: string, now = new Date()): Promise<void> {
  await db.transaction('rw', db.habits, db.runs, async () => {
    const habit = await db.habits.get(habitId);
    if (!habit?.archivedAt) return;
    // Resume only the pause that archiving started; a pause from before stays.
    const active = activeRun(await db.runs.where('habitId').equals(habitId).toArray());
    if (openPause(active)?.start === habit.archivedAt) await resumeHabit(habitId, now);
    const last = await db.habits.orderBy('order').last();
    await db.habits.where('id').equals(habitId).modify((h) => {
      delete h.archivedAt;
      h.order = (last?.order ?? 0) + 1;
    });
  });
}

export async function eraseAll(): Promise<void> {
  await db.transaction('rw', db.habits, db.runs, db.checkIns, db.meta, async () => {
    await Promise.all([db.habits.clear(), db.runs.clear(), db.checkIns.clear(), db.meta.clear()]);
  });
}
