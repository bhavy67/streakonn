import { expect, test } from '@playwright/test';
import { DAY, createStreak, failOnErrors, openMenu, sheet, slipAt } from './helpers';

test('create, check in, slip and keep history', async ({ page }) => {
  const noErrors = failOnErrors(page);
  await page.goto('/');
  await expect(page.getByText('Keep it on.')).toBeVisible();

  await createStreak(page, { name: 'Sugar', quick: true, startAt: new Date(Date.now() - 40 * DAY) });
  await expect(page.locator('.hero .counter-xl').first()).toHaveText(/40d/);
  await page.getByRole('button', { name: 'Yes', exact: true }).click();
  await expect(page.getByText('Checked in today')).toBeVisible();

  const said = await slipAt(page, new Date(Date.now() - 10 * DAY), 'Birthday cake');
  expect(said).toContain('best yet: 30 days');
  await expect(page.getByText('Past stretches')).toBeVisible();
  await expect(page.getByText('Birthday cake')).toBeVisible();
  await expect(page.locator('.stat', { hasText: 'Tries' })).toContainText('2');
  noErrors();
});

test('every item in the streak menu opens its sheet', async ({ page }) => {
  await page.goto('/');
  await createStreak(page, { name: 'Gym', kind: 'build', quick: true });
  for (const [item, title] of [[/^Edit this streak/, 'Edit streak'], [/^Delete streak/, 'Delete Gym?']] as const) {
    const menu = await openMenu(page);
    await menu.getByRole('button', { name: item }).click();
    await expect(sheet(page).getByRole('heading', { name: title })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toHaveCount(0);
  }
});

test('a milestone is celebrated once, as it is crossed', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await createStreak(page, { name: 'Walk', kind: 'build', quick: true, startAt: new Date(Date.now() - 3 * DAY + 2 * 60_000) });
  await expect(page.locator('.toast', { hasText: 'Still on.' })).toHaveCount(0);
  // Step through time; one big jump would also expire the toast before it can be seen.
  const toast = page.locator('.toast', { hasText: '3 days. Still on.' });
  for (let i = 0; i < 60 && !(await toast.count()); i++) {
    await page.clock.fastForward(5_000);
    await page.waitForTimeout(40); // let the watcher's effect run before the next step
  }
  await expect(toast).toBeVisible();
  await expect(toast.getByRole('button', { name: 'Share' })).toBeVisible();
});

test('export and import a backup', async ({ page }) => {
  await page.goto('/');
  await createStreak(page, { name: 'Reading', kind: 'build', quick: true, startAt: new Date(Date.now() - 5 * DAY) });
  await page.getByRole('link', { name: 'Streaks' }).click();
  await page.getByRole('link', { name: 'Settings' }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Export a backup/ }).click()]);
  const file = await download.path();

  await page.getByRole('button', { name: 'Erase all data' }).click();
  await sheet(page).getByRole('button', { name: 'Erase everything' }).click();
  await expect(page.getByText('Keep it on.')).toBeVisible();

  await page.getByRole('button', { name: 'Restore from a backup' }).click();
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(sheet(page)).toContainText('1 streak and 5 check-ins');
  await sheet(page).getByRole('button', { name: 'Import backup' }).click();
  await expect(page.locator('.card', { hasText: 'Reading' })).toBeVisible();
});

test('no sideways scrolling on a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  await createStreak(page, { name: 'Wake up early', kind: 'build', quick: true, startAt: new Date(Date.now() - 400 * DAY), weeklyTarget: 5 });
  const detail = new URL(page.url()).pathname;
  for (const [path, ready] of [['/', '.card'], ['/insights', '.yr'], ['/settings', '.rows'], [detail, '.hero']]) {
    await page.goto(path);
    await page.locator(ready).first().waitFor(); // screens load lazily; measure once drawn
    // body hides horizontal overflow, so measure what's drawn: nothing may reach past the screen edge,
    // except inside containers built to scroll sideways (the year grid).
    // Compare with the fixed 320, not innerWidth: a phone widens its layout viewport to fit overflow.
    const outside = await page.evaluate(() => [...document.querySelectorAll('main *')]
      .filter((el) => !el.closest('.yr-scroll') && el.getBoundingClientRect().right > 321)
      .map((el) => el.className || el.tagName));
    expect(outside, path).toEqual([]);
  }
});
