# StreakOnn

Streak tracker for the things you're quitting and the things you're building. Live counters that run from the moment you started (or a date in the past), a daily yes/no check-in, and a history that a slip never wipes out.

Local-first: no account, no backend. Your data stays on your device.

Status: v1 in build.

![Design preview](docs/design-preview.png)

See:
- [`docs/SPEC.md`](docs/SPEC.md): v1 scope, data model, behaviour
- [`docs/DESIGN.md`](docs/DESIGN.md): visual identity and design language
- [`docs/BACKLOG.md`](docs/BACKLOG.md): ideas kept for later
- [`docs/design-preview.html`](docs/design-preview.html): static mock of the key screens

## Development

```bash
npm install        # also enables the repo's git hooks
npm run dev        # http://localhost:5173
npm test           # domain and data tests (Vitest)
npm run e2e        # smoke tests of the main flows in a phone-sized browser (Playwright)
npm run build      # typecheck + production build with service worker
npm run size       # fails if the first download is over 150 KB gzipped (after a build)
npm run android:debug  # website + debug APK, needs the Android SDK and Node 24 (docs/ANDROID.md)
```

Stack: React, TypeScript, Vite, Dexie (IndexedDB), zod (backup validation), date-fns, vite-plugin-pwa.

```
src/
  domain/    pure streak and time logic, unit tested
  data/      IndexedDB schema, actions, backup export/import
  hooks/     shared clock, live queries, theme
  ui/        shared components (Counter, Sheet, DayDots, toasts)
  screens/   Home, StreakDetail, Settings, Welcome, sheets
  styles/    tokens, base, components, screens
```

## Platforms
- Web: installable, offline-capable PWA
- Android: the same app wrapped with Capacitor (`app.streakonn`), built from the `android/` folder. See `docs/ANDROID.md`.
- Google Play: listing copy, form answers and the release steps are in `docs/PLAY-LISTING.md`. The privacy policy is the static page `public/privacy/index.html`, served at `/privacy`.

First run of `npm run e2e` on a new machine: `npx playwright install chromium`. The suite builds the app and serves it on port 4173.
