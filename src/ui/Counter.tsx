import { pad2, splitDuration, spokenDuration } from '../domain/duration';

const U = ({ children }: { children: string }) => <span className="u">{children}</span>;

/** "47d 06:12:38", "06:12:38" under a day, "1y 12d 04:31" over a year. */
export function Counter({ ms, size }: { ms: number; size: 'm' | 'xl' }) {
  const p = splitDuration(ms);
  const clock = (
    <>
      {pad2(p.hours)}<U>:</U>{pad2(p.minutes)}
      {p.years === 0 && <><U>:</U>{pad2(p.seconds)}</>}
    </>
  );
  const days = p.years > 0
    ? <>{p.years}<U>y</U> {p.days}<U>d</U></>
    : p.totalDays > 0 ? <>{p.totalDays}<U>d</U></> : null;

  if (size === 'xl') {
    return (
      <div role="timer" aria-label={spokenDuration(ms)}>
        <div className="counter counter-xl" aria-hidden="true">{days ?? clock}</div>
        {days && <div className="counter counter-xl-sub" aria-hidden="true">{clock}</div>}
      </div>
    );
  }
  return (
    <div className="counter counter-m" role="timer" aria-label={spokenDuration(ms)}>
      <span aria-hidden="true">{days && <>{days} </>}{clock}</span>
    </div>
  );
}
