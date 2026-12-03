package com.kaiignis.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import org.json.JSONObject;

public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        JSONObject root = AppData.read(context);
        GoalScheduler.scheduleUpcoming(context, root);
        WidgetUpdater.updateAll(context);
        IconController.updateFromSnapshot(context, root);
    }
}
