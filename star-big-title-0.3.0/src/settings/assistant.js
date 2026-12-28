import {resonance} from './assistant-motion.js'
import catalog from '../voice-home.cjs'

// Suggestions are an offline rotation of questions for all built-in topics. No
// transcript or interaction history is stored, and no suggestion runs on idle.
const suggestions={
 connect:[['怎么自动连接','How do I reconnect?'],['苹果手机怎么配对','pairing on iPhone'],['试麦在哪','Where can I test my mic?'],['回放教程在哪里','how to record']],
 setup:[['游戏里怎么设置','how to enable telemetry'],['游戏遥测调试信息在哪开','How do I enable Game Telemetry Debug Info?'],['帧率和延迟怎么看','Where can I see FPS and ping?'],['苹果手机怎么配对','pairing on iPhone'],['怎么免扫码','How do I reconnect?']],
 titles:[['标题音效怎么关','how do I turn off title sounds'],['地点大字在哪','Where are location titles?'],['怎么调音量','volume settings']],
 voice:[['试麦在哪','Where can I test my mic?'],['怎么唤醒你','How do I wake you up?'],['你能做什么','What can you do?']],
 displays:[['待机背景怎么换','How do I change the standby background?'],['待机性能监测怎么开','How do I enable PC monitoring?'],['地点PV设置','Arrival settings'],['星系介绍','System introductions'],['任务简报怎么触发','How do I replay a briefing?'],['驾驶员导览在哪','find pilot tour'],['待机资讯怎么关','find standby news']],
 alerts:[['星系自动播放在哪','Where are system introductions?'],['空间站自动播放','Station autoplay'],['尼克斯一怎么开','How do I turn on Nyx one?'],['船厂播报设置','open announcement settings'],['怎么开护盾播报','where are shield updates'],['导览语音在哪','find tour voice'],['警报在哪设置','volume settings'],['雷达告警教程','show radar warnings tutorial']],
 decks:[['妙联宝怎么连','How do I connect Stream Dock?'],['星纬按键在哪','Where’s the Star Latitude key?'],['妙联宝连不上','check stream dock'],['配对码填在哪','where do I enter the pairing code'],['插件目录在哪','where is the mirabox plugin'],['怎么换按键','how to remap keys'],['怎么切页','how to change pages'],['多台导台怎么保存预设','How do I save presets for multiple keypads?'],['交替射击在哪','how do I use staggered fire']],
 guide:[['回放教程在哪里','how to record'],['手机扫码黑屏怎么办','black screen after scanning'],['怎么配载','how to load cargo']]
}
function name(list,z){return list?z(list[0],list[1]).split('|')[0]:''}
export function assistantBar({api,z,go,visit,dockSupport,guide,walk,here,locateHealth}){
 if(!api?.voiceInput)return ()=>{}
 const root=document.createElement('div')
 root.id='sl-eason';root.hidden=true;root.setAttribute('role','region');root.ariaLabel='Eason'
 root.innerHTML=`<button type="button" class="ea-wake"><canvas aria-hidden="true"></canvas><span class="ea-beacon" aria-hidden="true"><i class="ea-surface"></i><i class="ea-twist"></i><i class="ea-pin"></i></span></button>
 <div class="ea-glint">
  <button type="button" class="ea-hint"><span class="ea-cycle"><span class="ea-suggest"></span></span></button>
  <button type="button" class="ea-more" aria-controls="ea-dialog" aria-expanded="false"><svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path d="m 4 7 6 6 6-6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"/></svg></button>
  <form id="ea-dialog" hidden><input maxlength="100" type="text" autocomplete="off" spellcheck="false"><button type="submit"><svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true"><path stroke="currentColor" d="M9 16V3m-6 6 6-6 6 6" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>
 </div><span class="ea-read" role="status" aria-live="polite"></span>`
 document.body.append(root)
 const get=k=>root.querySelector(k)
 const wake=get('.ea-wake'),hint=get('.ea-hint'),more=get('.ea-more'),sheet=get('#ea-dialog'),input=get('input'),text=get('.ea-suggest'),response=get('.ea-read')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let voice={},phase='idle',canHear=false,prev='',note='',stop,spinning=false,resultAt=-Infinity,closeTime=0,hover=false
 const kick=resonance(get('canvas'),()=>phase==='listening'?1:phase==='thinking' ? .72 : note ? .53 : hover ? .4 : .06)
 let pool=[],prompt='',candidate=''
 function drawBag(){
  const cn=z(true,false)
  const all=[...Object.values(suggestions).flat().map(pair=>z(...pair)),
   ...Object.values(catalog.destinations).map(pair=>cn?'打开'+name(pair,z):'Show '+name(pair,z)),
   ...Object.values(catalog.topics).map(pair=>cn?name(pair,z)+'教程在哪':'Help with '+name(pair,z)),
   ...Object.values(catalog.switches).map(pair=>cn?name(pair,z)+'在哪开':'Find '+name(pair,z)),
   ...Object.entries(catalog.platforms).map(([id,pair])=>id==='telemetry'?z('游戏里怎么设置','How do I set up game telemetry?'):cn?name(pair,z)+'怎么连接':'How do I pair my '+name(pair,z)+'?'),
   z('能用什么手机','which devices are supported'),z('怎么找切点','where can I find clips'),z('在哪查武器','Where can I buy weapons?'),
   z('怎么排查','troubleshoot'),z('扫码失败怎么办','black screen after scanning'),z('怎么调音量','volume settings'),
   z('导台在哪改','where are the keypad settings'),z('回放在哪','where is the recorder'),
   z('怎么打开地点大字','find location titles'),z('如何分配按键','how to remap keys'),z('怎么切量子距离','How do I change quantum units?')]
  pool=[...new Set(all)].filter(x=>x!==prompt)
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[j],pool[i]]=[pool[i],pool[j]]}
 }
 let localBag=[],deckHint=false
 function next(){
  if(here()==='decks'&&deckHint){
   deckHint=false
   if(!localBag.length)localBag=suggestions.decks.map(pair=>z(...pair)).filter(x=>x!==prompt)
   const ix=Math.floor(Math.random()*localBag.length)
   prompt=localBag.splice(ix,1)[0]
   return
  }
  deckHint=true
  if(!pool.length)drawBag()
  if(pool.at(-1)===prompt&&pool.length>1)pool.unshift(pool.pop())
  prompt=pool.pop()
 }
 let dock='header'
 const dockChoices=Array.from(document.querySelectorAll('[data-ea-place]'))
 for(const btn of dockChoices)btn.onclick=()=>window.settings?.change('easonPlace',btn.dataset.eaPlace)
 function size(){
  if(root.hidden)return
  const hero=document.getElementById('hero'),heading=document.querySelector('#workspace>.page-head')
  const onHome=!!hero?.offsetWidth,home=onHome&&dock==='hero',sill=onHome&&dock==='sill'
  const anchor=sill?hero.parentElement:home?hero:heading
  if(!anchor)return
  const box=anchor.getBoundingClientRect(),width=anchor.clientWidth
  const head=heading.firstElementChild,links=heading.querySelector('.release-actions')
  const start=home?0:head.getBoundingClientRect().right-box.left+23
  const end=home?width:links.getBoundingClientRect().left-box.left-10
  const stack=!home&&!sill&&end-start<286
  const compact=home&&width<780
  const wave=sill?Math.min(width*.74,610):home?Math.min(500,width*(compact?.37:.426)):stack?239:Math.min(end-start,onHome?535:384)
  const center=sill?width/2:home?width*(compact?.533:.50):stack?width/2:Math.min(end-wave/2,Math.max(start+wave/2,width/2))
  const cap=sill?262:home?Math.min(compact?width*.32:width*.27,274):stack?256:Math.min(wave,252)
  const mode=sill?'sill':home?'hero':stack?'row':'head'
  if(root.parentNode!==anchor){
   if(anchor.moveBefore)anchor.moveBefore(root,sill?hero.nextSibling:null)
   else anchor.insertBefore(root,sill?hero.nextSibling:null)
  }
  if(root.dataset.dock!==mode)root.dataset.dock=mode
  root.dataset.scale=compact?'small':'normal'
  root.style.setProperty('--ea-point',Math.round(center)+'px')
  root.style.setProperty('--ea-width',Math.round(cap)+'px')
  root.style.setProperty('--ea-max',Math.round(wave)+'px')
 }
 function say(value,slide=false){
  if(value===text.textContent)return
  text.getAnimations().forEach(a=>a.cancel())
  const wrap=text.parentNode,old=text.cloneNode(true)
  wrap.querySelectorAll('[data-away]').forEach(n=>n.remove())
  text.textContent=value
  if(!reduced.matches&&slide&&!root.hidden){
   const duration=phase==='idle'&&!note?1100:470
   old.dataset.away='';old.ariaHidden='true';wrap.append(old)
   const ease={duration,easing:'cubic-bezier(.32,.04,.17,1)',fill:'both'}
   old.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-107%)'}],ease).onfinish=()=>old.remove()
   text.animate([{opacity:0,transform:'translateY(107%)'},{opacity:1,transform:'translateY(0)'}],ease)
  }
 }
 function draw(slide=false){
  const b=phase==='listening',start=phase==='thinking'
  const follow=voice.followup==='theme'?z('想换哪款皮肤？','Which theme?'):voice.followup==='device'?z('想连接哪种设备？','Which device?'):voice.followup==='next'?z('还在听','Still listening'):z('我在听','Listening')
  const caption=b?follow:start?z('正在处理','Working'):note||candidate||prompt
  const exchange=root.dataset.phase&&root.dataset.phase!==phase
  say(caption,slide||!!exchange)
  if(b&&response.textContent!==caption)response.textContent=caption
  const title=b?z('点击结束本次对话','Click to end this conversation'):canHear?z('唤醒伊森','Wake Eason'):z('伊森　设置麦克风和唤醒方式','Eason · set up voice control')
  wake.title=wake.ariaLabel=title
  hint.title=hint.ariaLabel=b?caption+' · '+title:caption
  if(devices.open)labelDismiss()
  more.title=more.ariaLabel=sheet.hidden?z('打字问伊森','Ask Eason by typing'):z('收起输入','Close text box')
  root.dataset.phase=phase
  root.classList.toggle('ea-answer',!!note)
  root.classList.toggle('ea-candidate',!!candidate)
  hint.disabled=start
  input.placeholder=z('问伊森　或输入操作','Ask Eason')
  input.ariaLabel=input.placeholder
  get('form button').title=get('form button').ariaLabel=z('执行','Go')
  kick()
 }
 function message(msg,ms=3200){
  clearTimeout(stop);candidate='';note=msg;response.textContent=msg;draw(true)
  stop=setTimeout(()=>{note='';draw(true)},ms)
 }
 function expand(open,focus=false){
  sheet.hidden=!open;hint.hidden=open
  root.classList.toggle('ea-typing',open)
  more.setAttribute('aria-expanded',String(open))
  if(open)input.focus({preventScroll:true})
  else{
   input.value='';closeTime=performance.now()
   if(focus)more.focus({preventScroll:true})
  }
  draw()
 }
 // The chooser opens a tutorial, not a pairing session.
 const devices=document.createElement('dialog')
 devices.id='ea-devices'
 devices.setAttribute('aria-labelledby','ea-device-title')
 document.body.append(devices)
 let ending=false,dismissOnReply=false
 // The desktop control morphs from an orb to a waveform. Both the waveform
 // and the listening caption end the same turn, without changing permissions.
 async function endTurn(){
  if(ending||phase!=='listening')return
  ending=true
  try{
   const result=await api.voiceInput('cancel')
   if(result?.ok===false&&phase==='listening')message(failure(result.reason))
  }catch{message(failure())}finally{ending=false}
 }
 function labelDismiss(){
  const close=devices.querySelector('.ea-dismiss')
  const active=phase==='listening'||phase==='thinking'
  const label=active?z('结束本轮对话','End conversation'):z('取消','Cancel')
  if(close.textContent!==label)close.textContent=label
  close.setAttribute('aria-keyshortcuts','Escape')
  devices.classList.toggle('ea-listening',active)
 }
 function cancelFollowup(){
  if(!devices.open)return
  // A fast click may precede the microphone's clarification event.
  dismissOnReply=phase==='thinking'&&voice.action==='desk.learn'
  void endTurn()
 }
 function askDevice(){
  dismissOnReply=false
  devices.oncancel=cancelFollowup
  devices.replaceChildren()
  const title=document.createElement('h2')
  title.id='ea-device-title';title.tabIndex=-1
  title.textContent=z('想连接哪种设备？','Which device would you like to connect?')
  const choices=document.createElement('div')
  devices.append(title,choices)
  for(const [id,cn,en]of [['ios','苹果手机或 iPad','iPhone or iPad'],['android','安卓手机或平板','Android phone or tablet'],['harmony','鸿蒙手机或平板','HarmonyOS phone or tablet'],['laptop','苹果电脑或 Windows 电脑','Mac or Windows PC']]){
   const opt=document.createElement('button')
   opt.type='button';opt.dataset.eaDevice=id;opt.textContent=z(cn,en)
   opt.onclick=()=>{cancelFollowup();devices.close();go('setup');walk(id)}
   choices.append(opt)
  }
  const close=document.createElement('button')
  close.type='button';close.className='ea-dismiss'
  close.onclick=()=>{cancelFollowup();devices.close()}
  devices.append(close)
  labelDismiss()
  if(!devices.open)devices.showModal()
  title.focus({preventScroll:true})
 }
 function highlight(el){
  if(!el)return
  const region=el.closest('.sl-arrival-group,.sl-oled,.vc-toggle,.vc-input,.aw-global')||el
  requestAnimationFrame(()=>{
   if(!region.isConnected||!region.getClientRects().length)return
   region.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'center',inline:'nearest'})
   if(!reduced.matches)region.animate([
    {outline:'2px solid transparent',outlineOffset:'0'},
    {outline:'2px solid currentColor',outlineOffset:'4px',offset:.32},
    {outline:'2px solid transparent',outlineOffset:'6px'}
   ],{duration:1600,easing:'ease-out'})
  })
 }
 function failure(reason){
  return z(...({
   noevent:['没找到这个事件','Event not found'],bounds:['超出录制范围','Outside the recording'],
   range:['请先确认入点和出点','Check the in and out points'],file:['还没有可用的回放','No recording available'],
   empty:['没有可回放的数据','No replay data'],closed:['回放窗口已关闭','The replay window is closed'],
   storage:['设置没能保存','Could not save settings'],busy:['等当前操作完成','Finish the current task first'],
   recording:['正在录制','Recording in progress'],waiting:['稍后再试','Try again shortly']
  }[reason]||['这次未执行','No action taken']))
 }
 async function query(label){
  if(!label||spinning)return
  spinning=true;kick()
  try{
   const r=await api.voiceInput('assist',{text:label.slice(0,100),lang:z('zh','en')})
   if(r?.reason==='unknown'){
    const gameQuestion=/(?:在哪儿?|怎么走|卖什么|有哪些|多少钱|哪里买|什么配件|有没有货梯|^导航到|^查.+空间站|where (?:is|can I buy)|how (?:do I get to|much is)|what (?:ships|parts))/i.test(label)
    if(gameQuestion&&/(?:空间站|星系|舰船|赤天使|炽天使|死局|尼克斯|派罗|奥[里迪利]森|北极星|英仙座|station|seraphim|orison|nyx|pyro|polaris|perseus)/i.test(label)){
     expand(false);message(z('请切回游戏，再问伊森。查询结果会显示在仪表上。','Switch back to the game and ask Eason again. Results appear on your display.'),5600)
     return
    }
    const found=r.alternatives?.length
    if(found){
     expand(false);candidate=r.alternatives[0];clearTimeout(stop);note=''
     response.textContent=z('你想找的是 ','Did you mean ')+candidate
     draw(true)
    }else{input.value='';input.placeholder=z('换个说法试试','Try asking again');input.focus()}
   }else if(!r?.ok){expand(false);message(failure(r?.reason))}
  }catch{expand(false);message(failure())}finally{spinning=false;kick()}
 }
 function deliver(e){
  resultAt=performance.now()
  if(!e?.ok){message(failure(e?.reason));return}
  if(!sheet.hidden)expand(false)
  const [key,value]=String(e.value).split('/'),pick=id=>document.getElementById(id)
  if(e.id==='desk.learn'&&key==='choose'){
   askDevice()
   message(z('想连接哪种设备？','Which device?'))
   return
  }
  if(devices.open)devices.close()
  let phrase=z('已完成','Done')
  if(e.id==='desk.dock'){
   go('decks')
   const issued=resultAt
   message(key==='folder'?z('正在定位插件','Locating the plugin'):z('正在自检妙联宝','Checking Stream Dock…'))
   Promise.resolve(dockSupport?.(key)).then(t=>{
    if(t&&issued===resultAt&&here()==='decks'&&phase!=='listening')message(t,4400)
   }).catch(()=>{if(issued===resultAt)message(failure())})
   return
  }else if(e.id==='desk.page'){
   if(visit&&Object.hasOwn(catalog.pages,key)){
    const dest=key==='reports'?'summary':key.replace(/^jump-/,'')
    const found=visit(dest)
    phrase=found?name(catalog.pages[key],z):dest==='dials'?z('请先选择带旋钮的型号','Choose a model with dials first'):failure()
   }else if(key==='diagnose'||key==='compatibility'){locateHealth(key);phrase=key==='diagnose'?z('故障排查','Troubleshoot'):z('适配情况','Compatibility')}
   else{
    go(key==='recorder'?'connect':key)
    if(key==='recorder')highlight(pick('sl-rec'))
    if(key==='voice')highlight(document.querySelector('#voice .vc-input'))
    phrase=key==='recorder'?z('仪表录屏','Recorder'):pick('headline').textContent
   }
  }else if(e.id==='desk.learn'){
   go('setup');walk(key);phrase=key==='telemetry'?z('游戏遥测设置','Game telemetry settings'):z('使用教程','Tutorial')+'　'+name(catalog.platforms[key],z)
  }else if(e.id==='desk.topic'){
   guide(key);phrase=pick('topic').querySelector('h2')?.textContent||phrase
  }else if(e.id==='desk.find'&&(key==='idleStats'||key==='idleMedia')){
   go('displays')
   highlight(pick(key==='idleStats'?'idlePerformance':'idleMedia'))
   phrase=key==='idleStats'?z('待机画面 · 电脑性能监测','Standby screen · PC performance monitor'):z('待机画面 · 待机背景','Standby screen · Background')
  }else if(e.id==='desk.find'&&key==='appearance'){
   const colors=pick('sl-colors')
   const dest=colors&&!colors.hidden?colors:pick('sl-skin')
   highlight(dest)
   phrase=z('界面风格 · 选择皮肤','Appearance · Choose a theme')
  }else if(e.id==='desk.find'&&key.startsWith('fleet')){
   go('alerts')
   const box=pick('fleet-radio')
   if(box){
    box.querySelector('details').open=true
    requestAnimationFrame(()=>highlight(box.querySelector('[data-fleet="'+key+'"]')||box))
   }
   phrase=z('船厂播报','Flight announcements')+'　'+name(catalog.switches[key],z)
  }else if(e.id==='desk.find'){
   const page=['audioEnabled','systemAuto','arrivalAuto','nyxBriefing'].includes(key)?'alerts':key==='sound'?'connect':['titlesEnabled','quantumZoom'].includes(key)?'titles':'displays'
   go(page)
   const needA=key==='quantumZoom'&&pick(key)?.disabled
   highlight(needA?pick('titleStyle'):key==='audioEnabled'?document.querySelector('[data-output=audioEnabled]'):pick(key==='pixelShift'?'screenShift':key))
   phrase=needA?z('量子退出同步缩放仅适用于 A 原版','Quantum exit zoom is available with style A only'):pick('headline').textContent+'　'+name(catalog.switches[key],z)
  }else if(e.id==='desk.switch'){
   phrase=name(catalog.switches[key],z)+'　'+(value==='1'?z('已开启','On'):z('已关闭','Off'))
  }else if(e.id==='desk.skin'){
   phrase=name(catalog.choices[key]?.[value],z)
  }else if(e.id==='desk.number'){
   phrase=(key==='volume'?z('标题音量','Title volume'):z('警报音量','Alert volume'))+'　'+value+'%'
  }else if(e.id==='desk.record'){
   phrase=key==='stop'?z('已停止录制','Recording stopped'):key==='latest'?z('已打开回放','Replay opened'):z('开始记录仪表','Recording started')
  }else if(['desk.event','desk.seek','desk.mark'].includes(e.id)){
   phrase=e.id==='desk.event'&&catalog.events[key]?name(catalog.events[key],z):z('仪表回放','Replay')
   if(Number.isFinite(e.ms))phrase+='　'+Math.floor(e.ms/60000)+':'+String(Math.floor(e.ms/1000)%60).padStart(2,'0')
  }
  message(phrase)
 }
 api.onDeskResult?.(deliver)
 let queued=false
 document.addEventListener('sl-voice-state',event=>{
  const v=voice=event.detail
  const wasQueued=queued
  queued=!!v.queued
  if(queued&&!wasQueued)message(z('已收到　就绪后开始听','I’ll listen when ready'),15000)
  if(wasQueued&&!queued&&v.phase!=='listening'){
   clearTimeout(stop);note='';response.textContent=''
   if(v.phase==='error'){
    if(['runtime','stopped','start-timeout','check-timeout'].includes(v.reason))message(z('语音未启动　点我重试','Couldn’t start. Tap to retry.'))
    else message(z('请检查语音设置','Check voice settings'))
   }else if(v.enabled&&(!v.desktop||v.phase==='waiting'))message(z('请回到星纬再点我','Return to Star Latitude and tap again.'))
  }
  if(devices.open&&['cancel','timeout'].includes(v.status))devices.close()
  canHear=!!v.enabled&&!['error','testing','off'].includes(v.phase)
  const phaseNow=v.desktop?v.phase:'idle'
  // Background startup and input restarts never animate a conversation.
  // Only an accepted user request can enter the processing state.
  const explicit=!!v.action&&(v.source==='wake'||prev==='listening')
  phase=phaseNow==='listening'?'listening':phaseNow==='sending'&&explicit?'thinking':'idle'
  if(phase==='listening'){
   if(!sheet.hidden)expand(false)
   clearTimeout(stop);note='';response.textContent=z('我在听','Listening')
   if(dismissOnReply&&v.followup==='device')void endTurn()
  }
  if(phase!=='thinking')dismissOnReply=false
  if(phaseNow==='result'&&prev!=='result'){
   if(v.status==='timeout')message(z('未收到指令','No command heard'),1800)
   else if(v.status==='cancel')message(z('本轮对话已结束','Conversation ended'),1400)
   else if(performance.now()-resultAt>800&&['blocked','unavailable'].includes(v.status))message(failure())
  }
  prev=phaseNow;draw()
 })
 let waking=false
 wake.addEventListener('pointerdown',()=>wake.setAttribute('data-pointer',''))
 for(const name of ['keydown','blur'])wake.addEventListener(name,()=>wake.removeAttribute('data-pointer'))
 wake.onclick=async()=>{
  if(phase==='listening')return endTurn()
  if(waking||ending||spinning)return
  if(!sheet.hidden)expand(false)
  const panel=document.getElementById('voice')
  const locate=(selector,copy)=>{
   if(here()!=='voice')go('voice')
   highlight(panel.querySelector(selector))
   message(z(...copy),3600)
  }
  waking=true
  try{
   // A pending edit never means "use my last approved microphone".
   if(panel.hasAttribute('data-voice-pending')){
    const review=panel.querySelector('[data-vc=review]')
    if(!review.disabled)review.click()
    locate(panel.querySelector('#vc-review').hidden?'.vc-input':'#vc-review',['请先确认语音设置','Confirm your voice settings first.'])
    return
   }
   // The last notification may have preceded a settings change. The host
   // owns permission, foreground and microphone state, including during init.
   const r=await api.voiceInput('wakeDesk')
   if(r?.ok||root.hidden)return
   const v=r?.state||voice,why=r?.reason||v.reason
   if(v.phase==='testing'||v.meter?.running){message(z('请先结束试麦','Finish the mic test first.'));return}
   if(why==='focus'||why==='waiting'&&v.enabled){message(z('请点回星纬再唤醒','Focus Star Latitude and try again.'));return}
   if(why==='busy'){message(z('正在处理上一条指令','Finishing the last request.'));return}
   if(['runtime','stopped','start-timeout','check-timeout'].includes(why)){message(z('语音未启动　点我重试','Couldn’t start. Tap to retry.'));return}
   if(why==='suspended'){message(z('语音已暂停，请先恢复','Voice control is paused. Resume it first.'));return}
   if(why==='language'){locate('#vc-locale',['请检查所选语音包','Check the speech pack for this language.']);return}
   if(['offline','device','phone','permission'].includes(why)){
    locate('.vc-input',why==='permission'?['请检查麦克风权限','Check microphone access.']:['请检查所选麦克风的连接','Check the selected microphone.']);return
   }
   if(v.phase==='error'){
    const review=panel.querySelector('[data-vc=review]')
    if(!review.disabled)review.click()
    locate(panel.querySelector('#vc-review').hidden?'#vc-hint':'#vc-review',['请检查语音状态并重新确认','Check the voice status and confirm again.'])
    return
   }
   if(!v.enabled){locate('[data-toggle=continuous]',['选择常驻或按键唤醒，再确认','Choose a wake method, then confirm.']);return}
   message(failure(why))
  }catch{message(failure())}finally{waking=false}
 }
 hint.onclick=()=>{if(phase==='listening')return endTurn();if(note){expand(true);return}void query(candidate||prompt)}
 more.onclick=()=>expand(sheet.hidden,true)
 get('form').onsubmit=e=>{e.preventDefault();void query(input.value.trim())}
 document.addEventListener('pointerdown',e=>{if(!sheet.hidden&&!root.contains(e.target))expand(false)},true)
 document.addEventListener('focusin',e=>{if(!sheet.hidden&&!root.contains(e.target))expand(false)})
 root.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();expand(false,true)}else if(e.target===input)e.stopPropagation()})
 const lens=get('.ea-glint')
 lens.addEventListener('pointermove',e=>{
  if(reduced.matches)return
  const r=lens.getBoundingClientRect()
  lens.style.setProperty('--ea-px',Math.round((e.clientX-r.left)*100/r.width)+'%')
  lens.style.setProperty('--ea-py',Math.round((e.clientY-r.top)*100/r.height)+'%')
 })
 root.addEventListener('pointerenter',()=>{hover=true;kick()})
 root.addEventListener('pointerleave',()=>{hover=false;kick()})
 let handle
 const resize=()=>{if(!handle)handle=requestAnimationFrame(()=>{handle=0;size()})}
 new MutationObserver(resize).observe(document.getElementById('connect'),{attributes:true,attributeFilter:['hidden','class']})
 const ruler=new ResizeObserver(resize)
 for(const n of document.querySelectorAll('#hero, #workspace>.page-head, #workspace>.page-head>div:not(#sl-eason)'))ruler.observe(n)
 window.addEventListener('resize',resize)
 const rotate=()=>{
  if(root.hidden||!sheet.hidden||!document.hasFocus()||document.hidden||reduced.matches||phase!=='idle'||note||document.querySelector('dialog[open]')||root.matches(':hover,:focus-visible')||hint.matches(':focus-visible')||performance.now()-closeTime<5000)return
  candidate='';next();draw(true)
 }
 let rotateTimer=0
 let last=''
 return (ok,pref)=>{
  dock=['hero','header','sill'].includes(pref)?pref:'header'
  if(!dockChoices.length){
   for(const btn of document.querySelectorAll('[data-ea-place]')){
    dockChoices.push(btn)
    btn.onclick=()=>window.settings?.change('easonPlace',btn.dataset.eaPlace)
   }
  }
  for(const btn of dockChoices)btn.setAttribute('aria-pressed',String(btn.dataset.eaPlace===dock))
  document.documentElement.dataset.eaPlace=dock
  root.hidden=!ok
  if(!ok){
   clearInterval(rotateTimer);rotateTimer=0;clearTimeout(stop)
   phase='idle';canHear=false;note='';spinning=false;dismissOnReply=false;queued=false
   if(devices.open)devices.close()
   if(!sheet.hidden)expand(false)
   return
  }
  if(!rotateTimer)rotateTimer=setInterval(rotate,7200)
  const key=z('zh','en')
  if(key!==last){last=key;clearTimeout(stop);note='';response.textContent='';candidate='';pool=[];localBag=[];next()}
  draw();resize()
 }
}
