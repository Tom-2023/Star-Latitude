// First-run walkthrough and a permanent sidebar entry. No password is handled on this page.
import {illustrateConnection} from './receiver-guide.js'
import {showAppleGuide} from './apple-guide.js'
import {networkHelp} from './network.js'
import {statementTour} from './statement-tour.js'
export function tutorial({root,api,local,go,flash,hasAPK=()=>true,voiceAllowed=()=>false,openVoice}){
 let releaseClip
 let step=-1,platform='',visible=false,pending=0,tick,report={},invitation;
 const z=(a,b)=>local(a,b);
 const q=k=>root.querySelector(k);
 const btn=(k,s,c='secondary')=>'<button data-walk="'+k+'" class="'+c+'">'+s+'</button>';
 // Consent and the first read of voice preferences can arrive in either order.
 // Reuse that passive read. Never test a mic or change a grant from the tour.
 let firstVoice=false,voiceUnused
 function drawVoice(){
  const card=q('.walk-eason')
  if(!firstVoice||!visible||step!==-1||!voiceUnused||!voiceAllowed())return card?.remove()
  if(card)return
  root.insertAdjacentHTML('afterbegin','<aside class="walk-eason" aria-labelledby="walk-eason-title"><div><strong id="walk-eason-title">'+
   z('想用语音叫伊森吗？','Want to talk to Eason?')+'</strong><p>'+
   z('选好麦克风和唤醒方式，确认后再开启。也可以稍后在「伊森助手」设置。','Choose a mic and how to wake Eason, then confirm to enable voice control. You can also do this later under Eason.')+
   '</p></div><div class="walk-eason-actions">'+btn('voice-later',z('暂时跳过','Not now'),'quiet')+
   btn('voice-options',z('设置伊森','Set up Eason'),'hot')+'</div></aside>')
 }
 document.addEventListener('sl-voice-state',({detail})=>{
  const p=detail?.prefs
  const unused=p?.manual===false&&p.continuous===false
  if(voiceUnused===unused)return
  voiceUnused=unused
  if(!unused)firstVoice=false
  if(visible)drawVoice()
 })
 const fig=n=>'<svg class="walk-device" viewBox="0 0 340 200" aria-hidden="true"><defs><pattern id="squares" width="15" height="15" patternUnits="userSpaceOnUse"><path d="M15 0H0V15" fill="none" stroke="currentColor" opacity=".13"/></pattern></defs><rect width="340" height="200" fill="url(#squares)"/><g stroke="currentColor" fill="none" stroke-width="1.7"><rect x="34" y="32" width="212" height="126" rx="6"/><path d="M34 137H246M117 158L111 175H168L162 158M98 175H182"/><circle cx="140" cy="147" r="2"/><g stroke-width="1.4" opacity=".7"><ellipse cx="132" cy="85" rx="56" ry="17" transform="rotate(-26 132 85)"/><circle cx="132" cy="85" r="33"/><path d="M81 85H183M132 38V132" stroke-dasharray="2 5"/></g><path d="M132 66L137 81 152 85 137 89 132 106 127 89 112 85 127 81Z" fill="currentColor" stroke="none"/><rect x="205" y="87" width="113" height="86" rx="7" fill="#0b2432"/><path d="M217 100H305M216 151H305M238 110V140M252 110H301M252 125H290M252 140H302"/><rect x="186" y="104" width="45" height="81" rx="7" fill="#112e3d"/><path d="M202 111H215M200 177H217M194 126H221M194 133H214M194 156H221"/><g stroke="'+(n?'#85e3c7':'#ffad79')+'"><path d="M255 56Q274 37 293 56M261 63Q274 50 287 63M268 70Q274 64 280 70" stroke-width="3"/><circle cx="274" cy="77" r="1.4"/></g></g></svg>';
 function disarm(){
  ++pending;clearInterval(tick);
  if(invitation){invitation=null;api.download?.('stop').catch(()=>{})}
 }
 function leave(){visible=false;firstVoice=false;releaseClip?.();releaseClip=null;disarm()}
 function jump(n){
  if(n!==-1)firstVoice=false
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
  releaseClip?.();releaseClip=null;clearInterval(tick);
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
  releaseClip?.();releaseClip=null
  visible=true;
  const laptop=platform==='laptop',harmony=platform==='harmony',other=laptop||harmony,apple=platform==='ios',android=platform==='android',web=android&&!hasAPK();
  const tabs=[z('选设备','Device'),other&&!laptop?z('连接方式','Connect'):apple||web||other?z('网页连接','Web access'):z('装应用','Install'),z('扫码配对','Pair'),z('验证连接','Verify'),z('aUEC 账单','aUEC'),z('使用仪表','Explore')];
  const pages=[
   [z('你用哪种设备？','Choose your display'),z('先将电脑与移动设备连到同一可信局域网。电脑可以插网线。','Connect your PC and devices to the same trusted network. The PC can use Ethernet.'),
    z('手机和平板都可以用。没有实体副屏时，可让第二台设备显示右侧仪表。','No extra monitor is required. A second phone or tablet can show the full panel.'),
    z('只看电脑端功能，可以跳过配对。','Skip pairing to explore the PC controls.')],
   apple?[z('用 Safari 打开星纬','Open in Safari'),z('电脑选择手机或副屏布局。用相机扫码，在 Safari 选同样的用途，再点连接。默认是手机仪表盘。','Pick Phone or Panel on the PC. Scan with Camera and choose the matching role in Safari. Phone is the default.'),
     z('连上后点「共享 → 添加到主屏幕」，打开「作为网页 App 打开」，点「添加」。iPad 在工具栏找共享，没看到这项就点「更多」或「编辑操作」。','After pairing tap Share → Add to Home Screen → Open as Web App → Add. On iPad look in the toolbar. Check More or Edit Actions if hidden.'),
     z('10 分钟内点主屏幕星纬图标，再在电脑勾「记住这台设备」，点「完成」。未接续可刷新配对码，按提示核对两端数字。普通扫码用电脑麦。','Open the icon within 10 min. On PC select Remember this device and Done. If needed, refresh the QR and match codes. On HTTP, use the PC mic.')]:
    web?[z('用浏览器连接安卓设备','Android web access'),z('这一版不含 APK。保持电脑和手机连接同一可信局域网。','This build has no APK. Keep both devices on the same trusted network.'),
     z('点「打开网页配对码」，用系统相机扫码，再用手机浏览器打开。','Choose Open web pairing QR. Scan with Camera and open in your browser.'),
     z('普通网页用电脑麦。也可用已安装的应用扫码，或在配对窗口选可用的「HTTPS 网页」。','On HTTP, use your PC mic. You can also scan with the app or use HTTPS app if offered.')]:
    [z('下载安卓应用','Install on Android'),z('点右边生成下载码，用系统相机或浏览器扫码，将 APK 存到手机。','Create the download QR. Scan with your camera or browser and save the APK.'),
     z('核对来源再安装，已有旧版选「更新」。安卓 beta.14 扫码用作仪表时，麦克风可选仅本次使用、始终允许或取消授权。','Verify the source and install. Choose Update over an older build. Android beta.14 offers Once, Always while using the dashboard, or Cancel.'),
     z('下载码仅用于安装，10 分钟内有效。也可以直接把电脑完整包里的 APK 传到手机，或选择网页配对。','The install code expires in 10 minutes. You can also transfer the APK from the full PC package or pair in a browser.')],
   [z('一台设备，一个配对码','One code per device'),z('点下方「打开配对」，选手机布局或副屏布局。每个位置只连接一台。','Open pairing below. Choose Phone or Panel. Each slot connects one device.'),
    apple?z('Safari 选「手机仪表盘」或「作为副屏」，与电脑一致。连接后再添加到主屏幕。','Match the PC role in Safari. Add to Home Screen once connected.'):web?z('用手机浏览器扫码打开，选择和电脑相同的布局。','Scan and open in a browser, then match the PC layout.'):z('安卓选「手机仪表盘」或「作为副屏」。要用手机收音，选仪表盘，用应用扫一次配对码。','On Android choose Phone dashboard or Panel. For phone audio, select the dashboard and scan once in the app.'),
    z('第二台选另一个空位，再扫新码。点「互换布局」即可交换两台的画面。','For a second device select the empty slot and scan its new QR. Swap layouts to switch their views.')],
   [z('核对连接和触控','Check the connection'),z('在自己的设备上勾选「记住这台设备」。新设备验证通过后，触控默认选中「始终允许」。点「完成」，下次连接就能直接收放起落架、开关舱门。','On your own device, select Remember this device. Verified new devices have Always preselected for touch. Press Done to control the gear and doors on future connections.'),
    apple?z('先从主屏幕打开再授权。「HTTPS 网页」可在手机仪表点「连接与麦克风」手动开启收音。换地址或清数据后需重新确认。','Authorize from the Home Screen app. Over HTTPS, tap Connection & mic in the dashboard to enable phone input. A new address or cleared data requires approval again.'):!web&&!other?z('要用手机收音，请允许触控。按系统返回键管理麦克风，待命时不收音。','For phone audio, allow touch. Use Back to manage the microphone. Standby does not capture audio.'):z('验证通过才可长期授权。两台设备分别设置，应用重装后需重新确认。','Only verified devices can be remembered. Authorize each separately and again after reinstalling.'),
    z('游戏遥测、游戏遥测操作、游戏遥测调试信息都选「是」。借用的设备可选「仅本次」。只看仪表选「只读」。','Set Game Telemetry, Game Telemetry Actions and Game Telemetry Debug Info to Yes. Choose Once for a borrowed device or Read only to view the dashboard.')],
   [z('开始使用','Explore your displays'),z('飞行时点模式切换面板，点 NAV 或 SYS 切换星图与系统。采矿与打捞可从作业页切回。','Tap the flight mode to switch pages. NAV and SYS switch map and systems. Use Work to return to mining or salvage.'),
    z('手机上点 NAV 旁的「舱图」查看甲板和武备。离座后自动换图，右上角可手动切换「舱图」与「步行导航」。','Tap the deck icon by NAV for decks and weapons. Maps switch automatically on foot. Use the button at the top right to switch manually.'),
    z('地点大字可拖动、吸附和缩放。电脑副屏可在「副屏与动画」固定页面。随时在侧栏重看教程。','Drag, snap or resize titles. Pin a page in Displays. Reopen this tutorial from the sidebar at any time.')]];
  if(other){
   pages[1]=laptop?[z('把另一台电脑当副屏','Use a spare computer'),z('游戏电脑点「打开网页配对码」，选「副屏布局」。','On the gaming PC, open web pairing and select Panel layout.'),
    z('在另一台 Windows 或 Mac 的 Edge、Chrome 或 Safari 输入配对窗显示的完整 http 地址，带上端口。','Type the displayed http address including its port into Edge, Chrome or Safari on your Windows PC or Mac.'),
    z('选「连接并全屏」，对照六位数字后在游戏电脑上批准。无需安装主程序。','Choose Connect full screen and approve matching digits on the gaming PC. No second installation needed.')]:
    [z('鸿蒙先用系统浏览器','HarmonyOS web setup'),z('点击下方「打开网页配对码」，在电脑选择布局。用手机系统相机扫码，在系统浏览器打开，选择相同布局。','Open the web pairing QR below and pick a layout. Scan with the phone camera, open the link in the system browser and match the layout.'),
    z('普通网页用电脑麦，可信 HTTPS 仪表可手动启麦。原生 0.1.6 是仅限指定设备的签名调试版，只有已安装的测试用户才用应用内扫码。','Use the PC mic on HTTP. A trusted HTTPS dashboard can enable the phone mic. Only designated devices with the signed 0.1.6 debug app can use its in-app scanner.'),
    z('安卓 APK 不是鸿蒙安装包。鸿蒙 5 及以上通过卓易通运行 APK 取决于兼容环境，星纬尚未验证。','The APK is for Android. Running it via Zhuoyitong on HarmonyOS 5 or later depends on that environment and has not been verified.')]
   pages[2][2]=z('已连接可直接下一步。切勿在副屏输入游戏口令，配对只需核对电脑上的数字。','Already connected? Continue. Match the digits on the PC. Never enter the game passphrase on a display.')
  }
  const track='<nav class="walk-track">'+[z('游戏遥测','Telemetry'),...tabs].map((t,i)=>'<button data-walk="'+(i-1)+'" aria-current="'+(step===i-1)+'" '+(i>1&&i<5&&!platform?'disabled':'')+'><i>0'+(i+1)+'</i>'+t+'</button>').join('')+'</nav>';
  if(step===-1){
   // Chinese readers may still have the original English game UI. Keep
   // those reference names, without adding Chinese labels in English mode.
   const original=name=>z('<small>'+name+'</small>','');
   const option=(zh,en,what,main=false)=>'<div class="game-option'+(main?' copy-row':'')+'"><div><b>'+z(zh,en)+'</b>'+original(en)+'</div><strong>'+what+'</strong></div>';
   const points=[
    z('在游戏里按 Esc，点「选项」(Options)，找到下面这个标签页。','Press Esc in Star Citizen, select Options and open this tab.'),
    z('同机使用时，「本地服务访问」选「仅本机」。右侧三项遥测都选「是」。','On the gaming PC, set Local Services Access to Local Only. Set all three telemetry options shown here to Yes.'),
    z('点「游戏遥测访问口令」这一行复制。回星纬，粘贴到口令框，点「连接」。','Click Game Telemetry Passphrase to copy it. Paste in the Star Latitude passphrase field and press Connect.')
   ];
   const line=i=>'<div class="walk-step"><b>'+(i+1)+'</b><p>'+points[i]+'</p></div>';
   root.innerHTML=track+'<div class="walk-stage telemetry-steps"><section><small>STAR CITIZEN　/　5.0</small><h2>'+z('从游戏复制访问口令','Copy your game passphrase')+'</h2>'+line(0)+
    '<div class="game-tab"><b>'+z('通讯、面部捕捉、VR &amp; 头瞄','Comms, FOIP, VR &amp; Head Tracking')+'</b>'+original('Comms, FOIP, VR &amp; Head Tracking')+'</div>'+line(1)+line(2)+
    '<p class="game-warning">'+z('「操作」只响应你的点击、按键或语音指令。「调试信息」提供帧率和网络延迟。请勿分享口令。','Actions respond only to a tap, key press or voice command. Debug Info supplies FPS and ping. Keep your passphrase private.')+'</p></section>'+
    '<aside class="game-options"><small>'+z('游戏选项对照　/　示意','GAME OPTIONS　/　REFERENCE')+'</small>'+
    option('本地服务访问','Local Services Access',z('仅本机','Local Only')+original('Local Only'))+
    option('游戏遥测','Game Telemetry',z('是 · Yes','Yes'))+
    option('游戏遥测操作','Game Telemetry Actions',z('是 · Yes','Yes'))+
    option('游戏遥测调试信息','Game Telemetry Debug Info',z('是 · Yes','Yes'))+
    option('游戏遥测访问口令','Game Telemetry Passphrase',z('在游戏内点此项','Click in game'),true)+
    '<p>'+z('本机端口','PC endpoint')+' <code>127.0.0.1:2942</code><br>'+z('端口自动填写。手机扫码连接星纬，无需开放游戏端口，也不用输入游戏口令。','No port entry required. Pair your phone with Star Latitude by QR code. Leave the game port local and the passphrase on your PC.')+'</p><button class="ref" data-open="sdk">'+z('查看 RSI 官方说明 ↗','RSI instructions ↗')+'</button></aside></div>'+
    '<footer>'+btn('home',z('稍后再看','Maybe later'),'quiet')+btn('0',z('已连接，选设备','Connected · Devices'))+btn('connect',z('已复制，去连接','Paste and connect'),'hot')+'</footer>';
   drawVoice()
   return
  }
  if(step===4)return statementTour(root,z,btn,track);
  const row=pages[step===5?4:step];
  const controls=step===1&&android&&!web;
  const actions=step===0?'<div class="walk-choice">'+btn('ios','iPhone / iPad','hot')+btn('android',z('安卓 · Android','Android'),'hot')+btn('harmony',z('鸿蒙 6 / 7','HarmonyOS 6 / 7'))+btn('laptop',z('电脑副屏 · Windows / Mac','Windows / Mac display'))+'</div>':
    step===1?btn('pair',z('打开网页配对码','Open web pairing QR'),controls?'secondary':'hot'):
    step===2||step===3?btn('pair',z('打开配对','Open pairing'),'hot'):'';
  const audio='<aside class="walk-audio"><small>AUDIO</small><h2>'+z('换成自己的提示音','Use your own sounds')+'</h2>'+
   '<p>'+z('新安装时内置声音默认开启，告警和欢迎语从电脑播放。点「音频设置 → 声音总开关」全端静音，恢复后保留原音量。只关一项就选「关闭」。任务简报和舰船导览可在页顶单独关，标题音效在「地点标题」里关。','Built-in sounds start on, with PC alerts and greetings. Audio settings → Master audio mutes all devices and preserves levels. Choose Off on individual cues, switch off mission or tour voices at the top, or open Titles for title sounds.')+'</p>'+
   '<p>'+z('进「音频设置」，选分类，点音效名下方百分比旁的「＋」，再点「选择音频」。','Open Audio settings, choose a category, then click the + next to a cue’s percentage and select Choose audio.')+'</p>'+
   '<p>'+z('选一段 WAV 或 MP3，最长 10 秒。退出倒计时只选一声，最长 0.9 秒。','Pick a WAV or MP3 up to 10 seconds long. For Exit ticks, choose one tick up to 0.9 seconds.')+'</p>'+
   '<p>'+z('看到「已保存」后点「试听」，按需调单项音量。想换回去，点「恢复默认音源」。','Once Saved appears, click Test and adjust the level. Reset sound restores the default for this cue.')+'</p>'+
   '<button type="button" class="secondary" data-page="alerts">'+z('打开音频设置　↗','Open audio settings　↗')+'</button>'+
   '<p>'+z('语音控制默认关。选麦克风并确认常驻唤醒后，在桌面说「伊森，换个皮肤」，再说「暮紫」。游戏内每次唤醒只听一条。任务简报在「副屏与动画」设置，手机默认不播。','Voice control starts off. Choose a mic and confirm wake-word mode. On the desktop, say “Eason, change the theme”, then “Violet”. In game, give one command at a time. Set briefings under Displays. Phone playback is opt-in.')+'</p>'+
   '<button type="button" class="secondary" data-page="voice"'+(voiceAllowed()?' data-jump="input"':'')+'>'+z('查看语音控制　↗','Voice control　↗')+'</button></aside>';
  root.innerHTML=track+
   '<div class="walk-stage"><section><small>STAR LATITUDE　/　'+(step===0?'SETUP':apple?'iOS':harmony?'HARMONYOS':android?'ANDROID':'PC')+'</small><h2>'+row[0]+'</h2>'+
    row.slice(1).map((t,i)=>'<div class="walk-step"><b>'+(i+1)+'</b><p>'+t+'</p></div>').join('')+actions+'</section>'+
    (step===5?audio:'<aside id="apk-panel">'+(controls?'<span class="walk-icon">↓</span>'+btn('apk',z('生成 APK 下载码','Create APK QR'),'hot')+'<small>'+z('限可信局域网','Trusted networks only')+'</small>':fig(report.devices)+'<strong data-live></strong>')+'</aside>')+'</div>'+
   (step<=3?networkHelp(z):'')+'<footer>'+btn('home',step===5?z('完成，去连接','Finish & connect'):z('稍后再看','Maybe later'),step===5?'hot':'quiet')+
   btn('back',z('上一步','Back'))+(step===0?btn('pc',z('只使用电脑','PC only')):'')+
   (step===5?btn('guide',z('查看功能介绍','Field guide')):step?btn('next',controls?z('已安装，去配对','Installed · Pair'):z('下一步','Next'),step===2||step===3||step===1&&!controls?'secondary':'hot'):'')+'</footer>';
  if(apple&&step===1)releaseClip=showAppleGuide(q('#apk-panel'),z)
  else if(step>=1&&step<=3&&platform)releaseClip=illustrateConnection(q('#apk-panel'),z,platform,step,web||harmony,controls)
  status();if(controls&&invitation)code()
 }
 root.addEventListener('click',async e=>{
  const key=e.target.closest('[data-walk]')?.dataset.walk;
  if(!key)return;
  if(key==='voice-later'||key==='voice-options'){
   firstVoice=false;drawVoice()
   if(key==='voice-options'&&voiceAllowed())openVoice?.()
   else q('.walk-track [aria-current=true]')?.focus({preventScroll:true})
   return
  }
  if(key==='pc'){platform='';jump(4);return}
  if(['ios','android','harmony','laptop'].includes(key)){platform=key;jump(1);return}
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
 return {status,leave,offerVoice(){firstVoice=visible&&step===-1&&voiceUnused!==false&&voiceAllowed();drawVoice()},openFor(key){
  platform=['android','harmony','ios','laptop'].includes(key)?key:''
  jump(platform?1:key==='devices'?0:-1)
 },updateAndroid(){platform='android';jump(1);return openDownload()},open(){step=-1;platform='';disarm();render()},devices(){jump(0)},render}
}
