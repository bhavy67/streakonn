import { expect, type Page } from '@playwright/test';

export const DAY = 86_400_000;
const pad = (n: number) => String(n).padStart(2, '0');
/** Value for a datetime-local input. */
export const local = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

export const sheet = (page: Page) => page.locator('dialog[open]');

export interface NewStreak {
  kind?: 'quit' | 'build';
  /** A quick pick, or a typed name */
  name: string;
  quick?: boolean;
  startAt?: Date;
  backfill?: boolean;
  weeklyTarget?: number;
  alias?: string;
}

/** Opens the new-streak sheet from Welcome or Home, fills it and lands on the streak's screen. */
export async function createStreak(page: Page, s: NewStreak) {
  if (!new URL(page.url()).pathname.match(/^\/$/)) await page.getByRole('link', { name: 'Streaks' }).click();
  // Welcome on a fresh device, Home otherwise. Wait for whichever renders.
  const start = page.getByRole('button', { name: /^(Start your first streak|New streak)$/ }).first();
  await start.click();
  const d = sheet(page);
  if (s.quick) await d.getByRole('button', { name: s.name, exact: true }).click();
  else {
    await d.getByLabel('Or your own').fill(s.name);
    await d.getByRole('button', { name: s.kind === 'build' ? 'Building' : 'Quitting' }).click();
  }
  if (s.weeklyTarget || s.alias !== undefined || s.startAt) await d.getByRole('button', { name: 'More options' }).click();
  if (s.weeklyTarget) {
    await d.getByRole('button', { name: 'Some days a week' }).click();
    await d.getByRole('button', { name: `${s.weeklyTarget}× a week` }).click();
  }
  if (s.alias !== undefined) {
    await d.getByLabel(/Private name/).check();
    await d.getByLabel('Shown as').fill(s.alias);
  }
  if (s.startAt) {
    await d.getByRole('button', { name: 'Earlier' }).click();
    await d.getByLabel('Date and time').fill(local(s.startAt));
    if (s.backfill === false) await d.getByLabel('Count past days as checked in').uncheck();
  }
  await d.locator('form button.btn-ink').click();
  await page.waitForURL(/\/s\//);
}

/** Records a slip from the streak's screen. Returns what the app said: the pet sheet or the toast. */
export async function slipAt(page: Page, at: Date, note?: string): Promise<string> {
  await page.locator('.btn-block', { hasText: /I slipped|I missed it|Start again/ }).last().click();
  const d = sheet(page);
  await d.getByLabel('When').fill(local(at));
  if (note) await d.getByLabel(/What happened/).fill(note);
  await d.getByRole('button', { name: 'Start again' }).click();
  // A pet that had hatched is lost, and that has its own sheet. Otherwise a toast says "Back on."
  const lost = page.getByRole('button', { name: 'Meet the next egg' });
  const toast = page.locator('.toast', { hasText: 'Back on.' }).first();
  await expect(lost.or(toast)).toBeVisible();
  if (await lost.isVisible()) {
    const said = await sheet(page).innerText();
    await lost.click();
    return said;
  }
  return toast.innerText();
}

export async function openMenu(page: Page) {
  await page.getByRole('button', { name: 'More actions' }).click();
  return sheet(page);
}

export async function tapPin(page: Page, pin: string) {
  const pad = page.locator('.pinpad');
  for (const digit of pin) await pad.getByRole('button', { name: digit, exact: true }).click();
}

/** Fails the test on any uncaught error or console error. */
export function failOnErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return () => expect(errors, 'console errors').toEqual([]);
}
