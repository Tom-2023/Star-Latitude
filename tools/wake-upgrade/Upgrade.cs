using System;
using System.ComponentModel;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Principal;
using System.Text;
using System.Windows.Forms;

[assembly:AssemblyTitle("星纬升级助手")]
[assembly:AssemblyProduct("Star Latitude Upgrade Helper")]
[assembly:AssemblyVersion("0.6.2.0")]
[assembly:AssemblyFileVersion("0.6.2.0")]

namespace StarLatitude.WakeUpgrade {
    static class Program {
        [STAThread] static void Main() {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            if(new WindowsPrincipal(WindowsIdentity.GetCurrent()).IsInRole(WindowsBuiltInRole.Administrator)) {
                MessageBox.Show("请用日常登录的普通账号直接双击助手。请勿以管理员身份运行。","星纬升级助手",MessageBoxButtons.OK,MessageBoxIcon.Information);
                return;
            }
            Application.Run(new UpgradeForm());
        }
    }

    internal sealed class UpgradeForm:Form {
        [DllImport("shell32.dll",CharSet=CharSet.Unicode,ExactSpelling=true)]
        static extern int SHGetFolderPathW(IntPtr window,int key,IntPtr token,uint flags,StringBuilder output);
        static string Profile() {
            var path=new StringBuilder(260);
            // CSIDL_LOCAL_APPDATA with no CSIDL_FLAG_CREATE and no environment override.
            if(SHGetFolderPathW(IntPtr.Zero,0x1c,IntPtr.Zero,0,path)!=0)
                throw new MigrationError("profile","无法读取当前用户的本地应用数据目录。请用安装星纬的普通账号运行助手。");
            return path.ToString();
        }
        static bool Running() {
            foreach(var name in new[]{"Star Latitude","StarLatitude.Voice","StarLatitude.Update"}) {
                var found=Process.GetProcessesByName(name);
                foreach(var item in found) item.Dispose();
                if(found.Length!=0) return true;
            }
            return false;
        }

        readonly Label state, note;
        readonly TextBox details;
        readonly Button choose, action;
        readonly ProgressBar progress;
        static readonly Color ink=Color.FromArgb(19,45,67);
        static readonly Color accent=Color.FromArgb(11,100,132);
        static readonly Color muted=Color.FromArgb(58,86,106);
        Plan pending;
        bool working;

        static Label Line(string text,float size,Color color,bool strong=false) {
            return new Label {Text=text,ForeColor=color,Font=new Font("Microsoft YaHei UI",size,strong?FontStyle.Bold:FontStyle.Regular),
                Dock=DockStyle.Fill,TextAlign=ContentAlignment.MiddleLeft,UseMnemonic=false,Margin=Padding.Empty};
        }
        static Button ControlButton(string title,bool primary) {
            var b=new Button {Text=title,AutoSize=true,MinimumSize=new Size(150,43),FlatStyle=FlatStyle.Flat,
                Padding=new Padding(10,2,10,2),Cursor=Cursors.Hand,UseVisualStyleBackColor=false,
                ForeColor=primary?Color.White:ink,BackColor=primary?accent:Color.White,Margin=new Padding(0,4,12,0)};
            b.FlatAppearance.BorderColor=primary?accent:Color.FromArgb(178,199,215);
            return b;
        }
        internal UpgradeForm() {
            SuspendLayout();
            Text="星纬升级助手  ·  0.6.2";
            Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            StartPosition=FormStartPosition.CenterScreen;
            Font=new Font("Microsoft YaHei UI",10);
            AutoScaleDimensions=new SizeF(96,96);
            AutoScaleMode=AutoScaleMode.Dpi;
            BackColor=Color.FromArgb(244,248,251);ForeColor=ink;
            ClientSize=new Size(760,518);MinimumSize=new Size(688,550);
            var table=new TableLayoutPanel {Dock=DockStyle.Fill,Padding=new Padding(30,20,30,18),ColumnCount=1,RowCount=9};
            table.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));
            int[] heights={28,50,57,44,4,-1,56,58,26};
            foreach(int h in heights)table.RowStyles.Add(h<0?new RowStyle(SizeType.Percent,100):new RowStyle(SizeType.Absolute,h));
            table.Controls.Add(Line("STAR LATITUDE     /     离线工具     ·     Windows 0.6.0 和 0.6.1",9,accent,true),0,0);
            table.Controls.Add(Line("解决唤醒组件导致的更新中断",19,ink,true),0,1);
            table.Controls.Add(Line("更新提示 folder 时，请从系统托盘退出星纬，再选择旧版的 Star Latitude.exe。\r\n助手会先核对全部文件。你确认后，它才会备份唤醒组件或空文件夹。",10,muted),0,2);
            state=Line("第一步    选择需要升级的星纬",12,ink,true);
            table.Controls.Add(state,0,3);
            progress=new ProgressBar {Dock=DockStyle.Fill,Style=ProgressBarStyle.Continuous,Margin=Padding.Empty};
            table.Controls.Add(progress,0,4);
            details=new TextBox {ReadOnly=true,Multiline=true,WordWrap=true,ScrollBars=ScrollBars.Vertical,
                BorderStyle=BorderStyle.None,Dock=DockStyle.Fill,ForeColor=ink,BackColor=Color.White,
                AccessibleName="核对结果和文件位置",Font=new Font("Microsoft YaHei UI",10)};
            var card=new Panel {Padding=new Padding(14,12,10,8),Dock=DockStyle.Fill,BackColor=Color.White,Margin=new Padding(0,11,0,2)};
            card.Controls.Add(details);table.Controls.Add(card,0,5);
            note=Line("",9.5f,muted);table.Controls.Add(note,0,6);
            var buttons=new FlowLayoutPanel {Dock=DockStyle.Fill,FlowDirection=FlowDirection.LeftToRight,WrapContents=false,Margin=Padding.Empty};
            choose=ControlButton("选择星纬主程序…",true);
            action=ControlButton("退出助手",false);
            buttons.Controls.Add(choose);buttons.Controls.Add(action);
            table.Controls.Add(buttons,0,7);
            table.Controls.Add(Line("全程离线    ·    保留原件    ·    不修改个人设置    ·    不会自动启动星纬",9,muted),0,8);
            Controls.Add(table);
            details.Text="请将助手放在星纬安装文件夹外，例如下载文件夹。\r\n\r\n选择文件只会开始检查。助手不会下载新版本，也不会删除或覆盖已有文件。";
            note.Text="若发现其他文件、组件不全或文件正被占用，助手会停下并说明原因。";
            choose.Click+=(s,e)=>{if(pending!=null) ConfirmMove(); else SelectInstall();};
            action.Click+=(s,e)=>{if(!working) Close();};
            FormClosing+=(s,e)=>{if(working&&e.CloseReason==CloseReason.UserClosing) e.Cancel=true;};
            CancelButton=action;
            ResumeLayout(true);
        }
        void SelectInstall() {
            using(var d=new OpenFileDialog {Title="选择旧版的 Star Latitude.exe",Filter="星纬主程序|Star Latitude.exe",
                FileName="Star Latitude.exe",CheckFileExists=true,CheckPathExists=true,Multiselect=false,
                DereferenceLinks=false,RestoreDirectory=true,AddExtension=false}) {
                if(d.ShowDialog(this)==DialogResult.OK) Begin(d.FileName,null);
            }
        }
        static string Locations(Plan p) {
            if(p.Empty) return "找到遗留的空文件夹\r\n"+p.Source+"\r\n\r\n确认后只移出这个空文件夹，不创建或修改用户目录中的模型。";
            return "原组件\r\n"+p.Source+"\r\n\r\n"+(p.Reuse?"已核验的用户目录":"将复制到")+"\r\n"+p.Target;
        }
        void ConfirmMove() {
            var p=pending;
            string prompt=p.Empty?Locations(p)+"\r\n\r\n确认将这个空文件夹移到安装目录旁的独立备份中？":(p.Reuse?"将复用已核验的用户目录副本。":"将校验并复制 6 个文件到当前用户目录。")+
                "\r\n原文件夹将完整移到安装目录旁的独立备份中。若取消，原位置保持不变。\r\n\r\n"+
                Locations(p)+"\r\n\r\n确认迁移？";
            if(MessageBox.Show(this,prompt,"确认迁移星纬 "+p.Version+" 的唤醒组件",MessageBoxButtons.YesNo,
                MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)==DialogResult.Yes) Begin(null,p);
        }
        void Begin(string selected,Plan plan) {
            if(working)return;
            working=true;choose.Enabled=action.Enabled=false;
            progress.Style=ProgressBarStyle.Marquee;
            state.ForeColor=accent;
            state.Text=plan==null?"正在核验安装文件和唤醒组件…":"正在复核并迁移组件…";
            details.Text=plan==null?selected:Locations(plan);
            note.Text=plan==null?"正在逐个核对文件内容，尚未写入任何内容。":plan.Empty?"请保持星纬关闭。助手会再次核对这个文件夹是否为空。":"请保持星纬关闭。用户目录核验通过后，才会备份原文件夹。";
            var worker=new BackgroundWorker();
            worker.DoWork+=(s,e)=>{
                using(var engine=new Migration(Profile(),Application.ExecutablePath,Running))
                    e.Result=plan==null?engine.Inspect(selected):engine.Apply(plan);
            };
            worker.RunWorkerCompleted+=(s,e)=>{
                worker.Dispose();
                working=false;choose.Enabled=action.Enabled=true;
                progress.Style=ProgressBarStyle.Continuous;
                if(e.Error!=null) ErrorView(e.Error);
                else ResultView((Plan)e.Result,plan!=null);
                details.Select(0,0); details.ScrollToCaret();
            };
            worker.RunWorkerAsync();
        }
        internal void ErrorView(Exception ex) {
            pending=null;
            state.Text="已停止    未迁走原文件夹";
            state.ForeColor=Color.FromArgb(151,70,18);progress.Value=0;
            choose.Text="重新选择并检查…";
            var reason=ex as MigrationError;
            var native=ex as Win32Exception;
            details.Text=reason!=null?reason.Message:
                native!=null&&(native.NativeErrorCode==32||native.NativeErrorCode==33)?"文件正在使用。请从托盘完全退出星纬，等几秒后重试。":
                "无法安全地完成校验或复制。请检查磁盘空间、目录权限和文件占用，再重新检查。";
            note.Text="如果已写入副本，助手会保留它。请勿删除原文件或修改 SHA256.txt。";
        }
        internal void ResultView(Plan p,bool complete) {
            progress.Value=complete?100:50;
            state.ForeColor=accent;
            if(!complete) {
                pending=p;state.Text="第二步    星纬 "+p.Version+(p.Empty?" 仅留下空的唤醒文件夹":" 和 6 个唤醒文件核验通过");
                details.Text=Locations(p);
                note.Text="确认后，原件会备份到安装文件夹旁。若不想改动，直接退出助手即可。";
                choose.Text=p.Empty?"备份空文件夹…":"备份并迁移…";action.Focus();
            } else {
                pending=null;choose.Visible=false;
                state.Text="迁移完成    现在可以手动更新";
                details.Text="原文件夹备份（可选中文字复制）\r\n"+p.Backup+
                    "\r\n\r\n退出助手，手动打开旧版星纬，先点击「检查更新」升级到 0.6.2。\r\n升级完成前请勿重新安装增强唤醒。";
                note.Text="若必须回退，请退出星纬。仅在旧版 resources 中没有 wake-kws 时，将备份中的同名文件夹放回。";
                action.Text="完成并退出"; action.Focus();
            }
        }
    }
}
