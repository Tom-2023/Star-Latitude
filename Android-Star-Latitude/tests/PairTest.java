package dev.starlatitude.companion;
import java.nio.file.*;
public class PairTest {
 private static int checks;
 private static void ok(boolean value,String why){
  if(!value)throw new AssertionError(why);
  checks++;
 }
 public static void main(String[] args)throws Exception{
  String ticket="abcdefghijklmnopqrstuv1234567890";
  String suffix=":42880/#pair="+ticket;
  String[] good={"10.1.1.1","192.168.8.1","172.16.0.66","172.31.255.5"};
  for(String s:good)ok(LocalPair.origin("http://"+s+suffix)!=null,"LAN");
  for(String s:new String[]{"127.0.0.1","8.8.8.8","192.168.001.13","192.168.0.999","172.32.0.9","10.2.1.3@other.com","169.254.1.1","192.168.1.1:80/abc","192.168.3.9/","172.15.0.1"}){
   ok(LocalPair.origin("http://"+s+suffix)==null,"external");
   ok(LocalPair.address(s+":42880",true,false)==null,"manual address");
  }
  String valid="http://192.168.8.1"+suffix;
  String base="http://192.168.8.1:42880";
  for(String x:new String[]{valid+"x",valid+"?a",valid.replace("42880","65536"),valid.replace("/#","//?#"),valid.replace("http","file"),
      null,"",valid+"&foo=1",valid+"&sl-device=x",valid+"&sl-device=phone&sl-device=desktop",valid+"#sl-device=phone",
      valid.replace("http","https"),"localhost:42880","10.0.0.1:888","10.0.0.1:1023","10.0.0.1:65536",
      valid.replace("http://",""),base+"/#sl-device=other",base+"/?pair="+ticket,base+"/#pair=",
      base+"/#pair="+ticket+"&sl-device=desktop\n",base+"/#sl-device=phone&pair="+ticket,base+"/#pair="+ticket+"/",
      base+"/login",base+"/#pair="+ticket.substring(1),base+"/#pair="+ticket.substring(1)+"%",base+"?#x",
      "http://192.168.8.1:42880/../",base+"/#sl-device=desktop&sl-device=phone"}){
   ok(LocalPair.origin(x)==null,"invalid link");
   ok(LocalPair.address(x,false,true)==null,"invalid scan");
   ok(LocalPair.address(x,true,false)==null,"invalid manual link");
  }
  for(int port=42880;port<=42885;port++)ok(LocalPair.savedOrigin("http://10.0.0.3:"+port),"valid receiver origin");
  for(String text:new String[]{null,valid,base+"/",base+"/#sl-device=phone","http://10.0.0.2:42886","http://10.0.0.2:42879",
        "http://8.8.8.8:42880","http://192.168.01.2:42880","10.0.0.1:42880",base+"?pair="+ticket,"http://10.0.0.1:42880/elsewhere"})
      ok(!LocalPair.savedOrigin(text),"no bookmark");
  ok(!LocalPair.recent(-1,100)&&!LocalPair.recent(0,100)&&!LocalPair.recent(101,100)&&
     LocalPair.recent(1,43200000)&&!LocalPair.recent(1,43200001),"offline lifetime");
  for(boolean desktop:new boolean[]{false,true}){
   String role=desktop?"desktop":"phone";
   for(String link:new String[]{valid,valid+"&sl-device=phone",valid+"&sl-device=desktop"}){
    ok(base.equals(LocalPair.origin(link)),"stable origin");
    for(boolean scan:new boolean[]{false,true}){
     String chosen=LocalPair.address(link,desktop,scan);
     ok((valid+"&sl-device="+role).equals(chosen),"role");
     ok(!chosen.substring(0,chosen.indexOf('#')).contains(ticket),"fragment only");
     ok(base.equals(LocalPair.origin(chosen)),"same origin for both roles");
    }
   }
   for(String addr:new String[]{base,base+"/",base.substring(7),base.substring(7)+"/",base+"/#sl-device=phone",base+"/#sl-device=desktop"}){
    ok(LocalPair.address(addr,desktop,true)==null,"no manual QR");
    ok(LocalPair.origin(addr)==null,"camera requires token");
    ok((base+"/#sl-device="+role).equals(LocalPair.address(addr,desktop,false)),"manual confirmation");
   }
   for(int port:new int[]{1024,65535}){
    String host="http://172.31.255.253:"+port+"/#pair="+ticket+"&sl-device=desktop";
    ok(LocalPair.address(host,desktop,true)!=null,"valid long");
   }
  }
  int routes=checks;
  int viewports=0;
  for(int width:new int[]{240,280,320,360,390,412,428,480,530,600,639,640,720,768,840,900,1024,1080,1280,1440,1920,2560})
   for(float density:new float[]{1,1.5f,2,2.625f,3,3.5f,4})for(float font:new float[]{.85f,1,1.3f,1.6f,2}){
    int w=Math.round(width*density);
    ConnectLayout p=new ConnectLayout(w,density,font);
    ok(p.width<=w-2*p.inset,"container width");
    ok(p.wide==(width>=640),"layout breakpoint");
    ok(p.intro>0&&p.form>0&&(p.wide?p.intro+p.form+p.gap==p.width:p.form==p.width&&p.intro==p.width),"panels");
    ok(p.stackedTabs||p.form>=Math.round(density*245),"usable split tabs");
    viewports++;
   }
  int n=0;
  for(String file:args){
   byte[] pixels=Files.readAllBytes(Paths.get(file));int side=(int)Math.sqrt(pixels.length);
   String text=ScanFrame.decodeSquare(pixels,side);
   String expected=n<8?valid:n<16?valid+"&sl-device=phone":valid+"&sl-device=desktop";
   ok(expected.equals(text),"decode "+n);
   ok((valid+"&sl-device=desktop").equals(LocalPair.address(text,true,true)),"scan to desktop");
   ok((valid+"&sl-device=phone").equals(LocalPair.address(text,false,true)),"scan to phone");
   n++;
  }
  ok(n==24,"sample count");
  System.out.println("PASS "+routes+" local route assertions, "+viewports+" width/scale combinations, "+n+" four-rotation QR samples, "+checks+" total assertions");
 }
}
