package com.silencelight.academichub;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Message;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.SslErrorHandler;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.PopupMenu;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import org.json.JSONObject;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
    private static final int PICK_FILES = 10, SAVE_FILE = 11;
    private WebView web;
    private ProgressBar progress;
    private LinearLayout errorPanel;
    private ValueCallback<Uri[]> fileCallback;
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private Save pendingSave;
    private long lastBack;

    private static final class Save {
        String id, name, mime, url;
        long size, written;
        boolean writing;
        JavaScriptReplyProxy reply;
        OutputStream stream;
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.rgb(23, 78, 74));
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                android.graphics.Insets keyboard = insets.getInsets(WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, keyboard.bottom));
            } else v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(), insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        LinearLayout toolbar = new LinearLayout(this);
        toolbar.setGravity(android.view.Gravity.CENTER_VERTICAL);
        Button back = new Button(this); back.setText("‹"); back.setContentDescription("返回"); back.setOnClickListener(v -> onBackPressed());
        toolbar.addView(back, new LinearLayout.LayoutParams(dp(48), dp(44)));
        TextView title = new TextView(this); title.setText("学术工作台"); title.setTextColor(Color.WHITE); title.setTextSize(17);
        toolbar.addView(title, new LinearLayout.LayoutParams(0, dp(44), 1)); title.setGravity(android.view.Gravity.CENTER_VERTICAL);
        Button menu = new Button(this); menu.setText("⋮"); menu.setContentDescription("应用菜单"); menu.setOnClickListener(this::showMenu);
        toolbar.addView(menu, new LinearLayout.LayoutParams(dp(48), dp(44)));
        root.addView(toolbar);
        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        root.addView(progress, new LinearLayout.LayoutParams(-1, dp(3)));
        FrameLayout content = new FrameLayout(this);
        root.addView(content, new LinearLayout.LayoutParams(-1, 0, 1));
        web = new WebView(this); web.setBackgroundColor(Color.rgb(246, 247, 251));
        content.addView(web, new FrameLayout.LayoutParams(-1, -1));
        errorPanel = new LinearLayout(this); errorPanel.setOrientation(LinearLayout.VERTICAL); errorPanel.setGravity(android.view.Gravity.CENTER); errorPanel.setPadding(dp(24), dp(24), dp(24), dp(24)); errorPanel.setBackgroundColor(Color.rgb(246,247,251));
        TextView errorText = new TextView(this); errorText.setText("暂时无法连接学术工作台\n\n请检查网络后重试。已保存的登录与本机数据会保留。"); errorText.setTextSize(16); errorText.setGravity(android.view.Gravity.CENTER); errorPanel.addView(errorText);
        Button retry = new Button(this); retry.setText("重新连接"); retry.setOnClickListener(v -> { errorPanel.setVisibility(View.GONE); web.loadUrl(AppPolicy.HOME); }); errorPanel.addView(retry);
        content.addView(errorPanel, new FrameLayout.LayoutParams(-1, -1)); errorPanel.setVisibility(View.GONE);
        setContentView(root);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true); // Only URIs explicitly selected through the system picker.
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSafeBrowsingEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setSupportMultipleWindows(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setUserAgentString(settings.getUserAgentString() + " AcademicResearchHubAndroid/1.0");
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        WebView.setWebContentsDebuggingEnabled(false);
        installBridge();
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (!request.isForMainFrame()) return false;
                String url = request.getUrl().toString();
                if (AppPolicy.isAppUrl(url)) return false;
                openExternal(url); return true;
            }
            @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) {
                progress.setVisibility(View.VISIBLE); errorPanel.setVisibility(View.GONE);
            }
            @Override public void onPageFinished(WebView view, String url) { progress.setVisibility(View.GONE); CookieManager.getInstance().flush(); }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showConnectionError();
            }
            @Override public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
                if (request.isForMainFrame() && response.getStatusCode() >= 400) showConnectionError();
            }
            @Override public void onReceivedSslError(WebView view, SslErrorHandler handler, android.net.http.SslError error) {
                handler.cancel(); showConnectionError();
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView view, int value) { progress.setProgress(value); }
            @Override public void onPermissionRequest(PermissionRequest request) { request.deny(); }
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (!AppPolicy.isAppUrl(web.getUrl())) return false;
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                String[] accepted = params.getAcceptTypes();
                if (accepted != null && accepted.length > 0 && accepted[0].contains("/")) intent.putExtra(Intent.EXTRA_MIME_TYPES, accepted);
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                try { startActivityForResult(intent, PICK_FILES); } catch (ActivityNotFoundException e) { callback.onReceiveValue(null); fileCallback = null; toast("未找到系统文件选择器"); }
                return true;
            }
            @Override public boolean onCreateWindow(WebView view, boolean dialog, boolean gesture, Message result) {
                if (!gesture) return false;
                WebView popup = new WebView(MainActivity.this);
                popup.setWebViewClient(new WebViewClient() {
                    @Override public void onPageStarted(WebView child, String url, android.graphics.Bitmap icon) {
                        if (AppPolicy.isAppUrl(url)) web.loadUrl(url); else openExternal(url);
                        child.stopLoading(); child.destroy();
                    }
                });
                ((WebView.WebViewTransport) result.obj).setWebView(popup); result.sendToTarget(); return true;
            }
        });
        web.setDownloadListener((url, agent, disposition, mime, length) -> {
            if (!url.startsWith("https://")) { toast("请使用页面中的导出按钮保存文件"); return; }
            Save save = new Save(); save.url = url; save.name = android.webkit.URLUtil.guessFileName(url, disposition, mime); save.mime = mime; chooseSave(save);
        });
        if (state == null || web.restoreState(state) == null) web.loadUrl(AppPolicy.HOME);
    }

    private void installBridge() {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            toast("请更新 Android System WebView，以使用应用内文件导出"); return;
        }
        WebViewCompat.addWebMessageListener(web, "AcademicAndroid", Collections.singleton(AppPolicy.ORIGIN), (view, message, origin, mainFrame, reply) -> {
            if (!AppPolicy.ORIGIN.equals(origin.toString()) || !AppPolicy.isAppUrl(web.getUrl())) return;
            String raw = message.getData();
            if (raw == null || raw.length() > 200_000) return;
            try {
                JSONObject body = new JSONObject(raw); String type = body.optString("type");
                if ("save".equals(type)) {
                    if (!body.optString("id").matches("[a-zA-Z0-9-]{1,100}")) return;
                    Save save = new Save(); save.id = body.getString("id"); save.name = body.optString("name"); save.mime = body.optString("mime", "application/octet-stream"); save.size = body.getLong("size"); save.reply = reply;
                    if (save.size < 0) return;
                    chooseSave(save);
                } else if ("chunk".equals(type)) acceptChunk(body);
                else if ("save-error".equals(type) && pendingSave != null && pendingSave.id != null && pendingSave.id.equals(body.optString("id"))) endSave(false);
                else if ("clipboard".equals(type) && body.optString("text").length() <= 100_000) {
                    ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("学术工作台", body.optString("text")));
                    send(reply, "copied", body.optString("id"), 0);
                }
            } catch (Exception e) { toast("文件操作失败，请重试"); }
        });
    }

    private void chooseSave(Save save) {
        if (pendingSave != null) { if (save.reply != null) send(save.reply, "busy", save.id, 0); toast("请等待当前文件保存完成"); return; }
        pendingSave = save;
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(save.mime != null && save.mime.matches("[a-zA-Z0-9.+-]+/[a-zA-Z0-9.+-]+") ? save.mime : "application/octet-stream");
        intent.putExtra(Intent.EXTRA_TITLE, AppPolicy.filename(save.name));
        try { startActivityForResult(intent, SAVE_FILE); } catch (ActivityNotFoundException e) { endSave(false); }
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == PICK_FILES && fileCallback != null) {
            Uri[] files = null;
            if (result == RESULT_OK && data != null) {
                ClipData clips = data.getClipData();
                if (clips != null) { files = new Uri[clips.getItemCount()]; for (int i=0;i<files.length;i++) files[i]=clips.getItemAt(i).getUri(); }
                else if (data.getData() != null) files = new Uri[]{ data.getData() };
            }
            fileCallback.onReceiveValue(files); fileCallback = null;
        }
        if (request == SAVE_FILE && pendingSave != null) {
            if (result != RESULT_OK || data == null || data.getData() == null) { endSave(false); return; }
            try { pendingSave.stream = getContentResolver().openOutputStream(data.getData(), "wt"); }
            catch (Exception e) { endSave(false); return; }
            if (pendingSave.stream == null) { endSave(false); return; }
            if (pendingSave.url != null) downloadHttp(pendingSave);
            else if (pendingSave.size == 0) endSave(true);
            else send(pendingSave.reply, "pull", pendingSave.id, 0);
        }
    }

    private void acceptChunk(JSONObject body) throws Exception {
        Save save = pendingSave;
        if (save == null || save.stream == null || save.writing || !save.id.equals(body.optString("id"))) return;
        long offset = body.getLong("offset");
        byte[] bytes = Base64.decode(body.getString("data"), Base64.NO_WRAP);
        if (offset != save.written || bytes.length == 0 || bytes.length > 65536 || bytes.length > save.size - save.written) { endSave(false); return; }
        save.writing = true;
        io.execute(() -> {
            try {
                save.stream.write(bytes);
                runOnUiThread(() -> { if (pendingSave != save) return; save.written += bytes.length; save.writing = false; if (save.written == save.size) endSave(true); else send(save.reply, "pull", save.id, save.written); });
            } catch (Exception e) { runOnUiThread(() -> endSave(false)); }
        });
    }

    private void downloadHttp(Save save) {
        // Cookies are read on the UI thread and sent only to the initial origin.
        String cookies = CookieManager.getInstance().getCookie(save.url);
        io.execute(() -> {
            HttpURLConnection connection = null;
            try {
                URL target = new URL(save.url);
                for (int redirects=0;redirects<=5;redirects++) {
                    if (!"https".equals(target.getProtocol())) throw new Exception("HTTPS required");
                    connection = (HttpURLConnection) target.openConnection();
                    connection.setConnectTimeout(20000); connection.setReadTimeout(30000); connection.setInstanceFollowRedirects(false);
                    if (redirects == 0 && cookies != null) connection.setRequestProperty("Cookie", cookies);
                    int status = connection.getResponseCode();
                    if (status >= 300 && status < 400) { String location=connection.getHeaderField("Location"); if(location==null)throw new Exception("Invalid redirect"); target=new URL(target,location); connection.disconnect(); continue; }
                    if (status != 200) throw new Exception("HTTP " + status);
                    try (InputStream input=connection.getInputStream()) { byte[] buffer=new byte[65536]; int n; while((n=input.read(buffer))!=-1) save.stream.write(buffer,0,n); }
                    runOnUiThread(() -> endSave(true)); return;
                }
                throw new Exception("Too many redirects");
            } catch (Exception e) { runOnUiThread(() -> endSave(false)); }
            finally { if(connection!=null)connection.disconnect(); }
        });
    }

    private void endSave(boolean success) {
        Save save = pendingSave; if (save == null) return; pendingSave = null;
        io.execute(() -> { boolean closed = true; try { if(save.stream!=null)save.stream.close(); } catch(Exception e){closed=false;}
            final boolean ok=success&&closed;
            runOnUiThread(() -> { if(save.reply!=null)send(save.reply,ok?"saved":"cancelled",save.id,0); if(save.stream!=null)toast(ok?"文件已保存到你选择的位置":"保存未完成，目标文件可能不完整，请重试"); });
        });
    }
    private void send(JavaScriptReplyProxy reply, String type, String id, long offset) {
        try { reply.postMessage(new JSONObject().put("type", type).put("id", id).put("offset", offset).toString()); } catch(Exception ignored) { }
    }
    private void openExternal(String url) {
        if (!AppPolicy.isExternalUrl(url)) { toast("不支持打开此类型链接"); return; }
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch(ActivityNotFoundException e){toast("未找到可以打开链接的应用");}
    }
    private void showMenu(View anchor) {
        PopupMenu menu = new PopupMenu(this, anchor);
        menu.getMenu().add("刷新工作台").setOnMenuItemClickListener(item -> { new AlertDialog.Builder(this).setMessage("请确认内容已经保存，再刷新工作台。").setPositiveButton("刷新",(d,w)->web.reload()).setNegativeButton("取消",null).show(); return true; });
        menu.getMenu().add("在浏览器中打开").setOnMenuItemClickListener(item -> { openExternal(AppPolicy.HOME); return true; });
        menu.getMenu().add("下载 App 更新").setOnMenuItemClickListener(item -> { openExternal("https://github.com/SilenceLight-Eco/academic-research-hub/releases/tag/android-v1.0.0"); return true; });
        menu.getMenu().add("关于").setOnMenuItemClickListener(item -> { new AlertDialog.Builder(this).setTitle("学术工作台 1.0.0").setMessage("SilenceLight\n\n登录原有邮箱账号即可同步数据。联网加载工作台，网页功能更新无需重装。\n\n安卓上无法连接电脑中的 Zotero；锁屏后的专注提醒可能受系统后台限制。").setPositiveButton("知道了",null).show(); return true; });
        menu.show();
    }
    private void showConnectionError(){ progress.setVisibility(View.GONE); errorPanel.setVisibility(View.VISIBLE); }
    private int dp(int value){ return Math.round(value*getResources().getDisplayMetrics().density); }
    private void toast(String value){ Toast.makeText(this,value,Toast.LENGTH_LONG).show(); }
    @Override public void onBackPressed(){
        if(web.canGoBack()){web.goBack();return;}
        if(System.currentTimeMillis()-lastBack<2000){ moveTaskToBack(true); return; }
        lastBack=System.currentTimeMillis(); toast("再按一次返回桌面；工作台将保留在后台");
    }
    @Override protected void onPause(){ super.onPause(); CookieManager.getInstance().flush(); web.onPause(); }
    @Override protected void onResume(){ super.onResume(); if(web!=null)web.onResume(); }
    @Override protected void onSaveInstanceState(Bundle out){ super.onSaveInstanceState(out); web.saveState(out); }
    @Override protected void onDestroy(){ if(fileCallback!=null)fileCallback.onReceiveValue(null); if(pendingSave!=null)endSave(false); io.shutdown(); web.destroy(); super.onDestroy(); }
}
