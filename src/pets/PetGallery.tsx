import { SPECIES, SPECIES_LABEL, STAGE_LABEL, type PetMood, type PetStage } from '../domain/pets';
import { PetArt } from './Pet';

const STAGES: { stage: PetStage; growth: number; day: string }[] = [
  { stage: 0, growth: 0, day: 'Day 0' },
  { stage: 1, growth: 0.1, day: 'Day 2' },
  { stage: 2, growth: 0.4, day: 'Day 9' },
  { stage: 3, growth: 0.8, day: 'Day 17' },
  { stage: 4, growth: 1, day: 'Day 21' },
];
const MOODS: PetMood[] = ['happy', 'hungry', 'asleep'];

/** Development only: every species, stage and mood on one page. */
export function PetGallery() {
  return (
    <main className="page" style={{ maxWidth: 1100 }}>
      {SPECIES.map((s) => (
        <section key={s} style={{ marginBottom: 28 }}>
          <h2 style={{ margin: '12px 0 8px' }}>{SPECIES_LABEL[s]}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 8 }}>
            {STAGES.map((st) => (
              <figure key={st.stage} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 8 }}>
                <PetArt species={s} stage={st.stage} growth={st.growth} still />
                <figcaption className="label" style={{ textAlign: 'center' }}>{STAGE_LABEL[st.stage]} · {st.day}</figcaption>
              </figure>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 8, marginTop: 8 }}>
            {[...MOODS.slice(1), ...MOODS.slice(0, 0)].map((m) => (
              <figure key={m} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 8 }}>
                <PetArt species={s} stage={3} growth={0.8} mood={m} still />
                <figcaption className="label" style={{ textAlign: 'center' }}>{m}</figcaption>
              </figure>
            ))}
            <figure style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 8 }}>
              <PetArt species={s} stage={0} mood="asleep" still />
              <figcaption className="label" style={{ textAlign: 'center' }}>egg asleep</figcaption>
            </figure>
            <figure style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 8 }}>
              <PetArt species={s} stage={3} lost still />
              <figcaption className="label" style={{ textAlign: 'center' }}>lost</figcaption>
            </figure>
          </div>
        </section>
      ))}
    </main>
  );
}
