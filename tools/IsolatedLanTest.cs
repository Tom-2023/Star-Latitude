// Compiled only with ISOLATED_TEST. No COM or Windows firewall binding exists in this binary.
using System;
using System.Collections.Generic;
static class Check {
 sealed class Fake : LanAccess.Store {
  public bool Online{get;set;} public bool Enabled{get;set;} public bool Blocked{get;set;}
  public readonly List<LanAccess.Entry> Rows=new List<LanAccess.Entry>();
  public IEnumerable<LanAccess.Entry> List(){return Rows;}
  public void Add(LanAccess.Entry row){Rows.Add(row);}
  public void Remove(string name){Rows.RemoveAll(row=>row.Name==name);}
 }
 static void Expect(bool ok){if(!ok)throw new Exception("rule mismatch");}
 static int Main(){
  var store=new Fake();
  var target=@"C:\星纬 测试\Star Latitude.exe";
  var unrelated=new LanAccess.Entry{Name="other",Enabled=true};
  store.Rows.Add(unrelated);
  Expect(LanAccess.Apply(store,target,"other",true)==9);
  Expect(LanAccess.Apply(store,target,"allow",true)==2);
  store.Enabled=true;Expect(LanAccess.Apply(store,target,"allow",true)==3);
  store.Online=true;store.Blocked=true;
  Expect(LanAccess.Apply(store,target,"allow",true)==4);
  store.Blocked=false;
  Expect(LanAccess.Apply(store,target,"allow",false)==10);
  Expect(store.Rows.Count==1);
  Expect(LanAccess.Apply(store,target,"allow",true)==0);
  var entry=store.Rows[1];Expect(entry.Same(target));
  Expect(entry.Ports=="42880-42889"&&entry.Profiles==2&&entry.Enabled&&entry.Allow&&entry.Protocol==6&&entry.In&&entry.Remote=="LocalSubnet");
  Expect(LanAccess.Apply(store,target,"allow",true)==1);
  entry.Description="other";Expect(LanAccess.Apply(store,target,"undo",true)==5);Expect(store.Rows.Count==2);
  entry.Description=LanAccess.Owner;
  Expect(LanAccess.Apply(store,target+"2","undo",true)==1);
  Expect(LanAccess.Apply(store,target,"undo",false)==10);
  Expect(LanAccess.Apply(store,target,"undo",true)==0);
  Expect(store.Rows.Count==1 && store.Rows[0]==unrelated);
  store.Rows.Add(new LanAccess.Entry{Enabled=true,Allow=false,In=true,Profiles=2,Name="existing deny",Path=target});
  Expect(LanAccess.Apply(store,target,"allow",true)==4);Expect(store.Rows.Count==2);
  Console.WriteLine("PASS isolated store: disabled, public, managed, UAC, ownership, duplicate, undo, block. No COM.");return 0;
 }
}
