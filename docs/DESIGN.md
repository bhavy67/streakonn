# StreakOnn: design language

Status: proposal for review.

## 1. The idea: the ON light

A streak is a light that is on. While you hold, it stays lit. A slip doesn't smash anything; the light switches off for a moment and you switch it back on.

Everything follows from that:
- **Signature element:** a small lit dot, the ON indicator, next to every running streak. It is the only place the signal colour lives by default.
- **Voice:** "You're on." / "Day 12. Still on." / "Back on." The double n in the name is the brand's one bit of play; the rest is calm. Full rules in section 7.
- **Not fire.** Streak apps (Duolingo, Snapchat) own the orange flame. A power/LED light is ours, and it carries no shame: lights go off and on all the time.

## 2. Colour

Neutral, warm greys plus one signal colour. No green-good / red-bad: a slip is shown in neutral ink.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#F7F7F4` | `#0D0D0C` | App background |
| `--surface` | `#FFFFFF` | `#171716` | Cards, sheets |
| `--surface-2` | `#EFEFEA` | `#21211F` | Pressed states, inputs, calendar blanks |
| `--border` | `#E2E2DC` | `#2C2C29` | Hairlines |
| `--ink` | `#111110` | `#F2F2EE` | Primary text, counters |
| `--ink-2` | `#55554F` | `#AAAAA3` | Secondary text |
| `--ink-3` | `#8A8A83` | `#76766F` | Labels, units ("d", "h") |
| `--signal` | `#C6F135` | `#C6F135` | ON fill: primary button, today's done state |
| `--on-signal` | `#111110` | `#111110` | Text on signal fill (about 16:1) |
| `--signal-dot` | `#5A8F00` | `#C6F135` | The ON dot (light theme needs a darker lime for 3:1 against white) |
| `--danger` | `#C2410C` | `#F0703A` | Only inside "Delete" and "Erase all data" confirmations |

Rules:
- Signal colour appears at most once or twice per screen: the ON dots and one primary action.
- Text is never set in lime on a light background (fails contrast).
- Dark mode is a first-class theme, not an inversion: people open this app late at night.

## 3. Typography

- **Geist** for the interface, **Geist Mono** for every number (counters, stats, dates). Both SIL Open Font License, self-hosted so they work offline.
- Numbers use tabular figures so the ticking counter never shifts sideways.
- Counter units are smaller and lighter than digits: **12**d **04**:**31**:**09** with `d`, `:` in `--ink-3`.

| Role | Size / line height | Weight | Tracking |
|---|---|---|---|
| Counter XL (detail) | `clamp(48px, 14vw, 88px)` / 1 | Mono 500 | -0.04em |
| Counter M (card) | 28px / 1 | Mono 500 | -0.03em |
| Title | 22px / 1.2 | 600 | -0.02em |
| Body | 16px / 1.45 | 400 | -0.005em |
| Label | 12px / 1.2 | Mono 500, uppercase | 0.08em |

## 4. Shape, space, layout

- Radius: cards 20px, buttons and inputs 14px, pills full.
- Spacing on a 4px grid; card padding 20px; screen gutter 16px (mobile), 24px (desktop).
- Hairlines (1px `--border`) instead of shadows. One soft shadow only for sheets.
- Mobile: single column, primary actions in thumb reach (bottom). Respect safe areas (`env(safe-area-inset-*)`).
- Desktop (840px and up): Home as a 2-column grid, detail centred at 560px max width.

## 5. Key components

- **StreakCard**: name + ON dot, counter M, 7 day-dots, today's check-in as two buttons (Yes / I slipped). Answered state collapses to a single line "Checked in today" with Undo.
- **Counter**: days, hours, minutes, seconds. Under 1 day shows `04:31:09`; over a year shows `1y 12d 04:31`.
- **DayDots / Calendar**: done = filled `--ink` dot; today = ring; blank = `--surface-2` dot; the day a run ended = a short diagonal stroke. No colour coding of failure.
- **Sheet**: bottom sheet on mobile, centred dialog on desktop.
- **Stats row**: four numbers in Geist Mono with mono labels: CURRENT, BEST, TOTAL, ATTEMPTS.

## 6. Motion

- Seconds: digits cross-fade (120 ms). Minutes and above: vertical roll (300 ms), like a mechanical counter.
- Check-in: the ON dot brightens once (200 ms).
- Milestone: the ON dot's ring expands and fades twice; a card reads "30 days. Still on." No confetti, no sound.
- Slip: counter rolls back to zero over 600 ms; nothing shakes or turns red.
- `prefers-reduced-motion`: all of the above become instant changes.

## 7. Icon and wordmark

- **App icon:** a rounded square in `--ink` with one lime ON dot slightly above centre, inside a thin ring. Legible at 48px, distinctive among flame and checkmark icons.
- **Wordmark:** `streakonn` in lowercase Geist 600, followed by the ON dot. Used in the top bar and the store graphics.

## 8. Writing

- Sentence case, short, direct. No emoji, no exclamation marks in the interface.
- Kind on slips, factual on numbers: "Back on. Your best is still 47 days."
- Wording by kind:

| | Quit | Build |
|---|---|---|
| Question | Stayed off it today? | Did it today? |
| Yes | Yes | Done |
| No | I slipped | Missed |
| Counter label | Off it for | Going for |

## 6. Pets

One pet per 21 counted days of a streak. Rules are in `docs/PLAN-v2.md`; this is how they look.

- **Shapes:** flat, soft, round. A 2.4px dark outline (`#3D3A33`) keeps every pet readable on the light and the dark background. Three tints per species (body, belly, accent). No gradients, glows or shadows beyond a flat ground ellipse.
- **Species:** chick, frog, mochi, sprout, bunny, bear, turtle, penguin. All original. The bunny is cream, the bear tan, the turtle teal with a golden shell, the penguin slate blue. Each has five stages: egg, hatchling, young, grown-up, released (grown-up with a small flower).
- **Growth:** the body scales from 70% on day 1 to 100% on day 21, so it grows a little every day. New features appear at day 1, 7 and 14.
- **Moods:** happy, hungry (build habits, until today is checked in), asleep (paused or archived). Moods are drawn with the face only: eyes, brows, mouth.
- **Lost:** a quiet grey star with three dots. Never red, never a grave, never a sad face.
- **Motion:** a slow bob while awake and an egg wobble. Both stop under reduced motion.
- **Where the signal colour lives:** still only on the ON dot and the one primary action. Pets bring their own colour; they don't use the signal.

## 7. Voice

Calm, plain, kind. Like a friend who keeps count and doesn't judge.

**Rules**
1. **Short and plain.** One idea per line. Words a tired person reads at 1 a.m.
2. **Say what is true, then what happens next.** "It stopped at day 9 of 21. Your history is safe. A new egg is waiting."
3. **No shame words.** Not "fail", "relapse", "broke", "dead", "lost your streak", "streak over". A slip is a slip. A pet is "gone". History is "safe".
4. **No hype.** No exclamation marks, no emoji, no "Amazing!", no "Crushing it".
5. **Never surprise someone with a loss.** Before a slip, say which pet will be gone.
6. **Pets have feelings in one word.** "hungry", "asleep". No baby talk, no speech bubbles.
7. **Buttons are the answer or the verb.** "Done", "I slipped", "Start again", "Keep going". Sentence case, no full stop.
8. **Full sentences end with a full stop.** Labels and headings don't.
9. **Digits for numbers.** "Day 9 of 21", "30 days".
10. **Private by default.** Notifications never name a streak. A private streak shows its alias, never its real name.

**Words we use**

| Say | Not |
|---|---|
| streak | habit, goal, task |
| slip | fail, relapse, break |
| start again | restart, reset |
| egg, hatch, grow | spawn, level up |
| released, set free | completed, unlocked |
| gone | dead, killed, lost (for a pet) |
| Meadow | collection, trophies |
| history | stats, record |
| rest day | cheat day, skip |

**Brand lines, kept:** "Keep it on." (welcome), "Still on." (milestones), "Back on." (after a slip).

**Examples**

| Moment | Write | Don't write |
|---|---|---|
| Release | "Fern is all grown. 21 days of Gym, kept. Fern is released, healthy, into the Meadow." | "Congratulations! You've unlocked a new pet!" |
| Slip warning | "Fern, at day 9 of 21, will be gone." | "Are you sure? You'll lose everything!" |
| Loss | "Fern is gone. It stopped at day 9 of 21. Your history is safe." | "You failed. Fern died." |
| Empty home | "Nothing here yet. Pick something to quit or build." | "Oops! No streaks. Add one now!" |
| Check-in, building | "Did it today?" / Done / I missed it | "Did you crush it today?" |
