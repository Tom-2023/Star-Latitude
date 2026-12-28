import {networkHelp,runNetwork} from './network.js'
import {arrivalHint} from './arrival-panel.js'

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
   row(z('到达介绍','Arrival films'),...arrivalHint(state,r,z).slice(0,2)),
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
   card(z('Windows 电脑','Windows PC'),z('Windows 10 / 11 x64。更新和回退建议预留 4 GiB 磁盘。推荐内存余量包含游戏波动和系统开销，单屏 4 GiB，多屏 6 GiB。可在「设置 → 显示校准」开启轻量模式。','Windows 10 or 11 x64. Allow 4 GiB of disk space for updates. Allow 4 GiB of RAM headroom for one screen or 6 GiB for several, including game and OS spikes. Try Lightweight mode under Settings → Display calibration.'),
    '<details class="hc-bench"><summary>'+z('查看开发机资源占用','Developer PC measurements')+'</summary><p>'+z('9950X3D、RTX 5090、128 GB 内存、990 PRO。游戏关闭，主副屏各 3840 × 2160，另在电脑模拟 926 × 428 手机。下表为开发机轻量模式优化前后显存对比，单位 MiB。','9950X3D, RTX 5090, 128 GB RAM and a 990 PRO. Game closed, two 3840 × 2160 displays plus a simulated 926 × 428 phone. Dedicated GPU memory before and after the latest Lightweight mode changes, in MiB.')+'</p>'+
    '<dl>'+[[z('石墨 · 设置','Graphite · Settings'),'761 → 389'],[z('石墨 · 待机','Graphite · Standby'),'869 → 614'],[z('石墨 · 巡航','Graphite · Cruise'),'1149 → 545'],[z('雾蓝 · 设置','Mist · Settings'),'968 → 473'],[z('雾蓝 · 待机','Mist · Standby'),'1062 → 638'],[z('雾蓝 · 巡航','Mist · Cruise'),'999 → 617']].map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl><p>'+z('切换模式后重启星纬才能应用全部显存选项。分辨率更低时开销可能降低。实机帧率受游戏和驱动影响。','Restart Star Latitude after switching modes to apply all GPU memory changes. Lower resolutions can reduce resource use. In-game frame rates depend on your game settings and drivers.')+'</p></details>')+
   '<div class="hc-grid">'+
   card('Android',z('建议 Android 12 及以上、6 GB 内存，更新系统 WebView。最低 Android 8.0。可从电脑完整包传 APK，也可在安卓教程扫码下载。','Android 12 or later, 6 GB RAM and an up-to-date system WebView recommended. Android 8.0 minimum. Transfer the APK from the PC package or scan the download QR in Android setup.'),how('android','安卓连接演示','Android setup'),
    z('旧版实测过配对和试麦。beta.14 重连和收图通过模拟检查，保存与分享窗口待真机验证。','Pairing and mic input were tested on earlier devices. Beta.14 passed simulated reconnect and image checks. The system file picker and sharing still need a device test.'))+
   card('iPhone / iPad',z('建议 iOS / iPadOS 17 以上，使用 Safari。可参考 iPhone 12 或 iPad mini 6 的性能。可从 Safari 分享菜单添加到主屏幕。普通扫码用电脑麦，手机麦需受信 HTTPS 并主动授权。','Use Safari on iOS or iPadOS 17 or later. Aim for iPhone 12 or iPad mini 6 performance. Add to Home Screen from Safari’s Share menu. Use the PC mic by default. Phone input requires trusted HTTPS and your permission.'),how('ios','苹果连接演示','Apple setup'),
    z('iPhone 有配对记录。iPad mini 7 的横竖屏按 1133 × 744 模拟，未做真机验证。','iPhone pairing is on record. iPad mini 7 used a simulated 1133 × 744 viewport in both orientations.'))+
   card('HarmonyOS',z('建议鸿蒙 6 / 7 用系统浏览器和电脑麦克风。原生应用已在华为开发者平台建档，暂未上架。','Use the system browser and PC mic on HarmonyOS 6 or 7. The native app has a developer listing in progress. It is not yet available in AppGallery.'),how('harmony','鸿蒙连接演示','HarmonyOS setup'),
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
