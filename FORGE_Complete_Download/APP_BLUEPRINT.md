# FORGE — A-to-Z Product Blueprint

## 1. Product vision

**Tagline: Keep your word. Keep your streak.** The main job is to make every goal streak visible, show what needs attention next, and help the user follow each scheduled time window.

**Tagline: Keep your word. Keep your streak.** The primary promise is to help the user protect each scheduled goal streak with clear time windows, reminders, and human-like state feedback.

FORGE turns a user's real routine into a time-based discipline journey. It is not a generic to-do list, points game or copy of another app. The primary interaction is a daily timeline, a state-changing FORGE guide, independent goal/session streaks and a persistent world that grows from real completion events.

## 2. FORGE visual identity

- The app uses one expressive adult male guide in six practical poses: ready, action, study, urgent, celebrate and recover. He is a human-like companion, not an animal mascot.
- The same guide changes pose and accent colour with the current routine state: amber for readiness, copper for action, teal for study, red for urgency, gold for achievement and steel blue for recovery.
- A missed window changes the guide to a recovery gesture; it does not erase previous history or permanent rewards.
- The visual language uses charcoal, graphite, stone and restrained molten-metal accents.

## 3. Schedule model

A user can create multiple independent sessions. Each session has:

- Name
- Start date
- Target length (1 to 3650 consecutive scheduled days)
- Target finish date
- Multiple goals

Each goal has:

- Goal name
- Category (morning, prayer, fitness, study, work, meal, health or custom)
- Start and end time
- Days of the week
- Creation/effective date
- Its own daily completion history and streak

Time windows are same-day windows in this version: the end time must be later than the start time. Cross-midnight goals are not accepted.

## 4. Streak and history rules

- A goal streak is independent from every other goal.
- A session streak is independent from every other session.
- A session-day becomes `done` only when all goals scheduled for that session-day are completed inside their time windows.
- Any missed scheduled goal records that goal-day as `missed` and finalizes the session-day as `missed`; the session streak returns to zero.
- Days where a goal is not scheduled do not break its streak. A session-day with no goals scheduled is not counted.
- Goal history and finalized session-day history are stored separately. Editing or archiving a goal does not recalculate an already-finalized session-day.
- New goals use their own creation/effective date. If their end time has passed today, or the session has already been marked complete for today, they begin on the next eligible day. Old goal streaks remain unchanged.
- Editing times affects future scheduling but does not erase the goal's existing completion records.
- Archiving keeps the historical records. Completed sessions unlock a permanent landmark and become completed chapters; a new chapter can copy that routine with fresh goal IDs.

## 5. Timeline rules

- Today's scheduled goals are sorted by start time.
- Intervals that overlap are merged into one visual time block. Adjacent intervals that only touch at the exact end/start boundary remain separate blocks.
- Every goal inside a merged block remains individually visible with its own category, session, streak and Done control.
- If multiple goals have the same alert stage at the same time, they are grouped in a single native notification.

## 6. Notification plan

For each scheduled goal:

1. Start reminder at the start time.
2. Midpoint reminder at half of the scheduled window.
3. Urgent reminder 10 minutes before the end (when the window is long enough for a distinct reminder).
4. A silent deadline event at the end time records a miss if the goal was not completed.

Settings include notification on/off, sound on/off, vibration on/off, test notification and Android permission status. Original WAV tones are bundled for start, midway and urgent reminders. Android notification channels are separated by stage, sound and vibration so the app setting can select the right channel.

## 7. Android home-screen widget

A real Android `AppWidgetProvider` and `RemoteViews` layout are included. The widget displays:

- Current time block or next scheduled block
- Goal or grouped-goal title
- Session context and deadline/start time
- FORGE human guide
- Native countdown using Android `Chronometer`

The countdown continues without waking the app every second. Widget content refreshes on schedule transitions, deadline/alert events, data changes, boot/time changes and Android's periodic widget refresh.

## 8. Dynamic Android launcher icon

Six Android activity aliases provide mood-specific icons. The native layer switches the enabled launcher alias when the active task, urgency, recovery or celebration state changes. The default alias is `LauncherWake`.

Android launchers can cache app icons, so visual refresh timing varies by manufacturer. The in-app character and widget update independently.

## 9. My World progression

The world page is a procedural isometric scene, not a static sample image. It responds to the user's earned pieces and completed sessions:

- Goal completion adds a permanent building piece (brick, tree, garden/lamp or road detail).
- A session reaching its target unlocks one permanent named landmark.
- The map grows through First Home, Hamlet, Village, Town, City, Country, Continent and Great Atlas stages.
- Roads, buildings, trees, river/bridge and distant landmasses appear as progression increases.
- Time-of-day changes the scene's sky/sun/moon presentation.
- Zoom controls are included.
- Missed streaks never remove existing world pieces or landmarks.

## 10. Core pages

- **Today:** Emblem state, live focus block, widget preview, daily statistics and merged timeline.
- **Sessions:** Create/edit/archive sessions, add/remove/archive goals, individual streaks, session streaks, completed chapters and restart as a new chapter.
- **My World:** Isometric map, stage progress, landmark list and permanent reward ledger.
- **Calendar:** Monthly session history with completed and missed days.
- **Settings:** Notifications, sound, vibration, exact-alarm permission, battery reliability, dynamic icons, theme, backup/restore and local-data reset.

## 11. Storage and architecture

- Shared web UI is plain JavaScript/CSS with no runtime npm dependencies.
- Vercel builds a static PWA from `web/` to `dist/`.
- Android uses a local WebView bundle copied from the same `web/` folder.
- In Android, a small JavaScript bridge stores the current state snapshot in native `SharedPreferences`; widget and alarm receivers read the same snapshot.
- Android `AlarmManager` schedules the next two days and rebuilds its rolling schedule after every alarm, at midnight, on boot and after device time/time-zone changes.
- Browser/PWA stores data in localStorage; Android also stores the widget/alarm snapshot locally.
- Export/import JSON backup is included. No server account or cross-device cloud sync is included.

## 12. Explicit non-goals

No XP, coins, gems, purchases, ads, streak freeze, money loss, punitive character death, social feed or mandatory account. This product is personal discipline support, not a monetized game economy.

## 13. Platform boundaries

The Vercel/PWA version is the web interface. A browser-installed PWA does not gain Android's native AppWidget, AlarmManager or launcher component aliases merely by being hosted on Vercel. Those must run in the supplied native Android project. The APK is the version intended for the requested live widget, changing app icon and background sound notifications.
