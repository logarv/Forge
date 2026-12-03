package com.kaiignis.app;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

final class AppData {
    static final String PREFS = "kai_ignis_native";
    static final String SNAPSHOT = "snapshot_v3";
    static final DateTimeFormatter DATE = DateTimeFormatter.ISO_LOCAL_DATE;
    static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm");

    private AppData() {}

    static JSONObject read(Context context) {
        String raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(SNAPSHOT, "{}");
        try { return new JSONObject(raw); } catch (JSONException e) { return new JSONObject(); }
    }

    static void save(Context context, JSONObject root) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(SNAPSHOT, root.toString()).apply();
    }

    static JSONObject historyEntry(JSONObject root, String date, String goalId) {
        JSONObject history = root.optJSONObject("history");
        if (history == null) return null;
        JSONObject day = history.optJSONObject(date);
        return day == null ? null : day.optJSONObject(goalId);
    }

    static String historyStatus(JSONObject root, String date, String goalId) {
        JSONObject entry = historyEntry(root, date, goalId);
        return entry == null ? "" : entry.optString("status", "");
    }

    static List<GoalItem> goalsForDate(JSONObject root, LocalDate date) {
        List<GoalItem> out = new ArrayList<>();
        JSONArray sessions = root.optJSONArray("sessions");
        if (sessions == null) return out;
        String dateString = DATE.format(date);
        int dayOfWeek = date.getDayOfWeek().getValue() % 7; // Sunday = 0.
        for (int si = 0; si < sessions.length(); si++) {
            JSONObject session = sessions.optJSONObject(si);
            if (session == null) continue;
            boolean active = session.optBoolean("active", true);
            boolean completedToday = dateString.equals(session.optString("completedAt", ""));
            if (!active && !completedToday) continue;
            JSONArray goals = session.optJSONArray("goals");
            if (goals == null) continue;
            for (int gi = 0; gi < goals.length(); gi++) {
                JSONObject goal = goals.optJSONObject(gi);
                if (goal == null || !goal.optBoolean("active", true)) continue;
                String sessionStart = session.optString("startDate", dateString);
                String created = goal.optString("createdDate", sessionStart);
                if (dateString.compareTo(sessionStart) < 0 || dateString.compareTo(created) < 0) continue;
                JSONArray days = goal.optJSONArray("days");
                boolean applies = days == null || days.length() == 0;
                if (days != null && days.length() > 0) {
                    for (int k = 0; k < days.length(); k++) if (days.optInt(k, -1) == dayOfWeek) applies = true;
                }
                if (!applies) continue;
                GoalItem item = new GoalItem();
                item.id = goal.optString("id", "");
                item.title = goal.optString("title", "Untitled goal");
                item.category = goal.optString("category", "custom");
                item.startTime = goal.optString("startTime", "06:00");
                item.endTime = goal.optString("endTime", "06:30");
                item.startMinute = parseMinute(item.startTime);
                item.endMinute = parseMinute(item.endTime);
                item.sessionId = session.optString("id", "");
                item.sessionName = session.optString("name", "Session");
                item.date = dateString;
                item.status = historyStatus(root, dateString, item.id);
                out.add(item);
            }
        }
        return out;
    }

    static int parseMinute(String value) {
        try { LocalTime t = LocalTime.parse(value, TIME); return t.getHour() * 60 + t.getMinute(); }
        catch (Exception e) { return 0; }
    }

    static String getSnapshotString(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(SNAPSHOT, "{}");
    }

    static boolean setting(JSONObject root, String name, boolean fallback) {
        JSONObject settings = root.optJSONObject("settings");
        return settings == null ? fallback : settings.optBoolean(name, fallback);
    }

    static boolean exactAlarmAllowed(Context context) {
        if (android.os.Build.VERSION.SDK_INT < 31) return true;
        android.app.AlarmManager manager = (android.app.AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        return manager != null && manager.canScheduleExactAlarms();
    }

    static class GoalItem {
        String id, title, category, startTime, endTime, sessionId, sessionName, date, status;
        int startMinute, endMinute;
        boolean isDone() { return "done".equals(status); }
        boolean isMissed() { return "missed".equals(status); }
        String timeRange() { return startTime + "–" + endTime; }
    }
}
