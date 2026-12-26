"""Run MainActivity's permission callbacks with in-memory Android doubles.
The real picker code, consent transitions and grant method are compiled from
this tree. This does not render Android, request OS permission, or use audio.
"""
from pathlib import Path
import os, subprocess, tempfile

root = Path(__file__).resolve().parents[1]
src = root / "src/dev/starlatitude/companion"
main = (src / "MainActivity.java").read_text("utf-8")
jdk = Path(os.environ["JAVA_HOME"]) / "bin"


def between(start, end):
    i = main.index(start)
    return main[i:main.index(end, i)]


doubles = """package dev.starlatitude.companion;
import java.util.*;
import java.util.function.Consumer;
public final class PermissionFlow {
    static final int MODE_PRIVATE=0, INK=1, F=-1, W=-2;
    static final class Manifest {static class permission {static final String RECORD_AUDIO="record";}}
    static final class PackageManager {static final int PERMISSION_GRANTED=0;}
    static final class Gravity {static final int START=0;}
    static final class NativeMic {}
    static final class TextView {
        String title; Runnable click; boolean protectedTouch;
        TextView(String s,Runnable r){title=s;click=r;}
        void setText(String s){title=s;} void setTextSize(int size){} void setGravity(int gravity){}
        void setFilterTouchesWhenObscured(boolean enabled){protectedTouch=enabled;}
    }
    static final class ScrollView {
        ScrollView(Object c){}
        static class LayoutParams {LayoutParams(int w,int h){}}
        void addView(Object list,LayoutParams dim){}
    }
    static final class LinearLayout {
        static final int VERTICAL=1;
        LinearLayout(Object c){} void setOrientation(int v){} void setPadding(int a,int b,int c,int d){}
    }
    static final class AlertDialog {
        static final class Builder {
            AlertDialog dialog=new AlertDialog();
            Builder(Object context){} Builder setTitle(String s){return this;}
            Builder setView(Object view){return this;}
            Builder setOnCancelListener(Consumer<AlertDialog> c){dialog.cancel=c;return this;}
            AlertDialog create(){return dialog;}
        }
        boolean visible;Consumer<AlertDialog> end,cancel;
        void show(){visible=true;}boolean isShowing(){return visible;}
        void setOnDismissListener(Consumer<AlertDialog> d){end=d;}
        void dismiss(){visible=false;end.accept(this);}
        void back(){cancel.accept(this);dismiss();}
    }
    static final class Store {
        int mode=-1;
        Store edit(){return this;}
        Store putInt(String name,int value){if(!name.equals(MIC_SCOPE))throw new AssertionError();mode=value;return this;}
        Store remove(String name){if(!name.equals(MIC_ENABLED))throw new AssertionError();return this;}
        void apply(){}
    }
    static final class Root { void post(Runnable r){r.run();}}
    Root root=new Root();
    Store store=new Store();
    Object web;
    boolean desktop,paused,pendingMicScan,granted,focused=true;
    int prompts,stops,standby;
    ArrayList<TextView> buttons=new ArrayList<>();
    Store getPreferences(int mode){return store;}
    int checkSelfPermission(String name){return granted?0:-1;}
    void requestPermissions(String[] names,int id){
        if(id!=43||names.length!=1||!names[0].equals("record"))throw new AssertionError();
        prompts++;
    }
    boolean isDestroyed(){return false;}boolean isFinishing(){return false;}
    boolean hasWindowFocus(){return focused;}
    void stopMic(){stops++;}
    void settleNative(){if(foregroundMic()&&nativeEnabled())standby++;}
    void continueMicScan(){throw new AssertionError("ordinary scan cannot become dedicated");}
    int dp(int n){return n;}
    String tr(String zh,String en){return zh;}
    void toast(String msg){}
    TextView label(String title,int size,int color){buttons.clear();return new TextView(title,null);}
    TextView button(String s,boolean primary,Runnable r){return new TextView(s,r);}
    void row(LinearLayout list,TextView t,int pad){if(t.click!=null)buttons.add(t);}
"""

tests = """
    private static int checks;
    static void test(boolean ok){if(!ok)throw new AssertionError("check "+checks);checks++;}
    PermissionFlow(int saved,boolean trusted){
        consent=new MicConsent(saved,false);web=new Object();
        nativeMic=trusted?new NativeMic():null;
        phonePageReady=true;
    }
    void tap(int i){
        test(micPicker!=null&&micPicker.isShowing()&&buttons.size()==3);
        test(buttons.get(i).protectedTouch);
        buttons.get(i).click.run();
    }
    void answer(boolean allow){
        granted=allow;result(43,new String[]{"record"},new int[]{allow?0:-1});
    }
    public static void main(String[] args){
        PermissionFlow a=new PermissionFlow(-1,true);
        a.desktop=true;a.offerOnFirstPair();a.optionalMic();
        test(a.micPicker==null&&a.prompts==0);
        a.desktop=false;a.paused=true;a.offerOnFirstPair();test(a.micPicker==null);
        a.paused=false;a.focused=false;a.offerOnFirstPair();test(a.micPicker==null);
        a.focused=true;a.offerOnFirstPair();AlertDialog d=a.micPicker;
        a.offerOnFirstPair();test(d==a.micPicker&&a.prompts==0);
        test(a.buttons.get(0).title.equals("仅本次使用"));
        test(a.buttons.get(1).title.equals("始终允许（在使用手机仪表时）"));
        test(a.buttons.get(2).title.equals("取消授权"));
        a.tap(2);test(a.stops==1&&a.prompts==0&&a.store.mode==0);
        a.offerOnFirstPair();test(a.micPicker==null);
        a.optionalMic();a.tap(1);test(a.prompts==1&&!a.nativeEnabled());
        a.offerOnFirstPair();test(a.micPicker==null);
        a.answer(false);a.offerOnFirstPair();test(a.micPicker==null&&!a.nativeEnabled()&&a.standby==0);
        a.optionalMic();a.tap(0);a.answer(true);
        test(a.nativeEnabled()&&a.standby==1&&a.store.mode==0&&a.prompts==2);
        a.consent.disconnect();test(!a.nativeEnabled());
        a.optionalMic();a.tap(1);
        test(a.nativeEnabled()&&a.standby==2&&a.store.mode==2&&a.prompts==2);
        a.consent.disconnect();
        PermissionFlow b=new PermissionFlow(a.store.mode,true);
        b.offerOnFirstPair();test(b.micPicker==null&&b.prompts==0&&!b.nativeEnabled());
        b.granted=true;test(b.nativeEnabled());b.desktop=true;test(!b.nativeEnabled());
        b.desktop=false;b.optionalMic();b.micPicker.back();test(!b.nativeEnabled()&&b.store.mode==0);
        PermissionFlow c=new PermissionFlow(-1,false);
        c.offerOnFirstPair();test(c.micPicker==null&&c.prompts==0);
        PermissionFlow e=new PermissionFlow(-1,true);
        e.optionalMic();e.tap(1);e.consent.disconnect();e.answer(true);
        test(!e.nativeEnabled()&&e.standby==0);
        PermissionFlow h=new PermissionFlow(-1,false);
        h.web=null;h.phonePageReady=false;h.optionalMic();h.tap(0);h.answer(true);
        test(h.nativeEnabled()&&h.standby==0);
        h.web=new Object();h.nativeMic=new NativeMic();h.phonePageReady=true;
        h.offerOnFirstPair();test(h.micPicker==null);
        System.out.println("PASS "+checks+" activity scope, picker and grant-callback checks (in-memory doubles)");
    }
}
"""
java = (doubles +
        between("    private static final String MIC_ENABLED=", "    // A foreground capture") +
        between("    private boolean foregroundMic()", "    private void settleNative()") +
        "    void result(int request,String[] names,int[] results){\n" +
        between("        if(request==43)", "        if(request==41)") + "    }\n" + tests)
with tempfile.TemporaryDirectory(prefix="sl-consent-") as tmp:
    p = Path(tmp) / "PermissionFlow.java"
    p.write_text(java, "utf-8")
    subprocess.run([jdk / "javac", "--release", "11", "-encoding", "UTF-8", "-d", tmp,
                    src / "MicConsent.java", p], check=True)
    subprocess.run([jdk / "java", "-cp", tmp, "dev.starlatitude.companion.PermissionFlow"], check=True)
