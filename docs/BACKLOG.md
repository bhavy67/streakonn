# StreakOnn: backlog

Everything considered and deliberately left out of v1. Pick from here when planning v1.1 and v2. Add new ideas here instead of into the code.

## Privacy (planned for v2)
- PIN or biometric lock for the whole app (Android: biometric via Capacitor plugin; web: PIN, hashed with Web Crypto).
- Private names: a habit can show as "Private" or a user-chosen alias on Home, with the real name only on the detail screen after unlock.
- Neutral app icon and title option, so the home screen never reveals what is tracked.
- Hide streak content in the Android recent-apps switcher (`FLAG_SECURE`).
- Notifications that never mention the habit name.

## Reminders
- Daily check-in reminder at a chosen time, Android app only, via Capacitor local notifications (no server needed). Candidate for v1.1.
- Web reminders are not reliable without a push server; revisit only if a backend is ever added.

## Habit model
- Weekly targets and rest days (gym 4x a week) so a planned rest day doesn't break a build streak.
- Counts and amounts ("read 20 pages", "8 glasses of water").
- Archive a habit instead of deleting it; restore later.
- Pause a streak (illness, travel) without ending the run.
- Categories or tags.

## Insight
- Slip notes summary: common triggers, time of day, day of week.
- Year view heatmap per habit.
- Longest streaks across all habits; "total days kept" across everything.

## Data
- Import with merge (today import replaces everything).
- Automatic backup to a user-chosen file or folder (File System Access API on desktop; Android share sheet / Storage Access Framework).
- Optional encrypted sync between devices (would need a backend or a user-owned storage like Google Drive); only if users ask.

## Platform
- Home screen widgets (Android) showing a live counter.
- iOS native app (Capacitor) if there's demand beyond the PWA.
- Haptics on check-in and milestones (Android).
- Localisation (Hindi first).

## Engineering
- Playwright smoke test of the main flows (create, back-date, check in, slip, export/import) once the UI settles.
- Android export via Capacitor Filesystem/Share plugins (web download doesn't work in the WebView).

## Sharing
- Share a milestone card as an image ("90 days. Still on."), designed in the app's visual language, generated on device.
