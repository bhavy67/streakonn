import { expect, test } from '@playwright/test';
import { createStreak, failOnErrors, sheet } from './helpers';

test('amounts: a quick pick carries a goal, +step keeps the day open, reaching it counts the day', async ({ page }) => {
  const check = failOnErrors(page);
  await page.goto('/');
  await createStreak(page, { name: 'Water', quick: true });

  await expect(page.getByRole('button', { name: /Logged 0 of 8 glasses/ })).toBeVisible();
  await page.getByRole('button', { name: '+ 1' }).click();
  await expect(page.getByRole('button', { name: /Logged 1 of 8 glasses/ })).toBeVisible();
  // A partial day is not a check-in yet.
  await expect(page.getByText('Done ·')).toHaveCount(0);

  // Type an exact amount.
  await page.getByRole('button', { name: /Logged 1 of 8 glasses/ }).click();
  const d = sheet(page);
  await d.getByLabel('glasses').fill('5');
  await d.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('button', { name: /Logged 5 of 8 glasses/ })).toBeVisible();

  // Say the goal is reached.
  await page.getByRole('button', { name: /Logged 5 of 8 glasses/ }).click();
  await sheet(page).getByRole('button', { name: 'Goal reached' }).click();
  await expect(page.getByText('Done · 8 of 8 glasses')).toBeVisible();
  await expect(page.getByText(/8 glasses in total/)).toBeVisible();

  // Undo clears the day.
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: /Logged 0 of 8 glasses/ })).toBeVisible();
  check();
});

test('amounts: a custom goal can be set from More options', async ({ page }) => {
  const check = failOnErrors(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Start your first streak' }).click();
  const d = sheet(page);
  await d.getByLabel('Or your own').fill('Read');
  await d.getByRole('button', { name: 'Building' }).click();
  await d.getByRole('button', { name: 'More options' }).click();
  await d.getByRole('button', { name: 'An amount' }).click();
  await d.getByLabel('Amount a day').fill('20');
  await d.getByLabel('Of what').fill('pages');
  await d.locator('form button.btn-ink').click();
  await page.waitForURL(/\/s\//);
  await expect(page.getByRole('button', { name: /Logged 0 of 20 pages/ })).toBeVisible();
  await page.getByRole('button', { name: '+ 5 pages' }).click();
  await expect(page.getByRole('button', { name: /Logged 5 of 20 pages/ })).toBeVisible();
  check();
});
