package com.kaiignis.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.Map;

final class GoalScheduler {
    static final String ACTION_ALARM = "com.kaiignis.app.ROUTINE_ALARM";
    static final String EXTRA_EVENT = "kai_event_json";
    private static final String REQUEST_CODES = "scheduled_request_codes";

    private GoalScheduler() {}

    static void scheduleUpcoming(Context context) { scheduleUpcoming(context, AppData.read(context)); }

    static synchronized void scheduleUpcoming(Context context, JSONObject snapshot) {
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager == null) return;
        cancelPrevious(context, manager);

        Map<String, EventGroup> grouped = new LinkedHashMap<>();
        boolean remindersEnabled = AppData.setting(snapshot, "notifications", true);
        LocalDate today = LocalDate.now();
        for (int dayOffset = 0; dayOffset <= 1; dayOffset++) {
            LocalDate date = today.plusDays(dayOffset);
            for (AppData.GoalItem goal : AppData.goalsForDate(snapshot, date)) {
                if (goal.isDone() || goal.isMissed()) continue;
                if (goal.endMinute <= goal.startMinute) continue; // Same-day windows only.
                long start = epoch(date, goal.startMinute);
                long end = epoch(date, goal.endMinute);
                long mid = start + Math.max(1L, (end - start) / 2L);
                long urgent = end - 10L * 60L * 1000L;
                if (remindersEnabled) {
                    add(grouped, start, "start", date.toString(), goal);
                    add(grouped, mid, "mid", date.toString(), goal);
                    if (urgent > start + 60_000L) add(grouped, urgent, "urgent", date.toString(), goal);
                } else {
                    // Silent state transitions keep the widget and launcher icon in sync with time.
                    add(grouped, start, "widget", date.toString(), goal);
                    if (urgent > start + 60_000L) add(grouped, urgent, "urgentState", date.toString(), goal);
                }
                // A silent deadline alarm is retained even when notifications are switched off.
                add(grouped, end, "deadline", date.toString(), goal);
            }
        }
        long refreshAt = today.plusDays(1).atTime(0, 2).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
        if (refreshAt > System.currentTimeMillis()) grouped.put("refresh-" + refreshAt, new EventGroup(refreshAt, "refresh", today.plusDays(1).toString()));
        String lastMissedAt = snapshot.optString("lastMissedAt", "");
        try {
            long clearAt = java.time.Instant.parse(lastMissedAt).toEpochMilli() + 15L * 60L * 1000L;
            if (clearAt > System.currentTimeMillis()) grouped.put("recovery-clear-" + clearAt, new EventGroup(clearAt, "recoveryClear", today.toString()));
        } catch (Exception ignored) {}

        JSONArray requestCodes = new JSONArray();
        for (EventGroup event : grouped.values()) {
            if (event.triggerAt <= System.currentTimeMillis() + 1_000L) continue;
            int requestCode = stableCode(event.key());
            Intent intent = new Intent(context, AlarmReceiver.class);
            intent.setAction(ACTION_ALARM);
            intent.putExtra(EXTRA_EVENT, event.toJson().toString());
            PendingIntent pending = PendingIntent.getBroadcast(context, requestCode, intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            try {
                if (Build.VERSION.SDK_INT >= 31 && manager.canScheduleExactAlarms()) {
                    manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, event.triggerAt, pending);
                } else if (Build.VERSION.SDK_INT >= 23) {
                    // Graceful fallback: Android may batch/delay this alarm without exact-alarm access.
                    manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, event.triggerAt, pending);
                } else {
                    manager.setExact(AlarmManager.RTC_WAKEUP, event.triggerAt, pending);
                }
                requestCodes.put(requestCode);
            } catch (SecurityException ignored) {
                try { manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, event.triggerAt, pending); requestCodes.put(requestCode); }
                catch (Exception ignoredAgain) {}
            }
        }
        context.getSharedPreferences(AppData.PREFS, Context.MODE_PRIVATE).edit().putString(REQUEST_CODES, requestCodes.toString()).apply();
    }

    private static void add(Map<String, EventGroup> groups, long triggerAt, String stage, String date, AppData.GoalItem goal) {
        if (triggerAt <= System.currentTimeMillis() + 1_000L) return;
        long minuteBucket = triggerAt / 60_000L;
        String key = minuteBucket + "-" + stage;
        EventGroup event = groups.computeIfAbsent(key, k -> new EventGroup(triggerAt, stage, date));
        event.add(goal);
    }

    private static long epoch(LocalDate date, int minute) {
        LocalTime time = LocalTime.of(Math.floorMod(minute, 1440) / 60, Math.floorMod(minute, 60));
        return date.atTime(time).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
    }

    private static void cancelPrevious(Context context, AlarmManager manager) {
        String raw = context.getSharedPreferences(AppData.PREFS, Context.MODE_PRIVATE).getString(REQUEST_CODES, "[]");
        try {
            JSONArray codes = new JSONArray(raw);
            for (int i = 0; i < codes.length(); i++) {
                int code = codes.optInt(i, -1); if (code < 0) continue;
                Intent intent = new Intent(context, AlarmReceiver.class); intent.setAction(ACTION_ALARM);
                PendingIntent pi = PendingIntent.getBroadcast(context, code, intent, PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
                if (pi != null) { manager.cancel(pi); pi.cancel(); }
            }
        } catch (JSONException ignored) {}
    }

    private static int stableCode(String key) { return (key.hashCode() & 0x7fffffff); }

    static class EventGroup {
        final long triggerAt;
        final String stage;
        final String date;
        final Map<String, JSONObject> goals = new LinkedHashMap<>();
        EventGroup(long triggerAt, String stage, String date) { this.triggerAt = triggerAt; this.stage = stage; this.date = date; }
        String key() { return date + "|" + stage + "|" + triggerAt; }
        void add(AppData.GoalItem g) {
            JSONObject item = new JSONObject();
            try { item.put("id", g.id); item.put("title", g.title); item.put("sessionId", g.sessionId); item.put("sessionName", g.sessionName); }
            catch (JSONException ignored) {}
            goals.put(g.id, item);
        }
        JSONObject toJson() {
            JSONObject result = new JSONObject();
            try {
                result.put("triggerAt", triggerAt); result.put("stage", stage); result.put("date", date);
                JSONArray arr = new JSONArray(); for (JSONObject g : goals.values()) arr.put(g);
                result.put("goals", arr);
            } catch (JSONException ignored) {}
            return result;
        }
    }
}
