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

    @JavascriptInterface
    public int getInstalledVersionCode() {
        return BuildConfig.VERSION_CODE;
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

            pendingPayload = payload;
            permissionRequestInFlight = true;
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

        postNotification(payload);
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

        postNotification(pendingPayload);
        pendingPayload = null;
    }

    private void postNotification(String payload) {
        try {
            if (!notificationManager.show(payload)) {
                notifyPermissionDenied();
            }
        } catch (IllegalArgumentException | SecurityException erro) {
            Log.e(TAG, "O Android recusou a notificação da hotbar.", erro);
            webView.post(() -> webView.evaluateJavascript(
                "window.dispatchEvent(new Event('native-hotbar-error'))",
                null
            ));
        }
    }

    private void notifyPermissionDenied() {
        webView.post(() -> webView.evaluateJavascript(
            "window.dispatchEvent(new Event('native-hotbar-permission-denied'))",
            null
        ));
    }
}
