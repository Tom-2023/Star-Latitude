// Windows 10/11. Two fixed operations. No user-supplied paths, scripts, ports or rule IDs.
using System;
using System.ComponentModel;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Text;

internal static class LanAccess {
    internal const int Private = 2;
    internal const string Ports = "42880-42889";
    internal const string Owner = "Star Latitude | local displays v1";
    internal static string Id(string exe) {
        using (var h = SHA256.Create()) {
            return Owner + " | " + BitConverter.ToString(h.ComputeHash(
                Encoding.UTF8.GetBytes(exe.ToUpperInvariant())),0,10).Replace("-","");
        }
    }
    internal sealed class Entry {
        internal string Name, Path, Description, Ports, Remote;
        internal bool Allow, In, Enabled;
        internal int Profiles, Protocol;
        internal bool Same(string exe) {
            return Name == Id(exe) && Description == Owner &&
                String.Equals(Path,exe,StringComparison.OrdinalIgnoreCase) &&
                Profiles==Private && In && Allow && Protocol==6 && Ports==LanAccess.Ports &&
                String.Equals(Remote,"LocalSubnet",StringComparison.OrdinalIgnoreCase);
        }
    }
    internal interface Store {
        bool Online { get; }
        bool Enabled { get; }
        bool Blocked { get; }
        IEnumerable<Entry> List();
        void Add(Entry rule);
        void Remove(string name);
    }
    internal static int Apply(Store store, string exe, string op, bool elevated) {
        if(op!="allow" && op!="undo") return 9;
        if(op=="allow"){
            if(!store.Enabled) return 2;
            if(!store.Online) return 3;
            if(store.Blocked) return 4;
        }
        var id=Id(exe);
        int count=0;
        foreach(var e in store.List()){
            if(String.Equals(e.Name,id,StringComparison.OrdinalIgnoreCase)){
                if(!e.Same(exe) || ++count>1 || (!e.Enabled && op=="allow")) return 5;
            }
            if(op=="allow" && e.Enabled && e.In && !e.Allow && (e.Profiles & Private)!=0 &&
              String.Equals(e.Path,exe,StringComparison.OrdinalIgnoreCase)) return 4;
        }
        if((count==1)==(op=="allow")) return 1;
        if(!elevated) return 10;
        if(op=="undo") store.Remove(id);
        else store.Add(new Entry{Name=id,Description=Owner,Path=exe,Ports=Ports,Remote="LocalSubnet",Profiles=Private,Protocol=6,In=true,Allow=true,Enabled=true});
        foreach(var e in store.List()) if(e.Name==id) return op=="allow" && e.Enabled && e.Same(exe)?0:6;
        return op=="undo"?0:6;
    }
#if !ISOLATED_TEST
    sealed class WindowsStore: Store {
        readonly dynamic policy = Activator.CreateInstance(Type.GetTypeFromProgID("HNetCfg.FwPolicy2",true));
        bool Read(string property) {
            object target=policy;
            return (bool)target.GetType().InvokeMember(property,BindingFlags.GetProperty,null,target,new object[]{Private});
        }
        public bool Enabled { get { return Read("FirewallEnabled"); } }
        public bool Online { get { return ((int)policy.CurrentProfileTypes & Private)!=0; } }
        public bool Blocked { get { return Read("BlockAllInboundTraffic") || (int)policy.LocalPolicyModifyState!=0; } }
        public IEnumerable<Entry> List(){
            foreach(dynamic row in policy.Rules) {
                string file=row.ApplicationName;
                string name=row.Name;
                if(String.IsNullOrEmpty(file) && !(name??"").StartsWith(Owner)) continue;
                var e=new Entry{Name=name,Path=file,Allow=row.Action==1,In=row.Direction==1,
                    Profiles=row.Profiles,Enabled=row.Enabled,Protocol=row.Protocol};
                if((name??"").StartsWith(Owner)){
                    e.Description=row.Description;e.Remote=row.RemoteAddresses;
                    if(e.Protocol==6)e.Ports=row.LocalPorts;
                }
                yield return e;
            }
        }
        public void Add(Entry x){
            dynamic rule=Activator.CreateInstance(Type.GetTypeFromProgID("HNetCfg.FWRule",true));
            rule.Name=x.Name;rule.Description=x.Description;rule.ApplicationName=x.Path;
            rule.Protocol=x.Protocol;rule.LocalPorts=x.Ports;rule.RemoteAddresses=x.Remote;
            rule.Direction=1;rule.Profiles=x.Profiles;rule.Action=1;rule.EdgeTraversal=false;
            rule.Enabled=true;policy.Rules.Add(rule);
        }
        public void Remove(string name){policy.Rules.Remove(name);}
    }
    [STAThread] static int Main(string[] args){
        try{
            if(args.Length!=1 || (args[0]!="allow" && args[0]!="undo"))return 9;
            var self=Assembly.GetExecutingAssembly().Location;
            var dir=new DirectoryInfo(Path.GetDirectoryName(self));
            if(dir.Name!="resources" || dir.Parent==null || self.StartsWith(@"\\") ||
                !File.Exists(Path.Combine(dir.FullName,"app.asar")))return 9;
            var exe=Path.Combine(dir.Parent.FullName,"Star Latitude.exe");
            if(!File.Exists(exe) || (File.GetAttributes(exe)&FileAttributes.ReparsePoint)!=0)return 9;
            var elevated=new WindowsPrincipal(WindowsIdentity.GetCurrent()).IsInRole(WindowsBuiltInRole.Administrator);
            int check=Apply(new WindowsStore(),exe,args[0],elevated);
            if(check!=10 || elevated)return check;
            // Recheck current network, policy and ownership in the elevated child too.
            using(var child=Process.Start(new ProcessStartInfo(self,args[0]){UseShellExecute=true,Verb="runas",WorkingDirectory=Environment.SystemDirectory})){
                child.WaitForExit();return child.ExitCode;
            }
        }catch(Win32Exception e){return e.NativeErrorCode==1223 ? 7 : 8;}catch{return 8;}
    }
#endif
}
