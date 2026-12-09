export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

export interface DurationParts {
  years: number;
  /** Days left over after whole years (365-day years). */
  days: number;
  /** Total whole days, ignoring years. */
  totalDays: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** Splits elapsed real time. Negative input is treated as zero. */
export function splitDuration(ms: number): DurationParts {
  const safe = Math.max(0, Math.floor(ms));
  const totalDays = Math.floor(safe / DAY);
  return {
    years: Math.floor(totalDays / 365),
    days: totalDays % 365,
    totalDays,
    hours: Math.floor((safe % DAY) / HOUR),
    minutes: Math.floor((safe % HOUR) / MINUTE),
    seconds: Math.floor((safe % MINUTE) / SECOND),
  };
}

export const pad2 = (n: number) => String(n).padStart(2, '0');

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** "47 days", "1 day", "5 hours" for under a day, "Just started" under a minute. */
export function headline(ms: number): string {
  const p = splitDuration(ms);
  if (p.totalDays >= 1) return plural(p.totalDays, 'day');
  if (p.hours >= 1) return plural(p.hours, 'hour');
  if (p.minutes >= 1) return plural(p.minutes, 'minute');
  return 'Just started';
}

/** Screen-reader text: "47 days, 6 hours, 12 minutes". Seconds are left out on purpose. */
export function spokenDuration(ms: number): string {
  const p = splitDuration(ms);
  const parts: string[] = [];
  if (p.totalDays) parts.push(plural(p.totalDays, 'day'));
  if (p.hours) parts.push(plural(p.hours, 'hour'));
  if (p.minutes || parts.length === 0) parts.push(plural(p.minutes, 'minute'));
  return parts.join(', ');
}
