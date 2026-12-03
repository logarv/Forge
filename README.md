# FORGE — Keep your word. Keep your streak. 2.2.1

A local-first, streak-first goal and routine app, rebuilt as a single web codebase plus a native Android shell. The web app focuses on protecting each goal streak and can be hosted on Vercel; the native Android project supplies the real home-screen widget, launcher-icon states, Android AlarmManager scheduling, notification sounds and vibration.

## What is included

- Multiple independent sessions, each with a configurable target length (1–3650 consecutive scheduled days).
- Multiple goals per session; every goal has its own title, category, time window and weekday schedule.
- A goal streak for each individual goal, plus a separate session streak that advances only when all goals scheduled for that session-day are completed on time.
- Adding a new goal does not rewrite old history. If its time window has already passed today, its first eligible day starts tomorrow.
- Editing and archiving preserve prior history. Completing a session creates a permanent world landmark; starting a new chapter copies its routine with fresh goal IDs.
- A time-first daily timeline that merges overlapping intervals. Exact same-time alerts are grouped into one notification; each goal still retains its own check-off and streak.
- Start, halfway, and 10-minute warning notifications; a silent deadline alarm records missed windows and resets the affected goal/session streaks.
- Custom notification tones and optional vibration, with Android notification-channel controls.
- A native Android home-screen widget with the current/next time block, FORGE companion character, and a native Chronometer countdown.
- Six Android launcher icon aliases (wake, action, study, urgent, celebration, recovery), switched as routine state changes.
- An original isometric world scene that grows from a first home to hamlet, village, town, city, country, continent and atlas. Goal completions add permanent visual pieces; completed sessions add permanent landmarks.
- Calendar history, JSON export/import, dark/light themes and a first-run sample routine.
- No XP, coins, money penalties, streak freeze, ads, paid service or account required.

## Two delivery targets

### 1. Vercel web/PWA

The web build is static and has no npm runtime dependencies. In the project root:

```bash
npm run build
```

Vercel settings:

- Framework preset: Other
- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`
- Root directory: `./`

The web app works on desktop/mobile and can be installed as a PWA. Browser notifications are best-effort while the page is active. A Vercel PWA cannot itself publish a native Android home-screen widget or change a native Android launcher icon. The Android widget appears on the launcher home screen; it is not a floating overlay over other apps.

### 2. Native Android app (required for your must-have features)

The Android project is in `android/`. The root build script copies the exact same web UI into the Android WebView assets, so the native APK and Vercel page share one UI implementation.

Windows:

1. Install Android Studio and Android SDK Platform 36, Build Tools 36, and JDK 17 or newer.
2. Extract this project to a normal folder (not inside the ZIP viewer).
3. Run `BUILD_ANDROID_APK.bat` from the project root. Alternatively, run `npm run build` once from the project root first (this copies the shared web UI into Android assets), then open the `android/` folder in Android Studio and build the `app` debug variant.
4. The first Gradle run downloads Gradle 8.13 and Android Gradle Plugin 8.13.0; internet is required for this first setup and dependency sync.
5. The generated debug APK is copied to `FORGE_2.2.1_DEBUG.apk` in the project root.
6. Transfer the APK to the Android phone and install it. Allow installation from that file source if Android asks.
7. Open FORGE → Settings → Enable Android reminders. Grant notification permission and the separate Alarms & reminders access when prompted.
8. To add the widget: long-press an empty home-screen area → Widgets → FORGE → drag the wide widget to the home screen.

The app display name is FORGE. Its Android internal application ID stays `com.kaiignis.app` to preserve continuity with the earlier prototype. The app targets API 36 and requires Android 8.0 (API 26) or newer. The included Android app loads the UI from its bundled local assets and stores the authoritative widget/alarm snapshot on-device. It does not need a login or server connection to run its local reminders.

## Data and privacy

- Browser/PWA data stays in that browser's local storage.
- Android app data is stored locally in WebView storage plus a native SharedPreferences snapshot used by widgets and alarms.
- There is no cloud account or cross-device cloud sync in this build. Use Settings → Export backup / Import backup to transfer data.
- The app does not collect or send personal routine data to a server. The previous internal Android application ID and browser storage key are retained so an existing installation or local history is not unnecessarily orphaned by the visible rebrand. The public app name and all visible icons are FORGE.

## Native timing notes

- Android 13+ requires the runtime notification permission.
- Android 12+ may require the user to grant the special “Alarms & reminders” access before exact alarms can be scheduled. The app requests `SCHEDULE_EXACT_ALARM`, not the Play-restricted `USE_EXACT_ALARM` permission.
- Without exact-alarm access, Android falls back to inexact alarms, which the OS can delay.
- The widget's visible countdown uses Android's native Chronometer; it keeps counting without the app continuously running. The widget view itself refreshes on goal transitions, alarms, app changes, boot/time changes, and the system's 30-minute periodic update.
- Some manufacturers (including aggressive battery-management skins) can still restrict background delivery. Settings includes a shortcut to battery-optimisation settings. User force-stop, disabled notifications, Do Not Disturb, silent channel settings, and device power policy can prevent or mute alerts.
- Android launchers can cache app icons. Alias switching is native, but the exact moment a launcher redraws its icon can differ by manufacturer.

## Project structure

```text
FORGE_Complete_Download/
├── web/                         # Shared UI and PWA source
│   ├── index.html
│   ├── app.js
│   ├── styles.css
│   ├── manifest.webmanifest
│   ├── sw.js
│   └── assets/                  # FORGE companion character and six dynamic state icons
├── android/                     # Native Android wrapper and features
│   └── app/src/main/
│       ├── java/com/kaiignis/app/
│       ├── res/                 # Widget, mood art, launcher art, sound tones
│       └── assets/www/          # Built from web/ by npm run build
├── scripts/build.mjs
├── scripts/check.mjs
├── BUILD_ANDROID_APK.bat
├── package.json
└── vercel.json
```

## Quality checks

Run:

```bash
npm run check
npm run build
```

These validate required project files, the session-save regression guard and JavaScript syntax, build the static Vercel output, and copy the same UI into the Android app assets. Headless Chromium smoke tests for creating a session/goal and mobile navigation passed in the 2.2.1 QA run. An Android APK still needs to be compiled by Android Studio/Gradle on a machine with the Android SDK; this workspace does not contain the Android SDK.
