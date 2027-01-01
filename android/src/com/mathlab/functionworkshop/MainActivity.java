package com.mathlab.functionworkshop;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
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

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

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
    private FrameLayout rootView;
    private View errorView;
    private boolean pageError = false;

    private static final String PAGE_URL = "file:///android_asset/index.html";
    /* [Beta-3.1] 原生代发请求只允许这两个公开汇率域名 */
    private static final String[] RATE_HOSTS = { "api.exchangerate-api.com", "open.er-api.com" };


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
                super.onPageStarted(view, url, favicon);ready=false;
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
                super.onPageFinished(view, url);if(PAGE_URL.equals(url)){ready=true;dispatch(getIntent());}
            }
        });
        webView.setWebChromeClient(new WebChromeClient(){
            public boolean onShowFileChooser(WebView view,android.webkit.ValueCallback<Uri[]> cb,FileChooserParams params){
                if(chooser!=null)chooser.onReceiveValue(null);
                chooser=cb;
                try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),33);return true;}
                catch(Exception ex){chooser=null;return false;}
            }
        });
        webView.loadUrl(PAGE_URL);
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

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    /* [Beta-3.1] 主页面加载失败时给出可见提示与重试入口 */
    private void showLoadError() {
        if (errorView != null || rootView == null) return;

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
    private boolean ready;
    private android.webkit.ValueCallback<Uri[]> chooser;
    @Override protected void onActivityResult(int req,int code,Intent data){
        super.onActivityResult(req,code,data);
        if(req==33&&chooser!=null){
            Uri u=code==RESULT_OK&&data!=null?data.getData():null;
            chooser.onReceiveValue(u!=null&&"content".equals(u.getScheme())?new Uri[]{u}:null);
            chooser=null;
        }
    }
    protected void onNewIntent(Intent i){
        super.onNewIntent(i);setIntent(i);if(ready)dispatch(i);
    }
    private void dispatch(Intent i){
        if(i==null)return;
        String a=i.getAction();
        if(Intent.ACTION_SEND.equals(a)&&"text/plain".equals(i.getType())){
            CharSequence text=i.getCharSequenceExtra(Intent.EXTRA_TEXT);
            if(text==null)return;
            if(text.length()>2000){
                android.widget.Toast.makeText(this,label("share_too_long"),android.widget.Toast.LENGTH_LONG).show();setIntent(new Intent());return;
            }
            String s=text.toString();
            new android.app.AlertDialog.Builder(this).setTitle("FnLog").setMessage(s)
              .setPositiveButton(label("solve"),(d,k)->send("solve",s))
              .setNegativeButton(label("notes"),(d,k)->send("notes",s))
              .setNeutralButton("ƒ(x)",(d,k)->send("graph",s)).show();
        }else if(a!=null&&a.startsWith(getPackageName()+".")){
            String key=a.substring(getPackageName().length()+1);
            if(key.matches("timer|notes|solve|calc|toggleTimer")){
                send("toggleTimer".equals(key)?"toggle":key,"");
            }
        }
        setIntent(new Intent());
    }
    private String label(String name){return getString(getResources().getIdentifier(name,"string",getPackageName()));}
    private void send(String key,String text){
        webView.evaluateJavascript("window.receiveFnLog("+org.json.JSONObject.quote(key)+","+org.json.JSONObject.quote(text)+")",null);
    }
    private class FnLogBridge {
        @JavascriptInterface public long uptimeMs(){return android.os.SystemClock.elapsedRealtime();}
        @JavascriptInterface public int bootCount(){return ClockService.bootCount(MainActivity.this);}
        @JavascriptInterface public void syncClockPlan(String json){
            runOnUiThread(()->{
                try{
                    org.json.JSONObject p=new org.json.JSONObject(json);
                    if("running".equals(p.optString("state"))&&Build.VERSION.SDK_INT>=33&&p.optBoolean("alert",true)){
                        android.content.SharedPreferences pref=getSharedPreferences("clock",0);
                        if(!pref.getBoolean("asked",false)){
                            pref.edit().putBoolean("asked",true).apply();
                            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},54);
                        }
                    }
                    ClockService.sync(MainActivity.this,p);
                    if(webView!=null)webView.evaluateJavascript("window.nativeClockFailed=false",null);
                }catch(Exception e){if(webView!=null)webView.evaluateJavascript("window.clockUnavailable?.()",null);}
            });
        }
        @JavascriptInterface public void printNote(String text){
            runOnUiThread(()->{
                WebView print=new WebView(MainActivity.this);
                print.setWebViewClient(new WebViewClient(){
                    public void onPageFinished(WebView v,String url){
                        android.print.PrintManager pm=getSystemService(android.print.PrintManager.class);
                        if(pm!=null)pm.print("FnLog",v.createPrintDocumentAdapter("FnLog"),null);
                    }
                });
                print.loadDataWithBaseURL(null,"<meta charset=utf-8><pre style='white-space:pre-wrap;overflow-wrap:anywhere'>"+android.text.TextUtils.htmlEncode(text)+"</pre>","text/html","UTF-8",null);
            });
        }

        /* [4.2] 计算器按键轻触反馈，跟随系统触摸反馈设置 */
        @JavascriptInterface
        public void hapticTap() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (webView != null) {
                        webView.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
                    }
                }
            });
        }

        /* [Beta-4.0] 备份/导出：写入系统下载目录，避免 WebView 只能复制到剪贴板 */
        @JavascriptInterface
        public boolean saveFile(final String filename, final String text) {
            if (text == null) return false;
            try {
                String safe = (filename == null || filename.trim().isEmpty())
                        ? "FnLog-export.json"
                        : filename.replaceAll("[^A-Za-z0-9._-]", "_");
                byte[] bytes = text.getBytes(StandardCharsets.UTF_8);
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues values = new ContentValues();
                    values.put("display_name", safe);
                    values.put("mime_type",safe.endsWith(".md")?"text/markdown":"application/json");
                    values.put("relative_path", Environment.DIRECTORY_DOWNLOADS);
                    values.put("is_pending",1);
                    Uri uri = getContentResolver().insert(Uri.parse("content://media/external/downloads"), values);
                    if(uri==null)return false;
                    boolean success=false;
                    try{
                        try(OutputStream out=getContentResolver().openOutputStream(uri)){
                            if(out==null)return false;
                            out.write(bytes);out.flush();
                        }
                        ContentValues done=new ContentValues();done.put("is_pending",0);
                        success=getContentResolver().update(uri,done,null,null)>0;
                        return success;
                    }finally{if(!success)try{getContentResolver().delete(uri,null,null);}catch(Exception ignored){}}
                }
                File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (dir == null) return false;
                if (!dir.exists()) dir.mkdirs();
                File target=new File(dir,safe),temp=File.createTempFile(".fnlog-", ".tmp",dir);
                try{
                    try(FileOutputStream out=new FileOutputStream(temp)){out.write(bytes);out.getFD().sync();}
                    return temp.renameTo(target);
                }finally{if(temp.exists())temp.delete();}
            } catch (Exception exception) {
                return false;
            }
        }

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
