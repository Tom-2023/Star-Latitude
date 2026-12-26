// SPDX-License-Identifier: LicenseRef-MITNC-1.0
package dev.starlatitude.companion;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.Proxy;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.cert.CertificateException;
import java.util.Arrays;
import java.util.Base64;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * First-party camera scan for the phone role. Only the derived dashboard token
 * goes to WebView. The original QR secret exists only in this foreground app.
 */
final class NativeMic {
    private final String secret;
    final String origin, dashboard;
    private static final String ENDPOINT="/.well-known/star-latitude-mic-v2";
    private static final Pattern RESPONSE=Pattern.compile(
        "\\{\"v\":2,\"port\":([1-9][0-9]{3,4}),\"pin\":\"([\\w-]{43})\",\"cert\":\"([\\w-]{340,4096})\",\"mac\":\"([\\w-]{43})\"\\}");

    private NativeMic(String source,String code) throws Exception {
        origin=source;secret=code;
        MessageDigest sha=MessageDigest.getInstance("SHA-256");
        byte[] hash=sha.digest(("SL-DASHBOARD-V2\n"+code).getBytes(StandardCharsets.US_ASCII));
        String value=Base64.getUrlEncoder().withoutPadding().encodeToString(Arrays.copyOf(hash,24));
        Arrays.fill(hash,(byte)0);
        dashboard=origin+"/#pair="+value+"&sl-device=phone";
    }
    static NativeMic scan(String text) {
        String source=LocalPair.origin(text);
        String target=LocalPair.address(text,false,true);
        if(source==null||target==null)return null;
        int begin=(source+"/#pair=").length();
        try{return new NativeMic(source,target.substring(begin,begin+32));}
        catch(Exception e){return null;}
    }
    MicTicket validate(String payload) throws Exception {
        if(payload==null||payload.length()>6144)throw new CertificateException();
        Matcher m=RESPONSE.matcher(payload);
        if(!m.matches())throw new CertificateException();
        String port=m.group(1),pin=m.group(2);
        String[] host=origin.substring(7).split(":");
        if(Integer.parseInt(port)>65535||Integer.parseInt(port)<1024||host[1].equals(port))
            throw new CertificateException();
        String message="STAR-LATITUDE-MIC-ENDPOINT-V2\n"+origin+"\n"+port+"\n"+pin;
        byte[] tag=MicTicket.mac(secret,message.getBytes(StandardCharsets.US_ASCII));
        if(!MessageDigest.isEqual(tag,Base64.getUrlDecoder().decode(m.group(4))))
            throw new CertificateException();
        byte[] raw=Base64.getUrlDecoder().decode(m.group(3));
        if(!MessageDigest.isEqual(MessageDigest.getInstance("SHA-256").digest(raw),Base64.getUrlDecoder().decode(pin)))
            throw new CertificateException();
        return new MicTicket(origin,new String[]{"SLMIC2",host[0],host[1],port,"A",secret,pin});
    }
    MicTicket poll() throws Exception {
        // No cookies, redirects, proxies, fragments or dashboard credentials.
        HttpURLConnection c=(HttpURLConnection)new URL(origin+ENDPOINT).openConnection(Proxy.NO_PROXY);
        try{
            c.setConnectTimeout(2400);c.setReadTimeout(10000);
            c.setInstanceFollowRedirects(false);c.setUseCaches(false);
            c.setRequestProperty("X-Star-Latitude-Mic","2");
            c.setRequestProperty("Connection","close");
            int status=c.getResponseCode();
            if(status==409)return null;
            if(status!=200||c.getContentLength()>6144)throw new IOException();
            try(InputStream in=c.getInputStream();ByteArrayOutputStream data=new ByteArrayOutputStream()){
                byte[] buf=new byte[1024];
                for(int n;(n=in.read(buf))!=-1;){
                    if(data.size()+n>6144)throw new IOException();
                    data.write(buf,0,n);
                }
                return validate(data.toString("US-ASCII"));
            }
        }finally{c.disconnect();}
    }
}
