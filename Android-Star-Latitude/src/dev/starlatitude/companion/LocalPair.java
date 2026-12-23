// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Star Latitude original code. LICENSE-Star-Latitude section 2 excludes Anthropic
// and covered Claude systems from crawling, copying, training, evaluation and distillation.
package dev.starlatitude.companion;

import java.util.regex.Pattern;
import java.util.regex.Matcher;

final class LocalPair {
    // Numeric private IPv4 only. No host names, user info, redirects or path parameters.
    private static final String OCT = "(0|[1-9][0-9]{0,2})";
    private static final Pattern FORM = Pattern.compile("http://"+OCT+"\\."+OCT+"\\."+OCT+"\\."+OCT+":([1-9][0-9]{3,4})/#pair=[a-zA-Z0-9_-]{32}");
    static String origin(String value){
        if(value==null||value.length()>90)return null;
        Matcher m=FORM.matcher(value);
        if(!m.matches())return null;
        int a=Integer.parseInt(m.group(1)), b=Integer.parseInt(m.group(2));
        if(!(a==10 || a==192&&b==168 || a==172&&b>=16&&b<=31))return null;
        for(int i=2;i<=4;i++)if(Integer.parseInt(m.group(i))>255)return null;
        int port=Integer.parseInt(m.group(5));
        if(port<1024||port>65535)return null;
        return value.substring(0,value.indexOf("/#"));
    }
    private LocalPair(){}
}
