package com.vamshopkz.mchub;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.util.Base64;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;

public class MainActivity extends Activity {
    static final String MINECRAFT = "com.mojang.minecraftpe";
    WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xff08050f);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Bridge(), "MCHubNative");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("file".equals(u.getScheme())) return false;
                openExternal(u.toString());
                return true;
            }
        });
        setContentView(web);
        String h = linkHash(getIntent());
        if (h != null) web.loadUrl("file:///android_asset/www/index.html#" + h);
        else if (state != null) web.restoreState(state);
        else web.loadUrl("file:///android_asset/www/index.html");
    }

    // ссылка из браузера: mchub://open?h=<что открыть> — мод, сборка или скин, сразу с выбором Minecraft
    static String linkHash(Intent i) {
        if (i == null || i.getData() == null) return null;
        Uri u = i.getData();
        if (!"mchub".equals(u.getScheme())) return null;
        String h = u.getQueryParameter("h");
        return h == null || h.isEmpty() ? null : h;
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String h = linkHash(intent);
        if (h != null && web != null) web.evaluateJavascript("location.hash=" + JSONObject.quote("#" + h) + ";", null);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(window.MC&&MC.onBack)?MC.onBack():false", new android.webkit.ValueCallback<String>() {
            @Override
            public void onReceiveValue(String v) {
                if (!"true".equals(v)) finish();
            }
        });
    }

    void openExternal(String url) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Exception e) {
            Toast.makeText(this, "Не получилось открыть ссылку", Toast.LENGTH_SHORT).show();
        }
    }

    static String mimeFor(String name) {
        String n = name.toLowerCase(Locale.ROOT);
        return n.endsWith(".png") ? "image/png" : n.endsWith(".jpg") || n.endsWith(".jpeg") ? "image/jpeg" : "application/octet-stream";
    }

    File writeShare(String name, String b64) throws Exception {
        File dir = new File(getCacheDir(), "share");
        if (!dir.exists()) dir.mkdirs();
        File f = new File(dir, name.replaceAll("[^A-Za-z0-9._-]", "_"));
        try (FileOutputStream o = new FileOutputStream(f)) {
            o.write(Base64.decode(b64, Base64.DEFAULT));
        }
        return f;
    }

    // ---------- распознавание речи для «Поговори с Роби»: зажал кнопку — слушаем, отпустил — текст уходит в страницу ----------
    SpeechRecognizer speech;

    void js(String code) {
        if (web != null) web.evaluateJavascript(code, null);
    }

    void speechResult(Bundle b, boolean fin) {
        ArrayList<String> r = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        String t = r != null && !r.isEmpty() && r.get(0) != null ? r.get(0) : "";
        if (!fin && t.isEmpty()) return;
        js("window.MC&&MC.robi&&MC.robi.onSpeech&&MC.robi.onSpeech(" + JSONObject.quote(t) + "," + fin + ")");
    }

    void startListen() {
        if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 41);
            return;
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            js("window.MC&&MC.robi&&MC.robi.onSpeechErr&&MC.robi.onSpeechErr('none')");
            return;
        }
        if (speech == null) {
            speech = SpeechRecognizer.createSpeechRecognizer(this);
            speech.setRecognitionListener(new RecognitionListener() {
                public void onReadyForSpeech(Bundle p) { }
                public void onBeginningOfSpeech() { }
                public void onRmsChanged(float v) { }
                public void onBufferReceived(byte[] b) { }
                public void onEndOfSpeech() { }
                public void onError(int e) { js("window.MC&&MC.robi&&MC.robi.onSpeechErr&&MC.robi.onSpeechErr(" + (e == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? "'denied'" : String.valueOf(e)) + ")"); }
                public void onResults(Bundle b) { speechResult(b, true); }
                public void onPartialResults(Bundle b) { speechResult(b, false); }
                public void onEvent(int t, Bundle b) { }
            });
        }
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ru-RU");
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
        try {
            speech.startListening(i);
        } catch (Exception e) {
            js("window.MC&&MC.robi&&MC.robi.onSpeechErr&&MC.robi.onSpeechErr('x')");
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        super.onRequestPermissionsResult(code, perms, res);
        if (code != 41) return;
        boolean ok = res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED;
        js("window.MC&&MC.robi&&MC.robi.onSpeechErr&&MC.robi.onSpeechErr(" + (ok ? "'again'" : "'denied'") + ")");
    }

    @Override
    protected void onDestroy() {
        if (speech != null) {
            try { speech.destroy(); } catch (Exception e) { }
            speech = null;
        }
        super.onDestroy();
    }

    class Bridge {
        @JavascriptInterface
        public boolean canListen() {
            return SpeechRecognizer.isRecognitionAvailable(MainActivity.this);
        }

        @JavascriptInterface
        public void listenStart() {
            runOnUiThread(new Runnable() { public void run() { startListen(); } });
        }

        @JavascriptInterface
        public void listenStop() {
            runOnUiThread(new Runnable() { public void run() {
                if (speech != null) try { speech.stopListening(); } catch (Exception e) { }
            } });
        }

        @JavascriptInterface
        public String version() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void openUrl(String url) {
            runOnUiThread(new Runnable() { public void run() { openExternal(url); } });
        }

        @JavascriptInterface
        public void share(String text) {
            runOnUiThread(new Runnable() { public void run() {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_TEXT, text);
                startActivity(Intent.createChooser(i, "Поделиться"));
            } });
        }

        @JavascriptInterface
        public void copy(String text) {
            runOnUiThread(new Runnable() { public void run() {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("MC HUB", text));
            } });
        }

        // все версии Minecraft на телефоне: оригинал и другие
        @JavascriptInterface
        public String apps() {
            JSONArray arr = new JSONArray();
            try {
                PackageManager pm = getPackageManager();
                HashSet<String> seen = new HashSet<>();
                try {
                    pm.getPackageInfo(MINECRAFT, 0);
                    JSONObject o = new JSONObject();
                    o.put("pkg", MINECRAFT);
                    o.put("label", String.valueOf(pm.getApplicationLabel(pm.getApplicationInfo(MINECRAFT, 0))));
                    o.put("orig", true);
                    arr.put(o);
                    seen.add(MINECRAFT);
                } catch (Exception ignored) {
                }
                Intent main = new Intent(Intent.ACTION_MAIN);
                main.addCategory(Intent.CATEGORY_LAUNCHER);
                List<ResolveInfo> list = pm.queryIntentActivities(main, 0);
                for (ResolveInfo ri : list) {
                    String pkg = ri.activityInfo.packageName;
                    if (seen.contains(pkg) || pkg.equals(getPackageName())) continue;
                    String label = String.valueOf(ri.loadLabel(pm));
                    String l = (pkg + " " + label).toLowerCase(Locale.ROOT);
                    if (l.contains("minecraft") || l.contains("mojang") || l.contains("майнкрафт") || l.contains("craft")) {
                        JSONObject o = new JSONObject();
                        o.put("pkg", pkg);
                        o.put("label", label);
                        o.put("orig", false);
                        arr.put(o);
                        seen.add(pkg);
                    }
                }
            } catch (Exception ignored) {
            }
            return arr.toString();
        }

        // открыть файл .mcpack в выбранном Minecraft (или выбрать приложение)
        @JavascriptInterface
        public String open(String name, String b64, String pkg) {
            try {
                File f = writeShare(name, b64);
                Uri uri = Uri.parse("content://" + Files.AUTH + "/" + Uri.encode(f.getName()));
                String[] types = {mimeFor(name), "application/zip", "*/*"};
                if (pkg != null && !pkg.isEmpty()) {
                    for (String t : types) {
                        Intent i = new Intent(Intent.ACTION_VIEW);
                        i.setDataAndType(uri, t);
                        i.setPackage(pkg);
                        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                        if (!getPackageManager().queryIntentActivities(i, 0).isEmpty()) {
                            startActivity(i);
                            return "ok";
                        }
                    }
                    return "nofilter";
                }
                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(uri, mimeFor(name));
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                Intent ch = Intent.createChooser(i, "Открыть в Minecraft");
                ch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(new Runnable() { public void run() {
                    try {
                        startActivity(ch);
                    } catch (ActivityNotFoundException e) {
                        Toast.makeText(MainActivity.this, "Нет приложения для этого файла", Toast.LENGTH_SHORT).show();
                    }
                } });
                return "ok";
            } catch (Exception e) {
                return "error";
            }
        }

        // картинка в Галерею: Pictures/MC HUB (старые Android — как файл в «Загрузки»)
        @JavascriptInterface
        public String saveImage(String name, String b64, String mime) {
            if (Build.VERSION.SDK_INT < 29) return saveFile(name, b64, mime);
            try {
                byte[] data = Base64.decode(b64, Base64.DEFAULT);
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/MC HUB");
                Uri u = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                if (u == null) return "error";
                try (OutputStream o = getContentResolver().openOutputStream(u)) {
                    o.write(data);
                }
                return "ok";
            } catch (Exception e) {
                return "error";
            }
        }

        // отправить картинку: WhatsApp, Telegram и т.д.
        @JavascriptInterface
        public String shareImage(String name, String b64, String mime, String text) {
            try {
                File f = writeShare(name, b64);
                Uri uri = Uri.parse("content://" + Files.AUTH + "/" + Uri.encode(f.getName()));
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType(mime);
                i.putExtra(Intent.EXTRA_STREAM, uri);
                if (text != null && !text.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, text);
                i.setClipData(ClipData.newRawUri("", uri));
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                final Intent ch = Intent.createChooser(i, "Отправить картинку");
                ch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(new Runnable() { public void run() {
                    try {
                        startActivity(ch);
                    } catch (Exception e) {
                        Toast.makeText(MainActivity.this, "Нет приложения, чтобы отправить", Toast.LENGTH_SHORT).show();
                    }
                } });
                return "ok";
            } catch (Exception e) {
                return "error";
            }
        }

        // сохранить файл в «Загрузки/MC HUB»
        @JavascriptInterface
        public String saveFile(String name, String b64, String mime) {
            try {
                byte[] data = Base64.decode(b64, Base64.DEFAULT);
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/MC HUB");
                    Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (u == null) return "error";
                    try (OutputStream o = getContentResolver().openOutputStream(u)) {
                        o.write(data);
                    }
                    return "ok";
                }
                File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (dir == null) return "error";
                dir.mkdirs();
                try (FileOutputStream o = new FileOutputStream(new File(dir, name))) {
                    o.write(data);
                }
                return "ok";
            } catch (Exception e) {
                return "error";
            }
        }
    }
}
