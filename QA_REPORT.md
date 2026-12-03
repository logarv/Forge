# FORGE 2.2.1 — QA / Build report

## Checks performed

- `npm run check` — passed: required web and Android source/assets exist, JavaScript syntax is valid, and JSON configuration files parse.
- `npm run build` — passed: Vercel static output was generated and the same web UI was copied into the Android WebView assets.
- Fixed the goal/session save failure: `saveSession()` was passing the string `'#goalEditors'` to the DOM query helper instead of an Element; it now resolves the form's `#goalEditors` node before querying rows.
- Added guarded submit handling so an unexpected save exception is logged and displayed in the form instead of failing silently.
- Corrected the post-save message for newly created sessions (it no longer says an existing session was edited).
- Replaced the misleading `WEB PREVIEW` label with `WEB APP`; the Android build displays `ANDROID APP`.
- Fixed the mobile world map aspect ratio and responsive goal-editor/modal layout.
- PWA title, manifest name, Android app label and widget label use the FORGE name and the tagline “Keep your word. Keep your streak.”
- Six state images now show the same adult male guide with different gestures: ready, action, study, urgent, celebrate and recover. The images are present in both web and Android launcher resources.
- The mobile stylesheet keeps each goal's current streak badge visible at narrow widths.
- Android manifest, widget layout, values and drawable XML were parsed as XML.
- Full and web-only ZIP archives passed ZIP integrity checks after packaging.

## Not claimed as completed

- A compiled Android APK was not produced in this workspace because Android SDK/Gradle build tools are not installed here. Use Android Studio / the included Windows build script with Android SDK Platform 36 and JDK 17+.
- Physical Android widget placement, dynamic launcher refresh, notification sound, vibration, exact alarm timing and device battery behaviour still require testing on the target phone after permissions are granted.
- Headless Chromium interaction smoke test passed using the actual web bundle: opened the session form, created a session with a goal, confirmed the modal closed and the session appeared in the session list, added/removed a goal row, and navigated all five app sections without runtime exceptions.
- Responsive smoke test passed at 360px and 320px viewport widths: document width matched the viewport and the My World SVG retained a 1.61 aspect ratio without horizontal overflow.
- Android Gradle compilation and physical-device testing are still pending because this workspace has no Android SDK/Build Tools installed.

## Platform constraints

- Vercel serves the web/PWA version. A real Android home-screen widget, background AlarmManager scheduling and native launcher alias switching require the Android APK.
- Android notification permission is required on Android 13+. Exact-alarm access may need to be granted in settings on Android 12+; otherwise the OS may delay reminders.
- Force-stop, Do Not Disturb, muted notification channels and manufacturer battery restrictions can delay or prevent reminders.
- Routine and streak data is local to the device/browser. Export a JSON backup before changing phones or clearing app storage.
