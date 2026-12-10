import { db, SCHEMA_VERSION } from './db';
import { isNativeApp, shareFile } from '../native/files';
import { MetaKey, setMeta } from './meta';
import type { CheckIn, Habit, Run } from '../domain/types';

/** Shape of a backup file. Validated on import by backup-import.ts. */
export interface Backup {
  app: 'streakonn';
  schemaVersion: number;
  exportedAt: string;
  habits: Habit[];
  runs: Run[];
  checkIns: CheckIn[];
}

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
  if (isNativeApp()) {
    // The app's WebView can't download a file. Hand it to the share sheet, where "Save to Drive" or "Files" keeps it.
    if (await shareFile(backupFileName(), blob, 'StreakOnn backup')) await setMeta(MetaKey.lastExportAt, backup.exportedAt);
    return;
  }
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

