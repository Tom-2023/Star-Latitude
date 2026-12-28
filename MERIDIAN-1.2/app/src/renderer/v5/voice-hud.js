'use strict'
;(function(root){
 const actions={
  'gear.up':['收起起落架','Gear up'],'gear.down':['放下起落架','Gear down'],
  'coupled.on':['开启耦合','Coupled on'],'coupled.off':['关闭耦合','Coupled off'],
  'lights.on':['开灯','Lights on'],'lights.off':['关灯','Lights off'],
  'vtol.on':['开启垂直起降','Vertical mode on'],'vtol.off':['关闭垂直起降','Vertical mode off'],
  'lock.on':['锁定舱门','Lock the doors'],'lock.off':['解锁舱门','Unlock the doors'],
  'door.open':['打开舱门','Open the doors'],'door.close':['关闭舱门','Close the doors'],
  'atc.request':['呼叫塔台','Call the tower'],
  'cargo.request':['申请装卸区','Loading area'],
  'map.open':['打开星图','Star map'],'map.close':['关闭星图','Close map'],'view.back':['返回仪表','Go back'],
  'qt.toggle':['切换量子单位','Quantum units'],'qt.time':['量子倒计时','Quantum time'],'qt.distance':['量子距离','Quantum distance'],
  'gunner.open':['炮手面板','Gunner panel'],'ship.open':['舰内导航','Deck plan'],'cargo.open':['查看货舱','Cargo hold'],'medical.open':['医疗舱','Med bay'],'medical.range':['医疗复活范围','Respawn range'],
  'armory.open':['本舰武器','Armory'],'walk.open':['步行导航','Walking map'],'contract.open':['任务合约','Contracts'],'engineering.open':['工程面板','Engineering'],
  'deck.next':['下一层','Next level'],'deck.previous':['上一层','Previous level'],'deck.up':['上楼','Go up'],'deck.down':['下楼','Go down'],
  'mode.nav':['巡航模式','Cruise mode'],'mode.scm':['战斗模式','SCM mode'],'mode.flight':['飞行模式','Flight mode'],
  'mode.exitqt':['退出量子导航','Exit quantum mode'],
  'mode.quantum':['量子模式','Quantum mode'],'mode.weapons':['武器模式','Weapons mode'],'mode.mining':['采矿模式','Mining mode'],
  'mode.salvage':['打捞模式','Salvage mode'],'mode.scan':['扫描模式','Scan mode'],'wings.open':['展开机翼','Deploy wings'],'wings.close':['收起机翼','Fold wings'],
  'lag.on':['后置瞄准','Lag pip'],'lag.off':['前置瞄准','Lead pip'],'map.place':['星图定位','Locate in map'],'walk.place':['站内导航','Station map'],
  'deck.name':['查看甲板','Deck plan'],'deck.level':['切换楼层','Switch level'],'film.play':['播放简报','Play briefing'],
  'tour.play':['登舰导览','Ship tour'],
  'site.ships':['本地售船','Ships for sale'],'site.parts':['配件商店','Parts shops'],
  'ship.price':['舰船售价与售点','Ship prices'],'ship.weapons':['出厂武器','Stock weapons'],'mineral.find':['矿物分布','Ore locations'],
  'mineral.list':['矿表','Ore list'],'drive.shop':['量子引擎售点','Drive shops']
 }
 const switches={
  power:['主电源','Ship power'],engine:['引擎','Engines'],shield:['护盾','Shields'],weapon:['武器电源','Weapon power'],
  gsafe:['过载保护','G-safe'],esp:['瞄准辅助','ESP'],assist:['近距辅助','Proximity assist'],hud:['高级显示','Advanced HUD'],
  stagger:['交替射击','Staggered fire'],gimbal:['万向锁定','Gimbal lock'],amplify:['夜视','Night vision'],lines:['精确瞄准线','Precision lines'],
  single:['独立瞄准点','Single pips'],fade:['瞄准点淡出','Fading pips']
 }
 for(const [key,[zh,en]] of Object.entries(switches)){
  actions[key+'.on']=['开启'+zh,en+' on'];actions[key+'.off']=['关闭'+zh,en+' off']
 }
 const phases={
  off:['语音关闭','Voice off'],checking:['正在检查本机语音包','Checking local speech'],
  waiting:['等候游戏回传和授权','Waiting for telemetry and permission'],
  ready:['按键待命 · 未使用麦克风','Key ready · Microphone off'],standby:['等候唤醒词','Listening for a wake word'],
  starting:['正在连接电脑麦克风','Starting PC microphone'],listening:['请说指令','Listening'],
  sending:['正在发送','Requesting'],error:['已暂停','Paused']
 }
 const results={
  opened:['已打开','Opened'],unavailable:['当前无可用页面','View unavailable'],
  sent:['已发送','Sent'],confirmed:['回传符合','State confirmed'],unchanged:['已是此状态','Already set'],blocked:['当前不可用','Unavailable'],
  seat:['座席已变化','Seat changed'],unknown:['缺少状态回传','No state reported'],stale:['遥测过期','Stale data'],
  busy:['操作间隔太短','Please wait'],timeout:['已超时','Timed out'],cancel:['已取消','Cancelled']
 }
 const errors={
  grammar:['语音包无法加载指令表','Local grammar unavailable'],
  runtime:['本机识别未就绪','Recognizer unavailable'],
  stopped:['本机识别已停止','Recognizer stopped'],
  device:['录音设备发生变化或不可用','Audio input changed or unavailable'],
  suspended:['锁屏或休眠后请重新启用','Re-enable after lock or sleep'],
  permission:['检查麦克风权限','Check microphone permission'],
  language:['缺少所选语言的离线语音包','Install the selected speech language'],
  confidence:['没听清 请再说一遍','Please repeat']
 }
 function message(state,en){
  const index=en?1:0
  if(state?.action==='cargo.request'){
   if(state.status==='sent')return en?'Request sent · check in game':'装卸申请已发 · 请核对游戏分配'
   if(state.status==='blocked')return en?'Unavailable · F11 or Comms MFD':'装卸申请不可用 · F11 或通讯 MFD'
  }
  if(state?.status==='unavailable'){
   if(state.action==='film.play')return en?'No matching briefing available':'当前没有可播放的对应简报'
   if(state.action==='tour.play')return en?'Check your seat and tour playback settings':'请核对座席和导览播放设置'
  }
  const pick=(group,key)=>Object.hasOwn(group,key)?group[key][index]:''
  const label=pick(actions,state?.action)
  const status=pick(results,state?.status)||pick(errors,state?.reason)||pick(phases,state?.phase)||phases.off[index]
  return label?label+' · '+status:status
 }
 // Original Eason emblems. Shared three-channel receiver, individual hulls.
 // Coordinates are authored here; no catalogue logo or remote SVG is loaded.
 // Each row contains motion, bezel outline and solid outer fins.
 const shapes={
  default:['orbit','M14 7A20 20 0 0 1 44 24M34 41A20 20 0 0 1 4 24','M3 19L7 10L13 8L8 18ZM45 29L41 38L35 40L40 30Z'],
  rsi:['lock','M2 24L18 6H30L46 24L30 42H18ZM14 17L8 24L14 31M34 17L40 24L34 31','M19 3H29L26 10H22ZM19 45H29L26 38H22Z'],
  drak:['pulse','M3 17V8H15L20 4H34M44 15V34L37 41H24M28 44H12L4 36V28','M1 21H9V27H1ZM36 5H44V12H36ZM8 12H16L12 16H8ZM31 34H39L35 38H28Z'],
  crus:['wing','M12 11L24 5L36 11M12 31L24 43L36 31M4 20L12 23M44 20L36 23','M1 11L17 15L12 20L4 17ZM47 11L31 15L36 20L44 17ZM5 24L11 27V31L7 29ZM43 24L37 27V31L41 29Z'],
  orig:['orbit','M44 23A20 20 0 1 0 28 44M10 34C15 42 29 41 38 28S44 5 34 7','M5 38C-1 33 5 26 9 22C3 32 6 34 12 33ZM43 10C49 15 43 22 39 26C45 16 42 14 36 15Z'],
  misc:['pulse','M8 16Q8 6 18 6H30Q40 6 40 16M8 32Q8 42 18 42H30Q40 42 40 32M3 14V34M45 14V34','M7 19H11V29H7ZM37 19H41V29H37ZM18 9H30V12H18ZM18 36H30V39H18Z'],
  anvl:['lock','M4 12L24 4L44 12V28L24 44L4 28ZM10 16V26L17 33M38 16V26L31 33','M17 5H31L27 11H21ZM17 37L24 41L31 37L24 46Z'],
  aegs:['wing','M8 14L24 5L40 14L36 33L24 43L12 33ZM4 16L8 34L17 41M44 16L40 34L31 41','M12 14L23 8L19 13L13 17ZM36 14L25 8L29 13L35 17ZM19 35L24 37L29 35L24 40Z'],
  argo:['pulse','M5 13L13 5H35L43 13V35L35 43H13L5 35ZM16 10H32M16 38H32','M1 16H10V32H1ZM38 16H47V32H38ZM12 3H17L10 10H5ZM31 45H36L43 38H38Z'],
  cnou:['wing','M6 25L13 9L24 5L35 9L42 25M6 30L14 39L24 43L34 39L42 30M11 30L17 36M37 30L31 36','M1 25L11 18V23L1 29ZM47 25L37 18V23L47 29ZM19 9H29L24 12Z'],
  mrai:['wing','M4 25L19 6H38L44 11L38 22M10 26L4 37L10 42H29L44 23','M1 19L15 5L8 18ZM47 29L33 43L40 30ZM11 34L17 35L13 39H8ZM37 14L31 13L35 9H40Z'],
  banu:['orbit','M24 2Q0 16 6 31Q12 44 24 46Q36 44 42 31Q48 16 24 2ZM9 27Q5 19 20 10M39 27Q43 19 28 10','M24 6L27 9L24 12L21 9ZM12 33Q20 40 24 36Q28 40 36 33Q24 50 12 33Z'],
  espr:['wing','M4 14Q17 4 24 6Q31 4 44 14L36 34L24 41L12 34ZM11 21L17 11M37 21L31 11','M24 1L29 5L24 12L19 5ZM2 19L10 26L12 40L6 31ZM46 19L38 26L36 40L42 31Z'],
  gama:['orbit','M24 2L40 19L45 30L24 43L3 30L8 19ZM18 13L9 29L19 36M30 13L39 29L29 36','M24 6L28 12H20ZM1 25L6 17L6 24ZM47 25L42 17L42 24ZM19 41L24 39L29 41L24 47Z'],
  grin:['pulse','M3 15L12 6H36L45 15M5 19V32L13 40H35L43 32V19M11 15L16 10H32L37 15','M1 20H10V28H1ZM38 20H47V28H38ZM13 36H35L30 44H18Z'],
  krig:['orbit','M7 19L24 3L41 19M7 29L24 45L41 29M7 24L24 8L41 24L24 40Z','M1 24L6 20V28ZM47 24L42 20V28ZM21 6L24 1L27 6L24 10ZM21 42L24 47L27 42L24 38Z'],
  tmbl:['lock','M6 14L14 6H34L42 14M6 34L14 42H34L42 34M15 11H33M15 37H33','M1 14H6V34H1ZM8 16H12V32H8ZM47 14H42V34H47ZM40 16H36V32H40Z'],
  xnaa:['orbit','M24 4C30 10 41 10 43 22L36 38L24 44L12 38L5 22C7 10 18 10 24 4ZM10 22Q18 7 26 10M38 26Q30 41 22 38','M2 19L7 23L10 38L4 31ZM46 29L41 25L38 10L44 17ZM24 1L28 6L24 9L20 5Z'],
  grey:['pulse','M4 15L11 8H24M32 7H39L44 12V27M43 33L36 40H23M15 41H9L4 36V21M11 16L16 11M37 32L32 37','M19 4H29V10H19ZM19 38H29V44H19ZM1 21H9V27H1ZM39 21H47V27H39Z'],
  vncl:['lock','M5 7L24 13L43 7L35 27L24 44L13 27ZM3 17L12 36L19 40M45 17L36 36L29 40','M1 2L16 13L12 17ZM47 2L32 13L36 17ZM21 37L24 35L27 37L24 47Z']
 }
 const makerKey=maker=>Object.hasOwn(shapes,maker)?maker:'default'
 function mark(maker){
  const [motion,frame,fins]=shapes[makerKey(maker)]
  const blade='M21 19C16 16 18 12 24 12C30 12 32 16 27 19L24 21Z'
  return '<svg class="sl-ear" data-motion="'+motion+'" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="currentColor">'+
   '<path class="ear-shell" d="'+frame+'" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>'+
   '<path class="ear-fin" d="'+fins+'"/>'+
   '<g class="ear-wave">'+[0,120,240].map(a=>'<g transform="rotate('+a+' 24 24)"><path d="'+blade+'"/></g>').join('')+'<circle cx="24" cy="24" r="2.1"/></g>'+
   '<g class="ear-sign" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">'+
   '<path class="ear-ok" d="M16 24L22 30L32 18"/><path class="ear-no" d="M24 17V25M24 31V31.1"/><path class="ear-send" d="M15 24H31M24 17L31 24L24 31"/></g></svg>'
 }
 if(typeof module==='object'&&module.exports){module.exports={message,actions,mark,shapes};return}
 if(!root.monitor?.onVoice)return
 const target=document.createElement('aside')
 target.id='sl-voice-receipt';target.className='brand-surface';target.hidden=true
 target.setAttribute('role','status');target.setAttribute('aria-live','polite');target.setAttribute('aria-atomic','true')
 target.innerHTML='<span class="ear-stamp" aria-hidden="true"></span><span class="ear-content"><span class="ear-name"><b></b><em></em></span><strong></strong><i class="ear-meter" aria-hidden="true"><i></i></i></span><small aria-hidden="true"></small>'
 document.body.append(target)
 const stamp=target.querySelector('.ear-stamp'),owner=target.querySelector('b'),action=target.querySelector('em')
 const text=target.querySelector('strong'),meter=target.querySelector('.ear-meter>i'),counter=target.querySelector('small')
 const en=()=>!!root.StarDisplay?.en||document.documentElement.lang==='en'
 const put=(el,value)=>{if(el.textContent!==value)el.textContent=value}
 const clock=()=>performance.now()
 const stateMaker=()=>makerKey(document.body.dataset.maker)
 const windowMs=6000
 let state=null,timer,deadline=0
 let previous='',positionFrame=0,layout='',depart,bar
 // Use the gap in the header. If it is tight, prefer the local services row.
 // Only the vessel identity may serve as fallback; never cover flight controls.
 function place(){
  positionFrame=0
  if(target.hidden)return
  const box=el=>el?.getBoundingClientRect()
  const by=sel=>document.querySelector(sel)
  const pad=by('.control-pad:not([hidden]) header')
  const head=box(pad||by('.cockpit .flight-head'))
  const ident=box(by('.cockpit .ship-ident'))
  const labelEnd=(node,max)=>{
   if(!node)return 0
   const r=document.createRange()
   r.selectNodeContents(node)
   return Math.min(r.getBoundingClientRect().right,max)
  }
  target.style.removeProperty('font-size')
  let w=target.offsetWidth,h=target.offsetHeight
  const margin=Math.min(12,innerWidth*.012)
  let x=innerWidth/2,y=h*.5+margin,where='center'
  if(pad&&head?.width){
   y=head.top+head.height*.5
   const left=box(pad.querySelector('.sl-crew-show:not([hidden])'))?.right??head.left
   const right=box(pad.querySelector('.ground-help:not([hidden]),[data-close]'))?.left??head.right
   x=right-left>=w+6?(left+right)*.5:head.left+w/2
   if(right-left<w+6){
    const footer=box(by('.control-pad:not([hidden]) footer'))
    if(footer&&footer.width>w+125){x=footer.left+footer.width*.5;y=Math.min(innerHeight-h/2-2,footer.top+footer.height*.5)}
    else y=Math.max(h/2+2,head.top*.5)
   }
   where='controls'
  }else if(head?.width&&ident?.width){
   y=head.top+head.height*.5
   const visible=Array.from(document.querySelectorAll('.cockpit .flight-head :is(.mode-tag,.network,button)')).map(box).filter(r=>r.width&&r.left>=ident.right-1)
   const right=Math.min(head.right,...visible.map(r=>r.left))-margin
   const end=Math.max(...[...document.querySelectorAll('.cockpit .ship-ident>*')].map(el=>labelEnd(el,ident.right)),ident.left)
   if(right-end>=w+margin&&head.height>=h-1){
    x=Math.min(right-w/2,Math.max(end+margin+w/2,x));where='header'
   }else{
    const svc=by('.cockpit #phone-service'),row=box(svc)
    const left=svc&&Math.max(...[...svc.querySelectorAll('.repair-name>*')].map(el=>labelEnd(el,row.right)),row.left)+margin
    const cap=svc&&Math.min(row.right,...[...svc.querySelectorAll('.repair-kind,.repair-range,button')].map(box).filter(b=>b.width&&b.left>row.left).map(b=>b.left))-margin
    if(row?.height>=h*.84&&cap-left>=w&&row.bottom<=innerHeight+1){
     if(row.height<h+2){
      target.style.fontSize=parseFloat(getComputedStyle(target).fontSize)*(row.height-2)/h+'px'
      w=target.offsetWidth;h=target.offsetHeight
     }
     x=Math.max(left+w/2,Math.min(cap-w/2,x));y=row.top+row.height/2;where='service'
    }else{
     const art=box(by('.cockpit #phone-orbits'))
     if(art&&art.width>w+12&&art.height>h*1.8&&!by('#phone-quantum:not([hidden])')){
      x=art.right-w/2-margin;y=art.top+art.height*.53;where='art'
     }else{
      x=Math.min(right-w/2,Math.max(ident.left+w/2,x));where='identity'
     }
    }
   }
  }
  target.dataset.dock=where
  target.style.setProperty('--ear-x',Math.round(Math.max(margin,Math.min(innerWidth-w-margin,x-w/2)))+'px')
  target.style.setProperty('--ear-y',Math.round(Math.max(2,Math.min(innerHeight-h-2,y-h/2)))+'px')
 }
 function reposition(){
  if(!target.hidden&&!positionFrame)positionFrame=requestAnimationFrame(place)
 }
 function cancelBar(){bar?.cancel();bar=null}
 function clear(hard=false){
  clearTimeout(timer)
  cancelBar()
  previous='';layout=''
  if(hard){depart?.cancel();depart=null;target.hidden=true;return}
  if(depart||target.hidden)return
  if(reduce()||!target.animate){target.hidden=true;return}
  depart=target.animate([{opacity:1},{opacity:0,transform:'translateY(-.35em)'}],{duration:145,easing:'ease-out'})
  depart.onfinish=()=>{target.hidden=true;depart=null}
 }
 const reduce=()=>root.matchMedia?.('(prefers-reduced-motion: reduce)').matches||
  document.querySelector('.cockpit')?.dataset.steady==='true'||!!root.latitudePrefs?.steady
 const liveView=()=>!document.hidden&&!root.mobileMode?.demo
 function show(s,remaining){
  const lang=en(),maker=stateMaker(),listening=s.phase==='listening',rejected=s.reason==='confidence'
  const mode=rejected?'retry':s.phase==='result'?
    (s.status==='confirmed'||s.status==='unchanged'?'ok':s.status==='sent'?'sent':'reject'):
    s.phase==='error'?'reject':s.phase
  const signature=[maker,s.phase,s.action,s.status,s.reason,lang,deadline].join('|')
  const wasHidden=target.hidden
  depart?.cancel();depart=null
  if(wasHidden||signature!==previous){
   previous=signature
   if(target.dataset.maker!==maker){target.dataset.maker=maker;stamp.innerHTML=mark(maker)}
   target.dataset.step=s.phase
   target.dataset.signal=mode
   target.dataset.still=String(reduce())
   put(owner,lang?'Eason':'伊森')
   put(action,Object.hasOwn(actions,s.action)?actions[s.action][lang?1:0]:'')
   const msg=mode==='starting'?(lang?'Getting ready':'正在准备'):
     mode==='listening'?(lang?'Listening':'正在听'):
     mode==='retry'?(lang?'Try again':'没听清 请重复'):
     s.reason==='denied'?(lang?'Check voice settings and permissions':'请检查语音设置和当前权限'):
     message({...s,action:''},lang)
   put(text,msg)
   target.hidden=false
   put(counter,listening?Math.ceil(remaining/1000)+' s':'')
   if(!listening)cancelBar()
   else if(!bar&&meter.animate&&!reduce()){
    bar=meter.animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:windowMs,fill:'both'})
    bar.currentTime=windowMs-remaining
   }
   place()
  }
  if(listening){
   put(counter,Math.ceil(remaining/1000)+' s')
   if(!bar)meter.style.transform='scaleX('+(remaining/windowMs)+')'
  }
 }
 function display(){
  clearTimeout(timer)
  if(!state?.enabled||!liveView()){clear(true);return}
  const phase=state.phase
  // Automatic microphone startup in continuous mode isn't a user summons.
  if(!['starting','listening','sending','result','error'].includes(phase)||
     phase==='starting'&&state.continuous&&!state.source){clear();return}
  const left=deadline-clock()
  if(left<=0){clear();return}
  show(state,left)
  const next=phase==='listening'?Math.max(15,left%1000||1000):left
  timer=setTimeout(display,Math.ceil(next))
 }
 function receive(next){
  const listening=next?.phase==='listening'
  const renewed=state?.phase!==next?.phase||state?.until!==next?.until||
    (!listening&&(state?.status!==next?.status||state?.action!==next?.action||state?.reason!==next?.reason))
  if(renewed){
   const started=clock();cancelBar()
   // Host 'until' is wall time. Mobile clocks sometimes disagree with the PC.
   // Reanchor once per actual turn, never on a repeat or low confidence.
   const delta=Number(next?.until)-Date.now()
   const left=delta>=-3000&&delta<=windowMs+750?Math.max(0,Math.min(delta,windowMs)):windowMs
   deadline=started+(listening?left:next?.phase==='result'?1650:next?.phase==='error'?2700:8200)
  }
  state=next;display()
 }
 function attach(pad){
  if(!target.hidden){
   const k=[stateMaker(),en(),pad?.hidden].join('|')
   if(k!==layout){layout=k;reposition();if(stateMaker()!==target.dataset.maker||owner.textContent!==(en()?'Eason':'伊森'))display()}
  }
 }
 document.addEventListener('visibilitychange',display)
 root.addEventListener('resize',reposition)
 root.SLVoice={attach,mark}
 root.monitor.onVoice(receive)
})(globalThis)
