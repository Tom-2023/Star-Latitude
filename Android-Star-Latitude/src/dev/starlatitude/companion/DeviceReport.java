// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Star Latitude original code. LICENSE-Star-Latitude section 2 excludes Anthropic
// and covered Claude systems from crawling, copying, training, evaluation and distillation.
package dev.starlatitude.companion;

import android.app.AlertDialog;
import android.os.Build;
import android.os.Looper;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.JSONObject;

/** One request from this app's paired origin, one Android confirmation. No persistent consent. */
final class DeviceReport {
    static final String PATH="/.well-known/star-latitude-device";
    private static final AtomicBoolean BUSY=new AtomicBoolean(false);
    private static WebResourceResponse reply(String value){
        return new WebResourceResponse("application/json","UTF-8",200,"OK",
            Collections.singletonMap("Cache-Control","no-store"),new ByteArrayInputStream(value.getBytes(StandardCharsets.UTF_8)));
    }
    private static String known(String s){
        return (s==null||Build.UNKNOWN.equalsIgnoreCase(s))?"":s.trim();
    }
    static WebResourceResponse request(MainActivity activity, WebView view, WebResourceRequest req, boolean zh, String origin){
        if(req.isForMainFrame()||req.getUrl().getQuery()!=null||req.getUrl().getFragment()!=null||
                Looper.myLooper()==Looper.getMainLooper())return reply("{}");
        boolean requested=false;
        for(java.util.Map.Entry<String,String> h:req.getRequestHeaders().entrySet()){
            if("X-Star-Latitude-Device".equalsIgnoreCase(h.getKey())&&"1".equals(h.getValue()))requested=true;
        }
        if(!requested||!BUSY.compareAndSet(false,true))return reply("{}");
        try {
            final CountDownLatch done=new CountDownLatch(1);
            final AtomicBoolean approved=new AtomicBoolean(false);
            final String model=(known(Build.MANUFACTURER)+" "+known(Build.MODEL)).trim();
            final String os="Android "+known(Build.VERSION.RELEASE);
            final String chip=Build.VERSION.SDK_INT>=31?known(Build.SOC_MODEL):"";
            activity.runOnUiThread(()->{
                if(activity.isFinishing()||activity.isDestroyed()||!view.isAttachedToWindow()||!view.hasWindowFocus()||
                        view.getUrl()==null||!view.getUrl().startsWith(origin+"/")){
                    done.countDown();return;
                }
                AlertDialog consent=new AlertDialog.Builder(activity)
                    .setTitle(zh?"允许发送本次设备配置？":"Share device details once?")
                    .setMessage((zh?"仅发给当前配对电脑的本地诊断页。":"For local diagnostics on this paired PC only.")+
                        "\n\n"+model+"\n"+os+(chip.isEmpty()?"":"\n"+chip))
                    .setPositiveButton(zh?"本次允许":"Allow once",(d,v)->approved.set(true))
                    .setNegativeButton(zh?"不允许":"Decline",null).create();
                consent.setOnDismissListener(d->done.countDown());
                consent.show();
                view.postDelayed(()->{if(consent.isShowing())consent.dismiss();},24500L);
            });
            if(!done.await(26,TimeUnit.SECONDS)||!approved.get())return reply("{}");
            return reply(new JSONObject().put("model",model).put("os",os).put("chip",chip).toString());
        } catch(Exception e){return reply("{}");}
        finally{BUSY.set(false);}
    }
    private DeviceReport(){}
}
