// First-run walkthrough and a permanent sidebar entry. No password is handled on this page.
import {statementTour} from './statement-tour.js'
export function tutorial({root,api,local,go,flash,hasAPK=()=>true}){
 let step=-1,platform='',visible=false,pending=0,tick,report={},invitation;
 const z=(a,b)=>local(a,b);
 const q=k=>root.querySelector(k);
 const btn=(k,s,c='secondary')=>'<button data-walk="'+k+'" class="'+c+'">'+s+'</button>';
 const fig=n=>'<svg class="walk-device" viewBox="0 0 340 200" aria-hidden="true"><defs><pattern id="squares" width="15" height="15" patternUnits="userSpaceOnUse"><path d="M15 0H0V15" fill="none" stroke="currentColor" opacity=".13"/></pattern></defs><rect width="340" height="200" fill="url(#squares)"/><g stroke="currentColor" fill="none" stroke-width="1.7"><rect x="34" y="32" width="212" height="126" rx="6"/><path d="M34 137H246M117 158L111 175H168L162 158M98 175H182"/><circle cx="140" cy="147" r="2"/><g stroke-width="1.4" opacity=".7"><ellipse cx="132" cy="85" rx="56" ry="17" transform="rotate(-26 132 85)"/><circle cx="132" cy="85" r="33"/><path d="M81 85H183M132 38V132" stroke-dasharray="2 5"/></g><path d="M132 66L137 81 152 85 137 89 132 106 127 89 112 85 127 81Z" fill="currentColor" stroke="none"/><rect x="205" y="87" width="113" height="86" rx="7" fill="#0b2432"/><path d="M217 100H305M216 151H305M238 110V140M252 110H301M252 125H290M252 140H302"/><rect x="186" y="104" width="45" height="81" rx="7" fill="#112e3d"/><path d="M202 111H215M200 177H217M194 126H221M194 133H214M194 156H221"/><g stroke="'+(n?'#85e3c7':'#ffad79')+'"><path d="M255 56Q274 37 293 56M261 63Q274 50 287 63M268 70Q274 64 280 70" stroke-width="3"/><circle cx="274" cy="77" r="1.4"/></g></g></svg>';
 function disarm(){
  ++pending;clearInterval(tick);
  if(invitation){invitation=null;api.download?.('stop').catch(()=>{})}
 }
 function leave(){visible=false;disarm()}
 function jump(n){
  if(n!==1||platform!=='android')disarm();
  step=n;render();root.parentElement.scrollTop=0
 }
 function status(v){
  if(v)report=v;
  const tag=q('[data-live]');
  if(!visible||!tag)return;
  const n=report.devices??(report.paired?1:0);
  tag.textContent=n+'/2  '+z('台设备已连接','devices online')+'  ·  '+(report.live?z('遥测在线','Live data'):z('等待游戏数据','Waiting for game data'));
  tag.dataset.active=String(n>0)
 }
 function code(){
  const out=q('#apk-panel');if(!out||!invitation)return;
  clearInterval(tick);
  if(invitation.error){
   out.replaceChildren();
   const p=document.createElement('p');
   p.textContent=invitation.error==='network'?z('没有可用的局域网地址。请连接可信 Wi-Fi 或网线后重试。','Connect this PC to a private Wi-Fi or Ethernet network and retry.'):z('未找到通过校验的安卓包。请完整解压，保留 EXE 旁的 APK。','Unpack the complete folder. Keep the verified APK beside the EXE.');
   out.append(p);out.insertAdjacentHTML('beforeend',btn('apk',z('重试','Retry')));return
  }
  if(!invitation.modules)return;
  out.innerHTML='<canvas aria-label="'+z('仅下载安卓安装包','Android installer only')+'"></canvas><b data-apk-version>Android</b><small id="walk-ttl"></small><select id="walk-lan" aria-label="'+z('选择网卡','Network adapter')+'"></select>';
  if(invitation.versionName)out.querySelector('[data-apk-version]').textContent='Android　·　'+invitation.versionName;
  const d=invitation.modules,c=q('canvas'),ctx=c.getContext('2d'),u=Math.max(4,Math.ceil(385/(d.length+8)));
  c.width=c.height=u*(d.length+8);ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.width);ctx.fillStyle='#071923';
  d.forEach((r,y)=>r.forEach((b,x)=>{if(b)ctx.fillRect((x+4)*u,(y+4)*u,u,u)}));
  for(const a of invitation.choices)q('#walk-lan').add(new Option(a.name+' · '+a.address,a.address,false,a.address===invitation.network));
  q('#walk-lan').onchange=e=>openDownload(e.target.value);
  const refresh=()=>{
   const n=Math.ceil((invitation.expires-Date.now())/1000);
   if(n<=0){disarm();render();return}
   q('#walk-ttl').textContent=z('下载专用　','INSTALL ONLY   ')+Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
  };
  tick=setInterval(refresh,1000);refresh()
 }
 async function openDownload(ip){
  disarm();const id=pending;invitation={};
  const btn=q('[data-walk=apk]');if(btn)btn.disabled=true;
  try{const started=await api.download('open',ip);if(!visible||step!==1||id!==pending)return;invitation=started||{error:'network'}}
  catch{if(id!==pending)return;invitation={error:'network'}}
  code()
 }
 function render(){
  visible=true;
  const apple=platform==='ios',android=platform==='android',web=android&&!hasAPK();
  const tabs=[z('选设备','Device'),apple||web?z('网页连接','Web access'):z('装应用','Install'),z('扫码配对','Pair'),z('验证连接','Verify'),z('aUEC 账单','aUEC'),z('使用仪表','Explore')];
  const pages=[
   [z('你用哪种设备？','Choose your display'),z('先将电脑与移动设备连到同一可信局域网。电脑可以插网线。','Connect your PC and devices to the same trusted network. The PC can use Ethernet.'),
    z('手机和平板都可以用。没有实体副屏时，可让第二台设备显示右侧仪表。','No extra monitor is required. A second phone or tablet can show the full panel.'),
    z('只看电脑端功能，可以跳过配对。','Skip pairing to explore the PC controls.')],
   apple?[z('用 Safari 打开星纬','Open in Safari'),z('点「打开网页配对码」，选择手机或副屏布局。用 iPhone 或 iPad 的相机扫电脑上的码，选择 Safari。','Choose Open web pairing QR, then Phone or Panel. Scan the code on this PC with Camera and open it in Safari.'),
     z('可直接使用网页。要全屏使用，配对后点分享 → 添加到主屏幕，在 10 分钟内从主屏幕打开。','Use the browser directly, or choose Share → Add to Home Screen after pairing. Launch it within ten minutes.'),
     z('主屏幕没接续时，先在电脑刷新配对码，再在网页请求连接，核对两边数字。','If the shortcut does not reconnect, refresh the QR on the PC and request a connection in the app. Check both codes.')]:
    web?[z('用浏览器连接安卓设备','Android web access'),z('这一版不含 APK。保持电脑和手机连接同一可信局域网。','This build has no APK. Keep both devices on the same trusted network.'),
     z('点「打开网页配对码」，用系统相机扫码，再用手机浏览器打开。','Choose Open web pairing QR. Scan with Camera and open in your browser.'),
     z('如果已安装星纬，也可以直接用应用内的相机扫配对码。','If you already have the app, its scanner works with the same pairing QR.')]:
    [z('下载安卓应用','Install on Android'),z('点右边生成下载码，用系统相机或浏览器扫码，将 APK 存到手机。','Create the download QR. Scan with your camera or browser and save the APK.'),
     z('核对来源后打开 APK。已有旧版就选「更新」覆盖安装，无需卸载。已是新版可直接下一步。','Verify the source, then open the APK. Choose Update to install over the old app. No need to uninstall. Skip if current.'),
     z('此码只提供安装包，有效 10 分钟。等下载完成再翻页。也可选择用网页配对。','This QR serves the APK for 10 minutes. Wait for the download to finish. Web pairing is also available.')],
   [z('一台设备，一个配对码','One code per device'),z('点下方「打开配对」，选手机布局或副屏布局。每个位置只连接一台。','Open pairing below. Choose Phone or Panel. Each slot connects one device.'),
    apple?z('用系统相机扫码，选择 Safari。看到已连接后再添加到主屏幕。','Scan with Camera and open Safari. Add to Home Screen once connected.'):z('打开安卓「星纬」用应用内相机扫码。网页版可用系统相机扫码。','Open Star Latitude and scan with its camera, or scan with your system camera for web mode.'),
    z('第二台选另一个空位，再扫新码。点「互换布局」即可交换两台的画面。','For a second device select the empty slot and scan its new QR. Swap layouts to switch their views.')],
   [z('核对连接和触控','Check the connection'),z('电脑验证这台设备后，默认勾选「始终允许」。点「完成」才生效。也可选只读、仅本次或 30 天，随时在配对页撤销。','Verified devices preselect Always. Press Done to grant access, or choose read-only, Once or 30 days. Revoke in Pairing.'),
    apple?z('先从主屏幕打开星纬再授权。更换网址或清除网站数据后需重新确认。','Authorize from the Home Screen app. A new address or cleared website data requires approval again.'):z('验证通过才可长期授权。两台设备分别设置，应用重装后需重新确认。','Only verified devices can be remembered. Authorize each separately and again after reinstalling.'),
    z('游戏端「游戏遥测操作」(Game Telemetry Actions) 也要设为「是」。只看数据时不用开。','To control the game set Game Telemetry Actions to Yes. Leave it off for a read-only display.')],
   [z('开始使用','Explore your displays'),z('飞行时点模式切换面板，点 NAV 或 SYS 切换星图与系统。采矿与打捞可从作业页切回。','Tap the flight mode to switch pages. NAV and SYS switch map and systems. Use Work to return to mining or salvage.'),
    z('手机点 NAV 旁的舱图图标看甲板和武备。离座后自动换图，右上角可手动切换「舱图」与「步行导航」。','Tap the deck icon by NAV for decks and weapons. Maps switch automatically on foot. Use the button at the top right to switch manually.'),
    z('地点大字可拖动、吸附和缩放。电脑副屏可在「副屏与动画」固定页面。随时在侧栏重看教程。','Drag, snap or resize titles. Pin a page in Displays. Reopen this tutorial from the sidebar at any time.')]];
  const track='<nav class="walk-track">'+[z('游戏遥测','Telemetry'),...tabs].map((t,i)=>'<button data-walk="'+(i-1)+'" aria-current="'+(step===i-1)+'" '+(i>1&&i<5&&!platform?'disabled':'')+'><i>0'+(i+1)+'</i>'+t+'</button>').join('')+'</nav>';
  if(step===-1){
   const option=(zh,en,what,main=false)=>'<div class="game-option'+(main?' copy-row':'')+'"><div><b>'+z(zh,en)+'</b><small>'+z(en,zh)+'</small></div><strong>'+what+'</strong></div>';
   const points=[
    z('在游戏里按 Esc，点「选项」(Options)，找到下面这个标签页。','Press Esc in Star Citizen, select Options and open this tab.'),
    z('按右侧名称找到「本地服务访问」和「游戏遥测」，设为「仅本地」和「是」。','Set Local Services Access to Local Only and Game Telemetry to Yes.'),
    z('点「游戏遥测访问口令」这一行复制。回星纬，粘贴到口令框，点「连接」。','Click Game Telemetry Passphrase to copy it. Paste in the Star Latitude passphrase field and press Connect.')
   ];
   const line=i=>'<div class="walk-step"><b>'+(i+1)+'</b><p>'+points[i]+'</p></div>';
   root.innerHTML=track+'<div class="walk-stage telemetry-steps"><section><small>STAR CITIZEN　/　5.0</small><h2>'+z('从游戏复制访问口令','Copy your game passphrase')+'</h2>'+line(0)+
    '<div class="game-tab"><b>'+z('通讯、面部捕捉、VR &amp; 头瞄','Comms, FOIP, VR &amp; Head Tracking')+'</b><small>'+z('Comms, FOIP, VR &amp; Head Tracking','通讯、面部捕捉、VR &amp; 头瞄')+'</small></div>'+line(1)+line(2)+
    '<p class="game-warning">'+z('不要点「重新生成」(Regenerate)，它会让旧口令失效。请勿分享口令或截图。','Regenerate invalidates your old passphrase. Never share it or a screenshot of it.')+'</p></section>'+
    '<aside class="game-options"><small>'+z('游戏选项对照　/　示意','GAME OPTIONS　/　REFERENCE')+'</small>'+
    option('本地服务访问','Local Services Access',z('仅本地','Local Only')+'<small>'+z('Local Only','仅本地')+'</small>')+
    option('游戏遥测','Game Telemetry',z('是 · Yes','Yes'))+
    option('游戏遥测操作','Game Telemetry Actions',z('需要操控时开启','For controls'))+
    option('游戏遥测调试信息','Game Telemetry Debug Info',z('查看帧率与延迟','For FPS and ping'))+
    option('游戏遥测访问口令','Game Telemetry Passphrase',z('在游戏内点此项','Click in game'),true)+
    '<p>'+z('本机端口','PC endpoint')+' <code>127.0.0.1:2942</code><br>'+z('星纬自动连接，无需填端口。手机使用另一个配对码，不用输入游戏口令。','No port entry required. Your phone pairs by a separate QR code and never needs the game passphrase.')+'</p><button class="ref" data-open="sdk">'+z('查看 RSI 官方说明 ↗','RSI instructions ↗')+'</button></aside></div>'+
    '<footer>'+btn('home',z('稍后再看','Maybe later'),'quiet')+btn('0',z('已连接，选设备','Connected · Devices'))+btn('connect',z('已复制，去连接','Paste and connect'),'hot')+'</footer>';
   return
  }
  if(step===4)return statementTour(root,z,btn,track);
  const row=pages[step===5?4:step];
  const controls=step===1&&android&&!web;
  const actions=step===0?'<div class="walk-choice">'+btn('ios','iPhone / iPad','hot')+btn('android',z('安卓 · Android','Android'),'hot')+'</div>':
    step===1?btn('pair',z('打开网页配对码','Open web pairing QR'),controls?'secondary':'hot'):
    step===2||step===3?btn('pair',z('打开配对','Open pairing'),'hot'):'';
  const audio='<aside class="walk-audio"><small>AUDIO</small><h2>'+z('换成自己的提示音','Use your own sounds')+'</h2>'+
   '<p>'+z('进「音频设置」，选分类，点音效名下方百分比旁的「＋」，再点「选择音频」。','Open Audio settings, choose a category, then click the + next to a cue’s percentage and select Choose audio.')+'</p>'+
   '<p>'+z('选一段 WAV 或 MP3，最长 10 秒。退出倒计时只选一声，最长 0.9 秒。','Pick a WAV or MP3 up to 10 seconds long. For Exit ticks, choose one tick up to 0.9 seconds.')+'</p>'+
   '<p>'+z('看到「已保存」后点「试听」，按需调单项音量。想换回去，点「恢复默认音源」。','Once Saved appears, click Test and adjust the level. Reset sound restores the default for this cue.')+'</p>'+
   '<button type="button" class="secondary" data-page="alerts">'+z('打开音频设置　↗','Open audio settings　↗')+'</button></aside>';
  root.innerHTML=track+
   '<div class="walk-stage"><section><small>STAR LATITUDE　/　'+(step===0?'SETUP':apple?'iOS':android?'ANDROID':'PC')+'</small><h2>'+row[0]+'</h2>'+
    row.slice(1).map((t,i)=>'<div class="walk-step"><b>'+(i+1)+'</b><p>'+t+'</p></div>').join('')+actions+'</section>'+
    (step===5?audio:'<aside id="apk-panel">'+(controls?'<span class="walk-icon">↓</span>'+btn('apk',z('生成 APK 下载码','Create APK QR'),'hot')+'<small>'+z('限可信局域网','Trusted networks only')+'</small>':fig(report.devices)+'<strong data-live></strong>')+'</aside>')+'</div>'+
   '<footer>'+btn('home',step===5?z('完成，去连接','Finish & connect'):z('稍后再看','Maybe later'),step===5?'hot':'quiet')+
   btn('back',z('上一步','Back'))+(step===0?btn('pc',z('只使用电脑','PC only')):'')+
   (step===5?btn('guide',z('查看功能介绍','Field guide')):step?btn('next',controls?z('已安装，去配对','Installed · Pair'):z('下一步','Next'),step===2||step===3||step===1&&!controls?'secondary':'hot'):'')+'</footer>';
  status();if(controls&&invitation)code()
 }
 root.addEventListener('click',async e=>{
  const key=e.target.closest('[data-walk]')?.dataset.walk;
  if(!key)return;
  if(key==='pc'){platform='';jump(4);return}
  if(key==='ios'||key==='android'){platform=key;jump(1);return}
  if(key==='apk'){await openDownload();return}
  if(key==='pair'){
   const button=e.target.closest('[data-walk]');
   if(button.disabled)return;
   button.disabled=true;
   try{
    if(!await api.panels('phone'))throw Error('unavailable');
    if(button.isConnected)status(await api.outputs?.());
   }catch{flash(z('无法打开配对窗口，请检查网络并从完整解压的文件夹启动。','Could not open pairing. Check your network and start from the unpacked folder.'))}
   finally{button.disabled=false}
   return
  }
  if(key==='connect'){go('connect');requestAnimationFrame(()=>document.getElementById('secret')?.focus());return}
  if(key==='home'||key==='guide'){go(key==='guide'?'guide':'connect');return}
  if(key==='back')jump(step===4&&!platform?0:Math.max(-1,step-1));
  else if(key==='next')jump(Math.min(5,step+1));
  else if(key==='-1'||/^[0-5]$/.test(key))jump(Number(key))
 });
 return {status,leave,updateAndroid(){platform='android';jump(1);return openDownload()},open(){step=-1;platform='';disarm();render()},devices(){jump(0)},render}
}