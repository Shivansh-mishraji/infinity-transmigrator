package com.infinity.forgottenthrone;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.widget.FrameLayout;
import android.widget.TextView;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/** Only packaged, same-origin content is allowed. No INTERNET or storage permission is requested. */
public final class MainActivity extends Activity {
 private static final String HOST="appassets.androidplatform.net", ORIGIN="https://"+HOST;
 private static final int LIMIT=10*1024*1024+128, PICK=701;
 private WebView web;
 private final ExecutorService io=Executors.newSingleThreadExecutor();
 private Pending pending;
 private WebMessagePort channel;
 private static final class Pending {
  final String id,type;final byte[] bytes;final WebMessagePort reply;
  Pending(String id,String type,byte[] bytes,WebMessagePort reply){this.id=id;this.type=type;this.bytes=bytes;this.reply=reply;}
 }
 private static boolean local(Uri uri){
  return uri!=null&&"https".equals(uri.getScheme())&&HOST.equals(uri.getHost())&&(uri.getPort()==-1||uri.getPort()==443)&&uri.getUserInfo()==null;
 }
 private static WebResourceResponse missing(){
  return new WebResourceResponse("text/plain","UTF-8",404,"Not found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
 }
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  FrameLayout frame=new FrameLayout(this);
  web=new WebView(this);
  web.setWebChromeClient(new WebChromeClient());
  WebSettings settings=web.getSettings();
  settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);
  settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);
  settings.setAllowFileAccessFromFileURLs(false);settings.setAllowUniversalAccessFromFileURLs(false);
  settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  settings.setJavaScriptCanOpenWindowsAutomatically(false);settings.setSupportMultipleWindows(false);
  web.setWebViewClient(new WebViewClient(){
   @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){
    Uri uri=request.getUrl();if(!local(uri)||!"GET".equals(request.getMethod()))return missing();
    String name=uri.getPath();
    if(name==null||!name.matches("/[A-Za-z0-9_./-]+")||name.contains("..")||name.contains("//"))return missing();
    name=name.substring(1);
    if(!(name.equals("index.html")||name.equals("asset-manifest.json")||name.equals("sw.js")||name.equals("manifest.webmanifest")||name.startsWith("assets/")||name.startsWith("icons/")))return missing();
    String mime=name.endsWith(".html")?"text/html":name.endsWith(".js")?"application/javascript":name.endsWith(".css")?"text/css":name.endsWith(".png")?"image/png":name.endsWith(".svg")?"image/svg+xml":name.endsWith(".webmanifest")?"application/manifest+json":name.endsWith(".json")?"application/json":"application/octet-stream";
    try{
     Map<String,String> headers=new HashMap<>();
     headers.put("Cache-Control","no-store");headers.put("X-Content-Type-Options","nosniff");
     headers.put("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");
     return new WebResourceResponse(mime,mime.equals("image/png")?null:"UTF-8",200,"OK",headers,getAssets().open(name));
    }catch(Exception failure){return missing();}
   }
   @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
    Uri uri=request.getUrl();return !request.isForMainFrame()||!local(uri)||!"/index.html".equals(uri.getPath());
   }
   @Override public void onPageFinished(WebView view,String url){
    Uri uri=Uri.parse(url);if(!local(uri)||!"/index.html".equals(uri.getPath())||channel!=null)return;
    WebMessagePort[] ports=view.createWebMessageChannel();channel=ports[0];
    channel.setWebMessageCallback(new WebMessagePort.WebMessageCallback(){
     @Override public void onMessage(WebMessagePort port,WebMessage message){onDocumentRequest(port,message.getData());}
    });
    view.postWebMessage(new WebMessage("INFINITY_NATIVE_DOCUMENT_CHANNEL_V1",new WebMessagePort[]{ports[1]}),Uri.parse(ORIGIN));
   }
  });
  frame.addView(web,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
  if(Build.VERSION.SDK_INT>=30)frame.setOnApplyWindowInsetsListener((v,insets)->{
   Insets bars=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
   v.setPadding(bars.left,bars.top,bars.right,bars.bottom);return insets;
  });
  setContentView(frame);
  web.loadUrl(ORIGIN+"/index.html");
 }
 private void onDocumentRequest(WebMessagePort reply,String raw){
    if(web==null||reply!=channel||!local(Uri.parse(web.getUrl()==null?"":web.getUrl())))return;
    String id="";
    try{
     if(raw==null||raw.length()>LIMIT*2L+1024)throw new IllegalArgumentException("Invalid request size");
     JSONObject request=new JSONObject(raw);id=request.getString("id");String type=request.getString("type");
     if(!id.matches("[0-9]{1,12}")||(!"read".equals(type)&&!"write".equals(type)))throw new IllegalArgumentException("Invalid request");
     if(pending!=null)throw new IllegalStateException("Finish the current file operation first");
     byte[] bytes="write".equals(type)?request.getString("data").getBytes(StandardCharsets.UTF_8):null;
     if(bytes!=null&&(bytes.length==0||bytes.length>LIMIT))throw new IllegalArgumentException("Save export size is invalid");
     pending=new Pending(id,type,bytes,reply);
     Intent picker=new Intent(bytes==null?Intent.ACTION_OPEN_DOCUMENT:Intent.ACTION_CREATE_DOCUMENT);
     picker.addCategory(Intent.CATEGORY_OPENABLE);picker.setType(bytes==null?"*/*":"application/json");
     if(bytes!=null)picker.putExtra(Intent.EXTRA_TITLE,"infinity-journey.json");
     try{startActivityForResult(picker,PICK);}catch(Exception error){pending=null;throw error;}
    }catch(Exception error){respond(reply,id,false,false,null,"File operation could not start: "+error.getMessage());}

 }
 private static void respond(WebMessagePort reply,String id,boolean ok,boolean cancelled,String data,String error){
  try{
   JSONObject value=new JSONObject();value.put("id",id);value.put("ok",ok);value.put("cancelled",cancelled);
   if(data!=null)value.put("data",data);if(error!=null)value.put("error",error);reply.postMessage(new WebMessage(value.toString()));
  }catch(Exception ignored){/* Page may have closed; never overwrite the existing game save. */}
 }
 @Override protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(request!=PICK||pending==null)return;
  Pending task=pending;
  if(result!=RESULT_OK||data==null||data.getData()==null){pending=null;respond(task.reply,task.id,true,true,null,null);return;}
  Uri uri=data.getData();
  if(!"content".equals(uri.getScheme())){pending=null;respond(task.reply,task.id,false,false,null,"Only a selected document is supported");return;}
  io.execute(()->{
   String contents=null,error=null;
   try{
    if(task.bytes!=null){try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){if(out==null)throw new IllegalStateException("Document is unavailable");out.write(task.bytes);out.flush();}}
    else{try(InputStream in=getContentResolver().openInputStream(uri);ByteArrayOutputStream buffer=new ByteArrayOutputStream()){
      if(in==null)throw new IllegalStateException("Document is unavailable");
      byte[] block=new byte[8192];int read;
      while((read=in.read(block))!=-1){if(buffer.size()+read>LIMIT)throw new IllegalArgumentException("Save file is too large");buffer.write(block,0,read);}
      contents=new String(buffer.toByteArray(),StandardCharsets.UTF_8);
    }}
   }catch(Exception failure){error="File operation failed: "+failure.getMessage();}
   final String output=contents,reason=error;
   runOnUiThread(()->{if(pending==task)pending=null;if(!isDestroyed())respond(task.reply,task.id,reason==null,false,output,reason);});
  });
 }
 @Override protected void onPause(){
  if(web!=null){web.evaluateJavascript("window.dispatchEvent(new Event('infinity-suspend'))",null);web.onPause();web.pauseTimers();}
  super.onPause();
 }
 @Override protected void onResume(){
  super.onResume();if(web!=null){web.onResume();web.resumeTimers();web.evaluateJavascript("window.dispatchEvent(new Event('infinity-resume'))",null);}
 }
 @Override protected void onDestroy(){
  io.shutdown();if(channel!=null){try{channel.close();}catch(Exception ignored){}channel=null;}if(web!=null){web.destroy();web=null;}super.onDestroy();
 }
}
