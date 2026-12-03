package com.kaiignis.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

public class AlarmReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        if (intent == null || !GoalScheduler.ACTION_ALARM.equals(intent.getAction())) return;
        String raw = intent.getStringExtra(GoalScheduler.EXTRA_EVENT);
        JSONObject event;
        try { event = new JSONObject(raw == null ? "{}" : raw); }
        catch (JSONException e) { return; }
        String stage = event.optString("stage", "");
        if ("refresh".equals(stage) || "recoveryClear".equals(stage)) {
            JSONObject current = AppData.read(context);
            WidgetUpdater.updateAll(context);
            IconController.updateFromSnapshot(context, current);
            GoalScheduler.scheduleUpcoming(context, current);
            return;
        }

        JSONObject snapshot = AppData.read(context);
        JSONArray goals = event.optJSONArray("goals");
        String date = event.optString("date", "");
        if (goals == null || date.isEmpty()) return;

        if ("deadline".equals(stage)) {
            markMissed(snapshot, date, goals);
            AppData.save(context, snapshot);
        } else if ("widget".equals(stage) || "urgentState".equals(stage)) {
            // Silent state transition: update the real home-screen widget and launcher icon.
        } else {
            List<String> titles = new ArrayList<>();
            List<String> sessions = new ArrayList<>();
            for (int i = 0; i < goals.length(); i++) {
                JSONObject g = goals.optJSONObject(i); if (g == null) continue;
                String id = g.optString("id", "");
                String status = AppData.historyStatus(snapshot, date, id);
                if ("done".equals(status) || "missed".equals(status)) continue;
                titles.add(g.optString("title", "Goal"));
                String name = g.optString("sessionName", "");
                if (!name.isEmpty() && !sessions.contains(name)) sessions.add(name);
            }
            if (!titles.isEmpty()) {
                String joinedNames = titles.stream().collect(Collectors.joining(" + "));
                String joinedSessions = sessions.stream().collect(Collectors.joining(" + "));
                int notificationId = Math.abs((date + stage + event.optLong("triggerAt")).hashCode());
                NotificationHelper.showGrouped(context, snapshot, stage, date, joinedNames, joinedSessions, notificationId == 0 ? 7123 : notificationId);
            }
        }
        WidgetUpdater.updateAll(context);
        IconController.updateFromSnapshot(context, snapshot);
        // Plan the following two days again after each event, keeping a rolling local schedule.
        GoalScheduler.scheduleUpcoming(context, snapshot);
    }

    private void markMissed(JSONObject snapshot, String date, JSONArray goals) {
        JSONObject history = snapshot.optJSONObject("history");
        if (history == null) { history = new JSONObject(); try { snapshot.put("history", history); } catch (JSONException ignored) {} }
        JSONObject day = history.optJSONObject(date);
        if (day == null) { day = new JSONObject(); try { history.put(date, day); } catch (JSONException ignored) {} }
        JSONObject sessionHistory = snapshot.optJSONObject("sessionHistory");
        if (sessionHistory == null) { sessionHistory = new JSONObject(); try { snapshot.put("sessionHistory", sessionHistory); } catch (JSONException ignored) {} }
        JSONObject sessionDay = sessionHistory.optJSONObject(date);
        if (sessionDay == null) { sessionDay = new JSONObject(); try { sessionHistory.put(date, sessionDay); } catch (JSONException ignored) {} }
        for (int i = 0; i < goals.length(); i++) {
            JSONObject g = goals.optJSONObject(i); if (g == null) continue;
            String id = g.optString("id", "");
            JSONObject existing = day.optJSONObject(id);
            if (existing != null && "done".equals(existing.optString("status"))) continue;
            try {
                JSONObject miss = new JSONObject();
                String missedAt = java.time.Instant.now().toString();
                miss.put("status", "missed"); miss.put("at", missedAt); miss.put("reason", "time-window-ended");
                day.put(id, miss);
                String sessionId = g.optString("sessionId", "");
                JSONObject priorSession = sessionDay.optJSONObject(sessionId);
                if (!sessionId.isEmpty() && (priorSession == null || (!"done".equals(priorSession.optString("status")) && !"missed".equals(priorSession.optString("status"))))) {
                    JSONObject sessionMiss = new JSONObject(); sessionMiss.put("status", "missed"); sessionMiss.put("at", missedAt); sessionDay.put(sessionId, sessionMiss);
                }
                if (date.equals(java.time.LocalDate.now().toString())) snapshot.put("lastMissedAt", missedAt);
            } catch (JSONException ignored) {}
        }
    }
}
