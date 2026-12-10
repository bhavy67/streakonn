# Google Play listing

Everything to paste into Play Console, and the steps only the account owner can do. Graphics are in `docs/store/`.

## Store listing

**App name** (30 max): `StreakOnn: Streak Counter` (25). The SPEC title "StreakOnn: Streak & Day Counter" is 31 characters, one over.

**Short description** (80 max):

> Count the days you keep going. Every 21 days, a pet grows up.

(61)

**Full description** (4000 max):

```
StreakOnn counts the days you keep a habit going, or stay away from one.

Start a streak, check in each day, and watch the number climb. If you slip, you start again. Your history stays.

Every streak has its own pet. Count 21 days and the pet grows up and moves to your Meadow. End the streak early and the pet is gone. You can turn on gentle pets in Settings, so a slip pauses the pet instead of losing it.

What you get

- One streak per habit, with a day count that never needs a login
- Eight pets: chick, frog, mochi, sprout, bunny, bear, turtle, penguin
- Goals that count amounts, like 8 glasses of water
- A calendar of every day, with slips marked
- Insights: your longest run, your usual weak days, a weekly review
- A Meadow of every pet you raised
- Private names, so a streak can show as something else
- Daily reminder and milestone notifications, scheduled on your phone
- Backup and restore as a file, and a share card you can post
- Light and dark themes

Private by design

No account. No ads. No analytics. Your streaks live on your phone and are never sent anywhere. The privacy policy is at streakonn.vercel.app/privacy.

Keep it on.
```

**Release notes** (500 max, first release):

> First release on Google Play. Streaks, pets, a Meadow, goals with amounts, reminders and backups. Everything stays on your phone.

## Category and contact

- Type: App. Free. No in-app purchases, no ads.
- Category: Productivity (or Lifestyle). Avoid Health & Fitness: it adds the Health apps declaration and review for a feature the app doesn't need.
- Tags: habit tracker, productivity.
- Contact email (required, shown publicly): your choice. A separate address for the app is better than your personal one.
- Website: `https://streakonn.vercel.app`
- Privacy policy URL: `https://streakonn.vercel.app/privacy`

## Graphics

| Slot | File | Size |
| --- | --- | --- |
| App icon | `docs/store/icon-512.png` | 512 x 512 |
| Feature graphic | `docs/store/feature-graphic.png` | 1024 x 500 |
| Phone screenshots (2 to 8) | `docs/store/01` to `06` | 1080 x 2160 |

Screenshots are from the web build, with demo streaks. The "Porn" quick pick is hidden in them.

## App content forms

- **Target audience:** 18 and over only. This avoids the Families policy.
- **Ads:** none.
- **Data safety:** "No data collected" and "No data shared". Everything is stored on the device, nothing is sent to a server. The privacy policy states this. Declare no encryption in transit, since there is no transit. Users can delete their data by deleting streaks or clearing the app.
- **Content rating (IARC):** answer honestly. No violence, no user-generated content shared between users, no location, no purchases. The quick picks include a label for adult content; answer the sexual-content question on that basis and see the flag below.
- **News app, government app, health apps, financial features:** none.
- **App access:** all functionality is available without login.
- **Permissions to explain if asked:** notifications and exact alarms (the daily reminder), boot completed (re-schedule reminders after a restart).

## Before the first release

1. Pay for a Play developer account (one-time fee). Verify identity. Personal accounts made after November 2023 must run a closed test before applying for production.
2. Create the app in Play Console: name above, default language English, App, Free.
3. Make the upload key and `android/keystore.properties` (see `docs/ANDROID.md`). Keep the `.jks` backed up. Never commit it.
4. `npm run android:bundle`, then upload `app-release.aab` to a closed testing track.
5. Fill in the store listing, graphics and app content forms above.
6. Recruit 12 testers, add their Google accounts or a Google Group to the closed track, and keep them opted in for 14 days in a row.
7. Apply for production access in the console. Review commonly takes a few days.
8. On each later release the version code must rise. It already does, from `package.json`.

Play requirements change. Check the current numbers (testers, days, target API) in Play Console before relying on this list.

## Flags to decide

- **Milestone notifications name the streak.** `docs/DESIGN.md` rule 10 says notifications never name a streak, but milestone notifications show the habit name unless it has a private name. The privacy policy describes the real behaviour. Either change the code to a generic line, or change the rule.
- **"Porn" quick pick.** It is a legitimate use of a streak counter, but it may push the content rating up and attract a stricter review. Options: keep it, rename it, or drop it from the picker and leave custom names.
- **Not tested on a real phone.** The debug build has not run on a device. Do the checklist in `docs/ANDROID.md` before uploading.
- **INTERNET permission** is kept in the manifest. Removing it is possible since nothing is fetched, but it has not been tested.
