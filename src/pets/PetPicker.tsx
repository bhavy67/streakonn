import { SPECIES, SPECIES_LABEL } from '../domain/pets';
import type { PetSpecies } from '../domain/types';
import { PetArt } from './Pet';

/** Every face to choose from. */
export function PetPicker({ value, onChange }: { value: PetSpecies; onChange: (s: PetSpecies) => void }) {
  return (
    <div className="pet-picker" role="group" aria-label="Pet">
      {SPECIES.map((s) => (
        <button key={s} type="button" aria-pressed={value === s} aria-label={SPECIES_LABEL[s]} onClick={() => onChange(s)}>
          <PetArt species={s} stage={3} growth={0.7} still />
        </button>
      ))}
    </div>
  );
}
