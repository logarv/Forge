package com.kaiignis.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.SystemClock;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

final class WidgetUpdater {
    private WidgetUpdater() {}

    static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName provider = new ComponentName(context, WidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(provider);
        if (ids == null || ids.length == 0) return;
        JSONObject root = AppData.read(context);
        RemoteViews views = build(context, root);
        manager.updateAppWidget(ids, views);
    }

    private static RemoteViews build(Context context, JSONObject root) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.kai_widget);
        List<AppData.GoalItem> goals = AppData.goalsForDate(root, LocalDate.now());
        LocalTime now = LocalTime.now();
        int minute = now.getHour() * 60 + now.getMinute();
        List<AppData.GoalItem> pending = goals.stream().filter(g -> !g.isDone() && !g.isMissed()).collect(Collectors.toList());
        List<AppData.GoalItem> active = pending.stream().filter(g -> minute >= g.startMinute && minute < g.endMinute).collect(Collectors.toList());
        List<AppData.GoalItem> next = pending.stream().filter(g -> minute < g.startMinute).sorted(Comparator.comparingInt(g -> g.startMinute)).collect(Collectors.toList());
        LocalDate nextDate = LocalDate.now();
        if (active.isEmpty() && next.isEmpty()) {
            nextDate = nextDate.plusDays(1);
            next = AppData.goalsForDate(root, nextDate).stream().filter(g -> !g.isDone() && !g.isMissed()).sorted(Comparator.comparingInt(g -> g.startMinute)).collect(Collectors.toList());
        }
        String mood = "wake";
        String lastMissed = root.optString("lastMissedAt", "");
        boolean recovering = false;
        try { recovering = !lastMissed.isEmpty() && java.time.Duration.between(java.time.Instant.parse(lastMissed), java.time.Instant.now()).toMillis() >= 0 && java.time.Duration.between(java.time.Instant.parse(lastMissed), java.time.Instant.now()).toMillis() < 15L * 60L * 1000L; } catch (Exception ignored) {}
        String brand = "FORGE · STAY ON TRACK";
        String title = "Add your first goal";
        String detail = "Add time-blocked goals in the app";
        long targetMillis = -1;
        String timerFormat = "%s";
        if (!active.isEmpty()) {
            int nearestEnd = active.stream().mapToInt(g -> g.endMinute).min().orElse(minute + 1);
            int remaining = nearestEnd - minute;
            mood = recovering ? "recover" : (remaining <= 10 ? "urgent" : moodFor(active.get(0).category));
            brand = recovering ? "FORGE · RESET AND RETURN" : (remaining <= 10 ? "FORGE · 10 MINUTES LEFT" : "FORGE · ACTIVE GOAL");
            title = recovering ? "One streak reset. Start the next block." : (active.size() == 1 ? active.get(0).title : active.size() + " tasks · shared time block");
            String sessions = active.stream().map(g -> g.sessionName).distinct().collect(Collectors.joining(" + "));
            detail = sessions + " · ends " + formatMinute(nearestEnd);
            targetMillis = epochForMinute(LocalDate.now(), nearestEnd);
            timerFormat = "Ends in %s";
        } else if (!next.isEmpty()) {
            AppData.GoalItem g = next.get(0);
            mood = recovering ? "recover" : ("study".equals(g.category) ? "study" : "wake");
            brand = recovering ? "FORGE · RESET AND RETURN" : "FORGE · NEXT GOAL";
            title = recovering ? "A new window is still yours" : (next.size() > 1 && next.get(1).startMinute == g.startMinute ? next.size() + " tasks in the next block" : "Up next: " + g.title);
            detail = g.sessionName + (nextDate.isAfter(LocalDate.now()) ? " · tomorrow, " : " · ") + "starts " + formatMinute(g.startMinute);
            targetMillis = epochForMinute(nextDate, g.startMinute);
            timerFormat = "Starts in %s";
        } else if (!goals.isEmpty() && goals.stream().allMatch(g -> g.isDone())) {
            mood = "celebrate"; brand = "FORGE · STREAK SECURED";
            title = "Today’s goals are complete"; detail = "You kept every scheduled streak today.";
        } else if (recovering) {
            mood = "recover"; brand = "FORGE · RESET AND RETURN";
            title = "The next window is still yours"; detail = "Your progress remains. Begin again.";
        } else if (goals.stream().anyMatch(AppData.GoalItem::isMissed)) {
            mood = "wake"; brand = "FORGE · NEXT GOAL";
            title = "A new window is still yours"; detail = "A time window was missed. Your world remains.";
        }

        int image = mascotResource(mood);
        views.setImageViewResource(R.id.widget_mascot, image);
        views.setTextViewText(R.id.widget_brand, brand);
        views.setTextViewText(R.id.widget_goal, title);
        views.setTextViewText(R.id.widget_detail, detail);
        if (targetMillis > System.currentTimeMillis()) {
            long remainingMs = targetMillis - System.currentTimeMillis();
            long base = SystemClock.elapsedRealtime() + remainingMs;
            views.setChronometer(R.id.widget_countdown, base, timerFormat, true);
            views.setChronometerCountDown(R.id.widget_countdown, true);
            views.setViewVisibility(R.id.widget_countdown, android.view.View.VISIBLE);
            views.setTextViewText(R.id.widget_countdown_label, timerFormat.startsWith("Ends") ? "TIME REMAINING" : "UNTIL START");
            views.setViewVisibility(R.id.widget_countdown_label, android.view.View.VISIBLE);
        } else {
            views.setViewVisibility(R.id.widget_countdown, android.view.View.GONE);
            views.setViewVisibility(R.id.widget_countdown_label, android.view.View.GONE);
        }
        Intent launch = new Intent(context, MainActivity.class);
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent open = PendingIntent.getActivity(context, 8310, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_root, open);
        return views;
    }

    private static String moodFor(String category) {
        if ("study".equals(category)) return "study";
        if ("morning".equals(category) || "prayer".equals(category) || "food".equals(category)) return "wake";
        return "action";
    }
    private static int mascotResource(String mood) {
        switch (mood) {
            case "urgent": return R.drawable.launcher_urgent;
            case "study": return R.drawable.launcher_study;
            case "action": return R.drawable.launcher_action;
            case "celebrate": return R.drawable.launcher_celebrate;
            case "recover": return R.drawable.launcher_recover;
            default: return R.drawable.launcher_wake;
        }
    }
    private static long epochForMinute(LocalDate date, int minute) {
        LocalTime time = LocalTime.of(Math.floorMod(minute, 1440) / 60, Math.floorMod(minute, 60));
        return date.atTime(time).atZone(java.time.ZoneId.systemDefault()).toInstant().toEpochMilli();
    }
    private static String formatMinute(int minute) {
        return LocalTime.of(Math.floorMod(minute, 1440) / 60, Math.floorMod(minute, 60)).format(java.time.format.DateTimeFormatter.ofPattern("h:mm a"));
    }
}
