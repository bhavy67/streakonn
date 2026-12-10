export type HabitKind = 'quit' | 'build';

/** A build habit measured in amounts: "20 pages", "8 glasses". */
export interface Goal {
  /** Whole number, 1 to 10000. A day counts as done once the amount reaches it. */
  amount: number;
  /** "pages", "glasses", "min" */
  unit: string;
}

export type PetSpecies = 'chick' | 'frog' | 'mochi' | 'sprout' | 'bunny' | 'bear' | 'turtle' | 'penguin';

export interface Habit {
  id: string;
  name: string;
  kind: HabitKind;
  /** ISO instant */
  createdAt: string;
  /** Position on the home screen, ascending. */
  order: number;
  /** Build habits only: times a week (1–6). Absent means every day. */
  weeklyTarget?: number;
  /** ISO instant the habit was archived. Archived habits are paused and hidden from Home. */
  archivedAt?: string;
  /** Show `alias` (or "Private") instead of the name on Home and in notifications. */
  private?: boolean;
  alias?: string;
  /** The companion chosen for this habit. Absent: one is picked from the habit id. */
  pet?: PetSpecies;
  /** Build habits only. Absent: a plain yes or no each day. */
  goal?: Goal;
}

/** A stretch of time inside a run that doesn't count (illness, travel, archived). */
export interface Pause {
  /** ISO instant */
  start: string;
  /** ISO instant; null while paused. */
  end: string | null;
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
  /** Oldest first. Only the active run can have an open pause. */
  pauses?: Pause[];
  /** Names the user gave pets of this run, by chapter number ("1", "2", ...). */
  petNames?: Record<string, string>;
  /** Gentle pets: ms of growth the pet already had when this run began. Under 21 days. */
  petCarry?: number;
  /** Gentle pets: this run ended, but its pet slept and carries on in the next run instead of being lost. */
  petKept?: boolean;
}

/**
 * One per habit per local calendar day. "done" is a yes. "rest" is a planned
 * day off for a habit with a weekly target. A "no" is recorded as a slip.
 */
export interface CheckIn {
  /** `${habitId}:${date}` */
  id: string;
  habitId: string;
  /** 'YYYY-MM-DD' in the device's local time zone */
  date: string;
  status: 'done' | 'rest' | 'partial';
  /** Logged amount for a habit with a goal. "done" once it reaches the goal; "partial" until then. */
  amount?: number;
  /** ISO instant it was recorded */
  at: string;
}
