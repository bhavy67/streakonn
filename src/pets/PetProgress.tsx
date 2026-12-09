import { PET_DAYS } from '../domain/pets';

/** 21 small steps, filled up to the days the pet has grown. */
export function PetProgress({ day }: { day: number }) {
  return (
    <div className="pet-steps" role="img" aria-label={`${Math.min(day, PET_DAYS)} of ${PET_DAYS} days`}>
      {Array.from({ length: PET_DAYS }, (_, i) => <span key={i} className={i < day ? 'on' : ''} />)}
    </div>
  );
}
