package com.hakkanshah.onebullet;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.os.Build;
import android.util.Log;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.RandomAccessFile;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.HashSet;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Keeps the app up to date from the project's GitHub releases. No server and no account.
 * It looks for a newer release, downloads its APK, checks it, and hands it to Android to install.
 * Nothing is sent except the request itself.
 */
final class Updates {
    private static final String TAG = "OneBulletUpdate", CHANNEL = "updates";
    private static final int DAILY = 1, SOON = 2, NOTE = 1;
    private static final long HOUR = 3_600_000L, MAX_BYTES = 300L << 20;
    private static final ExecutorService WORK = Executors.newSingleThreadExecutor();

    /** What the game shows: idle, checking, latest, found, loading, ready, installing, error. */
    private static volatile String state = "idle", why = "";
    private static volatile int percent;
    private static volatile boolean wanted;
    static volatile boolean onScreen;
    static volatile Runnable changed;

    private Updates() { }

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("updates", Context.MODE_PRIVATE); }
    static boolean auto(Context c) { return prefs(c).getBoolean("auto", true); }

    private static void say(String s, String reason) { state = s; why = reason; Runnable r = changed; if (r != null) r.run(); }

    static String json(Context c) {
        SharedPreferences p = prefs(c);
        try {
            return new JSONObject().put("version", BuildConfig.VERSION_NAME).put("state", state).put("why", why).put("percent", percent)
                .put("next", newer(p.getString("next", ""), BuildConfig.VERSION_NAME) ? p.getString("next", "") : "").put("size", p.getLong("size", 0)).put("notes", p.getString("notes", ""))
                .put("auto", auto(c)).put("alerts", canNotify(c)).put("can", Build.VERSION.SDK_INT < 31 || c.getPackageManager().canRequestPackageInstalls()).toString();
        } catch (JSONException e) { return "{}"; }
    }

    /** The app was opened: tidy up, plan the daily look, and look now if the last one was a while ago. */
    static void opened(Context c) {
        Context a = c.getApplicationContext();
        plan(a);
        WORK.execute(() -> {
            tidy(a);
            if (!newer(prefs(a).getString("next", ""), BuildConfig.VERSION_NAME)) state = "idle";
            else if (state.equals("idle") || state.equals("installing")) say(good(a, file(a)) ? "ready" : "found", "");
            long ago = System.currentTimeMillis() - prefs(a).getLong("looked", 0);
            if (ago < 0 || ago > 6 * HOUR) { look(a, false); if (auto(a) && state.equals("found") && mayDownload(a)) download(a); }
        });
    }

    static void checkNow(Context c) { Context a = c.getApplicationContext(); say("checking", ""); WORK.execute(() -> look(a, true)); }

    /** The player asked for it: download if needed, then let Android ask to install. */
    static void updateNow(Context c) {
        Context a = c.getApplicationContext();
        if (wanted || state.equals("installing")) return;
        wanted = true;
        if (!state.equals("loading")) say(state.equals("ready") ? "installing" : "loading", "");
        WORK.execute(() -> { wanted = false; if (good(a, file(a)) || download(a)) install(a, false); }); // after a download that is already running
    }

    static void setAuto(Context c, boolean on) { prefs(c).edit().putBoolean("auto", on).apply(); plan(c.getApplicationContext()); }

    /** Once a day, with any network. Android picks a good moment. */
    static void plan(Context c) {
        JobScheduler s = c.getSystemService(JobScheduler.class);
        if (s == null) return;
        if (!auto(c)) { s.cancel(DAILY); s.cancel(SOON); return; }
        if (s.getPendingJob(DAILY) != null) return;
        s.schedule(new JobInfo.Builder(DAILY, new ComponentName(c, UpdateJob.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(24 * HOUR, 6 * HOUR).setPersisted(true).build());
    }

    /** The player left the game. If an update is waiting, put it in a little later, if they are still away. */
    static void left(Context c) {
        JobScheduler s = c.getSystemService(JobScheduler.class);
        if (s != null && auto(c) && state.equals("ready")) s.schedule(new JobInfo.Builder(SOON, new ComponentName(c, UpdateJob.class)).setMinimumLatency(5 * 60_000L).setOverrideDeadline(HOUR).build());
    }

    /** The work of the background job. Never touches a game that is being played. */
    static void background(Context a, Runnable done) {
        WORK.execute(() -> {
            try {
                if (!auto(a)) return;
                tidy(a);
                look(a, false);
                String next = prefs(a).getString("next", "");
                if (!newer(next, BuildConfig.VERSION_NAME)) return;
                boolean here = good(a, file(a)) || mayDownload(a) && download(a);
                if (here) say("ready", "");
                if (onScreen) return;
                if (here && Build.VERSION.SDK_INT >= 31 && a.getPackageManager().canRequestPackageInstalls()) install(a, true);
                else tell(a, next, here);
            } finally { done.run(); }
        });
    }

    // ---------- finding a release ----------
    private static boolean look(Context c, boolean asked) {
        if (asked) say("checking", "");
        HttpURLConnection h = null;
        try {
            h = (HttpURLConnection) new URL(BuildConfig.FEED).openConnection();
            h.setConnectTimeout(15_000); h.setReadTimeout(15_000);
            h.setRequestProperty("Accept", "application/vnd.github+json");
            h.setRequestProperty("User-Agent", "OneBullet-Android");
            int code = h.getResponseCode();
            if (code == 404) { prefs(c).edit().putLong("looked", System.currentTimeMillis()).remove("next").apply(); say("latest", ""); return false; } // no release yet
            if (code != 200) throw new IOException("answer " + code);
            JSONObject r = new JSONObject(new String(read(h.getInputStream(), 2 << 20), StandardCharsets.UTF_8));
            String tag = clean(r.getString("tag_name"));
            SharedPreferences.Editor e = prefs(c).edit().putLong("looked", System.currentTimeMillis());
            JSONObject apk = null;
            JSONArray files = r.getJSONArray("assets");
            for (int i = 0; i < files.length() && apk == null; i++) { JSONObject f = files.getJSONObject(i); if (f.getString("name").endsWith(".apk") && f.getString("browser_download_url").startsWith(BuildConfig.FILES)) apk = f; }
            if (!newer(tag, BuildConfig.VERSION_NAME) || apk == null) { e.remove("next").apply(); say("latest", ""); return false; }
            String digest = apk.optString("digest", "");
            if (!tag.equals(prefs(c).getString("next", ""))) e.putLong("since", System.currentTimeMillis());
            e.putString("next", tag).putString("url", apk.getString("browser_download_url")).putLong("size", apk.getLong("size")).putString("sha", digest.startsWith("sha256:") ? digest.substring(7) : "").putString("notes", plain(r.isNull("body") ? "" : r.optString("body", ""))).apply();
            say(good(c, file(c)) ? "ready" : "found", "");
            return true;
        } catch (IOException | JSONException | RuntimeException x) {
            Log.i(TAG, "look: " + x);
            if (asked) say("error", "net"); else if (state.equals("checking")) state = "idle";
            return false;
        } finally { if (h != null) h.disconnect(); }
    }

    /** 1.10 is newer than 1.9. Anything that is not a plain version is never newer. */
    static boolean newer(String a, String b) {
        if (!a.matches("\\d{1,6}(\\.\\d{1,6}){0,3}") || !b.matches("\\d{1,6}(\\.\\d{1,6}){0,3}")) return false;
        String[] x = a.split("\\."), y = b.split("\\.");
        for (int i = 0; i < 4; i++) { int m = i < x.length ? Integer.parseInt(x[i]) : 0, n = i < y.length ? Integer.parseInt(y[i]) : 0; if (m != n) return m > n; }
        return false;
    }
    private static String clean(String tag) { return tag.trim().replaceFirst("^[vV]", ""); }
    /** Release notes as simple lines, without Markdown marks. */
    static String plain(String s) {
        String t = s.replace("\r", "").replaceAll("(?m)^#+\\s*", "").replaceAll("(?m)^\\s*[-*+]\\s+", "• ").replaceAll("[*_`]{1,3}", "").replaceAll("!?\\[([^\\]]*)\\]\\([^)]*\\)", "$1").replaceAll("\\n{2,}", "\n").trim();
        return t.length() > 900 ? t.substring(0, 900).trim() + "…" : t;
    }

    // ---------- getting the file ----------
    private static File dir(Context c) { return new File(c.getCacheDir(), "update"); }
    private static File file(Context c) { return new File(dir(c), clean(prefs(c).getString("next", "none")) + ".apk"); }
    private static void tidy(Context c) { File keep = file(c); File[] all = dir(c).listFiles(); if (all != null) for (File f : all) if (!f.getName().startsWith(keep.getName()) || !newer(prefs(c).getString("next", ""), BuildConfig.VERSION_NAME)) f.delete(); }

    private static boolean download(Context c) {
        SharedPreferences p = prefs(c);
        File out = file(c), part = new File(out.getPath() + ".part");
        long size = p.getLong("size", 0);
        if (good(c, out)) { say("ready", ""); return true; }
        if (size <= 0 || size > MAX_BYTES) { say("error", "file"); return false; }
        percent = 0; say("loading", "");
        HttpURLConnection h = null;
        try {
            dir(c).mkdirs();
            if (dir(c).getUsableSpace() < size * 2 + (20L << 20)) { say("error", "space"); return false; }
            long have = part.length();
            if (have >= size) { part.delete(); have = 0; }
            h = (HttpURLConnection) new URL(p.getString("url", "")).openConnection();
            h.setConnectTimeout(20_000); h.setReadTimeout(30_000);
            h.setRequestProperty("User-Agent", "OneBullet-Android");
            if (have > 0) h.setRequestProperty("Range", "bytes=" + have + "-");
            int code = h.getResponseCode();
            if (code != 200 && code != 206) throw new IOException("answer " + code);
            try (InputStream in = h.getInputStream(); RandomAccessFile w = new RandomAccessFile(part, "rw")) {
                if (code == 200) have = 0;
                w.setLength(have); w.seek(have);
                byte[] b = new byte[1 << 16];
                for (int n; (n = in.read(b)) > 0; ) {
                    w.write(b, 0, n); have += n;
                    if (have > size) throw new IOException("too long");
                    int q = (int) (have * 100 / size);
                    if (q != percent) { percent = q; say("loading", ""); }
                }
            }
            if (have != size) throw new IOException("stopped early");
            if (!part.renameTo(out) || !good(c, out)) { out.delete(); part.delete(); say("error", "file"); return false; }
            say("ready", "");
            return true;
        } catch (IOException | RuntimeException x) {
            Log.i(TAG, "download: " + x);
            say("error", "net"); // the part that arrived is kept, and the next try goes on from there
            return false;
        } finally { if (h != null) h.disconnect(); }
    }

    /** Only a whole, unchanged, newer copy of this same app, signed with the same key. Android checks the key again. */
    private static boolean good(Context c, File f) {
        SharedPreferences p = prefs(c);
        if (!f.isFile() || f.length() != p.getLong("size", -1)) return false;
        try {
            String sha = p.getString("sha", "");
            if (!sha.isEmpty() && !sha.equalsIgnoreCase(hash(f))) return false;
            PackageManager m = c.getPackageManager();
            int flag = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
            PackageInfo a = m.getPackageArchiveInfo(f.getPath(), flag), b = m.getPackageInfo(c.getPackageName(), flag);
            if (a == null || !c.getPackageName().equals(a.packageName) || code(a) <= code(b)) return false;
            Signature[] x = keys(a), y = keys(b);
            return x == null || y == null || new HashSet<>(Arrays.asList(x)).equals(new HashSet<>(Arrays.asList(y)));
        } catch (Exception e) { Log.i(TAG, "file: " + e); return false; }
    }
    @SuppressWarnings("deprecation") private static long code(PackageInfo i) { return Build.VERSION.SDK_INT >= 28 ? i.getLongVersionCode() : i.versionCode; }
    @SuppressWarnings("deprecation") private static Signature[] keys(PackageInfo i) { return Build.VERSION.SDK_INT >= 28 ? i.signingInfo == null ? null : i.signingInfo.getApkContentsSigners() : i.signatures; }
    private static String hash(File f) throws Exception {
        MessageDigest d = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new FileInputStream(f)) { byte[] b = new byte[1 << 16]; for (int n; (n = in.read(b)) > 0; ) d.update(b, 0, n); }
        StringBuilder s = new StringBuilder(); for (byte b : d.digest()) s.append(Character.forDigit(b >> 4 & 15, 16)).append(Character.forDigit(b & 15, 16)); return s.toString();
    }
    private static byte[] read(InputStream in, int max) throws IOException { java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(); byte[] b = new byte[8192]; for (int n; (n = in.read(b)) > 0; ) { o.write(b, 0, n); if (o.size() > max) throw new IOException("too long"); } return o.toByteArray(); }
    /** Wi-Fi at once. Mobile data only if a day went by with no Wi-Fi, and never while roaming or with Data Saver on. */
    private static boolean mayDownload(Context c) {
        ConnectivityManager m = c.getSystemService(ConnectivityManager.class);
        NetworkCapabilities n = m == null ? null : m.getNetworkCapabilities(m.getActiveNetwork());
        if (n == null) return false;
        if (!m.isActiveNetworkMetered()) return true;
        long known = System.currentTimeMillis() - prefs(c).getLong("since", Long.MAX_VALUE);
        return known > 20 * HOUR && m.getRestrictBackgroundStatus() != ConnectivityManager.RESTRICT_BACKGROUND_STATUS_ENABLED && (Build.VERSION.SDK_INT < 28 || n.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_ROAMING));
    }

    // ---------- installing ----------
    /** quiet: in the background. Either way there is no question if the player has allowed installs, on Android 12 and newer. */
    private static void install(Context c, boolean quiet) {
        File f = file(c);
        say("installing", "");
        PackageInstaller i = c.getPackageManager().getPackageInstaller();
        int id = -1;
        try {
            for (PackageInstaller.SessionInfo s : i.getMySessions()) try { i.abandonSession(s.getSessionId()); } catch (RuntimeException old) { /* already gone */ }
            PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            p.setAppPackageName(c.getPackageName()); p.setSize(f.length());
            if (Build.VERSION.SDK_INT >= 31 && c.getPackageManager().canRequestPackageInstalls()) p.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
            id = i.createSession(p);
            try (PackageInstaller.Session s = i.openSession(id)) {
                try (InputStream in = new FileInputStream(f); OutputStream out = s.openWrite("app", 0, f.length())) { byte[] b = new byte[1 << 16]; for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n); s.fsync(out); }
                if (quiet && onScreen) { s.abandon(); say("ready", ""); return; } // the player came back
                Intent back = new Intent(c, UpdateEvents.class).setAction(UpdateEvents.RESULT);
                s.commit(PendingIntent.getBroadcast(c, id, back, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0)).getIntentSender()); // Android writes the result into it
            }
        } catch (IOException | RuntimeException x) {
            Log.w(TAG, "install: " + x);
            if (id >= 0) try { i.abandonSession(id); } catch (RuntimeException gone) { /* nothing to drop */ }
            say("error", "install");
        }
    }

    /** What Android said about the install. */
    static void result(Context c, Intent r) {
        int code = r.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        Log.i(TAG, "result " + code + " " + r.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
        if (code == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent ask = ask(r);
            if (onScreen && ask != null) { c.startActivity(ask.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return; }
            int id = r.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, -1);
            try { c.getPackageManager().getPackageInstaller().abandonSession(id); } catch (RuntimeException gone) { /* nothing to drop */ }
            say("ready", "");
            tell(c, prefs(c).getString("next", ""), true);
        } else if (code == PackageInstaller.STATUS_FAILURE_ABORTED) { if (good(c, file(c))) say("ready", ""); }
        else if (code == PackageInstaller.STATUS_FAILURE_STORAGE) say("error", "space");
        else if (code != PackageInstaller.STATUS_SUCCESS) say("error", "install");
    }
    @SuppressWarnings("deprecation") private static Intent ask(Intent r) { return Build.VERSION.SDK_INT >= 33 ? r.getParcelableExtra(Intent.EXTRA_INTENT, Intent.class) : (Intent) r.getParcelableExtra(Intent.EXTRA_INTENT); }

    /** The question was closed without a choice. */
    static void back(Context c) {
        Context a = c.getApplicationContext();
        if (!state.equals("installing")) return;
        new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> { if (state.equals("installing") && onScreen) WORK.execute(() -> say(good(a, file(a)) ? "ready" : "found", "")); }, 4000); // if they said yes, Android closes the app before this
    }

    /** The new version is in. */
    static void replaced(Context c) {
        SharedPreferences p = prefs(c);
        p.edit().remove("next").remove("told").apply();
        File[] all = dir(c).listFiles(); if (all != null) for (File f : all) f.delete();
        NotificationManager m = c.getSystemService(NotificationManager.class); if (m != null) m.cancel(NOTE);
        plan(c);
        note(c, c.getString(R.string.updated, BuildConfig.VERSION_NAME), c.getString(R.string.play), false);
    }

    // ---------- notifications ----------
    static boolean canNotify(Context c) { NotificationManager m = c.getSystemService(NotificationManager.class); return m != null && m.areNotificationsEnabled(); }
    /** Once for each version, not every day. */
    private static void tell(Context c, String next, boolean here) {
        SharedPreferences p = prefs(c);
        String key = next + here;
        if (next.isEmpty() || key.equals(p.getString("told", ""))) return;
        if (note(c, c.getString(here ? R.string.ready : R.string.available, next), c.getString(R.string.tap), true)) p.edit().putString("told", key).apply();
    }
    private static boolean note(Context c, String title, String text, boolean update) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        if (m == null || !m.areNotificationsEnabled()) return false;
        m.createNotificationChannel(new NotificationChannel(CHANNEL, c.getString(R.string.channel), NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent open = PendingIntent.getActivity(c, update ? 1 : 2, new Intent(c, MainActivity.class).setAction(update ? MainActivity.UPDATE : Intent.ACTION_MAIN).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_note).setColor(0xFFEE1628).setContentTitle(title).setContentText(text).setContentIntent(open).setAutoCancel(true).setOnlyAlertOnce(true);
        if (update) b.addAction(new Notification.Action.Builder(null, c.getString(R.string.update), open).build());
        m.notify(NOTE, b.build());
        return true;
    }
}
