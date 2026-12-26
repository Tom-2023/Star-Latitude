using System;
class ReceiverTest {
 public static void Main(){
  var urls=new[]{"192.168.1.2","http://172.31.6.10:42885/","10.0.1.2:42883","192.168.001.2","localhost","https://192.168.1.2:42880/","http://10.0.0.1:42888","10.0.0.1/foo","10.1.0.1#pair=fake","192.168.0.44:22","127.0.0.1","192.168.1.1:42883 --new-window","10.1.1.256","172.15.1.3","172.32.2.3","10.1.0.1@10.2.2.2","10.01.1.7","8.8.8.8","10.0.0.2:42880/?"};
  for(int i=0;i<urls.Length;i++){
   string v=DisplayEntry.Origin(urls[i]);
   if((i<3)!=(v!=null))throw new Exception("unexpected host handling "+i);
  }
  if(DisplayEntry.Origin(urls[0])!="http://192.168.1.2:42880/")throw new Exception("default port");
  Console.WriteLine("Receiver origin tests passed: {0}. Supported browser installed: {1}. UI not opened.",urls.Length,DisplayEntry.Browser()!=null);
 }
}
