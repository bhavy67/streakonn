import { z } from 'zod';
import { db, SCHEMA_VERSION } from './db';
import { MetaKey, setMeta } from './meta';

const iso = z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'Invalid date');

const BackupSchema = z.object({
  app: z.literal('streakonn'),
  schemaVersion: z.number().int().min(1).max(SCHEMA_VERSION),
  exportedAt: iso,
  habits: z.array(z.object({
    id: z.string().min(1),
    name: z.string().min(1).max(200),
    kind: z.enum(['quit', 'build']),
    createdAt: iso,
    order: z.number(),
  })),
  runs: z.array(z.object({
    id: z.string().min(1),
    habitId: z.string().min(1),
    startAt: iso,
    endAt: iso.nullable(),
    note: z.string().max(1000).optional(),
  })),
  checkIns: z.array(z.object({
    id: z.string().min(1),
    habitId: z.string().min(1),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    status: z.literal('done'),
    at: iso,
  })),
});

export type Backup = z.infer<typeof BackupSchema>;

export async function buildBackup(): Promise<Backup> {
  const [habits, runs, checkIns] = await Promise.all([db.habits.toArray(), db.runs.toArray(), db.checkIns.toArray()]);
  return { app: 'streakonn', schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), habits, runs, checkIns };
}

export function backupFileName(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `streakonn-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
}

/** Downloads a backup file and records when it happened. */
export async function exportBackup(): Promise<void> {
  const backup = await buildBackup();
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = backupFileName();
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  await setMeta(MetaKey.lastExportAt, backup.exportedAt);
}

export type ParseResult =
  | { ok: true; backup: Backup }
  | { ok: false; error: string };

/** Validates an untrusted backup file, including references between records. */
export function parseBackup(text: string): ParseResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: "This file isn't a StreakOnn backup (not valid JSON)." };
  }
  const result = BackupSchema.safeParse(json);
  if (!result.success) return { ok: false, error: "This file isn't a valid StreakOnn backup." };
  const b = result.data;
  const habitIds = new Set(b.habits.map((h) => h.id));
  if (b.runs.some((r) => !habitIds.has(r.habitId)) || b.checkIns.some((c) => !habitIds.has(c.habitId))) {
    return { ok: false, error: 'The backup is damaged: some records point to streaks that are missing.' };
  }
  for (const h of b.habits) {
    const active = b.runs.filter((r) => r.habitId === h.id && r.endAt === null);
    if (active.length !== 1) return { ok: false, error: `The backup is damaged: "${h.name}" has no running stretch.` };
  }
  return { ok: true, backup: b };
}

/** Replaces all current data with the backup. */
export async function restoreBackup(b: Backup): Promise<void> {
  await db.transaction('rw', db.habits, db.runs, db.checkIns, db.meta, async () => {
    await Promise.all([db.habits.clear(), db.runs.clear(), db.checkIns.clear()]);
    const milestoneKeys = (await db.meta.toCollection().primaryKeys()).filter((k) => String(k).startsWith('milestoneSeen:'));
    await db.meta.bulkDelete(milestoneKeys);
    await db.habits.bulkAdd(b.habits);
    await db.runs.bulkAdd(b.runs);
    await db.checkIns.bulkAdd(b.checkIns);
    await db.meta.put({ key: MetaKey.welcomed, value: true });
  });
}
