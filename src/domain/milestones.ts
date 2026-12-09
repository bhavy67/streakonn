const FIXED = [1, 3, 7, 14, 21, 30, 60, 90, 180, 365] as const;

/** Is `days` a milestone? 1, 3, 7, 14, 21, 30, 60, 90, 180, 365, then every 365. */
export function isMilestone(days: number): boolean {
  if (days <= 0) return false;
  return (FIXED as readonly number[]).includes(days) || days % 365 === 0;
}

/** The highest milestone reached with `days` whole days, or 0 if none. */
export function highestMilestone(days: number): number {
  if (days < 1) return 0;
  if (days >= 365) return Math.floor(days / 365) * 365;
  let best = 0;
  for (const m of FIXED) if (m <= days) best = m;
  return best;
}

/** The next milestone strictly after `days`. */
export function nextMilestone(days: number): number {
  for (const m of FIXED) if (m > days) return m;
  return (Math.floor(days / 365) + 1) * 365;
}

/** "30 days", "1 year", "2 years". */
export function milestoneLabel(days: number): string {
  if (days >= 365 && days % 365 === 0) {
    const y = days / 365;
    return `${y} year${y === 1 ? '' : 's'}`;
  }
  return `${days} day${days === 1 ? '' : 's'}`;
}
