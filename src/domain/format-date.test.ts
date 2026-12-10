import { format as reference } from 'date-fns';
import { describe, expect, it } from 'vitest';
import { format } from './format-date';

const PATTERNS = ['MMM', 'd MMM yyyy', 'd MMM', 'd MMM, h:mm a', "yyyy-MM-dd'T'HH:mm", 'yyyy-MM-dd', 'd MMM yyyy, h:mm a', 'MMMM yyyy', 'd MMMM'];

describe('format', () => {
  it('matches date-fns for every pattern the app uses', () => {
    const dates = [
      new Date(2026, 0, 1, 0, 0), new Date(2026, 0, 9, 0, 5), new Date(2026, 1, 28, 11, 59), new Date(2026, 5, 15, 12, 0),
      new Date(2026, 8, 30, 13, 7), new Date(2026, 11, 9, 23, 59), new Date(2028, 1, 29, 12, 30), new Date(1999, 11, 31, 9, 9),
    ];
    for (const d of dates) for (const p of PATTERNS) expect(format(d, p), `${p} ${d.toISOString()}`).toBe(reference(d, p));
  });
  it('keeps quoted text as it is', () => {
    expect(format(new Date(2026, 11, 9, 7, 3), "yyyy-MM-dd'T'HH:mm")).toBe('2026-12-09T07:03');
  });
});
