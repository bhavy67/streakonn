# StreakOnn: backlog

Everything considered and deliberately left out of v1. Pick from here when planning v1.1 and v2. Add new ideas here instead of into the code.

## Privacy
Done in v1.1: 4-digit PIN app lock (web), private names with an alias.
- Biometric unlock on Android via a Capacitor plugin, alongside the PIN.
- Neutral app icon and title option, so the home screen never reveals what is tracked.
- Hide streak content in the Android recent-apps switcher (`FLAG_SECURE`).
- Notifications that never mention the habit name.

## Reminders
- Daily check-in reminder at a chosen time, Android app only, via Capacitor local notifications (no server needed). Candidate for v1.1.
- Web reminders are not reliable without a push server; revisit only if a backend is ever added.

## Habit model
Done in v1.1: weekly targets with rest days, pause, archive.
- Counts and amounts ("read 20 pages", "8 glasses of water").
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
Done in v1.1: milestone share card, generated on device.
- Android: share the card through the Capacitor Share plugin (Web Share with files isn't available in every WebView).
- A 9:16 story-sized variant if people ask for it.
