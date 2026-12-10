import { Suspense, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { exportBackup } from '../data/backup';
import { MetaKey, setMeta } from '../data/meta';
import { format } from '../domain/format-date';
import { DAY, MINUTE, headline } from '../domain/duration';
import { activeRun, displayName, runDuration } from '../domain/streak';
import type { HabitData } from '../hooks/useData';
import { useAllHabitData, useMeta } from '../hooks/useData';
import { useNow } from '../hooks/useNow';
import { Icon } from '../ui/Icon';
import { HabitSheet, SlipSheet } from './lazy';
import { StreakCard } from './StreakCard';

export function Home({ startNew, onStartNewHandled }: { startNew?: boolean; onStartNewHandled?: () => void }) {
  const all = useAllHabitData();
  const now = useNow();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(Boolean(startNew));
  const [slipId, setSlipId] = useState<string | null>(null);

  // The welcome screen's "start" opens the new-streak sheet once, not on every later visit to Home.
  useEffect(() => {
    if (startNew) onStartNewHandled?.();
  }, [startNew, onStartNewHandled]);

  const [showArchived, setShowArchived] = useState(false);

  if (!all) return null;
  const slipData = all.find((d) => d.habit.id === slipId);
  const live = all.filter((d) => !d.habit.archivedAt);
  const archived = all.filter((d) => d.habit.archivedAt);

  return (
    <main className="page">
      <header className="topbar">
        <div className="wordmark">streakonn <span className="on-dot" aria-hidden="true" /></div>
        <nav className="topbar-actions">
          <Link to="/meadow" className="icon-btn" aria-label="Meadow"><Icon name="leaf" /></Link>
          <Link to="/insights" className="icon-btn" aria-label="Insights"><Icon name="chart" /></Link>
          <Link to="/settings" className="icon-btn" aria-label="Settings"><Icon name="settings" /></Link>
        </nav>
      </header>

      <BackupNudge habits={all} now={now} />

      {live.length === 0 ? (
        <div className="empty">
          <h1>Nothing here yet.</h1>
          <p>Pick something to quit or build. A pet will keep it company.</p>
          <button className="btn btn-ink" onClick={() => setCreating(true)}><Icon name="plus" size={18} />New streak</button>
        </div>
      ) : (
        <div className="cards">
          {live.map((d) => <StreakCard key={d.habit.id} data={d} now={now} onSlip={() => setSlipId(d.habit.id)} />)}
        </div>
      )}

      {archived.length > 0 && (
        <section className="archived">
          <button className="archived-toggle" aria-expanded={showArchived} onClick={() => setShowArchived(!showArchived)}>
            Archived · {archived.length}
          </button>
          {showArchived && (
            <div className="rows">
              {archived.map((d) => {
                const active = activeRun(d.runs);
                const kept = active ? runDuration(active, now) : 0;
                return (
                  <Link key={d.habit.id} to={`/s/${d.habit.id}`} className="row">
                    <span>{displayName(d.habit)}<small>Archived {format(new Date(d.habit.archivedAt!), 'd MMM')}{kept >= MINUTE && ` at ${headline(kept)}`}</small></span>
                    <Icon name="chevron" size={18} />
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}

      {live.length > 0 && (
        <button className="fab" onClick={() => setCreating(true)}><Icon name="plus" size={20} />New streak</button>
      )}

      <Suspense fallback={null}>
        <HabitSheet mode="new" open={creating} onClose={() => setCreating(false)} onCreated={(id) => navigate(`/s/${id}`)} />
        <SlipSheet data={slipData} open={slipId !== null} onClose={() => setSlipId(null)} />
      </Suspense>
    </main>
  );
}

/** Shown once the oldest streak is a week old and there's been no export for 30 days. */
function BackupNudge({ habits, now }: { habits: HabitData[]; now: number }) {
  const lastExport = useMeta<string>(MetaKey.lastExportAt);
  const snoozed = useMeta<string>(MetaKey.backupNudgeSnoozedUntil);
  if (lastExport === undefined || snoozed === undefined || habits.length === 0) return null;

  const oldest = Math.min(...habits.map((h) => Date.parse(h.habit.createdAt)));
  const due = now - oldest > 7 * DAY && (!lastExport || now - Date.parse(lastExport) > 30 * DAY);
  if (!due || (snoozed && Date.parse(snoozed) > now)) return null;

  const days = lastExport ? Math.floor((now - Date.parse(lastExport)) / DAY) : null;
  return (
    <div className="nudge">
      <span>{days === null ? 'Last backup: never.' : `Last backup: ${days} days ago.`}</span>
      <span className="nudge-actions">
        <button onClick={() => setMeta(MetaKey.backupNudgeSnoozedUntil, new Date(now + 30 * DAY).toISOString())}>Later</button>
        <button className="primary" onClick={exportBackup}>Export a copy</button>
      </span>
    </div>
  );
}
