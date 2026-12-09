import { DAY } from './duration';
import { runDuration, sortRuns } from './streak';
import type { Habit, PetSpecies, Run } from './types';

/** Days a pet takes to grow up. The only place this number lives. */
export const PET_DAYS = 21;

export const SPECIES: readonly PetSpecies[] = ['chick', 'frog', 'mochi', 'sprout'];

export const SPECIES_LABEL: Record<PetSpecies, string> = {
  chick: 'Chick',
  frog: 'Frog',
  mochi: 'Mochi',
  sprout: 'Sprout',
};

const NAMES = [
  'Pip', 'Moss', 'Biscuit', 'Fern', 'Olive', 'Pebble', 'Nori', 'Maple', 'Tofu', 'Clover',
  'Bean', 'Juno', 'Poppy', 'Sesame', 'Miso', 'Basil', 'Dot', 'Wren', 'Kiwi', 'Mango',
  'Pudding', 'Sage', 'Ziggy', 'Chai',
];

export type PetStage = 0 | 1 | 2 | 3 | 4;
/** 0 egg, 1 hatchling, 2 young, 3 grown-up, 4 released */
export const STAGE_LABEL = ['Egg', 'Hatchling', 'Young', 'Grown-up', 'Released'] as const;

export type PetState = 'growing' | 'released' | 'lost';
export type PetMood = 'happy' | 'hungry' | 'asleep';

export interface Pet {
  /** Stable across renders: `${runId}:${chapter}` */
  key: string;
  runId: string;
  /** 1-based chapter of the run this pet lived in. */
  chapter: number;
  species: PetSpecies;
  name: string;
  state: PetState;
  /** Whole days grown, 0 to 21. */
  day: number;
  /** 0 to 1, smooth through the day, for sizing the art. */
  growth: number;
  stage: PetStage;
  /** Only for a growing pet. */
  mood: PetMood;
  /** ISO instant the run ended, for a lost pet. */
  lostAt?: string;
}

/** Small stable string hash (djb2). Same input, same number, on every device. */
function hash(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function speciesOf(habit: Pick<Habit, 'id' | 'pet'>): PetSpecies {
  return habit.pet ?? SPECIES[hash(habit.id) % SPECIES.length]!;
}

export function defaultPetName(habitId: string, runId: string, chapter: number): string {
  return NAMES[(hash(habitId + runId) + chapter - 1) % NAMES.length]!;
}

export function stageOf(day: number): PetStage {
  if (day >= PET_DAYS) return 4;
  if (day >= 14) return 3;
  if (day >= 7) return 2;
  if (day >= 1) return 1;
  return 0;
}

export interface PetContext {
  /** Whether today's check-in is done. Only matters to the mood. */
  fedToday?: boolean;
}

function make(habit: Habit, run: Run, chapter: number, state: PetState, day: number, growth: number, mood: PetMood): Pet {
  const d = Math.min(PET_DAYS, day);
  return {
    key: `${run.id}:${chapter}`,
    runId: run.id,
    chapter,
    species: speciesOf(habit),
    name: run.petNames?.[String(chapter)] ?? defaultPetName(habit.id, run.id, chapter),
    state,
    day: d,
    growth: Math.min(1, Math.max(0, growth)),
    stage: state === 'released' ? 4 : stageOf(d),
    mood,
    ...(state === 'lost' && run.endAt ? { lostAt: run.endAt } : {}),
  };
}

/**
 * Every pet one run has had: the ones released so far, then the one still growing
 * (active run) or the one that was lost (a run ended before 21 days).
 * A run that ended within a pet's first day lost no pet: the egg hadn't hatched.
 */
export function petsOfRun(habit: Habit, run: Run, now: number, ctx: PetContext = {}): Pet[] {
  const ms = runDuration(run, now);
  const released = Math.floor(ms / (PET_DAYS * DAY));
  const out: Pet[] = [];
  for (let c = 1; c <= released; c++) out.push(make(habit, run, c, 'released', PET_DAYS, 1, 'happy'));

  const into = ms - released * PET_DAYS * DAY;
  const day = Math.floor(into / DAY);
  const chapter = released + 1;
  if (run.endAt === null) {
    const asleep = Boolean(habit.archivedAt) || (run.pauses ?? []).some((p) => p.end === null);
    const mood: PetMood = asleep ? 'asleep' : ctx.fedToday === false && day >= 1 ? 'hungry' : 'happy';
    out.push(make(habit, run, chapter, 'growing', day, into / (PET_DAYS * DAY), mood));
  } else if (day >= 1) {
    out.push(make(habit, run, chapter, 'lost', day, into / (PET_DAYS * DAY), 'happy'));
  }
  return out;
}

/** The pet growing right now, or undefined if the habit has no active run. */
export function currentPet(habit: Habit, runs: readonly Run[], now: number, ctx: PetContext = {}): Pet | undefined {
  const active = runs.find((r) => r.endAt === null);
  if (!active) return undefined;
  return petsOfRun(habit, active, now, ctx).find((p) => p.state === 'growing');
}

/** Whole days left before the growing pet is released. */
export function daysToRelease(pet: Pet): number {
  return Math.max(0, PET_DAYS - pet.day);
}

export interface Meadow {
  released: Pet[];
  lost: Pet[];
}

/** Everything a habit has raised, oldest first. */
export function meadowOf(habit: Habit, runs: readonly Run[], now: number): Meadow {
  const pets = sortRuns(runs).flatMap((r) => petsOfRun(habit, r, now));
  return { released: pets.filter((p) => p.state === 'released'), lost: pets.filter((p) => p.state === 'lost') };
}

/** The pet a slip at `at` would lose, if any. Pure: nothing is stored. */
export function petLostBySlip(habit: Habit, runs: readonly Run[], at: Date, now: number): Pet | undefined {
  const active = runs.find((r) => r.endAt === null);
  if (!active) return undefined;
  return petsOfRun(habit, { ...active, endAt: at.toISOString() }, now).find((p) => p.state === 'lost');
}

/** A release that is due to be shown, and the count to remember once it has been. */
export interface ReleaseDue {
  pet?: Pet;
  mark: number;
}

/**
 * Decides whether to celebrate a release for an active run.
 * `seen` is how many releases of this run were already shown; undefined = never looked.
 * A run seen for the first time only celebrates a release from the last two days,
 * so an old streak or an imported backup doesn't throw a burst of old news.
 */
export function releaseDue(habit: Habit, run: Run, seen: number | undefined, now: number): ReleaseDue {
  if (run.endAt !== null || habit.archivedAt) return { mark: seen ?? 0 };
  const ms = runDuration(run, now);
  const count = Math.floor(ms / (PET_DAYS * DAY));
  if (count === 0) return { mark: seen ?? 0 };
  const latest = petsOfRun(habit, run, now).filter((p) => p.state === 'released').pop();
  const recent = ms - count * PET_DAYS * DAY < 2 * DAY;
  if (seen === undefined) return { pet: recent ? latest : undefined, mark: count };
  return { pet: count > seen ? latest : undefined, mark: Math.max(count, seen) };
}
