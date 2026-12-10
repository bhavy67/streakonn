import { addDays, startOfISOWeek, subWeeks } from 'date-fns';
import { format } from '../domain/format-date';
import { useLayoutEffect, useRef } from 'react';
import { toDateKey } from '../domain/dates';
import { dayState, dayStateLabel, type DayModel } from './days';

const WEEKS = 53;

/** The last year as a grid of days, one column per week, newest on the right. View only. */
export function YearGrid({ model, now, label }: { model: DayModel; now: number; label: string }) {
  const scroller = useRef<HTMLDivElement>(null);
  // Start scrolled to today on narrow screens.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  const first = startOfISOWeek(subWeeks(new Date(now), WEEKS - 1));
  const weeks = Array.from({ length: WEEKS }, (_, w) => addDays(first, w * 7));
  const done = weeks.reduce((n, monday) => n + Array.from({ length: 7 }, (_, d) => toDateKey(addDays(monday, d))).filter((k) => model.done.has(k)).length, 0);

  return (
    <div className="yr-scroll" ref={scroller}>
      <div className="yr" role="img" aria-label={`${label}: ${done} days checked in over the last year`}>
        {weeks.map((monday, w) => {
          const prev = weeks[w - 1];
          const month = !prev || prev.getMonth() !== monday.getMonth() ? format(monday, 'MMM') : '';
          return (
            <div className="yr-week" key={w}>
              <span className="yr-month" aria-hidden="true">{month}</span>
              {Array.from({ length: 7 }, (_, d) => {
                const key = toDateKey(addDays(monday, d));
                if (key > model.todayKey) return <span key={d} className="yr-gap" />;
                const state = dayState(model, key);
                return <span key={d} className={`day is-${state}`} title={`${format(addDays(monday, d), 'd MMM yyyy')}: ${dayStateLabel[state]}`} />;
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
