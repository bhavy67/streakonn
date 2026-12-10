import { describe, expect, it } from 'vitest';
import { DAY, HOUR } from './duration';
import { PET_DAYS, SPECIES, currentPet, daysToRelease, defaultPetName, meadowOf, petLostBySlip, petsOfRun, hatchDue, releaseDue, speciesOf, stageOf, unnamedPets } from './pets';
import type { Habit, Run } from './types';

const T0 = Date.parse('2026-01-01T09:00:00.000Z');
const at = (ms: number) => new Date(T0 + ms).toISOString();
const habit = (over: Partial<Habit> = {}): Habit => ({ id: 'h1', name: 'Gym', kind: 'build', createdAt: at(0), order: 1, ...over });
const run = (over: Partial<Run> = {}): Run => ({ id: 'r1', habitId: 'h1', startAt: at(0), endAt: null, ...over });

describe('pet stages', () => {
  it('moves up at day 1, 7, 14 and 21', () => {
    expect([0, 1, 6, 7, 13, 14, 20, 21].map(stageOf)).toEqual([0, 1, 1, 2, 2, 3, 3, 4]);
  });
});

describe('species and names', () => {
  it('uses the chosen species, else a stable one from the habit id', () => {
    expect(speciesOf({ id: 'x', pet: 'frog' })).toBe('frog');
    expect(SPECIES).toContain(speciesOf({ id: 'x' }));
  });
  it('has eight species, each with a label, and a habit that never chose one keeps one of the original four', () => {
    expect(SPECIES).toHaveLength(8);
    expect(new Set(SPECIES).size).toBe(8);
    for (let i = 0; i < 200; i++) expect(['chick', 'frog', 'mochi', 'sprout']).toContain(speciesOf({ id: `habit-${i}` }));
    expect(speciesOf({ id: 'x', pet: 'penguin' })).toBe('penguin');
    expect(speciesOf({ id: 'x' })).toBe(speciesOf({ id: 'x' }));
  });
  it('names are stable and change by chapter', () => {
    expect(defaultPetName('h', 'r', 1)).toBe(defaultPetName('h', 'r', 1));
    expect(defaultPetName('h', 'r', 1)).not.toBe(defaultPetName('h', 'r', 2));
  });
});

describe('a growing pet', () => {
  it('is an egg on the first day', () => {
    const p = currentPet(habit(), [run()], T0 + 3 * HOUR)!;
    expect(p).toMatchObject({ state: 'growing', day: 0, stage: 0, chapter: 1 });
  });
  it('grows a little every day', () => {
    const a = currentPet(habit(), [run()], T0 + 5 * DAY)!;
    const b = currentPet(habit(), [run()], T0 + 6 * DAY)!;
    expect(a.day).toBe(5);
    expect(b.growth).toBeGreaterThan(a.growth);
    expect(daysToRelease(b)).toBe(PET_DAYS - 6);
  });
  it('is released at day 21 and the next chapter starts with an egg', () => {
    const pets = petsOfRun(habit(), run(), T0 + 21 * DAY + HOUR);
    expect(pets.map((p) => [p.chapter, p.state, p.day])).toEqual([[1, 'released', 21], [2, 'growing', 0]]);
    expect(pets[0]!.stage).toBe(4);
  });
  it('a 50 day streak has two released pets and one growing', () => {
    const pets = petsOfRun(habit(), run(), T0 + 50 * DAY);
    expect(pets.map((p) => p.state)).toEqual(['released', 'released', 'growing']);
    expect(pets[2]!.day).toBe(8);
  });
  it('has no current pet without an active run', () => {
    expect(currentPet(habit(), [run({ endAt: at(5 * DAY) })], T0 + 9 * DAY)).toBeUndefined();
  });
});

describe('a lost pet', () => {
  it('is lost when the run ends before day 21', () => {
    const pets = petsOfRun(habit(), run({ endAt: at(9 * DAY + HOUR) }), T0 + 30 * DAY);
    expect(pets).toHaveLength(1);
    expect(pets[0]).toMatchObject({ state: 'lost', day: 9, chapter: 1, lostAt: at(9 * DAY + HOUR) });
  });
  it('only the growing pet is lost; released ones stay', () => {
    const pets = petsOfRun(habit(), run({ endAt: at(25 * DAY) }), T0 + 40 * DAY);
    expect(pets.map((p) => p.state)).toEqual(['released', 'lost']);
    expect(pets[1]!.day).toBe(4);
  });
  it('a slip on the very first day loses no pet', () => {
    expect(petsOfRun(habit(), run({ endAt: at(5 * HOUR) }), T0 + DAY)).toEqual([]);
  });
  it('a slip right at day 21 loses nothing', () => {
    const pets = petsOfRun(habit(), run({ endAt: at(21 * DAY) }), T0 + 22 * DAY);
    expect(pets.map((p) => p.state)).toEqual(['released']);
  });
});

describe('pause, archive and mood', () => {
  it('paused time does not grow the pet', () => {
    const r = run({ pauses: [{ start: at(3 * DAY), end: at(10 * DAY) }] });
    expect(currentPet(habit(), [r], T0 + 12 * DAY)!.day).toBe(5);
  });
  it('sleeps while paused or archived', () => {
    const paused = run({ pauses: [{ start: at(3 * DAY), end: null }] });
    expect(currentPet(habit(), [paused], T0 + 5 * DAY)!.mood).toBe('asleep');
    expect(currentPet(habit({ archivedAt: at(3 * DAY) }), [run()], T0 + 5 * DAY)!.mood).toBe('asleep');
  });
  it('is hungry only when today is not checked in and it has hatched', () => {
    expect(currentPet(habit(), [run()], T0 + 5 * DAY, { fedToday: false })!.mood).toBe('hungry');
    expect(currentPet(habit(), [run()], T0 + 5 * DAY, { fedToday: true })!.mood).toBe('happy');
    expect(currentPet(habit(), [run()], T0 + 2 * HOUR, { fedToday: false })!.mood).toBe('happy');
  });
});

describe('meadow', () => {
  it('gathers released and lost pets across runs, oldest first', () => {
    const runs = [
      run({ id: 'a', startAt: at(0), endAt: at(30 * DAY) }),
      run({ id: 'b', startAt: at(30 * DAY), endAt: at(40 * DAY) }),
      run({ id: 'c', startAt: at(40 * DAY), endAt: null }),
    ];
    const m = meadowOf(habit(), [...runs].reverse(), T0 + 70 * DAY);
    expect(m.released.map((p) => p.runId)).toEqual(['a', 'c']);
    expect(m.lost.map((p) => [p.runId, p.day])).toEqual([['a', 9], ['b', 10]]);
  });
  it('uses the names the user gave', () => {
    const r = run({ petNames: { '1': 'Biscuit' } });
    expect(currentPet(habit(), [r], T0 + DAY)!.name).toBe('Biscuit');
  });
});

describe('release and loss notices', () => {
  it('a slip would lose the growing pet', () => {
    const lost = petLostBySlip(habit(), [run()], new Date(T0 + 9 * DAY + HOUR), T0 + 10 * DAY);
    expect(lost).toMatchObject({ state: 'lost', day: 9 });
  });
  it('a slip in the first day would lose nothing', () => {
    expect(petLostBySlip(habit(), [run()], new Date(T0 + 5 * HOUR), T0 + DAY)).toBeUndefined();
  });
  it('a run never looked at celebrates only a fresh release', () => {
    expect(releaseDue(habit(), run(), undefined, T0 + 21 * DAY + HOUR)).toMatchObject({ pet: { chapter: 1, state: 'released' }, mark: 1 });
    expect(releaseDue(habit(), run(), undefined, T0 + 30 * DAY)).toEqual({ pet: undefined, mark: 1 });
    expect(releaseDue(habit(), run(), undefined, T0 + 10 * DAY)).toEqual({ pet: undefined, mark: 0 });
  });
  it('a run already looked at celebrates each new release once', () => {
    expect(releaseDue(habit(), run(), 0, T0 + 22 * DAY)!.pet?.chapter).toBe(1);
    expect(releaseDue(habit(), run(), 1, T0 + 22 * DAY)).toEqual({ pet: undefined, mark: 1 });
    expect(releaseDue(habit(), run(), 1, T0 + 43 * DAY)!.pet?.chapter).toBe(2);
  });
  it('says nothing for ended runs or archived habits', () => {
    expect(releaseDue(habit(), run({ endAt: at(30 * DAY) }), 0, T0 + 31 * DAY).pet).toBeUndefined();
    expect(releaseDue(habit({ archivedAt: at(DAY) }), run(), 0, T0 + 22 * DAY).pet).toBeUndefined();
  });
});

describe('hatching', () => {
  it('happens one day into the chapter, and again after each release', () => {
    expect(hatchDue(habit(), run(), undefined, T0 + HOUR)).toEqual({ pet: undefined, mark: 0 });
    expect(hatchDue(habit(), run(), 0, T0 + DAY + HOUR)).toMatchObject({ pet: { chapter: 1, state: 'growing' }, mark: 1 });
    expect(hatchDue(habit(), run(), 1, T0 + 21 * DAY + HOUR).pet).toBeUndefined();
    expect(hatchDue(habit(), run(), 1, T0 + 22 * DAY + HOUR)).toMatchObject({ pet: { chapter: 2 }, mark: 2 });
  });
  it('is shown once', () => {
    expect(hatchDue(habit(), run(), 1, T0 + 5 * DAY)).toEqual({ pet: undefined, mark: 1 });
  });
  it('a run first seen already hatched says nothing', () => {
    expect(hatchDue(habit(), run(), undefined, T0 + DAY + HOUR)).toEqual({ pet: undefined, mark: 1 });
    expect(hatchDue(habit(), run(), undefined, T0 + 10 * DAY)).toEqual({ pet: undefined, mark: 1 });
  });
  it('says nothing for ended runs or archived habits', () => {
    expect(hatchDue(habit(), run({ endAt: at(5 * DAY) }), 0, T0 + 6 * DAY).pet).toBeUndefined();
    expect(hatchDue(habit({ archivedAt: at(DAY) }), run(), 0, T0 + 2 * DAY).pet).toBeUndefined();
  });
});

describe('unique names', () => {
  const names = (a: { name: string }[]) => a.map((x) => x.name.toLowerCase());
  it('gives every pet a different name, even across habits', () => {
    const all = Array.from({ length: 6 }, (_, i) => ({
      habit: habit({ id: `h${i}` }),
      runs: [run({ id: `r${i}`, habitId: `h${i}` })],
    }));
    const out = unnamedPets(all, T0 + 90 * DAY); // 5 pets each
    expect(out).toHaveLength(30);
    expect(new Set(names(out)).size).toBe(30);
  });
  it('keeps going past the list with a number', () => {
    const out = unnamedPets([{ habit: habit(), runs: [run()] }], T0 + 2000 * DAY); // 96 pets
    expect(out).toHaveLength(96);
    expect(new Set(names(out)).size).toBe(96);
    expect(out.some((o) => /\s\d+$/.test(o.name))).toBe(true);
  });
  it('never changes a name that is already stored and avoids it', () => {
    const r = run({ petNames: { '1': 'Pip' } });
    const out = unnamedPets([{ habit: habit(), runs: [r] }], T0 + 50 * DAY);
    expect(out.map((o) => o.chapter)).toEqual([2, 3]);
    expect(names(out)).not.toContain('pip');
  });
  it('is stable: the same data gives the same names, and applying them leaves nothing to name', () => {
    const all = [{ habit: habit(), runs: [run()] }];
    const first = unnamedPets(all, T0 + 50 * DAY);
    expect(unnamedPets(all, T0 + 50 * DAY)).toEqual(first);
    const petNames = Object.fromEntries(first.map((a) => [String(a.chapter), a.name]));
    expect(unnamedPets([{ habit: habit(), runs: [run({ petNames })] }], T0 + 50 * DAY)).toEqual([]);
  });
  it('a name picked with nothing taken matches the default', () => {
    const [a] = unnamedPets([{ habit: habit(), runs: [run()] }], T0 + 2 * DAY);
    expect(a!.name).toBe(defaultPetName('h1', 'r1', 1));
  });
});
