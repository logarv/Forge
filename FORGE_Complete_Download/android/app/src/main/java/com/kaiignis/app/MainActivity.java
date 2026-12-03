package com.kaiignis.app;

import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView webView;

    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(11,18,28));
        getWindow().setNavigationBarColor(Color.rgb(11,18,28));
        NotificationHelper.createChannels(this);
        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(11,18,28));
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient());
        webView.addJavascriptInterface(new ForgeBridge(this), "ForgeNative");
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        setContentView(webView);

        // Handle Android 15+ edge-to-edge system bars without covering the web UI.
        if (Build.VERSION.SDK_INT >= 35) {
            webView.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars());
                view.setPadding(0, bars.top, 0, bars.bottom);
                return insets;
            });
            webView.requestApplyInsets();
        }
        webView.loadUrl("file:///android_asset/www/index.html");
    }

    @Override protected void onResume() {
        super.onResume();
        try {
            JSONObject snapshot = AppData.read(this);
            GoalScheduler.scheduleUpcoming(this, snapshot);
            WidgetUpdater.updateAll(this);
            IconController.updateFromSnapshot(this, snapshot);
        } catch (Exception ignored) {}
        if (webView != null) webView.postDelayed(() -> webView.evaluateJavascript("window.dispatchEvent(new Event('nativeResume'));", null), 250);
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }
}
