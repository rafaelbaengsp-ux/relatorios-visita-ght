package com.nitrogear.game;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;

import java.util.concurrent.atomic.AtomicReference;

/** Casca nativa: exibe o jogo (assets/www) em tela cheia e faz a ponte com o YouTube Music. */
public class MainActivity extends Activity {
    // O YouTube identifica apps pelo Referer "https://<id do pacote>"; por isso o jogo é servido nesse domínio.
    private static final String HOST = "com.nitrogear.game";
    private static final String YT_MUSIC = "com.google.android.apps.youtube.music";
    private WebView web;
    private final AtomicReference<String> shared = new AtomicReference<>("");

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        readShare(getIntent());
        createWeb();
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::back);
        }
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void createWeb() {
        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/www/", new WebViewAssetLoader.PathHandler() {
                    private final WebViewAssetLoader.AssetsPathHandler assets =
                            new WebViewAssetLoader.AssetsPathHandler(MainActivity.this);

                    @Override
                    public WebResourceResponse handle(String path) {
                        WebResourceResponse r = assets.handle("www/" + path);
                        // módulos ES exigem um tipo JavaScript, que nem toda versão do Android deduz
                        if (r != null && path.endsWith(".js")) r.setMimeType("text/javascript");
                        return r;
                    }
                })
                .build();
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(0xd2, 0x12, 0x1d));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "NitroAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return loader.shouldInterceptRequest(r.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (!r.isForMainFrame() || HOST.equals(r.getUrl().getHost())) return false;
                openMusicUrl(r.getUrl()); // links do player (ex.: "Assistir no YouTube") saem do jogo
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                v.destroy();
                createWeb(); // recupera se o sistema matar o renderizador por falta de memória
                return true;
            }
        });
        setContentView(web);
        web.loadUrl("https://" + HOST + "/www/index.html");
    }

    private void readShare(Intent i) {
        if (i != null && Intent.ACTION_SEND.equals(i.getAction())) {
            String t = i.getStringExtra(Intent.EXTRA_TEXT);
            if (t != null) shared.set(t.substring(0, Math.min(t.length(), 2000)));
            i.setAction(Intent.ACTION_MAIN);
        }
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        readShare(i);
        if (!shared.get().isEmpty()) js("nitro.shared()");
    }

    private static boolean allowed(Uri u) {
        String h = u.getHost();
        return "https".equals(u.getScheme()) && h != null && (h.equals("youtube.com") || h.endsWith(".youtube.com") || h.equals("youtu.be"));
    }

    private boolean openMusicUrl(Uri u) {
        if (!allowed(u)) return false;
        Intent i = new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            startActivity(new Intent(i).setPackage(YT_MUSIC));
            return true;
        } catch (ActivityNotFoundException noApp) {
            try {
                startActivity(i);
                return true;
            } catch (ActivityNotFoundException none) {
                return false;
            }
        }
    }

    /** Chamado pelo JavaScript. Nenhum método aceita ações fora de música e saída do jogo. */
    private class Bridge {
        @JavascriptInterface
        public String takeSharedText() {
            return shared.getAndSet("");
        }

        @JavascriptInterface
        public boolean openMusic(String url) {
            return url != null && openMusicUrl(Uri.parse(url));
        }

        /** Envia a tecla de mídia ao app que está tocando (YouTube Music). */
        @JavascriptInterface
        public void mediaKey(String k) {
            int code = "next".equals(k) ? KeyEvent.KEYCODE_MEDIA_NEXT : KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE;
            AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
            am.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, code));
            am.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, code));
        }

        @JavascriptInterface
        public void exit() {
            runOnUiThread(MainActivity.this::finish);
        }
    }

    private void js(String code) {
        if (web != null) web.evaluateJavascript("window.nitro&&" + code, null);
    }

    private void back() {
        js("nitro.back()");
    }

    @SuppressLint({"GestureBackNavigation", "MissingSuperCall"})
    @Override
    public void onBackPressed() {
        back();
    }

    @Override
    protected void onPause() {
        js("nitro.pause()");
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        js("nitro.resume()");
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean has) {
        super.onWindowFocusChanged(has);
        if (has) hideBars();
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }
}
