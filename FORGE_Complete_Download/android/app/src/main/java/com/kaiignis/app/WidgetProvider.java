package com.kaiignis.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;

public class WidgetProvider extends AppWidgetProvider {
    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        WidgetUpdater.updateAll(context);
    }
    @Override public void onEnabled(Context context) {
        WidgetUpdater.updateAll(context);
    }
    @Override public void onReceive(Context context, android.content.Intent intent) {
        super.onReceive(context, intent);
        WidgetUpdater.updateAll(context);
    }
}
