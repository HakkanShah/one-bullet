package com.hakkanshah.onebullet;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Hands the one shared picture to the app the player picks, and nothing else. */
public final class Shot extends ContentProvider {
    static File file(Context c) { return new File(c.getCacheDir(), "one-bullet.jpg"); }
    /** The time is part of the address, so no app shows an older picture. */
    static Uri uri() { return Uri.parse("content://" + BuildConfig.APPLICATION_ID + ".shot/" + System.currentTimeMillis() + "/one-bullet.jpg"); }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return "image/jpeg"; }
    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException { if (!"r".equals(mode)) throw new FileNotFoundException(); return ParcelFileDescriptor.open(file(getContext()), ParcelFileDescriptor.MODE_READ_ONLY); }
    @Override public Cursor query(Uri u, String[] want, String where, String[] args, String order) {
        String[] cols = want != null ? want : new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE}; Object[] row = new Object[cols.length];
        for (int i = 0; i < cols.length; i++) row[i] = OpenableColumns.DISPLAY_NAME.equals(cols[i]) ? "one-bullet.jpg" : OpenableColumns.SIZE.equals(cols[i]) ? file(getContext()).length() : null;
        MatrixCursor c = new MatrixCursor(cols, 1); c.addRow(row); return c;
    }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String where, String[] args) { return 0; }
    @Override public int update(Uri u, ContentValues v, String where, String[] args) { return 0; }
}
