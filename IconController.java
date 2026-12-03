package com.kaiignis.app;

import android.content.ComponentName;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;

import org.json.JSONObject;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

final class IconController {
    private static final String[] ALIASES = {"LauncherWake", "LauncherAction", "LauncherStudy", "LauncherUrgent", "LauncherCelebrate", "LauncherRecover"};
    private IconController() {}

    static String resolveMood(JSONObject root) {
        String lastMissed = root.optString("lastMissedAt", "");
        try { if (!lastMissed.isEmpty() && java.time.Duration.between(java.time.Instant.parse(lastMissed), java.time.Instant.now()).toMillis() >= 0 && java.time.Duration.between(java.time.Instant.parse(lastMissed), java.time.Instant.now()).toMillis() < 15L * 60L * 1000L) return "recover"; } catch (Exception ignored) {}
        LocalDate today = LocalDate.now();
        LocalTime now = LocalTime.now();
        List<AppData.GoalItem> goals = AppData.goalsForDate(root, today);
        List<AppData.GoalItem> active = new ArrayList<>();
        List<AppData.GoalItem> next = new ArrayList<>();
        for (AppData.GoalItem g : goals) {
            if (g.isDone() || g.isMissed()) continue;
            int m = now.getHour() * 60 + now.getMinute();
            if (m >= g.startMinute && m < g.endMinute) active.add(g);
            else if (m < g.startMinute) next.add(g);
        }
        if (!active.isEmpty()) {
            int nearestEnd = active.stream().mapToInt(g -> g.endMinute).min().orElse(1440);
            if (nearestEnd - (now.getHour() * 60 + now.getMinute()) <= 10) return "urgent";
            String c = active.get(0).category;
            if ("study".equals(c)) return "study";
            if ("morning".equals(c) || "prayer".equals(c) || "food".equals(c)) return "wake";
            return "action";
        }
        if (!goals.isEmpty() && goals.stream().allMatch(g -> g.isDone())) return "celebrate";
        if (!next.isEmpty()) {
            next.sort((a,b) -> Integer.compare(a.startMinute,b.startMinute));
            return "study".equals(next.get(0).category) ? "study" : "wake";
        }
        return "wake";
    }

    static void updateFromSnapshot(Context context, JSONObject root) {
        if (!AppData.setting(root, "dynamicIcon", true)) { setState(context, "wake"); return; }
        setState(context, resolveMood(root));
    }

    static void setState(Context context, String mood) {
        String chosen;
        switch (mood == null ? "wake" : mood) {
            case "urgent": chosen = "LauncherUrgent"; break;
            case "study": chosen = "LauncherStudy"; break;
            case "action": chosen = "LauncherAction"; break;
            case "celebrate": chosen = "LauncherCelebrate"; break;
            case "recover": chosen = "LauncherRecover"; break;
            default: chosen = "LauncherWake";
        }
        PackageManager pm = context.getPackageManager();
        List<PackageManager.ComponentEnabledSetting> batch = new ArrayList<>();
        if (Build.VERSION.SDK_INT >= 33) {
            for (String alias : ALIASES) {
                ComponentName name = new ComponentName(context.getPackageName(), context.getPackageName() + "." + alias);
                int state = alias.equals(chosen) ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED : PackageManager.COMPONENT_ENABLED_STATE_DISABLED;
                batch.add(new PackageManager.ComponentEnabledSetting(name, state, PackageManager.DONT_KILL_APP));
            }
            try { pm.setComponentEnabledSettings(batch); } catch (Exception ignored) { setLegacy(pm, context, chosen); }
        } else {
            setLegacy(pm, context, chosen);
        }
    }

    private static void setLegacy(PackageManager pm, Context context, String chosen) {
        ComponentName active = new ComponentName(context.getPackageName(), context.getPackageName() + "." + chosen);
        try { pm.setComponentEnabledSetting(active, PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP); } catch (Exception ignored) {}
        for (String alias : ALIASES) {
            if (alias.equals(chosen)) continue;
            ComponentName name = new ComponentName(context.getPackageName(), context.getPackageName() + "." + alias);
            try { pm.setComponentEnabledSetting(name, PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP); } catch (Exception ignored) {}
        }
    }
}
