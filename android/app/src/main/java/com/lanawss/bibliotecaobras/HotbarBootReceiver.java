package com.lanawss.bibliotecaobras;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public final class HotbarBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) {
            new HotbarNotificationManager(context).restoreIfEnabled();
        }
    }
}
