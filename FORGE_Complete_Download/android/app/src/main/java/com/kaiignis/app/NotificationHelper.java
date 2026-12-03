package com.kaiignis.app;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;

import org.json.JSONObject;

import java.util.Locale;

final class NotificationHelper {
    private NotificationHelper() {}

    static void createChannels(Context context) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;
        String[] stages = {"start", "mid", "urgent"};
        String[] labels = {"Goal start", "Midway check-in", "Final 10-minute alert"};
        int[] sounds = {R.raw.kai_start, R.raw.kai_mid, R.raw.kai_urgent};
        for (int i = 0; i < stages.length; i++) {
            for (int sound = 0; sound <= 1; sound++) {
                for (int vibration = 0; vibration <= 1; vibration++) {
                    String id = channelId(stages[i], sound == 1, vibration == 1);
                    if (manager.getNotificationChannel(id) != null) continue;
                    NotificationChannel channel = new NotificationChannel(id, labels[i] + (sound == 1 ? " · Sound" : " · Silent") + (vibration == 1 ? " · Vibration" : ""), NotificationManager.IMPORTANCE_DEFAULT);
                    channel.setDescription("FORGE scheduled goal reminder");
                    channel.enableVibration(vibration == 1);
                    if (vibration == 1) channel.setVibrationPattern(i == 2 ? new long[]{0, 180, 90, 180, 90, 260} : new long[]{0, 100, 80, 100});
                    if (sound == 1) {
                        Uri soundUri = Uri.parse("android.resource://" + context.getPackageName() + "/raw/" + new String[]{"kai_start", "kai_mid", "kai_urgent"}[i]);
                        AudioAttributes attrs = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
                        channel.setSound(soundUri, attrs);
                    } else {
                        channel.setSound(null, null);
                    }
                    manager.createNotificationChannel(channel);
                }
            }
        }
    }

    static String channelId(String stage, boolean sound, boolean vibration) {
        return "kai_" + stage + "_" + (sound ? "sound" : "silent") + "_" + (vibration ? "vibe" : "novibe");
    }

    static void showGrouped(Context context, JSONObject snapshot, String stage, String date, String names, String sessions, int notificationId) {
        if (!AppData.setting(snapshot, "notifications", true)) return;
        if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;
        boolean sound = AppData.setting(snapshot, "sound", true);
        boolean vibration = AppData.setting(snapshot, "vibration", true);
        String title, body;
        if ("start".equals(stage)) {
            title = "Time to begin";
            body = names + " · your time block has started.";
        } else if ("mid".equals(stage)) {
            title = "Halfway check-in";
            body = names + " · the time window is halfway through.";
        } else {
            title = "Final 10 minutes";
            body = names + " · finish inside this window to protect the streak.";
        }
        post(context, stage, sound, vibration, title, body, notificationId);
    }

    static void test(Context context, boolean sound, boolean vibration) {
        if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            android.widget.Toast.makeText(context, "Allow notification permission first, then test the sound again.", android.widget.Toast.LENGTH_LONG).show();
            return;
        }
        post(context, "urgent", sound, vibration, "FORGE sound check", "Your goal reminders are ready to use.", 847120);
    }

    private static void post(Context context, String stage, boolean sound, boolean vibration, String title, String body, int notificationId) {
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;
        Intent launch = new Intent(context, MainActivity.class);
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent content = PendingIntent.getActivity(context, 7120, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder builder;
        if (Build.VERSION.SDK_INT >= 26) {
            String id = channelId(stage, sound, vibration);
            builder = new Notification.Builder(context, id);
        } else {
            builder = new Notification.Builder(context);
            if (sound) builder.setSound(android.provider.Settings.System.DEFAULT_NOTIFICATION_URI);
            if (vibration) builder.setVibrate("urgent".equals(stage) ? new long[]{0,180,90,180,90,260} : new long[]{0,100,80,100});
            builder.setPriority(Notification.PRIORITY_DEFAULT);
        }
        Notification notification = builder
                .setSmallIcon(R.drawable.ic_stat_kai)
                .setColor(0xFF55D6C4)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new Notification.BigTextStyle().bigText(body))
                .setContentIntent(content)
                .setAutoCancel(true)
                .setCategory(Notification.CATEGORY_REMINDER)
                .build();
        manager.notify(notificationId, notification);
    }
}
