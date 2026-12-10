# StreakOnn: v1 product spec

Status: v1 in build. Owner: Bhavy Ladani.

## 1. What it is

A streak tracker for things you are quitting (sugar, porn, smoking) and things you are building (gym, reading, waking early). Each streak is a live counter that runs from the moment you started, can be started from a date in the past, and can be kept honest with a daily yes/no check-in.

No account, no backend. Everything stays on the device.

**Positioning line:** "Keep it on." **Store title:** "StreakOnn: Streak & Day Counter".

## 2. Principles

1. **One model for every habit.** Quit and build habits behave the same; only the wording differs.
2. **History is never deleted by a slip.** A slip ends a run and starts the next one. Best streak, total days and past runs stay.
3. **No shame.** Neutral colours and kind words on slips. No red, no "failed".
4. **Time is derived, never counted.** The app stores when a run started; everything on screen is calculated from that and the current time. Closing the app for a week changes nothing.
5. **The user's data is precious.** Losing a 200-day streak is the worst bug this app can have. Storage, backup and import get the same care as features.

## 3. Concepts and data model

```ts
type HabitKind = 'quit' | 'build';           // affects wording only

interface Habit {
  id: string;                // uuid
  name: string;              // "Sugar", "Gym"
  kind: HabitKind;
  createdAt: string;         // ISO instant
  order: number;             // position on home screen
  weeklyTarget?: number;     // build only: 1–6 times a week; absent = every day
  goal?: { amount: number; unit: string }; // build only: whole 1–10000 and a unit of up to 16 characters; absent = yes or no
  archivedAt?: string;       // archived: hidden from Home and paused
  private?: boolean;         // show alias (or "Private") on Home and in notifications
  alias?: string;
  pet?: 'chick' | 'frog' | 'mochi' | 'sprout' | 'bunny' | 'bear' | 'turtle' | 'penguin';  // companion species; absent = picked from the id, always one of the first four
}

interface Run {                // one unbroken stretch
  id: string;
  habitId: string;
  startAt: string;           // ISO instant, may be in the past
  endAt: string | null;      // null = the active run
  note?: string;             // optional, written when the run ended ("stress at work")
  pauses?: { start: string; end: string | null }[];  // time that doesn't count
  petNames?: Record<string, string>;  // names given to pets of this run, by chapter
}

interface CheckIn {            // one per habit per local calendar day
  habitId: string;
  date: string;              // 'YYYY-MM-DD' in the device's local time zone
  status: 'done' | 'rest';   // "rest" = planned day off (weekly targets); a "no" is a slip (ends the run)
  at: string;                // ISO instant it was recorded
}
```

Invariants:
- A habit has exactly one active run (`endAt === null`).
- Runs of a habit never overlap. A new run starts at the exact instant the previous one ended.
- `startAt` is never in the future.

### Derived values (all pure functions in `src/domain/`)

| Value | Definition |
|---|---|
| Current streak | `now − activeRun.startAt − paused time`, shown as `12d 04:31:09` and as "12 days" |
| Best streak | Longest run of the habit, the active one included |
| Total time kept | Sum of all run durations |
| Attempts | Number of runs |
| Check-in rate | Days checked "done" ÷ calendar days since the habit's first run started, leaving out rest and paused days |

"Days" in the live counter are elapsed 24-hour periods (real time). Calendar views use local calendar dates. These differ across daylight-saving changes and that is intended: the counter measures time, the calendar measures days.

## 4. Behaviour

### 4.1 Create a streak
- Name (required, max 40 characters). Quick picks: Sugar, Porn, Smoking, Alcohol, Social media (quit); Gym, Reading, Wake up early, Meditation, Walk (build). Picking one sets the name and kind; both are editable.
- Kind: "Quitting something" / "Building something".
- Start: **Now** (default) or **Earlier** with a date and time picker (time defaults to 00:00 of the picked date; can't pick the future).
- If started earlier: "Count past days as checked in" (default on). Creates `done` check-ins for every past calendar day of the run.

### 4.2 Daily check-in
- Each streak shows today's question until answered:
  - quit: "Stayed off it today?" with **Yes** / **I slipped**
  - build: "Did it today?" with **Done** / **Missed**
- **Yes / Done** stores a check-in for today. It can be undone the same day.
- **I slipped / Missed** opens the slip flow (4.3).
- Unanswered days do nothing. The streak is never broken automatically: there is no server or reliable background job to do it, and silently breaking a streak is the fastest way to lose trust.
- Past days since the active run started can be toggled between done and blank from the calendar. A past slip is recorded through the slip flow with an earlier time, not from the calendar.

### 4.3 Slip
1. "Start again from now?" with a time field defaulting to now; can be moved earlier, but not before the active run's start.
2. Optional one-line note: "What happened?" (placeholder, not required).
3. Confirm: active run gets `endAt = T`, a new run starts at `T`. Check-ins after `T` stay and belong to the new run.
4. Screen shows the result kindly: "Back on. Your best is still 47 days."

### 4.4 Edit and delete
- Rename, change kind, reorder.
- Edit the active run's start time (fix a wrong date). Must stay after the previous run's end and not in the future.
- Delete a habit: a two-step confirm dialog naming the habit; deletes its runs and check-ins permanently. (Archive is in the backlog.)

### 4.5 Milestones
1, 3, 7, 14, 21, 30, 60, 90, 180, 365 days, then every 365. Shown once per run when crossed: on screen if the app is open, otherwise on next open. Quiet acknowledgement (see DESIGN.md), no confetti.

### 4.6 Weekly targets and rest days (v1.1)
- Build habits can be "Every day" (default) or "Some days a week" with a target of 1–6.
- With a target, today's buttons are **Done** / **Rest day**. A rest day is stored as a `rest` check-in and can be undone. Slipping is still possible from the streak screen ("Start again").
- Cards show "2 of 4 this week" (ISO weeks, Monday to Sunday).
- The streak is never broken automatically. After a finished week that fell short of the target, the card asks once: "Last week: 2 of 4. Keep the streak going?" with **Keep going** (remembered per run and week) or **Start again**, which records a slip at the start of the following Monday with the note "2 of 4 that week".
- Only the last finished week is reviewed. A week the run started in the middle of, or one with a pause in it, is never called short.
- Calendar taps cycle blank → done → rest → blank.

### 4.7 Pause and archive (v1.1)
- **Pause** (illness, travel) stops the clock without ending the run: paused time is left out of the current streak, best, total and milestones. While paused, the card says "Paused since …" with **Resume**, and slips are not possible. Paused days show as a dash in the calendar.
- A start-time edit has to stay before the run's first pause.
- **Archive** hides a streak from Home and pauses it. Archived streaks are listed under a folded "Archived" line at the bottom of Home. **Restore** puts it back at the bottom of Home and resumes the pause archiving started (a pause from before archiving stays).

### 4.8 Privacy (v1.1)
- **Private name**: a streak can show an alias (or "Private") on Home, in the archived list and in milestone notifications. The real name shows only on the streak's own screen and in the edit form.
- **App lock**: an optional 4-digit PIN asked for when the app opens and when it comes back from the background after a chosen time (at once, 1 minute, 5 minutes). Setting a PIN asks twice; changing or turning it off asks for the current one.
- The PIN is stored only as a salted PBKDF2-SHA256 hash (200,000 iterations) in localStorage, so the lock screen shows before any data loads. Five wrong tries in a row wait 30 seconds.
- A forgotten PIN can't be recovered: "Forgot your PIN?" offers to erase all data on the device, after which a backup can be imported.
- Settings says it plainly: the lock keeps the app closed to someone holding the phone; it does not encrypt the data.

### 4.9 Share a card (v1.1)
- From the streak menu ("Share a card", once the streak is a day old) or the **Share** button on a milestone toast.
- A 1080×1350 PNG drawn on a canvas on the device: wordmark, the day count, "days. Still on.", the start date and the app's address. Dark or light.
- The name is optional: off by default for quitting streaks, on for building ones, and always off for private streaks.
- **Share** uses the system share sheet where the browser can share files; **Save image** always works. Nothing is uploaded.
- The canvas code is lazy-loaded with the sheet.

### 4.10 Insights (v1.1)
A screen reached from Home's top bar, plus a section on each streak's screen.
- **Totals**: days kept (all runs of all streaks, paused time left out), streaks running, check-ins; longest running streak and best ever, each linking to its streak.
- **The last year**: one grid per running streak, a column per week (Monday first), newest on the right, using the same day states as the calendar. Scrolls sideways on phones, starting at today.
- **When slips happen**: slips by weekday and by time of day (night 0–6, morning 6–12, afternoon 12–18, evening 18–24, local time), with a sentence naming the weekday or time only when one clearly leads ("Most slips happen on Fridays in the evening."). Words that appear in two or more slip notes are listed. Shown after 3 slips; filterable by streak.
- Wording stays neutral: patterns, not blame.

### 4.11 Reminders (v1.1, Android app)
- Two switches in Settings: **Daily check-in** at a chosen time (default 21:00), and **Milestones**. Both off by default; the phone's permission is asked the first time one is switched on.
- Delivered as local notifications through Capacitor in the Android app. Nothing is sent from a server. On the website the section only explains that reminders come with the Android app: the web can't fire a notification at a set time without a push server (Notification Triggers never shipped), and StreakOnn has no server.
- The plan is a pure function (`src/domain/reminders.ts`), re-run on every data or settings change, which cancels and replaces everything scheduled:
  - Check-in reminders for the next 14 days at the chosen time. Today's is skipped once every running streak has an answer (done or rest). The text never names a streak: "2 streaks are waiting for today's answer."
  - One notification per running streak at the exact moment it crosses its next milestone, titled "30 days. Still on." with the name shown on Home (so private streaks stay private).
  - Paused and archived streaks get none.
- Tapping a notification opens Home (check-in) or the streak (milestone).
- If the app isn't opened for 14 days, check-in reminders stop. That's deliberate: no endless nagging of someone who has stopped using the app.

### 4.12 Data, backup and import
- Storage: IndexedDB via Dexie, database `streakonn`, versioned schema with migrations.
- Ask `navigator.storage.persist()` after the first streak is created (so the browser does not evict data).
- **Export**: downloads `streakonn-backup-YYYY-MM-DD.json` with `{ app: 'streakonn', schemaVersion, exportedAt, habits, runs, checkIns }`. `schemaVersion` 2 added the v1.1 fields; all are optional, so version 1 files still import.
- **Import**: validates the file (zod), shows what it contains ("3 streaks, 412 check-ins"), then replaces all current data after confirmation. Merge is in the backlog.
- **Backup nudge**: once the oldest streak is a week old and there has been no export in 30 days, a dismissible line on Home: "Last backup: never. Export a copy." "Later" snoozes 30 days. (Waiting a week avoids nagging brand-new users.)
- Android: `<a download>` doesn't save files inside the Capacitor WebView, so in the app an export opens the system share sheet on the file (Filesystem and Share plugins). Import through the file input works. See `docs/ANDROID.md`.
- **Erase all data**: in Settings, two-step confirm.

### 4.13 Settings
Theme (System / Light / Dark), Privacy (app lock, lock delay), Reminders (Android app), Export, Import, Erase all data, About (version, "Your data never leaves this device", privacy policy link).

## 5. Screens

1. **Welcome** (first run only): one screen. Title, the line "Nothing leaves your device", button "Start your first streak".
2. **Home**: list of streak cards. Each card: name, live counter, ON indicator, last 7 days as dots, today's check-in buttons. Empty state invites the first streak. Floating "New streak" action (mobile: bottom-right; desktop: top bar).
3. **Streak detail**: big counter, today's check-in, stats row (current, best, total, attempts), calendar (month grid, swipe between months), past runs list with notes, "I slipped" action, edit menu.
4. **New / edit streak**: bottom sheet on mobile, dialog on desktop.
5. **Slip flow**: sheet with time, note, confirm.
6. **Settings**.

## 6. Platforms and release

- **Web first** as an installable offline PWA (service worker precaches the app shell; works with no network after first load). Hosted on Vercel.
- **Android** by wrapping the same build with Capacitor, published on Google Play.
- iOS: not planned for v1; the PWA works on iPhone via "Add to Home Screen".

Release plan:
1. Build v1 web. Share the link with a few friends for a quick round of fixes (about a week).
2. Capacitor Android build. Google Play requires new personal developer accounts to run a **closed test with at least 12 testers opted in continuously for 14 days** before applying for production. Use your friends as these testers so the two test rounds become one.
3. Production release on Play.

Play Store checklist (when we get there): developer account fee, privacy policy URL (states that the app collects no data), Data safety form ("no data collected"), app icon 512px, feature graphic 1024x500, phone screenshots, content rating questionnaire. Porn as a quick-pick label may affect the content rating; consider "Adult content" as the visible quick-pick label.

## 7. Non-functional requirements

- Works offline after the first load. No network calls with user data, ever.
- Initial JS under 150 KB gzipped, checked by `npm run size` after a build (129 KB at v0.5.2). The streak screen, the new and slip sheets, Settings, Insights, the Meadow and the share card load as their own chunks. Keep date-fns to the small helpers: its `format` and `parse` are replaced by `src/domain/format-date.ts` and a one-line parser. Home interactive under 2 s on a mid-range Android phone.
- Counter ticks once per second, aligned to the second boundary; ticking stops when the tab is hidden and re-syncs on `visibilitychange`.
- Accessibility: WCAG AA contrast; counters expose a readable label ("12 days, 4 hours") but are not `aria-live` (a ticking live region is noise); full keyboard use; `prefers-reduced-motion` respected.
- Layout works from 320 px wide to desktop, light and dark, no horizontal scroll.

## 8. Technical approach

| Concern | Choice | Why |
|---|---|---|
| UI | React + TypeScript + Vite | Known stack, fast builds, Capacitor-friendly |
| Routing | React Router | Three or four routes; nothing heavier needed |
| Storage | Dexie (IndexedDB) + `dexie-react-hooks` | Async, durable, larger quota than localStorage, live queries re-render on change |
| Validation | zod | Import files are untrusted input |
| Dates | date-fns | Tree-shakeable, local calendar maths |
| PWA | vite-plugin-pwa | Manifest + service worker with precache |
| Styling | Plain CSS split into tokens / base / components / screens, with custom properties | No runtime cost; themes are a token swap; small enough that modules add only boilerplate |
| Tests | Vitest for `src/domain/` and `src/data/`; Playwright smoke tests of the main flows (`npm run e2e`) | The time logic is where bugs hide; the smoke tests catch flows breaking each other. No CI by choice |
| Android | Capacitor | Same codebase; native local notifications later |

```
src/
  domain/     pure logic: runs, streak maths, milestones, dates (+ tests)
  data/       Dexie schema, repositories, backup import/export
  ui/         shared components (Counter, Sheet, DayDots, Calendar)
  screens/    Home, StreakDetail, Settings, Welcome
  styles/     tokens.css, global.css
```

## 9. Out of scope for v1

See `BACKLOG.md`. Notably: reminders, sync, counts and amounts, widgets, merge import.

## 10. Decisions log

- Build habits with rest days break the streak on "Missed" in v1; weekly targets and rest days are in the backlog. (Confirmed.)
- The quick pick is labelled "Porn". Check the Play content rating questionnaire before release.
- Milestones are recorded silently the first time a run is seen, so back-dated streaks and imports don't fire a burst of old milestones.
- A slip day shows the slip marker in the calendar even if it was checked in.
- Settings (with the zod validator) is lazy-loaded to keep the initial bundle under budget.
- v1.1: archive is "pause and hide", not "end the run", so restoring continues the streak. If the user wants a fresh start after restoring, that's a slip.
- v1.1: the app lock is a screen lock, not encryption. Encrypting IndexedDB with a key derived from a 4-digit PIN would add little (10,000 possible PINs) and risk data loss.
- v1.1: a short week is never treated as a slip automatically; the user decides, in line with principle 4.2.

## Pets (v2)

Every 21 counted days of a run is one pet: released if it gets there, lost if the run ends first. All derived from runs, nothing counted. Rules, wording and phases are in `docs/PLAN-v2.md`; the logic is `src/domain/pets.ts`. Backup schema is 3; older files still import.

## Counts and amounts (v0.4)

A build habit can have a daily goal, such as 20 pages or 8 glasses. Quit habits cannot.

- A check-in gets an optional `amount`, and its status can now be `partial`. `done` means the goal was reached. `partial` means something was logged but the day is still open.
- A partial day is not a check-in. It does not count toward weekly targets, totals or the check-in rate, and the pet stays hungry until the goal is reached.
- The "+" button adds a step: 1 for goals up to 12, 5 up to 60, 10 up to 300, 50 up to 1000, 500 above. Tapping the amount opens a sheet to type an exact number or say the goal is reached.
- Tapping "Done" on a day of a goal habit sets the amount to the goal. Changing the goal re-judges only today. Past days keep what was logged. Removing the goal turns partial days into blank days.
- The calendar shows a partial day as a ring with a smaller dot. Tapping it marks the day done.
- Backup schema version 4. Older files import unchanged.

### Hatching moment (v0.4.1)

An egg hatches one day into each chapter: day 1 of a new streak, and day 1 after every release. A sheet says "{name} has hatched." once, tracked by the `hatchSeen:<runId>` meta key. A streak first seen already hatched (backdated, or from an imported backup) says nothing, so a new streak never opens with a sheet. The hatching sheet stands in for the day-1 milestone toast, so the two never stack.

### Gentle pets (v0.5)

A global setting, off by default (Settings, Pets: "Pet is lost" or "Gentle"). It changes only what a slip does to the pet. The streak still starts again.

- In gentle mode a slip puts the growing pet to sleep. The ended run is marked `petKept`, and the new run starts with `petCarry`, the milliseconds of growth the pet had, and the pet's name in `petNames["1"]`. The pet's clock is the run's counted time plus `petCarry`, so it carries on from the same day and is released after 21 days of growth in all.
- A slip before the egg hatched keeps nothing and loses nothing.
- Nothing is rewritten when the setting changes. Each slip is decided when it happens, so pets already lost stay lost and pets already put to sleep stay kept.
- The slip sheet says "{name} will sleep, and carry on from day N of 21." and afterwards a toast says "{name} slept through it." There is no loss sheet.
- Backup schema version 5. Older files still import.

### More species (v0.5.1)

Eight species can be picked: chick, frog, mochi, sprout, bunny, bear, turtle, penguin. A new streak starts on a random one. A habit with no stored species, which only older data has, still gets one of the first four from its id, so adding species never changes a pet that already exists.
