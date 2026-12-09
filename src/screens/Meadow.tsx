import { Link } from 'react-router-dom';
import { meadowOf, type Pet } from '../domain/pets';
import { displayName, sortRuns } from '../domain/streak';
import { useAllHabitData } from '../hooks/useData';
import { useNow } from '../hooks/useNow';
import { PetArt } from '../pets/Pet';
import { Icon } from '../ui/Icon';

interface Entry { pet: Pet; habit: string; at: number }

/** Every pet raised so far: released ones in the field, lost ones as quiet stars. */
export function Meadow() {
  const all = useAllHabitData();
  const now = useNow();
  if (!all) return null;

  const released: Entry[] = [];
  const lost: Entry[] = [];
  for (const d of all) {
    const start = new Map(sortRuns(d.runs).map((r) => [r.id, Date.parse(r.startAt)]));
    const m = meadowOf(d.habit, d.runs, now);
    for (const p of m.released) released.push({ pet: p, habit: displayName(d.habit), at: (start.get(p.runId) ?? 0) + p.chapter });
    for (const p of m.lost) lost.push({ pet: p, habit: displayName(d.habit), at: Date.parse(p.lostAt ?? '') || 0 });
  }
  released.sort((a, b) => b.at - a.at);
  lost.sort((a, b) => b.at - a.at);

  return (
    <main className="page page-narrow">
      <header className="topbar"><Link to="/" className="back-link"><Icon name="back" size={18} />Streaks</Link></header>
      <h1 className="page-title">Meadow</h1>

      {released.length === 0 && lost.length === 0 && (
        <div className="empty">
          <h1>Nobody here yet.</h1>
          <p>Keep a streak going for 21 days and its pet is released here, healthy.</p>
        </div>
      )}

      {released.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>Released</h2><span className="label">{released.length}</span></div>
          <div className="meadow-grid">
            {released.map(({ pet, habit }) => (
              <figure key={pet.key} className="meadow-pet">
                <PetArt species={pet.species} stage={4} growth={1} still label={`${pet.name}, released`} />
                <figcaption><b>{pet.name}</b><span>{habit}</span></figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {lost.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>Gone</h2><span className="label">{lost.length}</span></div>
          <div className="rows">
            {lost.map(({ pet, habit }) => (
              <div key={pet.key} className="row meadow-lost">
                <span className="meadow-star"><PetArt species={pet.species} stage={pet.stage} lost /></span>
                <span>{pet.name}<small>{habit} · stopped at day {pet.day}</small></span>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
