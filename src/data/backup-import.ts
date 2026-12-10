import { z } from 'zod';
import { db, SCHEMA_VERSION } from './db';
import { MetaKey } from './meta';
import type { Backup } from './backup';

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
    weeklyTarget: z.number().int().min(1).max(6).optional(),
    archivedAt: iso.optional(),
    private: z.boolean().optional(),
    alias: z.string().max(40).optional(),
    pet: z.enum(['chick', 'frog', 'mochi', 'sprout', 'bunny', 'bear', 'turtle', 'penguin']).optional(),
    goal: z.object({ amount: z.number().int().min(1).max(10000), unit: z.string().min(1).max(16) }).optional(),
  })),
  runs: z.array(z.object({
    id: z.string().min(1),
    habitId: z.string().min(1),
    startAt: iso,
    endAt: iso.nullable(),
    note: z.string().max(1000).optional(),
    pauses: z.array(z.object({ start: iso, end: iso.nullable() })).optional(),
    petNames: z.record(z.string().regex(/^\d{1,4}$/), z.string().min(1).max(24)).optional(),
    petCarry: z.number().int().min(0).max(21 * 86_400_000).optional(),
    petKept: z.boolean().optional(),
  })),
  checkIns: z.array(z.object({
    id: z.string().min(1),
    habitId: z.string().min(1),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    status: z.enum(['done', 'rest', 'partial']),
    amount: z.number().int().min(0).max(100000).optional(),
    at: iso,
  })),
});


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
  if (b.runs.some((r) => r.endAt !== null && r.pauses?.some((p) => p.end === null))) {
    return { ok: false, error: 'The backup is damaged: a finished stretch is still marked as paused.' };
  }
  return { ok: true, backup: b };
}

/** Replaces all current data with the backup. */
export async function restoreBackup(b: Backup): Promise<void> {
  await db.transaction('rw', db.habits, db.runs, db.checkIns, db.meta, async () => {
    await Promise.all([db.habits.clear(), db.runs.clear(), db.checkIns.clear()]);
    // Per-run keys (milestones seen, weeks kept) belong to the data being replaced.
    const runKeys = (await db.meta.toCollection().primaryKeys()).filter((k) => /^(milestoneSeen|weekKept|petsSeen|hatchSeen):/.test(String(k)));
    await db.meta.bulkDelete(runKeys);
    await db.habits.bulkAdd(b.habits);
    await db.runs.bulkAdd(b.runs);
    await db.checkIns.bulkAdd(b.checkIns);
    await db.meta.put({ key: MetaKey.welcomed, value: true });
  });
}
