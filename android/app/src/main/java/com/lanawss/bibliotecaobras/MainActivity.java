package com.lanawss.bibliotecaobras;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.ValueCallback;
import android.webkit.WebViewClient;

public final class MainActivity extends Activity {
    private static final int REQUEST_FILE_CHOOSER = 7413;

    private WebView webView;
    private HotbarNotificationManager notificationManager;
    private HotbarNotificationBridge notificationBridge;
    private ValueCallback<Uri[]> fileChooserCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        notificationManager = new HotbarNotificationManager(this);
        notificationManager.createChannel();

        webView = new WebView(this);
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setAllowFileAccess(false);
        webView.getSettings().setAllowContentAccess(true);
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                WebView view,
                ValueCallback<Uri[]> filePathCallback,
                FileChooserParams fileChooserParams
            ) {
                if (fileChooserCallback != null) {
                    fileChooserCallback.onReceiveValue(null);
                }
                fileChooserCallback = filePathCallback;
                try {
                    startActivityForResult(
                        fileChooserParams.createIntent(),
                        REQUEST_FILE_CHOOSER
                    );
                    return true;
                } catch (ActivityNotFoundException erro) {
                    fileChooserCallback = null;
                    return false;
                }
            }
        });
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(
                WebView view,
                WebResourceRequest request
            ) {
                Uri target = request.getUrl();
                if (isAppOrigin(target)) {
                    return false;
                }

                if ("https".equals(target.getScheme())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, target));
                    } catch (ActivityNotFoundException erro) {
                        return true;
                    }
                }
                return true;
            }
        });

        notificationBridge = new HotbarNotificationBridge(
            this,
            notificationManager,
            webView
        );
        webView.addJavascriptInterface(notificationBridge, "NativeHotbar");
        setContentView(webView);

        if (getIntent().hasExtra("hotbar-action")) {
            webView.loadUrl(urlForIntent(getIntent()));
        } else if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(urlForIntent(getIntent()));
        }

        notificationManager.restoreIfEnabled();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (webView != null) {
            webView.loadUrl(urlForIntent(intent));
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        if (webView != null) {
            webView.saveState(outState);
        }
        super.onSaveInstanceState(outState);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQUEST_FILE_CHOOSER && fileChooserCallback != null) {
            Uri[] results = WebChromeClient.FileChooserParams.parseResult(
                resultCode,
                data
            );
            fileChooserCallback.onReceiveValue(results);
            fileChooserCallback = null;
        }
    }

    @Override
    public void onRequestPermissionsResult(
        int requestCode,
        String[] permissions,
        int[] grantResults
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == HotbarNotificationBridge.REQUEST_POST_NOTIFICATIONS) {
            boolean granted = grantResults.length > 0
                && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            notificationBridge.onNotificationPermissionResult(granted);
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (fileChooserCallback != null) {
            fileChooserCallback.onReceiveValue(null);
            fileChooserCallback = null;
        }
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private String urlForIntent(Intent intent) {
        Uri.Builder url = Uri.parse(BuildConfig.WEB_APP_URL).buildUpon();
        String action = intent.getStringExtra("hotbar-action");
        String obraId = intent.getStringExtra("obra");
        String slot = intent.getStringExtra("slot");
        if (action != null && obraId != null) {
            url.appendQueryParameter("hotbar-action", action);
            url.appendQueryParameter("obra", obraId);
            if (slot != null) {
                url.appendQueryParameter("slot", slot);
            }
        } else if (
            intent.hasExtra("hotbar-obra") &&
            intent.hasExtra("hotbar-slot")
        ) {
            url.appendQueryParameter(
                "hotbar-obra",
                intent.getStringExtra("hotbar-obra")
            );
            url.appendQueryParameter(
                "hotbar-slot",
                intent.getStringExtra("hotbar-slot")
            );
        }
        return url.build().toString();
    }

    private boolean isAppOrigin(Uri target) {
        Uri app = Uri.parse(BuildConfig.WEB_APP_URL);
        int appPort = app.getPort() < 0 ? 443 : app.getPort();
        int targetPort = target.getPort() < 0 ? 443 : target.getPort();
        return "https".equals(target.getScheme())
            && app.getHost() != null
            && app.getHost().equals(target.getHost())
            && appPort == targetPort;
    }
}
