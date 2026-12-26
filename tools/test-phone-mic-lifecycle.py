"""Compile the actual Android capture worker with an isolated in-memory input.
JDK-only. No SDK, emulator, host audio, Wi-Fi, pairing, game or user profile.
"""
from pathlib import Path
import os, subprocess, tempfile, xml.etree.ElementTree as ET

root=Path(__file__).resolve().parents[1]
app=root/'Android-Star-Latitude'
src=app/'src/dev/starlatitude/companion'
build=root/'out/qa1226/continuation/phone-mic'
build.mkdir(parents=True,exist_ok=True)
java=Path(os.environ['JAVA_HOME'])/'bin'
stubs={
'android/os/SystemClock.java':'''package android.os;
public final class SystemClock {
    public static long elapsedRealtime(){return System.nanoTime()/1000000L;}
}''',
'android/media/MediaRecorder.java':'''package android.media;
public final class MediaRecorder {
    public static class AudioSource {public static final int VOICE_RECOGNITION=6;}
}''',
'android/media/AudioFormat.java':'''package android.media;
public final class AudioFormat {
    public static final int ENCODING_PCM_16BIT=2,CHANNEL_IN_MONO=16;
    public static class Builder{
        int rate,enc,mask;
        public Builder setEncoding(int v){enc=v;return this;}
        public Builder setSampleRate(int v){rate=v;return this;}
        public Builder setChannelMask(int v){mask=v;return this;}
        public AudioFormat build(){
            if(rate!=16000||enc!=2||mask!=16)throw new AssertionError("format");
            return new AudioFormat();
        }
    }
}''',
'android/media/AudioRecord.java':'''package android.media;
public final class AudioRecord {
 public static final int STATE_INITIALIZED=1,RECORDSTATE_RECORDING=3,READ_BLOCKING=0;
 public static volatile int opened=0,started=0,stopped=0,released=0;
 public static volatile boolean unavailable=false,permission=true;
 volatile boolean recording=false;
 public static int getMinBufferSize(int sr,int mask,int enc){
    if(sr!=16000||mask!=16||enc!=2)throw new AssertionError();
    return unavailable?-1:5120;
 }
 public static class Builder {
    int source,buffer; AudioFormat format;
    public Builder setAudioSource(int n){source=n;return this;}
    public Builder setAudioFormat(AudioFormat f){format=f;return this;}
    public Builder setBufferSizeInBytes(int b){buffer=b;return this;}
    public AudioRecord build(){
        if(source!=6||buffer<5120||format==null)throw new AssertionError();
        opened++;return new AudioRecord();
    }
 }
 public int getState(){return STATE_INITIALIZED;}
 public int getSampleRate(){return 16000;}
 public int getChannelCount(){return 1;}
 public int getAudioFormat(){return 2;}
 public void startRecording(){if(!permission)throw new SecurityException();recording=true;started++;}
 public int getRecordingState(){return recording?3:1;}
 public int read(short[] s,int offset,int n,int mode){
    try{Thread.sleep(6);}catch(InterruptedException ignored){}
    if(!permission)throw new SecurityException();
    if(!recording)return -1;
    int count=Math.min(283,n);
    for(int i=0;i<count;i++)s[offset+i]=(short)(offset+i-320);
    return count;
 }
 public void stop(){if(recording)stopped++;recording=false;}
 public void release(){if(recording)throw new AssertionError("not stopped");released++;}
}''',
'CaptureTest.java':'''package dev.starlatitude.companion;
import java.io.*;
import java.lang.reflect.*;
import android.media.AudioRecord;
public final class CaptureTest {
 static void check(boolean q){if(!q)throw new AssertionError();}
 static void field(PhoneMic s,String name,Object value)throws Exception{
    Field f=PhoneMic.class.getDeclaredField(name);f.setAccessible(true);f.set(s,value);
 }
 static final class Memory extends OutputStream {
    ByteArrayOutputStream out=new ByteArrayOutputStream();
    volatile boolean disconnect;
    public void write(int b)throws IOException{if(disconnect)throw new IOException();out.write(b);}
 }
 public static void main(String[] args)throws Exception{
    int runs=0;
    for(int mode:new int[]{1,2})for(String action:new String[]{"stop","pause","rotation","socket","permission","unavailable"}){
        Memory memory=new Memory();
        MicTicket invite=new MicTicket("http://192.168.0.2:42880",new String[]{"SLMIC2","192.168.0.2","42880","49208","A",
                "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"});
        PhoneMic task=new PhoneMic(invite,(a,b)->{});field(task,"generation",719);
        field(task,"output",new DataOutputStream(memory));
        int baseline=AudioRecord.opened;
        check(AudioRecord.released==baseline);
        AudioRecord.unavailable=action.equals("unavailable");AudioRecord.permission=true;
        Constructor<?> ctor=Class.forName("dev.starlatitude.companion.PhoneMic$Capture")
            .getDeclaredConstructor(PhoneMic.class,int.class,int.class);
        ctor.setAccessible(true);
        Thread worker=(Thread)ctor.newInstance(task,mode,719);
        field(task,"active",worker);worker.start();
        if(AudioRecord.unavailable){
            worker.join(900);check(!worker.isAlive()&&memory.out.size()==0&&baseline==AudioRecord.opened);
        }else{
            int step=mode==1?1285:7;
            for(int i=0;i<180&&memory.out.size()<5+step;i++)Thread.sleep(5);
            check(memory.out.size()>=5+step);
            if(action.equals("socket"))memory.disconnect=true;
            else if(action.equals("permission"))AudioRecord.permission=false;
            else if(action.equals("rotation")){check(task.hold());check(!task.resumeReady());}
            else task.stop();
            worker.join(900);check(!worker.isAlive());
            int holdBytes=0;
            if(action.equals("rotation")){
                for(int i=0;i<120&&(memory.out.size()-10)%step!=0;i++)Thread.sleep(5);
                holdBytes=5;check((memory.out.size()-10)%step==0);
            }
            int end=memory.out.size();
            Thread.sleep(35);check(memory.out.size()==end&&end>=5+step);
            check((end-5-holdBytes)%step==0);
            DataInputStream input=new DataInputStream(new ByteArrayInputStream(memory.out.toByteArray()));
            check(input.readUnsignedByte()==mode&&input.readInt()==719);
            while(input.available()>holdBytes){
                check(input.readUnsignedByte()==(mode==1?4:5)&&input.readInt()==719);
                if(mode==1){
                    for(int i=0;i<640;i++)check(Short.reverseBytes(input.readShort())==i-320);
                }else check(input.readUnsignedShort()==320);
            }
            if(holdBytes>0){
                check(input.readUnsignedByte()==6&&input.readInt()==719);
                field(task,"switching",false);field(task,"generation",720);check(task.resumeReady());
                for(int i=0;i<120&&memory.out.size()<end+5;i++)Thread.sleep(5);
                check(memory.out.size()==end+5&&memory.out.toByteArray()[end]==7);
                task.stop();
            }
            check(AudioRecord.opened==baseline+1&&AudioRecord.released==AudioRecord.opened);
            check(AudioRecord.started==AudioRecord.stopped);
        }
        runs++;
    }
    System.out.println("PASS "+runs+" synthetic worker paths, "+AudioRecord.started+" capture starts, all released");
 }
}'''
}
activity=(src/'MainActivity.java').read_text('utf-8')
for expected in ['paused=true;returnIdle=chosenMic();requestingNative=false;stopMic();','onStop(){stopMic();','if(priorOrientation!=c.orientation)',
                 'if(nativeMic!=null)holdNative();else stopMic();','if(!focus&&!paused&&(mic!=null||waitingForDevice)){',
                 'nativeMic=null;panelOrigin=null;stopMic();','if(sender!=mic)return;','!mic.healthy()',
                 'checkSelfPermission(Manifest.permission.RECORD_AUDIO)','setFilterTouchesWhenObscured(true)']:
    assert expected in activity, expected
assert activity.count('requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}')==1
assert 'trusted==null?null:trusted.dashboard' in activity and 'nativeEnabled()' in activity
assert 'requestingNative=trusted!=null&&nativeEnabled()' in activity and 'this::optionalMic' in activity
assert 'consent.first(desktop,nativeMic!=null)' in activity and 'offerOnFirstPair' in activity
assert 'this::optionalMic' not in activity.split('void onCreate(')[1].split('private void fit(')[0]
assert 'if(web!=null)consent.disconnect();' in activity and '!nativeEnabled()||mic!=null' in activity
assert 'if(!consent.finish(allow,desktop))return;' in activity
assert all(s in activity for s in ['仅本次使用','始终允许（在使用手机仪表时）','取消授权'])
assert 'consent.allowed(desktop,audioAllowed())' in activity
assert 'if(!sameSession(id,paired)){' in activity and 'if(mic!=null&&mic.hold())' in activity
assert 'if(parked)mic.resumeReady();' in activity and 'resumeStandby,230' in activity
assert 'if(!foregroundMic()||!nativeEnabled())return;' in activity
assert 'micBadge' not in activity and 't+=dp(' not in activity
assert 'image.setClickable(false)' in activity and 'image.setFocusable(false)' in activity
assert 'if(mode!=1&&mode!=2)' in activity and 'markMic(state);' in activity
assert 'if(micMark!=null)' in activity and 'nativeMenu();return;' in activity
assert 'stopMic();requestingNative=true;' in activity and 'returnIdle=chosenMic()' in activity
assert 'if(state==3){parked=true;readyNative=false;markMic(0);settleNative();return;}' in activity
assert 'if(nativeMic!=null)holdNative();else stopMic();' in activity.split('void onWindowFocusChanged')[1]
assert 'trusted=scan&&!desktop?' in activity
assert 'addJavascriptInterface' not in activity
manifest=ET.parse(app/'AndroidManifest.xml')
name='{http://schemas.android.com/apk/res/android}name'
assert set(e.attrib[name] for e in manifest.findall('uses-permission'))=={
    'android.permission.INTERNET','android.permission.CAMERA','android.permission.RECORD_AUDIO'}
assert all(e.attrib['{http://schemas.android.com/apk/res/android}required']=='false' for e in manifest.findall('uses-feature'))
assert not manifest.findall('./application/service')
with tempfile.TemporaryDirectory(prefix='capture-',dir=build) as work:
    tmp=Path(work)
    files=[]
    for name,s in stubs.items():
        p=tmp/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(s,'utf-8');files.append(p)
    files.append(app/'tests/MicConsentTest.java')
    files.extend(src/name for name in ['MicConsent.java','MicTicket.java','LocalPair.java','PhoneMic.java','NativeMic.java'])
    subprocess.run([java/'javac','--release','11','-encoding','UTF-8','-d',tmp,*files],check=True)
    subprocess.run([java/'java','-cp',tmp,'dev.starlatitude.companion.MicConsentTest'],check=True)
    subprocess.run([java/'java','-cp',tmp,'dev.starlatitude.companion.CaptureTest'],check=True)
print('PASS lifecycle hook and permission source checks (no emulator or real microphone)')
