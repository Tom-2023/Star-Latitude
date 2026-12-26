package dev.starlatitude.companion;

// Local QA only. No microphone permission, user key, Wi-Fi peer or OS changes.
// All sockets are hard-routed to loopback. The synthetic IP in the QR must
// still match the invitation, proof and X.509 subject alternative name.
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.cert.CertificateException;
import java.security.spec.ECGenParameterSpec;
import java.util.Base64;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLHandshakeException;
public final class MicTicketTest {
    private static final String HOST="192.168.79.71";
    private static final String ORIGIN="http://"+HOST+":42880";
    private static Socket loop(){
        return new Socket(){
            @Override public void connect(SocketAddress target,int timeout)throws IOException{
                InetSocketAddress dst=(InetSocketAddress)target;
                if(!HOST.equals(dst.getAddress().getHostAddress()))throw new IOException();
                super.connect(new InetSocketAddress(InetAddress.getByAddress(new byte[]{127,0,0,1}),dst.getPort()),timeout);
            }
        };
    }
    private static void ok(boolean condition){if(!condition)throw new AssertionError("Mic test condition failed");}
    private static String b64(byte[] b){return Base64.getUrlEncoder().withoutPadding().encodeToString(b);}
    private static String digest(byte[] bytes)throws Exception{
        StringBuilder s=new StringBuilder();
        for(byte b:MessageDigest.getInstance("SHA-256").digest(bytes))s.append(String.format("%02x",b&255));
        return s.toString();
    }
    public static void main(String[] args)throws Exception{
        KeyPairGenerator kp=KeyPairGenerator.getInstance("EC");
        kp.initialize(new ECGenParameterSpec("secp256r1"));
        KeyPair identity=kp.generateKeyPair();
        System.out.println(digest(identity.getPublic().getEncoded()));
        System.out.flush();
        DataInputStream input=new DataInputStream(System.in);
        int size=input.readInt();
        ok(size>160&&size<2048);
        byte[] pixels=new byte[size*size];input.readFully(pixels);
        String qr=ScanFrame.decodeSquare(pixels,size);
        ok(qr!=null);
        boolean trusted=args.length>0&&"native".equals(args[0]);
        MicTicket ticket;
        if(trusted){
            NativeMic pair=NativeMic.scan(qr);
            ok(pair!=null&&!pair.dashboard.equals(LocalPair.address(qr,false,true)));
            ok(pair.dashboard.equals(input.readUTF()));
            ok(NativeMic.scan(ORIGIN)==null);
            ok(NativeMic.scan(ORIGIN+"/#pair=bad")==null);
            String endpoint=input.readUTF();
            ticket=pair.validate(endpoint);
            ok(ticket.nativePair&&ticket.origin.equals(ORIGIN)&&!ticket.testOnly);
            String[] tags={"pin","mac","cert"};
            for(String marker:tags){
                int start=endpoint.indexOf("\""+marker+"\":\"")+marker.length()+4;
                String tampered=endpoint.substring(0,start)+(endpoint.charAt(start)=='X'?'Y':'X')+endpoint.substring(start+1);
                try{pair.validate(tampered);throw new AssertionError("Altered endpoint accepted");}
                catch(CertificateException expected){}
            }
            try{pair.validate(endpoint.replace("\"v\":2","\"v\":1"));throw new AssertionError("Downgrade accepted");}
            catch(CertificateException expected){}
        }else{
        ticket=MicTicket.parse(qr,ORIGIN);
        ok(ticket!=null&&!ticket.testOnly);
        ok(MicTicket.parse(qr.replace("|A|","|T|"),ORIGIN).testOnly);
        ok(MicTicket.parse(qr+"#",ORIGIN)==null);
        ok(MicTicket.parse(qr,ORIGIN+"1")==null);
        ok(MicTicket.parse(qr.replace("SLMIC1","SLMIC2"),ORIGIN)==null);
        ok(MicTicket.parse(qr.replace("|A|","|C|"),ORIGIN)==null);
        ok(MicTicket.parse(qr.replace(HOST,"8.8.8.8"),"http://8.8.8.8:42880")==null);
        ok(MicTicket.parse(qr.replace(HOST,"evil.example"),"http://evil.example:42880")==null);
        ok(MicTicket.parse("http://"+HOST+":42880/#pair=abcdefghijklmnopqrstuv1234567890",ORIGIN)==null);
        ok(LocalPair.address(qr,false,true)==null);
        ok(LocalPair.origin(qr)==null);
        int pinStart=qr.lastIndexOf('|')+1;
        String fake=qr.substring(0,pinStart)+(qr.charAt(pinStart)=='X'?'Y':'X')+qr.substring(pinStart+1);
        try(Socket raw=loop()){
            try(SSLSocket ignored=MicTicket.parse(fake,ORIGIN).connect(raw)){
                throw new AssertionError("Bad pin accepted");
            }catch(SSLHandshakeException expected){}
        }
        }
        try{
            ticket.proof(new DataInputStream(new ByteArrayInputStream(new byte[40])),(o,b)->{throw new AssertionError();});
            throw new AssertionError("Invalid nonce accepted");
        }catch(CertificateException expected){}
        try(Socket raw=loop();SSLSocket link=ticket.connect(raw)){
            ok(link.getSession().getProtocol().matches("TLSv1\\.[23]"));
            DataInputStream in=new DataInputStream(link.getInputStream());
            DataOutputStream out=new DataOutputStream(link.getOutputStream());
            out.write(ticket.proof(in,(origin,message)->{
                ok(ORIGIN.equals(origin));
                Signature sig=Signature.getInstance("SHA256withECDSA");
                sig.initSign(identity.getPrivate());sig.update(message);
                return b64(identity.getPublic().getEncoded())+" "+b64(sig.sign());
            }));out.flush();
            int seq=0;
            while(seq<5){
                int mode=in.readUnsignedByte(),gen=in.readInt();
                if(mode==3){out.writeByte(3);out.writeInt(gen);out.flush();continue;}
                ok(++seq==gen);
                ok(mode==new int[]{0,1,0,2,0}[seq-1]);
                out.writeByte(mode);out.writeInt(gen);
                if(mode==1){
                    out.writeByte(4);out.writeInt(gen);
                    // 640 synthetic integer samples. No input device is accessed.
                    for(int i=0;i<640;i++){out.writeByte(i&255);out.writeByte(i>>8);}
                }else if(mode==2){
                    out.writeByte(5);out.writeInt(gen);out.writeShort(8192);
                }
                out.flush();
            }
        }
        System.out.println("PASS");
    }
}
