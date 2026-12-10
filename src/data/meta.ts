import { db } from './db';

/** Keys stored in the meta table. */
export const MetaKey = {
  welcomed: 'welcomed',
  lastExportAt: 'lastExportAt',
  backupNudgeSnoozedUntil: 'backupNudgeSnoozedUntil',
  /** ReminderSettings */
  reminders: 'reminders',
  /** boolean: a slip puts a pet to sleep instead of losing it */
  gentlePets: 'gentlePets',
  /** `milestoneSeen:<runId>` → highest milestone (days) already shown for that run */
  milestoneSeen: (runId: string) => `milestoneSeen:${runId}`,
  /** `petsSeen:<runId>` → how many releases of that run were already shown */
  petsSeen: (runId: string) => `petsSeen:${runId}`,
  /** `hatchSeen:<runId>` → how many hatchings of that run were already shown */
  hatchSeen: (runId: string) => `hatchSeen:${runId}`,
  /** `weekKept:<runId>:<monday>` → the user chose to keep going after a short week */
  weekKept: (runId: string, week: string) => `weekKept:${runId}:${week}`,
} as const;

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await db.meta.put({ key, value });
}
