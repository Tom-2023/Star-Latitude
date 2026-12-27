"""Exercise the actual MainActivity bookmark methods. No OS, credentials or network."""
from pathlib import Path
import os, subprocess, tempfile

src = Path(__file__).resolve().parents[1] / "src/dev/starlatitude/companion"
activity = (src / "MainActivity.java").read_text("utf-8")
jdk = Path(os.environ["JAVA_HOME"]) / "bin"


def between(start, end):
    i = activity.index(start)
    return activity[i:activity.index(end, i)]


fake = """package dev.starlatitude.companion;
import java.util.*;
final class BookmarkTest {
    static final int MODE_PRIVATE=0;
    static final class WebView {}
    static final class TextView {}
    static final class Root { void removeCallbacks(Runnable r){} void removeView(TextView v){} }
    Root root=new Root();
    static final class Store {
        final Map<String,Object> values=new HashMap<>();
        String getString(String k, String d){return (String)values.getOrDefault(k,d);}
        boolean getBoolean(String k,boolean d){return (boolean)values.getOrDefault(k,d);}
        long getLong(String k,long d){return (long)values.getOrDefault(k,d);}
        Store edit(){return this;}
        Store putLong(String k,long v){values.put(k,v);return this;}
        Store putString(String k,String v){values.put(k,v);return this;}
        Store putBoolean(String k,boolean v){values.put(k,v);return this;}
        Store remove(String k){values.remove(k);return this;}
        void apply(){}
    }
    static final class Consent { void disconnect(){} }
    final Consent consent=new Consent();
    final Store prefs;
    Store getPreferences(int m){return prefs;}
    WebView web=new WebView();
    boolean desktop,requestingNative,atHome;
    Object nativeMic;
    String panelOrigin="http://192.168.1.4:42883";
    String opened="";
    void open(String origin,boolean scan,boolean resuming){require(!scan&&resuming);opened=origin;}
    void home(){atHome=true;}
    void toast(String msg){}
    String tr(String a,String b){return a;}
    boolean isFinishing(){return false;}boolean isDestroyed(){return false;}
    void stopMic(){}
    BookmarkTest(Store saved){prefs=saved;desktop=prefs.getBoolean(LAST_DISPLAY,false);}
    static int count;
    static void require(boolean b){count++;if(!b)throw new AssertionError("case "+count);}
"""
checks = """
    public static void main(String[] args){
        for(boolean display:new boolean[]{false,true}){
            Store prefs=new Store();
            BookmarkTest a=new BookmarkTest(prefs);
            String role=display?"desktop":"phone",origin=a.panelOrigin;
            require(!a.reopen());
            a.receiverState(new WebView(),origin,role);
            a.receiverState(a.web,"http://192.168.1.2:42880",role);
            a.receiverState(a.web,origin,"invalid");
            require(!a.reopen());
            a.receiverState(a.web,origin,role);
            require(prefs.values.keySet().equals(Set.of(BOOKMARK,LAST_SEEN,LAST_DISPLAY)));
            BookmarkTest b=new BookmarkTest(prefs);
            require(b.desktop==display&&b.reopen()&&origin.equals(b.opened));
            require(b.nativeMic==null&&!b.requestingNative);
            b.receiverState(b.web,origin,"clear");
            require(b.atHome&&!b.reopen());
            BookmarkTest c=new BookmarkTest(prefs);
            require(c.desktop==display&&!c.reopen());
            c.receiverState(c.web,origin,role);
            c.forgetReceiver();
            require(!new BookmarkTest(prefs).reopen());
            c.receiverState(c.web,origin,role);
            prefs.putLong(LAST_SEEN,System.currentTimeMillis()-43200000L);
            require(!new BookmarkTest(prefs).reopen());
            c.receiverState(c.web,origin,role);
            prefs.putString(BOOKMARK,origin+"/#pair="+"a".repeat(32));
            require(!new BookmarkTest(prefs).reopen());
        }
        System.out.println("PASS "+count+" Android reopen, role, expiry, forget and stale callbacks");
    }
}
"""
methods = between("    private String lastOrigin()", "    private void fit()")
methods = methods.replace("android.content.SharedPreferences.Editor", "Store").replace("android.content.SharedPreferences", "Store")
java = fake + between("    private Runnable openingTimeout;", "    private AlertDialog micAsk;") + methods + checks
with tempfile.TemporaryDirectory(prefix="sl-resume-") as tmp:
    test = Path(tmp) / "BookmarkTest.java"
    test.write_text(java, "utf-8")
    subprocess.run([jdk / "javac", "--release", "11", "-encoding", "UTF-8", "-d", tmp,
                    src / "LocalPair.java", test], check=True)
    subprocess.run([jdk / "java", "-cp", tmp, "dev.starlatitude.companion.BookmarkTest"], check=True)
