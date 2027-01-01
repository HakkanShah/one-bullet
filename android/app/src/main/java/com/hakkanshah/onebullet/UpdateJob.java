package com.hakkanshah.onebullet;

import android.app.job.JobParameters;
import android.app.job.JobService;

/** Android runs this about once a day, when the phone is online. */
public class UpdateJob extends JobService {
    @Override public boolean onStartJob(JobParameters p) { Updates.background(getApplicationContext(), () -> jobFinished(p, false)); return true; }
    @Override public boolean onStopJob(JobParameters p) { return false; } // tomorrow is soon enough; a part that arrived is kept
}
