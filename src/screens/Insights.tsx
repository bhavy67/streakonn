import { useState } from 'react';
import { Link } from 'react-router-dom';
import { headline } from '../domain/duration';
import { slipPatterns, totals } from '../domain/insights';
import { displayName } from '../domain/streak';
import { useAllHabitData } from '../hooks/useData';
import { useNow } from '../hooks/useNow';
import { dayModel } from '../ui/days';
import { Icon } from '../ui/Icon';
import { SlipPatternsView } from '../ui/SlipPatternsView';
import { YearGrid } from '../ui/YearGrid';

export function Insights() {
  const all = useAllHabitData();
  const now = useNow();
  const [filter, setFilter] = useState<string | null>(null);
  if (!all) return null;

  const t = totals(all, now);
  const live = all.filter((d) => !d.habit.archivedAt);
  const withSlips = all.filter((d) => d.runs.some((r) => r.endAt));
  const picked = filter ? all.filter((d) => d.habit.id === filter) : all;
  const patterns = slipPatterns(picked.flatMap((d) => d.runs));

  return (
    <main className="page page-narrow insights">
      <header className="topbar"><Link to="/" className="back-link"><Icon name="back" size={18} />Streaks</Link></header>
      <h1>Insights</h1>

      {all.length === 0 ? (
        <p className="muted-line">Start a streak and this fills in as the days add up.</p>
      ) : (
        <>
          <div className="stats">
            <div className="stat"><div className="label">Days kept</div><div className="stat-v">{t.daysKept}</div></div>
            <div className="stat"><div className="label">Running</div><div className="stat-v">{t.running}</div></div>
            <div className="stat"><div className="label">Check-ins</div><div className="stat-v">{t.checkIns}</div></div>
          </div>
          <div className="rows highlights">
            {t.longestNow && t.longestNow.current > 0 && (
              <Link className="row" to={`/s/${t.longestNow.habit.id}`}>
                <span>Longest running<small>{displayName(t.longestNow.habit)}</small></span>
                <span className="mono">{headline(t.longestNow.current)}</span>
              </Link>
            )}
            {t.bestEver && t.bestEver.best > 0 && (
              <Link className="row" to={`/s/${t.bestEver.habit.id}`}>
                <span>Best ever<small>{displayName(t.bestEver.habit)}</small></span>
                <span className="mono">{headline(t.bestEver.best)}</span>
              </Link>
            )}
          </div>

          <section className="section">
            <div className="section-head"><h2>The last year</h2></div>
            <div className="years">
              {live.map((d) => (
                <div key={d.habit.id}>
                  <div className="year-name">{displayName(d.habit)}</div>
                  <YearGrid model={dayModel(d.runs, d.checkIns, now)} now={now} label={displayName(d.habit)} />
                </div>
              ))}
            </div>
          </section>

          <section className="section">
            <div className="section-head"><h2>When slips happen</h2></div>
            {withSlips.length > 1 && (
              <div className="chips" role="group" aria-label="Streak">
                <button className="chip" aria-pressed={filter === null} onClick={() => setFilter(null)}>All</button>
                {withSlips.map((d) => (
                  <button key={d.habit.id} className="chip" aria-pressed={filter === d.habit.id} onClick={() => setFilter(d.habit.id)}>{displayName(d.habit)}</button>
                ))}
              </div>
            )}
            <SlipPatternsView p={patterns} />
          </section>
        </>
      )}
    </main>
  );
}
