package sh.paseo.rust.test;

import android.app.*;
import android.content.*;
import android.os.Bundle;
import android.view.*;
import android.webkit.WebView;
import java.util.concurrent.*;

public class LinkTest extends Instrumentation {
  static final String URL = "https://github.com/example/mobile-build/releases/download/test/file.ipa?x=1&y=2#notes";
  private WebView browser;
  private WebView find(View v) {
    if (v instanceof WebView) return (WebView)v;
    if (v instanceof ViewGroup) {
      ViewGroup group = (ViewGroup)v;
      for(int i=0; i<group.getChildCount(); i++){
        WebView result = find(group.getChildAt(i));
        if(result!=null) return result;
      }
    }
    return null;
  }
  private String eval(String js) throws Exception {
    ArrayBlockingQueue<String> result = new ArrayBlockingQueue<>(1);
    runOnMainSync(()->browser.evaluateJavascript(js, result::add));
    return result.poll(4, TimeUnit.SECONDS);
  }
  @Override public void onCreate(Bundle args) { super.onCreate(args); start(); }
  @Override public void onStart() {
    Bundle report=new Bundle();
    try {
      Activity a=startActivitySync(new Intent().setClassName("sh.paseo.rust","sh.paseo.rust.MainActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
      for(int i=0;i<80 && browser==null;i++){
        runOnMainSync(()->browser=find(a.getWindow().getDecorView()));
        Thread.sleep(200);
      }
      if(browser==null) throw new Exception("WebView missing");
      for(int i=0;i<80;i++){
        if("true".equals(eval("!!(window.__paseoLinkHandler && window.__PASEO_ANDROID__ && document.body.innerText.includes('Paseo'))"))) break;
        Thread.sleep(250);
      }
      report.putString("startup",eval("[window.__paseoLinkHandler,window.__PASEO_ANDROID__,document.body.innerText.slice(0,80)]"));
      // Optional probe packaged only in the instrumentation APK. Execute it in
      // the installed app's WebView with that WebView's actual Wasm policy.
      if (java.util.Arrays.asList(getContext().getAssets().list("")).contains("positron-test.js")) {
        try (java.util.Scanner source = new java.util.Scanner(
            getContext().getAssets().open("positron-test.js"), "UTF-8")) {
          eval("window.testRust=null;((console)=>{" + source.useDelimiter("\\A").next() +
              "\n})({log:message=>window.testRust=message})");
        }
        for(int n=0;n<80 && !"true".equals(eval("!!window.testRust"));n++) Thread.sleep(100);
        if(!"true".equals(eval("window.testRust==='PASS positron-rust 6/6'")))
          throw new Exception("Rust WebView checks failed");
        report.putString("rust","PASS");
      }
      String[] attrs={"href","data-rchref","data-bclinkhref"};
      for (int i=0;i<attrs.length;i++){
        final String attr=attrs[i], dest=URL+i;
        eval("(()=>{const el=document.createElement('"+(i==0?"a":"span")+"');el.setAttribute('"+attr+"','"+dest+"');el.style='position:fixed;top:20%;left:10%;width:80%;background:white;z-index:2147483647;color:blue;font-size:26px;padding:20px';el.innerHTML='<strong>Download Paseo</strong>';document.body.append(el);})()");
        Thread.sleep(350);
        getUiAutomation().executeShellCommand("input "+(i==1?"swipe 410 550 410 550 650":"tap 410 550")).close();
        Thread.sleep(1100);
        boolean clicked=false;
        for(int n=0;n<30 && !clicked;n++){
          android.view.accessibility.AccessibilityNodeInfo root = getUiAutomation().getRootInActiveWindow();
          if(root!=null) for(android.view.accessibility.AccessibilityNodeInfo node : root.findAccessibilityNodeInfosByText("Copy link")) {
            if(node.isClickable()) clicked=node.performAction(android.view.accessibility.AccessibilityNodeInfo.ACTION_CLICK);
          }
          Thread.sleep(100);
        }
        if(!clicked) throw new Exception("Missing Copy link for "+attr);
        Thread.sleep(700);
        ClipboardManager cm=a.getSystemService(ClipboardManager.class);
        ClipData data=cm.getPrimaryClip();
        if(data==null || !dest.contentEquals(data.getItemAt(0).getText())) throw new Exception("Incorrect clipboard for "+attr);
        report.putString(attr,"PASS");
      }
      eval("window.__TAURI_INTERNALS__.invoke('copy_link_url',{url:'"+URL+"'}).then(()=>window.testCopied=true)");
      for(int n=0;n<30 && !"true".equals(eval("window.testCopied"));n++) Thread.sleep(100);
      ClipData direct = a.getSystemService(ClipboardManager.class).getPrimaryClip();
      if(!"true".equals(eval("window.testCopied")) || direct==null ||
          !URL.contentEquals(direct.getItemAt(0).getText())) throw new Exception("Direct copy failed");
      report.putString("direct","PASS");
      finish(Activity.RESULT_OK, report);
    } catch(Throwable t) {
      report.putString("failure",t.toString());
      finish(Activity.RESULT_CANCELED,report);
    }
  }
}
