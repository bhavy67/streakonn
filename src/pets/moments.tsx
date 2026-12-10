import { useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router-dom';
import { PET_DAYS, type Pet } from '../domain/pets';
import { Sheet } from '../ui/Sheet';
import { PetArt } from './Pet';

/** The moments a pet has: it hatches, it is released, or it is lost. Shown one at a time. */
export type Moment =
  | { kind: 'hatch'; pet: Pet; habitName: string }
  | { kind: 'release'; pet: Pet; habitId: string; habitName: string }
  | { kind: 'loss'; pet: Pet; habitName: string; /** Good news worth keeping, such as a best streak. */ note?: string };

let queue: Moment[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const snapshot = () => queue;

export function announce(m: Moment) {
  if (queue.some((q) => q.kind === m.kind && q.pet.key === m.pet.key)) return;
  queue = [...queue, m];
  emit();
}

function dismiss() {
  queue = queue.slice(1);
  emit();
}

export function PetMoments() {
  const moments = useSyncExternalStore(subscribe, snapshot);
  const navigate = useNavigate();
  const m = moments[0];
  const go = (to: string) => { dismiss(); navigate(to); };

  return (
    <Sheet open={Boolean(m)} onClose={dismiss} label={m?.kind === 'release' ? 'Pet released' : m?.kind === 'hatch' ? 'Pet hatched' : 'Pet lost'}>
      {m?.kind === 'hatch' && (
        <div className="moment">
          <div className="moment-art"><PetArt species={m.pet.species} stage={1} growth={m.pet.growth} label={`${m.pet.name}, just hatched`} /></div>
          <h2 className="sheet-title">{m.pet.name} has hatched.</h2>
          <p className="sheet-text">Day 1 of {m.habitName}. Still on. Check in each day and {m.pet.name} grows. {PET_DAYS - 1} days to go.</p>
          <div className="sheet-actions">
            <button className="btn btn-ink btn-block" onClick={dismiss}>Say hello</button>
          </div>
        </div>
      )}
      {m?.kind === 'release' && (
        <div className="moment">
          <div className="moment-art"><PetArt species={m.pet.species} stage={4} growth={1} label={`${m.pet.name}, all grown`} /></div>
          <h2 className="sheet-title">{m.pet.name} is all grown.</h2>
          <p className="sheet-text">{PET_DAYS} days of {m.habitName}, kept. {m.pet.name} is released, healthy, into the Meadow. A new egg is waiting.</p>
          <div className="sheet-actions">
            <button className="btn btn-ink btn-block" onClick={dismiss}>Keep going</button>
            <button className="btn btn-block" onClick={() => go(`/s/${m.habitId}?share=1`)}>Share a card</button>
            <button className="btn btn-ghost btn-block" onClick={() => go('/meadow')}>See the Meadow</button>
          </div>
        </div>
      )}
      {m?.kind === 'loss' && (
        <div className="moment">
          <div className="moment-art"><PetArt species={m.pet.species} stage={m.pet.stage} lost label={`${m.pet.name} is gone`} /></div>
          <h2 className="sheet-title">{m.pet.name} is gone.</h2>
          <p className="sheet-text">It stopped at day {m.pet.day} of {PET_DAYS}. Your history is safe, and so is every pet you already set free. A new egg is waiting.</p>
          {m.note && <p className="sheet-text">{m.note}</p>}
          <div className="sheet-actions">
            <button className="btn btn-ink btn-block" onClick={dismiss}>Meet the next egg</button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
