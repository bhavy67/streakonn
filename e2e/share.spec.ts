import { expect, test } from '@playwright/test';
import { DAY, createStreak, openMenu, sheet } from './helpers';

test('share card: preview, name off for quitting, save image', async ({ page }) => {
  await page.goto('/');
  await createStreak(page, { name: 'Sugar', quick: true, startAt: new Date(Date.now() - 47 * DAY) });
  await (await openMenu(page)).getByRole('button', { name: /^Share a card/ }).click();
  const d = sheet(page);
  await expect(d.locator('.share-preview img')).toHaveAttribute('alt', /47 days/);
  await expect(d.getByLabel(/Show the name/)).not.toBeChecked();
  const [download] = await Promise.all([page.waitForEvent('download'), d.getByRole('button', { name: 'Save image' }).click()]);
  expect(download.suggestedFilename()).toBe('streakonn-47-days.png');
});
