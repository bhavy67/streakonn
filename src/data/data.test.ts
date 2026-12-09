import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { checkIn, createHabit, deleteHabit, editStart, slip } from './actions';
import { buildBackup } from './backup';
import { parseBackup, restoreBackup } from './backup-import';
import { db } from './db';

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
