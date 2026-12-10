import { expect, test } from '@playwright/test';
import { createStreak, failOnErrors } from './helpers';

test('app mode: no service worker, and the app still works', async ({ page }) => {
  const check = failOnErrors(page);
  // What the Android WebView tells the page about itself.
  await page.addInitScript(() => {
    (window as unknown as { Capacitor: unknown }).Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android' };
  });
  await page.goto('/');
  await createStreak(page, { name: 'Gym', quick: true });
  await expect(page.getByText('Hatches tomorrow').first()).toBeVisible();
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
  check();
});
