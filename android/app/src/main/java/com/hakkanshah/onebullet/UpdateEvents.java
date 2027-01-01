package com.hakkanshah.onebullet;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Hears from Android how an install went, and when a new version is in place. */
public class UpdateEvents extends BroadcastReceiver {
    static final String RESULT = "com.hakkanshah.onebullet.RESULT";
    @Override public void onReceive(Context c, Intent i) {
        if (RESULT.equals(i.getAction())) Updates.result(c, i);
        else if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(i.getAction())) Updates.replaced(c);
    }
}
