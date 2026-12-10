# Android app

The Android app is the website wrapped by Capacitor (package `app.streakonn`). It carries the same build inside the app, so it works offline, and nothing leaves the phone. The package id can't change once the app is on Google Play.

## What the app adds over the website

- **Reminders:** a daily check-in and milestone notifications, scheduled on the phone (Capacitor Local Notifications). Nothing is sent from a server.
- **Export and share:** the WebView can't download files, so a backup or a share card goes to the system share sheet ("Save to Drive", "Files", WhatsApp). The code is `src/native/files.ts`.
- **Status bar:** icon colour follows the theme (`src/native/chrome.ts`).
- **No service worker:** the app already holds every file, and a worker would only keep stale copies after an update.

## Build it

You need JDK 21, the Android SDK (platform 37, build-tools 37) and Node 24 or newer for the Capacitor CLI. The website itself builds on Node 22.

```bash
export ANDROID_HOME=$HOME/android-sdk       # or wherever the SDK is
echo "sdk.dir=$ANDROID_HOME" > android/local.properties
npm run android:debug                         # android/app/build/outputs/apk/debug/app-debug.apk
```

`npm run android:debug` builds the website, copies it into the app (`cap sync`) and runs Gradle. Install the APK with `adb install -r app-debug.apk`, or send the file to a phone and open it (allow "install unknown apps" once).

The version name is the version in `package.json`. The version code is `major*10000 + minor*100 + patch` (0.6.0 is 600), so every release is higher than the last.

## Release build for Google Play

1. Make an upload key once, and keep it somewhere safe. If it is lost, Play can reset it, but only through support.

   ```bash
   keytool -genkeypair -v -keystore ~/streakonn-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
   ```

2. Create `android/keystore.properties` (ignored by git, never commit it):

   ```properties
   storeFile=/home/you/streakonn-upload.jks
   storePassword=...
   keyAlias=upload
   keyPassword=...
   ```

3. `npm run android:bundle` writes `android/app/build/outputs/bundle/release/app-release.aab`. Upload that file to Play Console. Turn on Play App Signing when asked.

Without `keystore.properties` the release bundle builds but is unsigned, which is how it was checked here.

## Status

Built and checked here: debug APK (about 6 MB), release bundle (about 2.5 MB, R8 shrinking passes), the website's tests, a browser run in app mode, and unit tests for the file sharing.

**Not yet tried on a real phone.** There is no emulator in the build machine. Before a Play test track, run through this on a phone:

1. Install, open, create a streak, close and reopen (data persists).
2. Settings, Reminders: allow notifications, set a time a minute ahead, lock the phone, and check it arrives. Reboot and check it still fires.
3. Settings, Export a backup: the share sheet opens, "Save to Files" works, and Import restores it.
4. Share a card: the share sheet opens with the image.
5. Back button closes sheets, then goes back, then leaves the app.
6. Light and dark theme, gesture and 3-button navigation, status bar icons readable, nothing under the camera cut-out or navigation bar.
7. Rotate, and a small phone (320 dp wide).

## Play Store checklist

Developer account fee, privacy policy URL (states the app collects no data), Data safety form ("no data collected"), 512 px icon, 1024×500 feature graphic, phone screenshots, content rating questionnaire (the "Porn" quick pick may affect it). A new personal account must run a closed test with at least 12 testers opted in for 14 days before production.

The manifest asks for the `INTERNET` permission because Capacitor's template does. The app makes no network requests, and removing the permission is worth trying once there is a phone to test the result on.
