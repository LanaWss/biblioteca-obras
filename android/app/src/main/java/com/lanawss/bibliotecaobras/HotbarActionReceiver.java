package com.lanawss.bibliotecaobras;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

import org.json.JSONException;

import java.io.IOException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class HotbarActionReceiver extends BroadcastReceiver {
    static final String EXTRA_ACTION = "hotbar-action";
    static final String EXTRA_OBRA = "obra";
    static final String EXTRA_SLOT = "slot";

    private static final String TAG = "HotbarNotification";
    private static final ExecutorService EXECUTOR =
        Executors.newSingleThreadExecutor();

    @Override
    public void onReceive(Context context, Intent intent) {
        PendingResult result = goAsync();
        EXECUTOR.execute(() -> {
            try {
                String action = intent.getStringExtra(EXTRA_ACTION);
                String obraId = intent.getStringExtra(EXTRA_OBRA);
                int slot = intent.getIntExtra(EXTRA_SLOT, -1);
                if (action == null || obraId == null || slot < 0 || slot > 3) {
                    throw new IllegalArgumentException(
                        "Dados inválidos da ação da hotbar."
                    );
                }

                new HotbarNotificationManager(context).executeAction(
                    action,
                    obraId,
                    slot
                );
            } catch (
                IOException |
                JSONException |
                IllegalArgumentException |
                IllegalStateException erro
            ) {
                Log.e(TAG, "Não foi possível executar a ação da hotbar.", erro);
                new HotbarNotificationManager(context).showActionFailure();
            } finally {
                result.finish();
            }
        });
    }
}
