package com.kaiignis.app;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.widget.Toast;

import org.json.JSONException;
import org.json.JSONObject;

final class ForgeBridge {
    private final Activity activity;
    private final Context appContext;

    ForgeBridge(Activity activity) {
        this.activity = activity;
        this.appContext = activity.getApplicationContext();
        NotificationHelper.createChannels(appContext);
    }

    @JavascriptInterface public String getSnapshot() {
        return AppData.getSnapshotString(appContext);
    }

    @JavascriptInterface public void syncState(String json) {
        try {
            JSONObject root = new JSONObject(json);
            AppData.save(appContext, root);
            GoalScheduler.scheduleUpcoming(appContext, root);
            WidgetUpdater.updateAll(appContext);
            IconController.updateFromSnapshot(appContext, root);
        } catch (JSONException e) {
            activity.runOnUiThread(() -> Toast.makeText(activity, "Could not sync the local journey data.", Toast.LENGTH_SHORT).show());
        }
    }

    @JavascriptInterface public void requestNotifications() {
        activity.runOnUiThread(() -> {
            if (Build.VERSION.SDK_INT >= 33 && activity.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                activity.requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 5401);
            } else {
                Toast.makeText(activity, "Notifications are already allowed.", Toast.LENGTH_SHORT).show();
            }
        });
    }

    @JavascriptInterface public void requestExactAlarms() {
        activity.runOnUiThread(() -> {
            if (Build.VERSION.SDK_INT >= 31) {
                android.app.AlarmManager manager = (android.app.AlarmManager) appContext.getSystemService(Context.ALARM_SERVICE);
                if (manager != null && !manager.canScheduleExactAlarms()) {
                    try {
                        Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + appContext.getPackageName()));
                        activity.startActivity(intent);
                    } catch (Exception e) {
                        Toast.makeText(activity, "Open Android Settings → Apps → FORGE → Alarms & reminders.", Toast.LENGTH_LONG).show();
                    }
                } else {
                    Toast.makeText(activity, "Precise reminders are already enabled.", Toast.LENGTH_SHORT).show();
                }
            }
        });
    }

    @JavascriptInterface public void openBatterySettings() {
        activity.runOnUiThread(() -> {
            try { activity.startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); }
            catch (Exception ignored) { Toast.makeText(activity, "Check your phone's battery settings for FORGE.", Toast.LENGTH_LONG).show(); }
        });
    }

    @JavascriptInterface public String permissionsStatus() {
        boolean notifications = Build.VERSION.SDK_INT < 33 || appContext.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
        boolean exact = AppData.exactAlarmAllowed(appContext);
        PowerManager pm = (PowerManager) appContext.getSystemService(Context.POWER_SERVICE);
        boolean batteryOptimized = pm != null && !pm.isIgnoringBatteryOptimizations(appContext.getPackageName());
        JSONObject result = new JSONObject();
        try {
            result.put("native", true);
            result.put("notifications", notifications);
            result.put("exactAlarms", exact);
            result.put("batteryOptimized", batteryOptimized);
        } catch (JSONException ignored) {}
        return result.toString();
    }

    @JavascriptInterface public void testNotification(boolean sound, boolean vibration) {
        activity.runOnUiThread(() -> NotificationHelper.test(appContext, sound, vibration));
    }

    @JavascriptInterface public void setIconState(String mood) {
        IconController.setState(appContext, mood);
    }
}
