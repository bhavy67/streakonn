import { DAY } from './duration';
import { runDuration, sortRuns } from './streak';
import type { Habit, PetSpecies, Run } from './types';

/** Days a pet takes to grow up. The only place this number lives. */
export const PET_DAYS = 21;

export const SPECIES: readonly PetSpecies[] = ['chick', 'frog', 'mochi', 'sprout', 'bunny', 'bear', 'turtle', 'penguin'];

/**
 * The species a habit gets when none was chosen (older habits). Never grows: adding a species must not
 * change the face of a pet that already exists.
 */
const DEFAULT_POOL: readonly PetSpecies[] = ['chick', 'frog', 'mochi', 'sprout'];

export const SPECIES_LABEL: Record<PetSpecies, string> = {
  chick: 'Chick',
  frog: 'Frog',
  mochi: 'Mochi',
  sprout: 'Sprout',
  bunny: 'Bunny',
  bear: 'Bear',
  turtle: 'Turtle',
  penguin: 'Penguin',
};

const NAMES = [
  'Pip', 'Moss', 'Biscuit', 'Fern', 'Olive', 'Pebble', 'Nori', 'Maple', 'Tofu', 'Clover',
  'Bean', 'Juno', 'Poppy', 'Sesame', 'Miso', 'Basil', 'Dot', 'Wren', 'Kiwi', 'Mango',
  'Pudding', 'Sage', 'Ziggy', 'Chai', 'Acorn', 'Beanie', 'Cocoa', 'Daisy', 'Ember', 'Fig',
  'Ginger', 'Hazel', 'Ivy', 'Jelly', 'Koko', 'Lemon', 'Mochi', 'Nutmeg', 'Orbit', 'Peach',
  'Quill', 'Rosie', 'Sunny', 'Truffle', 'Umi', 'Velvet', 'Waffle', 'Yuzu', 'Zuzu', 'Pixel',
  'Marlow', 'Teddy', 'Button', 'Cricket', 'Dumpling', 'Echo', 'Finn', 'Gumdrop', 'Honey', 'Indigo',
];

export type PetStage = 0 | 1 | 2 | 3 | 4;
/** 0 egg, 1 hatchling, 2 young, 3 grown-up, 4 released */
export const STAGE_LABEL = ['Egg', 'Hatchling', 'Young', 'Grown-up', 'Released'] as const;

export type PetState = 'growing' | 'released' | 'lost';
export type PetMood = 'happy' | 'hungry' | 'asleep';

/** How long this run's pet has been growing: the run's counted time, plus what it carried over (gentle pets). */
export const petClock = (run: Run, now: number): number => runDuration(run, now) + (run.petCarry ?? 0);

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
  return habit.pet ?? DEFAULT_POOL[hash(habit.id) % DEFAULT_POOL.length]!;
}

/** The first name from the list, starting at `seed`, that isn't in `used` (lower case). Past the list: "Pip 2". */
export function pickName(used: ReadonlySet<string>, seed: number): string {
  for (let round = 1; ; round++) {
    for (let i = 0; i < NAMES.length; i++) {
      const base = NAMES[(seed + i) % NAMES.length]!;
      const name = round === 1 ? base : `${base} ${round}`;
      if (!used.has(name.toLowerCase())) return name;
    }
  }
}

const nameSeed = (habitId: string, runId: string, chapter: number) => hash(habitId + runId) + chapter - 1;

/** What a pet is called until its own name has been stored. */
export function defaultPetName(habitId: string, runId: string, chapter: number): string {
  return pickName(new Set(), nameSeed(habitId, runId, chapter));
}

export interface PetNameAssignment { runId: string; chapter: number; name: string }

/**
 * Names for every pet that has none stored yet, so that no two of your pets share one.
 * Pets that already have a name (given by you or stored earlier) are never changed.
 * Taken in a fixed order, so the same data always gives the same names.
 */
export function unnamedPets(all: readonly { habit: Habit; runs: readonly Run[] }[], now: number): PetNameAssignment[] {
  const used = new Set<string>();
  const todo: { habit: Habit; run: Run; chapter: number }[] = [];
  for (const { habit, runs } of all) {
    for (const run of runs) {
      for (const n of Object.values(run.petNames ?? {})) used.add(n.toLowerCase());
      for (const pet of petsOfRun(habit, run, now)) {
        if (run.petNames?.[String(pet.chapter)] === undefined) todo.push({ habit, run, chapter: pet.chapter });
      }
    }
  }
  todo.sort((a, b) => Date.parse(a.run.startAt) - Date.parse(b.run.startAt) || a.run.id.localeCompare(b.run.id) || a.chapter - b.chapter);
  return todo.map(({ habit, run, chapter }) => {
    const name = pickName(used, nameSeed(habit.id, run.id, chapter));
    used.add(name.toLowerCase());
    return { runId: run.id, chapter, name };
  });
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
  const ms = petClock(run, now);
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
  } else if (day >= 1 && !run.petKept) {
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

/** What a gentle slip keeps: the pet, and how much growth the next run starts with. */
export interface Carry {
  pet: Pet;
  /** ms into the pet's 21 days. */
  carry: number;
}

/**
 * Gentle pets: a slip at `at` puts the growing pet to sleep instead of losing it.
 * The next run starts with the pet's growth so far. Nothing if the egg hadn't hatched yet.
 */
export function carryOnSlip(habit: Habit, runs: readonly Run[], at: Date, now: number): Carry | undefined {
  const active = runs.find((r) => r.endAt === null);
  if (!active) return undefined;
  const ended: Run = { ...active, endAt: at.toISOString() };
  const pet = petsOfRun(habit, ended, now).find((p) => p.state === 'lost');
  if (!pet) return undefined;
  const ms = petClock(ended, now);
  return { pet, carry: ms - Math.floor(ms / (PET_DAYS * DAY)) * PET_DAYS * DAY };
}

/** A hatching that is due to be shown, and the count to remember once it has been. */
export interface HatchDue {
  pet?: Pet;
  mark: number;
}

/**
 * An egg hatches one day into each chapter. `seen` counts the hatchings already shown for this run.
 * A run first seen with a pet already hatched (a backdated streak, an imported backup) says nothing,
 * so a new streak never opens with a sheet.
 */
export function hatchDue(habit: Habit, run: Run, seen: number | undefined, now: number): HatchDue {
  if (run.endAt !== null || habit.archivedAt) return { mark: seen ?? 0 };
  const ms = petClock(run, now);
  const chapters = Math.floor(ms / (PET_DAYS * DAY));
  const into = ms - chapters * PET_DAYS * DAY;
  const hatched = into >= DAY;
  const count = chapters + (hatched ? 1 : 0);
  if (count === 0) return { mark: seen ?? 0 };
  const pet = hatched ? petsOfRun(habit, run, now).find((p) => p.state === 'growing') : undefined;
  if (seen === undefined) return { pet: undefined, mark: count };
  return { pet: count > seen ? pet : undefined, mark: Math.max(count, seen) };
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
  const ms = petClock(run, now);
  const count = Math.floor(ms / (PET_DAYS * DAY));
  if (count === 0) return { mark: seen ?? 0 };
  const latest = petsOfRun(habit, run, now).filter((p) => p.state === 'released').pop();
  const recent = ms - count * PET_DAYS * DAY < 2 * DAY;
  if (seen === undefined) return { pet: recent ? latest : undefined, mark: count };
  return { pet: count > seen ? latest : undefined, mark: Math.max(count, seen) };
}
