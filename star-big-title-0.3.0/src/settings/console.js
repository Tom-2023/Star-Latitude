import {tutorial} from './tutorial.js'
import {updates} from './updates.js'
let walkthrough,up
import '../../../MERIDIAN-1.2/app/src/renderer/v5/pixel-shift.js'
import {guide} from './guide.js'
import {link,contributors,scope,refs} from './credits.js'
const $=id=>document.getElementById(id), api=window.latitude, prefs=window.settings
const nav=[
 ['connect','连接与启动','Connect','CONTROL','M3 12h5l3-8 3 16 3-8h4'],
 ['titles','地点大字','Location titles','ARRIVALS','M3 7V4h18v3M12 4v16m-4 0h8'],
 ['displays','副屏与动画','Displays','INSTRUMENTS','M3 5h18v12H3zM8 21h8m-4 0v-4M6 13h3l2-5 2 6 2-3h3'],
 ['guide','功能介绍','Field guide','FIELD GUIDE','M12 6c-3-2-6-2-10-1v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14'],
 ['setup','使用教程','Tutorial','FIRST STEPS','M3 4h18v16H3zM7 9h3m-3 5h3m3-5h4m-4 5h4'],
 ['credits','来源与署名','Credits','SOURCES','M5 8V4h14v16H5V8m4 0h6m-6 4h6m-6 4h3']
]
let state,zh=true,page='connect',step=1,topic='start',showing=false,flashTimer
const z=(a,b)=>zh?a:b
function flash(msg){
 const target=$('feedback');target.textContent=msg;target.hidden=false;clearTimeout(flashTimer)
 flashTimer=setTimeout(()=>{target.hidden=true},4200)
}
function navigate(next){
 if(!nav.some(n=>n[0]===next))return
 if(page==='setup'&&next!=='setup')walkthrough?.leave()
 if(next==='setup')page==='setup'?walkthrough?.render():walkthrough?.open()
 page=next
 document.querySelectorAll('.scene').forEach(d=>d.hidden=d.id!==page)
 const i=nav.findIndex(n=>n[0]===next)
 $('edition').textContent='0'+(i+1)+'    /    '+nav[i][3]
 $('headline').textContent=nav[i][zh?1:2]
 for(const b of $('pages').children)b.setAttribute('aria-current',String(b.dataset.page===page))
 $('top-guide').hidden=page==='guide'
 $('workspace').scrollTop=0
 if(page==='titles')requestAnimationFrame(sizeEditor)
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
 }
 request.onclick=()=>run('sync')
 remove.onclick=()=>run('clear')
 run()
}
function showTopic(id){
 const item=guide.find(v=>v[0]===id);if(!item)return
 topic=id;const i=zh?1:2
 for(const b of $('topics').children)b.setAttribute('aria-current',String(b.dataset.topic===id))
 $('topic').innerHTML='<small>SL / '+String(guide.indexOf(item)+1).padStart(2,'0')+'</small><h2>'+item[i]+'</h2><div class="condition">'+item[i+2]+'</div>'+[z('如何触发与读取','Trigger and data'),z('如何使用','How to use'),z('使用限制','Limitations')].map((heading,j)=>'<div><h3>'+heading+'</h3><p>'+item[i+4+j*2]+'</p></div>').join('')
 if(id==='geodb')showLibrary()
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
  intro.innerHTML='<small>01　/　CREDITS</small><h2 id="welcome-title">'+z('星纬从哪里来','The projects behind Star Latitude')+'</h2>'+contributors(zh)+scope(zh)+'<details><summary>'+z('全部数据来源、界面参考与贡献者','All data sources, visual references and contributors')+'</summary>'+refs(zh)+'</details>'
 }else if(step===2){
  intro.innerHTML='<small>02　/　LOCAL ACCESS</small><h2 id="welcome-title">'+z('允许访问本机遥测','Allow local telemetry access')+'</h2><p>'+z('开启实测后，星纬通过官方接口读取自己的载具、人物、位置、任务、余额和调试状态，生成地点标题和仪表。不会读取游戏内存、注入程序或自动执行操作。','Live mode reads your vehicle, character, location, contract, wallet and debug fields through the official interface. It never reads game memory, injects code or automates actions.')+'</p><div class="consent">'+[z('游戏口令由 Windows 在本机加密保存。一次连接供标题和仪表使用，可在首页忘记。','Windows encrypts the single passphrase. Clear it under Connect.'),z('仅在你选择手机输出后开启局域网配对。配对手机能看到相应数据，默认只读。HTTP 与 WebSocket 连接请仅在可信私人网络使用。','Phone output is optional. Your paired device receives display data and starts read-only. Use local HTTP and WebSocket only on a trusted private network.'),z('实时状态只在本机与已配对设备间传递。矿表更新仅请求公开资料。连接和按键诊断按大小轮换，采矿记录与预设保留至手动删除。','Live data stays on this PC and your paired device. Mining updates request public tables. Diagnostics rotate by size. Mining notes and presets stay until deleted.'),z('需你启用动作并主动点击才会请求游戏操作。我们无法承诺游戏兼容性或账号零风险。你可以直接退出。','Game actions need activation and deliberate input. Compatibility and account safety cannot be guaranteed. You can quit now.')].map((line,j)=>'<p><b>0'+(j+1)+'</b>'+line+'</p>').join('')+'</div>'+link('sdklic',z('官方开发者条款','Developer terms'))+link('report',z('隐私与支持','Privacy and support'))+'<button class="ref" id="decline">'+z('不同意，退出','Decline and quit')+'</button>'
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
function onNotice(){
 $('welcome').oncancel=e=>{if(!state.accepted)e.preventDefault();else showing=false}
 $('bulletin').onclick=()=>{step=1;showing=true;notice()}
 $('back').onclick=()=>{step=Math.max(1,step-1);notice()}
 $('accept').onclick=async()=>{
  if(step===1||step===2&&state.first){step++;notice();return}
  $('accept').disabled=true
  const firstRun=!!state.first
  const ok=await api.proceed($('answer')?.value||'')
  if(ok){showing=false;$('welcome').close();$('intro').replaceChildren();if(firstRun)navigate('setup')}
  else {const el=$('answer-note')||$('stepcount');el.textContent=z('无法保存，请重试','Unable to save. Retry.');$('accept').disabled=false}
 }
}
function bootControls(){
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
 $('bootNote').textContent=v===-1?z('专属预设优先。其他舰船按机库级别与舰长取值，缺失时采用舰体尺寸。再次登上同型船时，相邻两次时长相差最多 2 秒。','Other ships use pad class and length, then hull size. Successive starts of the same model vary by at most 2 s.'):v===0?z('不播放动画，直接显示仪表。','Skip the animation and show instruments immediately.'):z('所有舰型固定为 '+v+' 秒。点画面或按 Esc 填满读条，保留收尾。','All ships use '+v+' s. Tap or press Esc to play the outro early.')
 $('pairHelp').textContent=z('手机默认只读。在游戏打开 Game Telemetry Actions，再从副屏托盘允许本次手机触控。新配对需重新授权。','Phones start read-only. Enable Game Telemetry Actions in game, then allow touch in the tray for this pairing. Pairing again resets permission.')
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
let geometry,drag,latest,previewTimer,previewBase,previewPartner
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
 $('editLayout').textContent=previewBase?z('返回地点预览','Back to location'):z('预览出星门双字卡　▶','Preview jump arrival　▶')
 $('grip').ariaLabel=z('等比缩放','Resize proportionally')
 position()
}
function previewStop(restore=true){
 const box=$('sampleTitle')
 clearTimeout(previewTimer);clearTimeout(box.replayTimer)
 box.classList.remove('entering');box.style.visibility=''
 $('sample').dataset.playing='false'
 if(previewBase&&restore){
  $('primary').textContent=previewBase.title;$('secondary').textContent=previewBase.subtitle
  TitleFace.apply(box,previewBase,state)
 }
 previewBase=previewPartner=null
 sizeEditor()
}
function playGate(){
 if(previewBase){previewStop();return}
 previewStop()
 const box=$('sampleTitle')
 previewBase={title:$('primary').textContent,subtitle:$('secondary').textContent,time:'17:42',timeLabel:'参考时间',system:'Stanton',owner:'Crusader Industries',maker:'Roberts Space Industries'}
 const gateCard=(first)=>{
  const cn=first?'派罗星系':'斯坦顿星门空间站',en=first?'PYRO SYSTEM':'STANTON GATEWAY'
  const title=state.mode==='zh'?cn:en,subtitle=state.mode==='both'?cn:''
  return {title,subtitle,time:'17:42',gateStep:first?'system':'station',timeBasis:'gameUTC',system:'Pyro',maker:'Roberts Space Industries'}
 }
 const presentCard=first=>{
  const card=gateCard(first)
  previewPartner=gateCard(!first)
  $('primary').textContent=card.title;$('secondary').textContent=card.subtitle
  TitleFace.apply(box,card,state)
  $('sample').dataset.playing='true';sizeEditor();TitleMotion.play(box,state)
  previewTimer=setTimeout(()=>first?presentCard(false):previewStop(),TitleMotion.schedule(state).total*1000)
 }
 presentCard(true)
}
function editor(){
 new ResizeObserver(()=>sizeEditor()).observe($('sample').parentElement)
 document.fonts.ready.then(sizeEditor)
 $('editLayout').onclick=playGate
 $('auto').onclick=()=>{previewStop();prefs.change('automatic',true)}
 for(const k of ['titleWidth','titleX','titleY','detailScale'])$(k).addEventListener('input',()=>{position({...state,[k]:Number($(k).value),customPlacement:true})})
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
   next.titleWidth=Math.round(LatitudeLayout.clamp(d.scale*(1+(dx*d.w+dy*d.h)/Math.max(1,d.w*d.w+d.h*d.h)),20,98))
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
 $('replayPreview').addEventListener('click',()=>{
  previewStop();sample.dataset.playing='true'
  previewTimer=setTimeout(()=>previewStop(),TitleMotion.schedule(state).total*1000)
 },{capture:true})
 $('grip').onkeydown=e=>{
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault();previewStop()
  prefs.change('titleWidth',LatitudeLayout.clamp(state.titleWidth+(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1)*(e.shiftKey?5:1),20,98))
 }
}
let checking=false
async function refreshOutputs(){
 if(checking||!state?.accepted||document.hidden)return
 checking=true
 try{
  const report=await api.outputs()
  if(!report)return
  walkthrough?.status(report)
  const {right,phone,paired,link,live}=report
  for(const [key,open] of Object.entries({right,phone,dual:right&&phone})){
   const row=document.querySelector('.device-row[data-for="'+key+'"]')
   if(!row)continue
   row.dataset.active=String(open)
   row.querySelector('.stop-device').disabled=key==='dual'?!(phone||right):!open
   const msg=row.querySelector('small')
   const enabled=key==='phone'?(report.devices===2?z('2 台在线','2 online'):paired?z('已配对','Paired'):z('待扫码','Scan QR')):z('已开启','On')
   const content=open?enabled:(key==='dual'&&(phone||right)?z('单屏','One on'):z('已关闭','Off'))
   if(msg.textContent!==content)msg.textContent=content
  }
  const on=right||phone
  const needs=on&&(link==='waiting_auth'||link==='auth_error')
  const info=$('panel-link')
  info.dataset.warn=String(needs)
  info.textContent=needs?(link==='waiting_auth'?z('请在首页连接','Connect here'):z('请核对口令','Check passphrase')):
    !on?'':link==='demo'?z('离线演示','Demo'):live?z('遥测已到达','Receiving data'):z('等待遥测','Waiting for data')
  const configure=document.querySelector('.outputs [data-launch="configure"]')
  configure.dataset.warn=String(needs)
 }catch{}finally{checking=false}
}
function wireReports(){
 const dlg=$('support'),status=$('report-state'),preview=$('report-text'),result=$('exportResult'),agree=$('agree-report')
 let current=null,serial=0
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
  current=null;agree.checked=false;sync();preview.textContent='';result.textContent=''
  status.textContent=z('正在本机整理记录…','Preparing diagnostics locally…')
  const msg=await api.reportPreview(choose?'choose':$('with-game').checked?'auto':'off').catch(()=>null)
  if(ticket!==serial||!dlg.open)return
  if(!msg){status.textContent=z('本机整理失败，请刷新或取消勾选游戏日志。','Could not prepare the report. Retry or exclude the game log.');return}
  current=msg.id
  status.textContent=[stateName(msg.game),msg.prior?z('来自更早的游戏会话','From an earlier game session'):'',msg.truncated?z('节选','Partial'):'',z('星纬 ','App ')+msg.entries,z('仪表 ','Display ')+msg.events].filter(Boolean).join('　·　')
  preview.textContent=msg.title+'\n\n'+msg.body;preview.scrollTop=0;sync()
 }
 $('submit').onclick=()=>{dlg.showModal();refresh()}
 $('closeSupport').onclick=()=>dlg.close()
 dlg.onclose=()=>{serial++;current=null;preview.textContent='';agree.checked=false;void api.discardReport?.()}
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
  const reply=await api.support(current).catch(()=>'error')
  result.textContent=reply==='saved'?z('已在本机保存，没有发送。','Saved locally. Nothing was sent.'):reply==='error'?z('写入失败，请换一个文件夹。','Save failed. Try another folder.'):reply==='expired'?z('预览已过期，请刷新。','Refresh the expired preview.'):''
  sync()
 }
}
function wireAccount(){
 const modal=$('account-sheet'),pick=$('account-period'),table=$('account-rows'),status=$('account-note');
 let sessions=[],report='',armed=false
 const fmt=(value,sign=false)=>(sign&&BigInt(value)>0n?'+':'')+BigInt(value).toLocaleString('en-US')
 const day=t=>new Date(t).toLocaleDateString('sv-SE'),time=t=>new Date(t).toLocaleTimeString('en-GB',{hour12:false})
 const brief=()=>z('按连接记录余额变化，无法识别具体物品。复制不含账号或余额。','Observed balance changes only. Copies omit the name and balance.')
 function disarm(){armed=false;$('account-clear').textContent=z('清空本机历史','Clear local history')}
 function draw(){
  const s=sessions[pick.selectedIndex]
  table.replaceChildren();$('account-summary').replaceChildren();disarm()
  if(!s)return
  const add=(parent,tag,value)=>{const e=document.createElement(tag);e.textContent=value;parent.append(e);return e}
  let gain=0n,loss=0n
  for(const [t,change,balance] of s.rows){
   const d=BigInt(change);if(d>0n)gain+=d;else loss+=d
   const row=add(table,'div','');row.className=d<0n?'out':'in'
   add(row,'span',day(t)+'  '+time(t));add(row,'strong',fmt(change,true));add(row,'span',fmt(balance))
  }
  if(!s.rows.length)add(table,'p',z('本次连接没有记录到余额变化。','No changes in this session.'))
  for(const [name,n] of [[z('期末余额','Balance'),s.total],[z('增加','In'),gain],[z('减少','Out'),-loss],[z('净变化','Net'),gain+loss]]){
   const box=add($('account-summary'),'div','');add(box,'span',name);add(box,'b',fmt(n))
  }
  status.textContent=(s.rows.length===100?z('仅显示最近 100 笔。','Last 100 entries. '):'')+brief()
  report=['STAR LATITUDE  /  aUEC',day(s.start)+' '+time(s.start)+' → '+day(s.at)+' '+time(s.at),z('净变化 ','Net ')+fmt(gain+loss,true)+' aUEC',...s.rows.slice().reverse().map(([t,d])=>time(t)+'    '+fmt(d,true))].join('\n')
  table.scrollTop=0
 }
 async function open(){
  const data=await api.accountHistory().catch(()=>null)
  sessions=data?.sessions||[];pick.replaceChildren();disarm()
  for(const s of sessions)pick.add(new Option(day(s.start)+'  '+time(s.start)+'   ·   '+s.rows.length+z(' 笔',' entries')))
  pick.disabled=$('account-copy').disabled=!sessions.length
  $('account-clear').disabled=!sessions.length&&data?.state!=='unreadable'
  draw()
  if(data?.state!=='ready')status.textContent=z('本机加密记录无法访问，旧文件已保留。','Encrypted history is unavailable. Existing files were retained.')
  else if(!sessions.length)status.textContent=z('还没有本地记录。连接游戏后开始记录，旧版未保存的明细无法恢复。','History starts with a connected session. Earlier unsaved changes cannot be restored.')
  if(!modal.open)modal.showModal()
 }
 $('account-show').onclick=open
 pick.onchange=draw
 $('account-close').onclick=()=>modal.close()
 modal.onclose=()=>{sessions=[];report='';table.replaceChildren();pick.replaceChildren();$('account-summary').replaceChildren();disarm()}
 $('account-copy').onclick=async()=>{
  if(!report)return
  try{await navigator.clipboard.writeText(report);status.textContent=z('本期账单已复制，不含余额。','Statement copied without the balance.')}
  catch{status.textContent=z('无法访问剪贴板，可选中列表复制。','Clipboard unavailable. Select and copy the list manually.')}
 }
 $('account-clear').onclick=async()=>{
  if(!armed){armed=true;$('account-clear').textContent=z('再次点击永久清空','Confirm deletion');status.textContent=z('此操作清空本机所有角色的历史，不影响游戏余额。','Clears local history for all characters. In-game balances will not change.');return}
  disarm()
  if(await api.clearAccountHistory().catch(()=>false))await open()
  else status.textContent=z('文件无法删除，历史已保留。','Could not remove the file. History retained.')
 }
}
function init(){
 up=updates({api,z,flash})
 wireAccount()
 walkthrough=tutorial({root:$('setup'),api,local:z,go:navigate,flash,hasAPK:()=>state?.companion!==false})
 setInterval(refreshOutputs,1200);window.addEventListener("focus",refreshOutputs)
 orbit();onNotice();editor()
 api.showConnect?.(()=>{navigate('connect');requestAnimationFrame(()=>$(state.phase==='idle'?'secret':'action')?.focus())})
 document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return
  const {page:id,topic:t,open,launch,boot}=b.dataset
  if(id==='setup'&&page==='setup')walkthrough.open();else if(id)navigate(id)
  if(id==='guide'||t||b.id==='top-guide')up?.read('guide')
  if(t)up?.read(t)
  if(t){if(page!=='guide'||b.closest('#update-notes')){$('filter').value='';filter();navigate('guide')}showTopic(t)}
  if(open&&!(await api.external(open)))flash(z('链接不可用，请检查本机浏览器。','Unable to open link in browser.'))
  if(launch){
   if(launch==='configure'){navigate('connect');$(state.phase==='idle'?'secret':'action')?.focus();flash(z('首页连接一次，大字和两块仪表共用。','One connection for titles and both displays.'));return}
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
 $('top-guide').onclick=()=>{$('filter').value='';topic=({connect:'start',titles:'title',displays:'boot',credits:'privacy'})[page]||'start';filter();navigate('guide')}
 wireReports()
 $('logs').onclick=async()=>{if(!(await api.logs()))flash(z('启动仪表后会创建本机日志目录。','Open the instruments once to create the log folder.'))}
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
 if(previewBase||state?.titleStyle!==next.titleStyle)previewStop(false)
 state=next;zh=state.ui==='zh'
 if(first||translate)refreshOutputs()
 if(translate){
   document.title=z('星纬 · 飞行控制台','Star Latitude · Flight console')
   $('pages').innerHTML=nav.map(([k,a,b,tag,path])=>'<button data-page="'+k+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'+z(a,b)+'</button>').join('')
   document.querySelectorAll('[data-zh]').forEach(el=>el.textContent=z(el.dataset.zh,el.dataset.en))
   $('filter').placeholder=z('搜索功能或数据','Search features and data')
   $('credit-list').innerHTML=scope(zh)+contributors(zh)+refs(zh)
   navigate(page);filter();up?.draw()
 }
 $('lang').value=$('intro-lang').value=state.language
 if(first)showing=!state.accepted
 if(showing&&translate)notice()
 if(!drag)requestAnimationFrame(sizeEditor)
 bootControls()
 if(first)requestAnimationFrame(()=>api.ready?.())
}