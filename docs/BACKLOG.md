# StreakOnn: backlog

Everything considered and deliberately left out of v1. Pick from here when planning v1.1 and v2. Add new ideas here instead of into the code.

## Pets
Done in v0.3: a pet for every 21 days of a streak, four species, Meadow, release and loss moments, share card with the pet, unique names.
- "Gentle pets" setting: a slip puts the pet to sleep instead of losing it. Add only if testers find the loss too hard.
Done in v0.4.1: a hatching moment on day 1 of each chapter.
- More species, and accessories for released pets, if people ask.
- Chapter length as a setting (21 is a pet's growing time, not the time a habit takes: the research median is 66 days).
- Health Connect (Android build): auto check-in for build habits from exercise sessions or steps, reading only those two data types.

## Privacy
Done in v1.1: 4-digit PIN app lock (web), private names with an alias.
- Biometric unlock on Android via a Capacitor plugin, alongside the PIN.
- Neutral app icon and title option, so the home screen never reveals what is tracked.
- Hide streak content in the Android recent-apps switcher (`FLAG_SECURE`).

## Reminders
Done in v1.1 (logic and settings; delivered once the Android app ships): daily check-in reminder and milestone notifications via Capacitor local notifications.
- Test on real Android phones: exact alarms, battery optimisation, reboot (the plugin reschedules on boot; confirm).
- Per-streak reminder times (gym in the morning, reading at night), if testers ask.
- Web reminders are not reliable without a push server; revisit only if a backend is ever added.

## Habit model
Done in v1.1: weekly targets with rest days, pause, archive.
Done in v0.4: counts and amounts ("read 20 pages", "8 glasses of water").
- Amounts: unit-aware weekly totals and a chart of the amount per day.
- Categories or tags.

## Insight
Done in v1.1: slip patterns (weekday, time of day, words in notes), year grid, totals across streaks.
- Compare months: check-in rate this month against last.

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
- Android export via Capacitor Filesystem/Share plugins (web download doesn't work in the WebView).

## Sharing
Done in v1.1: milestone share card, generated on device.
- Android: share the card through the Capacitor Share plugin (Web Share with files isn't available in every WebView).
- A 9:16 story-sized variant if people ask for it.
