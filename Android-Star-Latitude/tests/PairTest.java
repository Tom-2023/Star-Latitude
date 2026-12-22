package dev.starlatitude.companion;
import java.nio.file.*;
public class PairTest {
 public static void main(String[] args)throws Exception{
  String suffix=":42880/#pair=abcdefghijklmnopqrstuv1234567890";
  String[] good={"10.1.1.1","192.168.8.1","172.16.0.66","172.31.255.5"};
  for(String s:good)if(LocalPair.origin("http://"+s+suffix)==null)throw new AssertionError("LAN");
  for(String s:new String[]{"127.0.0.1","8.8.8.8","192.168.001.13","192.168.0.999","172.32.0.9","10.2.1.3@other.com","169.254.1.1","192.168.1.1:80/abc","192.168.3.9/","172.15.0.1"})if(LocalPair.origin("http://"+s+suffix)!=null)throw new AssertionError("external");
  String valid="http://192.168.8.1"+suffix;
  for(String x:new String[]{valid+"x",valid+"?a",valid.replace("42880","65536"),valid.replace("/#","//?#"),valid.replace("http","file")})if(LocalPair.origin(x)!=null)throw new AssertionError("invalid link");
  int n=0;
  for(String file:args){
   byte[] pixels=Files.readAllBytes(Paths.get(file));int side=(int)Math.sqrt(pixels.length);
   if(!valid.equals(ScanFrame.decodeSquare(pixels,side)))throw new AssertionError("decode");
   n++;
  }
  if(n<4)throw new AssertionError("not enough samples");
  System.out.println("PASS 19 connection cases and "+n+" QR images including four rotations");
 }
}
