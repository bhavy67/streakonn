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

test('pets: release at day 21, loss on a slip, and the Meadow keeps both', async ({ page }) => {
  const check = failOnErrors(page);
  await page.goto('/');

  // 21 days and an hour ago: the first pet was just released.
  await createStreak(page, { name: 'Reading', quick: true, startAt: new Date(Date.now() - 21 * DAY - 3_600_000) });
  const release = sheet(page);
  await expect(release.getByRole('heading', { name: /is all grown\./ })).toBeVisible();
  await release.getByRole('button', { name: 'Keep going' }).click();

  // It is shown once: a reload says nothing.
  await page.reload();
  await expect(page.getByRole('heading', { name: /is all grown\./ })).toHaveCount(0);

  // A second streak, 9 days in. A slip loses its pet.
  await createStreak(page, { name: 'Smoking', quick: true, startAt: new Date(Date.now() - 9 * DAY - 60_000) });
  await page.getByRole('button', { name: 'I slipped' }).first().click();
  await sheet(page).getByRole('button', { name: 'Start again' }).click();
  await expect(sheet(page).getByRole('heading', { name: /is gone\./ })).toBeVisible();
  await expect(sheet(page)).toContainText('day 9 of 21');
  await sheet(page).getByRole('button', { name: 'Meet the next egg' }).click();

  // The Meadow has the released pet and the lost one.
  await page.getByRole('link', { name: 'Streaks' }).click();
  await page.getByRole('link', { name: 'Meadow' }).click();
  await expect(page.getByRole('heading', { name: 'Released' })).toBeVisible();
  await expect(page.locator('.meadow-pet')).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Gone' })).toBeVisible();
  await expect(page.locator('.meadow-lost')).toContainText('stopped at day 9');
  check();
});

test('pets: the share card can carry the pet', async ({ page }) => {
  const check = failOnErrors(page);
  await page.goto('/');
  await createStreak(page, { name: 'Gym', quick: true, startAt: new Date(Date.now() - 5 * DAY - 60_000) });
  await page.goto(page.url() + '?share=1');
  const d = sheet(page);
  await expect(d.getByRole('heading', { name: 'Share a card' })).toBeVisible();
  const img = d.locator('.share-preview img');
  await expect(img).toBeVisible();
  const withPet = await img.getAttribute('src');
  await d.getByLabel(/sits on the card/).uncheck();
  await expect.poll(async () => img.getAttribute('src')).not.toBe(withPet);
  check();
});

test('pets: a slip warns which pet will be gone, and every pet has its own name', async ({ page }) => {
  const check = failOnErrors(page);
  await page.goto('/');
  await createStreak(page, { name: 'Gym', quick: true, startAt: new Date(Date.now() - 50 * DAY) });
  await page.getByRole('link', { name: 'Streaks' }).click();
  await createStreak(page, { name: 'Reading', quick: true, startAt: new Date(Date.now() - 50 * DAY) });
  await page.getByRole('link', { name: 'Streaks' }).click();
  await createStreak(page, { name: 'Walk', quick: true, startAt: new Date(Date.now() - 50 * DAY) });

  // The slip sheet says what is at stake before anything is lost.
  await page.getByRole('button', { name: 'I missed it' }).first().click();
  await expect(sheet(page)).toContainText(/, at day 8 of 21, will be gone\./);
  await sheet(page).getByRole('button', { name: 'Cancel' }).click();

  // Three streaks, two released pets each: six different names in the Meadow.
  await page.getByRole('link', { name: 'Streaks' }).click();
  await page.getByRole('link', { name: 'Meadow' }).click();
  await expect(page.locator('.meadow-pet')).toHaveCount(6);
  await expect.poll(async () => new Set(await page.locator('.meadow-pet b').allInnerTexts()).size).toBe(6);
  check();
});

test('pets: the egg hatches one day in, announced once', async ({ page }) => {
  const check = failOnErrors(page);
  await page.clock.install();
  await page.goto('/');
  await createStreak(page, { name: 'Walk', kind: 'build', quick: true, startAt: new Date(Date.now() - DAY + 2 * 60_000) });
  // Let the watcher see the egg first. A streak found already hatched says nothing.
  await page.waitForTimeout(500);
  const hatch = page.getByRole('button', { name: 'Say hello' });
  for (let i = 0; i < 40 && !(await hatch.count()); i++) await page.clock.fastForward(5_000);
  await page.clock.fastForward(1_000);
  await expect(page.getByRole('heading', { name: /has hatched/ })).toBeVisible();
  await hatch.click();
  await expect(hatch).toHaveCount(0);
  await page.clock.fastForward(60_000);
  await expect(hatch).toHaveCount(0);
  check();
});

test('pets: gentle mode puts the pet to sleep on a slip and it carries on', async ({ page }) => {
  const check = failOnErrors(page);
  await page.goto('/');
  await createStreak(page, { name: 'Gym', quick: true, startAt: new Date(Date.now() - 10 * DAY - 60_000) });
  const name = (await page.getByRole('button', { name: /^Rename / }).innerText()).trim();

  await page.getByRole('link', { name: 'Streaks' }).click();
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Gentle' }).click();
  await expect(page.getByText(/A slip never costs you a pet/)).toBeVisible();
  await page.getByRole('link', { name: 'Streaks' }).click();
  await page.locator('.card', { hasText: 'Gym' }).click();

  await page.locator('.btn-block', { hasText: /I slipped|I missed it|Start again/ }).last().click();
  await expect(sheet(page)).toContainText(`${name} will sleep, and carry on from day 10 of 21.`);
  await sheet(page).getByRole('button', { name: 'Start again' }).click();

  await expect(page.locator('.toast', { hasText: `${name} slept through it. Day 10 of 21.` })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Meet the next egg' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: `Rename ${name}` })).toBeVisible();
  await expect(page.getByText('Day 10').first()).toBeVisible();

  // Nothing was lost, so the Meadow has no lost pet.
  await page.getByRole('link', { name: 'Streaks' }).click();
  await page.getByRole('link', { name: 'Meadow' }).click();
  await expect(page.getByText(/is gone|lost/i)).toHaveCount(0);
  check();
});

test('pets: all eight species can be picked, and the choice is kept', async ({ page }) => {
  const check = failOnErrors(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Start your first streak' }).click();
  const d = sheet(page);
  await d.getByRole('button', { name: 'Gym', exact: true }).click();
  await expect(d.getByRole('group', { name: 'Pet' }).getByRole('button')).toHaveCount(8);
  await d.getByRole('group', { name: 'Pet' }).getByRole('button', { name: 'Penguin' }).click();
  await d.locator('form button.btn-ink').click();
  await page.waitForURL(/\/s\//);
  await expect(page.locator('svg.pet-penguin').first()).toBeVisible();

  // Change it later from the edit sheet.
  await page.getByRole('button', { name: 'More actions' }).click();
  await sheet(page).getByRole('button', { name: /^Edit/ }).click();
  await sheet(page).getByRole('group', { name: 'Pet' }).getByRole('button', { name: 'Turtle' }).click();
  await sheet(page).locator('form button.btn-ink').click();
  await expect(page.locator('svg.pet-turtle').first()).toBeVisible();
  check();
});
