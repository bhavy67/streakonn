import { expect, test } from '@playwright/test';
import { createStreak, sheet, tapPin } from './helpers';

test('a private name stays off the home screen', async ({ page }) => {
  await page.goto('/');
  await createStreak(page, { name: 'Porn', quick: true, alias: 'Focus' });
  await expect(page.locator('.hero .label')).toContainText('Porn');
  await page.getByRole('link', { name: 'Streaks' }).click();
  await expect(page.locator('.card-name')).toHaveText('Focus');
  await expect(page.locator('main')).not.toContainText('Porn');
});

test('app lock: set, lock on open, wrong PIN, unlock, turn off', async ({ page }) => {
  await page.goto('/');
  await createStreak(page, { name: 'Sugar', quick: true });
  await page.getByRole('link', { name: 'Streaks' }).click();
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('button', { name: /App lock/ }).click();
  await tapPin(page, '4821');
  await expect(sheet(page)).toContainText('Enter it again');
  await tapPin(page, '4821');
  await expect(page.locator('.toast', { hasText: 'App lock is on.' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('streakonn.lock'))).not.toContain('4821');

  await page.goto('/');
  await expect(page.getByText('Enter your PIN')).toBeVisible();
  await expect(page.locator('.card')).toHaveCount(0);
  await tapPin(page, '1111');
  await expect(page.getByText('Wrong PIN. Try again.')).toBeVisible();
  await page.keyboard.type('4821');
  await expect(page.locator('.card', { hasText: 'Sugar' })).toBeVisible();

  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Turn off app lock' }).click();
  await tapPin(page, '4821');
  await expect(page.locator('.toast', { hasText: 'App lock is off.' })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Enter your PIN')).toHaveCount(0);
});
