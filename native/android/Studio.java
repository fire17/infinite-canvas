package org.infinitecanvas.studio;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.net.Uri;
import android.content.Intent;
import android.view.WindowInsets;
import java.io.ByteArrayInputStream;

public class Studio extends Activity {
    private WebView web;
    private ValueCallback<Uri[]> upload;
    @Override public void onCreate(Bundle bundle) {
        super.onCreate(bundle);
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (request.getUrl().toString().equals("https://canvas.invalid/")) {
                    try {return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html"));}
                    catch (java.io.IOException ignored) {}
                }
                return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {return true;}
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> reply, FileChooserParams params) {
                if(upload!=null)upload.onReceiveValue(null);
                upload=reply;
                try {startActivityForResult(params.createIntent(),42);return true;}
                catch(Exception e){upload=null;return false;}
            }
        });
        setContentView(web);
        web.setOnApplyWindowInsetsListener((v,ins)->{
            v.setPadding(ins.getSystemWindowInsetLeft(),ins.getSystemWindowInsetTop(),ins.getSystemWindowInsetRight(),ins.getSystemWindowInsetBottom());
            return ins;
        });
        web.loadUrl("https://canvas.invalid/");
    }
    @Override protected void onActivityResult(int requestCode,int resultCode,Intent data){
        super.onActivityResult(requestCode,resultCode,data);
        if(requestCode==42&&upload!=null){
            upload.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode,data));
            upload=null;
        }
    }
    @Override protected void onDestroy(){web.destroy();super.onDestroy();}
}
