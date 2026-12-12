package com.mathlab.functionworkshop;

import android.app.Activity;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;

/**
 * A deliberately small, dependency-free Android shell for the local FnLog page.
 * The complete app lives in assets/index.html and never needs a network connection
 * for its core features.
 */
public class MainActivity extends Activity {

    private static final int COLOR_BG = Color.rgb(0, 0, 0);
    private static final int COLOR_MINT = Color.rgb(39, 195, 173);
    private static final int COLOR_TEXT = Color.rgb(255, 255, 255);
    private static final int COLOR_MUTED = Color.rgb(142, 142, 147);

    private WebView webView;
    private View splashView;
    private FrameLayout rootView;
    private View errorView;
    private boolean splashHidden = false;
    private boolean pageError = false;

    private static final String PAGE_URL = "file:///android_asset/index.html";
    /* [Beta-3.1] 原生代发请求只允许这两个公开汇率域名 */
    private static final String[] RATE_HOSTS = { "api.exchangerate-api.com", "open.er-api.com" };

    private final Runnable hideSplashRunnable = new Runnable() {
        @Override
        public void run() {
            hideSplash();
        }
    };


    /** 状态栏 / 导航栏跟随页面主题，避免白底上方出现黑边。 */
    private void applySystemBars(boolean light) {
        Window window = getWindow();
        int bg = light ? 0xFFFFFFFF : 0xFF000000;
        window.setStatusBarColor(bg);
        window.setNavigationBarColor(bg);
        View decor = window.getDecorView();
        int flags = decor.getSystemUiVisibility();
        if (light) {
            flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (Build.VERSION.SDK_INT >= 26) {
                flags |= 0x00000010;
            }
        } else {
            flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (Build.VERSION.SDK_INT >= 26) {
                flags &= ~0x00000010;
            }
        }
        decor.setSystemUiVisibility(flags);
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        window.setStatusBarColor(COLOR_BG);
        window.setNavigationBarColor(COLOR_BG);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            int flags = window.getDecorView().getSystemUiVisibility();
            flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            window.getDecorView().setSystemUiVisibility(flags);
        }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(COLOR_BG);

        webView = new WebView(this);
        webView.setBackgroundColor(COLOR_BG);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        configureWebView(webView);
        // [FIX] v1.2: JS 在计算页按返回时通知原生真正结束 Activity。
        webView.addJavascriptInterface(new FnLogBridge(), "FnLogAndroid");

        FrameLayout.LayoutParams webParams = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        );
        root.addView(webView, webParams);

        splashView = buildSplashView();
        root.addView(splashView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));

        setContentView(root);
        rootView = root;

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url == null) return false;
                if (PAGE_URL.equals(url)) {
                    return false;
                }
                Uri uri = Uri.parse(url);
                if (!"https".equalsIgnoreCase(uri.getScheme()) &&
                        !"http".equalsIgnoreCase(uri.getScheme())) {
                    return true;
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Exception ignored) {
                    // Keep the app stable even when no browser is installed.
                }
                return true;
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                super.onPageStarted(view, url, favicon);
                pageError = false; // [Beta-3.1] 重试时重置错误状态
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                super.onReceivedError(view, request, error);
                if (request != null && request.isForMainFrame()) {
                    pageError = true; // [Beta-3.1] 主页面失败时给出提示，而不是黑屏
                    showLoadError();
                }
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                if (pageError) return; // [Beta-3.1] 加载失败时不再隐藏启动页
                view.postDelayed(hideSplashRunnable, 240);
            }
        });
        webView.setWebChromeClient(new WebChromeClient());
        webView.loadUrl(PAGE_URL);

        // Safety net: never leave the native splash covering a usable page.
        webView.postDelayed(hideSplashRunnable, 6000);
    }

    private void configureWebView(WebView view) {
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        // [Beta-3.1] 不再放开 file:// 跨域访问；汇率请求改由原生壳代发（FnLogBridge.fetchRates）。
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
    }

    private View buildSplashView() {
        FrameLayout layer = new FrameLayout(this);
        layer.setBackgroundColor(COLOR_BG);

        LinearLayout column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.setGravity(Gravity.CENTER_HORIZONTAL);

        ImageView mark = new ImageView(this);
        int splashLogoId = getResources().getIdentifier("splash_logo", "drawable", getPackageName());
        if (splashLogoId != 0) mark.setImageResource(splashLogoId);
        mark.setAdjustViewBounds(true);
        mark.setScaleType(ImageView.ScaleType.FIT_CENTER);
        mark.setContentDescription("函数志FnLog 新标识");
        LinearLayout.LayoutParams markParams = new LinearLayout.LayoutParams(dp(90), dp(90));
        column.addView(mark, markParams);

        TextView title = new TextView(this);
        title.setText("函数志FnLog");
        title.setTextColor(COLOR_TEXT);
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 23);
        title.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        title.setLetterSpacing(0.02f);
        title.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams titleParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
        );
        titleParams.topMargin = dp(18);
        column.addView(title, titleParams);

        TextView subtitle = new TextView(this);
        subtitle.setText("FNLOG · LOCAL WORKBENCH");
        subtitle.setTextColor(COLOR_MUTED);
        subtitle.setTextSize(TypedValue.COMPLEX_UNIT_SP, 9);
        subtitle.setLetterSpacing(0.16f);
        subtitle.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams subtitleParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
        );
        subtitleParams.topMargin = dp(6);
        column.addView(subtitle, subtitleParams);

        ProgressBar progress = new ProgressBar(this, null, android.R.attr.progressBarStyleSmall);
        progress.setIndeterminate(true);
        progress.setIndeterminateTintList(ColorStateList.valueOf(COLOR_MINT));
        LinearLayout.LayoutParams progressParams = new LinearLayout.LayoutParams(dp(22), dp(22));
        progressParams.topMargin = dp(27);
        column.addView(progress, progressParams);

        FrameLayout.LayoutParams columnParams = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                Gravity.CENTER
        );
        layer.addView(column, columnParams);

        TextView footer = new TextView(this);
        footer.setText("VERSION Beta 3.1 · APPLE 视觉 · 全新 FN 标识");
        footer.setTextColor(COLOR_MUTED);
        footer.setTextSize(TypedValue.COMPLEX_UNIT_SP, 8);
        footer.setLetterSpacing(0.08f);
        footer.setGravity(Gravity.CENTER);
        FrameLayout.LayoutParams footerParams = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL
        );
        footerParams.bottomMargin = dp(30);
        layer.addView(footer, footerParams);

        return layer;
    }

    private void hideSplash() {
        if (splashHidden || splashView == null) return;
        splashHidden = true;
        splashView.animate()
                .alpha(0f)
                .setDuration(240)
                .withEndAction(new Runnable() {
                    @Override
                    public void run() {
                        if (splashView != null) {
                            splashView.setVisibility(View.GONE);
                        }
                    }
                })
                .start();
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    /* [Beta-3.1] 主页面加载失败时给出可见提示与重试入口 */
    private void showLoadError() {
        if (errorView != null || rootView == null) return;
        splashHidden = true;
        if (splashView != null) splashView.setVisibility(View.GONE);

        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setPadding(dp(28), dp(28), dp(28), dp(28));

        TextView title = new TextView(this);
        title.setText("页面加载失败");
        title.setTextColor(COLOR_TEXT);
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 17);
        title.setGravity(Gravity.CENTER);
        box.addView(title);

        TextView detail = new TextView(this);
        detail.setText("请重试；如果仍然失败，请重新安装应用。");
        detail.setTextColor(COLOR_MUTED);
        detail.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        detail.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams detailParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        detailParams.topMargin = dp(10);
        box.addView(detail, detailParams);

        Button retry = new Button(this);
        retry.setText("重试");
        retry.setAllCaps(false);
        retry.setTextColor(COLOR_BG);
        retry.setBackgroundColor(COLOR_MINT);
        LinearLayout.LayoutParams retryParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, dp(42));
        retryParams.topMargin = dp(22);
        box.addView(retry, retryParams);
        retry.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View view) {
                hideLoadError();
                pageError = false;
                if (webView != null) webView.loadUrl(PAGE_URL);
            }
        });

        errorView = box;
        rootView.addView(box, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
    }

    private void hideLoadError() {
        if (errorView == null || rootView == null) return;
        rootView.removeView(errorView);
        errorView = null;
    }

    /** Called from the local page when Android back is pressed on the calculator tab. */
    private class FnLogBridge {
        /* 页面主题变化时同步系统栏颜色 */
        @JavascriptInterface
        public void setTheme(final boolean light) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    applySystemBars(light);
                }
            });
        }

        @JavascriptInterface
        public void exitApp() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    finish();
                }
            });
        }

        /* [Beta-3.1] 代发汇率请求：仅允许两个公开汇率域名，避免成为任意请求代理 */
        @JavascriptInterface
        public void fetchRates(final String url, final String callbackId) {
            new Thread(new Runnable() {
                @Override
                public void run() {
                    String body = null;
                    String error = null;
                    try {
                        body = fetchAllowed(url);
                    } catch (Exception exception) {
                        error = exception.getMessage() == null ? "network error" : exception.getMessage();
                    }
                    final String resultBody = body;
                    final String resultError = error;
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            if (webView == null) return;
                            String id = jsonQuote(callbackId);
                            String payload = jsonQuote(resultError == null
                                    ? (resultBody == null ? "" : resultBody)
                                    : resultError);
                            String script = "window.__fnlogRateCallbacks && window.__fnlogRateCallbacks["
                                    + id + "] && window.__fnlogRateCallbacks[" + id + "]("
                                    + (resultError == null) + "," + payload + ")";
                            webView.evaluateJavascript(script, null);
                        }
                    });
                }
            }).start();
        }
    }

    private static String fetchAllowed(String url) throws IOException {
        String current = url;
        for (int hop = 0; hop < 4; hop++) {
            URL target = new URL(current);
            if (!isAllowedRateHost(target.getHost())) {
                throw new IOException("host not allowed");
            }
            HttpURLConnection connection = (HttpURLConnection) target.openConnection();
            try {
                connection.setRequestMethod("GET");
                connection.setConnectTimeout(5500);
                connection.setReadTimeout(5500);
                connection.setInstanceFollowRedirects(false);
                connection.setRequestProperty("Accept", "application/json");
                int code = connection.getResponseCode();
                if (code >= 300 && code < 400) {
                    String location = connection.getHeaderField("Location");
                    if (location == null) throw new IOException("bad redirect");
                    current = new URL(target, location).toString();
                    continue;
                }
                if (code < 200 || code >= 300) throw new IOException("HTTP " + code);
                InputStream stream = connection.getInputStream();
                try {
                    ByteArrayOutputStream buffer = new ByteArrayOutputStream();
                    byte[] chunk = new byte[4096];
                    int read;
                    while ((read = stream.read(chunk)) > 0) buffer.write(chunk, 0, read);
                    return buffer.toString("UTF-8");
                } finally {
                    stream.close();
                }
            } finally {
                connection.disconnect();
            }
        }
        throw new IOException("too many redirects");
    }

    private static boolean isAllowedRateHost(String host) {
        if (host == null) return false;
        String normalized = host.toLowerCase(Locale.US);
        for (String allowed : RATE_HOSTS) {
            if (allowed.equals(normalized)) return true;
        }
        return false;
    }

    private static String jsonQuote(String value) {
        if (value == null) return "\"\"";
        StringBuilder out = new StringBuilder(value.length() + 16);
        out.append('"');
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            switch (c) {
                case '"': out.append("\\\""); break;
                case '\\': out.append("\\\\"); break;
                case '\n': out.append("\\n"); break;
                case '\r': out.append("\\r"); break;
                case '\t': out.append("\\t"); break;
                default:
                    if (c < 0x20) out.append(String.format(Locale.US, "\\u%04x", (int) c));
                    else out.append(c);
            }
        }
        out.append('"');
        return out.toString();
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
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            ViewGroup parent = (ViewGroup) webView.getParent();
            if (parent != null) parent.removeView(webView);
            webView.stopLoading();
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
