export type HabitKind = 'quit' | 'build';

export interface Habit {
  id: string;
  name: string;
  kind: HabitKind;
  /** ISO instant */
  createdAt: string;
  /** Position on the home screen, ascending. */
  order: number;
}

/** One unbroken stretch of a habit. */
export interface Run {
  id: string;
  habitId: string;
  /** ISO instant; may be in the past, never in the future. */
  startAt: string;
  /** ISO instant; null for the active run. */
  endAt: string | null;
  /** Written when the run ended ("stress at work"). */
  note?: string;
}

/** One per habit per local calendar day. A "no" is recorded as a slip, not a check-in. */
export interface CheckIn {
  /** `${habitId}:${date}` */
  id: string;
  habitId: string;
  /** 'YYYY-MM-DD' in the device's local time zone */
  date: string;
  status: 'done';
  /** ISO instant it was recorded */
  at: string;
}
