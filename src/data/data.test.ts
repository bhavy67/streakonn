import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { archiveHabit, checkIn, createHabit, deleteHabit, editStart, pauseHabit, logAmount, restoreHabit, resumeHabit, renamePet, savePetNames, slip, updateHabit } from './actions';
import { buildBackup } from './backup';
import { parseBackup, restoreBackup } from './backup-import';
import { db } from './db';
import { addDays } from 'date-fns';
import { toDateKey } from '../domain/dates';
import { currentPet, meadowOf } from '../domain/pets';

const now = new Date(2026, 11, 9, 12, 0); // 9 Dec 2026, local noon

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
});

describe('createHabit', () => {
  it('creates a habit with one active run', async () => {
    const id = await createHabit({ name: '  Sugar ', kind: 'quit', startAt: now, backfill: true }, now);
    const habit = await db.habits.get(id);
    const runs = await db.runs.where('habitId').equals(id).toArray();
    expect(habit?.name).toBe('Sugar');
    expect(runs).toHaveLength(1);
    expect(runs[0]?.endAt).toBeNull();
    expect(await db.checkIns.count()).toBe(0);
  });

  it('backfills past days but leaves today for the user', async () => {
    const start = new Date(2026, 11, 1, 20, 0);
    const id = await createHabit({ name: 'Gym', kind: 'build', startAt: start, backfill: true }, now);
    const dates = (await db.checkIns.where('habitId').equals(id).toArray()).map((c) => c.date).sort();
    expect(dates[0]).toBe('2026-12-01');
    expect(dates.at(-1)).toBe('2026-12-08');
    expect(dates).toHaveLength(8);
  });

  it('skips backfill when asked', async () => {
    await createHabit({ name: 'Gym', kind: 'build', startAt: new Date(2026, 11, 1), backfill: false }, now);
    expect(await db.checkIns.count()).toBe(0);
  });

  it('rejects empty names and future starts', async () => {
    await expect(createHabit({ name: ' ', kind: 'quit', startAt: now, backfill: false }, now)).rejects.toThrow(/name/);
    await expect(createHabit({ name: 'x', kind: 'quit', startAt: new Date(2026, 11, 10), backfill: false }, now)).rejects.toThrow(/future/);
  });
});

describe('slip and edit', () => {
  it('ends the active run and starts the next at the same instant', async () => {
    const id = await createHabit({ name: 'Sugar', kind: 'quit', startAt: new Date(2026, 10, 1), backfill: false }, now);
    const at = new Date(2026, 11, 5, 22, 0);
    await slip(id, at, ' late night ', now);
    const runs = (await db.runs.where('habitId').equals(id).toArray()).sort((a, b) => a.startAt.localeCompare(b.startAt));
    expect(runs).toHaveLength(2);
    expect(runs[0]).toMatchObject({ endAt: at.toISOString(), note: 'late night' });
    expect(runs[1]).toMatchObject({ startAt: at.toISOString(), endAt: null });
  });

  it('refuses a slip before the run started', async () => {
    const id = await createHabit({ name: 'Sugar', kind: 'quit', startAt: new Date(2026, 11, 5), backfill: false }, now);
    await expect(slip(id, new Date(2026, 11, 1), undefined, now)).rejects.toThrow(/before/);
  });

  it('refuses moving the start before the previous run ended', async () => {
    const id = await createHabit({ name: 'Sugar', kind: 'quit', startAt: new Date(2026, 10, 1), backfill: false }, now);
    await slip(id, new Date(2026, 11, 1), undefined, now);
    await expect(editStart(id, new Date(2026, 10, 20), now)).rejects.toThrow(/previous/);
    await editStart(id, new Date(2026, 11, 3), now);
    const active = (await db.runs.where('habitId').equals(id).toArray()).find((r) => r.endAt === null);
    expect(active?.startAt).toBe(new Date(2026, 11, 3).toISOString());
  });

  it('refuses check-ins for future days', async () => {
    const id = await createHabit({ name: 'Gym', kind: 'build', startAt: now, backfill: false }, now);
    await expect(checkIn(id, '2026-12-10', now)).rejects.toThrow(/future/);
    await checkIn(id, '2026-12-09', now);
    expect(await db.checkIns.count()).toBe(1);
  });

  it('deletes a habit with all its records', async () => {
    const id = await createHabit({ name: 'Gym', kind: 'build', startAt: new Date(2026, 11, 1), backfill: true }, now);
    await slip(id, new Date(2026, 11, 4), undefined, now);
    await deleteHabit(id);
    expect(await db.habits.count()).toBe(0);
    expect(await db.runs.count()).toBe(0);
    expect(await db.checkIns.count()).toBe(0);
  });
});

describe('backup', () => {
  it('round-trips through export and import', async () => {
    const id = await createHabit({ name: 'Sugar', kind: 'quit', startAt: new Date(2026, 10, 1), backfill: true }, now);
    await slip(id, new Date(2026, 11, 1), 'party', now);
    const backup = await buildBackup();
    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed.ok).toBe(true);

    await Promise.all(db.tables.map((t) => t.clear()));
    if (parsed.ok) await restoreBackup(parsed.backup);
    expect(await db.habits.count()).toBe(1);
    expect(await db.runs.count()).toBe(2);
    expect(await db.checkIns.count()).toBe(backup.checkIns.length);
  });

  it('rejects files that are not backups', () => {
    expect(parseBackup('not json').ok).toBe(false);
    expect(parseBackup('{"app":"other"}').ok).toBe(false);
  });

  it('rejects backups with broken references', async () => {
    await createHabit({ name: 'Sugar', kind: 'quit', startAt: now, backfill: false }, now);
    const backup = await buildBackup();
    backup.runs = [];
    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed.ok).toBe(false);
  });
});

describe('weekly targets and privacy', () => {
  it('keeps a target only on build habits, within 1–6', async () => {
    const gym = await createHabit({ name: 'Gym', kind: 'build', weeklyTarget: 4, startAt: now, backfill: false }, now);
    const sugar = await createHabit({ name: 'Sugar', kind: 'quit', weeklyTarget: 4, startAt: now, backfill: false }, now);
    expect((await db.habits.get(gym))?.weeklyTarget).toBe(4);
    expect((await db.habits.get(sugar))?.weeklyTarget).toBeUndefined();
    await updateHabit(gym, { weeklyTarget: 9 });
    expect((await db.habits.get(gym))?.weeklyTarget).toBeUndefined();
    await updateHabit(gym, { weeklyTarget: 3 });
    await updateHabit(gym, { kind: 'quit' });
    expect((await db.habits.get(gym))?.weeklyTarget).toBeUndefined();
  });

  it('stores an alias only while the name is private', async () => {
    const id = await createHabit({ name: 'Porn', kind: 'quit', startAt: now, backfill: false }, now);
    await updateHabit(id, { private: true, alias: '  Focus ' });
    expect(await db.habits.get(id)).toMatchObject({ private: true, alias: 'Focus' });
    await updateHabit(id, { private: false });
    const h = await db.habits.get(id);
    expect(h?.private).toBeUndefined();
    expect(h?.alias).toBeUndefined();
  });

  it('records rest days', async () => {
    const id = await createHabit({ name: 'Gym', kind: 'build', weeklyTarget: 3, startAt: now, backfill: false }, now);
    await checkIn(id, '2026-12-09', now, 'rest');
    expect((await db.checkIns.toArray())[0]?.status).toBe('rest');
  });
});

describe('pause and archive', () => {
  const later = (days: number) => new Date(now.getTime() + days * 86_400_000);
  const active = async (id: string) => (await db.runs.where('habitId').equals(id).toArray()).find((r) => r.endAt === null)!;

  it('pauses and resumes the active run', async () => {
    const id = await createHabit({ name: 'Sugar', kind: 'quit', startAt: now, backfill: false }, now);
    await pauseHabit(id, later(1));
    await pauseHabit(id, later(2)); // already paused: no second pause
    expect((await active(id)).pauses).toEqual([{ start: later(1).toISOString(), end: null }]);
    await resumeHabit(id, later(3));
    expect((await active(id)).pauses).toEqual([{ start: later(1).toISOString(), end: later(3).toISOString() }]);
  });

  it('archives with a pause and restores where it stopped', async () => {
    const id = await createHabit({ name: 'Sugar', kind: 'quit', startAt: now, backfill: false }, now);
    await archiveHabit(id, later(2));
    expect((await db.habits.get(id))?.archivedAt).toBe(later(2).toISOString());
    expect((await active(id)).pauses?.[0]?.end).toBeNull();
    await restoreHabit(id, later(10));
    expect((await db.habits.get(id))?.archivedAt).toBeUndefined();
    expect((await active(id)).pauses?.[0]?.end).toBe(later(10).toISOString());
  });

  it('keeps an earlier pause running after restore', async () => {
    const id = await createHabit({ name: 'Sugar', kind: 'quit', startAt: now, backfill: false }, now);
    await pauseHabit(id, later(1));
    await archiveHabit(id, later(2));
    await restoreHabit(id, later(3));
    expect((await active(id)).pauses).toEqual([{ start: later(1).toISOString(), end: null }]);
  });

  it('round-trips new fields through a backup and still accepts version 1 files', async () => {
    const id = await createHabit({ name: 'Gym', kind: 'build', weeklyTarget: 4, startAt: now, backfill: false }, now);
    await checkIn(id, '2026-12-09', now, 'rest');
    await archiveHabit(id, later(1));
    const parsed = parseBackup(JSON.stringify(await buildBackup()));
    expect(parsed.ok).toBe(true);
    const v1 = { app: 'streakonn', schemaVersion: 1, exportedAt: now.toISOString(), habits: [{ id: 'h', name: 'Old', kind: 'quit', createdAt: now.toISOString(), order: 1 }], runs: [{ id: 'r', habitId: 'h', startAt: now.toISOString(), endAt: null }], checkIns: [] };
    expect(parseBackup(JSON.stringify(v1)).ok).toBe(true);
  });
});

describe('pets', () => {
  it('stores the chosen species and survives a backup round trip', async () => {
    const id = await createHabit({ name: 'Gym', kind: 'build', pet: 'frog', startAt: now, backfill: false }, now);
    expect((await db.habits.get(id))?.pet).toBe('frog');
    const parsed = parseBackup(JSON.stringify(await buildBackup()));
    expect(parsed.ok).toBe(true);
  });
  it('changes and clears the species', async () => {
    const id = await createHabit({ name: 'Gym', kind: 'build', pet: 'frog', startAt: now, backfill: false }, now);
    await updateHabit(id, { pet: 'mochi' });
    expect((await db.habits.get(id))?.pet).toBe('mochi');
    await updateHabit(id, { pet: undefined });
    expect('pet' in ((await db.habits.get(id)) ?? {})).toBe(false);
  });
  it('renames a pet, and an empty name goes back to the default', async () => {
    const id = await createHabit({ name: 'Gym', kind: 'build', startAt: now, backfill: false }, now);
    const run = (await db.runs.where('habitId').equals(id).first())!;
    await renamePet(run.id, 1, '  Biscuit ');
    expect((await db.runs.get(run.id))?.petNames).toEqual({ '1': 'Biscuit' });
    expect(parseBackup(JSON.stringify(await buildBackup())).ok).toBe(true);
    await renamePet(run.id, 1, '');
    expect((await db.runs.get(run.id))?.petNames).toBeUndefined();
  });
  it('rejects a backup with a bad pet species', async () => {
    const bad = { app: 'streakonn', schemaVersion: 3, exportedAt: now.toISOString(), habits: [{ id: 'h', name: 'x', kind: 'quit', createdAt: now.toISOString(), order: 1, pet: 'dragon' }], runs: [], checkIns: [] };
    expect(parseBackup(JSON.stringify(bad)).ok).toBe(false);
  });
});

describe('generated pet names', () => {
  it('stores them without touching a name already there', async () => {
    const id = await createHabit({ name: 'Gym', kind: 'build', startAt: now, backfill: false }, now);
    const run = (await db.runs.where('habitId').equals(id).first())!;
    await renamePet(run.id, 1, 'Biscuit');
    await savePetNames([{ runId: run.id, chapter: 1, name: 'Other' }, { runId: run.id, chapter: 2, name: 'Pip' }]);
    expect((await db.runs.get(run.id))?.petNames).toEqual({ '1': 'Biscuit', '2': 'Pip' });
  });
});

describe('counts and amounts', () => {
  const today = toDateKey(now);
  const make = (goal = { amount: 8, unit: 'glasses' }) => createHabit({ name: 'Water', kind: 'build', goal, startAt: now, backfill: false }, now);

  it('stores a goal only on a build habit', async () => {
    const id = await make();
    expect((await db.habits.get(id))?.goal).toEqual({ amount: 8, unit: 'glasses' });
    const q = await createHabit({ name: 'Sugar', kind: 'quit', goal: { amount: 3, unit: 'x' }, startAt: now, backfill: false }, now);
    expect((await db.habits.get(q))?.goal).toBeUndefined();
  });
  it('logs partial progress, then done at the goal, then clears at zero', async () => {
    const id = await make();
    await logAmount(id, today, 3, now);
    expect(await db.checkIns.get(`${id}:${today}`)).toMatchObject({ status: 'partial', amount: 3 });
    await logAmount(id, today, 8, now);
    expect(await db.checkIns.get(`${id}:${today}`)).toMatchObject({ status: 'done', amount: 8 });
    await logAmount(id, today, 11, now);
    expect(await db.checkIns.get(`${id}:${today}`)).toMatchObject({ status: 'done', amount: 11 });
    await logAmount(id, today, 0, now);
    expect(await db.checkIns.get(`${id}:${today}`)).toBeUndefined();
  });
  it('refuses a future day, and a habit without a goal', async () => {
    const id = await make();
    await expect(logAmount(id, toDateKey(addDays(now, 1)), 2, now)).rejects.toThrow();
    const plain = await createHabit({ name: 'Gym', kind: 'build', startAt: now, backfill: false }, now);
    await expect(logAmount(plain, today, 2, now)).rejects.toThrow('no goal');
  });
  it('"done" with one tap logs the goal and keeps a larger amount', async () => {
    const id = await make();
    await checkIn(id, today, now);
    expect((await db.checkIns.get(`${id}:${today}`))?.amount).toBe(8);
    await logAmount(id, today, 12, now);
    await checkIn(id, today, now);
    expect((await db.checkIns.get(`${id}:${today}`))?.amount).toBe(12);
  });
  it('backfilled days carry the goal amount', async () => {
    const id = await createHabit({ name: 'Water', kind: 'build', goal: { amount: 8, unit: 'glasses' }, startAt: new Date(2026, 11, 6, 8), backfill: true }, now);
    const rows = await db.checkIns.where('habitId').equals(id).toArray();
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => r.status === 'done' && r.amount === 8)).toBe(true);
  });
  it('lowering the goal finishes today; removing it drops partial amounts; past days are left alone', async () => {
    const id = await make();
    const yesterday = toDateKey(addDays(now, -1));
    await db.checkIns.put({ id: `${id}:${yesterday}`, habitId: id, date: yesterday, status: 'done', amount: 8, at: now.toISOString() });
    await logAmount(id, today, 5, now);
    await updateHabit(id, { goal: { amount: 4, unit: 'glasses' } }, now);
    expect((await db.checkIns.get(`${id}:${today}`))?.status).toBe('done');
    expect((await db.checkIns.get(`${id}:${yesterday}`))?.status).toBe('done');
    await updateHabit(id, { goal: { amount: 20, unit: 'glasses' } }, now);
    expect((await db.checkIns.get(`${id}:${today}`))?.status).toBe('partial');
    expect((await db.checkIns.get(`${id}:${yesterday}`))?.status).toBe('done');
    await updateHabit(id, { goal: undefined }, now);
    expect(await db.checkIns.get(`${id}:${today}`)).toBeUndefined();
    expect((await db.checkIns.get(`${id}:${yesterday}`))?.status).toBe('done');
    expect((await db.habits.get(id))?.goal).toBeUndefined();
  });
  it('survives a backup, and an old backup still imports', async () => {
    const id = await make();
    await logAmount(id, today, 3, now);
    const parsed = parseBackup(JSON.stringify(await buildBackup()));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.backup.checkIns.find((c) => c.status === 'partial')?.amount).toBe(3);
    const v3 = { app: 'streakonn', schemaVersion: 3, exportedAt: now.toISOString(), habits: [{ id: 'h', name: 'Old', kind: 'quit', createdAt: now.toISOString(), order: 1 }], runs: [{ id: 'r', habitId: 'h', startAt: now.toISOString(), endAt: null }], checkIns: [] };
    expect(parseBackup(JSON.stringify(v3)).ok).toBe(true);
    const bad = { ...v3, habits: [{ ...v3.habits[0], goal: { amount: 0, unit: 'x' } }] };
    expect(parseBackup(JSON.stringify(bad)).ok).toBe(false);
  });
});

describe('gentle pets', () => {
  const start = new Date(2026, 10, 25, 9, 0); // 14 days before `now`
  const slipAt = new Date(2026, 11, 5, 9, 0); // after 10 days
  const setup = async () => {
    const id = await createHabit({ name: 'Gym', kind: 'build', startAt: start, backfill: false }, now);
    await savePetNames([{ runId: (await db.runs.where('habitId').equals(id).first())!.id, chapter: 1, name: 'Fern' }]);
    return id;
  };
  const load = async (id: string) => {
    const habit = (await db.habits.get(id))!;
    const runs = await db.runs.where('habitId').equals(id).toArray();
    return { habit, runs };
  };

  it('classic: a slip loses the pet and the next run starts from an egg', async () => {
    const id = await setup();
    await slip(id, slipAt, undefined, now);
    const { habit, runs } = await load(id);
    expect(meadowOf(habit, runs, now.getTime()).lost).toHaveLength(1);
    expect(currentPet(habit, runs, slipAt.getTime())?.day).toBe(0);
  });

  it('gentle: the pet sleeps through the slip and carries on with its name', async () => {
    const id = await setup();
    await slip(id, slipAt, undefined, slipAt, true);
    const { habit, runs } = await load(id);
    expect(meadowOf(habit, runs, now.getTime()).lost).toHaveLength(0);
    const pet = currentPet(habit, runs, slipAt.getTime() + 3600_000)!;
    expect(pet.name).toBe('Fern');
    expect(pet.day).toBe(10);
    // The streak itself still starts again.
    expect(runs.filter((r) => r.endAt === null)[0]?.startAt).toBe(slipAt.toISOString());
    // Four days later the pet is on day 14.
    expect(currentPet(habit, runs, slipAt.getTime() + 4 * 86_400_000)?.day).toBe(14);
  });

  it('gentle: a slip before the egg hatched keeps nothing and loses nothing', async () => {
    const id = await createHabit({ name: 'Gym', kind: 'build', startAt: new Date(2026, 11, 9, 8, 0), backfill: false }, now);
    await slip(id, new Date(2026, 11, 9, 10, 0), undefined, now, true);
    const { habit, runs } = await load(id);
    expect(runs.some((r) => r.petCarry !== undefined || r.petKept)).toBe(false);
    expect(meadowOf(habit, runs, now.getTime()).lost).toHaveLength(0);
  });

  it('gentle: carries across a second slip, and is released 21 days in all', async () => {
    const id = await setup();
    await slip(id, slipAt, undefined, slipAt, true);
    const second = new Date(2026, 11, 8, 9, 0); // 3 days later: day 13
    await slip(id, second, undefined, second, true);
    const { habit, runs } = await load(id);
    expect(currentPet(habit, runs, second.getTime())?.day).toBe(13);
    const released = new Date(second.getTime() + 8 * 86_400_000);
    expect(meadowOf(habit, runs, released.getTime()).released.map((p) => p.name)).toEqual(['Fern']);
  });

  it('survives a backup round trip', async () => {
    const id = await setup();
    await slip(id, slipAt, undefined, slipAt, true);
    const parsed = parseBackup(JSON.stringify(await buildBackup()));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      await restoreBackup(parsed.backup);
      const { runs } = await load(id);
      expect(runs.some((r) => r.petKept)).toBe(true);
      expect(runs.find((r) => r.petCarry !== undefined)?.petNames?.['1']).toBe('Fern');
    }
  });
});
