import { expect, test } from '@playwright/test';
import { DAY, createStreak, failOnErrors, sheet, slipAt } from './helpers';

test('pets: two-tap create, growth on the card, rename, and a slip loses the pet', async ({ page }) => {
  const check = failOnErrors(page);
  await page.goto('/');

  // A quick pick is enough: name and kind come with it, and a pet is already chosen.
  await page.getByRole('button', { name: 'Start your first streak' }).click();
  const d = sheet(page);
  await d.getByRole('button', { name: 'Gym', exact: true }).click();
  await expect(d.getByRole('group', { name: 'Kind' })).toHaveCount(0);
  await expect(d.getByRole('group', { name: 'Pet' }).getByRole('button', { pressed: true })).toHaveCount(1);
  await expect(d.getByLabel('Date and time')).toHaveCount(0);
  await d.locator('form button.btn-ink').click();
  await page.waitForURL(/\/s\//);
  await expect(page.getByText('Hatches tomorrow').first()).toBeVisible();

  // A streak that started 10 days ago has a pet on day 10 of 21.
  await createStreak(page, { name: 'Reading', quick: true, startAt: new Date(Date.now() - 10 * DAY - 60_000) });
  await page.getByRole('link', { name: 'Streaks' }).click();
  const card = page.locator('.card', { hasText: 'Reading' });
  await expect(card).toContainText('Day 10');
  await expect(card.locator('.pet-steps span.on')).toHaveCount(10);

  // Name the pet.
  await card.locator('.card-link').click();
  await page.getByRole('button', { name: /^Rename / }).click();
  await sheet(page).getByLabel('Name').fill('Biscuit');
  await sheet(page).getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('button', { name: 'Rename Biscuit' })).toBeVisible();

  // A slip ends the run; the new pet starts as an egg.
  await slipAt(page, new Date(Date.now() - 60_000));
  await expect(page.getByText('Hatches tomorrow').first()).toBeVisible();
  check();
});
