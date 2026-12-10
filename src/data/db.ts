import Dexie, { type EntityTable } from 'dexie';
import type { CheckIn, Habit, Run } from '../domain/types';

export interface MetaRow {
  key: string;
  value: unknown;
}

export const db = new Dexie('streakonn') as Dexie & {
  habits: EntityTable<Habit, 'id'>;
  runs: EntityTable<Run, 'id'>;
  checkIns: EntityTable<CheckIn, 'id'>;
  meta: EntityTable<MetaRow, 'key'>;
};

// Bump the version and add an upgrade() for any schema change. Never edit a released version.
db.version(1).stores({
  habits: 'id, order',
  runs: 'id, habitId',
  checkIns: 'id, habitId, [habitId+date]',
  meta: 'key',
});

/**
 * Version of the data shape, written into backups. 2 added weekly targets,
 * rest days, pauses, archive and private names: all optional fields, so a
 * version 1 backup is still valid. Dexie's own version above only changes
 * when indexes change.
 */
export const SCHEMA_VERSION = 5;
