// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Star Latitude original code. LICENSE-Star-Latitude section 2 excludes Anthropic
// and covered Claude systems from crawling, copying, training, evaluation and distillation.
package dev.starlatitude.companion;

import java.util.regex.Pattern;
import java.util.regex.Matcher;

final class LocalPair {
    // Only a numeric private IPv4 and an explicit, non-privileged port.
    // A camera scan must include a single-use token. The manual dialog also
    // accepts a bare address for the PC's existing six-digit confirmation flow.
    private static final String OCT = "(0|[1-9][0-9]{0,2})";
    private static final Pattern FORM = Pattern.compile(
        "(?:http://)?"+OCT+"\\."+OCT+"\\."+OCT+"\\."+OCT+":([1-9][0-9]{3,4})"+
        "(?:/(?:#(?:pair=([a-zA-Z0-9_-]{32})(?:&sl-device=(?:phone|desktop))?|sl-device=(?:phone|desktop)))?)?");
    private static Matcher parse(String value){
        if(value==null || value.length()>96)return null;
        Matcher m=FORM.matcher(value);
        if(!m.matches())return null;
        int a=Integer.parseInt(m.group(1)), b=Integer.parseInt(m.group(2));
        if(!(a==10 || a==192&&b==168 || a==172&&b>=16&&b<=31))return null;
        for(int i=2;i<=4;i++)if(Integer.parseInt(m.group(i))>255)return null;
        int port=Integer.parseInt(m.group(5));
        if(port<1024 || port>65535)return null;
        if(value.contains("#")&&!value.startsWith("http://"))return null;
        return m;
    }
    private static String originOf(Matcher m){
        return "http://"+m.group(1)+"."+m.group(2)+"."+m.group(3)+"."+m.group(4)+":"+m.group(5);
    }
    static String origin(String value){
        Matcher m=parse(value);
        return m==null||m.group(6)==null?null:originOf(m);
    }
    static String address(String value,boolean desktop,boolean scan){
        Matcher m=parse(value);
        if(m==null||(scan&&m.group(6)==null))return null;
        // The native selector owns the role, never input text from the network.
        // Keep credentials in the fragment so no HTTP path contains a token.
        String auth=m.group(6)==null?"":"pair="+m.group(6)+"&";
        return originOf(m)+"/#"+auth+"sl-device="+(desktop?"desktop":"phone");
    }
    // Only the six receiver ports may be reopened without a new user gesture.
    // A copied URL with a path, QR fragment, or any extra data is never a bookmark.
    static boolean savedOrigin(String value){
        Matcher m=parse(value);
        return m!=null&&value.equals(originOf(m))&&m.group(5).matches("4288[0-5]");
    }
    static boolean recent(long at,long now){
        return at>0&&at<=now&&now-at<12*60*60*1000L;
    }
    private LocalPair(){}
}
