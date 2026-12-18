package com.lanawss.bibliotecaobras;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;
import android.util.Log;
import android.widget.RemoteViews;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

final class HotbarNotificationManager {
    private static final String TAG = "HotbarNotification";
    private static final String CHANNEL_ID = "biblioteca-hotbar";
    private static final int NOTIFICATION_ID = 73102;
    private static final String PREFERENCES = "hotbar-notification";
    private static final String SAVED_PAYLOAD = "payload";
    private static final int MAX_IMAGE_BYTES = 4 * 1024 * 1024;

    private final Context context;
    private final NotificationManagerCompat notifications;
    private final ExecutorService imageExecutor = Executors.newSingleThreadExecutor();
    private final AtomicInteger imageRequest = new AtomicInteger();

    HotbarNotificationManager(Context context) {
        this.context = context.getApplicationContext();
        notifications = NotificationManagerCompat.from(this.context);
    }

    void createChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            return;
        }

        NotificationChannel channel = new NotificationChannel(
            CHANNEL_ID,
            context.getString(R.string.hotbar_channel_name),
            NotificationManager.IMPORTANCE_LOW
        );
        channel.setDescription(
            context.getString(R.string.hotbar_channel_description)
        );
        channel.setSound(null, null);
        channel.enableVibration(false);

        NotificationManager manager = context.getSystemService(
            NotificationManager.class
        );
        manager.createNotificationChannel(channel);
    }

    void show(String payload) {
        JSONObject data;
        try {
            data = new JSONObject(payload);
        } catch (JSONException erro) {
            Log.e(TAG, "Dados inválidos para a notificação da hotbar.", erro);
            cancel();
            return;
        }

        if (!data.optBoolean("enabled", false) || !canPostNotifications()) {
            cancel();
            return;
        }

        createChannel();
        savePayload(data);
        int request = imageRequest.incrementAndGet();
        showNotification(data, null);

        String image = data.optString("image", "");
        if (image.isEmpty()) {
            return;
        }

        imageExecutor.execute(() -> {
            Bitmap bitmap = loadImage(image);
            if (bitmap == null || request != imageRequest.get()) {
                return;
            }
            showNotification(data, bitmap);
        });
    }

    void cancel() {
        imageRequest.incrementAndGet();
        notifications.cancel(NOTIFICATION_ID);
        context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
            .edit()
            .remove(SAVED_PAYLOAD)
            .apply();
    }

    void restoreIfEnabled() {
        if (!canPostNotifications()) {
            return;
        }

        String payload = context.getSharedPreferences(
            PREFERENCES,
            Context.MODE_PRIVATE
        ).getString(SAVED_PAYLOAD, null);
        if (payload != null) {
            show(payload);
        }
    }

    boolean canPostNotifications() {
        if (!notifications.areNotificationsEnabled()) {
            return false;
        }
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU
            || ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED;
    }

    private void savePayload(JSONObject data) {
        try {
            JSONObject stored = new JSONObject(data.toString());
            String image = stored.optString("image", "");
            if (image.startsWith("data:")) {
                stored.remove("image");
            }
            context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
                .edit()
                .putString(SAVED_PAYLOAD, stored.toString())
                .apply();
        } catch (JSONException erro) {
            Log.e(TAG, "Não foi possível salvar os dados da hotbar.", erro);
            cancel();
        }
    }

    private void showNotification(JSONObject data, Bitmap cover) {
        String title = data.optString("title", "Biblioteca de Obras");
        int slot = data.optInt("slot", 0);
        int indice = data.optInt("indice", 0);
        int total = data.optInt("total", 1);
        String progress = "Slot " + (slot + 1)
            + " • " + (indice + 1) + "/" + Math.max(total, 1)
            + " • " + data.optString("body", "");

        RemoteViews compact = new RemoteViews(
            context.getPackageName(),
            R.layout.notification_hotbar_collapsed
        );
        RemoteViews expanded = new RemoteViews(
            context.getPackageName(),
            R.layout.notification_hotbar_expanded
        );
        populate(compact, data, title, progress, cover);
        populate(expanded, data, title, progress, cover);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(
            context,
            CHANNEL_ID
        )
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(title)
            .setContentText(progress)
            .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
            .setCustomContentView(compact)
            .setCustomBigContentView(expanded)
            .setContentIntent(pendingIntent(data, null))
            .setCategory(NotificationCompat.CATEGORY_PROGRESS)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE);

        if (cover != null) {
            builder.setLargeIcon(cover);
        }

        notifications.notify(NOTIFICATION_ID, builder.build());
    }

    private void populate(
        RemoteViews views,
        JSONObject data,
        String title,
        String progress,
        Bitmap cover
    ) {
        views.setTextViewText(R.id.hotbar_title, title);
        views.setTextViewText(R.id.hotbar_progress, progress);
        if (cover != null) {
            views.setImageViewBitmap(R.id.hotbar_cover, cover);
        } else {
            views.setImageViewResource(R.id.hotbar_cover, R.drawable.ic_launcher);
        }

        views.setOnClickPendingIntent(
            R.id.hotbar_plus_one,
            pendingIntent(data, "hotbar-plus-one")
        );
        views.setOnClickPendingIntent(
            R.id.hotbar_seen,
            pendingIntent(data, "hotbar-seen")
        );
        views.setOnClickPendingIntent(
            R.id.hotbar_previous,
            pendingIntent(data, "hotbar-previous")
        );
        views.setOnClickPendingIntent(
            R.id.hotbar_next,
            pendingIntent(data, "hotbar-next")
        );
    }

    private PendingIntent pendingIntent(JSONObject data, String action) {
        Intent intent = new Intent(context, MainActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        Uri.Builder uri = Uri.parse(BuildConfig.WEB_APP_URL).buildUpon();
        int requestCode;

        if (action == null) {
            requestCode = NOTIFICATION_ID;
        } else {
            String obraId = data.optString("obraId", "");
            String slot = String.valueOf(data.optInt("slot", 0));
            intent.putExtra("hotbar-action", action);
            intent.putExtra("obra", obraId);
            intent.putExtra("slot", slot);
            uri.appendQueryParameter("hotbar-action", action);
            uri.appendQueryParameter("obra", obraId);
            uri.appendQueryParameter("slot", slot);
            requestCode = (action + obraId + slot).hashCode();
        }

        intent.setData(uri.build());
        return PendingIntent.getActivity(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private Bitmap loadImage(String source) {
        try {
            byte[] bytes;
            if (source.startsWith("data:image/")) {
                int separator = source.indexOf(',');
                if (
                    separator < 0 ||
                    source.length() - separator > MAX_IMAGE_BYTES * 2
                ) {
                    return null;
                }
                bytes = Base64.decode(
                    source.substring(separator + 1),
                    Base64.DEFAULT
                );
            } else {
                URL url = new URL(source);
                if (!"https".equalsIgnoreCase(url.getProtocol())) {
                    return null;
                }

                HttpURLConnection connection =
                    (HttpURLConnection) url.openConnection();
                connection.setConnectTimeout(5000);
                connection.setReadTimeout(5000);
                connection.setInstanceFollowRedirects(true);
                try (InputStream input = connection.getInputStream()) {
                    bytes = readLimited(input);
                } finally {
                    connection.disconnect();
                }
            }

            if (bytes == null || bytes.length > MAX_IMAGE_BYTES) {
                return null;
            }
            BitmapFactory.Options bounds = new BitmapFactory.Options();
            bounds.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(bytes, 0, bytes.length, bounds);

            BitmapFactory.Options options = new BitmapFactory.Options();
            options.inSampleSize = 1;
            while (
                bounds.outWidth / options.inSampleSize > 512 ||
                bounds.outHeight / options.inSampleSize > 512
            ) {
                options.inSampleSize *= 2;
            }
            return BitmapFactory.decodeByteArray(bytes, 0, bytes.length, options);
        } catch (java.io.IOException | IllegalArgumentException erro) {
            Log.w(TAG, "Não foi possível carregar a capa da notificação.", erro);
            return null;
        }
    }

    private byte[] readLimited(InputStream input) throws java.io.IOException {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        byte[] buffer = new byte[8192];
        int total = 0;
        int read;
        while ((read = input.read(buffer)) != -1) {
            total += read;
            if (total > MAX_IMAGE_BYTES) {
                return null;
            }
            output.write(buffer, 0, read);
        }
        return output.toByteArray();
    }
}
