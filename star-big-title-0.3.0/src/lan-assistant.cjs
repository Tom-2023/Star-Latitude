'use strict'
// Only the trusted main window can invoke this handler. Never accept a path,
// executable, URI or command from the renderer. The host does not run as admin.
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto')
const {execFile}=require('node:child_process')
const results=['changed','same','off','public','managed','conflict','unverified','cancelled','error','incomplete']
function assistant({app,shell,dialog,win,exec=execFile,platform=process.platform}){
 let busy=false
 return async(action,zh)=>{
  if(!['settings','network','allow','undo'].includes(action)||platform!=='win32')return 'disabled'
  if(busy)return 'busy'
  busy=true
  try{
   if(action==='network'){await shell.openExternal('ms-settings:network-status');return 'opened'}
   if(action==='settings'){
    const file=path.join(process.env.SystemRoot,'System32','Firewall.cpl')
    return (await shell.openPath(file))?'error':'opened'
   }
   if(!app.isPackaged||path.basename(process.execPath)!=='Star Latitude.exe')return 'incomplete'
   const op=action==='allow',file=path.join(process.resourcesPath,'StarLatitude.Lan.exe')
   const {lanSha256}=require('../build/generated/runner.json')
   const z=(a,b)=>zh?a:b
   const title=z(op?'放行星纬的局域网连接？':'撤销星纬添加的规则？',op?'Allow Star Latitude on your LAN?':'Remove the Star Latitude rule?')
   const detail=z(op?'仅在你信任的专用网络使用。只允许同网段设备访问下面程序的 TCP 42880–42889（配对、仪表和 APK 下载）。局域网传输未加密。不会关闭防火墙、修改其他规则、开放游戏端口或授予触控。':'只移除本安装目录下由星纬创建的专用网络规则。已连接的设备可能掉线。',
    op?'Trusted private networks only. Allows local subnet TCP 42880–42889 for this app (pairing, displays and APK). LAN traffic is unencrypted. Does not disable the firewall, change other rules, expose the game port or grant controls.':'Only the rule created for this installation will be removed. Displays may disconnect.')
   const answer=await dialog.showMessageBox(win,{type:'question',title,message:title,detail:detail+'\n\n'+process.execPath,
     buttons:[z('取消','Cancel'),op?z('仅放行星纬','Allow this app'):z('撤销','Remove')],defaultId:0,cancelId:0,noLink:true})
   if(answer.response!==1)return 'cancelled'
   if(crypto.createHash('sha256').update(await fs.promises.readFile(file)).digest('hex')!==lanSha256)return 'incomplete'
   return await new Promise(resolve=>exec(file,[action],{windowsHide:true,shell:false},err=>resolve(!err?'changed':results[err.code]||'error')))
  }catch{return 'error'}finally{busy=false}
 }
}
module.exports={assistant}
