// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Star Latitude original code. LICENSE-Star-Latitude section 2 excludes Anthropic
// and covered Claude systems from crawling, copying, training, evaluation and distillation.
package dev.starlatitude.companion;

import android.Manifest;
import android.app.*;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.os.*;
import android.text.InputType;
import android.view.*;
import android.view.inputmethod.InputMethodManager;
import android.webkit.*;
import android.widget.*;

public final class MainActivity extends Activity {
    private static final int INK=0xffebf9fc, AQUA=0xff86e2d3, DUST=0xffa0bcca, DARK=0xff071924;
    private static final int F=-1,W=-2;
    private FrameLayout root;
    private QRView camera;
    private TextView scanHint,scanBack;
    private WebView web;
    private WindowInsets insets;
    private boolean chinese,curve,paused;
    private String tr(String cn,String en){return chinese?cn:en;}
    private int dp(float n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private int shortSide(){return Math.min(root.getHeight(),root.getWidth());}
    private void fullScreen(){
        Window win=getWindow();
        if(Build.VERSION.SDK_INT>=28){
            WindowManager.LayoutParams p=win.getAttributes();
            p.layoutInDisplayCutoutMode=Build.VERSION.SDK_INT>=30?WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS:WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            win.setAttributes(p);
        }
        if(Build.VERSION.SDK_INT>=30){
            win.setDecorFitsSystemWindows(false);
            WindowInsetsController ctrl=win.getInsetsController();
            if(ctrl!=null){
                ctrl.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                ctrl.hide(WindowInsets.Type.systemBars());
            }
        }else{
            win.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }
    @Override protected void onCreate(Bundle saved){
        super.onCreate(saved);
        chinese="zh".equals(java.util.Locale.getDefault().getLanguage());
        curve=getPreferences(MODE_PRIVATE).getBoolean("curve",Build.MANUFACTURER.toLowerCase(java.util.Locale.ROOT).contains("huawei")&&Build.MODEL.toLowerCase(java.util.Locale.ROOT).startsWith("noh"));
        root=new FrameLayout(this);
        root.setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR,new int[]{0xff0c2a3b,0xff071621}));
        setContentView(root);
        root.setOnApplyWindowInsetsListener((view,v)->{insets=v;fit();return v;});
        root.addOnLayoutChangeListener((v,l,t,r,b,a,c,d,e)->{if(r-l!=d-a||b-t!=e-c)fit();});
        fullScreen();
        if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,this::back);
        home();
    }
    private void fit(){
        if(root==null||shortSide()==0)return;
        int l=0,r=0,t=0,b=0;
        if(Build.VERSION.SDK_INT>=28&&insets!=null){
            DisplayCutout cut=insets.getDisplayCutout();
            if(cut!=null){
                l=cut.getSafeInsetLeft();r=cut.getSafeInsetRight();t=cut.getSafeInsetTop();b=cut.getSafeInsetBottom();
                if(Build.VERSION.SDK_INT>=30){
                    Insets edge=cut.getWaterfallInsets();
                    l=Math.max(l,edge.left);r=Math.max(r,edge.right);t=Math.max(t,edge.top);b=Math.max(b,edge.bottom);
                }
            }
        }
        if(Build.VERSION.SDK_INT>=30&&insets!=null){
            Insets edges=insets.getInsets(WindowInsets.Type.mandatorySystemGestures());
            b=Math.max(b,Math.min(edges.bottom,dp(20)));
        }
        if(curve){
            int avoid=Math.max(dp(14),Math.round(shortSide()*.046f));
            if(root.getWidth()>root.getHeight()){t=Math.max(t,avoid);b=Math.max(b,avoid);}
            else{l=Math.max(l,avoid);r=Math.max(r,avoid);}
        }
        // Only the home form needs a safe box. Preview, browser and their backgrounds
        // extend to all four edges. Use symmetric margins to keep their axes fixed.
        int side=Math.max(l,r);
        if(camera!=null){
            root.setPadding(0,0,0,0);
            if(scanHint!=null)scanHint.setPadding(side+dp(12),t+dp(12),side+dp(12),dp(12));
            if(scanBack!=null){
                FrameLayout.LayoutParams lp=(FrameLayout.LayoutParams)scanBack.getLayoutParams();
                int margin=b+dp(14);
                if(lp.bottomMargin!=margin){lp.bottomMargin=margin;scanBack.setLayoutParams(lp);}
            }
            camera.layoutCamera();
            return;
        }
        if(web==null){root.setPadding(side,t,side,b);return;}
        root.setPadding(0,0,0,0);
        // CSS values in logical pixels. Extend the display behind the safe area; keep the controls inside.
        String js="(function(){const x=document.getElementById('limits');if(!x)return;const v=["+t+","+r+","+b+","+l+"];x.style.padding=v.map(v=>Math.ceil(v/devicePixelRatio)+'px').join(' ');window.dispatchEvent(new Event('resize'));"
            +"const paint=()=>{const l=document.getElementById('link');let bg='linear-gradient(145deg,#0d2a3a,#071722 70%)';if(l&&l.classList.contains('ready')){const a=document.querySelector('.departure:not([hidden]),.ground-nav:not([hidden]),.cockpit:not([hidden])');if(a){let t=getComputedStyle(a).getPropertyValue('--base').trim();if(t)bg=t;}}document.documentElement.style.background=bg;document.body.style.background=bg;};paint();if(!window.slNativeView){window.slNativeView=true;new MutationObserver(paint).observe(document.body,{attributes:true,subtree:true,attributeFilter:['class','hidden','data-maker']})}})()";
        web.evaluateJavascript(js,null);
    }
    @Override public void onConfigurationChanged(Configuration c){super.onConfigurationChanged(c);fullScreen();root.post(this::fit);}
    private TextView label(String text,int sp,int color){
        TextView v=new TextView(this);v.setText(text);v.setTextSize(sp);v.setTextColor(color);v.setGravity(Gravity.CENTER);v.setLineSpacing(dp(3),1f);return v;
    }
    // Keep the name and version together. Narrow screens shrink this label before breaking a word.
    private TextView singleLabel(String text,int minimum,int maximum,int color){
        TextView v=label(text,maximum,color);
        v.setMaxLines(1);
        v.setHorizontallyScrolling(false);
        v.setAutoSizeTextTypeUniformWithConfiguration(minimum,maximum,1,android.util.TypedValue.COMPLEX_UNIT_SP);
        return v;
    }
    private String installedVersion(){
        try{return getPackageManager().getPackageInfo(getPackageName(),0).versionName;}
        catch(PackageManager.NameNotFoundException ex){return "";}
    }
    private int installedCode(){
        try{return getPackageManager().getPackageInfo(getPackageName(),0).versionCode;}
        catch(PackageManager.NameNotFoundException ex){return 0;}
    }
    private TextView button(String title,boolean primary,Runnable click){
        TextView b=label(title,16,primary?DARK:AQUA);
        GradientDrawable bg=new GradientDrawable();bg.setCornerRadius(dp(9));bg.setStroke(dp(1),primary?AQUA:0xff326174);
        bg.setColor(primary?AQUA:0xff0e2c3c);b.setBackground(bg);b.setPadding(dp(18),dp(14),dp(18),dp(14));b.setMinHeight(dp(50));
        b.setTypeface(Typeface.DEFAULT_BOLD);b.setFocusable(true);b.setOnClickListener(v->click.run());return b;
    }
    private void row(LinearLayout box,View x,int top){
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(F,W);p.topMargin=dp(top);box.addView(x,p);
    }
    private void home(){
        closeCamera();closeWeb();root.removeAllViews();fit();fullScreen();
        ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);
        LinearLayout wrap=new LinearLayout(this);wrap.setGravity(Gravity.CENTER);wrap.setPadding(dp(20),dp(20),dp(20),dp(20));wrap.setOrientation(LinearLayout.VERTICAL);
        LinearLayout box=new LinearLayout(this);box.setOrientation(LinearLayout.VERTICAL);box.setGravity(Gravity.CENTER);
        ImageView icon=new ImageView(this);icon.setImageResource(R.drawable.sl);box.addView(icon,dp(82),dp(82));
        TextView logo=singleLabel("STAR LATITUDE",11,19,AQUA);logo.setLetterSpacing(.19f);row(box,logo,10);
        row(box,label(tr("连接飞行仪表","Connect instruments"),25,INK),26);
        row(box,label(tr("电脑开启手机输出后，扫描配对码。\n请连接可信的同一局域网。","Start mobile output on your PC and scan its code.\nUse a trusted private network."),14,DUST),12);
        row(box,button(tr("扫描配对码","Scan pairing code"),true,this::scan),24);
        row(box,button(tr("粘贴配对链接","Paste pairing link"),false,this::paste),10);
        CheckBox check=new CheckBox(this);check.setText(tr("曲面保护 · 按键向内收","Curved edges · Inset controls"));check.setTextSize(15);check.setTextColor(INK);check.setChecked(curve);
        check.setOnCheckedChangeListener((v,b)->{curve=b;getPreferences(MODE_PRIVATE).edit().putBoolean("curve",b).apply();fit();});row(box,check,14);
        TextView privacy=label(tr("本地扫码　 ·　使用说明与隐私　 ↗","Local scan   ·   Help and privacy  ↗"),13,DUST);
        privacy.setPadding(0,dp(12),0,dp(12));privacy.setOnClickListener(v->about());row(box,privacy,6);
        row(box,singleLabel(tr("安卓客户端","Android")+"  ·  "+installedVersion(),8,12,0xff98b3bf),2);
        wrap.addView(box,new LinearLayout.LayoutParams(F,W));scroll.addView(wrap,new ScrollView.LayoutParams(F,W));
        root.addView(scroll,new FrameLayout.LayoutParams(F,F));
        wrap.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob)->{
            if(r-l>0){int target=Math.min(dp(480),Math.max(dp(180),r-l-dp(40)));
                ViewGroup.LayoutParams layout=box.getLayoutParams();
                if(layout.width!=target){layout.width=target;box.setLayoutParams(layout);}
            }
        });
    }
    private void about(){
        new AlertDialog.Builder(this).setTitle("Star Latitude  0.2.1")
          .setMessage(tr("连接后旋转手机可切换横竖屏。系统返回键退出仪表。曲面手机可在连接前开启边缘保护。\n\n相机只用于本地扫码，不保存或上传照片。支持可信局域网内的星纬地址，HTTP 传输未加密。默认只读，需从电脑授权触控。请勿粘贴游戏口令。离开前可在电脑端关闭手机输出。","Rotate to switch layout. Back leaves the panel. Enable curved edge protection before connecting.\n\nCamera frames are processed locally and never saved. Only use this app on a trusted network. Local HTTP traffic is unencrypted. Phone control requires permission on the PC. Never paste a game passphrase.")+"\n\nZXing 3.5.3 · Apache 2.0\n© ZXing authors · github.com/zxing/zxing")
          .setNeutralButton("Apache 2.0",(d,n)->showLicense()).setPositiveButton(android.R.string.ok,null).show();
    }
    private void showLicense(){
        try(java.io.InputStream is=getAssets().open("ZXing-Apache-2.0.txt");java.util.Scanner input=new java.util.Scanner(is,"UTF-8").useDelimiter("\\A")){
            new AlertDialog.Builder(this).setTitle("ZXing").setMessage(input.next()).setPositiveButton(android.R.string.ok,null).show();
        }catch(Exception ignored){}
    }
    private void paste(){
        EditText entry=new EditText(this);entry.setSingleLine();entry.setSaveEnabled(false);entry.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
        entry.setHint("http://…/#pair=…");entry.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD|InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        new AlertDialog.Builder(this).setTitle(tr("星纬配对链接","Pairing link")).setView(entry)
          .setPositiveButton(tr("连接","Connect"),(d,n)->{String value=entry.getText().toString().trim();entry.setText("");open(value);})
          .setNegativeButton(android.R.string.cancel,null).show();
    }
    private void scan(){
        if(checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{Manifest.permission.CAMERA},5);return;}
        closeCamera();root.removeAllViews();root.setPadding(0,0,0,0);fullScreen();
        camera=new QRView(this,new QRView.Result(){
            public void read(String value){open(value);}
            public void unavailable(){home();toast(tr("相机不可用，可粘贴链接","Camera unavailable. Paste the link instead."));}
        });
        root.addView(camera,new FrameLayout.LayoutParams(F,F));
        TextView hint=scanHint=label(tr("对准电脑上的星纬二维码","Scan the code on your PC"),16,INK);
        hint.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,new int[]{0xe7071924,0x70071924,0x00071924}));
        root.addView(hint,new FrameLayout.LayoutParams(F,W,Gravity.TOP));
        TextView cancel=scanBack=button(tr("返回","Back"),false,this::home);
        FrameLayout.LayoutParams p=new FrameLayout.LayoutParams(W,W,Gravity.CENTER_HORIZONTAL|Gravity.BOTTOM);p.bottomMargin=dp(16);root.addView(cancel,p);fit();root.post(this::fit);
    }
    @Override public void onRequestPermissionsResult(int request,String[] names,int[] results){
        super.onRequestPermissionsResult(request,names,results);
        if(request==5&&results.length>0&&results[0]==PackageManager.PERMISSION_GRANTED)scan();
        else toast(tr("没有相机权限，可粘贴配对链接","Use the paste option without camera permission."));
    }
    private void toast(String txt){Toast.makeText(this,txt,Toast.LENGTH_LONG).show();}
    @android.annotation.SuppressLint("SetJavaScriptEnabled")
    private void open(String url){
        final String origin=LocalPair.origin(url);
        if(origin==null){toast(tr("仅支持星纬局域网配对码","This is not a local Star Latitude link."));return;}
        closeCamera();closeWeb();root.removeAllViews();
        WebView v=new WebView(this);web=v;
        v.setBackgroundColor(DARK);v.setKeepScreenOn(true);v.setSaveEnabled(false);v.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        WebSettings settings=v.getSettings();settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);
        settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);settings.setDatabaseEnabled(false);
        settings.setGeolocationEnabled(false);settings.setJavaScriptCanOpenWindowsAutomatically(false);settings.setSupportMultipleWindows(false);
        settings.setUserAgentString(settings.getUserAgentString()+" StarLatitudeAndroid/5 StarLatitudeDevice/6 StarLatitudeBuild/"+installedCode());
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);settings.setUseWideViewPort(true);settings.setTextZoom(100);
        if(Build.VERSION.SDK_INT>=29)settings.setForceDark(WebSettings.FORCE_DARK_OFF);
        CookieManager.getInstance().setAcceptCookie(false);
        v.setWebViewClient(new WebViewClient(){
            private boolean allowed(android.net.Uri uri){
                return ("http://"+uri.getEncodedAuthority()).equals(origin)&&"http".equals(uri.getScheme());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest r){
                return !allowed(r.getUrl())||!"/".equals(r.getUrl().getPath());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest r){
                if(allowed(r.getUrl())&&r.getMethod().equals("GET")){
                    if(DeviceReport.PATH.equals(r.getUrl().getEncodedPath()))return DeviceReport.request(MainActivity.this,view,r,chinese,origin);
                    return TouchIdentity.intercept(origin,r);
                }
                return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",java.util.Collections.emptyMap(),new java.io.ByteArrayInputStream(new byte[0]));
            }
            @Override public void onPageFinished(WebView view,String value){if(view==web){view.clearHistory();fullScreen();fit();}}
            @Override public void onReceivedError(WebView view,WebResourceRequest r,WebResourceError e){
                if(r.isForMainFrame()&&web==view)root.post(()->{if(web==view){home();toast(tr("无法连接，请检查 Wi-Fi 和电脑上的手机输出","Check Wi-Fi and mobile output on the PC."));}});
            }
        });
        root.addView(v,new FrameLayout.LayoutParams(F,F));fullScreen();fit();v.loadUrl(url);
    }
    private void closeCamera(){if(camera!=null){camera.stop();camera=null;}scanHint=null;scanBack=null;}
    private void closeWeb(){
        if(web!=null){WebView last=web;web=null;last.stopLoading();root.removeView(last);last.clearHistory();last.destroy();}
    }
    private void back(){if(web!=null||camera!=null)home();else finish();}
    @Override public void onBackPressed(){back();}
    @Override protected void onResume(){super.onResume();paused=false;fullScreen();if(camera!=null)camera.open();if(web!=null){web.onResume();fit();}}
    @Override protected void onPause(){paused=true;if(camera!=null)camera.stop();if(web!=null)web.onPause();super.onPause();}
    @Override public void onWindowFocusChanged(boolean focus){super.onWindowFocusChanged(focus);if(focus&&!paused){fullScreen();if(camera!=null)camera.open();root.post(this::fit);}}
    @Override protected void onDestroy(){closeCamera();closeWeb();super.onDestroy();}
}