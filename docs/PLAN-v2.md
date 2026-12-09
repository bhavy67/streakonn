# StreakOnn v2: pets, and a much simpler app

Status: phases 1 to 5 built. Owner: Bhavy Ladani.

## 1. Thesis

**One pet per habit. Keep it going for 21 days and it is released, healthy. Slip before that and it is lost.**

It stays what it is underneath: a private streak tracker for things you quit and things you build, with no account and no server. The pet is the face of the streak, not a second system.

## 2. What the market looks like

| App | What it is | What to learn | What to avoid |
|---|---|---|---|
| Streaks, HabitKit | One tap, a grid or circles, nothing else | Speed. The best tracker takes less time than the habit | No personality, so nothing pulls you back |
| Loop Habit Tracker | Offline, free, "habit strength" score | A missed day shouldn't erase everything; local-first is a real selling point | Plain, Android only |
| Habitify | Cross-device, timers, auto-logging from health data | Auto-complete from health data; an "off mode" for holidays | Complexity |
| Way of Life | Yes / no / skip grid with trends | A "skip" that isn't a failure | Red and green judgement |
| Finch | One bird for all your habits, mood, journaling | Warmth, tiny goals, a pet people actually love | One pet for everything; no stakes; busy UI; "feels like performing wellness" |
| Habitica | Habits as an RPG with consequences, parties | Stakes change behaviour | Account, social, a lot of game to learn |
| Forest | A tree grows while you focus, dies if you leave | Loss aversion is strong and simple | Reviewers call it guilt-driven; it is one mechanic only |

**Where StreakOnn can sit that nobody does:** a pet *per habit* with real stakes, quit and build in one model, no account, honest history. Finch is gentle and shared; Habitica has stakes but is a whole game; Streaks and Loop are bare.

## 3. The pet rules

All of this is derived from the run. Nothing new is counted or stored per day (principle 4 of the spec).

- A pet lives for one **chapter** of 21 days of the run (elapsed 24-hour periods, paused time left out).
- It starts as an egg, hatches on day 1, and grows a little every day (size by day, new features at the stage steps below).
- **Day 21 reached: the pet is released, healthy.** It goes to the Meadow and stays there. If the run goes on, the next chapter starts with a new egg. A streak of 50 days has two released pets and a third growing.
- **A slip ends the run and the pet that is growing at that moment is lost.** Released pets are never touched. The streak history is never touched.
- **Pause and archive:** the pet sleeps. No growth, no loss.
- **Rest days** (weekly targets) do not hurt the pet.
- **Forgot to check in** (build habits): nothing breaks, as today. The pet just looks hungry until you check in. A slip is always something you say yourself.
- Stages: Egg (day 0), Hatchling (1 to 6), Young (7 to 13), Grown-up (14 to 20), Released (21).

Pet identity is derived too: the species is stored on the habit (chosen when creating it, default picked from the habit id), names come from a fixed list by chapter, and the user can rename the current pet. Existing streaks get pets with no migration: a 30-day run is already one released pet and a pet on day 9.

### Two honest notes

1. **21 days does not form a habit.** The study behind it (Lally et al., 2009) found a median of 66 days, with a range of 18 to 254. So the app never says "habit formed". 21 days is the pet's growing time. Wording: "Pip is all grown", not "habit built".
2. **Loss aversion works, and it also hurts.** Forest-style loss drives people back, and a relapse on something like smoking or porn is not a moment for a harsh message. So the loss is shown tenderly (no red, no "dead", no "failed"), it only ever touches the pet, a new egg is one tap away, and the slip flow stays the same. If testers find it too hard, a "Gentle pets" setting (the pet goes to sleep instead of being lost) is a one-line change in the pet logic. Default: lost, as designed.

## 4. Simplicity audit of v1.1

Found by reading the screens and the new-streak flow:

1. **Creating a streak asks six things** before Start: kind, quick pick, name, private name, started, then Start. Most people need one: what is it called.
2. **The Home card carries too much:** name, label, a ticking `d hh:mm:ss` counter, day dots, a weekly counter and two buttons. The ticking seconds are noise on the list.
3. **Too many concepts in the first week:** pause, archive, weekly target, rest day, private name, PIN, reminders. All good features, but they should appear when needed, not at the start.
4. **No personality or reason to open it** beyond the counter.
5. **Words:** "I slipped" / "Missed" / "Rest day" / "Archive" / "Run" are all ok, but the vocabulary should be one set, in one voice.

## 5. What changes

**Create in two taps.** Pick a pet or type a name; the kind is inferred from the quick pick (a toggle only for a custom name); Start. Private name, earlier start, weekly target and reminders sit behind "More options".

**Home becomes pet-first.** Each card: the pet, the name, "Day 9 of 21", one big button for today. The full counter lives on the detail screen.

**Detail screen:** the pet large, its growth path (21 small steps), then the existing history, calendar and patterns below.

**Meadow (new screen):** released pets in a calm field, lost pets as quiet stars. One count each.

**Moments:** hatching on day 1, a small growth cue each day, a release scene at day 21 (with the share card), and a gentle loss scene.

**Voice:** short, warm, plain. Write it down once in `docs/DESIGN.md` and run every string through it.

**Look:** keep the current neutral canvas and the lime signal. Pets are flat, soft shapes with 2 to 3 tints each, no gradients, no glows, readable in light and dark. Species at launch: four original characters (a round chick, a sleepy frog, a soft cat-like mochi, a leaf sprout).

## 6. What to add, from the market

| Idea | From | Decision |
|---|---|---|
| Auto-complete from workouts and steps | Streaks, Habitify | Yes, in the Android build (Health Connect, on device) |
| Home screen widget | HabitKit, Streaks | Yes, in the Android build |
| A forgiving "strength" score next to the streak | Loop | Maybe later. The pet already softens the story |
| A quick note on a check-in | Finch, Daylio | Small, after the pets |
| Holiday mode | Habitify | Already have it (pause) |
| Streak repair with a currency | Finch, Duolingo | No. It fights the honest-history principle and the pet stakes |
| Friends, parties | Habitica, HabitShare | No. It needs a server |
| Counts and amounts | Habitify | Backlog, after v2 |

## 7. Phases

| # | Phase | Output |
|---|---|---|
| 1 | Pet logic | `src/domain/pets.ts` with tests, species on the habit, backup schema v3 |
| 2 | Pet art | SVG components: 4 species, 5 stages, moods (happy, hungry, asleep, lost) |
| 3 | Home, detail and create flow rebuilt around the pet | New cards, two-tap create, "More options" |
| 4 | Meadow, release and loss moments, share card with the pet | New screen and scenes |
| 5 | Voice pass and design doc update | Every string; `DESIGN.md` voice section; e2e tests updated |
| 6 | Release | Version 0.3.0, checked at 320 and 390 px, light and dark, deployed |

Each phase is checked and pushed on its own. The app is shippable after every phase.

## 8. Open questions

- Pet names: a list of 60, stored once given so they never change, never repeated across your pets (a number is added past 60), and editable.
- Should a chapter be longer later (for example 66 days) once users ask? The length is one constant.
- "Gentle pets" setting: add now or only if testers ask? Default: only if asked.
