package com.hakkanshah.onebullet;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.os.SystemClock;
import android.view.DisplayCutout;
import android.view.Gravity;
import android.view.View;
import android.view.ViewTreeObserver;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.Map;

/** Shows the game full screen. Every file it asks for comes from inside the app. */
public class MainActivity extends Activity {
    private static final String HOST = "game.onebullet.local", HOME = "https://" + HOST + "/index.html";
    private static final Map<String, String> TYPES = Map.of("html", "text/html", "js", "text/javascript", "css", "text/css", "json", "application/json", "webp", "image/webp", "woff2", "font/woff2");
    private WebView web;
    private boolean shown;
    private int lost; // times in a row the page died before it finished loading

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        cool();
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        open();
    }

    /** Asks for 60 frames a second and a steady speed, so the phone stays cool and does not slow down later. */
    private void cool() {
        WindowManager.LayoutParams p = getWindow().getAttributes();
        p.preferredRefreshRate = 60f;
        getWindow().setAttributes(p);
        PowerManager m = getSystemService(PowerManager.class);
        if (m != null && m.isSustainedPerformanceModeSupported()) getWindow().setSustainedPerformanceMode(true);
    }

    /** Keeps the splash up until the loading screen has been drawn, so there is no black gap. */
    private void holdSplash() {
        long end = SystemClock.uptimeMillis() + 4000;
        web.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() {
            @Override public boolean onPreDraw() {
                if (!shown && SystemClock.uptimeMillis() < end) { web.postInvalidateDelayed(50); return false; }
                web.getViewTreeObserver().removeOnPreDrawListener(this);
                return true;
            }
        });
    }

    private void open() {
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(8, 7, 11));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setOnLongClickListener(v -> true);
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // progress is saved here
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return file(r); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
            @Override public void onPageCommitVisible(WebView v, String url) { shown = true; }
            @Override public void onPageFinished(WebView v, String url) { lost = 0; insets(v.getRootWindowInsets()); }
            // Android may stop the page to free memory. Start it again; progress is saved.
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { if (v == web) { shown = true; v.destroy(); web = null; if (++lost < 3) open(); else sorry(); } return true; }
        });
        web.setOnApplyWindowInsetsListener((v, i) -> { insets(i); return i; });
        setContentView(web);
        fullScreen();
        if (!shown) holdSplash();
        web.loadUrl(HOME);
    }

    private void sorry() {
        TextView t = new TextView(this);
        t.setText(R.string.sorry);
        t.setTextColor(Color.WHITE);
        t.setTextSize(18);
        t.setGravity(Gravity.CENTER);
        t.setPadding(64, 64, 64, 64);
        setContentView(t);
    }

    private WebResourceResponse file(WebResourceRequest r) {
        String path = r.getUrl().getPath();
        if (HOST.equals(r.getUrl().getHost()) && path != null && !path.contains("..")) {
            String type = TYPES.get(path.substring(path.lastIndexOf('.') + 1));
            try {
                if (type != null) return new WebResourceResponse(type, type.startsWith("text") || type.endsWith("json") ? "utf-8" : null, 200, "OK", Collections.singletonMap("Cache-Control", "no-store"), getAssets().open("game" + path));
            } catch (IOException missing) { /* answered below */ }
        }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    /** Tells the page how much room the camera cutout needs, in CSS pixels. */
    private void insets(WindowInsets i) {
        if (i == null || web == null || Build.VERSION.SDK_INT < 28) return;
        float d = getResources().getDisplayMetrics().density;
        int l = 0, t = 0, r = 0, b = 0;
        if (Build.VERSION.SDK_INT >= 30) { Insets c = i.getInsets(WindowInsets.Type.displayCutout()); l = c.left; t = c.top; r = c.right; b = c.bottom; }
        else { DisplayCutout c = i.getDisplayCutout(); if (c != null) { l = c.getSafeInsetLeft(); t = c.getSafeInsetTop(); r = c.getSafeInsetRight(); b = c.getSafeInsetBottom(); } }
        web.evaluateJavascript("(s=>{if(!s)return;s.setProperty('--cut-x','" + Math.round(Math.max(l, r) / d) + "px');s.setProperty('--cut-t','" + Math.round(t / d) + "px');s.setProperty('--cut-b','" + Math.round(b / d) + "px')})(document.documentElement?.style)", null);
    }

    private void fullScreen() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) { c.hide(WindowInsets.Type.systemBars()); c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); }
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    /** Back closes an open page or restarts the shot. With nothing to go back from, it leaves the game. */
    private void back() { if (web == null) { finish(); return; } web.evaluateJavascript("!!(window.onebullet&&onebullet.back())", used -> { if (!"true".equals(used)) moveTaskToBack(true); }); }

    @SuppressWarnings("deprecation") @Override public void onBackPressed() { back(); }
    @Override public void onWindowFocusChanged(boolean has) { super.onWindowFocusChanged(has); if (has) fullScreen(); }
    @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() { if (web != null) web.destroy(); super.onDestroy(); }
}
