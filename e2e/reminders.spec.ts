import { expect, test } from '@playwright/test';

test('on the web, reminders explain they come with the Android app', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Restore from a backup' }).click(); // a fresh device opens Settings this way
  const group = page.locator('.group', { hasText: 'Reminders' });
  await expect(group).toContainText('come with the Android app');
  await expect(group.getByRole('checkbox')).toHaveCount(0);
});
