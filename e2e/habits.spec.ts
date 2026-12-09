import { expect, test } from '@playwright/test';
import { DAY, createStreak, openMenu } from './helpers';

test('weekly target: rest days and the short-week question', async ({ page }) => {
  await page.goto('/');
  await createStreak(page, { name: 'Gym', kind: 'build', quick: true, weeklyTarget: 3, startAt: new Date(Date.now() - 20 * DAY), backfill: false });
  await expect(page.getByText('Last week: 0 of 3. Keep the streak going?')).toBeVisible();
  await page.getByRole('button', { name: 'Keep going' }).click();
  await expect(page.getByText(/Last week/)).toHaveCount(0);

  await page.getByRole('button', { name: 'Rest day', exact: true }).click();
  await expect(page.getByText('Rest day today')).toBeVisible();
  await page.getByRole('link', { name: 'Streaks' }).click();
  await expect(page.locator('.card', { hasText: 'Gym' })).toContainText('0 of 3 this week');
  await expect(page.locator('.card', { hasText: 'Gym' })).toContainText('Rest day today');
});

test('pause stops the clock; resume starts it again', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await createStreak(page, { name: 'Sugar', quick: true, startAt: new Date(Date.now() - 3 * DAY) });
  await (await openMenu(page)).getByRole('button', { name: /^Pause/ }).click();
  await expect(page.getByText(/Paused since/)).toBeVisible();
  const frozen = await page.locator('.hero [role=timer]').getAttribute('aria-label');
  await page.clock.fastForward(2 * 3_600_000);
  await expect(page.locator('.hero [role=timer]')).toHaveAttribute('aria-label', frozen!);
  await expect(page.getByRole('button', { name: 'I slipped' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.getByText(/Paused since/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'I slipped' }).first()).toBeVisible();
});

test('archive hides a streak; restore brings it back', async ({ page }) => {
  await page.goto('/');
  await createStreak(page, { name: 'Smoking', quick: true, startAt: new Date(Date.now() - 2 * DAY) });
  await (await openMenu(page)).getByRole('button', { name: /^Archive/ }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('.card', { hasText: 'Smoking' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Archived · 1' }).click();
  await page.getByRole('link', { name: /Smoking/ }).click();
  await page.getByRole('button', { name: 'Restore', exact: true }).click();
  await page.getByRole('link', { name: 'Streaks' }).click();
  await expect(page.locator('.card', { hasText: 'Smoking' })).toContainText('Off it for 2 days');
});
