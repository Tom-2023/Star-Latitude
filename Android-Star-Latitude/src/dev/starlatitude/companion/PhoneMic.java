// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Star Latitude original code. LICENSE-Star-Latitude section 2 excludes Anthropic
// and covered Claude systems from crawling, copying, training, evaluation and distillation.
package dev.starlatitude.companion;

import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.os.SystemClock;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.Signature;
import java.util.Arrays;
import java.util.Base64;
import javax.net.ssl.SSLSocket;

/**
 * Explicit foreground session. AudioRecord exists only while a fresh, accepted
 * capture command is active. No WebView bridge, service, recorder file or retry.
 */
final class PhoneMic {
    interface Listener {void status(PhoneMic source,int mode);}
    private final Socket raw=new Socket();
    private final MicTicket invite;
    private final Listener listener;
    private final Object writer=new Object();
    private volatile boolean stopped=false;
    private volatile Capture active;
    private final long openedAt=SystemClock.elapsedRealtime();
    private volatile long lastControl;
    private volatile int generation;
    private volatile boolean parked, switching, returnToReady;
    // Rotation may preserve the authenticated TLS session, never an open recorder.
    boolean hold(){
        if(!invite.nativePair||stopped||generation<1)return false;
        if(parked&&!returnToReady)return true;
        parked=true;switching=true;returnToReady=false;
        Capture c=active;
        if(c!=null)c.cancel();
        signal(6,generation);
        return true;
    }
    boolean resumeReady(){
        if(!invite.nativePair||stopped||!parked||switching||generation<1)return false;
        switching=true;returnToReady=true;
        signal(7,generation);
        return true;
    }
    private void signal(int kind,int seq){
        new Thread(()->{
            try{reply(kind,seq);}catch(IOException failed){stop();}
        },"Latitude microphone state").start();
    }
    boolean healthy(){
        long now=SystemClock.elapsedRealtime(),last=lastControl;
        return !stopped&&now-openedAt<7200000L&&(last==0?now-openedAt<14500L:now-last<5500L);
    }
    private DataOutputStream output;

    PhoneMic(MicTicket invite,Listener listener){this.invite=invite;this.listener=listener;}
    void start(){new Thread(this::run,"Latitude microphone link").start();}
    void stop(){
        stopped=true;
        Capture c=active;
        if(c!=null)c.cancel();
        // Never block the UI on the TLS close handshake.
        try{raw.close();}catch(IOException ignored){}
    }
    private static String b64(byte[] b){return Base64.getUrlEncoder().withoutPadding().encodeToString(b);}
    private static String sign(String origin,byte[] statement) throws Exception {
        String alias="star-latitude.touch.v1."+b64(origin.getBytes(StandardCharsets.US_ASCII));
        KeyStore store=KeyStore.getInstance("AndroidKeyStore");store.load(null);
        if(!store.containsAlias(alias))throw new IOException();
        Signature signer=Signature.getInstance("SHA256withECDSA");
        signer.initSign((PrivateKey)store.getKey(alias,null));
        signer.update(statement);
        return b64(store.getCertificate(alias).getPublicKey().getEncoded())+" "+b64(signer.sign());
    }
    private void reply(int kind,int seq) throws IOException {
        synchronized(writer){
            if(stopped)throw new IOException();
            output.writeByte(kind);output.writeInt(seq);output.flush();
        }
    }
    private void run(){
        try(SSLSocket link=invite.connect(raw)){
            if(stopped)return;
            DataInputStream input=new DataInputStream(link.getInputStream());
            output=new DataOutputStream(link.getOutputStream());
            byte[] proof=invite.proof(input,PhoneMic::sign);
            try{if(stopped)return;output.write(proof);output.flush();}finally{Arrays.fill(proof,(byte)0);}
            generation=0;
            while(!stopped){
                int mode=input.readUnsignedByte(),seq=input.readInt();
                lastControl=SystemClock.elapsedRealtime();
                if(mode==3&&seq==generation){reply(mode,seq);continue;}
                if(mode>2||seq!=generation+1||seq<=0||mode==1&&invite.testOnly)break;
                generation=seq;
                Capture previous=active;active=null;
                if(previous!=null){previous.cancel();previous.join(650);if(previous.isAlive())break;}
                if(stopped)break;
                if(mode==0){
                    reply(mode,seq);
                    if(returnToReady){parked=false;returnToReady=false;}
                    switching=false;
                    listener.status(this,parked?3:0);
                }else if(parked){
                    // An in-flight start raced the local pause. Never record it.
                    if(!switching)signal(6,seq);
                }else{
                    Capture capture=new Capture(mode,seq);
                    active=capture;
                    if(stopped){capture.cancel();break;}
                    capture.start();
                }
            }
        }catch(Exception unavailable){/* No credential, transcript, address or audio in logs. */}
        finally{stop();listener.status(this,-1);}
    }
    private final class Capture extends Thread {
        final int mode,seq;
        volatile boolean cancelled=false;
        volatile AudioRecord recorder;
        Capture(int mode,int seq){super("Latitude foreground microphone");this.mode=mode;this.seq=seq;}
        boolean current(){return !stopped&&!parked&&!cancelled&&active==this;}
        void cancel(){
            cancelled=true;
            AudioRecord r=recorder;
            if(r!=null)try{r.stop();}catch(RuntimeException ignored){}
        }
        @Override public void run(){
            final short[] samples=new short[640]; // 40 ms, one channel at 16 kHz
            final byte[] packet=new byte[mode==1?1285:7];
            packet[0]=(byte)(mode==1?4:5);
            for(int i=0;i<4;i++)packet[1+i]=(byte)(seq>>>(24-i*8));
            try{
                if(!current())return;
                int min=AudioRecord.getMinBufferSize(16000,AudioFormat.CHANNEL_IN_MONO,AudioFormat.ENCODING_PCM_16BIT);
                if(min<=0)throw new IOException();
                AudioFormat format=new AudioFormat.Builder()
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(16000)
                    .setChannelMask(AudioFormat.CHANNEL_IN_MONO).build();
                AudioRecord r=new AudioRecord.Builder()
                    .setAudioSource(MediaRecorder.AudioSource.VOICE_RECOGNITION).setAudioFormat(format)
                    .setBufferSizeInBytes(Math.max(min,5120)).build();
                recorder=r;
                if(!current())return;
                if(r.getState()!=AudioRecord.STATE_INITIALIZED||r.getSampleRate()!=16000||
                   r.getChannelCount()!=1||r.getAudioFormat()!=AudioFormat.ENCODING_PCM_16BIT)throw new IOException();
                r.startRecording();
                if(!current())return;
                if(r.getRecordingState()!=AudioRecord.RECORDSTATE_RECORDING)throw new IOException();
                reply(mode,seq);
                listener.status(PhoneMic.this,mode);
                long last=SystemClock.elapsedRealtime();
                int peak=0,frames=0;
                while(current()){
                    int used=0;
                    while(used<samples.length&&current()){
                        int got=r.read(samples,used,samples.length-used,AudioRecord.READ_BLOCKING);
                        if(got<=0)throw new IOException();
                        used+=got;
                    }
                    if(!current())break;
                    long now=SystemClock.elapsedRealtime();
                    // Drop a stalled session rather than sending old speech after a pause.
                    if(now-last>850)throw new IOException();
                    last=now;
                    if(mode==2){
                        for(short sample:samples)peak=Math.max(peak,Math.abs((int)sample));
                        if(++frames<3)continue;
                    }else{
                        for(int i=0;i<samples.length;i++){
                            packet[5+i*2]=(byte)samples[i];
                            packet[6+i*2]=(byte)(samples[i]>>8);
                        }
                    }
                    synchronized(writer){
                        if(!current())break;
                        if(mode==2){
                            peak=Math.min(32767,peak);
                            packet[5]=(byte)(peak>>>8);packet[6]=(byte)peak;
                            frames=0;peak=0;
                        }
                        output.write(packet);output.flush();
                    }
                }
            }catch(Exception stoppedOrUnavailable){/* fail closed */}
            finally{
                Arrays.fill(samples,(short)0);
                Arrays.fill(packet,(byte)0);
                AudioRecord r=recorder;recorder=null;
                if(r!=null){
                    try{r.stop();}catch(RuntimeException ignored){}
                    r.release();
                }
                if(current())PhoneMic.this.stop();
            }
        }
    }
}
