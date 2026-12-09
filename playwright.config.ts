import { defineConfig, devices } from '@playwright/test';

/*
 * Smoke tests of the main flows against a production build.
 * Run with `npm run e2e`. First time on a new machine: `npx playwright install chromium`.
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  timeout: 60_000,
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'off',
    ...devices['Pixel 7'],
  },
  projects: [{ name: 'phone', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false, // always test a fresh build, never a stale server
    timeout: 120_000,
  },
});
