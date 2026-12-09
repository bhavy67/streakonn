import { Link } from 'react-router-dom';
import { kindCopy, petLines } from '../copy';
import { MINUTE, headline } from '../domain/duration';
import { activeRun, displayName, isPaused, runDuration } from '../domain/streak';
import { doneThisWeek } from '../domain/weeks';
import type { HabitData } from '../hooks/useData';
import { PetArt } from '../pets/Pet';
import { PetProgress } from '../pets/PetProgress';
import { petOf } from '../pets/usePet';
import { CheckInPanel } from '../ui/CheckInPanel';
import { dayModel } from '../ui/days';

export function StreakCard({ data, now, onSlip }: { data: HabitData; now: number; onSlip: () => void }) {
  const { habit, runs, checkIns } = data;
  const active = activeRun(runs);
  const paused = isPaused(runs);
  const model = dayModel(runs, checkIns, now);
  const pet = petOf(data, model, now);
  const ms = active ? runDuration(active, now) : 0;
  const streak = ms < MINUTE ? 'Just started' : `${kindCopy[habit.kind].counterLabel} ${headline(ms)}`;
  const lines = pet ? petLines(pet, streak) : undefined;
  return (
    <article className={`card${paused ? ' is-paused' : ''}`} aria-label={displayName(habit)}>
      <Link to={`/s/${habit.id}`} className="card-link">
        <div className="card-name"><span className="on-dot" aria-hidden="true" /><span>{displayName(habit)}</span></div>
        {pet && lines && (
          <div className="pet-row">
            <div className="pet-art"><PetArt species={pet.species} stage={pet.stage} growth={pet.growth} mood={pet.mood} /></div>
            <div className="pet-info">
              <div className="pet-day">{lines.big}{lines.of && <span>{lines.of}</span>}</div>
              <div className="pet-small">{lines.small}</div>
              {habit.weeklyTarget && <div className="pet-small">{doneThisWeek(checkIns, now)} of {habit.weeklyTarget} this week</div>}
            </div>
          </div>
        )}
        {pet && <PetProgress day={pet.day} />}
      </Link>
      <CheckInPanel data={data} model={model} now={now} onSlip={onSlip} />
    </article>
  );
}
