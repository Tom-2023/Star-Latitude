import captions from '../../../MERIDIAN-1.2/app/src/renderer/v5/voice-hud.js'
import hotkeys from '../voice-keycodes.cjs'
import guide from './voice-guide.js'
import catalog from '../voice-home.cjs'

export function voiceControls({api,z,flash}){
 const root=document.querySelector('#voice')
 if(!root||!api?.voiceInput)return ()=>{}
 const q=s=>root.querySelector(s)
 const $=id=>q('#vc-'+id)
 const button=k=>q('[data-vc="'+k+'"]')
 const option=(key,title,description)=>`<button type="button" class="vc-toggle" data-toggle="${key}" role="switch" aria-checked="false">
  <span><b data-copy="${title}"></b><small data-copy="${description}"></small></span><i aria-hidden="true"></i>
 </button>`
 let powered=true
 root.innerHTML=`<section id="vc-master" class="vc-section">
  <button type="button" id="vc-power" class="vc-toggle" role="switch" aria-checked="true" aria-labelledby="vc-p-name" aria-describedby="vc-p-copy">
   <span><b id="vc-p-name"></b><small id="vc-p-copy"></small></span><i aria-hidden="true"></i>
  </button>
 </section><section class="vc-section" id="vc-ask">
  <form role="search" autocomplete="off">
   <input type="search" id="vc-ask-text" maxlength="100" required autocomplete="off" spellcheck="false">
   <button type="submit" class="hot" data-copy="问伊森|Ask Eason"></button>
  </form>
   <div id="vc-suggest">
    <div id="vc-hints" role="group" aria-live="off"></div>
    <div class="vc-cycle"><button type="button" class="quiet" id="vc-more" data-copy="换一批|More ideas"></button>
    <button type="button" class="quiet" id="vc-hold" aria-pressed="false"></button></div>
   </div>
  <p id="vc-response" role="status" hidden></p>
 </section>
 <section class="vc-section vc-console">
  <div class="vc-primary">
   <div><small class="vc-label" id="vc-window-caption"></small>
    <h2 data-copy="伊森语音控制|Eason voice controls"></h2>
    <p data-copy="默认关闭。先选输入，试麦不启用语音控制，确认后才接受指令。关闭立即生效。|Voice control is off by default. Select a microphone, test it, then confirm to enable commands. You can turn voice control off at any time."></p>
   </div><div class="vc-chip" role="status" aria-live="polite"><i aria-hidden="true"></i><b id="vc-live"></b></div>
  </div>
  <div class="vc-docks"><b data-copy="首页波形位置|Assistant position"></b>
   <button class="secondary" type="button" data-ea-place="hero" data-copy="控制台中央|Center"></button>
   <button class="secondary" type="button" data-ea-place="header" data-copy="标题旁|By the page title"></button>
   <button class="secondary" type="button" data-ea-place="sill" data-copy="控制台下沿|Below the console"></button>
   <button class="quiet" type="button" data-page="connect" data-copy="回首页查看　↗|Preview　↗"></button>
  </div>
  <section class="vc-input" aria-labelledby="vc-device-label">
   <div class="vc-source">
    <label id="vc-device-label" for="vc-device" data-copy="麦克风|Microphone"></label>
    <select id="vc-device" aria-describedby="vc-source-note vc-platform"></select>
    <button type="button" class="secondary" data-vc="devices" data-copy="刷新|Refresh"></button>
   </div>
   <p id="vc-platform" data-copy="iPhone 和 iPad 普通扫码请用电脑麦。仅当配对窗提供「HTTPS 网页」时，可在受支持的手机仪表中主动开启网页麦克风。副屏不申请收音，告警仍可在 iPad 仪表播放。|For a standard iPhone or iPad connection, use your PC mic. If the PC offers an HTTPS app code, a compatible dashboard browser can also share its microphone. The second display never requests mic access. Alerts can play on an iPad dashboard."></p>
   <div class="vc-check">
    <button type="button" class="secondary" data-vc="testMic"></button>
    <div class="vc-monitor">
     <div id="vc-level" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
      <span></span><i></i>
     </div>
     <div class="vc-meter-text"><span id="vc-meter-tip" role="status"></span><output id="vc-readout" aria-live="off"></output></div>
    </div>
   </div>
   <p id="vc-source-note"></p>
   <div id="vc-phone-box" hidden>
    <div class="vc-pair">
     <div class="vc-pair-line"><strong id="vc-phone-title"></strong><span id="vc-phone-status" role="status"></span></div>
     <p id="vc-phone-help"></p>
     <p data-copy="手机保持前台。试麦只传电平，正式传音时通过加密连接发送到这台电脑识别。|Keep the app open on your phone. A mic test sends only volume levels. Once enabled, the app sends encrypted audio to this PC for local speech recognition."></p>
     <div class="vc-pair-line">
      <button type="button" class="secondary" data-vc="phoneLink" data-copy="旧版专用码|Legacy pairing code"></button>
      <button type="button" class="secondary" data-vc="phoneClose" data-copy="断开|Disconnect"></button>
     </div>
    </div>
    <figure hidden id="vc-qr">
     <canvas width="1" height="1" role="img"></canvas>
     <figcaption id="vc-expiry"></figcaption>
    </figure>
   </div>
  </section>
  <div class="vc-body">
   <div class="vc-methods">
    ${option('manual','按键唤醒|Wake with a key','用键盘或桌面控制台唤醒一次，只接收一条指令。|Press a key on your keyboard or control deck to give one command.')}
    <div id="vc-hotkeys" hidden>
     <label for="vc-shortcut" data-copy="前台唤醒快捷键|Wake shortcut"></label>
     <select id="vc-shortcut">
      <option value="both" data-copy="小键盘 + 和上排 +（默认）|Both + keys (default)"></option>
      <option value="numadd" data-copy="小键盘 +|Numpad +"></option>
      <option value="Shift+=" data-copy="上排 +　Shift 与 =|Top row + (Shift + =)"></option>
      <option value="custom" data-copy="自定义组合键|Custom shortcut"></option>
     </select>
     <div id="vc-custom" hidden>
      <label><span data-copy="修饰键|Modifiers"></span><select id="vc-modifier"></select></label>
      <label><span data-copy="按键|Key"></span><select id="vc-key"></select></label>
     </div>
     <small id="vc-key-status" role="status" aria-live="polite"></small>
    </div>
    ${option('continuous','常驻唤醒|Listen for a wake word','确认后可直接喊名字。仅在星纬、回放或游戏位于前台时监听，会使用麦克风和处理器。|Confirm to wake Eason by name. This uses your mic and CPU while Star Latitude, replay or the game is in focus.')}
    <label class="vc-enhanced"><input type="checkbox" id="vc-boost" aria-describedby="vc-engine"><span data-copy="本地增强唤醒|Enhanced offline wake word"></span></label>
    <small id="vc-engine" aria-live="polite"></small>
    <div class="vc-duration">
     <label for="vc-seconds" data-copy="桌面唤醒后等待时间|Desktop listening time"></label>
     <output for="vc-seconds" id="vc-duration-value"></output>
     <div class="vc-duration-track">
      <span aria-hidden="true">6</span>
      <input id="vc-seconds" type="range" min="6" step="1" max="20" value="10" aria-describedby="vc-duration-note">
      <span aria-hidden="true">20</span>
     </div>
     <small id="vc-duration-note" data-copy="主界面和回放默认等 10 秒。桌面常驻模式下，每次指令成功后都能接着说，等待时间从头算。游戏内一次只听一条，限时 6 秒。|The desktop app and replay default to 10 seconds. In desktop wake-word mode, each successful command restarts the timer so you can keep talking. In game, you have 6 seconds for a single command."></small>
    </div>
   </div>
   <div class="vc-local">
    <label for="vc-locale" data-copy="识别语言|Speech language"></label>
    <select id="vc-locale"><option value="interface" data-copy="跟随界面语言|Match app language"></option><option value="system" data-copy="跟随系统语言|Match system language"></option><option value="zh" data-copy="中文普通话|Mandarin Chinese"></option><option value="en">English</option></select>
    <p id="vc-installed"></p>
    <p id="vc-effective" role="status"></p>
    <button type="button" data-vc="probe" class="secondary" data-copy="检查语音包|Check speech packs"></button>
    <div class="vc-links"><button type="button" data-vc="language" data-copy="语言包 ↗|Language settings ↗"></button>
     <button type="button" data-vc="privacy" data-copy="麦克风权限 ↗|Mic access ↗"></button>
     <button type="button" data-vc="sound" data-copy="输入设备 ↗|Input device ↗"></button></div>
   </div>
  </div>
  <div class="vc-bar"><span id="vc-hint"></span>
   <button type="button" data-vc="wake" class="secondary" data-copy="唤醒伊森|Wake Eason"></button>
   <button type="button" data-vc="cancel" class="secondary" data-copy="取消本次|Cancel"></button>
   <button type="button" data-vc="off" class="secondary" data-copy="全部关闭|Turn off"></button>
   <button type="button" data-vc="review" class="hot" data-copy="确认设置|Review settings"></button>
  </div>
  <div id="vc-review" hidden role="group" aria-labelledby="vc-confirm-title">
   <h3 id="vc-confirm-title" data-copy="开启前请确认|Before you enable the microphone"></h3>
   <p id="vc-consent"></p>
   <p data-copy="星纬只在本机匹配短句，不保存录音或对话。附近人声和扬声器可能误触发。指令会直接请求游戏操作，建议先在安全区域测试。|Star Latitude matches short phrases locally and does not save audio or conversations. Nearby speech and speakers can trigger commands. Requests go directly to the game. Try them in a safe area first."></p>
   <div class="vc-bar"><button type="button" class="secondary" data-vc="back" data-copy="再看看|Go back"></button>
   <button type="button" class="hot" data-vc="apply" data-copy="同意并开启|Allow and enable"></button></div>
  </div>
  <p id="vc-diag" aria-live="polite"></p>
 </section>
 <section class="vc-section" id="vc-routing" hidden></section>
 <section class="vc-section vc-examples">
  <small class="vc-label" data-copy="伊森口令 / EASON|EASON　/　PHRASES"></small>
  <h2 data-copy="怎么说|What to say"></h2>
  <p id="vc-phrases"></p>
  <p data-copy="一次说一条。楼层与航电按本舰可用功能显示。查价、矿表和出厂配置只读，资料可能滞后。|Say one command at a time. Deck and avionics support varies by ship. Price, ore and stock weapon queries are read-only and may lag the game."></p>
  <p data-copy="支持口语和常用别名。可以说「帮我收一下起落架」「我想看一下货舱」。舰名、站点和具体时间的不同组合也算一种说法。切换设备前，可在下方输入一句试试。|Everyday phrases and aliases work. Ship and location names and precise times also count as variants. Try a sentence below."></p>
  <div id="vc-categories" aria-label="Eason" role="group"></div>
  <div class="vc-search">
   <input type="search" id="vc-search" autocomplete="off" spellcheck="false" maxlength="64">
   <button type="button" id="vc-dry" class="secondary" data-copy="试匹配　不执行|Test match"></button>
   <small id="vc-count" role="status"></small>
  </div>
  <p id="vc-match" aria-live="polite" hidden></p>
  <div id="vc-rows"></div>
  <details><summary data-copy="设备切换和指令排查|Input device and command help"></summary>
   <p data-copy="主程序或回放在前台时，可直接问教程、找设置、定位录像，不必进入游戏。点伊森的波形开始说话，也可以展开箭头输入文字。同机运行时，本地服务访问选「仅本机」。游戏遥测、游戏遥测操作、游戏遥测调试信息都选「是」。调试信息提供帧率和延迟。步行可查资料。操作只响应你的点击、按键或语音指令，需在对应席位并获游戏许可。手机还需触控授权。|With Star Latitude or its replay window in front, ask for help, find a setting or jump to a recorded event. The game can be closed. Click Eason to speak or the arrow to type. On the gaming PC, set Local Services Access to Local Only. Set Game Telemetry, Game Telemetry Actions and Game Telemetry Debug Info to Yes. Debug Info supplies FPS and ping. Read-only queries work on foot. Actions require an authorized seat and a tap, key press or voice command. To use your phone as a microphone, allow touch controls first."></p>
   <p data-copy="在 Windows 安装识别语言的语音功能，勾选允许桌面应用使用麦克风。在本页选择输入并确认更换。锁屏、休眠或检测到设备变化后要重新确认。|Install the Windows speech feature for your language and allow desktop microphone access. Choose a microphone above and confirm the change. Confirm again after sleep, lock or an input change."></p>
   <p data-copy="只接受明确的单条口令，避免否定句或连说两条。状态未知、已经到位、遥测过期或没有权限时不执行。已发送仅代表游戏受理，请看仪表回传。|Use one direct command at a time. Avoid negatives or combined commands. Unknown, already-set, stale or unauthorized actions do not run. Sent means the game accepted the request. Check the instrument for completion."></p>
  </details>
 </section>`
 let state,draft,lang,started=false,edited=false,working=false,error='',lastCommand='',lastResult=''
 const ask=$('ask-text'),answer=$('response')
 let asking=false
 async function askEason(value){
  const text=value.trim()
  if(asking||!text)return
  asking=true;answer.hidden=true
  try{
   const result=await api.voiceInput('assist',{text:text.slice(0,100),lang:z('zh','en')})
   if(result?.ok){ask.value='';return}
   const suggestion=result?.alternatives?.[0]
   answer.textContent=suggestion?z('你可能在找　','Try   ')+suggestion:z('换个说法试试，或者在口令查询里试匹配','Try a different phrase or browse commands below.')
   if(suggestion)ask.value=suggestion
   answer.hidden=false;ask.focus()
  }catch{answer.hidden=false;answer.textContent=z('暂时无法查询','Search unavailable')}finally{asking=false}
 }
 $('ask').querySelector('form').onsubmit=e=>{e.preventDefault();void askEason(ask.value)}
 const hints=$('suggest'),line=$('hints'),more=$('more'),hold=$('hold')
 const still=window.matchMedia('(prefers-reduced-motion: reduce)')
 let choices=[],at=0,timer=0,paused=still.matches,shown=false
 function scheduleHints(){
  clearTimeout(timer);timer=0
  if(!shown||paused||!powered||document.hidden||!choices.length||!document.hasFocus())return
  timer=setTimeout(()=>{
   if(!asking&&!ask.value&&!hints.matches(':hover')&&!$('ask').contains(document.activeElement)&&!document.querySelector('dialog[open]'))batch(true)
   scheduleHints()
  },6800)
 }
 function batch(animate=false){
  const n=4
  const cells=[]
  for(let i=0;i<n&&i<choices.length;i++){
   const b=document.createElement('button')
   b.type='button';b.className='quiet';b.textContent=choices[(at+i)%choices.length]
   cells.push(b)
  }
  at=(at+n)%choices.length
  line.replaceChildren(...cells)
  if(animate&&!still.matches)cells.forEach((b,i)=>b.animate([
   {opacity:.06,transform:'translateY(6px) scale(.977)'},{opacity:1,transform:'translateY(-1.2px) scale(1.005)',offset:.72},
   {opacity:1,transform:'none'}
  ],{duration:395,delay:i*36,fill:'backwards',easing:'cubic-bezier(.25,.72,.3,1)'}))
 }
 function pauseLabel(){
  hold.textContent=paused?z('继续轮换','Resume'):z('暂停轮换','Pause')
  hold.setAttribute('aria-pressed',String(paused))
 }
 more.onclick=()=>{batch(true);scheduleHints()}
 hold.onclick=()=>{paused=!paused;pauseLabel();scheduleHints()}
 line.onclick=e=>{const b=e.target.closest('button');if(b)void askEason(b.textContent)}
 const observer=new IntersectionObserver(entries=>{shown=entries[0].isIntersecting;scheduleHints()})
 observer.observe(hints)
 document.addEventListener('visibilitychange',scheduleHints)
 window.addEventListener('focus',scheduleHints);window.addEventListener('blur',scheduleHints)
 still.addEventListener('change',()=>{paused=still.matches;pauseLabel();scheduleHints()})
 const methods=['manual','continuous']
 for(const value of hotkeys.modifiers)$('modifier').add(new Option(value,value))
 for(const value of hotkeys.keys)$('key').add(new Option(value,value))
 const shortcut=p=>p?.shortcut||hotkeys.presets[0]
 const displayKey=(k,en)=>k==='both'?(en?'Numpad + / Shift + =':'小键盘 + 和上排 +') :k==='numadd'?(en?'Numpad +':'小键盘 +'):k==='Shift+='?'Shift + =':k.split('+').join(' + ')
 function paintShortcut(lock,en){
  $('hotkeys').hidden=!draft.manual
  const k=shortcut(draft),custom=!hotkeys.presets.includes(k)
  $('shortcut').value=custom?'custom':k
  $('custom').hidden=!custom
  const parts=custom?k.split('+'):['Ctrl','Shift','V']
  $('key').value=parts.pop()
  $('modifier').value=parts.join('+')
  for(const id of ['shortcut','key','modifier'])$(id).disabled=lock
  const status=$('key-status'),review=!state.prefs.manual||k!==shortcut(state.prefs)
  const conflict=!review&&['conflict','padBusy','topBusy'].includes(state.keyState)
  status.dataset.problem=String(conflict||!hotkeys.valid(k))
  status.textContent=!hotkeys.valid(k)?z('该键组合已保留或会干扰打字，请另选。','Reserved or used for typing. Choose a different shortcut.'):
   conflict&&state.keyState==='padBusy'?z('小键盘 + 被占用，游戏内仍可用上排 +。','Numpad + is busy. Use top row + in game.'):
   conflict&&state.keyState==='topBusy'?z('上排 + 被占用，游戏内仍可用小键盘 +。','Top row + is busy. Use numpad + in game.'):
   conflict?z('当前快捷键被占用。请更换组合键，桌面控制台仍可使用。','Shortcut unavailable. Choose another. The hardware deck still works.'):
   review?z('最多三个按键，确认后生效。','Up to three keys. Confirm to save.'):
   state.keyState==='active'?z('快捷键可用','Shortcut active'):
   z('星纬前台唤醒桌面助手，游戏前台控制座舱。切到其他应用后释放快捷键。','Star Latitude for the desktop, game for the cockpit. Released in other apps.')
 }
 for(const id of ['shortcut','modifier','key'])$(id).addEventListener('change',()=>{
  if(!draft||!draft.manual)return
  draft.shortcut=$('shortcut').value==='custom'?$('modifier').value+'+'+$('key').value:$('shortcut').value
  edit()
 })
 // Enumeration only lists PC devices. A meter is a separate, explicit 10 s
 // operation and never arms command recognition, saves a draft or wakes a pilot.
 let inputs=[],inputRev=0,pickerRev='',fetching=false,listed=false,fetchFailed=false
 let micBusy='',micError='',micOp=0,closing=false,stopOnReady=false
 const isTesting=()=>!!state?.meter?.running||state?.phase==='testing'
 const clamp=(n,max=100)=>Math.min(max,Math.max(0,Math.round(Number(n)||0)))
 const put=(node,value)=>{if(node.textContent!==value)node.textContent=value}
 function deviceName(id){
  if(id==='default')return z('电脑 · 系统默认','PC · System default')
  if(id==='phone')return z('手机麦克风 · 应用或 HTTPS','Phone mic · App or HTTPS')
  return inputs.find(d=>d.id===id)?.name||z('上次选择的设备不可用','Previously selected device unavailable')
 }
 function inputError(reason){
  return z(...({
   'no-device':['先用手机应用或可信 HTTPS 网页配对仪表，再在电脑允许触控。','Pair the dashboard in the app or over trusted HTTPS, then allow touch on your PC.'],
   'app-update':['普通网页请用电脑麦。手机收音可用新版应用或可信 HTTPS 仪表。','Use the PC mic on HTTP. For phone input, use the current app or a dashboard over trusted HTTPS.'],
   identity:['请重新配对手机仪表。','Pair the phone display again.'],
   touch:['请先允许手机仪表触控。','Authorize touch controls for the paired display first.'],
   unauthorized:['手机连接授权已撤回，请重新配对并授权。','Pair and authorize your phone again.'],
   expired:['连接已过期，请重新连接。','Expired. Connect again.'],
   timeout:['连接超时。请检查手机处于前台后重试。','Connection timed out. Keep the phone app in the foreground and retry.'],
   disconnected:['连接已断开，请在手机上重新连接。','Disconnected. Reconnect on your phone.'],
   paused:['收音已暂停。回到前台后检查待命状态，常驻需重新确认。','Paused. Return to the app and check standby. Confirm wake-word mode again.'],
   'await-phone':['请在手机仪表开启麦克风连接。','Enable the microphone link in the phone dashboard.'],
   network:['连接失败，请检查手机和电脑的局域网连接。','Check the local network on your phone and PC.'],
   certificate:['未能建立加密连接，请重新连接。','Could not establish an encrypted link. Reconnect.'],
   consumer:['未能读取手机音频，请重新连接。','Cannot read phone audio. Reconnect.'],
   phone:['请在已配对的手机上打开星纬并允许麦克风。','Open Star Latitude on the paired phone and allow microphone access.'],
   offline:['没有可用的手机输入。检查配对、前台状态和麦克风权限。','Phone unavailable. Check pairing, foreground status and microphone access.'],
   device:['找不到此麦克风，请重新连接或刷新设备。','Microphone unavailable. Reconnect or refresh the list.'],
   permission:['麦克风访问未获允许，请检查所选设备的权限。','Microphone access denied. Check permissions on the selected device.'],
   busy:['麦克风正忙，请稍后再试。','Microphone busy. Try again shortly.'],
   runtime:['暂时无法测试麦克风，请检查输入设备。','Cannot test this microphone. Check the selected input.']
  }[reason]||['测试未完成，请检查麦克风。','Test incomplete. Check your microphone.']))
 }
 function meterPaint(){
  const el=$('level'),m=state?.meter
  const matching=m&&m.input===draft.input
  const live=matching&&m.running,level=live?clamp(m.level):0,peak=live?Math.max(level,clamp(m.peak)):0
  const err=micError||(matching&&!live&&m.reason&&!(m.input==='phone'&&connected()&&['paused','offline','disconnected'].includes(m.reason)))
  el.setAttribute('aria-label',z('麦克风输入电平','Microphone level'))
  el.setAttribute('aria-valuenow',String(level))
  el.style.setProperty('--vc-signal',level+'%')
  el.style.setProperty('--vc-maximum',peak+'%')
  el.dataset.live=String(!!live)
  const hint=$('meter-tip')
  hint.dataset.warning=String(!!err)
  put(hint,err?inputError(err):live?z('请说话 · 不发送指令','Speak · Commands off'):
    micBusy?z('正在切换','Switching'):
    fetchFailed?z('未获取到电脑设备列表，请刷新。','Refresh to list PC microphones.'):
    z('单独测试 10 秒，不发送游戏指令。','Test for 10 s. No game commands.'))
  put($('readout'),live?level+'%  ·  '+Math.ceil(clamp(m.remaining,10000)/1000)+' s':'')
 }
 function devicePaint(){
  const id=draft.input,select=$('device'),running=isTesting()
  const missing=listed&&!fetchFailed&&id!=='phone'&&id!=='default'&&!inputs.some(d=>d.id===id)
  const rev=[lang,inputRev,id].join('/')
  if(pickerRev!==rev){
   pickerRev=rev
   const ids=['default',...inputs.map(d=>d.id),'phone']
   if(!ids.includes(id))ids.splice(1,0,id)
   select.replaceChildren(...ids.map(k=>{
    const option=document.createElement('option')
    option.value=k;option.textContent=deviceName(k)
    if(inputs.some(d=>d.id===k&&d.default))option.textContent+=z('（当前默认）',' (current default)')
    return option
   }))
  }
  if(select.value!==id)select.value=id
  select.title=deviceName(id)
  select.disabled=working||!!micBusy||!!phoneBusy
  button('devices').disabled=working||running||fetching||!!micBusy
  const test=button('testMic')
  put(test,running?z('停止测试','Stop test'):z('测试麦克风','Test microphone'))
  test.disabled=working||!!micBusy||!!phoneBusy||!running&&(missing||id==='phone'&&!connected())
  test.setAttribute('aria-pressed',String(running))
  const note=$('source-note')
  note.dataset.warning=String(missing)
  put(note,missing?inputError('device'):id==='phone'?
    z('选择手机不会开始收音。可先试麦 10 秒，再确认开启。','Selecting a phone does not start recording. Test for 10 seconds before confirming.'):
    z('测试无需先开启语音控制。切换输入或离开本页时自动停止。','You can test with voice controls off. Changing inputs or leaving this page stops the test.'))
  meterPaint();phonePaint()
  return missing||id==='phone'&&!connected()
 }
 async function refreshInputs(){
  if(fetching||!state)return
  fetching=true;devicePaint()
  try{
   const snapshot=state
   const reply=await api.voiceInput('devices')
   if(state===snapshot&&!phoneBusy&&!isTesting()&&reply?.state&&Object.hasOwn(reply.state,'phone')){
    state={...state,phone:reply.state.phone}
    phoneError=''
   }
   if(!reply?.ok||!Array.isArray(reply.devices))throw Error('devices')
   const unique=new Set(['phone','default'])
   inputs=reply.devices.filter(d=>d&&typeof d.id==='string'&&d.id&&typeof d.name==='string'&&d.name.trim()&&!unique.has(d.id)&&unique.add(d.id))
   inputRev++;fetchFailed=false
  }catch{fetchFailed=true}
  finally{listed=true;fetching=false;paint()}
 }
 async function micRequest(stop){
  const id=draft.input,token=++micOp
  stopOnReady=false
  micBusy=stop?'stopTest':'testMic';micError=''
  $('review').hidden=true
  paint()
  try{
   const result=await api.voiceInput(micBusy,stop?undefined:id)
   if(token!==micOp)return
   if(!result?.ok)micError=result?.reason||'runtime'
   update(result?.state)
  }catch{if(token===micOp)micError='runtime'}
  finally{
   if(token===micOp){
    micBusy=''
    if(!stop&&(closing||stopOnReady)&&isTesting())void micRequest(true)
    else paint()
   }
  }
 }
 function visible(){
  closing=!powered||root.hidden||document.hidden
  if(closing){
   clearCode()
   if(micBusy==='testMic')stopOnReady=true
   if(!micBusy&&isTesting())void micRequest(true)
  }else if(state&&!isTesting()&&!fetching&&!micBusy)void refreshInputs()
 }
 new MutationObserver(visible).observe(root,{attributes:true,attributeFilter:['hidden']})
 document.addEventListener('visibilitychange',visible)
 window.addEventListener('pagehide',()=>{closing=true;clearCode();if(!micBusy&&isTesting())void micRequest(true)})
 $('device').addEventListener('change',()=>{
  if(!draft||working||micBusy)return
  draft.input=$('device').value
  micError='';phoneError='';edit()
  if(isTesting())void micRequest(true)
 })
 let codeTimer,renderedUntil=0,phoneBusy='',phoneError='',phoneToken=0
 const phonePhases=['starting','pairing','ready','streaming','test']
 const connected=()=>{
  const p=state?.phone
  return !p?.paused&&p?.available!==false&&['ready','streaming','test'].includes(p?.phase)
 }
 function clearCode(){
  clearTimeout(codeTimer)
  if(renderedUntil){$('qr').querySelector('canvas').width=1;renderedUntil=0}
  $('qr').hidden=true
 }
 function drawCode(){
  clearTimeout(codeTimer)
  const ph=state?.phone,side=ph?.modules?.length,a=ph?.modules
  if(root.hidden||document.hidden||draft.input!=='phone'||ph?.phase!=='pairing'||!(ph.until>Date.now())||
     !Array.isArray(a)||side<21||side>177||!a.every(r=>Array.isArray(r)&&r.length===side&&r.every(c=>typeof c==='boolean'))){clearCode();return}
  const board=$('qr').querySelector('canvas')
  if(renderedUntil!==ph.until){
   const unit=Math.max(3,Math.ceil(324/(side+8)))
   board.width=board.height=(side+8)*unit
   const c=board.getContext('2d')
   c.fillStyle='#fff';c.fillRect(0,0,board.width,board.height);c.fillStyle='#071521'
   a.forEach((r,j)=>r.forEach((on,i)=>{if(on)c.fillRect((i+4)*unit,(j+4)*unit,unit,unit)}))
   renderedUntil=ph.until
  }
  board.setAttribute('aria-label',z('手机麦克风专用配对码','Dedicated phone microphone code'))
  $('qr').hidden=false
  const left=ph.until-Date.now()
  put($('expiry'),z('专用码剩余 ','Valid for ')+Math.ceil(left/1000)+' s')
  codeTimer=setTimeout(phonePaint,Math.max(40,left%1000||1000))
 }
 function phonePaint(){
  const ph=state?.phone,selected=draft.input==='phone',running=isTesting()
  // Draft changes never disconnect a currently active microphone. Keep a
  // distinct disconnect action available until the host confirms closure.
  $('phone-box').hidden=!selected&&!phonePhases.includes(ph?.phase)
  if($('phone-box').hidden){clearCode();return}
  const native=!!(ph?.native||ph?.auto),legacy=!native&&(ph?.available||phonePhases.includes(ph?.phase))
  const title=ph?.native==='web'?'HTTPS':ph?.native==='harmony'?'HarmonyOS':ph?.native==='android'?'Android':''
  put($('phone-title'),[title,legacy?z('旧版连接','Legacy link'):z('手机仪表 · 加密连接','Phone display · Encrypted link')].filter(Boolean).join(' · '))
  put($('phone-help'),ph?.native==='web'?
    z('在电脑允许触控，再轻点仪表空白处，选「连接与麦克风 → 启用手机麦克风」，允许浏览器收音。电脑确认手机输入后才传音。切到后台、断开或切到副屏时会停麦。','Allow touch on the PC. Tap the dashboard background, choose Connection & mic → Enable phone mic, then allow browser access. Audio starts only when the PC listens. Leaving the app, disconnecting or switching to the second display stops the mic.'):
    legacy?
    z('旧版安卓需额外扫码。配对并授权触控后，按系统返回键，打开「手机麦克风」扫专用码。','Legacy Android needs a second scan. Pair and allow touch, press Back, then scan the dedicated code in Phone microphone.'):
    ph?.auto?z('旋转或退到后台会停麦。安卓 beta.13 回到前台只恢复待命，按返回键管理手机麦克风。','Rotation or backgrounding stops capture. Android beta.13 resumes standby only. Use Back to manage the mic.'):
    z('用原生应用扫码连接「手机仪表盘」，在电脑允许触控。可选仅本次使用、始终允许或取消授权。仅在仪表前台使用，系统权限过期需再次确认。','Scan the phone dashboard code in the native app and allow touch on the PC. Select Once, Always while using the dashboard, or Cancel. Expired OS permission requires approval again.'))
  drawCode()
  const code=phoneError||ph?.reason
  const label=ph?.paused?inputError('paused'):code?inputError(code):
   ph?.phase==='pairing'?($('qr').hidden?z('配对码已失效，请重新连接。','Code unavailable. Connect again.'):z('等待扫码','Waiting for scan')):
   ph?.phase==='starting'?z('正在连接','Connecting'):
   ph?.phase==='streaming'?z('正在传音','Streaming'):
   ph?.phase==='test'?z('正在测试 · 仅电平','Testing · Levels only'):
   ph?.phase==='ready'?!selected?
    z('已连接，当前输入以已确认设置为准','Ready. Confirm to change input.'):
    z('已连接 · 待命，未收音','Connected · Mic idle'):
   ph?.available===false?z('请先配对并授权触控。','Pair and allow touch first.'):
   native?inputError('await-phone'):z('尚未连接','Not connected')
  put($('phone-status'),label)
  $('phone-status').dataset.state=ph?.paused||code?'check':connected()?'ready':'wait'
  button('phoneLink').hidden=!selected||!legacy||connected()
  button('phoneLink').disabled=!!phoneBusy||!!micBusy||running||working||ph?.phase==='starting'||!$('qr').hidden
  button('phoneClose').hidden=!phonePhases.includes(ph?.phase)
  button('phoneClose').disabled=!!phoneBusy||working||!!micBusy
 }
 async function phoneRequest(cmd){
  if(phoneBusy||working||micBusy)return
  const token=++phoneToken
  phoneBusy=cmd;phoneError='';micError='';$('review').hidden=true;paint()
  try{
   // phoneClose already stops a phone test. Separate stopTest would
   // briefly re-arm the previous input as the link is being torn down.
   if(token!==phoneToken)return
   const answer=await api.voiceInput(cmd)
   if(token!==phoneToken)return
   if(!answer?.ok)phoneError=answer?.reason||'offline'
   update(answer?.state)
  }catch{if(token===phoneToken)phoneError='offline'}
  finally{if(token===phoneToken){phoneBusy='';paint()}}
 }
 const books=new Map()
 const needle=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,'').replace(/s([1-4])(?=量子|$)/g,(_,n)=>'s'+'零一二三四'[Number(n)])
 let index=[],category=-1,trial=0
 function drawGuide(){
  const term=needle($('search').value)
  const fragment=document.createDocumentFragment()
  const el=(kind,text,css)=>{
   const n=document.createElement(kind)
   if(text)n.textContent=text
   if(css)n.className=css
   return n
  }
  let count=0,phrases=0
  for(const [i,sectionInfo] of index.entries()){
   if(category!==-1&&category!==i)continue
   const {cn,en,tip,hint,cards}=sectionInfo
   const section=el('section',null,'vc-topic')
   const same=needle(cn+' '+en).includes(term)
   section.append(el('h3',z(cn,en)),el('p',z(tip,hint)))
   const list=el('div',null,'vc-list')
   for(const card of cards){
    const match=same||needle(card.cn+' '+card.en).includes(term)
    const hits=match?[...new Set([...card.main,...card.all])]:card.all.filter(w=>needle(w).includes(term))
    phrases+=hits.length
    if(!hits.length)continue
    const row=el('div',null,'vc-line')
    row.append(el('b',z(card.cn,card.en)))
    const words=el('div',null,'vc-words')
    const total=match?card.main.length:Math.min(8,hits.length)
    const append=(from,until)=>{for(let i=from;i<until;i++)words.append(el('span',hits[i]))}
    append(0,total)
    row.append(words)
    if(total<hits.length){
     let at=total
     const more=el('button','','secondary')
     const relabel=()=>{more.textContent=at===hits.length?z('收起','Show less'):z('还有 '+(hits.length-at)+' 种说法　⌄',(hits.length-at)+' more phrases　⌄')}
     relabel()
     more.type='button'
     more.onclick=()=>{
      if(at===hits.length){words.replaceChildren();append(0,total);at=total}
      else{const end=Math.min(hits.length,at+24);append(at,end);at=end}
      relabel()
     }
     row.append(more)
    }
    list.append(row)
    count++
   }
   if(list.childElementCount){section.append(list);fragment.append(section)}
  }
  $('rows').replaceChildren(fragment)
  $('count').textContent=count?z(count+' 组功能  ·  '+phrases.toLocaleString('zh-CN')+' 种说法',count+' groups  ·  '+phrases.toLocaleString('en-US')+' phrases'):z('试试更短的词','Try a keyword')
  $('dry').disabled=!term
  $('match').hidden=true;trial++
  for(const btn of $('categories').children)btn.setAttribute('aria-pressed',String(Number(btn.dataset.tab)===category))
 }
 $('search').oninput=()=>{category=-1;drawGuide()}
 $('dry').onclick=async()=>{
  const t=++trial,box=$('match')
  const r=await api.voiceInput('checkPhrase',{lang,text:$('search').value}).catch(()=>null)
  if(t!==trial)return
  const lines=(r?.results||[]).map(({id,text,place})=>{
   const card=index.flatMap(k=>k.cards).find(k=>k.ids.includes(id))
   const name=card?z(card.cn,card.en):id==='wake'?z('唤醒伊森','Wake Eason'):id
   return (id==='wake'?'':place==='desk'?z('主程序　','Console　'):z('游戏　','Game　'))+name+'  ·  '+text
  })
  box.textContent=lines.length?lines.join('　/　')+z('　仅试匹配　没有执行','　Preview only'):r?.closest?z('你想找的是 ','Did you mean ')+r.closest+z('？','?'):z('没匹配到　换一种说法试试','No match. Try another phrase.')
  box.hidden=false
 }
 $('search').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('dry').click()}}
 async function showGuide(tag,locale){
  const rows=$('rows')
  rows.dataset.tag=tag
  $('search').setAttribute('aria-label',z('查找语音口令','Search voice commands'))
  $('search').placeholder=locale==='zh'?'搜索口令　电源　量子　交替射击　北极星':'Search commands, ships and locations'
  $('search').value=''
  index=[]
  rows.replaceChildren()
  $('count').textContent=z('读取本机口令…','Loading commands…')
  try{
   if(!books.has(locale)){
    const result=await api.voiceInput('phrases',locale)
    if(!result?.ok||!result.groups)throw Error('vocabulary')
    books.set(locale,guide.rows({...result.groups,...result.desktop},locale))
   }
   if(rows.dataset.tag!==tag)return
   index=books.get(locale);category=-1
   $('categories').replaceChildren(...[z('全部','All'),...index.map(v=>z(v.cn,v.en))].map((text,n)=>{
    const b=document.createElement('button')
    b.type='button';b.className='secondary';b.textContent=text;b.dataset.tab=String(n-1)
    b.onclick=()=>{category=n-1;$('search').value='';drawGuide()}
    return b
   }))
   drawGuide()
  }catch{
   if(rows.dataset.tag===tag)$('count').textContent=z('口令读取失败，请检查仪表组件','Could not load commands. Check that the dashboard component is installed.')
  }
 }
 // Show the preview locally during a drag. Only commit on release or keyboard change.
 let pendingSeconds=null,sliderRequest=0
 const seconds=()=>state?.prefs?.desktopSeconds??10
 function showDuration(value){
  const label=z(value+' 秒',value+' seconds')
  $('seconds').value=String(value)
  $('seconds').style.setProperty('--vc-fill',(value-6)/14*100+'%')
  $('seconds').setAttribute('aria-valuetext',label)
  $('duration-value').textContent=label
 }
 $('seconds').addEventListener('input',()=>showDuration(pendingSeconds=$('seconds').valueAsNumber))
 $('seconds').addEventListener('change',async()=>{
  const id=++sliderRequest
  pendingSeconds=$('seconds').valueAsNumber
  try{
   const r=await api.voiceInput('desktopSeconds',pendingSeconds)
   if(id!==sliderRequest)return
   if(!r?.ok)throw Error('save')
   update(r.state)
  }catch{
   if(id===sliderRequest)flash(z('等待时间未能保存，请重试。','Couldn’t save the listening time. Please try again.'))
  }finally{
   if(id===sliderRequest){pendingSeconds=null;paint()}
  }
 })
 function paint(){
  if(!state)return
  const use=z('zh','en')
  if(lang!==use){
   lang=use
   choices=catalog.suggestions(lang);at=0
   line.ariaLabel=z('可以这样问','Try asking')
   pauseLabel();batch();scheduleHints()
   answer.hidden=true;$('match').hidden=true;trial++
   error=''

   ask.placeholder=ask.ariaLabel=z('查找教程、功能或设置　无需打开麦克风','Find help or open a setting without a microphone')
   for(const node of root.querySelectorAll('[data-copy]'))node.textContent=z(...node.dataset.copy.split('|'))
  }
  const en=lang==='en'
  const duration=seconds()
  showDuration(pendingSeconds??duration)
  $('window-caption').textContent=z('本机语音　·　桌面 '+duration+' 秒　/　游戏 6 秒','ON-DEVICE SPEECH　/　DESKTOP '+duration+' s　/　IN GAME 6 s')
  const on=state.prefs.manual||state.prefs.continuous
  const any=draft.manual||draft.continuous
  const live=state.phase==='listening'||state.phase==='starting'
  const bad=state.phase==='error'
  const testing=isTesting()
  const blocked=devicePaint()
  const lock=working||testing||!!micBusy||!!phoneBusy
  const retry=bad&&['runtime','stopped','start-timeout','check-timeout'].includes(state.reason)
   const waiting=state.phase==='waiting',starting=state.phase==='starting'
   const armed=state.phase==='listening',miss=state.phase==='standby'&&state.cue==='miss'
   const byName=state.prefs.continuous&&state.phase==='standby'&&state.live!==false
   const pending=edited&&any
   const call=state.prefs.lang==='en'?z('“Hey Eason”','“Hey Eason”'):z('「伊森」','“Eason” in Mandarin')
   const approval=$('review').hidden?z('请点「确认设置」再选「同意并开启」','Select Review settings, then Allow and enable.'):
    z('请阅读说明后点「同意并开启」','Review the details and select Allow and enable.')
   $('live').textContent=testing?z('正在试麦','Testing microphone'):
    pending?z('语音修改待确认','Changes pending'):
   retry?z('启动失败 · 点小球重试','Start failed · Tap to retry'):
    waiting&&state.scope==='game'?z('等待游戏就绪','Waiting for the game'):
    waiting?z('等待星纬或游戏回到前台','Focus Star Latitude or the game'):
   state.queued?z('已排队 · 就绪后开始听','Queued · Waiting for speech'):
    starting&&state.prefs.input==='phone'?z('正在准备手机语音','Starting phone input'):
    starting||state.phase==='checking'?z('语音准备中 · 请稍候','Starting speech · Please wait'):
    armed?z('正在听 · 直接说指令','Listening · Say a command'):
    miss&&byName?z('没听清名字 · 请再喊一次','Name missed · Try again'):
    byName?z('可以喊','Say ')+call:
    state.phase==='ready'&&state.prefs.manual?z('按键唤醒 · 喊名未开启','Shortcut only · Wake word off'):
   captions.message(state,en)
   root.dataset.power=testing?'listening':bad?'paused':state.live?'listening':on&&!waiting&&!starting&&state.phase!=='checking'?'ready':'off'
  for(const k of methods){
   const node=q('[data-toggle="'+k+'"]')
   node.setAttribute('aria-checked',String(draft[k]))
   node.disabled=lock
  }
  paintShortcut(lock,en)
  const mode=draft.langMode||'interface'
  const want=mode==='system'?(state.systemLanguage||lang):mode==='interface'?lang:mode
  $('locale').value=mode
  $('boost').checked=!!draft.wakeBoost;$('boost').disabled=lock||!draft.continuous
   const enhanced=state.prefs.continuous&&state.prefs.wakeBoost
   const running=state.live&&!bad&&!waiting&&!starting&&!testing
   const local=state.wakeInstalled===true
   const needsModel=draft.continuous&&draft.wakeBoost&&!local&&!state.preparingWake
   const retryModel=needsModel&&state.prefs.continuous&&state.prefs.wakeBoost&&!edited
   const files=local?z('增强组件已安装','Enhancement installed'):
    state.wakeInstalled===false?z('增强组件未装齐','Enhancement files missing'):z('增强组件待检查','Enhancement not checked')
   // Describe the active helper, never infer that a draft setting or merely
   // having files on disk means the optional name detector is running.
   $('engine').textContent=state.preparingWake?z('正在下载并校验增强组件  暂用 Windows','Downloading and verifying the model. Windows speech is active.'):
    retryModel?z('增强组件未就绪  点「确认设置」重试下载  也可取消增强使用 Windows 唤醒','Model unavailable. Select Review settings to try again or uncheck to use Windows wake words.'):
    needsModel?z('确认后下载本地增强组件  取消勾选仍可用 Windows 喊醒','Confirm to download the local model or uncheck to keep using Windows wake words.'):
    running&&enhanced&&state.kws==='ready'?z('本地增强正在识别名字，Windows 识别指令。','Local wake detection is active. Windows handles commands.'):
    running&&enhanced&&state.kws==='unavailable'?(local?z('增强未能加载','Enhancement unavailable'):files)+z('，正在用 Windows 识别。','. Using Windows speech.'):
    starting&&enhanced&&state.kws==='loading'&&local?z('正在加载本地增强，请等语音就绪。','Loading local wake detection. Please wait.'):
    files+z('。','.')+' '+(running?z('正在用 Windows 识别。','Using Windows speech.'):
     !draft.continuous?z('开启常驻唤醒后可选。','Available in wake-word mode.'):
     draft.wakeBoost&&local?z('启动时检查增强，失败则用 Windows。','Windows takes over if the enhancement cannot load.'):
     z('可使用 Windows 识别名字。','Windows can recognize the wake word.'))
  const language=v=>v==='en'?z('英语','English'):z('普通话','Mandarin')
  $('effective').textContent=on&&state.prefs.lang!==want&&!edited&&!bad?z('所选语音包不可用，暂用','Speech pack unavailable. Using ')+language(state.prefs.lang)+z('。','.') :
   z(edited?'待确认 · ':'识别语言 · ',edited?'Pending · ':'Speech language · ')+language(want)
  root.toggleAttribute('data-voice-pending',edited&&any)
  $('locale').disabled=lock
  const installed=state.languages?.[want]
  const known=state.probed&&!state.probeError
  $('installed').textContent=!known?z('仅核对本机语音包，不开启麦克风。','Checks installed speech packs without turning on your microphone.'):
   installed?z('已安装 · ','Installed · ')+installed:
    z('未找到语音包。点「语言包」，进入所选语言的语言选项并安装语音识别，再点「检查语音包」。','Speech pack missing. Open Language settings, select the language, then install Speech recognition under Language options. Select Check speech packs to try again.')
  button('review').disabled=lock||blocked||!any||!hotkeys.valid(shortcut(draft))||on&&!edited&&!bad&&!needsModel||!$('review').hidden
  button('probe').disabled=lock
  button('apply').disabled=lock||blocked||!hotkeys.valid(shortcut(draft))
  button('wake').hidden=!state.manual||live||bad||testing
  button('wake').disabled=lock||!['ready','standby'].includes(state.phase)||edited
  button('cancel').hidden=!live
  button('off').hidden=!on&&!testing&&(!phonePhases.includes(state.phone?.phase)||state.phone?.auto&&!state.phone?.bound)
   $('hint').textContent=pending?approval:
   retry?z('点上方小球重新启动语音　仍失败请检查输入设备和语音包','Tap the orb to retry. If that fails, check the microphone and speech pack.'):
   bad?z('请检查设置后重新确认','Check settings and confirm again'):
    waiting&&state.scope==='game'?z('连接游戏后请关掉菜单，步行或入座','Connect to the game, close its menu and go on foot or take a seat.'):
    waiting?z('请切回星纬主窗口、回放或游戏','Return to Star Latitude, replay or the game.'):
    state.queued?z('开始听后直接说指令','Say your command once Eason is listening.'):
    state.prefs.continuous&&(starting||state.phase==='checking')?z('看到「可以喊」再叫名字','Wait for the wake word to appear above.'):
    armed?z('不用重复喊名字','No need to repeat the wake word.'):
    byName?z('先喊','Say ')+call+z('，等开始听再说指令',' and wait for Eason to listen.'):
    state.prefs.continuous?z('超时后重新等待唤醒词','After a timeout, Eason waits for the wake word again.'):on?z('按键或点小球唤醒，喊名字需开启常驻唤醒','Use the shortcut or orb. Enable wake-word mode to call Eason.'):z('请先选择唤醒方式','Choose a wake method')
  const heading=state.action?captions.message(state,en):''
  if(heading&&state.phase==='result'){lastCommand=state.action;lastResult=state.status}
  const diagnostic=lastCommand?captions.message({action:lastCommand,status:lastResult},en)+'　':''
  $('diag').textContent=error||diagnostic+z('已受理 ','Accepted ')+(state.acknowledged??0)+z(' 次　未执行 ','　Not sent ')+(state.rejected??0)+z(' 次 · 仅本次运行',' · This session')
  $('diag').dataset.warning=String(!!error||bad)
  const calls=en?'“Eason”, “Hi Eason”, “Hey Eason” or “Hello Eason”':'「伊森」「你好，伊森」「嗨 Eason」「伊森啊」'
  const different=state.prefs.lang!==lang&&on
  $('phrases').textContent=z(
   '常驻时先叫名字，比如'+calls+'。单说「你好」不会唤醒。桌面上说「换个皮肤」，再说「暮紫」。每次成功后可在 '+duration+' 秒内接着说。普通话说「拜拜」或「白白」，英语说「bye」，也可点正在听的小球结束本轮。按键唤醒后直接说一条。游戏内每次唤醒只听一条，限时 6 秒。',
   'Say '+calls+' in wake-word mode. A greeting alone won’t wake Eason. On the desktop, try “Change the theme”, then “Violet”. Each successful command gives you another '+duration+' seconds. Say “bye” or click the listening orb to finish. A shortcut takes one command. In game, you have 6 seconds for one command.')+
   (different?z(' 当前用英语识别，下方为中文示例。',' Your mic is set to Mandarin. The examples below are in English.'):'')
  if($('rows').dataset.tag!==lang)void showGuide(lang,lang)
  $('consent').textContent=(draft.continuous&&draft.wakeBoost&&!state.wakeInstalled?z('将从 GitHub 和 PyPI 下载并校验增强组件  不上传语音。','Downloads verified local speech files from GitHub and PyPI. Audio stays local. '):'')+z('输入设备为 ','Input device — ')+deviceName(draft.input)+z('。','.')+' '+
    (draft.input==='phone'?z('手机保持前台时，麦克风声音加密传至这台电脑识别。','Phone audio is sent over an encrypted link to this PC for recognition while the app is in front.')+' ':'')+
    (draft.continuous?
   z('常驻唤醒在主程序或回放处于前台、游戏步行或入座时持续使用麦克风，会增加耗电。桌面指令成功后可以接着说。说「拜拜」或点正在听的小球结束本轮。超时后重新等待唤醒词。','Wake-word mode keeps your mic active in the desktop app, during replay and in game, on foot or seated. This uses more power. On the desktop, keep talking after a successful command. Say “bye” or click the listening orb to finish. After a timeout, Eason waits for the wake word again.')+
   (draft.input==='phone'?z('手机断开后需重新确认。',' Confirm again after disconnecting the phone.'):z('下次启动仍按此设置启用。',' This setting persists across restarts.')):
   z('按键后才使用所选麦克风。收到一条指令或超时后停止。','The selected microphone starts only after a press. It stops after one command or when time runs out.'))+
    z(' 主界面和回放等待 '+duration+' 秒，游戏内等待 6 秒。',' Eason waits '+duration+' seconds in the desktop app and replay, and 6 seconds in game.')+
    (draft.manual?' '+z('前台唤醒快捷键为 ','Wake shortcut ')+displayKey(shortcut(draft),en):'')
 }
 function update(next,reset=false){
  if(!next?.prefs)return
  // A late IPC read or save may describe the old helper while a newer
  // notification already has the result. Never paint over the newer state.
  if(next.sequence<state?.sequence){
   if(!reset)return
   next=state
  }
  const last=state
  state=next
  document.dispatchEvent(new CustomEvent('sl-voice-state',{detail:state}))
  if(last?.phase==='testing'&&next.phase==='testing'&&last.meter?.running&&next.meter?.running&&
     last.phone?.phase===next.phone?.phase&&last.phone?.reason===next.phone?.reason&&draft&&
     !reset&&lang===z('zh','en')&&['lang','manual','shortcut','continuous','input','desktopSeconds','wakeBoost'].every(k=>last.prefs[k]===next.prefs[k])){
   meterPaint();return
  }
  if(connected()){
   phoneError=''
   if(!isTesting()&&['paused','offline','disconnected'].includes(micError))micError=''
  }
  // A recommended checkbox is only a draft. An unchanged, active Windows
  // listener may still request model installation or retry after a failure.
  // While the user is reading the consent text, ignore status-only refreshes.
  const reviewing=draft&&!$('review').hidden&&last&&
   ['lang','langMode','manual','continuous','input','shortcut','wakeBoost'].every(k=>last.prefs[k]===next.prefs[k])
  if(reset||!draft||!reviewing&&(!edited||!changed())){
   draft={...state.prefs,input:state.prefs.input||'default'}
   if(draft.continuous&&draft.wakeBoost===undefined)draft.wakeBoost=true
   edited=false;$('review').hidden=true
  }
  paint()
 }
 function changed(){
  return shortcut(draft)!==shortcut(state.prefs)||methods.some(k=>draft[k]!==state.prefs[k])||(draft.langMode||'interface')!==(state.prefs.langMode||'interface')||draft.wakeBoost!==state.prefs.wakeBoost||draft.input!==(state.prefs.input||'default')
 }
 function edit(){
  if(!draft.manual&&!hotkeys.valid(shortcut(draft)))draft.shortcut=shortcut(state.prefs)
  edited=changed();error='';$('review').hidden=true;paint()
 }
 async function request(cmd,field){
  if(working&&cmd!=='off')return
  if(cmd==='off'){micOp++;phoneToken++;micBusy='';phoneBusy='';micError='';phoneError='';clearCode()}
  working=true;error='';paint()
  try{
   const result=await api.voiceInput(cmd,cmd==='apply'?{...draft,confirm:true}:['restrict','languageMode'].includes(cmd)?field:undefined)
   if(!result?.ok){
    error=['device','permission','offline','phone','busy'].includes(result?.reason)?inputError(result.reason):z(...({
     shortcut:['请另选一组快捷键。','Choose another shortcut.'],
     language:['请先安装所选语言的 Windows 语音功能。','Install the selected speech feature first.'],
     waiting:['请确认游戏连接、当前状态和操作权限。','Check the game connection, current state and permissions.'],
     runtime:['语音组件不可用，请检查本机组件和安装包。','Check the application files and Windows speech features.'],
     storage:['设置未能保存。下次启动前请核对旧设置。','Settings not saved. Check previous settings before restarting.'],
     settings:['无法打开 Windows 设置。','Could not open Windows settings.']
    }[result?.reason]||['操作未完成，请重试。','Could not complete this action.']))
    flash(error)
   }
   if(cmd==='apply'||cmd==='off')$('review').hidden=true
   update(result?.state,cmd==='off'||['languageMode','apply'].includes(cmd)&&result?.ok)
  }catch{error=z('请检查语音组件。','Check the voice helper.');flash(error)}
  finally{working=false;paint();if(cmd==='read'&&!root.hidden&&!listed&&!document.hidden)visible()}
 }
 $('locale').onchange=()=>{
  const mode=draft.langMode=$('locale').value
  draft.lang=mode==='system'?(state.systemLanguage||lang):mode==='interface'?lang:mode
  edit()
  if(!draft.manual&&!draft.continuous&&!state.prefs.manual&&!state.prefs.continuous)void request('languageMode',mode)
 }
 $('boost').onchange=()=>{draft.wakeBoost=$('boost').checked;edit()}
 root.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled||!draft)return
  if(methods.includes(b.dataset.toggle)){
   const key=b.dataset.toggle
   draft[key]=!draft[key]
   if(key==='continuous'&&draft.continuous&&draft.wakeBoost===undefined)draft.wakeBoost=true
   edit()
   // Switching off an existing grant must take effect immediately, even
   // while new grants are still pending review.
   if(!draft[key]&&state.prefs[key])void request('restrict',key)
   return
  }
  const cmd=b.dataset.vc
  if(cmd==='devices'){void refreshInputs();return}
  if(cmd==='phoneLink'||cmd==='phoneClose'){void phoneRequest(cmd);return}
  if(cmd==='testMic'){void micRequest(isTesting());return}
  if(cmd==='review'||cmd==='back'){
   $('review').hidden=cmd!=='review';paint()
   if(cmd==='review'){$('review').scrollIntoView({block:'nearest'});button('back').focus({preventScroll:true})}
   return
  }
  if(cmd)void request(cmd)
 })
 window.addEventListener('keydown',e=>{
  if(edited||!state?.manual||document.querySelector('dialog[open]')||e.target?.closest?.('input,select,textarea,[contenteditable],md-slider,md-filled-text-field,md-outlined-text-field'))return
  if(!hotkeys.matches(e,shortcut(state.prefs)))return
  e.preventDefault()
  void api.voiceInput('wakeDesk').catch(()=>{})
 })
 api.onVoiceInput?.(data=>update(data))
 const master=$('power')
 master.onclick=async()=>{
  if(master.disabled)return
  master.disabled=true
  try{
   if(await window.settings.change('easonEnabled',!powered)===false)throw Error()
  }catch{flash(z('未能保存，请检查语音状态','Could not save. Check voice status.'))}
  finally{master.disabled=false}
 }
 return (ready,active=true)=>{
  const changed=powered!==active
  powered=active
  master.setAttribute('aria-checked',String(active))
  $('p-name').textContent=active?z('伊森助手 · 已开启','Eason · On'):z('伊森助手 · 已关闭','Eason · Off')
  $('p-copy').textContent=active?z('关闭后隐藏悬浮球，停止听写和唤醒。不会关闭告警和导览。','Turn off to hide the orb and stop listening for speech and wake words. Alerts and tours stay on.'):z('重新开启助手不会自动启用麦克风。','Turning Eason back on keeps the microphone off.')
  for(const el of [q('.vc-console'),$('ask'),q('.vc-examples')])el.hidden=!active
  if(!active){
   clearTimeout(timer);timer=0;started=false
   if(changed){clearCode();$('response').hidden=true;$('review').hidden=true;edited=false}
   return
  }
  if(changed){listed=false;lang='';scheduleHints()}

  if(!ready){clearCode();if(!micBusy&&isTesting())void micRequest(true);return}
  if(!started){started=true;void request('read')}
  else if(lang!==z('zh','en'))paint()
 }
}
