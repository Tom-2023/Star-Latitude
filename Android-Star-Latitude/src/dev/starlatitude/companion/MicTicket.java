// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Star Latitude original code. LICENSE-Star-Latitude section 2 excludes Anthropic
// and covered Claude systems from crawling, copying, training, evaluation and distillation.
package dev.starlatitude.companion;

import java.io.DataInputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.cert.CertificateException;
import java.security.cert.X509Certificate;
import java.util.ArrayList;
import java.util.Base64;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509TrustManager;

/** A native-only, single-use invitation. No link, browser, storage or DNS. */
final class MicTicket {
    final String origin;
    final boolean testOnly, nativePair;
    private final int port;
    private final byte[] address, fingerprint;
    private final String token, pin;

    MicTicket(String source,String[] fields) {
        origin=source;nativePair="SLMIC2".equals(fields[0]);
        String[] octets=fields[1].split("\\.");
        address=new byte[4];
        for(int i=0;i<4;i++)address[i]=(byte)Integer.parseInt(octets[i]);
        port=Integer.parseInt(fields[3]);
        testOnly=fields[4].equals("T");
        token=fields[5];pin=fields[6];
        fingerprint=Base64.getUrlDecoder().decode(pin);
    }
    static MicTicket parse(String input,String source) {
        if(input==null||source==null||input.length()>145)return null;
        String[] f=input.split("\\|",-1);
        if(f.length!=7||!"SLMIC1".equals(f[0])||
            !source.equals("http://"+f[1]+":"+f[2])||LocalPair.address(source,false,false)==null||
            !f[3].matches("[1-9][0-9]{3,4}")||f[3].equals(f[2])||
            !f[4].matches("[TA]")||!f[5].matches("[A-Za-z0-9_-]{32}")||
            !f[6].matches("[A-Za-z0-9_-]{43}"))return null;
        try{
            MicTicket v=new MicTicket(source,f);
            if(v.port<1024||v.port>65535||v.fingerprint.length!=32||
                !v.pin.equals(Base64.getUrlEncoder().withoutPadding().encodeToString(v.fingerprint)))return null;
            return v;
        }catch(IllegalArgumentException e){return null;}
    }
    // Single-use, exact certificate trust. A publicly trusted but different
    // certificate is not accepted. The pin comes only from the camera scan.
    private void check(X509Certificate[] chain) throws CertificateException {
        if(chain==null||chain.length!=1||chain[0]==null)throw new CertificateException();
        try{
            X509Certificate cert=chain[0];
            if(!MessageDigest.isEqual(fingerprint,MessageDigest.getInstance("SHA-256").digest(cert.getEncoded())))
                throw new CertificateException();
            cert.checkValidity();
            boolean sameHost=false;
            for(java.util.List<?> name:cert.getSubjectAlternativeNames()){
                if(name.size()>1&&Integer.valueOf(7).equals(name.get(0))&&
                    InetAddress.getByAddress(address).getHostAddress().equals(name.get(1)))sameHost=true;
            }
            if(!sameHost)throw new CertificateException();
            cert.verify(cert.getPublicKey());
        }catch(Exception e){throw new CertificateException();}
    }
    SSLSocket connect(Socket raw) throws Exception {
        InetAddress ip=InetAddress.getByAddress(address);
        raw.connect(new InetSocketAddress(ip,port),4500);
        raw.setSoTimeout(6000);
        raw.setTcpNoDelay(true);
        SSLContext tls=SSLContext.getInstance("TLS");
        tls.init(null,new TrustManager[]{new X509TrustManager(){
            @Override public void checkClientTrusted(X509Certificate[] chain,String type)throws CertificateException{
                throw new CertificateException();
            }
            @Override public X509Certificate[] getAcceptedIssuers(){return new X509Certificate[0];}
            @Override public void checkServerTrusted(X509Certificate[] chain,String type)throws CertificateException{check(chain);}
        }},null);
        SSLSocket stream=(SSLSocket)tls.getSocketFactory().createSocket(raw,ip.getHostAddress(),port,true);
        ArrayList<String> versions=new ArrayList<>();
        for(String version:stream.getEnabledProtocols())
            if(version.equals("TLSv1.2")||version.equals("TLSv1.3"))versions.add(version);
        if(versions.isEmpty())throw new CertificateException();
        stream.setEnabledProtocols(versions.toArray(new String[0]));
        stream.setSoTimeout(6500);stream.startHandshake();
        return stream;
    }
    static byte[] mac(String secret,byte[] message)throws Exception{
        javax.crypto.Mac m=javax.crypto.Mac.getInstance("HmacSHA256");
        m.init(new javax.crypto.spec.SecretKeySpec(secret.getBytes(StandardCharsets.US_ASCII),"HmacSHA256"));
        return m.doFinal(message);
    }
    interface Signer {String sign(String origin,byte[] message) throws Exception;}
    byte[] proof(DataInputStream in,Signer signer) throws Exception {
        byte[] challenge=new byte[40];
        in.readFully(challenge);
        String line=new String(challenge,StandardCharsets.US_ASCII);
        if(!line.matches((nativePair?"SLMIC2 ":"SLMIC1 ")+"[A-Za-z0-9_-]{32}\\n"))throw new CertificateException();
        String nonce=line.substring(7,39);
        String statement=nativePair?"STAR-LATITUDE-MIC-V2\n"+origin+"\n"+port+"\n"+pin+"\n"+nonce:
            "STAR-LATITUDE-MIC-V1\n"+origin+"\n"+port+"\n"+pin+"\n"+token+"\n"+(testOnly?"T":"A")+"\n"+nonce;
        String signed=signer.sign(origin,statement.getBytes(StandardCharsets.US_ASCII));
        if(signed==null||!signed.matches("[A-Za-z0-9_-]{110,150} [A-Za-z0-9_-]{80,104}"))throw new CertificateException();
        String tag=nativePair?Base64.getUrlEncoder().withoutPadding().encodeToString(
                mac(token,statement.getBytes(StandardCharsets.US_ASCII))):token;
        return (tag+" "+signed+"\n").getBytes(StandardCharsets.US_ASCII);
    }
}
