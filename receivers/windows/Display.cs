// Windows receiver. Runtime dependencies: .NET Framework and Edge or Chrome.
// A plain, validated LAN origin is the only input. Never handle game tokens.
using System;
using System.Drawing;
using System.IO;
using System.Diagnostics;
using System.Windows.Forms;
using System.Text.RegularExpressions;
using System.Reflection;
[assembly:AssemblyTitle("Star Latitude · Display")]
[assembly:AssemblyProduct("Star Latitude")]
internal static class DisplayEntry {
 internal static string Origin(string input) {
  if(input==null || input.Length>64) return null;
  Match m=Regex.Match(input.Trim(),@"\A(?:http://)?((?:0|[1-9][0-9]{0,2})(?:\.(?:0|[1-9][0-9]{0,2})){3})(?::(4288[0-5]))?/?\z",RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
  if(!m.Success)return null;
  string[] parts=m.Groups[1].Value.Split('.');
  int a=Int32.Parse(parts[0]),b=Int32.Parse(parts[1]);
  if(!(a==10 || a==192&&b==168 || a==172&&b>=16&&b<=31))return null;
  foreach(var s in parts)if(Int32.Parse(s)>255)return null;
  return "http://"+m.Groups[1].Value+":"+(m.Groups[2].Success?m.Groups[2].Value:"42880")+"/";
 }
 internal static string Browser() {
  foreach(string bin in new[]{@"Microsoft\Edge\Application\msedge.exe",@"Google\Chrome\Application\chrome.exe"})
   foreach(var env in new[]{Environment.SpecialFolder.ProgramFiles,Environment.SpecialFolder.ProgramFilesX86}){
    string root=Environment.GetFolderPath(env);
    if(String.IsNullOrEmpty(root))continue;
    string candidate=Path.Combine(root,bin);
    if(File.Exists(candidate))return candidate;
   }
  return null;
 }
 sealed class Window:Form {
  readonly Color muted=Color.FromArgb(160,193,206),ice=Color.FromArgb(148,234,221);
  readonly TextBox ip=new TextBox();
  readonly Label note=new Label();
  readonly Font regular=new Font("Microsoft YaHei UI",10.5f);
  void Line(int top,string text,int size,Color c,FontStyle style){
   Label label=new Label{Text=text,Font=new Font("Microsoft YaHei UI",size,style),Location=new Point(32,top),Size=new Size(442,size>15?52:31),ForeColor=c};
   Controls.Add(label);
  }
  internal Window(){
   Text="星纬  /  DISPLAY";Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);FormBorderStyle=FormBorderStyle.FixedDialog;MaximizeBox=false;
   StartPosition=FormStartPosition.CenterScreen;AutoScaleDimensions=new SizeF(96,96);AutoScaleMode=AutoScaleMode.Dpi;
   ClientSize=new Size(506,374);BackColor=Color.FromArgb(9,24,34);ForeColor=Color.White;
   Line(24,"S T A R   L A T I T U D E     /     02",10,ice,FontStyle.Bold);
   Line(58,"这台电脑作为副屏",20,Color.White,FontStyle.Bold);
   Line(118,"在游戏电脑的「手机与平板」选择副屏布局，保持配对码打开。",10,muted,FontStyle.Regular);
   Line(149,"填入下方的局域网地址，例如  192.168.1.20:42880",10,muted,FontStyle.Regular);
   var frame=new Panel{BackColor=Color.FromArgb(27,49,64),Location=new Point(34,189),Size=new Size(436,48)};
   ip.Location=new Point(12,10);ip.Width=410;ip.BackColor=frame.BackColor;ip.ForeColor=Color.White;
   ip.Font=new Font("Consolas",16);ip.BorderStyle=BorderStyle.None;ip.MaxLength=64;frame.Controls.Add(ip);Controls.Add(frame);
   var launch=new Button{Text="连接星纬     →",Location=new Point(34,252),Size=new Size(436,46),BackColor=ice,ForeColor=BackColor,Font=new Font("Microsoft YaHei UI",12,FontStyle.Bold),FlatStyle=FlatStyle.Flat};
   launch.FlatAppearance.BorderSize=0;Controls.Add(launch);AcceptButton=launch;
   note.Location=new Point(33,313);note.Size=new Size(443,52);note.Font=regular;note.ForeColor=muted;
   note.Text="仅用于可信局域网。打开后点「连接并全屏」，核对六位数。";Controls.Add(note);
   launch.Click+=(s,e)=>{
    string url=Origin(ip.Text);
    if(url==null){note.Text="请填写主机显示的局域网地址和端口，勿粘贴口令或二维码。";ip.Focus();return;}
    try{
     string exe=Browser();
     if(exe==null){note.Text="未找到标准目录下的 Edge 或 Chrome。请用浏览器打开 "+url;return;}
     // No shell, no injected flags, no access to other windows or profiles.
     Process.Start(new ProcessStartInfo(exe,"--app="+url){UseShellExecute=false,WorkingDirectory=Path.GetDirectoryName(exe)});
     Close();
    }catch{note.Text="启动失败。可以用浏览器手动打开 "+url;}
   };
   Shown+=(s,e)=>ip.Focus();
  }
 }
 [STAThread] static void Main(){
  Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);Application.Run(new Window());
 }
}
