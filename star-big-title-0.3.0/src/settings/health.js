import {networkHelp,runNetwork} from './network.js'

// The renderer reads the same local snapshot as Connect. Device names, addresses,
// tokens and log content never go into this view. Only a user action can run a repair.
export function healthPages({api,z,go,read,walk,dock,flash}){
 const get=id=>document.getElementById(id)
 const checks=get('diagnose'),devices=get('compatibility')
 let page='',epoch=0,signature=''
 const button=(action,zh,en,hot=false)=>'<button type="button" class="'+(hot?'hot':'secondary')+'" data-hc="'+action+'">'+z(zh,en)+'</button>'
 const actions=(...list)=>'<div class="hc-actions">'+list.join('')+'</div>'
 const card=(label,info,links='',sub='')=>'<section class="hc-card"><h2>'+label+'</h2><p>'+info+'</p>'+(sub?'<p>'+sub+'</p>':'')+links+'</section>'
 const row=(label,value,detail,ready)=>'<section class="hc-item" data-level="'+(ready==null?'idle':ready?'ok':'check')+'"><h3>'+label+'</h3><strong>'+value+'</strong><p>'+detail+'</p></section>'
 function status(report){
  if(page!=='diagnose')return
  const state=read()||{},r=report||{}
  const consent=!!state.accepted,seen=consent&&!!report,live=seen&&r.live,demo=r.link==='demo'
  const labels={
   waiting_auth:[z('等待批准','Awaiting approval'),z('在游戏内确认本次连接请求。','Approve this connection in the game.')],
   auth_error:[z('授权未通过','Not authorized'),z('检查游戏的遥测授权，再重新连接。','Check in-game telemetry access and reconnect.')],
   demo:[z('演示中','Demo'),z('当前是演示数据。要看实况，请退出演示。','Exit the demo to see live data.')]
  }
  const link=labels[r.link]||(
   live?[z('数据实时更新','Receiving data'),z('最近收到了游戏数据。','A recent game update was received.')]:
   [z('暂无实时数据','No live data'),z('进入游戏后检查连接与授权。在主菜单时可以没有数据。','Check access once in the game. The main menu may provide no data.')])
  const body=!seen?'<p class="hc-unavailable">'+(!consent?z('请先在「连接与启动」确认首次使用说明。','Complete first-run setup in Connect first.'):z('未能读取仪表状态。请检查安装是否完整，再重新检测。','Could not read display status. Check the installation and retry.'))+'</p>':[
   row(z('游戏遥测','Telemetry'),...link,demo?null:live?true:r.link==='auth_error'?false:null),
   row(z('手机与平板','Mobile display'),r.paired?z('已连接','Connected'):r.phone?z('待连接','Waiting'):z('未开启','Off'),
    r.paired?z('设备已连入。黑屏时先核对当前显示模式。','A device is connected. Check its display mode for a blank screen.'):
    r.phone?z('打开配对窗口，核对同一局域网及配对码。','Check the local network and pairing code.'):z('需要时打开配对窗口。','Open pairing to use a mobile display.'),r.paired?true:r.phone?false:null),
   row(z('触控权限','Touch controls'),!r.paired?z('待连接','Waiting'):r.touch==null?z('待核对','Check access'):r.touch?z('已开启','Enabled'):z('只读','Read only'),
    !r.paired?z('连接设备后核对权限。','Connect a device to check access.'):r.touch?z('已有设备允许触控。每台设备单独授权。','Touch is enabled on at least one device. Permissions vary by device.'):z('需要操作时，在配对窗口确认设备及权限。','Check the device and grant controls in Pairing if needed.'),r.paired&&r.touch?true:null),
   row(z('电脑副屏','PC display'),r.right?z('已开启','On'):z('未开启','Off'),
    r.right?z('看不到窗口时，检查 Windows 扩展显示与副屏位置。','If missing, check Windows extended display settings and placement.'):z('可单独使用手机，无需开启电脑副屏。','The PC display is optional when using a phone.'),r.right?true:null)
  ].join('')
  if(body!==signature){get('hc-summary').innerHTML=body;signature=body}
 }
 async function inspect(){
  if(page!=='diagnose')return
  const n=++epoch,btn=checks.querySelector('[data-hc=refresh]'),stamp=get('hc-stamp')
  stamp.textContent=z('正在读取本机状态…','Reading local status…')
  btn.disabled=true
  let report=null
  try{if(read()?.accepted)report=await api.outputs()}catch{}
  if(n!==epoch||page!=='diagnose')return
  status(report)
  btn.disabled=false
  stamp.textContent=report?z('已复查　','Checked ')+new Date().toTimeString().slice(0,8):z('暂时无法检测','Check unavailable')
 }
 function troubleshooting(){
  return '<div class="hc-wrap"><section class="hc-card"><div class="hc-head"><h2>'+z('本机连接检查','Local connection checks')+'</h2>'+
   actions('<output id="hc-stamp" role="status"></output>',button('refresh','重新检测','Check again',true))+'</div>'+
   '<div id="hc-summary" class="hc-grid"></div>'+
   actions(button('connect','连接与启动','Connect'),button('pair','打开配对窗口','Open pairing'),button('devices','查看适配情况','Supported devices'))+
   networkHelp(z)+'</section><div class="hc-grid">'+
   card(z('没声音或叫不醒伊森','No alerts or voice response'),z('在仪表的「···」里启用告警声音。检查音频输出、系统音量与麦克风来源。iPhone 和 iPad 请用电脑麦克风。','Enable alerts in the display’s ··· menu. Check playback, system volume and mic input. Use the PC mic for iPhone and iPad.'),
    actions(button('alerts','音频设置','Audio settings'),button('voice','伊森助手','Eason')))+
   card(z('找不到星纬按键','Missing keypad actions'),z('打开厂商软件后检查插件。妙联宝缺少插件时，自检可定位安装文件。配对后把按键拖到软件里的虚拟键盘。','Open the vendor app and check its plugin. The MiraBox check can locate the installer. Drag the action to the virtual keypad in the vendor app.'),
    actions(button('dock','妙联宝自检','Check MiraBox'),button('decks','实体控制台','Keypads')))+
   '</div>'+card(z('仍未解决？先预览本机报告','Still stuck? Preview a local report'),z('可先查看脱敏内容并导出到本机。默认不读游戏日志，需另行勾选。只有你确认并在浏览器提交，才会发到 GitHub。','Review the redacted report or save it locally. Game logs are opt-in. Publishing to GitHub requires your consent and a separate submission in the browser.'),
    actions(button('report','预览排查报告','Preview report',true),button('logs','查看本机日志','Open local logs')))+
   '</div>'
 }
 function compatibility(){
  const how=(id,zh,en)=>actions(button(id,zh,en))
  return '<div class="hc-wrap">'+
   card(z('Windows 电脑','Windows PC'),z('使用 Windows 10 / 11 x64。建议为下载、解压与旧版备份预留 4 GiB 磁盘空间，启动游戏后仍有 6 GiB 可用内存。','Use Windows 10 or 11 x64. Allow 4 GiB of disk space for download, extraction and backup. Aim for 6 GiB of RAM free after starting the game.'),
    '<details class="hc-bench"><summary>'+z('查看开发机资源占用','Developer PC measurements')+'</summary><p>'+z('未运行游戏。32 个逻辑处理器，1920 × 1080 电脑画面与 926 × 428 模拟手机，分别采样 16 秒。以下是平均 CPU 占用与工作集，实际消耗因配置而异。','Game closed. 32 logical processors, 1920 × 1080 desktop and 926 × 428 simulated phone, 16 seconds per sample. Average CPU and working set vary by system.')+'</p>'+
    '<dl>'+[[z('仅主程序','Main app'),'1.78% · 730 MiB'],[z('三屏待机','Three displays · standby'),'4.46% · 1,718 MiB'],[z('巡航、战斗或量子','Cruise, combat or quantum'),'5.58–6.55% · 2,583–3,123 MiB']].map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl></details>')+
   '<div class="hc-grid">'+
   card('Android',z('建议 Android 12 及以上、6 GB 内存，更新系统 WebView。最低 Android 8.0。可从电脑完整包传 APK，也可在安卓教程扫码下载。','Android 12 or later, 6 GB RAM and an up-to-date system WebView recommended. Android 8.0 minimum. Transfer the APK from the PC package or scan the download QR in Android setup.'),how('android','安卓连接演示','Android setup'),
    z('实测记录包含配对和试麦。0.2.1-beta.13 的重连仅做过模拟验证。','Pairing and mic input have been tested on hardware. Reconnection on 0.2.1-beta.13 was simulated.'))+
   card('iPhone / iPad',z('建议 iOS / iPadOS 17 以上，使用 Safari。可参考 iPhone 12 或 iPad mini 6 的性能。语音输入用电脑麦克风。','Use Safari on iOS or iPadOS 17 or later. Aim for iPhone 12 or iPad mini 6 performance. Use the PC mic.'),how('ios','苹果连接演示','Apple setup'),
    z('iPhone 有配对记录。iPad mini 7 的横竖屏按 1133 × 744 模拟，未做真机验证。','iPhone pairing is on record. iPad mini 7 used a simulated 1133 × 744 viewport in both orientations.'))+
   card('HarmonyOS',z('建议鸿蒙 6 / 7 用系统浏览器和电脑麦克风。原生 0.1.6 仅有指定设备签名调试版，需鸿蒙 6 及以上。','Use the system browser and PC mic on HarmonyOS 6 or 7. The native 0.1.6 debug app is signed only for designated devices on version 6 or later.'),how('harmony','鸿蒙连接演示','HarmonyOS setup'),
    z('指定设备曾验证扫码和语音星图控制。星纬未验证鸿蒙 5 及以上通过卓易通运行安卓 APK 的兼容性。','A designated device passed earlier QR and voice map tests. Android APK support via Zhuoyitong on HarmonyOS 5 or later is unverified.'))+
   card(z('另一台电脑','Another computer'),z('同一可信局域网内，可用 Windows 或 Mac 浏览器作为副屏。按连接教程打开电脑上生成的地址。','Use a Windows or Mac browser on the same trusted local network. Follow the tutorial to open the address generated by the host.'),how('laptop','副屏连接演示','Display setup'),
    z('模拟布局覆盖 16∶9、16∶10、4∶3、超宽屏和接近方形的折叠屏。具体设备以实际显示为准。','Simulated layouts include 16:9, 16:10, 4:3, ultrawide and nearly square foldables. Check on your own device.'))+
   '</div>'+card(z('实体控制台','Hardware keypads'),z('妙联宝 Stream Dock 和 Elgato Stream Deck 使用各自的插件。布局与状态图标经过模拟验证，具体型号仍需实机核对。','MiraBox Stream Dock and Elgato Stream Deck use their respective plugins. Layouts and status icons have been simulated. Individual models still need hardware verification.'),actions(button('decks','查看型号与键位','Models and keys'),button('diagnose','故障排查','Troubleshoot')))+
   '</div>'
 }
 async function act(e){
  const b=e.target.closest('button[data-hc],button[data-lan]')
  if(!b||b.disabled)return
  e.stopPropagation()
  const k=b.dataset.hc
  try{
   if(b.dataset.lan){await runNetwork(b,api,z);if(b.isConnected)await inspect();return}
   if(k==='refresh'){await inspect();return}
   if(k==='pair'){
    if(!read()?.accepted){go('connect');return}
    if(!await api.panels('phone'))flash(z('请检查仪表模块是否完整。','Check the Instruments installation.'))
    await inspect();return
   }
   if(k==='report'){get('with-game').checked=false;get('submit').click();return}
   if(k==='logs'){get('logs').click();return}
   if(k==='dock'){go('decks');await dock('check');return}
   if(['android','ios','harmony','laptop'].includes(k)){go('setup');walk(k);return}
   go(k==='devices'?'compatibility':k)
  }catch{flash(z('暂时无法操作，请重试。','Action unavailable. Please retry.'))}
 }
 checks.addEventListener('click',act)
 devices.addEventListener('click',act)
 return {status,show(next){
  page=next
  if(page!=='diagnose'&&page!=='compatibility'){epoch++;return}
  const target=page==='diagnose'?checks:devices,lang=z('zh','en')
  if(target.dataset.hcLang!==lang){
   target.innerHTML=target===checks?troubleshooting():compatibility()
   target.dataset.hcLang=lang
   signature=''
  }
  if(target===checks)void inspect()
 }}
}
