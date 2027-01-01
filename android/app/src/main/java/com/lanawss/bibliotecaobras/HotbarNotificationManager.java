package com.lanawss.bibliotecaobras;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;
import android.util.Log;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.media.app.NotificationCompat.MediaStyle;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.TreeSet;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

final class HotbarNotificationManager {
    private static final String TAG = "HotbarNotification";
    private static final String CHANNEL_ID = "biblioteca-hotbar-v2";
    private static final int NOTIFICATION_ID = 73102;
    private static final String PREFERENCES = "hotbar-notification";
    private static final String SAVED_PAYLOAD = "payload";
    private static final String SAVED_HOTBAR_TOKEN = "hotbar-token";
    private static final String LEGACY_AUTH_TOKEN = "auth-token";
    private static final int MAX_IMAGE_BYTES = 4 * 1024 * 1024;
    private static final int MAX_NOTIFICATION_IMAGE_DIMENSION = 320;
    private static final int MAX_API_RESPONSE_BYTES = 12 * 1024 * 1024;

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
            NotificationManager.IMPORTANCE_DEFAULT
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

    boolean show(String payload) {
        JSONObject data;
        try {
            data = new JSONObject(payload);
        } catch (JSONException erro) {
            Log.e(TAG, "Dados inválidos para a notificação da hotbar.", erro);
            cancel();
            return false;
        }

        if (!data.optBoolean("enabled", false) || !canPostNotifications()) {
            cancel();
            return false;
        }

        createChannel();
        savePayload(data);
        int request = imageRequest.incrementAndGet();
        showNotification(data, null);

        String image = data.optString("image", "");
        if (image.isEmpty()) {
            return true;
        }

        imageExecutor.execute(() -> {
            Bitmap bitmap = loadImage(image);
            if (bitmap == null || request != imageRequest.get()) {
                return;
            }
            showNotification(data, bitmap);
        });
        return true;
    }

    void cancel() {
        imageRequest.incrementAndGet();
        notifications.cancel(NOTIFICATION_ID);
        context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
            .edit()
            .remove(SAVED_PAYLOAD)
            .remove(SAVED_HOTBAR_TOKEN)
            .remove(LEGACY_AUTH_TOKEN)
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

    void executeAction(String action, String obraId, int slot)
        throws java.io.IOException, JSONException {
        SharedPreferences preferences = context.getSharedPreferences(
            PREFERENCES,
            Context.MODE_PRIVATE
        );
        String savedPayload = preferences.getString(SAVED_PAYLOAD, null);
        String hotbarToken = preferences.getString(SAVED_HOTBAR_TOKEN, null);
        if (hotbarToken == null || hotbarToken.isEmpty()) {
            hotbarToken = preferences.getString(LEGACY_AUTH_TOKEN, null);
        }
        if (
            savedPayload == null ||
            hotbarToken == null ||
            hotbarToken.isEmpty()
        ) {
            throw new IllegalStateException("Sessão da hotbar indisponível.");
        }

        JSONObject payload = new JSONObject(savedPayload);
        if (
            !obraId.equals(payload.optString("obraId")) ||
            slot != payload.optInt("slot", -1)
        ) {
            throw new IllegalStateException("A notificação da hotbar foi atualizada.");
        }

        if (
            "hotbar-next".equals(action) ||
            "hotbar-previous".equals(action)
        ) {
            JSONArray obraIds = payload.optJSONArray("obraIds");
            if (obraIds == null || obraIds.length() < 2) {
                return;
            }

            int currentIndex = indexOf(obraIds, obraId);
            if (currentIndex < 0) {
                throw new IllegalStateException("A obra não está mais no slot.");
            }
            int direction = "hotbar-next".equals(action) ? 1 : -1;
            int nextIndex = (
                currentIndex + direction + obraIds.length()
            ) % obraIds.length();
            JSONObject obra = requestWork(
                "GET",
                obraIds.getString(nextIndex),
                null,
                hotbarToken
            );
            updateNotificationFromWork(
                payload,
                obra,
                nextIndex,
                obraIds.length()
            );
            return;
        }

        JSONObject obra = requestWork("GET", obraId, null, hotbarToken);
        JSONObject update = criarAtualizacaoProgresso(obra, action);
        JSONArray obraIds = payload.optJSONArray("obraIds");
        int total = obraIds == null ? 1 : Math.max(1, obraIds.length());
        if (update == null) {
            updateNotificationFromWork(
                payload,
                obra,
                payload.optInt("indice", 0),
                total
            );
            return;
        }

        JSONObject resultado = requestWork("PATCH", obraId, update, hotbarToken);
        if (resultado.has("temporadas")) {
            obra.put("temporadas", resultado.get("temporadas"));
        }
        if (resultado.has("volumes")) {
            obra.put("volumes", resultado.get("volumes"));
        }

        updateNotificationFromWork(
            payload,
            obra,
            payload.optInt("indice", 0),
            total
        );
    }

    void showActionFailure() {
        String payload = context.getSharedPreferences(
            PREFERENCES,
            Context.MODE_PRIVATE
        ).getString(SAVED_PAYLOAD, null);
        if (payload == null) {
            return;
        }

        try {
            JSONObject data = new JSONObject(payload);
            data.put(
                "body",
                "Ação não concluída. Toque para abrir o aplicativo."
            );
            show(data.toString());
        } catch (JSONException erro) {
            Log.e(TAG, "Não foi possível mostrar a falha da ação.", erro);
        }
    }

    boolean canPostNotifications() {
        if (!notifications.areNotificationsEnabled()) {
            return false;
        }
        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) != PackageManager.PERMISSION_GRANTED
        ) {
            return false;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = context.getSystemService(
                NotificationManager.class
            );
            NotificationChannel channel = manager.getNotificationChannel(
                CHANNEL_ID
            );
            return channel == null ||
                channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
        }
        return true;
    }

    private void savePayload(JSONObject data) {
        try {
            JSONObject stored = new JSONObject(data.toString());
            String hotbarToken = stored.optString("hotbarToken", "");
            if (hotbarToken.isEmpty()) {
                hotbarToken = stored.optString("authToken", "");
            }
            if (!hotbarToken.isEmpty()) {
                context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
                    .edit()
                    .putString(SAVED_HOTBAR_TOKEN, hotbarToken)
                    .remove(LEGACY_AUTH_TOKEN)
                    .apply();
            }
            stored.remove("hotbarToken");
            stored.remove("authToken");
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

        NotificationCompat.Builder builder = new NotificationCompat.Builder(
            context,
            CHANNEL_ID
        )
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(title)
            .setContentText(progress)
            .setContentIntent(pendingIntent(data, null))
            .setCategory(NotificationCompat.CATEGORY_PROGRESS)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE);

        if (cover != null) {
            builder.setLargeIcon(cover);
        }
        builder
            .addAction(
                R.drawable.ic_hotbar_previous,
                context.getString(R.string.hotbar_action_previous),
                pendingIntent(data, "hotbar-previous")
            )
            .addAction(
                R.drawable.ic_hotbar_increment,
                context.getString(R.string.hotbar_action_increment),
                pendingIntent(data, "hotbar-plus-one")
            )
            .addAction(
                R.drawable.ic_hotbar_seen,
                context.getString(R.string.hotbar_action_seen),
                pendingIntent(data, "hotbar-seen")
            )
            .addAction(
                R.drawable.ic_hotbar_next,
                context.getString(R.string.hotbar_action_next),
                pendingIntent(data, "hotbar-next")
            )
            .setStyle(
                new MediaStyle().setShowActionsInCompactView(1, 2)
            );

        notifications.notify(NOTIFICATION_ID, builder.build());
    }

    private PendingIntent pendingIntent(JSONObject data, String action) {
        String obraId = data.optString("obraId", "");
        String slot = String.valueOf(data.optInt("slot", 0));
        Uri.Builder uri = Uri.parse(BuildConfig.WEB_APP_URL).buildUpon();
        int requestCode;

        if (action == null) {
            requestCode = NOTIFICATION_ID;
            Intent intent = new Intent(context, MainActivity.class)
                .addFlags(
                    Intent.FLAG_ACTIVITY_CLEAR_TOP |
                    Intent.FLAG_ACTIVITY_SINGLE_TOP
                )
                .putExtra("hotbar-obra", obraId)
                .putExtra("hotbar-slot", slot);
            uri.appendQueryParameter("hotbar-obra", obraId);
            uri.appendQueryParameter("hotbar-slot", slot);
            intent.setData(uri.build());
            return PendingIntent.getActivity(
                context,
                requestCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
        } else {
            Intent intent = new Intent(context, HotbarActionReceiver.class)
                .setAction("com.lanawss.bibliotecaobras.HOTBAR_ACTION")
                .putExtra(HotbarActionReceiver.EXTRA_ACTION, action)
                .putExtra(HotbarActionReceiver.EXTRA_OBRA, obraId)
                .putExtra(HotbarActionReceiver.EXTRA_SLOT, data.optInt("slot", 0));
            uri.appendQueryParameter("hotbar-action", action);
            uri.appendQueryParameter("obra", obraId);
            uri.appendQueryParameter("slot", slot);
            requestCode = (action + obraId + slot).hashCode();
            intent.setData(uri.build());
            return PendingIntent.getBroadcast(
                context,
                requestCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
        }
    }

    private int indexOf(JSONArray obraIds, String obraId)
        throws JSONException {
        for (int indice = 0; indice < obraIds.length(); indice++) {
            if (obraId.equals(obraIds.getString(indice))) {
                return indice;
            }
        }
        return -1;
    }

    private JSONObject requestWork(
        String method,
        String obraId,
        JSONObject body,
        String authToken
    ) throws java.io.IOException, JSONException {
        if (!obraId.matches("\\d+")) {
            throw new java.io.IOException("Identificador de obra inválido.");
        }

        URL url = new URL(
            Uri.parse(BuildConfig.WEB_APP_URL)
                .buildUpon()
                .appendPath("obras")
                .appendPath(obraId)
                .build()
                .toString()
        );
        HttpURLConnection connection = (HttpURLConnection) url.openConnection();
        connection.setConnectTimeout(2000);
        connection.setReadTimeout(2000);
        connection.setRequestMethod(method);
        connection.setRequestProperty("Accept", "application/json");
        connection.setRequestProperty(
            "Authorization",
            "Bearer " + authToken
        );

        try {
            if (body != null) {
                connection.setDoOutput(true);
                connection.setRequestProperty(
                    "Content-Type",
                    "application/json; charset=utf-8"
                );
                try (
                    OutputStream output = connection.getOutputStream()
                ) {
                    output.write(body.toString().getBytes(StandardCharsets.UTF_8));
                }
            }

            int status = connection.getResponseCode();
            InputStream responseStream = status >= 200 && status < 300
                ? connection.getInputStream()
                : connection.getErrorStream();
            String response = "";
            if (responseStream != null) {
                try (InputStream input = responseStream) {
                    response = new String(
                        readApiResponse(input),
                        StandardCharsets.UTF_8
                    );
                }
            }
            if (status < 200 || status >= 300) {
                throw new java.io.IOException(
                    "Servidor recusou a ação da hotbar (HTTP " + status + ")."
                );
            }
            return new JSONObject(response);
        } finally {
            connection.disconnect();
        }
    }

    private byte[] readApiResponse(InputStream input)
        throws java.io.IOException {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        byte[] buffer = new byte[8192];
        int total = 0;
        int read;
        while ((read = input.read(buffer)) != -1) {
            total += read;
            if (total > MAX_API_RESPONSE_BYTES) {
                throw new java.io.IOException(
                    "Resposta da API excedeu o limite da ação."
                );
            }
            output.write(buffer, 0, read);
        }
        return output.toByteArray();
    }

    private JSONObject criarAtualizacaoProgresso(JSONObject obra, String action)
        throws JSONException {
        String tipo = obra.optString("tipo", "");
        if ("hotbar-plus-one".equals(action)) {
            boolean anime = "anime".equals(tipo) || "ambos".equals(tipo);
            if (!anime && !"manga".equals(tipo)) {
                throw new JSONException("Tipo de obra inválido.");
            }
            String campo = anime ? "temporadas" : "volumes";
            JSONArray itens = lerItens(obra, campo);
            avancarProgresso(itens, anime);
            return new JSONObject().put(campo, itens);
        }

        if ("hotbar-seen".equals(action)) {
            boolean anime = "anime".equals(tipo) || "ambos".equals(tipo);
            if (anime) {
                JSONArray temporadas = lerItens(obra, "temporadas");
                if (marcarPrimeiroPendente(temporadas, true)) {
                    return new JSONObject().put("temporadas", temporadas);
                }
            }
            if ("manga".equals(tipo) || "ambos".equals(tipo)) {
                JSONArray volumes = lerItens(obra, "volumes");
                if (marcarPrimeiroPendente(volumes, false)) {
                    return new JSONObject().put("volumes", volumes);
                }
            }
            return null;
        }

        throw new IllegalArgumentException("Ação da hotbar desconhecida.");
    }

    private JSONArray lerItens(JSONObject obra, String campo)
        throws JSONException {
        Object valor = obra.opt(campo);
        if (valor == null || valor == JSONObject.NULL) {
            return new JSONArray();
        }
        if (valor instanceof JSONArray) {
            return (JSONArray) valor;
        }
        if (valor instanceof String) {
            String conteudo = ((String) valor).trim();
            return conteudo.isEmpty() ? new JSONArray() : new JSONArray(conteudo);
        }
        throw new JSONException("Lista de progresso inválida.");
    }

    private void avancarProgresso(JSONArray itens, boolean anime)
        throws JSONException {
        if (itens.length() == 0) {
            JSONObject primeiro = new JSONObject()
                .put("numero", 1)
                .put("inicio", 1)
                .put("vistos", new JSONArray().put(1));
            primeiro.put(anime ? "episodios" : "fim", 1);
            itens.put(primeiro);
            return;
        }

        JSONObject ultimo = itens.optJSONObject(itens.length() - 1);
        if (ultimo == null) {
            throw new JSONException("Item de progresso inválido.");
        }

        int inicio = anime ? inicioTemporada(ultimo) : ultimo.optInt("inicio", 0);
        int limiteAtual = anime
            ? inicio + ultimo.optInt("episodios", 0) - 1
            : ultimo.optInt("fim", 0);
        TreeSet<Integer> vistos = lerVistos(ultimo);
        int maior = Math.max(limiteAtual, inicio - 1);
        if (!vistos.isEmpty()) {
            maior = Math.max(maior, vistos.last());
        }
        int proximo = maior + 1;

        if (anime) {
            ultimo.put("episodios", proximo - inicio + 1);
        } else {
            ultimo.put("fim", proximo);
        }
        vistos.add(proximo);
        salvarVistos(ultimo, vistos);
    }

    private boolean marcarPrimeiroPendente(JSONArray itens, boolean anime)
        throws JSONException {
        for (int indice = 0; indice < itens.length(); indice++) {
            JSONObject item = itens.optJSONObject(indice);
            if (item == null) {
                throw new JSONException("Item de progresso inválido.");
            }

            int inicio = anime
                ? inicioTemporada(item)
                : item.optInt("inicio", 0);
            int fim = anime
                ? inicio + item.optInt("episodios", 0) - 1
                : item.optInt("fim", 0);
            int total = fim - inicio + 1;
            if (total <= 0) {
                continue;
            }

            TreeSet<Integer> vistos = filtrarVistos(lerVistos(item), inicio, fim);
            if (vistos.size() >= total) {
                continue;
            }

            int proximo = inicio;
            while (vistos.contains(proximo)) {
                proximo++;
            }
            vistos.add(proximo);
            salvarVistos(item, vistos);
            return true;
        }
        return false;
    }

    private int inicioTemporada(JSONObject temporada) {
        int inicio = temporada.optInt("inicio", 1);
        return inicio == 0 ? 1 : inicio;
    }

    private TreeSet<Integer> lerVistos(JSONObject item) throws JSONException {
        TreeSet<Integer> vistos = new TreeSet<>();
        JSONArray valores = item.optJSONArray("vistos");
        if (valores == null) {
            return vistos;
        }

        for (int indice = 0; indice < valores.length(); indice++) {
            Object valor = valores.get(indice);
            try {
                vistos.add(
                    valor instanceof Number
                        ? ((Number) valor).intValue()
                        : Integer.parseInt(String.valueOf(valor))
                );
            } catch (NumberFormatException erro) {
                throw new JSONException("Número visto inválido.");
            }
        }
        return vistos;
    }

    private TreeSet<Integer> filtrarVistos(
        TreeSet<Integer> vistos,
        int inicio,
        int fim
    ) {
        TreeSet<Integer> validos = new TreeSet<>();
        for (Integer numero : vistos) {
            if (numero >= inicio && numero <= fim) {
                validos.add(numero);
            }
        }
        return validos;
    }

    private void salvarVistos(JSONObject item, TreeSet<Integer> vistos)
        throws JSONException {
        JSONArray valores = new JSONArray();
        for (Integer numero : vistos) {
            valores.put(numero);
        }
        item.put("vistos", valores);
    }

    private void updateNotificationFromWork(
        JSONObject payload,
        JSONObject obra,
        int indice,
        int total
    ) throws JSONException {
        String titulo = obra.optString("titulo_exibicao", "");
        if (titulo.isEmpty() || "principal".equals(titulo)) {
            titulo = obra.optString("title", "Biblioteca de Obras");
        }

        int[] progresso = calcularProgresso(obra);
        payload.put("obraId", obra.optString("id"));
        payload.put("title", titulo);
        payload.put("body", "Progresso " + progresso[0] + "/" + progresso[1]);
        payload.put("image", imagemPreferida(obra));
        payload.put("indice", indice);
        payload.put("total", total);
        show(payload.toString());
    }

    private int[] calcularProgresso(JSONObject obra) throws JSONException {
        String tipo = obra.optString("tipo", "");
        int vistos = 0;
        int total = 0;

        if ("anime".equals(tipo) || "ambos".equals(tipo)) {
            JSONArray temporadas = lerItens(obra, "temporadas");
            for (int indice = 0; indice < temporadas.length(); indice++) {
                JSONObject temporada = temporadas.optJSONObject(indice);
                if (temporada == null) {
                    throw new JSONException("Temporada inválida.");
                }
                int inicio = inicioTemporada(temporada);
                int fim = inicio + temporada.optInt("episodios", 0) - 1;
                TreeSet<Integer> todosVistos = lerVistos(temporada);
                if (!todosVistos.isEmpty()) {
                    fim = Math.max(fim, todosVistos.last());
                }
                fim = Math.max(inicio - 1, fim);
                total += Math.max(0, fim - inicio + 1);
                vistos += filtrarVistos(todosVistos, inicio, fim).size();
            }
        }

        if ("manga".equals(tipo) || "ambos".equals(tipo)) {
            JSONArray volumes = lerItens(obra, "volumes");
            TreeSet<Integer> capitulosVistos = new TreeSet<>();
            int fimDaObra = 0;
            for (int indice = 0; indice < volumes.length(); indice++) {
                JSONObject volume = volumes.optJSONObject(indice);
                if (volume == null) {
                    throw new JSONException("Volume inválido.");
                }
                int fim = volume.optInt("fim", 0);
                TreeSet<Integer> vistosDoVolume = lerVistos(volume);
                if (!vistosDoVolume.isEmpty()) {
                    fim = Math.max(fim, vistosDoVolume.last());
                }
                fimDaObra = Math.max(fimDaObra, fim);
                capitulosVistos.addAll(
                    filtrarVistos(vistosDoVolume, 1, fimDaObra)
                );
            }
            total += fimDaObra;
            vistos += capitulosVistos.size();
        }

        return new int[] { vistos, total };
    }

    private String imagemPreferida(JSONObject obra) {
        String preferencia = obra.optString("imagem_preferencia", "url");
        String imagem = "arquivo".equals(preferencia)
            ? obra.optString("imagem_arquivo", "")
            : obra.optString("imagem", "");
        if (imagem.isEmpty()) {
            imagem = obra.optString("imagem", "");
            if (imagem.isEmpty()) {
                imagem = obra.optString("imagem_arquivo", "");
            }
        }
        if (
            imagem.startsWith("data:image/") ||
            imagem.startsWith("https://")
        ) {
            return imagem;
        }
        return "";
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
                bounds.outWidth / options.inSampleSize >
                    MAX_NOTIFICATION_IMAGE_DIMENSION ||
                bounds.outHeight / options.inSampleSize >
                    MAX_NOTIFICATION_IMAGE_DIMENSION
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
