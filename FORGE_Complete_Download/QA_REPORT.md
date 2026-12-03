# FORGE 2.2.0 — QA / Build report

## Checks performed

- `npm run check` — passed: required web and Android source/assets exist, JavaScript syntax is valid, and JSON configuration files parse.
- `npm run build` — passed: Vercel static output was generated and the same web UI was copied into the Android WebView assets.
- PWA title, manifest name, Android app label and widget label use the FORGE name and the tagline “Keep your word. Keep your streak.”
- Six state images now show the same adult male guide with different gestures: ready, action, study, urgent, celebrate and recover. The images are present in both web and Android launcher resources.
- The mobile stylesheet keeps each goal's current streak badge visible at narrow widths.
- Android manifest, widget layout, values and drawable XML were parsed as XML.
- Full and web-only ZIP archives passed ZIP integrity checks after packaging.

## Not claimed as completed

- A compiled Android APK was not produced in this workspace because Android SDK/Gradle build tools are not installed here. Use Android Studio / the included Windows build script with Android SDK Platform 36 and JDK 17+.
- Physical Android widget placement, dynamic launcher refresh, notification sound, vibration, exact alarm timing and device battery behaviour still require testing on the target phone after permissions are granted.
- The web project passed syntax and static build checks; a full end-to-end browser interaction suite was not run here.

## Platform constraints

- Vercel serves the web/PWA version. A real Android home-screen widget, background AlarmManager scheduling and native launcher alias switching require the Android APK.
- Android notification permission is required on Android 13+. Exact-alarm access may need to be granted in settings on Android 12+; otherwise the OS may delay reminders.
- Force-stop, Do Not Disturb, muted notification channels and manufacturer battery restrictions can delay or prevent reminders.
- Routine and streak data is local to the device/browser. Export a JSON backup before changing phones or clearing app storage.
