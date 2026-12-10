import { addDays, eachMonthOfInterval, endOfMonth, getISODay, startOfMonth } from 'date-fns';
import { format } from '../domain/format-date';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { checkInCopy, targetLabel } from '../copy';
import { archiveHabit, checkIn, clearCheckIn, deleteHabit, moveHabit, pauseHabit, restoreHabit, resumeHabit } from '../data/actions';
import { fromDateKey, toDateKey } from '../domain/dates';
import { DAY, headline, splitDuration } from '../domain/duration';
import { milestoneLabel, nextMilestone } from '../domain/milestones';
import { openPause, runDuration, sortRuns, streakStats } from '../domain/streak';
import { doneThisWeek } from '../domain/weeks';
import { amountStats } from '../domain/amounts';
import { MIN_SLIPS, slipPatterns } from '../domain/insights';
import { SlipPatternsView } from '../ui/SlipPatternsView';
import { useHabitData, type HabitData } from '../hooks/useData';
import { useNow } from '../hooks/useNow';
import { CheckInPanel } from '../ui/CheckInPanel';
import { ConfirmSheet } from '../ui/ConfirmSheet';
import { Counter } from '../ui/Counter';
import { dayModel, dayState, dayStateLabel, type DayModel } from '../ui/days';
import { Icon } from '../ui/Icon';
import { Sheet } from '../ui/Sheet';
import { PetArt } from '../pets/Pet';
import { PetProgress } from '../pets/PetProgress';
import { petOf } from '../pets/usePet';
import { PET_DAYS } from '../domain/pets';
import { HabitSheet } from './HabitSheet';
import { RenamePetSheet } from './RenamePetSheet';
import { SlipSheet } from './SlipSheet';

type Panel = null | 'menu' | 'edit' | 'slip' | 'delete' | 'share' | 'rename';

// The canvas card code loads only when someone shares.
const ShareSheet = lazy(() => import('./ShareSheet'));

export function StreakDetail() {
  const { id } = useParams();
  const data = useHabitData(id);
  if (data === undefined) return null;
  if (data === null) {
    return (
      <main className="page page-narrow">
        <header className="topbar"><Link to="/" className="back-link"><Icon name="back" size={18} />Streaks</Link></header>
        <div className="empty"><h1>This streak doesn't exist.</h1><p>It may have been deleted.</p></div>
      </main>
    );
  }
  return <Detail data={data} />;
}

function Detail({ data }: { data: HabitData }) {
  const now = useNow();
  const navigate = useNavigate();
  const [panel, setPanel] = useState<Panel>(null);
  const [params, setParams] = useSearchParams();
  const { habit, runs, checkIns } = data;
  const stats = streakStats(runs, checkIns, now);
  const model = dayModel(runs, checkIns, now);
  const sorted = sortRuns(runs);
  const active = sorted.find((r) => r.endAt === null);
  const days = splitDuration(stats.current).totalDays;
  const c = checkInCopy(habit);
  const paused = Boolean(openPause(active));
  const close = () => setPanel(null);
  const act = (fn: () => Promise<void>) => () => { void fn(); close(); };
  const canShare = days >= 1;
  const pet = petOf(data, model, now);
  const released = pet ? pet.chapter - 1 : 0;

  // A milestone toast links here with ?share=1.
  useEffect(() => {
    if (params.get('share') !== '1') return;
    setParams({}, { replace: true });
    if (canShare) setPanel('share');
  }, [params, setParams, canShare]);

  return (
    <main className="page page-narrow">
      <header className="topbar">
        <Link to="/" className="back-link"><Icon name="back" size={18} />Streaks</Link>
        <button className="icon-btn" aria-label="More actions" onClick={() => setPanel('menu')}><Icon name="more" /></button>
      </header>

      <section className="hero">
        {pet && (
          <div className="hero-pet">
            <div className="hero-pet-art"><PetArt species={pet.species} stage={pet.stage} growth={pet.growth} mood={pet.mood} label={`${pet.name}, ${pet.day} of ${PET_DAYS} days`} /></div>
            <button className="hero-pet-name" onClick={() => setPanel('rename')} aria-label={`Rename ${pet.name}`}>{pet.name}</button>
            <div className="hero-pet-sub">
              {pet.mood === 'asleep' ? 'Asleep while paused' : pet.day === 0 ? 'Hatches tomorrow' : `Day ${pet.day} of ${PET_DAYS}`}
              {released > 0 && ` · ${released} released`}
            </div>
            <PetProgress day={pet.day} />
          </div>
        )}
        <div className="label"><span className="on-dot" aria-hidden="true" />{habit.name} · {paused ? 'Paused' : c.counterLabel}</div>
        <Counter ms={stats.current} size="xl" />
        {active && (
          <p className="hero-sub">
            Since {format(new Date(active.startAt), "d MMM yyyy, h:mm a")}.{' '}
            {habit.weeklyTarget
              ? `${targetLabel(habit.weeklyTarget)}, ${doneThisWeek(checkIns, now)} done this week.`
              : `Next milestone: ${milestoneLabel(nextMilestone(days))}.`}
          </p>
        )}
        <CheckInPanel data={data} model={model} now={now} onSlip={() => setPanel('slip')} />
      </section>

      <div className="stats">
        <Stat label="Current" ms={stats.current} />
        <Stat label="Best" ms={stats.best} />
        <Stat label="Total" ms={stats.total} />
        <div className="stat"><div className="label">Tries</div><div className="stat-v">{stats.attempts}</div></div>
      </div>

      {habit.goal && (() => {
        const a = amountStats(checkIns);
        return a.days > 0 ? (
          <p className="amount-line">
            {a.total.toLocaleString('en')} {habit.goal.unit} in total. About {a.average.toLocaleString('en')} on a day you logged.
          </p>
        ) : null;
      })()}

      <section className="section">
        <div className="section-head"><h2>Calendar</h2>{stats.checkInRate !== null && <span className="label">{Math.round(stats.checkInRate * 100)}% checked in</span>}</div>
        <Months habitId={habit.id} model={model} now={now} rest={Boolean(habit.weeklyTarget)} />
        <p className="cal-hint">{habit.weeklyTarget
          ? 'Tap a day in the current stretch to mark it done, then rest, then clear it.'
          : (habit.goal ? 'Tap a day in the current stretch to mark it done or clear it. Half-filled days are partly done.' : 'Tap a day in the current stretch to mark or clear it.')}</p>
      </section>

      {sorted.length > 1 && (
        <section className="section">
          <div className="section-head"><h2>Past stretches</h2></div>
          <div className="runs">
            {sorted.filter((r) => r.endAt).reverse().map((r) => (
              <div className="run-row" key={r.id}>
                <div>
                  <div>{format(new Date(r.startAt), 'd MMM')} – {format(new Date(r.endAt!), 'd MMM yyyy')}</div>
                  {r.note && <div className="note">{r.note}</div>}
                </div>
                <div className="mono">{headline(runDuration(r, now))}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {stats.attempts - 1 >= MIN_SLIPS && (
        <section className="section">
          <div className="section-head"><h2>When slips happen</h2></div>
          <SlipPatternsView p={slipPatterns(runs)} />
        </section>
      )}

      {!paused && !habit.archivedAt && <button className="btn btn-block" onClick={() => setPanel('slip')}>{c.restart}</button>}

      <Sheet open={panel === 'menu'} onClose={close} label="Streak actions">
        <h2 className="sheet-title" style={{ marginBottom: 12 }}>{habit.name}</h2>
        <div className="sheet-actions">
          {canShare && <button className="btn btn-block" onClick={() => setPanel('share')}>Share a card<small className="btn-note">An image of your {days} {days === 1 ? 'day' : 'days'}, made on this device</small></button>}
          <button className="btn btn-block" onClick={() => setPanel('edit')}>Edit this streak</button>
          {!habit.archivedAt && (paused
            ? <button className="btn btn-block" onClick={act(() => resumeHabit(habit.id))}>Resume</button>
            : <button className="btn btn-block" onClick={act(() => pauseHabit(habit.id))}>Pause<small className="btn-note">For when you're ill or away. The clock stops.</small></button>)}
          {habit.archivedAt
            ? <button className="btn btn-block" onClick={act(() => restoreHabit(habit.id))}>Restore</button>
            : <>
                <button className="btn btn-block" onClick={act(() => moveHabit(habit.id, -1))}>Move up</button>
                <button className="btn btn-block" onClick={act(() => moveHabit(habit.id, 1))}>Move down</button>
                <button className="btn btn-block" onClick={act(async () => { await archiveHabit(habit.id); navigate('/'); })}>Archive<small className="btn-note">Hide it and stop the clock. Restore any time.</small></button>
              </>}
          <button className="btn btn-block" style={{ color: 'var(--danger)' }} onClick={() => setPanel('delete')}>Delete streak</button>
        </div>
      </Sheet>

      {pet && <RenamePetSheet key={pet.key} pet={pet} open={panel === 'rename'} onClose={close} />}
      <HabitSheet mode="edit" data={data} open={panel === 'edit'} onClose={close} />
      {panel === 'share' && <Suspense fallback={null}><ShareSheet data={data} open onClose={close} /></Suspense>}
      <SlipSheet data={data} open={panel === 'slip'} onClose={close} />
      <ConfirmSheet
        open={panel === 'delete'} onClose={close} danger
        title={`Delete ${habit.name}?`} confirmLabel="Delete for good"
        onConfirm={async () => { await deleteHabit(habit.id); navigate('/', { replace: true }); }}
      >
        Its {stats.attempts === 1 ? 'history' : `${stats.attempts} stretches`} and check-ins are removed from this device, and its pets leave the Meadow. This can't be undone.
      </ConfirmSheet>
    </main>
  );
}

function Stat({ label, ms }: { label: string; ms: number }) {
  const days = Math.floor(ms / DAY);
  const value = days >= 1 ? <>{days}<small>d</small></> : <>{Math.floor(ms / 3_600_000)}<small>h</small></>;
  return <div className="stat"><div className="label">{label}</div><div className="stat-v">{value}</div></div>;
}

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** Month grids from the current month back to the first stretch. */
function Months({ habitId, model, now, rest }: { habitId: string; model: DayModel; now: number; rest: boolean }) {
  if (!model.firstKey) return null;
  const months = eachMonthOfInterval({ start: fromDateKey(model.firstKey), end: new Date(now) }).reverse();

  // Daily habits: blank → done → blank. With a weekly target: blank → done → rest → blank.
  const toggle = async (key: string) => {
    if (model.done.has(key) && rest) await checkIn(habitId, key, new Date(), 'rest');
    else if (model.done.has(key) || model.rest.has(key)) await clearCheckIn(habitId, key);
    else await checkIn(habitId, key);
  };

  return (
    <div className="months">
      {months.map((m) => {
        const first = startOfMonth(m);
        const lead = getISODay(first) - 1;
        const count = endOfMonth(m).getDate();
        return (
          <div className="month" key={m.toISOString()}>
            <h3>{format(m, 'MMMM yyyy')}</h3>
            <div className="cal">
              {WEEKDAYS.map((w, i) => <span className="wd" key={i} aria-hidden="true">{w}</span>)}
              {Array.from({ length: lead }, (_, i) => <span key={`l${i}`} />)}
              {Array.from({ length: count }, (_, i) => {
                const key = toDateKey(addDays(first, i));
                const future = key > model.todayKey;
                const state = dayState(model, key);
                const editable = !future && model.activeKey !== undefined && key >= model.activeKey;
                const label = `${format(addDays(first, i), 'd MMMM')}: ${future ? 'upcoming' : dayStateLabel[state]}`;
                const dot = <span className={`day is-${future ? 'before' : state}`} />;
                return editable ? (
                  <button key={key} className="cal-cell" aria-label={`${label}. Tap to ${state === 'done' ? (rest ? 'mark as a rest day' : 'clear') : state === 'rest' ? 'clear' : 'mark as checked in'}`} aria-pressed={state === 'done'} onClick={() => toggle(key)}>{dot}</button>
                ) : (
                  <span key={key} className={`cal-cell${future ? ' is-out' : ''}`} aria-label={label} role="img">{dot}</span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
