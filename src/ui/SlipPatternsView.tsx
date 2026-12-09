import { BANDS, MIN_SLIPS, WEEKDAY_NAMES, type SlipPatterns } from '../domain/insights';

/** Weekday and time-of-day bars, plus words from slip notes. Neutral wording: patterns, not blame. */
export function SlipPatternsView({ p }: { p: SlipPatterns }) {
  if (p.total < MIN_SLIPS) {
    return <p className="muted-line">A pattern shows up after {MIN_SLIPS} slips. So far: {p.total}.</p>;
  }
  const lead = [
    p.topWeekday !== null && `on ${WEEKDAY_NAMES[p.topWeekday]}s`,
    p.topBand !== null && BANDS[p.topBand]!.phrase,
  ].filter(Boolean);
  return (
    <div className="patterns">
      <p className="patterns-lead">
        {lead.length ? `Most slips happen ${lead.join(' ')}.` : 'No single day or time stands out.'}
        {' '}<span className="muted">{p.total} slips in all.</span>
      </p>
      <Bars title="Day of the week" labels={WEEKDAY_NAMES.map((d) => d[0]!)} full={WEEKDAY_NAMES} counts={p.byWeekday} top={p.topWeekday} />
      <Bars title="Time of day" labels={BANDS.map((b) => b.short)} full={BANDS.map((b) => b.name)} counts={p.byBand} top={p.topBand} />
      {p.words.length > 0 && (
        <div>
          <span className="label">In your notes</span>
          <div className="chips chips-static">
            {p.words.map((w) => <span key={w.word} className="chip">{w.word} <span className="muted">×{w.count}</span></span>)}
          </div>
        </div>
      )}
    </div>
  );
}

function Bars({ title, labels, full, counts, top }: { title: string; labels: readonly string[]; full: readonly string[]; counts: number[]; top: number | null }) {
  const max = Math.max(1, ...counts);
  return (
    <div className="bars-block">
      <span className="label">{title}</span>
      <div className="bars" role="list">
        {counts.map((c, i) => (
          <div className="bar-col" role="listitem" key={i} aria-label={`${full[i]}: ${c} ${c === 1 ? 'slip' : 'slips'}`}>
            <span className="bar-n" aria-hidden="true">{c || ''}</span>
            <span className={`bar${i === top ? ' is-top' : ''}`} style={{ height: `${(c / max) * 100}%` }} aria-hidden="true" />
            <span className="bar-l" aria-hidden="true">{labels[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
