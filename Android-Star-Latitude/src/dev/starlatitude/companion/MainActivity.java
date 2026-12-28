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
    private String panelOrigin;
    private ReportHandoff reports;
    private boolean reportLinked;
    private Runnable openingTimeout;
    private TextView openingNotice;
    private static final String LAST_DISPLAY="layout.display", BOOKMARK="receiver.origin", LAST_SEEN="receiver.seen", AUTO_VIEW="receiver.remember";
    private static final String RECEIVER_PATH="/.well-known/star-latitude-receiver/";
    private AlertDialog micAsk;
    private ImageView micMark;
    private FrameLayout micOverlay;
    private PhoneMic mic;
    private boolean pendingMicScan;
    private int priorOrientation;
    private WindowInsets insets;
    private boolean chinese,curve,paused,desktop;

    private static final String MIC_ENABLED="voiceInputEnabled", MIC_SCOPE="voiceInputScopeV2";
    private NativeMic nativeMic;
    private boolean requestingNative,waitingForDevice,parked,readyNative,returnIdle;
    private int nativeEpoch;
    private TextView nativeChoice;
    private AlertDialog micPicker;
    private boolean phonePageReady;
    private MicConsent consent;
    private boolean audioAllowed(){
        return checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED;
    }
    private boolean nativeEnabled(){return consent.allowed(desktop,audioAllowed());}
    private String choiceLabel(){
        return !nativeEnabled()?tr("未开启","Off"):
            consent.scope()==MicConsent.ONCE?tr("仅本次使用","This session"):tr("使用手机仪表时","While using the phone panel");
    }
    private void syncChoice(){
        if(nativeChoice!=null)nativeChoice.setText(tr("手机麦克风　·　","Phone mic  ·  ")+choiceLabel());
    }
    private void applyMicChoice(){
        // ONCE is deliberately persisted as OFF, including after process death.
        getPreferences(MODE_PRIVATE).edit().putInt(MIC_SCOPE,consent.saved()).remove(MIC_ENABLED).apply();
        syncChoice();
        if(!nativeEnabled()){
            requestingNative=false;returnIdle=false;pendingMicScan=false;stopMic();
        }else if(web!=null&&nativeMic!=null){
            requestingNative=true;
            root.post(this::settleNative);
        }else if(web!=null&&!desktop){
            // Only an explicit request from the old dedicated-code menu.
            pendingMicScan=true;root.post(this::continueMicScan);
        }
    }
    private void revokeMic(){
        consent.cancel();applyMicChoice();
    }
    private void requestScope(int scope){
        if(paused||desktop||isFinishing()||isDestroyed())return;
        if(scope==MicConsent.OFF){revokeMic();return;}
        if(!consent.request(scope,desktop))return;
        if(audioAllowed()){
            consent.finish(true,desktop);applyMicChoice();
        }else{
            try{requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},43);}
            catch(RuntimeException unavailable){revokeMic();}
        }
    }
    private void offerOnFirstPair(){
        if(phonePageReady&&foregroundMic()&&consent.first(desktop,nativeMic!=null))optionalMic();
    }
    private void optionalMic(){
        if(paused||desktop||micPicker!=null||consent.pending()||isFinishing()||isDestroyed())return;
        final ScrollView sheet=new ScrollView(this);
        final LinearLayout list=new LinearLayout(this);
        list.setOrientation(LinearLayout.VERTICAL);
        list.setPadding(dp(20),dp(8),dp(20),dp(18));
        sheet.addView(list,new ScrollView.LayoutParams(F,W));
        TextView detail=label(tr("只在前台使用手机仪表时可用。电脑授权触控后先待命。电脑试麦时只发音量，开启监听后才把声音加密发给这台电脑做本地识别，不保存录音。切到后台或旋转立即停麦。\n\n仅本次在退出仪表时失效。始终允许只记住选择，仍须系统授权。按返回键可更改，拒绝也能用仪表。",
           "Phone panel only, in the foreground. A PC with control permission can test levels or enable listening. Only then is audio sent over an encrypted connection for local recognition. Nothing is recorded. Leaving the app or rotating stops capture.\n\nThis session ends on disconnect. Remembering your choice never overrides Android. Use Back to change it. The panel also works without a mic."),14,INK);
        detail.setGravity(Gravity.START);
        row(list,detail,0);
        final AlertDialog dialog=new AlertDialog.Builder(this)
            .setTitle(tr("手机麦克风　·　可选","Optional phone microphone"))
            .setView(sheet).setOnCancelListener(d->revokeMic()).create();
        micPicker=dialog;
        dialog.setOnDismissListener(d->{if(micPicker==dialog)micPicker=null;});
        final int[] scopes={MicConsent.ONCE,MicConsent.ALWAYS,MicConsent.OFF};
        final String[] names={tr("仅本次使用","Only this session"),
            tr("始终允许（在使用手机仪表时）","Always allow while using the phone panel"),
            tr("取消授权","Don’t allow")};
        for(int i=0;i<scopes.length;i++){
            final int scope=scopes[i];
            final TextView action=button(names[i],scope==MicConsent.ONCE,()->{
                if(micPicker!=dialog||!dialog.isShowing())return;
                dialog.dismiss();requestScope(scope);
            });
            action.setTextSize(15);action.setFilterTouchesWhenObscured(true);
            row(list,action,i==0?16:8);
        }
        dialog.show();
    }
    // A foreground capture mark is an overlay, not a bar. Its visibility must
    // never change the safe area, move the dashboard, or steal control taps.
    private void markMic(int mode){
        if(mode!=1&&mode!=2){
            if(micMark!=null){root.removeView(micMark);micMark=null;}
            return;
        }
        if(micMark==null){
            ImageView image=new ImageView(this);
            image.setImageResource(android.R.drawable.ic_btn_speak_now);
            image.setColorFilter(0xffffd593);
            GradientDrawable background=new GradientDrawable();
            background.setShape(GradientDrawable.OVAL);background.setColor(0xbb0b2331);
            image.setBackground(background);image.setAlpha(.82f);
            image.setPadding(dp(2),dp(2),dp(2),dp(2));
            image.setClickable(false);image.setFocusable(false);
            image.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
            FrameLayout.LayoutParams lp=new FrameLayout.LayoutParams(dp(17),dp(17),Gravity.TOP|Gravity.RIGHT);
            lp.topMargin=dp(1);lp.rightMargin=dp(3);
            root.addView(image,lp);micMark=image;
        }
        micMark.setContentDescription(mode==2?tr("测试电平，按返回停止","Mic test. Back to stop"):
                                           tr("正在收音，按返回停止","Listening. Back to stop"));
    }
    private void nativeMenu(){
        if(web==null||desktop||paused||isFinishing()||nativeMic==null)return;
        boolean on=nativeEnabled(),connected=mic!=null&&readyNative&&!parked;
        boolean stop=on&&(mic!=null||waitingForDevice||requestingNative);
        String note=!on?tr("手机麦克风已关闭","Phone microphone off"):
            connected?tr("手机麦克风已连接。关闭菜单后仅恢复待命。","Mic connected. Closing this menu returns to idle only."):
            stop?tr("正在等待电脑授权或确认麦克风连接。","Waiting for PC authorization or microphone connection."):
            tr("手机麦克风未连接，请核对电脑触控授权。","Mic not connected. Check PC touch permission.");
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle(tr("手机仪表盘","Phone dashboard"))
            .setMessage(note+"\n"+choiceLabel())
            .setNeutralButton(tr("麦克风设置","Mic settings"),(d,n)->optionalMic())
            .setPositiveButton(tr("返回连接页","Pairing options"),(d,n)->home())
            .setNegativeButton(tr("继续使用","Stay"),null).create();
        dialog.show();
        dialog.getButton(AlertDialog.BUTTON_NEUTRAL).setFilterTouchesWhenObscured(true);
    }
    // A grant, focus and configuration notifications can arrive in either order.
    // Resume only the existing pair's standby. No capture mode is saved or replayed.
    private final Runnable resumeStandby=()->{
        if(!foregroundMic()||!nativeEnabled())return;
        if(mic!=null){
            if(parked)mic.resumeReady();
        }else connectIfChosen();
    };
    private boolean foregroundMic(){
        return !paused&&!desktop&&web!=null&&nativeMic!=null&&hasWindowFocus()&&!isFinishing()&&!isDestroyed();
    }
    private void settleNative(){
        if(root==null)return;
        root.removeCallbacks(resumeStandby);
        if(foregroundMic()&&nativeEnabled())root.postDelayed(resumeStandby,230);
    }
    private void connectIfChosen(){
        if(!foregroundMic()||mic!=null||!nativeEnabled()||!requestingNative||waitingForDevice)return;
        requestingNative=false;waitingForDevice=true;parked=false;readyNative=false;
        final int id=++nativeEpoch;
        final NativeMic paired=nativeMic;
        pollForPC(id,paired,0);
    }
    private boolean sameSession(int id, NativeMic paired){
        return id==nativeEpoch&&paired==nativeMic&&web!=null&&!paused&&!desktop&&
            !isFinishing()&&hasWindowFocus()&&nativeEnabled();
    }
    private void pollForPC(int id, NativeMic paired,int attempt){
        if(!sameSession(id,paired)){
            // A delayed authorization poll can run just as focus or permission changes.
            if(id==nativeEpoch){waitingForDevice=false;requestingNative=paired==nativeMic&&nativeEnabled();settleNative();}
            return;
        }
        new Thread(()->{
            MicTicket result=null;boolean terminal=false;
            try{result=paired.poll();}
            catch(java.security.GeneralSecurityException badHost){terminal=true;}
            catch(Exception unavailable){/* No credentials, host or device log. */}
            final MicTicket next=result;final boolean fail=terminal;
            root.post(()->{
                if(!sameSession(id,paired)){
                    if(id==nativeEpoch){waitingForDevice=false;requestingNative=paired==nativeMic&&nativeEnabled();settleNative();}
                    return;
                }
                if(next==null&&!fail&&attempt<89){
                    root.postDelayed(()->pollForPC(id,paired,attempt+1),1300);
                    return;
                }
                waitingForDevice=false;
                if(next==null){

                    toast(tr("无法确认麦克风连接。请核对电脑版本、触控授权和当前网络。","Could not verify mic. Check PC version, permission and network."));
                    return;
                }
                beginMic(next);
            });
        },"Latitude microphone discovery").start();
    }
    private boolean chosenMic(){
        return nativeMic!=null&&web!=null&&!desktop&&nativeEnabled()&&
               (mic!=null||waitingForDevice||requestingNative);
    }
    private void holdNative(){
        root.removeCallbacks(resumeStandby);
        markMic(0);
        if(!chosenMic()){stopMic();return;}
        if(mic!=null&&mic.hold()){
            parked=true;readyNative=false;
        }else{
            // Before TLS is ready (notably while the PC is approving touch),
            // invalidate old discovery callbacks but keep the explicit request.
            stopMic();requestingNative=true;
        }
        settleNative();
    }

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
        android.content.SharedPreferences prefs=getPreferences(MODE_PRIVATE);
        consent=new MicConsent(prefs.getInt(MIC_SCOPE,MicConsent.UNDECIDED),
            prefs.contains(MIC_ENABLED)&&!prefs.getBoolean(MIC_ENABLED,false));
        desktop=prefs.getBoolean(LAST_DISPLAY,false);
        priorOrientation=getResources().getConfiguration().orientation;
        chinese="zh".equals(java.util.Locale.getDefault().getLanguage());
        reports=new ReportHandoff(this,chinese);
        curve=getPreferences(MODE_PRIVATE).getBoolean("curve",Build.MANUFACTURER.toLowerCase(java.util.Locale.ROOT).contains("huawei")&&Build.MODEL.toLowerCase(java.util.Locale.ROOT).startsWith("noh"));
        root=new FrameLayout(this);
        root.setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR,new int[]{0xff0c2a3b,0xff071621}));
        setContentView(root);
        root.setOnApplyWindowInsetsListener((view,v)->{insets=v;fit();return v;});
        root.addOnLayoutChangeListener((v,l,t,r,b,a,c,d,e)->{if(r-l!=d-a||b-t!=e-c)fit();});
        fullScreen();
        if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,this::back);
        if(!reopen())home();
    }
    private String lastOrigin(){
        android.content.SharedPreferences prefs=getPreferences(MODE_PRIVATE);
        String origin=prefs.getString(BOOKMARK,"");
        long seen=prefs.getLong(LAST_SEEN,0),now=System.currentTimeMillis();
        if(!LocalPair.savedOrigin(origin)||seen<=0||seen>now||(!prefs.getBoolean(AUTO_VIEW,false)&&!LocalPair.recent(seen,now))){
            if(origin!=null&&!origin.isEmpty())forgetReceiver();
            return null;
        }
        return origin;
    }
    private void forgetReceiver(){
        getPreferences(MODE_PRIVATE).edit().remove(BOOKMARK).remove(LAST_SEEN).remove(AUTO_VIEW).apply();
    }
    private boolean reopen(){
        String origin=lastOrigin();
        if(origin==null)return false;
        open(origin,false,true);return true;
    }
    private void cancelOpening(){
        if(openingTimeout!=null){root.removeCallbacks(openingTimeout);openingTimeout=null;}
        if(openingNotice!=null){root.removeView(openingNotice);openingNotice=null;}
    }
    private void receiverState(WebView source,String origin,String action){
        if(source!=web||!origin.equals(panelOrigin)||isFinishing()||isDestroyed())return;
        boolean restoring=openingTimeout!=null;
        cancelOpening();
        if(action.equals("clear")){
            if(origin.equals(lastOrigin()))forgetReceiver();
            // Keep the PC-confirmation screen when the same host answers but
            // its session is gone. No pairing request until the user taps it.
            if(restoring)return;
            home();toast(tr("配对已结束，请重新扫码或在电脑确认连接","Pairing ended. Scan again or confirm on the PC."));return;
        }
        boolean keep=action.equals("keep-phone")||action.equals("keep-desktop");
        if(keep)action=action.substring(5);
        if(!action.equals("desktop")&&!action.equals("phone"))return;
        boolean next=action.equals("desktop");
        if(next!=desktop){
            if(next){consent.disconnect();nativeMic=null;requestingNative=false;stopMic();}
            desktop=next;
        }
        android.content.SharedPreferences.Editor prefs=getPreferences(MODE_PRIVATE).edit().putBoolean(LAST_DISPLAY,desktop);
        if(keep)prefs.putBoolean(AUTO_VIEW,true);else prefs.remove(AUTO_VIEW);
        if(LocalPair.savedOrigin(origin))prefs.putString(BOOKMARK,origin).putLong(LAST_SEEN,System.currentTimeMillis());
        else prefs.remove(BOOKMARK).remove(LAST_SEEN).remove(AUTO_VIEW);
        prefs.apply();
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
        if(micMark!=null){
            FrameLayout.LayoutParams layout=(FrameLayout.LayoutParams)micMark.getLayoutParams();
            int end=r+dp(3);
            if(layout.rightMargin!=end){layout.rightMargin=end;micMark.setLayoutParams(layout);}
        }
        // CSS values in logical pixels. Extend the display behind the safe area; keep the controls inside.
        String js="(function(){const x=document.getElementById('limits');if(!x)return;const v=["+t+","+r+","+b+","+l+"];x.style.padding=v.map(v=>Math.ceil(v/devicePixelRatio)+'px').join(' ');window.dispatchEvent(new Event('resize'));"
            +"const paint=()=>{const l=document.getElementById('link');let bg='linear-gradient(145deg,#0d2a3a,#071722 70%)';if(l&&l.classList.contains('ready')){const a=document.querySelector('.departure:not([hidden]),.ground-nav:not([hidden]),.cockpit:not([hidden])');if(a){let t=getComputedStyle(a).getPropertyValue('--base').trim();if(t)bg=t;}}document.documentElement.style.background=bg;document.body.style.background=bg;};paint();if(!window.slNativeView){window.slNativeView=true;new MutationObserver(paint).observe(document.body,{attributes:true,subtree:true,attributeFilter:['class','hidden','data-maker']})}})()";
        web.evaluateJavascript(js,null);
    }
    @Override public void onConfigurationChanged(Configuration c){
        super.onConfigurationChanged(c);
        if(priorOrientation!=c.orientation){
            boolean connected=mic!=null;
            priorOrientation=c.orientation;pendingMicScan=false;
            if(nativeMic!=null)holdNative();else stopMic();
            if(connected&&nativeMic==null)toast(tr("屏幕已旋转，麦克风已关闭。需使用请重新扫码。","Screen rotated. Microphone off. Scan again to reconnect."));
        }
        fullScreen();root.post(this::fit);
    }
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
    private GradientDrawable pill(int fill,int radius){
        GradientDrawable shape=new GradientDrawable();
        shape.setColor(fill);
        shape.setCornerRadius(dp(radius));
        return shape;
    }
    private TextView button(String title,boolean primary,Runnable click){
        TextView b=label(title,16,primary?DARK:AQUA);
        b.setBackground(new android.graphics.drawable.RippleDrawable(
            android.content.res.ColorStateList.valueOf(primary?0x2612424f:0x3686e2d3),
            pill(primary?AQUA:0xff1a394a,32),null));
        b.setPadding(dp(12),dp(10),dp(12),dp(10));b.setMinHeight(dp(50));
        b.setTypeface(Typeface.DEFAULT_BOLD);b.setFocusable(true);b.setOnClickListener(v->click.run());return b;
    }
    private RadioButton tab(String title){
        RadioButton b=new RadioButton(this);
        b.setId(View.generateViewId());b.setText(title);
        b.setButtonDrawable((android.graphics.drawable.Drawable)null);
        b.setGravity(Gravity.CENTER);b.setTypeface(Typeface.DEFAULT_BOLD);b.setMinHeight(dp(48));
        b.setMaxLines(1);b.setHorizontallyScrolling(false);
        b.setAutoSizeTextTypeUniformWithConfiguration(10,15,1,android.util.TypedValue.COMPLEX_UNIT_SP);
        b.setPadding(dp(4),dp(6),dp(4),dp(6));
        int[] checked={android.R.attr.state_checked};
        b.setTextColor(new android.content.res.ColorStateList(new int[][]{checked,{}},new int[]{0xffd4fffb,0xffb0cad5}));
        android.graphics.drawable.StateListDrawable states=new android.graphics.drawable.StateListDrawable();
        states.addState(checked,pill(0xff225861,30));states.addState(new int[]{},pill(Color.TRANSPARENT,30));
        states.setEnterFadeDuration(125);states.setExitFadeDuration(125);
        b.setBackground(new android.graphics.drawable.RippleDrawable(
            android.content.res.ColorStateList.valueOf(0x3686e2d3),states,pill(Color.WHITE,30)));
        return b;
    }
    private void row(LinearLayout box,View x,int top){
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(F,W);p.topMargin=dp(top);box.addView(x,p);
    }
    private void home(){
        closeCamera();closeWeb();root.removeAllViews();fit();fullScreen();
        ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);
        LinearLayout wrap=new LinearLayout(this);wrap.setOrientation(LinearLayout.VERTICAL);wrap.setGravity(Gravity.CENTER);
        LinearLayout flow=new LinearLayout(this);flow.setGravity(Gravity.CENTER);
        LinearLayout intro=new LinearLayout(this);intro.setOrientation(LinearLayout.VERTICAL);intro.setGravity(Gravity.CENTER_HORIZONTAL);
        LinearLayout form=new LinearLayout(this);form.setOrientation(LinearLayout.VERTICAL);
        form.setBackground(pill(0xff142e40,26));form.setPadding(dp(14),dp(14),dp(14),dp(14));

        LinearLayout brand=new LinearLayout(this);brand.setGravity(Gravity.CENTER);
        ImageView icon=new ImageView(this);icon.setImageResource(R.drawable.sl);icon.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        brand.addView(icon,dp(50),dp(50));
        LinearLayout text=new LinearLayout(this);text.setOrientation(LinearLayout.VERTICAL);text.setPadding(dp(12),0,0,0);
        TextView logo=singleLabel("STAR LATITUDE",10,18,INK);logo.setLetterSpacing(.12f);logo.setGravity(Gravity.START);logo.setTypeface(Typeface.DEFAULT_BOLD);
        TextView platform=singleLabel(tr("星纬   /   安卓","Android")+"   ·   "+installedVersion(),8,12,AQUA);
        platform.setGravity(Gravity.START);row(text,logo,0);row(text,platform,2);
        brand.addView(text,new LinearLayout.LayoutParams(0,W,1));row(intro,brand,0);
        TextView heading=singleLabel("",14,26,INK);heading.setTypeface(Typeface.DEFAULT_BOLD);
        TextView guide=label("",14,DUST);
        row(intro,heading,14);row(intro,guide,7);

        RadioGroup roles=new RadioGroup(this);roles.setBackground(pill(0xff091e2c,30));roles.setPadding(dp(3),dp(3),dp(3),dp(3));
        roles.setContentDescription(tr("设备用途","Device role"));
        RadioButton phone=tab(tr("手机仪表盘","Phone panel")),display=tab(tr("作为副屏","As display"));
        roles.addView(phone);roles.addView(display);
        roles.check(desktop?display.getId():phone.getId());row(form,roles,0);
        final TextView micChoice=button("",false,this::optionalMic);nativeChoice=micChoice;
        micChoice.setTextSize(14);micChoice.setFilterTouchesWhenObscured(true);
        syncChoice();
        LinearLayout recent=new LinearLayout(this);recent.setGravity(Gravity.CENTER);
        TextView resume=button(tr("继续上次连接","Reconnect"),false,()->{
            if(!reopen())home();
        });
        TextView forget=button(tr("忘记连接","Forget"),false,()->{forgetReceiver();home();});
        recent.addView(resume,new LinearLayout.LayoutParams(0,W,3));
        LinearLayout.LayoutParams remove=new LinearLayout.LayoutParams(0,W,2);remove.setMarginStart(dp(6));
        recent.addView(forget,remove);row(form,recent,10);
        Runnable refresh=()->{
            recent.setVisibility(lastOrigin()!=null?View.VISIBLE:View.GONE);
            micChoice.setVisibility(desktop?View.GONE:View.VISIBLE);
            heading.setText(desktop?tr("作为副屏","Secondary display"):tr("手机仪表盘","Phone dashboard"));
            guide.setText(desktop?
                tr("电脑配对窗选「副屏布局」\n同一局域网内扫描对应的配对码","Select the display layout on your PC.\nScan its code on the same private network."):
                tr("电脑配对窗选「手机布局」\n同一局域网内扫描对应的配对码","Select the phone layout on your PC.\nScan its code on the same private network."));
        };
        refresh.run();
        roles.setOnCheckedChangeListener((group,id)->{
            boolean requested=id==display.getId();
            if(requested!=desktop){
                desktop=requested;
                getPreferences(MODE_PRIVATE).edit().putBoolean(LAST_DISPLAY,desktop).remove(BOOKMARK).remove(LAST_SEEN).remove(AUTO_VIEW).apply();
            }
            if(desktop)consent.disconnect();syncChoice();refresh.run();
            if(android.animation.ValueAnimator.areAnimatorsEnabled()){
                heading.animate().cancel();heading.setAlpha(.55f);heading.animate().alpha(1f).setDuration(155).start();
            }
        });
        row(form,button(tr("扫描配对码","Scan pairing code"),true,this::scan),17);
        row(form,button(tr("粘贴链接或输入地址","Enter PC address or paste link"),false,this::paste),9);
        row(form,label(tr("配对有效时重开自动连接  ·  返回可切换用途","Reopens an active pairing.\nBack lets you switch layouts."),12,DUST),10);
        CheckBox check=new CheckBox(this);check.setText(tr("曲面保护 · 按键向内收","Curved edges · Inset controls"));check.setTextSize(14);check.setTextColor(INK);check.setChecked(curve);
        check.setMinHeight(dp(48));
        check.setOnCheckedChangeListener((v,b)->{curve=b;getPreferences(MODE_PRIVATE).edit().putBoolean("curve",b).apply();fit();});row(form,check,2);
        row(form,micChoice,1);
        TextView privacy=label(tr("本地扫码　 ·　使用说明与隐私　 ↗","Local scan   ·   Help and privacy  ↗"),13,DUST);
        privacy.setFocusable(true);privacy.setMinHeight(dp(44));privacy.setOnClickListener(v->about());row(form,privacy,0);
        flow.addView(intro);flow.addView(form);
        wrap.addView(flow,new LinearLayout.LayoutParams(F,W));scroll.addView(wrap,new ScrollView.LayoutParams(F,W));
        root.addView(scroll,new FrameLayout.LayoutParams(F,F));
        // Reflow without recreating the form. This also covers fold and split-screen changes.
        final int[] previous={-1};
        final java.util.function.IntConsumer resize=available->{
            if(available<1||available==previous[0])return;previous[0]=available;
            ConnectLayout p=new ConnectLayout(available,getResources().getDisplayMetrics().density,getResources().getConfiguration().fontScale);
            wrap.setPadding(p.inset,dp(14),p.inset,dp(14));
            flow.setLayoutParams(new LinearLayout.LayoutParams(p.width,W));
            flow.setOrientation(p.wide?LinearLayout.HORIZONTAL:LinearLayout.VERTICAL);
            intro.setLayoutParams(new LinearLayout.LayoutParams(p.intro,W));
            LinearLayout.LayoutParams item=new LinearLayout.LayoutParams(p.form,W);
            if(p.wide)item.setMarginStart(p.gap);else item.topMargin=p.gap;
            form.setLayoutParams(item);
            heading.setGravity(p.wide?Gravity.START:Gravity.CENTER);
            guide.setGravity(p.wide?Gravity.START:Gravity.CENTER);
            roles.setOrientation(p.stackedTabs?RadioGroup.VERTICAL:RadioGroup.HORIZONTAL);
            for(RadioButton button:new RadioButton[]{phone,display}){
                button.setLayoutParams(p.stackedTabs?new RadioGroup.LayoutParams(F,W):new RadioGroup.LayoutParams(0,W,1));
            }
        };
        int width=root.getWidth()-root.getPaddingLeft()-root.getPaddingRight();
        resize.accept(width>0?width:getResources().getDisplayMetrics().widthPixels);
        wrap.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob)->resize.accept(r-l));
    }
    private void about(){
        new AlertDialog.Builder(this).setTitle("Star Latitude  0.2.1")
          .setMessage(tr("在电脑勾选「记住这台设备」并点「完成」，下次先开电脑端，再开手机可自动连接。触控权限单独选择。未勾选时，电脑端需保持运行，离线最多 12 小时。地址改变请重新配对。「忘记连接」停止自动重连。重新打开应用后如需手机麦克风，请用手机仪表码扫码。\n\n连接后旋转手机可切换横竖屏。首次扫描手机仪表码后，按需选择仅本次、始终允许或取消授权。用系统返回键管理，收音中按返回立即停麦。曲面手机可在连接前开启边缘保护。\n\n从电脑接收报告后可在手机仪表盘保存或分享当前页。确认后只取这张图片，由你选择位置或接收应用。分享文件临时保存在本机缓存，读取权限限时三分钟。\n\n相机只用于本地扫码，不保存或上传照片。支持可信局域网内的星纬地址，仪表 HTTP 未加密。仅手机麦克风采用单独加密通道。默认只读，需从电脑授权触控。请勿粘贴游戏口令。离开前可在电脑端关闭对应设备输出。","Select Remember this device and Done on your PC. Start the PC app first to reconnect. Control permission is separate. Without that choice, the PC session stays valid for up to 12 hours offline while running. Pair again if the address changes. Forget stops automatic reconnect. Scan again to use the phone mic after restarting this app.\n\nRotate to switch layout. After the first phone scan, allow for one session, remember the choice or decline. Use Back to manage the optional mic or stop active capture. Enable curved edge protection before connecting.\n\nFor reports sent from the PC, confirm one image in the dashboard and choose the destination or receiving app. Sharing uses a temporary cached file and a three-minute read grant.\n\nCamera frames are processed locally and never saved. Only use this app on a trusted network. Dashboard HTTP is unencrypted. The microphone uses a separate encrypted channel after you scan your PC’s phone code. Phone control requires permission on the PC. Never paste a game passphrase.")+"\n\nZXing 3.5.3 · Apache 2.0\n© ZXing authors · github.com/zxing/zxing")
          .setNeutralButton("Apache 2.0",(d,n)->showLicense()).setPositiveButton(android.R.string.ok,null).show();
    }
    private void showLicense(){
        try(java.io.InputStream is=getAssets().open("ZXing-Apache-2.0.txt");java.util.Scanner input=new java.util.Scanner(is,"UTF-8").useDelimiter("\\A")){
            new AlertDialog.Builder(this).setTitle("ZXing").setMessage(input.next()).setPositiveButton(android.R.string.ok,null).show();
        }catch(Exception ignored){}
    }
    private void paste(){
        EditText entry=new EditText(this);entry.setSingleLine();entry.setSaveEnabled(false);entry.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
        entry.setHint("192.168.1.20:42880");entry.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD|InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        new AlertDialog.Builder(this).setTitle(tr("游戏电脑地址或配对链接","PC address or pairing link")).setView(entry)
          .setPositiveButton(tr("连接","Connect"),(d,n)->{String value=entry.getText().toString().trim();entry.setText("");open(value,false);})
          .setNegativeButton(android.R.string.cancel,null).show();
    }
    private void scan(){
        if(checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{Manifest.permission.CAMERA},5);return;}
        closeCamera();root.removeAllViews();root.setPadding(0,0,0,0);fullScreen();
        camera=new QRView(this,new QRView.Result(){
            public void read(String value){open(value,true);}
            public void unavailable(){home();toast(tr("相机不可用，可粘贴链接","Camera unavailable. Paste the link instead."));}
        });
        root.addView(camera,new FrameLayout.LayoutParams(F,F));
        TextView hint=scanHint=label(desktop?tr("扫描电脑的副屏配对码","Scan the display code on your PC"):tr("扫描电脑的手机配对码","Scan the phone code on your PC"),16,INK);
        hint.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,new int[]{0xe7071924,0x70071924,0x00071924}));
        root.addView(hint,new FrameLayout.LayoutParams(F,W,Gravity.TOP));
        TextView cancel=scanBack=button(tr("返回","Back"),false,this::home);
        FrameLayout.LayoutParams p=new FrameLayout.LayoutParams(W,W,Gravity.CENTER_HORIZONTAL|Gravity.BOTTOM);p.bottomMargin=dp(16);root.addView(cancel,p);fit();root.post(this::fit);
    }
    @Override public void onRequestPermissionsResult(int request,String[] names,int[] results){
        super.onRequestPermissionsResult(request,names,results);
        if(request==43){
            boolean allow=names.length==1&&Manifest.permission.RECORD_AUDIO.equals(names[0])&&
                results.length==1&&results[0]==PackageManager.PERMISSION_GRANTED&&audioAllowed();
            if(!consent.finish(allow,desktop))return;
            applyMicChoice();
            if(!allow)toast(tr("未获麦克风权限，仪表仍可用。可重新选择，或在系统设置 → 星纬 → 权限中开启。","Mic denied. You can retry or change the permission in Android settings. The panel still works."));
            return;
        }
        if(request==41){
            if(results.length==1&&results[0]==PackageManager.PERMISSION_GRANTED&&web!=null&&!desktop){
                pendingMicScan=true;root.post(this::continueMicScan);
            }else toast(tr("未授权，仪表仍然可用","Permission declined. The dashboard remains available."));
            return;
        }
        if(request==5&&results.length>0&&results[0]==PackageManager.PERMISSION_GRANTED)scan();
        else toast(tr("没有相机权限，可粘贴配对链接","Use the paste option without camera permission."));
    }
    private void toast(String txt){Toast.makeText(this,txt,Toast.LENGTH_LONG).show();}
    private void open(String input,boolean scan){open(input,scan,false);}
    @android.annotation.SuppressLint("SetJavaScriptEnabled")
    private void open(String input,boolean scan,boolean returning){
        final NativeMic trusted=scan&&!desktop?NativeMic.scan(input):null;
        // Do not silently fall back to delivering a scanner credential to the web.
        final String url=scan&&!desktop?(trusted==null?null:trusted.dashboard):LocalPair.address(input,desktop,scan);
        if(url==null){
            if(camera!=null)home();
            toast(tr("请输入星纬局域网地址和端口，或完整配对链接","Use the local PC address with its port or a complete pairing link."));return;
        }
        final String origin=url.substring(0,url.indexOf("/#"));
        closeCamera();closeWeb();root.removeAllViews();
        WebView v=new WebView(this);web=v;panelOrigin=origin;
        nativeMic=trusted;nativeChoice=null;requestingNative=trusted!=null&&nativeEnabled();
        v.setBackgroundColor(DARK);v.setKeepScreenOn(true);v.setSaveEnabled(false);v.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        WebSettings settings=v.getSettings();settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);
        settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);settings.setDatabaseEnabled(false);
        settings.setGeolocationEnabled(false);settings.setJavaScriptCanOpenWindowsAutomatically(false);settings.setSupportMultipleWindows(false);
        settings.setUserAgentString(settings.getUserAgentString()+" StarLatitudeAndroid/5 StarLatitudeDevice/6 StarLatitudeBuild/"+installedCode()+" StarLatitudeMic/2 StarLatitudeResume/1 StarLatitudeRemember/1 StarLatitudeReports/1");
        reports.attach(v);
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
                    String path=r.getUrl().getEncodedPath();
                    if(path!=null&&path.startsWith(RECEIVER_PATH)){
                        String action=path.substring(RECEIVER_PATH.length());
                        if(!r.isForMainFrame()&&!r.isRedirect()&&r.getUrl().getEncodedQuery()==null&&
                            r.getRequestHeaders().entrySet().stream().anyMatch(h->"X-Star-Latitude-Receiver".equalsIgnoreCase(h.getKey())&&"1".equals(h.getValue()))&&
                            ("clear".equals(action)||"phone".equals(action)||"desktop".equals(action)||"keep-phone".equals(action)||"keep-desktop".equals(action))){
                            root.post(()->{
                                if(view!=web||!origin.equals(panelOrigin))return;
                                reportLinked="phone".equals(action)||"keep-phone".equals(action);
                                if(!reportLinked)reports.pause();
                                receiverState(view,origin,action);
                            });
                        }
                        return new WebResourceResponse("text/plain","UTF-8",200,"OK",
                            java.util.Collections.singletonMap("Cache-Control","no-store"),new java.io.ByteArrayInputStream(new byte[0]));
                    }
                    if(ReportImage.PATH.equals(r.getUrl().getEncodedPath()))return reports.request(view,origin,r);
                    if(DeviceReport.PATH.equals(r.getUrl().getEncodedPath()))return DeviceReport.request(MainActivity.this,view,r,chinese,origin);
                    return TouchIdentity.intercept(origin,r);
                }
                return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",java.util.Collections.emptyMap(),new java.io.ByteArrayInputStream(new byte[0]));
            }
            @Override public void onPageFinished(WebView view,String value){if(view==web){view.clearHistory();fullScreen();fit();phonePageReady=true;root.post(MainActivity.this::offerOnFirstPair);root.post(MainActivity.this::connectIfChosen);}}
            @Override public void onReceivedError(WebView view,WebResourceRequest r,WebResourceError e){
                if(r.isForMainFrame()&&web==view)root.post(()->{if(web==view){home();toast(tr("请检查同一局域网、电脑配对窗口和星纬防火墙权限","Check the private network, the PC pairing window and app firewall permission."));}});
            }
        });
        if(returning){
            openingNotice=button(tr("正在恢复上次连接  ·  取消","Reconnecting  ·  Cancel"),false,this::home);
            openingTimeout=()->{
                if(web!=v)return;
                home();toast(tr("暂时连不上上次的电脑，可以重试或重新扫码","PC unavailable. Retry or scan a new code."));
            };
            root.postDelayed(openingTimeout,7000);
        }
        root.addView(v,new FrameLayout.LayoutParams(F,F));fullScreen();fit();
        if(returning)root.addView(openingNotice,new FrameLayout.LayoutParams(W,W,Gravity.CENTER));
        boolean saved=returning&&getPreferences(MODE_PRIVATE).getBoolean(AUTO_VIEW,false);
        v.loadUrl(returning?url+"&sl-resume=1"+(saved?"&sl-saved=1":""):url);
    }
    // The dedicated microphone invitation never enters the WebView. Keep
    // the paired dashboard alive below the native scanner and consent dialog.
    private void microphoneMenu(){
        if(web==null||desktop||paused||isFinishing())return;
        new AlertDialog.Builder(this).setTitle(tr("手机仪表盘","Phone dashboard"))
          .setMessage(tr("用手机麦克风向这台电脑发出语音指令？需要先在电脑上允许触控，再扫描电脑语音设置中的专用码。",
                         "Use this phone for voice commands? Allow controls on the PC, then scan its dedicated microphone code in Voice settings."))
          .setNeutralButton(tr("手机麦克风","Phone mic"),(d,n)->optionalMic())
          .setPositiveButton(tr("返回连接页","Pairing options"),(d,n)->home())
          .setNegativeButton(tr("继续使用","Stay"),null).show();
    }
    private void requestMicScan(){
        if(web==null||desktop||mic!=null||micOverlay!=null||paused||isFinishing())return;
        if(checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED){
            requestPermissions(new String[]{Manifest.permission.CAMERA},41);return;
        }
        if(!nativeEnabled())return;
        final String host=panelOrigin;
        if(host==null)return;
        FrameLayout cover=micOverlay=new FrameLayout(this);
        cover.setBackgroundColor(DARK);
        cover.setClickable(true);
        root.addView(cover,new FrameLayout.LayoutParams(F,F));
        camera=new QRView(this,new QRView.Result(){
            public void read(String value){
                if(micOverlay!=cover)return;
                endMicScan();
                if(paused||web==null||!host.equals(panelOrigin))return;
                MicTicket ticket=MicTicket.parse(value,host);
                if(ticket==null){toast(tr("请扫描当前电脑的手机麦克风专用码","Use the phone mic code on this PC."));return;}
                confirmMic(ticket);
            }
            public void unavailable(){
                if(micOverlay==cover){endMicScan();toast(tr("相机不可用","Camera unavailable."));}
            }
        },true);
        cover.addView(camera,new FrameLayout.LayoutParams(F,F));
        scanHint=label(tr("扫描本机的「手机麦克风」专用码","Scan the PC’s phone microphone code"),16,INK);
        scanHint.setBackgroundColor(0xb8071924);
        cover.addView(scanHint,new FrameLayout.LayoutParams(F,W,Gravity.TOP));
        scanBack=button(tr("取消","Cancel"),false,this::endMicScan);
        cover.addView(scanBack,new FrameLayout.LayoutParams(W,W,Gravity.BOTTOM|Gravity.CENTER_HORIZONTAL));
        fit();root.post(this::fit);
    }
    private void endMicScan(){
        if(micOverlay==null)return;
        closeCamera();root.removeView(micOverlay);micOverlay=null;
        fit();
    }
    private void continueMicScan(){
        if(!pendingMicScan||paused||!hasWindowFocus())return;
        pendingMicScan=false;
        requestMicScan();
    }
    private void confirmMic(MicTicket ticket){
        String title=ticket.testOnly?tr("仅测试音量","Level test only"):tr("使用这台手机的麦克风","Use this microphone");
        String detail=ticket.testOnly?
          tr("确认后会打开麦克风，只发送音量数值，不传声音。",
             "The microphone will turn on. Only the level is sent. No sound is transmitted."):
          tr("连接后先待命。电脑启动监听时，手机声音会加密发给这台电脑做本地识别。电平测试只传音量数值。",
             "Initially idle. When listening is requested, audio is encrypted for recognition on this PC. Level tests send only volume.");
        String note=tr("仅限本次前台连接，最长两小时。按返回、切到后台或旋转屏幕即结束。不会保存录音。",
                       "Foreground only, up to two hours. Use Back, rotate or leave the app to stop. No recording is saved.");
        micAsk=new AlertDialog.Builder(this).setTitle(title)
          .setMessage(ticket.origin.substring(7)+"\n\n"+detail+"\n\n"+note)
          .setNegativeButton(android.R.string.cancel,null)
          .setPositiveButton(ticket.testOnly?tr("开始测试","Test"):tr("本次允许","Allow once"),(d,n)->beginMic(ticket)).create();
        micAsk.setOnDismissListener(d->micAsk=null);
        micAsk.show();
        micAsk.getButton(AlertDialog.BUTTON_POSITIVE).setFilterTouchesWhenObscured(true);
    }
    private void beginMic(MicTicket ticket){
        if(paused||web==null||desktop||!nativeEnabled()||mic!=null||!ticket.origin.equals(panelOrigin)||
            checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED)return;
        PhoneMic current=new PhoneMic(ticket,(sender,state)->root.post(()->{
            if(sender!=mic)return;
            if(state<0){
                stopMic();
                toast(ticket.nativePair?
                    tr("手机麦克风未连接。按返回键可重连。","Mic not connected. Use Back to retry."):
                    tr("手机麦克风未连接，请刷新专用码。","Mic not connected. Refresh its code."));
                return;
            }
            if(paused||web==null||desktop){stopMic();return;}
            if(ticket.nativePair){
                if(state==3){parked=true;readyNative=false;markMic(0);settleNative();return;}
                if(!hasWindowFocus()){holdNative();return;}
                if(parked&&state>0)return;
                parked=false;readyNative=true;
            }
            markMic(state);
        }));
        mic=current;
        current.start();
        root.postDelayed(micWatch,500);
    }
    private final Runnable micWatch=new Runnable(){
        @Override public void run(){
            if(mic==null)return;
            if(paused||web==null||desktop||(!hasWindowFocus()&&!parked)||!mic.healthy()||
              checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED){
                stopMic();toast(tr("手机麦克风已关闭","Phone microphone off."));return;
            }
            root.postDelayed(this,500);
        }
    };
    private void stopMic(){
        ++nativeEpoch;waitingForDevice=false;parked=false;readyNative=false;
        if(root!=null){root.removeCallbacks(micWatch);root.removeCallbacks(resumeStandby);}
        PhoneMic old=mic;mic=null;
        if(old!=null)old.stop();
        markMic(0);
        if(micAsk!=null){micAsk.dismiss();micAsk=null;}
        endMicScan();
    }
    private void closeCamera(){if(camera!=null){camera.stop();camera=null;}scanHint=null;scanBack=null;}
    boolean reportPage(WebView view,String origin){
        if(!reportLinked||desktop||paused||view!=web||!origin.equals(panelOrigin)||!phonePageReady||
           !view.isShown()||isDestroyed()||isFinishing())return false;
        String page=view.getUrl();
        return page!=null&&(page.equals(origin+"/")||page.startsWith(origin+"/#"));
    }
    @Override protected void onActivityResult(int request,int result,android.content.Intent data){
        if(request==ReportHandoff.SAVE){reports.chosen(result,data);return;}
        super.onActivityResult(request,result,data);
    }
    private void closeWeb(){
        reportLinked=false;
        if(reports!=null)reports.close();
        cancelOpening();
        if(web!=null)consent.disconnect();
        phonePageReady=false;
        if(micPicker!=null){micPicker.dismiss();micPicker=null;}
        pendingMicScan=false;requestingNative=false;returnIdle=false;nativeMic=null;panelOrigin=null;stopMic();
        if(web!=null){WebView last=web;web=null;last.stopLoading();root.removeView(last);last.clearHistory();last.destroy();}
    }
    private void back(){
        if(openingTimeout!=null){home();return;}
        if(micOverlay!=null){endMicScan();return;}
        if(nativeMic!=null){
            if(micMark!=null){
                revokeMic();toast(tr("手机麦克风已关闭","Phone microphone off."));return;
            }
            nativeMenu();return;
        }
        if(mic!=null){revokeMic();toast(tr("手机麦克风已关闭","Phone microphone off."));return;}
        if(web!=null&&!desktop){microphoneMenu();return;}
        if(web!=null||camera!=null)home();else finish();
    }
    @Override public void onBackPressed(){back();}
    @Override protected void onResume(){
        super.onResume();paused=false;fullScreen();syncChoice();root.post(this::offerOnFirstPair);
        if(returnIdle){returnIdle=false;requestingNative=nativeMic!=null&&!desktop&&nativeEnabled();}
        settleNative();root.post(this::continueMicScan);
        if(camera!=null)camera.open();if(web!=null){web.onResume();fit();}
    }
    @Override protected void onPause(){
        reports.pause();
        paused=true;returnIdle=chosenMic();requestingNative=false;stopMic();
        if(camera!=null)camera.stop();if(web!=null)web.onPause();super.onPause();
    }
    @Override public void onWindowFocusChanged(boolean focus){
        super.onWindowFocusChanged(focus);
        if(!focus&&!paused&&(mic!=null||waitingForDevice)){
            if(nativeMic!=null)holdNative();else stopMic();
        }
        if(focus&&!paused){
            fullScreen();settleNative();root.post(this::offerOnFirstPair);root.post(this::continueMicScan);
            if(camera!=null)camera.open();root.post(this::fit);
        }
    }
    @Override protected void onStop(){stopMic();super.onStop();}
    @Override protected void onDestroy(){closeWeb();closeCamera();super.onDestroy();}
}
