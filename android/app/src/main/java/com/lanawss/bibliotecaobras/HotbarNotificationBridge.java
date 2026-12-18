package com.lanawss.bibliotecaobras;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.os.Build;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import androidx.core.content.ContextCompat;

import org.json.JSONException;
import org.json.JSONObject;

public final class HotbarNotificationBridge {
    public static final int REQUEST_POST_NOTIFICATIONS = 7412;
    private static final String TAG = "HotbarNotification";

    private final Activity activity;
    private final HotbarNotificationManager notificationManager;
    private final WebView webView;
    private String pendingPayload;
    private boolean permissionRequestInFlight;

    HotbarNotificationBridge(
        Activity activity,
        HotbarNotificationManager notificationManager,
        WebView webView
    ) {
        this.activity = activity;
        this.notificationManager = notificationManager;
        this.webView = webView;
    }

    @JavascriptInterface
    public void showNotification(String payload) {
        activity.runOnUiThread(() -> showOrRequestPermission(payload));
    }

    @JavascriptInterface
    public void cancelNotification() {
        activity.runOnUiThread(() -> {
            pendingPayload = null;
            notificationManager.cancel();
        });
    }

    private void showOrRequestPermission(String payload) {
        try {
            JSONObject data = new JSONObject(payload);
            if (!data.optBoolean("enabled", false)) {
                notificationManager.cancel();
                return;
            }
        } catch (JSONException erro) {
            Log.e(TAG, "A página enviou dados inválidos para a hotbar.", erro);
            notifyPermissionDenied();
            return;
        }

        boolean permissionMissing =
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
                && ContextCompat.checkSelfPermission(
                    activity,
                    Manifest.permission.POST_NOTIFICATIONS
                ) != PackageManager.PERMISSION_GRANTED;
        if (permissionMissing) {
            if (permissionRequestInFlight) {
                pendingPayload = payload;
                return;
            }

            boolean jaSolicitada = activity
                .getPreferences(Activity.MODE_PRIVATE)
                .getBoolean("permissao-notificacao-solicitada", false);
            if (jaSolicitada) {
                notifyPermissionDenied();
                return;
            }

            pendingPayload = payload;
            permissionRequestInFlight = true;
            activity.getPreferences(Activity.MODE_PRIVATE)
                .edit()
                .putBoolean("permissao-notificacao-solicitada", true)
                .apply();
            activity.requestPermissions(
                new String[] { Manifest.permission.POST_NOTIFICATIONS },
                REQUEST_POST_NOTIFICATIONS
            );
            return;
        }

        if (!notificationManager.canPostNotifications()) {
            notifyPermissionDenied();
            return;
        }

        notificationManager.show(payload);
    }

    void onNotificationPermissionResult(boolean granted) {
        permissionRequestInFlight = false;
        if (pendingPayload == null) {
            return;
        }
        if (
            !granted ||
            !notificationManager.canPostNotifications()
        ) {
            pendingPayload = null;
            notifyPermissionDenied();
            return;
        }

        notificationManager.show(pendingPayload);
        pendingPayload = null;
    }

    private void notifyPermissionDenied() {
        webView.post(() -> webView.evaluateJavascript(
            "window.dispatchEvent(new Event('native-hotbar-permission-denied'))",
            null
        ));
    }
}
