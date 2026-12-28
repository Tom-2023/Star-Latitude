// Walkthroughs never start pairing, open a live overlay or expand forms.
// The location style preview saves only via its own explicit Apply control.
import {illustrateConnection} from './receiver-guide.js'
import {showAppleGuide} from './apple-guide.js'
import {titleChoices} from './title-choices.js'

const stops=[
 ['game','先连游戏，再开仪表','Connect the game first',
  '游戏内本地服务选「仅本机」。游戏遥测、游戏遥测操作、游戏遥测调试信息都选「是」。复制口令，粘贴到「游戏连接」，点「连接」。','Choose Local Only in game. Set Game Telemetry, Game Telemetry Actions and Game Telemetry Debug Info to Yes. Paste the passphrase in Game link and click Connect.'],
 ['pair','手机和副屏在同一处','Pair a phone or another screen',
  '在设备配对里选手机仪表或副屏。先在电脑打开配对，再用对应设备连接。下方可以先看操作示意。','Choose the phone dashboard or a second display. Open pairing on your gaming PC first. Preview the steps below.'],
 ['recorder','录完从这里回看','Find your recordings',
  '录制和回放跟启动选项放在同一栏。打开一条记录后，可以从事件列表跳到对应时间。','Recording and replay are now under Connect. Open a recording and select an event to jump to that moment.'],
 ['summary','首页换成了飞行报告','Flight report is now Home',
  '这里会显示本次时长、航程和收支。上方切换时间范围，点「详细记录」看任务和事件。','Start here for session time, distance and earnings. Change the date range above the report or open Flight details for contracts and events.'],
 ['atlas','从报告回看航程','Revisit your journey',
  '点「分享航图」选横版或竖版。图中文字默认跟随界面，也能选中英双语。核对昵称和收支后，保存图片或动图，也可转到手机。报告和航签可单独分享。','Choose Share chart, then Landscape or Portrait. Text follows the app language unless you select Bilingual. Check your name and earnings before saving or sending a PNG or GIF to your phone. Reports and daily draws can be shared separately.'],
 ['input','设置伊森语音','Set up Eason voice control',
  '在这里选麦克风，再到「唤醒与快捷键」选择按键或常驻唤醒，确认后才启用。看演示不会开启麦克风。','Pick a microphone here, then open Activation. Choose a shortcut or a wake word and confirm. The tour never turns on your mic.'],
 ['layout','给实体按键排个位置','Lay out your keypad',
  '妙联宝和 Elgato 各用对应插件，逐台配对。先选设备，再点「新建预设」保存全部页面。选好预设点「应用到本台」，其他导台不变。','Install the plugin for each brand and pair one keypad at a time. Select a device. New preset saves every page. Apply to device loads a preset on that keypad only.'],
 ['titles','挑一款地点大字','Choose a location title style',
  '试试 B、C、D。点「应用」才更换，跳过会保留当前设置。','Try B, C or D. Apply to switch, or skip to keep your current style.'],
 ['displays','副屏、动画和声音在哪儿？','Where are the display settings?',
  '在「连接与启动 → 设备配对」开副屏。打开这里的「待机画面」可选背景、开启电脑性能监测。登舰动画和欢迎语也在本页。','Start the display in Connect → Pair devices. Under Standby screen, choose a background or turn on PC monitoring. Boarding and greetings are on this page too.'],
 ['calibration','每块屏幕单独调','Tune each display',
  '先选主程序、手机仪表或副屏，再看文字对比度、背景明暗和冷暖。可以只恢复当前屏幕。','Choose the app, phone or second display before adjusting text, brightness and tint. Reset just the selected screen if needed.'],
 ['alerts','声音和告警都在这里','Find sound and warning options',
  '展开「空间站、空港与其他地点」选择到达介绍。进入对应区域后，从星纬呼叫空管就会播放进场介绍，无需等待许可。','Expand Stations, spaceports and other destinations to choose briefings. Once in the area, contact ATC through Star Latitude to play the approach briefing. You don’t need to wait for clearance.'],
 ['setup','教程和故障排查在帮助里','Tutorials and troubleshooting moved to Help',
  '使用教程按设备讲解连接步骤。遇到问题可从同一栏进入故障排查。以后在「帮助 → 功能介绍」可重看这段导览。','Open Tutorial for device instructions or Troubleshoot for connection issues. Replay this tour from Help → Field guide.']
]
// Keep the automatic tour short. Each of the remaining destinations has a
// separate explanation when the user selects that subheading in the preview.
const details={
 detail:['查看合约、收入和事件。切换日期范围可以对照不同航程。','Inspect contracts, earnings and events. Change the date range to compare journeys.'],
 history:['从这里重新打开之前的航程，核对登录时段和飞行记录。','Open earlier sessions here to review login times and flight records.'],
 storage:['在这里查看记录要保存多久。打开导览不会清理历史。','Review how long records are retained. The tour never deletes history.'],
 run:['开机启动和启动时机在这里设置。游戏连接口令在同一栏的「游戏连接」。','Choose when the app starts. Your telemetry passphrase is under Game link in this section.'],
 ledger:['需要核对账户或提交日志时，先在这里查看本机记录。','Review your local records here before checking balances or sharing logs.'],
 ask:['例如问「手机怎么连接」，让伊森带你找到操作位置。','Try asking “How do I connect my phone?” to find the right controls.'],
 wake:['桌面常驻唤醒后，每次指令成功都会重新计时。说「换个皮肤」，再说「暮紫」。普通话说「拜拜」或「白白」，英语说「bye」，也可点正在听的小球结束本轮。','In desktop wake-word mode, each successful command resets the timer. Try “Change the theme”, then “Violet”. Say “bye” or click the listening orb to end the conversation.'],
 speech:['分别选择各类播报在哪块屏幕播放，也可以单独关闭。','Choose where each type of narration plays or turn it off individually.'],
 phrases:['搜索口令，先试匹配一句话，看看会对应哪个操作。','Search the command list and check which action a phrase would match.'],
 model:['选择厂商和型号，再到「按键布局」预览。','Choose a manufacturer and model before previewing the key layout.'],
 assign:['在布局里选中键位，再选功能和图标。','Select a key in Layout, then choose its action and icon.'],
 dials:['有旋钮或条形屏的型号，可在这里分配操作和显示内容。','For compatible models, set dial actions and choose what the strip displays.'],
 install:['选好型号后查看对应的插件安装、连接和按键拖放步骤。','Pick the model first, then review how to install the plugin, connect and assign keys.'],
 guide:['按主题找功能说明，或用搜索框输入关键字。重看导览也从这里进入。','Browse topics or search for a feature by keyword. You can replay this tour here.'],
 diagnose:['连接异常时先看诊断结果，再决定是否要修复或分享报告。','Review connection diagnostics before choosing whether to fix an issue or share a report.'],
 compatibility:['查看设备、系统和屏幕适配情况，区分实测与模拟结果。','Review device, system and display support. Check which results are simulations.'],
 credits:['查看项目、资料和音效的来源与贡献者。','Find the projects, data sources and audio contributors behind Star Latitude.']
}
export function firstTour({z,outline,allowed,visit,readTitles,applyTitle,viewed=()=>{}}){
 const el=(parent,tag,cls,text)=>{
  const node=document.createElement(tag)
  if(cls)node.className=cls
  if(text!==undefined)node.textContent=text
  if(tag==='button')node.type='button'
  if(parent)parent.append(node)
  return node
 }
 const root=el(document.body,'dialog','ft-tour')
 root.id='sl-first-tour'
 root.setAttribute('aria-labelledby','ft-heading')
 const bar=el(root,'div','ft-bar')
 const title=el(bar,'h2');title.id='ft-heading'
 const count=el(bar,'output')
 const exit=el(bar,'button','quiet')
 const meter=el(root,'div','ft-meter'),line=el(meter,'i')
 const body=el(root,'div','ft-layout')
 const menu=el(body,'nav','ft-menu')
 const area=el(body,'div','ft-area')
 const readout=el(area,'div','ft-readout')
 readout.setAttribute('aria-live','polite')
 const extra=el(area,'div','ft-extra')
 const foot=el(root,'div','ft-foot')
 const prev=el(foot,'button','quiet'),play=el(foot,'button','secondary')
 const open=el(foot,'button','quiet'),next=el(foot,'button','hot')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let source='',entries=[],idx=0,autoplay=false,timer=0,release,platform=''
 let trigger=null
 const cleanup=()=>{
  release?.();release=null;platform=''
  extra.replaceChildren()
 }
 function schedule(){
  clearTimeout(timer)
  play.textContent=root.dataset.position==='titles'?
   (autoplay?z('暂停翻页','Pause tour'):z('自动翻页','Auto-advance')):
   (autoplay?z('暂停','Pause'):z('自动播放','Auto-play'))
  play.setAttribute('aria-pressed',String(autoplay))
  if(!autoplay||!root.open||document.hidden||platform)return
  timer=setTimeout(()=>{
   if(idx+1<entries.length){idx++;render()}else{autoplay=false;schedule()}
  },root.dataset.position==='titles'?14500:5500)
 }
 function choose(index){
  autoplay=false;idx=index
  render()
 }
 function devices(){
  const devices=el(extra,'div','ft-devices')
  const frame=el(extra,'div','ft-device')
  for(const [id,name] of [['ios','iPhone / iPad'],['android','Android'],['harmony',z('鸿蒙','HarmonyOS')],['laptop','PC / Mac']]){
   const b=el(devices,'button','quiet',name)
   b.onclick=()=>{
    const toggled=platform===id
    release?.();release=null
    frame.replaceChildren();frame.className='ft-device'
    platform=toggled?'':id;autoplay=false;schedule()
    for(const c of devices.children)c.setAttribute('aria-pressed',String(!toggled&&c===b))
    if(toggled){area.scrollTop=0;return}
    release=id==='ios'?showAppleGuide(frame,z):illustrateConnection(frame,z,id,2,id==='harmony',false)
    frame.scrollIntoView({block:'nearest',behavior:'instant'})
   }
  }
 }
 function render(item=entries[idx]){
  cleanup()
  const {parent,key}=item
  const main=document.querySelector('#pages > [data-page="'+parent+'"]')
  if(!main)return root.close()
  const major=main.querySelector('span').textContent
  root.dataset.position=key
  if(key===entries.at(-1).key&&source==='update')viewed()
  count.textContent=(idx+1).toString().padStart(2,'0')+' / '+entries.length
  line.style.transform='scaleX('+((idx+1)/entries.length)+')'
  for(const b of menu.children)b.setAttribute('aria-current',String(b.dataset.target===parent))
  menu.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest',behavior:'instant'})
  readout.replaceChildren()
  const trail=el(readout,'div','ft-route')
  el(trail,'span','',major)
  el(trail,'i','','›').ariaHidden='true'
  el(trail,'b','',item.title)
  el(readout,'h3','',z(item.copy[1],item.copy[2]))
  el(readout,'p','',z(item.copy[3],item.copy[4]))
  const list=el(readout,'div','ft-child')
  for(const row of outline().filter(x=>x.parent===parent)){
   const index=entries.findIndex(x=>x.key===row.key)
   const note=details[row.key]
   const child=el(list,index>=0||note?'button':'span','',row.title)
   if(index>=0||note)child.onclick=()=>{
    autoplay=false
    if(index>=0)choose(index)
    else render({...row,copy:[row.key,row.title,row.title,...note]})
    readout.querySelector('.ft-child [aria-current]')?.focus({preventScroll:true})
   }
   if(row.key===key)child.setAttribute('aria-current','step')
  }
  if(key==='pair'||key==='setup')devices()
  if(key==='titles'){
   release=titleChoices(extra,{z,el,read:readTitles,apply:applyTitle,interact(){autoplay=false;schedule()}})
  }
  if(!reduce.matches){
   trail.animate([{opacity:.5,transform:'translateX(-8px)'},{opacity:1,transform:'none'}],{duration:330,easing:'ease-out'})
   list.querySelector('[aria-current]')?.animate([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{delay:180,duration:360,easing:'ease-out'})
  }
  area.scrollTop=0
  prev.disabled=idx===0
  next.textContent=idx===entries.length-1?z('重新播放','Replay'):z('下一步  ›','Next  ›')
  open.hidden=!allowed()
  schedule()
 }
 function start(from,origin,fresh=false){
  if(root.open)return
  const rows=outline()
  entries=stops.map(copy=>({...rows.find(r=>r.key===copy[0]),copy})).filter(x=>x.key)
  if(!entries.length)return
  source=from;trigger=origin
  root.dataset.source=from
  if(source==='update'){
   const order=['titles','displays','pair','alerts','input','calibration','summary','atlas','layout','game','recorder','setup']
   entries.sort((a,b)=>order.indexOf(a.key)-order.indexOf(b.key))
  }else if(source==='first'||source==='compare'){
   entries.sort((a,b)=>Number(b.key==='titles')-Number(a.key==='titles'))
  }
  idx=0;autoplay=!reduce.matches&&source!=='compare'
  title.textContent=source==='compare'?z('地点大字预览','Location title previews'):source==='update'&&!fresh?z('更新后，功能在哪儿？','What moved in this update?'):z('第一次用星纬','Getting started')
  exit.textContent=z('退出导览  ×','Exit tour  ×')
  prev.textContent=z('‹  上一步','‹  Back')
  open.textContent=z('前往此处  ↗','Go there  ↗')
  menu.ariaLabel=z('按主菜单查看','Explore by section')
  menu.replaceChildren()
  for(const button of document.querySelectorAll('#pages > [data-page]')){
   const section=button.dataset.page
   const pos=entries.findIndex(e=>e.parent===section)
   if(pos<0)continue
   const b=el(menu,'button')
   b.dataset.target=section
   const icon=button.querySelector('svg')
   if(icon)b.append(icon.cloneNode(true))
   el(b,'span','',button.querySelector('span').textContent)
   b.onclick=()=>choose(pos)
  }
  root.showModal()
  render()
  if(source==='help')viewed()
  next.focus({preventScroll:true})
 }
 prev.onclick=()=>choose(Math.max(0,idx-1))
 next.onclick=()=>choose((idx+1)%entries.length)
 play.onclick=()=>{
  if(platform||root.dataset.position!==entries[idx].key)render()
  autoplay=!autoplay
  if(autoplay&&idx===entries.length-1){idx=0;render()}else schedule()
 }
 exit.onclick=()=>root.close()
 open.onclick=()=>{
  if(!allowed())return
  const key=root.dataset.position
  const panel=document.getElementById('update-sheet')
  trigger=null;root.close()
  if(source==='update'&&panel.open)panel.close()
  visit(key)
 }
 root.onkeydown=e=>{
  e.stopPropagation()
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault();choose(e.key==='ArrowRight'?Math.min(entries.length-1,idx+1):Math.max(0,idx-1))
  }
 }
 root.addEventListener('close',()=>{
  clearTimeout(timer);cleanup()
  if(trigger?.isConnected)trigger.focus({preventScroll:true})
  trigger=null
 })
 document.addEventListener('visibilitychange',()=>{if(root.open)schedule()})
 for(const [id,selector,cn,en] of [
  ['first','#welcome .welcome-top select','功能导览','Quick tour'],
  ['update','#update-scroll .sl-intro-video','更新后功能在哪儿','What moved?'],
  ['help','#guide .topics input','回放操作演示','Replay tour'],
  ['compare','#preview-again','四款对比','Compare styles']
 ]){
  const anchor=document.querySelector(selector)
  if(!anchor)continue
  const b=el(null,'button','ft-entry secondary')
  b.dataset.tour=id;b.dataset.zh=cn+'   ▷';b.dataset.en=en+'   ▷'
  b.textContent=z(b.dataset.zh,b.dataset.en)
  b.setAttribute('aria-haspopup','dialog')
  b.onclick=()=>start(id,b)
  anchor.before(b)
 }
 return {
  offer(fresh=false){
   if(!allowed()||document.hidden||document.querySelector('dialog[open]')||!outline().length)return false
   start('update',null,fresh)
   return root.open
  },
  replay:button=>start('help',button)
 }
}
