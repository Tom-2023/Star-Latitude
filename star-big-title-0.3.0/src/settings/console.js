import {railNavigation} from './sections.js'
import {firstTour} from './first-tour.js'
import Statements from '../../../MERIDIAN-1.2/app/src/renderer/v5/statement.js'
import {tutorial} from './tutorial.js'
import {deviceFields} from './device-fields.js'
import {updates} from './updates.js'
import {warnings} from './warnings.js'
let renderWarnings
let walkthrough,up,apkTip,orientation,firstSetup=false
import '../../../MERIDIAN-1.2/app/src/renderer/v5/pixel-shift.js'
import {replayControls} from './replay.js'
import {deckControls} from './decks.js'
import {arrivalPanel,arrivalHint} from './arrival-panel.js'
import {assistantBar} from './assistant.js'
import {healthPages} from './health.js'
let updateBar,health
import {voicePlayback} from './voice-output.js'
import {radioControls} from './ship-radio.js'
let radioPanel
import {displayCalibration} from './display-tune.js'
import {standbySettings} from './idle-settings.js'
let standby
let calibration
import {quantumMusic} from './quantum-music.js'
import {voiceControls} from './voice.js'
import {referenceControls} from './references.js'
let renderVoice,renderPlayback,renderReference,qtMusic
import {flightHistory} from './flight-reports.js'
let renderDecks,renderReports
import {networkHelp,runNetwork} from './network.js'
import {guide} from './guide.js'
import {appearance} from './skins.js'
import CrewStation from '../../../MERIDIAN-1.2/app/src/renderer/v5/crew-station.js'
let skins
import {link,contributors,scope,refs} from './credits.js'
const $=id=>document.getElementById(id), api=window.latitude, prefs=window.settings
const nav=[
 ['reports','飞行报告','Flight report','FLIGHT LOG','M4 4H15L20 9V20H4ZM14 5V10H19M7 17V14M11 17V11M15 17V13'],
 ['connect','连接与启动','Connect','CONTROL','M3 12h5l3-8 3 16 3-8h4'],
 ['titles','地点大字','Location titles','ARRIVALS','M3 7V4h18v3M12 4v16m-4 0h8'],
 ['displays','副屏与动画','Displays','INSTRUMENTS','M3 5h18v12H3zM8 21h8m-4 0v-4M6 13h3l2-5 2 6 2-3h3'],
 ['calibration','显示校准','Display calibration','CALIBRATION','M3 6h18v12H3zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M12 9v6'],
 ['alerts','音频设置','Audio settings','AUDIO','M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14'],
 ['voice','伊森助手','Eason','EASON','M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0V5ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M8 22h8'],
 ['decks','实体控制台','Keypads','KEYPADS','M4 4H20V20H4ZM8 8H9M12 8H13M16 8H17M8 12H9M12 12H13M16 12H17M8 16H12M16 16H17'],
 ['guide','功能介绍','Field guide','FIELD GUIDE','M12 6c-3-2-6-2-10-1v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14'],
 ['setup','使用教程','Tutorial','FIRST STEPS','M3 4h18v16H3zM7 9h3m-3 5h3m3-5h4m-4 5h4'],
 ['diagnose','故障排查','Troubleshoot','DIAGNOSTICS','M3 12H7L10 5L14 19L17 12H21M4 5V3H20V5M4 19V21H20V19'],
 ['compatibility','适配情况','Compatibility','DEVICES','M2 5H16V16H2ZM6 20H12M9 16V20M17 9H22V20H17Z'],
 ['credits','来源与署名','Credits','SOURCES','M5 8V4h14v16H5V8m4 0h6m-6 4h6m-6 4h3']
]
// Six permanent destinations. Deep links and voice commands still address
// a specific scene, independent of the last tab opened in that section.
const sections=[
 nav[0],nav[1],nav.find(r=>r[0]==='voice'),nav.find(r=>r[0]==='decks'),
 ['preferences','设置','Settings','SETTINGS','M4 6H13M17 6H20M4 12H7M11 12H20M4 18H12M16 18H20M17 6a2 2 0 1 1-4 0a2 2 0 1 1 4 0M11 12a2 2 0 1 1-4 0a2 2 0 1 1 4 0M16 18a2 2 0 1 1-4 0a2 2 0 1 1 4 0'],
 ['help','帮助','Help','HELP','M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 17v.2']
]
let rails
function selectSection(id){return rails.render(id)}
let state,zh=true,page=api?.flightReports?'reports':'connect',step=1,topic='start',showing=false,flashTimer
const z=(a,b)=>zh?a:b
function flash(msg,qq=false){
 const target=$('feedback');target.classList.toggle('qq-confirm',qq===true);target.textContent=msg;target.hidden=false;clearTimeout(flashTimer)
 flashTimer=setTimeout(()=>{target.hidden=true},4200)
}
// Stage only navigation events. Live edits, host state updates and tab reselects
// must leave the preview coordinates and the user's focus where they are.
let lastScene,beats=[]
function stageScene(next){
 if(lastScene===next)return
 const forward=nav.findIndex(n=>n[0]===next)>nav.findIndex(n=>n[0]===lastScene)
 lastScene=next
 for(const a of beats)a.cancel()
 beats=[]
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return
 const head=$('headline').closest('.page-head')
 head.dataset.reveal=head.dataset.reveal==='a'?'b':'a'
 const bring=(el,delay,x=0,y=0)=>{
  if(!el||el.hidden||!el.animate)return
  const style=document.documentElement.dataset.skin
  if(style==='glass'){
   const d=forward?1:-1
   beats.push(el.animate([{opacity:.52,transform:'translate3d('+x+'px,'+(y+d*12)+'px,0) scale(.988,.965)'},
    {opacity:1,transform:'translate3d(0,'+(-d*2.5)+'px,0) scale(1.003,1.012)',offset:.61},
    {opacity:1,transform:'translate3d(0,'+(d*.65)+'px,0) scale(.999,.997)',offset:.82},
    {opacity:1,transform:'none'}],{duration:390,delay,easing:'cubic-bezier(.22,.7,.32,1)',fill:'backwards'}));return
  }
  if(style==='briefing'&&el.closest('#connect')&&el.id!=='hero'){
   beats.push(el.animate([{opacity:.44,clipPath:'inset(0 22% 0 0)'},{opacity:1,clipPath:'inset(0 0 0 0)'}],
    {duration:238,easing:'cubic-bezier(.17,.8,.4,1)',delay,fill:'backwards'}));return
  }
  beats.push(el.animate([{opacity:.54,transform:'translate('+x+'px,'+y+'px)'},{opacity:1,transform:'translate(0,0)'}],
   {id:'sl-console-'+next,duration:174,easing:'cubic-bezier(.18,.78,.22,1)',delay,fill:'backwards'}))
 }
 bring($('edition'),0,-4)
 bring($('headline'),14,-7)
 const groups={
  reports:'.fl-actions,.fl-hero,.fl-empty',diagnose:'section',compatibility:'section',
  connect:'#hero,.home-grid>*,.footnote',
  titles:'.title-edit> :not(.canvas-column)',
  displays:'.display-grid>section',
  calibration:'.dt-devices,.dt-console',
  alerts:'.aw-global,#sl-arrivals,#quantum-music,#ship-radio,#fleet-radio,.aw-desc,[data-cue],.aw-footer',
  voice:'#vc-ask,.vc-console,.vc-examples',
  decks:'.dk-bind,.dk-face',
  setup:'.walk-track,.walk-stage',
  guide:'.guide-grid>*',
  credits:'#credit-list>*,.footnote'
 }
 let i=0
 for(const el of $(next).querySelectorAll(groups[next])){
  if(i>8)break
  if(!el.hidden)bring(el,32+Math.min(i++,5)*15,0,forward?5:-5)
 }
}
function navigate(next){
 if(rails)next=rails.ask(next)
 if(next==='connect')requestAnimationFrame(offerEntranceReview)
 if(!nav.some(n=>n[0]===next))return
 if(page==='setup'&&next!=='setup'){
  walkthrough?.leave()
  // Let the connection shortcut focus the passphrase field before offering an update.
  requestAnimationFrame(()=>requestAnimationFrame(()=>up?.consider()))
 }
 if(firstSetup&&page==='voice'&&next!=='voice')requestAnimationFrame(()=>up?.consider())
 if(page==='titles'&&next!=='titles')previewStop(false)
 if(page==='calibration'&&next!=='calibration')calibration?.flush()
 if(page==='alerts'&&next!=='alerts')qtMusic?.leave()
 if(page==='alerts'&&next!=='alerts')radioPanel?.leave()
 if(next==='setup')page==='setup'?walkthrough?.render():walkthrough?.open()
 page=next
 document.querySelectorAll('.scene').forEach(d=>d.hidden=d.id!==page)
 const i=nav.findIndex(n=>n[0]===next)
 const sectionIndex=selectSection(page)
 $('edition').textContent=String(sectionIndex+1).padStart(2,'0')+'    /    '+nav[i][3]
 $('headline').textContent=nav[i][zh?1:2]
 $('top-guide').hidden=page==='guide'
 $('workspace').scrollTop=0
 if(page==='titles')showSample()
 if(page==='displays')void standby?.enter()
 if(page==='alerts')qtMusic?.enter()
 if(page==='alerts')radioPanel?.enter()
 health?.show(page)
 stageScene(page)
 renderReports?.(state?.accepted)
 updateBar?.(state?.accepted&&state?.easonEnabled!==false,state?.easonPlace)
}
let clockInfo,clockBusy=false,paintClocks=()=>{}
api.onClocks?.(s=>{clockInfo=s;paintClocks()})
function showClocks(){
 if(!api.clockLibrary)return
 const panel=document.createElement('section')
 panel.className='site-library clock-library'
 panel.innerHTML='<output aria-live="polite"></output><div class="clock-rows"></div><nav><button type="button" id="sync-clocks"></button>'+link('versecode','VerseTime')+link('clocknyx','Quantum')+'</nav><p class="clock-result"></p>'
 $('topic').querySelector('.condition')?.after(panel)
 const status=panel.querySelector('output'),rows=panel.querySelector('.clock-rows'),button=$('sync-clocks'),note=panel.querySelector('.clock-result')
 function paint(){
  if(!panel.isConnected)return
  const d=clockInfo,busy=clockBusy||!!d?.busy
  button.disabled=busy;button.textContent=busy?z('校对中…','Checking…'):z('立即联网校对','Check online now')
  status.textContent=z('天体时间表　·　按资料同步设置校对','Planetary clocks · Uses reference schedule')
  rows.replaceChildren()
  for(const [key,sys] of [['verse',z('斯坦顿 · 派罗','Stanton · Pyro')],['nyx',z('尼克斯一','Nyx I')]]){
   const t=d?.[key],row=document.createElement('div'),name=document.createElement('strong'),time=document.createElement('span')
   name.textContent=sys+(t?.count?'　'+t.count+z(' 处',' places'):'')
   time.textContent=t?.at?z('上次成功 ','Last checked ')+new Date(t.at).toLocaleString(z('zh-CN','en-GB'),{hour12:false}):z('内置表','Bundled')
   if(t?.state==='failed'||t?.state==='invalid'){
    time.className='clock-warn'
    time.textContent=z('沿用原表 · ','Kept table · ')+time.textContent
   }
   row.append(name,time);rows.append(row)
  }
  note.textContent=busy?z('正在读取公开天体参数与站点坐标。','Checking public rotation data and coordinates.'):!d?z('未能取得校对状态，可重试。','Could not read table status. Retry.'):
   [d.nyx,d.verse].some(t=>t?.state==='failed')?z('部分来源暂时无法校对，已保留可用数据。可随时重试。','Some sources were unavailable. Retained valid data. Retry anytime.'):
   z('仅校对星纬资料，不修改系统时钟。可随时手动校对。','Only the app tables change. Check them manually at any time.')
 }
 paintClocks=paint
 async function read(sync){
  if(clockBusy||sync&&clockInfo?.busy)return
  if(sync)clockBusy=true
  paint()
  try{clockInfo=await api.clockLibrary(sync?'sync':'read')}catch{clockInfo=null}
  finally{if(sync)clockBusy=false;paintClocks()}
 }
 button.onclick=()=>read(true)
 read(false)
}
let libraryRequest
function showLibrary(){
 if(!api.siteLibrary)return
 const element=document.createElement('section')
 element.className='site-library'
 const out=document.createElement('output'),message=document.createElement('p'),note=document.createElement('p'),bar=document.createElement('nav')
 const request=document.createElement('button'),remove=document.createElement('button')
 request.id='sync-sites';remove.id='clear-sites';request.type=remove.type='button'
 note.textContent=z('可选。点击后从原项目读取地点表，从 StarMap.space 读取三大星系的公开地名。只下载参考资料，保存在本机。下次打开星图时两屏同步。','Optional. Download the original title dictionary and public place references from StarMap.space. Data stays on this PC and is shared with paired displays when their maps reopen.')
 bar.append(request,remove);element.append(out,message,bar,note)
 $('topic').querySelector('.condition')?.after(element)
 const render=x=>{
  if(!element.isConnected)return
  request.disabled=remove.disabled=!!libraryRequest||x?.state==='syncing'
  request.textContent=request.disabled?z('正在核对…','Checking…'):z('同步站点资料','Sync sites')
  remove.hidden=!x?.at&&x?.state!=='invalid'
  remove.textContent=z('恢复内置资料','Restore bundled data')
  if(!x){out.textContent=z('暂时无法读取资料。','Reference unavailable.');return}
  const date=x.at?new Date(x.at).toLocaleString(z('zh-CN','en-GB'),{hour12:false}):''
  out.textContent=z('地点标识 '+x.ids+'　·　可检索地名 '+x.labels,x.ids+' location IDs  ·  '+x.labels+' searchable names')
  const caption=({syncing:z('正在下载，成功后会自动保存。','Downloading. The new index will be saved automatically.'),
   fresh:z('15 分钟内已同步，沿用现有资料。','Already synced in the last 15 minutes.'),
   cached:z('已加载本机缓存。','Loaded from this PC.'),
   synced:z('同步成功。下次打开星图时生效。','Saved. Reopen the map to see changes.'),
   cleared:z('已恢复内置资料。','Bundled data restored.'),
   'clear-failed':z('清除失败，资料未变。','Could not remove local data.'),
   invalid:z('本机缓存未通过校验，正在使用内置资料。','Cache rejected. Using bundled data.'),
   unverified:z('上游文件摘要不符，保留原资料。','Source check failed. Kept existing data.'),
   failed:z('暂时无法核对完整数据，已保留上次资料。','Could not verify a complete index. Existing data retained.')})[x.state]
  message.textContent=(caption||z('正在使用内置资料。','Using bundled data.'))+(date?'　'+date:'')
 }
 async function run(action){
  if(libraryRequest||!action){const active=libraryRequest||api.siteLibrary();return render(await active.catch(()=>null))}
  libraryRequest=api.siteLibrary(action)
  request.disabled=remove.disabled=true
  request.textContent=z('正在核对…','Checking…')
  let result=await libraryRequest.catch(()=>null)
  libraryRequest=null;render(result)
  if(result?.state==='cleared'||result?.state==='synced')selectedCard=null
 }
 request.onclick=()=>run('sync')
 remove.onclick=()=>run('clear')
 run()
}
function showTopic(id){
 const item=guide.find(v=>v[0]===id);if(!item)return
 topic=id;const i=zh?1:2
 for(const b of $('topics').children)b.setAttribute('aria-current',String(b.dataset.topic===id))
 $('topic').innerHTML='<small>SL / '+String(guide.indexOf(item)+1).padStart(2,'0')+'</small><h2>'+item[i]+'</h2><div class="condition">'+item[i+2]+'</div>'+[id==='audio'?z('在哪里更换','Find a cue'):z('如何触发与读取','Trigger and data'),z('如何使用','How to use'),z('使用限制','Limitations')].map((heading,j)=>'<div><h3>'+heading+'</h3><p>'+item[i+4+j*2]+'</p></div>').join('')
 if(id==='standby'){
  const link=document.createElement('button')
  link.type='button';link.className='secondary guide-audio';link.dataset.standbyTarget='sl-standby'
  link.textContent=z('副屏与动画 · 待机画面　↗','Displays · Standby screen　↗')
  $('topic').querySelector('.condition').after(link)
 }
 if(id==='voice'){
  const link=document.createElement('button')
  link.type='button';link.className='secondary guide-audio';link.dataset.page='voice'
  if(state.easonEnabled!==false)link.dataset.jump='input'
  link.textContent=z('打开语音控制　↗','Open voice control　↗')
  $('topic').querySelector('.condition').after(link)
 }
 if(id==='audio'||id==='briefings'){
  const link=document.createElement('button')
  link.type='button';link.className='secondary guide-audio';link.dataset.arrivalJump='systemAuto'
  link.textContent=z('音频设置 · 到达介绍自动播放　↗','Audio settings · Arrival autoplay　↗')
  $('topic').querySelector('.condition').after(link)
 }
 if(['start','pairing','network'].includes(id))$('topic').insertAdjacentHTML('beforeend',networkHelp(z))
 if(id==='network')$('topic').querySelector('.lan-help').open=true
 if(id==='geodb')showLibrary()
 if(id==='clocks')showClocks()
 up?.topic(id);$('topic').scrollTop=0
}
function filter(){
 const q=$('filter').value.trim().toLowerCase()
 const list=guide.filter(row=>!q||row.join(' ').toLowerCase().includes(q))
 $('topics').innerHTML=list.map(r=>'<button data-topic="'+r[0]+'"><small>'+String(guide.indexOf(r)+1).padStart(2,'0')+'</small>'+r[zh?1:2]+'</button>').join('')
 up?.marks()
 if(!list.length){$('topic').textContent=z('未找到条目。试试「护盾」或「采矿」。','No results. Try “shield” or “mining”.');return}
 showTopic((list.find(v=>v[0]===topic)||list[0])[0])
}
function notice(){
 const modal=$('welcome')
 if(!showing)return
 const last=state.first?3:2, intro=$('intro')
 if(step===1){
  intro.innerHTML='<p class="sl-device-note"><b>iPhone / iPad</b>　'+z('普通扫码请用电脑麦，可信 HTTPS 网页可在仪表主动启麦。听告警请选「手机仪表盘」，在电脑「设置 → 音频设置」将该项改为「手机」。','Use the PC mic on HTTP. A trusted HTTPS dashboard can also share a mic. To hear alerts, choose Phone dashboard and select Phone in Settings → Audio settings on the PC.')+'</p><p class="sl-device-note"><b>'+z('运行参考','Performance')+'</b>　'+z('更新和回退建议预留 4 GiB 磁盘。测试用 9950X3D、RTX 5090、128 GB 内存，主副屏各 4K，模拟手机 926 × 428，未运行游戏。较低分辨率可能更省资源。分场景数据见「帮助 → 适配情况」。','Allow 4 GiB of disk space for updates and rollback. Tests used a 9950X3D, RTX 5090, 128 GB RAM, two 4K displays and a simulated 926 × 428 phone with the game closed. Lower resolutions may use fewer resources. See Help for results.')+'</p><button class="sl-intro-video" data-open="featureVideo"><span>▶　'+z('星纬功能介绍','Watch the feature tour')+'</span><small>BILIBILI ↗</small></button><small>01　/　CREDITS</small><h2 id="welcome-title">'+z('星纬从哪里来','The projects behind Star Latitude')+'</h2>'+contributors(zh)+scope(zh)+'<details><summary>'+z('全部数据来源、界面参考与贡献者','All data sources, visual references and contributors')+'</summary>'+refs(zh)+'</details>'
 }else if(step===2){
  intro.innerHTML='<small>02　/　LOCAL ACCESS</small><h2 id="welcome-title">'+z('允许访问本机遥测','Allow local telemetry access')+'</h2><p>'+z('开启实测后，星纬通过官方接口读取自己的载具、人物、位置、任务、余额和调试状态，生成地点标题和仪表。不会读取游戏内存、注入程序或自动执行操作。','Live mode reads your vehicle, character, location, contract, wallet and debug fields through the official interface. It never reads game memory, injects code or automates actions.')+'</p><div class="consent">'+[z('游戏口令由 Windows 在本机加密保存。一次连接供标题和仪表使用，可在首页忘记。','Windows encrypts the single passphrase. Clear it under Connect.'),z('仅在你选择手机输出后开启局域网配对。验证设备后预选「始终允许」，点「完成」后才能触控。可选只读或随时撤销。HTTP 与 WebSocket 连接请仅在可信私人网络使用。','Phone output is optional. Verified devices preselect Always. Confirm with Done, select read-only, or revoke at any time. Use local HTTP and WebSocket only on a trusted private network.'),z('实时状态只在本机与已配对设备间传递。矿表与天体校对仅请求公开资料。连接和按键诊断按大小轮换，采矿记录与预设保留至手动删除。','Live data stays on this PC and your paired device. Mining and clock refreshes only request public tables. Diagnostics rotate by size. Mining notes and presets stay until deleted.'),z('需先开启「游戏遥测操作」，再通过点击、按键或语音指令请求游戏操作。我们无法承诺游戏兼容性或账号零风险。你可以直接退出。','Game actions need activation and deliberate input. Compatibility and account safety cannot be guaranteed. You can quit now.')].map((line,j)=>'<p><b>0'+(j+1)+'</b>'+line+'</p>').join('')+'</div>'+link('sdklic',z('官方开发者条款','Developer terms'))+link('report',z('隐私与支持','Privacy and support'))+'<button class="ref" id="decline">'+z('不同意，退出','Decline and quit')+'</button>'
  if(state.first){
   const note=document.createElement('div')
   note.className='sl-first-game'
   note.textContent=z('下一步会带你找到游戏的通讯选项。「本地服务访问」选「仅本机」，游戏遥测、游戏遥测操作、游戏遥测调试信息都选「是」，再复制访问口令。','Next, open the game’s Comms tab. Choose Local Only. Set Game Telemetry, Game Telemetry Actions and Game Telemetry Debug Info to Yes, then copy the passphrase.')
   const audio=document.createElement('p')
   audio.textContent=z('新安装时内置声音默认开启，告警和欢迎语从电脑播放。「音频设置 → 声音总开关」可静音所有设备。也能在各分类单独关掉提示，或在页顶关闭任务简报和舰船导览语音。语音控制默认关闭。','Built-in audio starts on, with alerts and greetings on PC. Audio settings → Master audio mutes every display. Switch off cues in their categories, or mission and tour voices at the top. Voice control starts off.')
   const standbyNote=document.createElement('p')
   standbyNote.textContent=z('待机性能监测默认关闭。想在手机和副屏上看电脑负载，可到「设置 → 副屏与动画 → 待机画面」开启。自选背景默认仅电脑副屏可见。','PC monitoring is off by default. To show PC readings on standby, go to Settings → Displays → Standby screen. Local backgrounds stay on the PC unless you share them.')
   intro.querySelector('.consent').before(note,audio,standbyNote)
  }
  $('decline').onclick=()=>api.quit()
 }else{
  const phrase=z('本软件完全免费','This software is free')
  intro.innerHTML='<small>03　/　FREE ACCESS</small><h2 id="welcome-title">'+z('本软件完全免费','This software is free')+'</h2><p>'+z('星纬免费提供并公开源码，全部功能都不收费。没有激活费、付费版、订阅或付费解锁。','Star Latitude is free with publicly available source. There are no fees, subscriptions, paid editions or activation keys.')+'</p><p>'+z('如有人以星纬名义收费，请保留记录，通过下方入口私信维护者鸽up。请遮住个人信息和支付凭据。','If you see a paid offer, privately report it to the maintainer on Bilibili. Redact personal and payment information first.')+'</p>'+link('home',z('鸽up · B 站主页','Bilibili profile'))+link('report',z('私信举报收费','Report a fee privately'))+'<div class="phrase"><label for="answer">'+z('首次使用，请在下方输入','For first use, enter the following')+'</label><strong>'+phrase+'</strong><input maxlength="64" id="answer" autocomplete="off" spellcheck="false" placeholder="'+z('输入上方这一句话','Type the sentence above')+'"><small id="answer-note">'+z('只在本机核对，无需输入任何账号或密码。','Checked on this PC. No account or password required.')+'</small></div>'
  $('answer').oninput=()=>{$('accept').disabled=$('answer').value.trim()!==phrase}
  $('answer').onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'&&!$('accept').disabled)$('accept').click()}
 }
 intro.scrollTop=0
 $('stepcount').textContent='0'+step+'　/　0'+last
 $('back').hidden=step===1
 $('back').textContent=z('上一步','Back')
 $('accept').disabled=step===3
 $('accept').textContent=step===1?z('已知晓，下一步','Acknowledge and continue'):step===2?z('允许','Allow'):z('进入星纬','Enter Star Latitude')
 if(!modal.open)modal.showModal()
 if(step===3)$('answer').focus();else $('accept').focus({preventScroll:true})
}
function showAndroidUpdate(report){
 if(!apkTip)return
 $('apk-number').textContent=apkTip.versionName
 $('apk-release').hidden=report?.androidCode>=apkTip.versionCode
}
// This sample runs on an isolated clock and never opens the in-game overlay.
let introShown=false,trialStyle='cinematic'
function entranceTrial(){
 const dialog=$('motion-trial'),box=dialog.querySelector('.location-group'),frame=$('trial-frame')
 function run(){
  if(!dialog.open)return
  const opts={...state,titleStyle:trialStyle,titleTiming:'short',motionB:'new',motionC:'new',titleX:7,titleY:50,titleWidth:85,titleSide:'left',detailScale:100,customPlacement:false}
  const card={title:state.mode==='en'?'Orison':'奥里森',subtitle:state.mode==='both'?'ORISON':'',maker:'RSI',time:'17:42',body:state.mode==='en'?'Crusader':'十字军'}
  box.classList.remove('entering')
  box.querySelector('.location-main').textContent=card.title
  box.querySelector('.location-sub').textContent=card.subtitle
  TitleFace.apply(box,card,opts)
  LatitudeLayout.place(box,opts,frame.clientWidth,frame.clientHeight)
  TitleMotion.play(box,opts)
  for(const b of dialog.querySelectorAll('[data-trial]'))b.setAttribute('aria-pressed',String(b.dataset.trial===trialStyle))
 }
 for(const b of dialog.querySelectorAll('[data-trial]'))b.onclick=()=>{trialStyle=b.dataset.trial;run()}
 $('motion-watch').onclick=()=>{dialog.showModal();document.fonts.ready.then(run)}
 $('motion-keep').onclick=()=>{$('motion-offer').hidden=true}
 $('trial-close').onclick=()=>dialog.close()
 $('trial-replay').onclick=run
 $('trial-use').onclick=()=>{prefs.change('entranceChoice','both');dialog.close();$('motion-offer').hidden=true}
 window.addEventListener('resize',run)
}
function offerEntranceReview(){
 if(introShown||!state?.accepted||state.first||!state.offerEntrances||page!=='connect'||$('welcome').open||document.hidden)return
 introShown=true;$('motion-offer').hidden=false
 prefs.change('entranceChoice','seen')
}
function onNotice(){
 $('titlesEnabled').addEventListener('change',()=>prefs.change('titlesEnabled',$('titlesEnabled').selected))
 entranceTrial()
 document.addEventListener('visibilitychange',offerEntranceReview)
 $('welcome').addEventListener('close',offerEntranceReview)
 $('welcome').oncancel=e=>{if(!state.accepted)e.preventDefault();else showing=false}
 $('bulletin').onclick=()=>{step=1;showing=true;notice()}
 $('back').onclick=()=>{step=Math.max(1,step-1);notice()}
 $('accept').onclick=async()=>{
  if(step===1||step===2&&state.first){step++;notice();return}
  $('accept').disabled=true
  const firstRun=!!state.first
  const ok=await api.proceed($('answer')?.value||'')
  if(ok){showing=false;$('welcome').close();$('intro').replaceChildren()
    if(firstRun){firstSetup=true;navigate('setup');walkthrough.offerVoice()}
    const note=await api.companionUpdate?.().catch(()=>null)
    if(note&&!firstRun){apkTip=note;showAndroidUpdate()}
   }
  else {const el=$('answer-note')||$('stepcount');el.textContent=z('无法保存，请重试','Unable to save. Retry.');$('accept').disabled=false}
 }
}
let editionDraft='',lastEdition='',greetingDraft=false,greetingRead=''
function instrumentSettings(){
 for(const b of $('pilotControls').querySelectorAll('[data-pilot]'))b.setAttribute('aria-pressed',String((state.pilotControls||'classic')===b.dataset.pilot))
 const curr=state.instruments||'plus'
 if(lastEdition!==curr){editionDraft=curr;lastEdition=curr}
 for(const b of $('panelEdition').querySelectorAll('[data-set]'))b.setAttribute('aria-pressed',String(editionDraft===b.dataset.set))
 $('editionUse').disabled=curr===editionDraft
 $('editionSummary').textContent=(curr==='simple'?z('当前使用简洁版','Using Simple'):z('当前使用增强版','Using Enhanced'))+(curr!==editionDraft?z('　·　选择尚未应用',' · Pending change'):'')
 if(!greetingDraft&&greetingRead!==JSON.stringify([state.greeting,zh])){
  greetingRead=JSON.stringify([state.greeting,zh])
  $('helloName').value=state.greeting?.nickname||''
  $('helloLines').value=(state.greeting?.lines||[]).join('\n')
  $('helloMode').value=state.greeting?.mode||'off'
 }
 const preview=$('helloSeat'),seat=preview.value||'pilot'
 const roles={pilot:z('驾驶员','Pilot'),gunner:z('炮手','Gunner'),captain:z('舰长','Captain'),engineer:z('工程师','Engineer'),torpedo:z('鱼雷操控员','Torpedo Officer')}
 if(preview.dataset.locale!==state.ui){
  preview.replaceChildren(...Object.entries(roles).map(([k,v])=>new Option(v,k)))
  preview.value=seat;preview.dataset.locale=state.ui
 }
 const value=helloDraft()
 $('helloName').placeholder=z('自填昵称，最多 18 字，可留空','Nickname, up to 18 characters')
 $('helloLines').placeholder=z('欢迎回家，{昵称}。\n{昵称}{席位}，准备就绪。','Welcome home, {nickname}.\nReady, {role} {nickname}.')
 $('helloDetails').hidden=value.mode==='off'
 $('helloLines').hidden=value.mode!=='custom'
 $('helloHint').textContent=value.mode==='custom'?z('每行一句，最多 8 句，每句 40 字。随机播放一句，可用 {昵称} 和 {席位}。','One per line, up to 8 × 40 characters. Use {nickname} and {role}.'):z('根据识别到的席位称呼你。未识别时只用昵称。','Uses your seat when known, otherwise just your nickname.')
 $('helloSample').textContent=CrewStation.welcome(value,seat,!zh,1)
 $('helloInfo').textContent=state.boot===0?z('登舰动画已关闭','Ship startup is disabled'):z('只使用你填写的昵称，显示在已配对的仪表上。','Only your entered nickname is shown on linked instruments.')
 $('helloSave').disabled=!greetingDraft
}
function helloDraft(){
 return {mode:$('helloMode').value,nickname:$('helloName').value.trim(),lines:$('helloLines').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)}
}
function setupEditions(){
 for(const b of $('panelEdition').querySelectorAll('[data-set]'))b.onclick=()=>{editionDraft=b.dataset.set;instrumentSettings()}
 for(const b of $('pilotControls').querySelectorAll('[data-pilot]'))b.onclick=()=>prefs.change('pilotControls',b.dataset.pilot)
 $('editionUse').onclick=()=>prefs.change('instruments',editionDraft)
 $('editionTry').onclick=async()=>{if(!(await api.panels('demo')))flash(z('需要完整版的仪表模块','The full instruments module is required'))}
 for(const id of ['helloMode','helloName','helloLines'])$(id).oninput=()=>{greetingDraft=true;instrumentSettings()}
 $('helloSeat').onchange=instrumentSettings
 $('helloSave').onclick=()=>{
  const a=helloDraft()
  if(Array.from(a.nickname).length>18||a.lines.length>8||a.lines.some(x=>Array.from(x).length>40))return flash(z('昵称最多 18 字。欢迎语最多 8 句，每句 40 字。','18 character nickname, 8 greetings of up to 40 characters each.'))
  if(a.mode==='custom'&&!a.lines.length)return flash(z('请写下至少一句欢迎语。','Enter a greeting first.'))
  greetingDraft=false;greetingRead='';prefs.change('greeting',a)
 }
}
function bootControls(){
 instrumentSettings()
 for(const [id,k] of [['screenPage','desktopPage'],['phonePage','phonePage']]){
  const pinned=state[k]||'auto'
  for(const b of $(id).querySelectorAll('[data-pin]'))b.setAttribute('aria-pressed',String(pinned===b.dataset.pin))
  $(id+'State').textContent=pinned==='auto'?z('跟随飞行状态','Follows flight mode'):z('常驻 · ','Pinned · ')+$(id).querySelector('[aria-pressed=true]')?.textContent
 }
 $('idleNews').selected=state.idleNews!==false
 $('idleNews').ariaLabel=z('待机官网简讯','Standby news')
 $('originBoot').selected=state.originBoot==='carry'
 $('originBoot').ariaLabel=z('起源跃动新版登舰动画','New Origin boarding effect')
 $('captainTour').selected=state.captainTour===true
 $('captainTour').ariaLabel=z('舰长逐层导览','Captain deck tour')
 $('tourVoice').selected=state.tourVoice!==false
 $('tourVoice').ariaLabel=z('导览语音','Tour narration')
 $('tourCaptions').selected=state.tourCaptions!==false
 $('tourCaptions').ariaLabel=z('导览双语字幕','Bilingual tour captions')
 $('pilotTour').selected=state.pilotTour!==false
 $('pilotTour').ariaLabel=z('驾驶员逐层导览','Pilot deck tour')
 $('phoneBriefings').selected=state.phoneBriefings===true
 $('phoneBriefings').ariaLabel=z('允许手机自动播放舰船导览、任务简报和地点介绍','Autoplay ship tours, mission briefings and location guides on mobile')
 arrivalPanel(state,z,(key,value)=>prefs.change(key,value))
 $('missionBriefings').selected=state.missionBriefings!==false
 $('missionBriefings').ariaLabel=z('接取任务后简报','Contract briefings')
 $('qvTrigger').value=state.qvTrigger||'contract'
 $('screenShift').selected=state.pixelShift!==false
 $('screenShift').ariaLabel=z('OLED 像素微移','OLED pixel shift')
 window.LatitudeShift.enable(state.pixelShift!==false)
 const v=state.boot
 const enabled=v!==0
 $('enableBoot').selected=enabled
 $('enableBoot').ariaLabel=z('播放登舰动画','Play ship animation')
 if(enabled)previousBoot=v
 $('quickTiming').disabled=!enabled
 $('quickTiming').value=!enabled?'-1':customBoot||v>0&&v!==3&&v!==5?'99':String(v)
 $('quickSec').hidden=!enabled||$('quickTiming').value!=='99'
 if(document.activeElement!==$('quickSec'))$('quickSec').value=String(v>0?v:6)
 const vals=[[-1,z('按舰型与尺寸自动','Ship and size preset')],[0,z('关闭动画','Off')],[3,'3 s'],[5,'5 s'],[99,z('自定义','Custom')]]
 const custom=customBoot||v>0&&![3,5].includes(v)
 $('bootSelect').innerHTML=vals.map(([n,label])=>'<button data-boot="'+n+'" aria-pressed="'+String(n===(custom?99:v))+'">'+label+'</button>').join('')
 $('bootFine').hidden=!custom
 $('seconds').value=v>0?v:6;$('sec').textContent=$('seconds').value+' s'
 $('bootNote').textContent=v===-1?z('专属预设优先。其他舰船按机库级别和舰体长度确定时长，资料缺失时参考舰体尺寸。再次登上同型船时，相邻两次时长相差最多 2 秒。','Other ships use pad class and length, then hull size. Successive starts of the same model vary by at most 2 s.'):v===0?z('不播放动画，直接显示仪表。','Skip the animation and show instruments immediately.'):z('所有舰型固定为 '+v+' 秒。点画面或按 Esc 填满读条，保留收尾。','All ships use '+v+' s. Tap or press Esc to play the outro early.')
  $('pairHelp').textContent=z('游戏遥测、游戏遥测操作、游戏遥测调试信息都选「是」。操作只响应你的指令。新设备验证后预选「始终允许」，点「完成」授权。可选只读、仅本次或 30 天，每台设备可单独撤销。','Set Game Telemetry, Game Telemetry Actions and Game Telemetry Debug Info to Yes. Actions require your input. Verified devices default to Always. Click Done to grant access or choose Read only, Once or 30 days. Revoke access per device.')
 $('ranges').innerHTML=[['极光','Aurora',3,4],['北极星 / 海盗船','Polaris / Corsair',4,5],['守护者 MX','Guardian MX',4.58,4.58],['起源 600i','Origin 600i',4.5,5.5],['伊德里斯 / 890','Idris / 890',6,8],['标枪','Javelin',8,10],['奥丁','Odin',10,15]].map(([a,b,l,h])=>'<div><span>'+z(a,b)+'</span><div><i style="width:'+h/15*100+'%;--low:'+l/h*100+'%"></i></div><b>'+l+(l===h?'':'–'+h)+' s</b></div>').join('')
}
let customBoot=false,previousBoot=-1
function orbit(){
 const svg=document.querySelector('.planet')
 const track=Array.from({length:72},(_,i)=>'<path d="M270 6v'+(i%6===0?11:4)+'" transform="rotate('+i*5+' 270 148)"/>').join('')
 const parallels=Array.from({length:15},(_,i)=>{const h=(i-7)*13,x=Math.sqrt(103*103-h*h);return '<path d="M'+(270-x)+' '+(148+h)+'q'+x+' '+(18-h*.16)+' '+x*2+' 0"/>'}).join('')
 const meridians=[15,38,61,81,96].map(r=>'<ellipse cx="270" cy="148" rx="'+r+'" ry="103"/>').join('')
 svg.innerHTML='<defs><radialGradient id="orb" cx=".26" cy=".18" r=".78"><stop stop-color="#327480"/><stop offset=".46" stop-color="#123746"/><stop offset="1" stop-color="#081d2a"/></radialGradient><linearGradient id="line" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#9ff4f5"/><stop offset=".95" stop-color="#3a8092" stop-opacity=".12"/></linearGradient></defs><g fill="none" stroke="#508898" stroke-opacity=".57" stroke-width=".8"><path d="M-15 148H565M270 0V280" stroke-dasharray="1 5"/><circle cx="270" cy="148" r="130"/>'+track+'<ellipse cx="270" cy="148" rx="220" ry="56" transform="rotate(-19 270 148)"/><ellipse cx="270" cy="148" rx="183" ry="63" transform="rotate(24 270 148)" stroke-dasharray="3 4"/><g transform="rotate(17 270 148)" stroke="url(#line)" stroke-width=".8" stroke-opacity=".62"><circle cx="270" cy="148" r="103" stroke-opacity=".95" fill="url(#orb)"/>'+meridians+parallels+'</g><path d="M62 222C89 265 463 166 480 66" stroke="#9bdedc" stroke-opacity=".78" stroke-width="1.2"/><circle cx="398" cy="141" r="11" stroke="#fbaf78" stroke-opacity=".65"/><circle cx="398" cy="141" r="4.5" fill="#ffd096" stroke="#ffc893"/><path d="M407 135L432 110H489M130 186H99L80 204" stroke="#98cbc9"/><path d="M135 112h12m-6-6v12M418 206h12m-6-6v12"/></g><g font-family="Consolas" font-size="10" fill="#badee1" letter-spacing="1"><text x="434" y="103">SL / 01</text><text x="40" y="182">STANTON</text><text x="393" y="13">+</text></g>'
}
let geometry,drag,latest,previewPartner
function position(opts=state){
 if(!state||page!=='titles'||$('sample').clientWidth===0)return
 const sample=$('sample'),box=$('sampleTitle')
 const custom=opts.customPlacement??state.custom.includes(state.titleStyle)
 geometry=LatitudeLayout.place(box,{...opts,customPlacement:custom},sample.clientWidth,sample.clientHeight,previewPartner)
 if(!geometry)return
 const {x,y,w,h,width,height}=geometry
 sample.dataset.snapX=String(Math.abs(x+w/2-width/2)<.6)
 sample.dataset.snapY=String(Math.abs(y+h/2-height/2)<.6)
 $('grip').style.left=Math.max(0,Math.min(width-26,x+w-8))+'px';$('grip').style.top=Math.max(0,Math.min(height-26,y+h-8))+'px'
 $('layout-size').textContent=opts.titleWidth+'%  ·  X '+opts.titleX+'  Y '+opts.titleY
}
function sizeEditor(){
 if(!state||page!=='titles')return
 const {w,h,dpr}=state.display
 const screen=$('sample'),bed=screen.parentNode,ratio=w/h
 const width=Math.floor(Math.min(bed.clientWidth,bed.clientHeight*ratio))
 screen.style.width=width+'px';screen.style.height=Math.floor(width/ratio)+'px'
 $('display-size').textContent=Math.round(w*dpr)+' × '+Math.round(h*dpr)+'   /   '+Math.round(dpr*100)+'% DPI'
 screen.dataset.editing='true'
 $('grip').hidden=false
 $('editTip').textContent=z('拖动吸附中心线 · Alt 微调 · 拖右下角缩放','Snap to guides · Alt for free movement · Drag corner to resize')
 $('editLayout').textContent=activePreview==='gate'?z('返回地点预览','Back to location'):z('预览出星门双字卡　▶','Preview jump arrival　▶')
 $('grip').ariaLabel=z('等比缩放','Resize proportionally')
 position()
}
// A preview owns one timeline. Background telemetry can update the console
// without re-rendering its text or starting a new clock halfway through a cut.
let selectedCard=null,previewId=0,activePreview='',previewFrame=0
function drawPreview(card,partner=null){
 const box=$('sampleTitle')
 previewPartner=partner
 $('primary').textContent=card.title
 $('secondary').textContent=card.subtitle||''
 TitleFace.apply(box,card,state)
 sizeEditor()
}
function previewStop(restore=true){
 ++previewId
 cancelAnimationFrame(previewFrame)
 const box=$('sampleTitle')
 box.classList.remove('entering')
 Object.assign(box.style,{visibility:'',transform:'',opacity:''})
 $('sample').dataset.playing='false'
 delete $('sample').dataset.stage
 activePreview='';previewPartner=null
 if(restore&&selectedCard)drawPreview(selectedCard,selectedCard.nextCard)
 else sizeEditor()
}
async function requestPreview(which,play=true){
 previewStop(false)
 const id=previewId,box=$('sampleTitle'),sample=$('sample')
 try{
  const card=which==='same'&&selectedCard?selectedCard:await api.titlePreview(which)
  if(id!==previewId||page!=='titles')return
  if(!card?.title)throw Error('catalog')
  if(which!=='gate')selectedCard=card
  if(!play){drawPreview(card,card.nextCard);return}
  const opts={...state},schedule=TitleMotion.schedule(opts)
  activePreview=which;sample.dataset.playing='true'
  box.style.visibility='hidden'
  drawPreview(card,card.nextCard)
  await document.fonts.ready
  if(id!==previewId)return
  sizeEditor()
  const next=card.nextCard
  const zoom=opts.quantumZoom&&opts.titleStyle==='original'&&which!=='gate'
  const frame=cb=>{previewFrame=requestAnimationFrame(now=>{if(id===previewId)cb(now)})}
  const stage=value=>{sample.dataset.stage=value}
  const presentCard=second=>{
   if(id!==previewId)return
   if(second)drawPreview(next,card)
   Object.assign(box.style,{visibility:'visible',transform:'',opacity:''})
   TitleMotion.play(box,opts)
   if(opts.audioEnabled!==false&&opts.sound&&opts.volume&&(!second||schedule.enter))Promise.resolve(prefs.previewSound?.()).catch(()=>{})
   const envelope=box.getAnimations().find(a=>a.animationName==='cardEnvelope')
   const start=performance.now()
   const tick=now=>{
    const elapsed=envelope?.currentTime??(now-start)
    if(elapsed+0.01<schedule.total*1000){
     stage(elapsed<schedule.enter*1000?'entry':elapsed<(schedule.enter+schedule.hold)*1000?'hold':'exit')
     frame(tick);return
    }
    if(!second&&next){presentCard(true);return}
    // Let the final frame cut to the empty background before restoring the handles.
    box.style.visibility='hidden';stage('ended')
    const settle=t=>t-now<320?frame(settle):previewStop()
    frame(settle)
   }
   stage(schedule.enter?'entry':'hold');frame(tick)
  }
  if(!zoom){presentCard(false);return}
  stage('zoom')
  let start
  const ramp=now=>{
   start??=now
   const p=(now-start)/TitleMotion.RAMP_MS
   if(p>=1){presentCard(false);return}
   const v=TitleMotion.zoom(p)
   Object.assign(box.style,{transform:'scale('+v.scale+')',opacity:String(v.opacity),visibility:'visible'})
   frame(ramp)
  }
  frame(ramp)
 }catch{
  if(id!==previewId)return
  previewStop();flash(z('地点预览暂不可用，请刷新地点库后重试。','Location preview unavailable. Refresh the place library and retry.'))
 }
}
function showSample(){
 if(!state||page!=='titles'||activePreview)return
 if(selectedCard)drawPreview(selectedCard,selectedCard.nextCard)
 else void requestPreview('same',false)
}
function playGate(){
 if(activePreview==='gate')previewStop()
 else void requestPreview('gate')
}
function editor(){
 new ResizeObserver(()=>sizeEditor()).observe($('sample').parentElement)
 document.fonts.ready.then(sizeEditor)
 $('editLayout').onclick=playGate
 for(const b of $('title-side').querySelectorAll('button'))b.onclick=()=>{previewStop();prefs.change('titleSide',b.dataset.side)}
 $('title-version').onclick=e=>{
  const value=e.target.closest('button[data-motion]')?.dataset.motion
  if(!value||!['cinematic','military'].includes(state?.titleStyle))return
  const key=state.titleStyle==='cinematic'?'motionB':'motionC'
  if((state[key]||'classic')===value){void requestPreview('same');return}
  previewStop(false);prefs.change(key,value)
 }
 $('auto').onclick=()=>{previewStop();prefs.change('automatic',true)}
 for(const k of ['titleWidth','titleX','titleY','detailScale'])$(k).addEventListener('input',()=>{
  const dScale=k==='titleWidth'&&state.titleStyle==='engineering'
  position({...state,[k]:Number($(k).value),customPlacement:dScale?state.custom.includes('engineering'):true})
 })
 const sample=$('sample')
 sample.onpointerdown=e=>{
  if(!geometry||!e.isPrimary||e.button!==0||!e.target.closest('#grip,#sampleTitle'))return
  previewStop()
  const g=geometry
  drag={...g,startX:e.clientX,startY:e.clientY,size:!!e.target.closest('#grip'),id:e.pointerId,scale:state.titleWidth}
  latest=null;sample.dataset.dragging='true'
  sample.setPointerCapture(e.pointerId);e.preventDefault()
 }
 sample.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const d=drag,dx=e.clientX-d.startX,dy=e.clientY-d.startY
  const pc=(v,max)=>Math.round(LatitudeLayout.clamp(100*v/Math.max(1,max),0,100))
  const next={detailScale:state.detailScale,titleX:pc(d.x+dx,d.dx),titleY:pc(d.y+dy,d.dy),titleWidth:d.scale}
  if(d.size){
   next.titleWidth=Math.round(LatitudeLayout.clamp(d.scale*(1+(dx*d.w+dy*d.h)/Math.max(1,d.w*d.w+d.h*d.h)),20,$('titleWidth').max))
   position({...state,...next,customPlacement:true})
   next.titleX=pc(d.x,geometry.dx);next.titleY=pc(d.y,geometry.dy)
  }
  // Work in preview pixels, snapping each axis independently, with a small release margin.
  for(const axis of ['X','Y']){
   const horizontal=axis==='X',span=horizontal?geometry.dx:geometry.dy
   const start=horizontal?d.x:d.y,offset=horizontal?dx:dy
   const distance=Math.abs(start+(d.size?0:offset)-span/2)
   const radius=Math.min(9,Math.max(4,(horizontal?geometry.width:geometry.height)*.014))
   const held='snap'+axis
   d[held]=!e.altKey&&distance<=(d[held]?radius*1.65:radius)
   if(d[held])next['title'+axis]=50
  }
  latest=next
  position({...state,...next,customPlacement:true})
  for(const key of Object.keys(next)){$(key).value=next[key];$(key+'Value').value=next[key]+'%'}
 }
 sample.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return
  drag=null;sample.dataset.dragging='false';if(sample.hasPointerCapture(e.pointerId))sample.releasePointerCapture(e.pointerId)
  if(latest)prefs.change('layout',latest)
 }
 sample.onpointercancel=()=>{drag=null;latest=null;sample.dataset.dragging='false';sizeEditor()}
 $('replayPreview').onclick=()=>requestPreview('random')
 $('preview-again').onclick=()=>requestPreview('same')
 $('grip').onkeydown=e=>{
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault();previewStop()
  prefs.change('titleWidth',LatitudeLayout.clamp(state.titleWidth+(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1)*(e.shiftKey?5:1),20,$('titleWidth').max))
 }
}
// Keep a single button and keyboard target. Glass motion follows the displayed
// state, as in Qyin24's track.js. Only the panel host can commit that state.
let panelTask=null,outputRevision=0
function showOutputMode(){
 const glass=document.documentElement.dataset.skin==='glass'
 for(const row of document.querySelectorAll('.outputs .device-row')){
  const el=row.querySelector('.device'),status=row.querySelector('small')
  if(!el.querySelector('.sl-switch')){
   const track=document.createElement('b');track.className='sl-switch'
   track.setAttribute('aria-hidden','true');track.append(document.createElement('em'));el.append(track)
  }
  const on=row.dataset.active==='true',busy=panelTask?.row===row
  if(glass){
   el.setAttribute('role','switch')
   el.setAttribute('aria-checked',String(on))
   el.setAttribute('aria-busy',String(busy))
   el.setAttribute('aria-disabled',String(!!panelTask||!row.hasAttribute('data-active')))
   status.hidden=!(row.dataset.for==='phone'&&on||row.dataset.partial==='true')
  }else{
   for(const k of ['role','aria-checked','aria-busy','aria-disabled'])el.removeAttribute(k)
   status.hidden=false
  }
 }
}
function finishPanelTask(task){
 if(!task||task!==panelTask)return
 clearTimeout(task.timer);panelTask=null;showOutputMode()
}
async function performOutputSwitch(el){
 if(panelTask||el.getAttribute('aria-disabled')==='true')return
 const row=el.closest('.device-row'),open=row.dataset.active!=='true'
 if(!row.hasAttribute('data-active'))return
 const cmd=open?el.dataset.launch:row.querySelector('.stop-device').dataset.launch
 const task={row,open};panelTask=task;outputRevision++;showOutputMode()
 const fail=()=>{
  if(panelTask!==task)return
  finishPanelTask(task)
  flash(z('设备尚未确认切换，请检查仪表或托盘。','No confirmation. Check the display or tray.'))
  refreshOutputs()
 }
 task.timer=setTimeout(fail,6500)
 try{
  if(!(await api.panels(cmd))){fail();return}
  if(task!==panelTask)return
  for(const ms of [0,360,790,1490,2580,4150,5900])setTimeout(()=>{if(panelTask===task)refreshOutputs()},ms)
 }catch{fail()}
}
let checking=false
async function refreshOutputs(){
 if(checking||!state?.accepted||document.hidden)return
 checking=true
 try{
  const before=outputRevision,report=await api.outputs()
  if(!report||before!==outputRevision)return
  walkthrough?.status(report)
  health?.status(report)
  showAndroidUpdate(report)
  const {right,phone,paired,link,live}=report
  for(const [key,open] of Object.entries({right,phone,dual:right&&phone})){
   const row=document.querySelector('.device-row[data-for="'+key+'"]')
   if(!row)continue
   row.dataset.active=String(!!open)
   row.dataset.partial=String(key==='dual'&&!!phone!==!!right)
   if(panelTask?.row===row&&panelTask.open===!!open)finishPanelTask(panelTask)
   row.querySelector('.stop-device').disabled=key==='dual'?!(phone||right):!open
   const msg=row.querySelector('small')
   const pairedMode=report.units?.includes('desktop')?z('副屏布局','Panel layout'):report.units?.includes('phone')?z('手机仪表盘','Dashboard'):z('已配对','Paired')
   const enabled=key==='phone'?(report.devices===2?z('2 台在线','2 online'):paired?pairedMode:report.autoConnect?z('等待重连','Reconnecting'):z('待扫码','Scan QR')):z('已开启','On')
   const content=open?enabled:(key==='dual'&&(phone||right)?z('单屏','One on'):z('已关闭','Off'))
   if(msg.textContent!==content)msg.textContent=content
  }
  showOutputMode()
  $('manage-pair').hidden=!phone
  const on=right||phone
  const needs=on&&(link==='waiting_auth'||link==='auth_error')
  const info=$('panel-link')
  info.dataset.warn=String(needs)
  info.textContent=needs?(link==='waiting_auth'?z('请在首页连接','Connect here'):z('请核对口令','Check passphrase')):
    !on?'':link==='demo'?z('离线演示','Demo'):live?z('遥测已到达','Receiving data'):z('等待遥测','Waiting for data')
  const configure=document.querySelector('.outputs [data-launch="configure"]')
  configure.dataset.warn=String(needs)
  const films=$('film-link'),[reason,infoText,dest]=arrivalHint(state,report,z)
  films.hidden=needs||!on
  const filmLabel=z('到达介绍','Arrivals')+' · '+reason+' ↗'
  if(films.textContent!==filmLabel)films.textContent=filmLabel
  films.title=infoText;films.dataset.arrivalJump=dest||'systemAuto'
 }catch{}finally{checking=false}
}
function wireReports(){
 const dlg=$('support'),status=$('report-state'),preview=$('report-text'),result=$('exportResult'),agree=$('agree-report')
 const editor=deviceFields($,api,z)
 let current=null,serial=0,captured=0
 const stateName=key=>({
  excluded:z('未选游戏记录','Game log excluded'),missing:z('未找到 Game.log，可手选','Game.log not found. Choose a file.'),
  unknown:z('没有可识别的游戏事件','No recognized game events'),unavailable:z('游戏日志暂不可读','Game log unavailable'),ready:z('游戏事件已提取','Game events ready')
 })[key]||''
 function sync(){
  $('compose-report').disabled=!agree.checked||!current
  $('export').disabled=!current
  agree.disabled=!current
 }
 async function refresh(choose=false){
  const ticket=++serial
  if(choose)$('with-game').checked=true
  const revision=editor.revision()
  $('report-source').hidden=true;$('report-source').firstElementChild.textContent=''
  current=null;agree.checked=false;sync();preview.textContent='';result.textContent=''
  status.textContent=z('正在本机整理记录…','Preparing diagnostics locally…')
  const msg=await api.reportPreview(choose==='rescan'?'rescan':choose?'choose':$('with-game').checked?'auto':'off',editor.read()).catch(()=>null)
  if(ticket!==serial||!dlg.open)return
  if(!msg){status.textContent=z('本机整理失败，请刷新或取消勾选游戏日志。','Could not prepare the report. Retry or exclude the game log.');return}
  current=msg.id;captured=revision
  $('report-source').hidden=!$('with-game').checked
  const origin=msg.origin
  $('report-source').firstElementChild.textContent=origin?.modifiedUTC?[origin.manual?z('手动选择','Selected file'):z('自动识别','Detected'),origin.channel,'Game.log',new Date(origin.modifiedUTC).toLocaleString(zh?'zh-CN':'en-US')].filter(Boolean).join(' · '):''
  status.textContent=[stateName(msg.game),msg.prior?z('来自更早的游戏会话','From an earlier game session'):'',msg.truncated?z('节选','Partial'):'',z('星纬 ','App ')+msg.entries,z('仪表 ','Display ')+msg.events].filter(Boolean).join('　·　')
  preview.textContent=msg.title+'\n\n'+msg.body;preview.scrollTop=0;sync()
 }
 $('submit').onclick=()=>{editor.reset();dlg.showModal();refresh()}
 $('find-again').onclick=()=>refresh('rescan')
 $('closeSupport').onclick=()=>dlg.close()
 dlg.onclose=()=>{serial++;editor.reset();current=null;preview.textContent='';agree.checked=false;void api.discardReport?.()}
 agree.onchange=sync
 $('choose-game').onclick=()=>refresh(true)
 $('with-game').onchange=$('new-report').onclick=()=>refresh()
 $('compose-report').onclick=async()=>{
  if(!agree.checked||!current)return
  $('compose-report').disabled=true
  const ok=await api.composeIssue(current,agree.checked).catch(()=>false)
  result.textContent=ok?z('已请求打开浏览器。草稿需在 GitHub 确认，未发送 ZIP。','Review and submit the draft in your browser. No ZIP is sent.'):z('未能打开草稿，请刷新后重试。','Could not open a draft. Refresh and retry.')
  agree.checked=false;sync()
 }
 $('export').onclick=async()=>{
  if(!current)return
  $('export').disabled=true
  if(editor.waiting()){result.textContent=z('请先等待配置读取结束或点清空本页取消。','Finish reading device details or clear the tab to cancel.');sync();return}
  if(editor.revision()!==captured)await refresh()
  if(!current||!dlg.open||editor.revision()!==captured)return
  $('export').disabled=true
  const reply=await api.support(current).catch(()=>'error')
  result.textContent=reply==='saved'?z('已在本机保存，没有发送。','Saved locally. Nothing was sent.'):reply==='error'?z('写入失败，请换一个文件夹。','Save failed. Try another folder.'):reply==='expired'?z('预览已过期，请刷新。','Refresh the expired preview.'):''
  sync()
 }
}
function wireQQ(){
 for(const button of document.querySelectorAll('[data-qq-copy]')){
  const number=button.querySelector('b')
  button.onclick=async()=>{
   try{
    await navigator.clipboard.writeText(number.textContent)
    flash(z('已复制 QQ 群号 ','QQ group number copied · ')+number.textContent,true)
   }catch{
    const range=document.createRange()
    range.selectNodeContents(number)
    const selection=window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    flash(z('已选中群号，按 Ctrl + C 复制。','Group number selected. Press Ctrl + C to copy.'),true)
   }
  }
 }
}
function wireAccount(){
 const modal=$('account-sheet'),pick=$('account-period'),table=$('account-rows'),status=$('account-note')
 const detail=$('account-copy'),summary=$('account-summary-copy'),fallback=$('account-text')
 const add=(parent,tag,value)=>{const e=document.createElement(tag);e.textContent=value;parent.append(e);return e}
 let sessions=[],current=null,armed=false,range,serial=0,storage=''
 function disarm(){armed=false;$('account-clear').textContent=z('清空本机历史','Clear local history')}
 function draw(){
  disarm();table.replaceChildren();$('account-summary').replaceChildren()
  fallback.hidden=true;fallback.value='';current=null
  detail.disabled=summary.disabled=true
  $('account-session').hidden=range.picker.value!=='session'
  if(!sessions.length){
   status.textContent=storage!=='ready'?z('本机加密记录无法访问，旧文件已保留。','Encrypted history unavailable. Existing files were retained.'):z('还没有本地记录。连接游戏后开始记录，旧版未保存的明细无法恢复。','History starts with a connected session. Earlier unsaved changes cannot be restored.')
   return
  }
  const view=Statements.select(sessions,{...range.q(),index:pick.selectedIndex})
  if(!view){status.textContent=z('请选择完整时间范围，截止时间不能早于起始时间。','Enter a valid range. End cannot precede start.');return}
  current=view
  const {rows,plus,minus,net,total}=view
  const {stamp,fmt,sign}=Statements
  const fragment=document.createDocumentFragment()
  for(const [t,change,balance] of rows){
   const row=add(fragment,'div','');row.className=BigInt(change)<0n?'out':'in'
   add(row,'span',stamp(t));add(row,'strong',sign(change));add(row,'span',fmt(balance))
  }
  table.append(fragment);table.scrollTop=0
  if(!rows.length)add(table,'p',z('选定时段内没有记录到余额变化。','No recorded changes in this range.'))
  for(const [name,n] of [[z(view.key==='session'?'本段余额':'末笔余额',view.key==='session'?'Balance':'Last balance'),total==null?'—':fmt(total)],[z('增加','In'),sign(plus)],[z('减少','Out'),fmt(-minus)],[z('净变化','Net'),sign(net)]]){
   const box=add($('account-summary'),'div','');add(box,'span',name);add(box,'b',n)
  }
  detail.disabled=summary.disabled=!rows.length
  const hint=view.limited?z('仅保留最近 1,000 笔。','Latest 1,000 only. '):''
  status.textContent=rows.length+z(' 笔 · ',' entries · ')+hint+(storage!=='ready'?z('加密存储写入异常，部分记录未保存。','Some recent changes may not have been saved. '):'')+z('仅记录在线余额差额。复制不含账号和余额。','Observed changes only. Copies omit names and balances.')
 }
 async function open(){
  const id=++serial
  const data=await api.accountHistory().catch(()=>null)
  if(id!==serial)return
  sessions=data?.sessions||[];storage=data?.state;pick.replaceChildren();disarm()
  $('account-filters').replaceChildren()
  range=Statements.controls($('account-filters'),z,'account')
  for(const s of sessions)pick.add(new Option(Statements.stamp(s.start)+'   ·   '+s.rows.length+z(' 笔',' entries')))
  range.picker.disabled=pick.disabled=!sessions.length
  $('account-clear').disabled=!sessions.length&&storage!=='unreadable'
  range.listen(draw);draw()
  if(!modal.open)modal.showModal()
 }
 $('account-show').onclick=open
 pick.onchange=draw
 $('account-close').onclick=()=>modal.close()
 modal.onclose=()=>{++serial;sessions=[];current=null;fallback.hidden=true;fallback.value='';table.replaceChildren();pick.replaceChildren();$('account-filters').replaceChildren();$('account-summary').replaceChildren();disarm()}
 async function copy(full){
  const v=current,report=Statements.exportText(v,full,false,!zh)
  if(!report)return
  disarm()
  try{
   await navigator.clipboard.writeText(report)
   if(v===current)status.textContent=(full?z('已复制明细','Copied details'):z('已复制变动汇总','Copied summary'))+z('到剪贴板，去群聊按 Ctrl + V 粘贴。不含账号和余额。',' to the clipboard. Paste with Ctrl + V. Name and balance omitted.')
  }catch{
   if(v!==current)return
   fallback.hidden=false;fallback.value=report;fallback.focus();fallback.select()
   status.textContent=z('剪贴板不可用，按 Ctrl + C 复制已选文字。','Press Ctrl + C to copy the selected text.')
  }
 }
 detail.onclick=()=>copy(true);summary.onclick=()=>copy(false)
 $('account-clear').onclick=async()=>{
  if(!armed){armed=true;$('account-clear').textContent=z('再次点击永久清空','Confirm deletion');status.textContent=z('此操作清空本机所有角色的历史，不影响游戏余额。','Clears local history for all characters. In-game balances will not change.');return}
  disarm()
  if(await api.clearAccountHistory().catch(()=>false))await open()
  else status.textContent=z('文件无法删除，历史已保留。','Could not remove the file. History retained.')
 }
}
function init(){
 skins=appearance(prefs)
 if(api?.replay)replayControls({api,z,flash})
 renderReference=referenceControls({api,z,flash})
 renderVoice=voiceControls({api,z,flash})
 renderPlayback=voicePlayback(prefs,z,flash,level=>renderWarnings?.setSpeechVolume(level))
 calibration=displayCalibration($('calibration'),prefs,z)
 standby=standbySettings($('sl-standby'),api,prefs,z)
 radioPanel=radioControls($('alerts'),prefs,z)
 qtMusic=quantumMusic($('alerts'),prefs,z)
 renderReports=flightHistory({api,z,flash})
 renderDecks=deckControls({api,z,flash})
 renderWarnings=warnings($('alerts'),prefs,z,flash)
 // Fresh installs also have an unread release tour. Keep it pending until
 // the user leaves setup or Eason. Existing profiles still see it at launch.
 up=updates({api,z,flash,orient:()=>{
  if(firstSetup&&(page==='setup'||page==='voice'))return false
  if(!orientation?.offer(firstSetup))return false
  firstSetup=false
  return true
 },ready:()=>!!state?.accepted&&page!=='setup'&&!showing})
 wireAccount()
 wireQQ()
 orientation=firstTour({z,viewed:()=>up?.read('guide'),outline:()=>rails?.outline()||[],visit:key=>rails?.visit(key),
  readTitles:()=>state||{},applyTitle:style=>prefs.change('titleStyle',style),
  allowed:()=>!!state?.accepted&&!$('welcome').open&&!showing})
 const closeTip=()=>{apkTip=null;$('apk-release').hidden=true}
 $('access-devices').onclick=()=>{navigate('setup');walkthrough.devices()}
 $('apk-later').onclick=closeTip
 $('apk-scan').onclick=()=>{closeTip();navigate('setup');void walkthrough.updateAndroid()}
 walkthrough=tutorial({root:$('setup'),api,local:z,go:navigate,flash,hasAPK:()=>state?.companion!==false,
  voiceAllowed:()=>!!api.voiceInput&&state?.easonEnabled!==false,openVoice:()=>rails?.visit('input')})
 health=healthPages({api,z,go:navigate,read:()=>state,walk:key=>walkthrough.openFor(key),dock:key=>renderDecks?.support?.(key),flash})
 updateBar=assistantBar({api,z,go:navigate,visit:key=>rails?.visit(key),dockSupport:key=>renderDecks?.support?.(key),here:()=>page,walk:key=>walkthrough.openFor(key),
  guide:id=>{$('filter').value='';filter();navigate('guide');showTopic(id)},
  locateHealth:key=>navigate(key)
 })
 setInterval(refreshOutputs,1200);window.addEventListener("focus",refreshOutputs)
 orbit();onNotice();editor()
 api.showConnect?.(()=>{navigate('connect');requestAnimationFrame(()=>$(state.phase==='idle'?'secret':'action')?.focus())})
 document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return
  if(b.dataset.tourReplay){orientation.replay(b);return}
  if(b.dataset.standbyTarget){
   navigate('displays')
   requestAnimationFrame(()=>{
    $('idleStats').focus({preventScroll:true})
    $('sl-standby').scrollIntoView({block:'start',behavior:'instant'})
   })
   return
  }
  if(b.dataset.arrivalJump){
   const target=$(b.dataset.arrivalJump),phone=target===$('phoneBriefings')
   navigate(phone?'displays':'alerts')
   requestAnimationFrame(()=>{
    target.focus({preventScroll:true})
    target.closest(phone?'.sl-oled':'#sl-arrivals').scrollIntoView({block:'center',behavior:'instant'})
   })
   return
  }
  if(b.dataset.lan){await runNetwork(b,api,z);return}
  const {page:id,topic:t,open,launch,boot}=b.dataset
  if(rails.pick(b)){if(id==='guide'||t)up?.read('guide');return}
  if(id==='setup'&&page==='setup')walkthrough.open();else if(id)navigate(id)
  if(id==='guide'||id==='help'&&page==='guide'||t||b.id==='top-guide')up?.read('guide')
  if(t)up?.read(t)
  if(t){if(page!=='guide'||b.closest('#update-notes')){$('filter').value='';filter();navigate('guide')}showTopic(t)}
  if(open&&!(await api.external(open)))flash(z('链接不可用，请检查本机浏览器。','Unable to open link in browser.'))
  if(launch){
   if(document.documentElement.dataset.skin==='glass'&&b.matches('.outputs .device-row .device')){await performOutputSwitch(b);return}
   if(launch==='configure'){navigate('connect');$(state.phase==='idle'?'secret':'action')?.focus();flash(z('在「连接与启动」连接一次，大字和两块仪表共用。','One connection for titles and both displays.'));return}
   if(!(await api.panels(launch)))flash(z('请使用包含仪表模块的完整安装目录。','Use the complete distribution with the Instruments folder.'))
   else{
    const stop=launch.startsWith('stop')
    flash(stop?z('已请求关闭所选显示。','Close requested for the selected output.'):z('已请求打开仪表，请查看窗口或托盘。','Check the instruments window or tray.'))
    for(const delay of [650,1550,2600])setTimeout(refreshOutputs,delay)
   }
  }
  if(boot!==undefined){customBoot=boot==='99';prefs.change('boot',customBoot?(state.boot>0?state.boot:6):Number(boot))}
 })
 for(const id of ['lang','intro-lang'])$(id).onchange=e=>prefs.change('language',e.target.value)
 $('filter').oninput=filter
 const tips=$('tip-sheet')
 function resetTip(){for(const qr of tips.querySelectorAll('.tip-qr'))qr.setAttribute('aria-pressed','false')}
 $('tip-open').onclick=()=>{resetTip();if(!tips.open)tips.showModal()}
 $('tip-close').onclick=()=>tips.close()
 tips.addEventListener('close',resetTip)
 for(const qr of tips.querySelectorAll('.tip-qr')){
  qr.onclick=()=>{
   const zoom=qr.getAttribute('aria-pressed')!=='true';resetTip()
   qr.setAttribute('aria-pressed',String(zoom))
  }
 }
 $('top-guide').onclick=()=>{$('filter').value='';topic=({connect:'start',titles:'title',displays:'boot',alerts:'audio',credits:'privacy'})[page]||'start';filter();navigate('guide')}
 setupEditions()
 wireReports()
 $('logs').onclick=async()=>{if(!(await api.logs()))flash(z('启动仪表后会创建本机日志目录。','Open the instruments once to create the log folder.'))}
 for(const [id,k] of [['screenPage','desktopPage'],['phonePage','phonePage']])$(id).onclick=e=>{
  const b=e.target.closest('button[data-pin]')
  if(b&&b.dataset.pin!==state[k])prefs.change(k,b.dataset.pin)
 }
 $('originBoot').addEventListener('change',()=>prefs.change('originBoot',$('originBoot').selected?'carry':'classic'))
 for(const k of ['idleNews', 'captainTour', 'tourVoice','tourCaptions', 'pilotTour', 'phoneBriefings', 'missionBriefings'])$(k).addEventListener('change',()=>prefs.change(k,$(k).selected))
 $('qvTrigger').onchange=()=>prefs.change('qvTrigger',$('qvTrigger').value)
 $('screenShift').addEventListener('change',()=>prefs.change('pixelShift',$('screenShift').selected))
 $('enableBoot').addEventListener('change',()=>{customBoot=false;prefs.change('boot',$('enableBoot').selected?previousBoot:0)})
 $('quickTiming').onchange=()=>{customBoot=$('quickTiming').value==='99';prefs.change('boot',customBoot?(state.boot>0?state.boot:6):Number($('quickTiming').value))}
 $('quickSec').onchange=()=>{const el=$('quickSec');if(!el.value||!el.validity.valid){el.value=String(state.boot);flash(z('请输入 3 到 30 的整数秒。','Enter 3 to 30 whole seconds.'));return}prefs.change('boot',Number(el.value))}
 $('quickSec').onkeydown=e=>{if(e.key==='Enter')e.currentTarget.blur()}
 $('seconds').oninput=()=>{$('sec').textContent=$('seconds').value+' s'}
 $('seconds').onchange=()=>prefs.change('boot',Number($('seconds').value))
}
export function present(next){
 const first=!state,translate=first||state.ui!==next.ui
 if(first)init()
  const enabled=next.titlesEnabled!==false
 $('titlesEnabled').selected=enabled
 $('titlesEnabled').ariaLabel=next.ui==='zh'?'游戏内地点大字':'In-game arrival titles'
 $('overlay-switch-hint').textContent=next.ui==='zh'?(enabled?'抵达时显示所选样式':'已关闭画面、标题音效及快捷键重播，仍可在此预览'):(enabled?'Show selected style on arrival':'Overlay, arrival sounds and replay off. Preview still works.')
 const key=next.titleStyle==='cinematic'?'motionB':next.titleStyle==='military'?'motionC':''
 const replay=key&&state?.titleStyle===next.titleStyle&&state[key]!==next[key]&&page==='titles'
 const redraw=!state||['mode','titleStyle','titleSide','motionB','motionC','titleTiming','quantumZoom','titleWidth','detailScale','titleX','titleY',...TitleMotion.keys].some(k=>state[k]!==next[k])
 if(redraw)previewStop(false)
 if(state?.mode!==next.mode)selectedCard=null
 state=next;zh=state.ui==='zh'
 skins.apply(next)
 calibration.render(next)
 standby?.render(next)
 updateBar?.(next.accepted&&next.easonEnabled!==false,next.easonPlace)
 renderVoice?.(next.accepted,next.easonEnabled!==false)
 renderReference?.(next.accepted)
 renderReports?.(next.accepted)
 renderDecks?.(next.accepted)
 showOutputMode()
 renderWarnings?.(state)
 renderPlayback?.(state)
 qtMusic?.render(state)
 radioPanel?.render(state)
 $('title-side').hidden=state.titleStyle==='original';
 for(const b of $('title-side').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.side===(state.titleSide||'left')))
 $('title-version').hidden=!key
 $('title-version').setAttribute('aria-label',z('出场动效','Entrance'))
 for(const b of $('title-version').querySelectorAll('[data-motion]')){
   b.setAttribute('aria-pressed',String(b.dataset.motion===(state[key]||'classic')))
   b.title=b.dataset.motion==='classic'?z('原版出场动效','Original entrance'):key==='motionB'?z('整行下落，光影渐清','Soft vertical reveal'):z('逐字敲入，分行显示','Character by character')
 }
 if(replay&&!translate)void requestPreview('same')
 else if(redraw&&!translate)showSample()
 if(first||translate)refreshOutputs()
 if(translate){
   document.title=z('星纬 · 飞行控制台','Star Latitude · Flight console')
   rails??=railNavigation({sections,nav,z,getScene:()=>page,go:navigate,move:id=>skins?.move(id)})
   rails.translate()
   document.querySelectorAll('[data-zh]').forEach(el=>el.textContent=z(el.dataset.zh,el.dataset.en))
   for(const button of document.querySelectorAll('[data-qq-copy]')){
    button.title=button.ariaLabel=z('点击复制 QQ 群号 ','Copy QQ group number ')+button.querySelector('b').textContent
   }
   $('intro-lang').ariaLabel=z('界面语言','Interface language')
   $('helloMode').ariaLabel=z('登舰欢迎语方式','Boarding greeting mode')
   $('qvTrigger').ariaLabel=z('QV 战术打击群播放条件','QV Tactical Strike Group playback trigger')
   const guideSearch=$('filter')
   guideSearch.placeholder=z('搜索功能或数据','Search the guide')
   guideSearch.ariaLabel=guideSearch.title=z('在帮助中搜索功能或数据','Search the guide for features or data')
   $('credit-list').innerHTML=scope(zh)+contributors(zh)+refs(zh)
   navigate(page);filter();up?.draw()
 }
 $('lang').value=$('intro-lang').value=state.language
 if(first)showing=!state.accepted
 if(showing&&translate)notice()
 offerEntranceReview()
 if(!drag&&!activePreview)requestAnimationFrame(sizeEditor)
 bootControls()
 up?.consider()
 if(first)requestAnimationFrame(()=>api.ready?.())
}
