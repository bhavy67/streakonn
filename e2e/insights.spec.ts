import { expect, test } from '@playwright/test';
import { DAY, createStreak, slipAt } from './helpers';

/** The last `n` Fridays at 21:30, oldest first, all at least a day ago. */
function fridayEvenings(n: number): Date[] {
  const d = new Date(Date.now() - DAY);
  d.setHours(21, 30, 0, 0);
  while (d.getDay() !== 5) d.setDate(d.getDate() - 1);
  return Array.from({ length: n }, (_, i) => new Date(d.getTime() - i * 7 * DAY)).reverse();
}

test('insights: totals, year grid and slip patterns', async ({ page }) => {
  await page.goto('/');
  await createStreak(page, { name: 'Alcohol', quick: true, startAt: new Date(Date.now() - 60 * DAY) });
  for (const at of fridayEvenings(3)) await slipAt(page, at, 'Drinks after work');

  await expect(page.getByText('Most slips happen on Fridays in the evening.')).toBeVisible();

  await page.getByRole('link', { name: 'Streaks' }).click();
  await page.getByRole('link', { name: 'Insights' }).click();
  await expect(page.getByRole('heading', { name: 'Insights' })).toBeVisible();
  await expect(page.locator('.stat', { hasText: 'Running' })).toContainText('1');
  await expect(page.locator('.yr')).toHaveCount(1);
  await expect(page.getByText('Most slips happen on Fridays in the evening.')).toBeVisible();
  await expect(page.locator('.chips-static')).toContainText('drinks');
  await expect(page.locator('.chips-static')).toContainText('work');
});
