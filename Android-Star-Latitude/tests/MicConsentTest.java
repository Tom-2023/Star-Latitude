// Test policy only. No Android devices or microphone.
package dev.starlatitude.companion;
public final class MicConsentTest {
 private static int checks=0;
 static void test(boolean ok){checks++;if(!ok)throw new AssertionError("check "+checks);}
 public static void main(String[] args){
  MicConsent s=new MicConsent(-1,false);
  test(!s.first(false,false)&&s.first(false,true)&&!s.first(true,true));
  test(!s.allowed(false,true)&&!s.request(1,true)&&!s.request(3,false));
  test(s.request(1,false)&&s.pending()&&!s.request(2,false));
  test(!s.first(false,true)&&!s.allowed(false,true));
  test(s.finish(true,false)&&s.scope()==1&&s.saved()==0&&!s.pending());
  test(s.allowed(false,true)&&!s.allowed(true,true)&&!s.allowed(false,false));
  test(!s.finish(true,false));
  test(!new MicConsent(s.saved(),false).allowed(false,true));
  s.disconnect();test(!s.allowed(false,true)&&!s.first(false,true));
  test(s.request(2,false)&&s.finish(true,false)&&s.scope()==2&&s.saved()==2);
  s.disconnect();s=new MicConsent(s.saved(),false);
  test(s.allowed(false,true)&&!s.allowed(false,false)&&!s.allowed(true,true));
  s.cancel();test(!s.allowed(false,true)&&s.saved()==0);
  s=new MicConsent(s.saved(),false);
  test(!s.first(false,true)&&!s.allowed(false,true));
  test(s.request(2,false)&&s.finish(false,false)&&!s.first(false,true)&&s.saved()==0);
  test(s.request(2,false)&&s.finish(true,false)&&s.saved()==2);
  test(s.request(1,false)&&s.finish(true,false)&&s.saved()==0&&s.allowed(false,true));
  s.disconnect();test(!s.allowed(false,true));
  test(s.request(2,false));s.disconnect();test(!s.finish(true,false)&&!s.allowed(false,true));
  test(s.request(2,false));s.cancel();test(!s.finish(true,false)&&!s.allowed(false,true));
  test(s.request(1,false)&&s.finish(true,true)&&!s.allowed(false,true));
  test(!new MicConsent(-1,true).first(false,true));
  test(new MicConsent(-1,false).first(false,true));
  test(!new MicConsent(1,false).allowed(false,true));
  System.out.println("PASS "+checks+" authorization policy checks");
 }
}
