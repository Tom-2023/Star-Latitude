// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
(()=>{
 const $=id=>document.getElementById(id),store='star-latitude.021.resume';
 // The skin cache stores only the last pair of allowed palette names.
 // Pairing state is managed separately below.
 const skinKey='star-latitude.receiver-skin.1'
 const palette=p=>['orbit','briefing','glass'].includes(p?.theme)?{
   theme:p.theme,glassTone:p.theme==='glass'&&['mist','planet','graphite','auto','violet'].includes(p.glassTone)?p.glassTone:'mist'
 }:null
 let remembered
 try{remembered=palette(JSON.parse(localStorage.getItem(skinKey)||'null'))}catch{}
 const sky=document.querySelector('meta[name=theme-color]')
 const reduceMotion=matchMedia('(prefers-reduced-motion:reduce)')
 // Copy only the previous paint, never a form, pairing code or telemetry.
 // Older layers keep fading during a quick sequence of palette changes.
 function fadeReceiver(){
   if(!document.body.dataset.receiverSkin||document.hidden||reduceMotion.matches)return
   const panel=!$('actions').hidden?$('actions'):!$('link').classList.contains('ready')?$('link'):null
   if(!panel||!panel.animate)return
   const paint=getComputedStyle(document.body).getPropertyValue('--link-bg')
   if(!paint)return
   const layer=document.createElement('i')
   layer.className='sl-receiver-fade'
   layer.ariaHidden='true'
   layer.style.background=paint
   panel.prepend(layer)
   const fade=layer.animate([{opacity:1},{opacity:0}],{id:'sl-phone-palette',duration:930,easing:'cubic-bezier(.36,0,.22,1)',fill:'forwards'})
   fade.onfinish=fade.oncancel=()=>layer.remove()
 }
 const receiverColors={neutral:'#0b1924',orbit:'#06141f',briefing:'#0a1820',mist:'#dbe8ef',graphite:'#18212a',violet:'#251d37',planet:'#102333'}
 let solarAlarm=0,solarStep=-1,clockHost=null
 const onTone=new MutationObserver(()=>{if(solarStep>=0&&!document.hidden)repaintSkin()})
 function stopSolar(){clearTimeout(solarAlarm);solarAlarm=0}
 function nextSolar(now,minutes){
   // Sleep until the next visible colour step. Invert the same smoothstep
   // as the idle sky. No frame loop, minute tick or changing gradient layer.
   const date=new Date(now.valueOf())
   const rise=minutes>=360&&minutes<480,set=minutes>=1080&&minutes<1200
   if(rise||set){
    const progress=rise?solarStep:1024-solarStep
    const next=Math.min(1,(progress+.5)/1024)
    const u=.5-Math.sin(Math.asin(1-2*next)/3)
    const elapsed=(minutes-(rise?360:1080))*60000
    const target=Math.min(7200000*u,elapsed<3600000?3600000:7200000)
    return Math.max(40,Math.ceil(target-elapsed)+8)
   }
   date.setHours(minutes<360?6:minutes<1080?18:30,0,0,8)
   return Math.max(40,date-now)
 }
 function repaintSkin(){
   stopSolar()
   const p=remembered,now=new Date(),hr=now.getHours()
   const auto=p?.theme==='glass'&&p.glassTone==='auto',wasAuto=solarStep>=0
   const glass=auto?(hr>=7&&hr<19?'mist':'graphite'):p?.glassTone
   const tone=p?.theme==='glass'?glass:p?.theme||'neutral'
   const body=document.body
   // The 07:00/19:00 label is descriptive. It must never replace the live
   // gradient, wipe the menu or restart the manual skin fade at its midpoint.
   if((auto!==wasAuto||!auto&&body.dataset.receiverSkin!==tone))fadeReceiver()
   if(body.dataset.receiverSkin!==tone)body.dataset.receiverSkin=tone
   let color=receiverColors[tone]
   if(auto){
    const m=hr*60+now.getMinutes()+(now.getSeconds()+now.getMilliseconds()/1000)/60
    const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
    const d=smooth((m-360)/120)*(1-smooth((m-1080)/120))
    const step=Math.round(1024*d)
    if(solarStep!==step){
     solarStep=step
     body.style.setProperty('--receiver-day',(step/10.24)+'%')
    }
    if(!wasAuto)body.dataset.receiverClock=''
    color='#'+[24+195*d,33+199*d,42+197*d].map(n=>Math.round(n).toString(16).padStart(2,'0')).join('')
    // The live idle display already publishes a tone change on a clock jump.
    // Watch that attribute alone, never the animated canvas or its styles.
    const host=document.querySelector('.departure')
    if(clockHost!==host){
     onTone.disconnect();clockHost=host
     if(host)onTone.observe(host,{attributes:true,attributeFilter:['data-glass']})
    }
    if(!document.hidden)solarAlarm=setTimeout(repaintSkin,nextSolar(now,m))
   }else if(wasAuto){
    solarStep=-1;delete body.dataset.receiverClock;body.style.removeProperty('--receiver-day')
    onTone.disconnect();clockHost=null
   }
   if(sky&&sky.content!==color)sky.content=color
 }
 function skinPrefs(p){
   const clean=palette(p)
   if(clean&&(remembered?.theme!==clean.theme||remembered?.glassTone!==clean.glassTone)){
    remembered=clean
    try{localStorage.setItem(skinKey,JSON.stringify(clean))}catch{}
   }
   repaintSkin()
   return remembered?{...p,...remembered}:p
 }
 repaintSkin()
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSolar();else repaintSkin()})
 addEventListener('pagehide',stopSolar)
 addEventListener('pageshow',repaintSkin)
 addEventListener('focus',()=>{if(solarStep>=0&&!document.hidden)repaintSkin()})
 // Press lighting is owned by the cockpit. A touch release gets one short
 // spring on the scale channel, leaving its position and click handler alone.
 const taps=new WeakMap()
 document.addEventListener('pointerup',e=>{
   if(e.pointerType!=='touch'||!e.isPrimary||document.hidden||reduceMotion.matches||window.latitudeUnit==='desktop')return
   const b=e.target.closest?.('button,[role=button],summary')
   if(!b?.animate||b.disabled||b.matches('[aria-disabled=true],.nav-map,.nav-large')||b.closest('[inert],.emergency-warning,.sl-hull-perimeter'))return
   taps.get(b)?.cancel()
   const a=b.animate([{scale:'1'},{scale:'.963',offset:.22},{scale:'1.012',offset:.57},{scale:'.998',offset:.81},{scale:'1'}],
     {id:'sl-phone-press',duration:285,easing:'ease-out'})
   taps.set(b,a)
 },{capture:true,passive:true})
 const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
 const nativeTouch=/StarLatitudeAndroid\/(?:4|5|6)\b|\bStarLatitudeHarmony\/1\b.*\bStarLatitudeMic\/2\b/.test(navigator.userAgent);
 const appleInstall=!standalone&&(/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1));
 const cn=(zh,en)=>window.StarDisplay?.en?en:zh;
 const actionLabel=(zh,en)=>['both','dual','bi','bilingual'].includes(window.latitudePrefs?.language)?zh+' · '+en:cn(zh,en);
 let ask=false,compare=false,transfer=standalone;
 function handoff(value=''){
   // Temporary one-time transfer ticket for iOS. No game credential, session key or URL.
   if(value&&!/^[A-Za-z0-9_-]{32}$/.test(value))return;
   try{document.cookie='sl_home_'+location.port+'='+value+'; Max-Age='+(value?'600':'0')+'; Path=/display; SameSite=Strict'+(location.protocol==='https:'?'; Secure':'')}catch{}
 }
 // A receiver may request a layout, but it cannot move another device or
 // grant itself any access. The host always owns the slot and authentication.
 const opts=new URLSearchParams(location.hash.slice(1))
 const requested=opts.get('sl-device')
 const nativeRole=requested==='desktop'||requested==='phone'?requested:''
 const askRole=!nativeRole&&(!nativeTouch&&/Android|iPhone|iPod|iPad/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))
 const roleKey='star-latitude.layout.1'
 const nativeResume=!!nativeRole&&/\bStarLatitudeResume\/1\b/.test(navigator.userAgent)
 const reopening=nativeResume&&opts.get('sl-resume')==='1'
 const remember=standalone||askRole||nativeResume
 // This marker only selects the layout. Every cold reconnect must prove
 // possession of the original device identity before receiving a session.
 const autoKey='star-latitude.autoview.1'
 const durableShell=nativeResume&&/\bStarLatitudeRemember\/1\b/.test(navigator.userAgent)
 let canRemember=durableShell
 if(!nativeRole&&!nativeTouch)try{canRemember=!!window.indexedDB&&!!window.localStorage}catch{}
 const ttl=12*60*60*1000
 const roleOf=value=>value==='desktop'||value==='phone'?value:''
 const validKey=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{32}$/.test(value)
 let receiver=nativeRole,previous='',key='',ticket=opts.get('pair')||'',savedAt=0
 if(!validKey(ticket))ticket=''
 // The last layout is only a preference. A fresh scan takes precedence and
 // the host still has to validate the short-lived session and the slot.
 function readResume(){
  const raw=localStorage.getItem(store)
  if(!raw)return
  let item
  try{item=JSON.parse(raw)}catch{}
  const rest=item?.until-Date.now()
  if(Number.isSafeInteger(item?.until)&&rest>0&&rest<=ttl&&validKey(item.key)&&roleOf(item.unit))return item
  localStorage.removeItem(store)
 }
 if(askRole)try{previous=roleOf(localStorage.getItem(roleKey))}catch{}
 if(!ticket){
  try{
   const v=sessionStorage.getItem(store),unit=roleOf(sessionStorage.getItem(roleKey))
   if(validKey(v)&&(!unit||!receiver||unit===receiver)){
    key=v;if(askRole)receiver=unit||previous
   }
  }catch{}
  // An explicitly typed address uses the usual PC confirmation. Auto-open
  // is limited to the same app, origin and requested layout.
  if(!key&&remember&&(!nativeRole||reopening))try{
   const saved=readResume()
   if(saved&&(!receiver||saved.unit===receiver)){key=saved.key;receiver=saved.unit}
  }catch{}
 }
 let autoConnect=false
 if(canRemember&&!ticket&&(!nativeRole||reopening||key)){
  let layout=''
  if(durableShell&&opts.get('sl-saved')==='1')layout=nativeRole
  else if(!nativeRole)try{layout=roleOf(localStorage.getItem(autoKey))}catch{}
  else if(key)try{layout=roleOf(sessionStorage.getItem(autoKey))}catch{}
  if(layout&&(!receiver||receiver===layout)){receiver=layout;autoConnect=true}
 }
 if(location.hash)try{history.replaceState(null,'',location.pathname+(nativeRole?'#sl-device='+nativeRole:''))}catch{}
 if(nativeRole&&!key&&!ticket&&!reopening)ask=true
 // Pausing never queues an input or repeats an approval. Only the host decides
 // whether this display can be remembered, and every cold start reauthenticates.
 let userPaused=false,waitingForHost=false,webUI,webMic,peerTab
 function pauseRetries(){
  if(userPaused){
   userPaused=blocked=false;attempt=0
   present(cn('正在重连','Reconnecting'),cn('正在核对设备身份。','Verifying this device.'))
   connect();return
  }
  if(ready||compare||ask)return
  userPaused=blocked=true;pause()
  present(cn('重连已暂停','Reconnect paused'),cn('点「继续重连」再次连接。','Choose Resume retries to try again.'))
 }
 function changeRole(){
  pause();ticket='';key='';transfer=false;userPaused=false
  chooseLayout((receiver||previous)==='desktop')
  $('info').textContent=langEntry('请扫新用途对应的配对码。切换布局也可在电脑上点「互换布局」。','Scan the new layout code, or choose Swap layouts on the PC.')
 }
 async function forgetLocal(){
  blocked=true;userPaused=false;waitingForHost=false
  const online=ws?.readyState===1&&ready
  if(online)ws.send('leave')
  pause();handoff();keepLayout(false);save('')
  ticket='';previous='';autoConnect=false;transfer=false;receiver=''
  try{peerTab?.postMessage('forget')}catch{}
  let cleared=true
  try{
   for(const storage of [sessionStorage,localStorage])for(const v of [store,roleKey,autoKey])storage.removeItem(v)
   await new Promise((ok,fail)=>{
    const req=indexedDB.deleteDatabase('star-latitude-consent')
    req.onerror=req.onblocked=fail;req.onsuccess=ok
   })
  }catch{cleared=false}
  expired(false)
  $('hint').textContent=cleared?cn('已清除本机配对','Local pairing cleared'):cn('请清除此站点的数据','Clear this site’s data')
  $('info').textContent=cn('如电脑仍显示此设备，请在电脑上点「忘记并断开」。','If the device is still listed on the PC, choose Forget & disconnect there.')
 }
 function receiverOptions(){
  return {
   language:window.latitudePrefs?.language,unit:receiver||previous,
   paused:userPaused,connecting:!blocked&&!ready&&!compare&&waitingForHost,
   canChoose:askRole&&!!(ready||key||autoConnect||previous),
   known:!!(ready||key||autoConnect||previous),
   mic:ws?.stream?{available:true,disabled:true,action:actionLabel('兼容连接','Compatibility mode'),detail:actionLabel('此连接不传麦克风声音，请用电脑麦克风。','Use your PC microphone with this connection.')} :webMic?.state()
  }
 }
 function setupWeb(){
  if(nativeRole||nativeTouch)return
  webMic=window.StarReceiverMic?.create({active:()=>ready&&!window.mobileMode?.demo&&!ws?.stream&&ws?.readyState===1,
   socket:()=>ws,paint:()=>webUI?.paint()})
  webUI=window.StarReceiverWeb?.create({state:receiverOptions,toggle:pauseRetries,closeTimer:()=>hideTimer,
   forget:forgetLocal,choose:changeRole,microphone:event=>webMic?.toggle(event)})
  try{
   peerTab=new BroadcastChannel('sl-receiver-active-v1')
   peerTab.onmessage=({data})=>{
    // A previous tab must not reclaim a display when brought to the foreground.
    // Messages carry no session value, QR or permission.
    if(data==='forget'){
     if(ticket)return
     previous='';userPaused=false;pause();keepLayout(false);save('');expired(false)
    }else if(data==='active'&&!ticket&&!compare&&document.hidden&&!blocked){
     pause();expired(true)
    }
   }
  }catch{}
 }

 let ws,deadline,generation=0,loading=null,mode='',retryTimer,attempt=0,ready=false,blocked=false,wake,uiTimer,hideTimer,loadingFailed=false;
 let layoutKey='',lastShape=null,layoutTimer=0;
 // Layout stays local. Only opted-in recording shares the CSS viewport size. Use
 // CSS pixels (not hardware pixels) and avoid animated hit targets.
 function glassSegments(){
  let raw;
  try{raw=window.viewport?.segments||window.visualViewport?.segments}catch{}
  if(!raw||raw.length<2){
   const lim=getComputedStyle($('limits'));
   raw=[0,1,2].map(i=>Object.fromEntries(['left','top','width','height'].map(k=>[k,parseFloat(lim.getPropertyValue('--glass-'+i+'-'+k))])))
  }
  const boxes=Array.from(raw).filter(s=>[s.left,s.top,s.width,s.height].every(Number.isFinite)&&s.left>=0&&s.top>=0&&s.width>=180&&s.height>=180&&s.left+s.width<=innerWidth+2&&s.top+s.height<=innerHeight+2);
  if(boxes.length<2)return null;
  const gap=boxes.some(a=>boxes.some(b=>b.left-a.left-a.width>=2||b.top-a.top-a.height>=2));
  if(!gap&&navigator.devicePosture?.type!=='folded')return null;
  // Prefer the largest continuous pane. For equally sized panes the first
  // one is the upper display in tabletop mode. Never duplicate controls.
  return boxes.reduce((a,b)=>b.width*b.height>a.width*a.height?b:a)
 }
 // Safari and Home Screen can expose different visual rectangles, including a
 // cropped status bar with a zero env() value. Reserve only missing pixels.
 function housingSide(){
   // Apple: +90 means rotated counterclockwise (top edge now on the left).
   // An unknown angle is not a reason to guess which side can accept taps.
   const a=Number(window.orientation??screen.orientation?.angle)
   return a===90?'left':a===-90||a===270?'right':'both'
 }
 function phoneInsets(root,w,h,top,bottom){
   const sw=Math.min(screen.width,screen.height),sh=Math.max(screen.width,screen.height);
   const ios=/iPhone|iPod/.test(navigator.userAgent);
   const tall=ios&&sh/sw>2;
   if(ios)root.dataset.iphone=standalone?'home':'browser';
   if(!tall||w<=h){
     delete root.dataset.island;
     if(!tall)return [top,bottom];
     const gap=Math.max(0,sh-h);
     const cut=sw>=430?62:sw>=390?59:47;
     // A full-height WebView may transiently return zero top/bottom on rotation.
     const guard=gap<37?cut:gap<95&&standalone?12:0;
     const foot=gap<37?22:standalone?14:6;
     root.style.setProperty('--sl-fallback-top',guard+'px');
     root.style.setProperty('--sl-fallback-bottom',foot+'px');
     return [Math.max(top,guard),Math.max(bottom,foot)]
   }
   root.dataset.island=housingSide();
   root.style.setProperty('--sl-island-depth',Math.max(sw>=390?64:50,parseFloat(getComputedStyle($('limits')).paddingLeft)||0,parseFloat(getComputedStyle($('limits')).paddingRight)||0)+'px');
   return [top,Math.max(bottom,h>=sw-1?12:0)]
 }
 // A Home Screen launch may leave the fixed positioning box one portrait
 // status bar short. screen.* identifies that pattern but never supplies tap
 // coordinates. Only the layout/visual viewport can confirm a usable height.
 let turnHint,turnHintTimer,turnHintShown=false
 function homeViewport(root,v,segment,inset){
  if(!standalone||!/iPhone/.test(navigator.userAgent))return
  const short=Math.min(screen.width,screen.height),long=Math.max(screen.width,screen.height)
  const wide=innerWidth>innerHeight
  const fullWidth=Math.abs(innerWidth-(wide?long:short))<3&&(!v||Math.abs(v.width-innerWidth)<3)
  const keyboard=document.activeElement?.matches('input,textarea,[contenteditable=true]')
  const height=Math.round(Math.max(innerHeight,v?.height||0))
  const gap=(wide?short:long)-height
  const notch=(wide?Math.max(inset('Left'),inset('Right')):inset('Top'))||(short>=440?62:short>=390?59:47)
  const side=wide?notch:0
  // Portrait status-bar blur extends below the physical housing on iOS.
  const top=wide?inset('Top'):Math.max(notch,short>=440?62:short>=390?59:47)+18
  const cut=Math.abs(gap-notch)<=5&&Math.abs(innerHeight-height)<3
  const eligible=long>short*2&&fullWidth&&!segment&&!keyboard&&
   (!v||v.offsetTop<2&&v.offsetLeft<2)&&(Math.abs(gap)<3||cut)
  if(!eligible||!cut){
   clearTimeout(turnHintTimer);turnHintTimer=0;turnHint?.remove();turnHint=null
  }
  if(!eligible){
   if(root.dataset.homeFit)delete root.dataset.homeFit
   return
  }
  const mode=cut?'short':'full'
  if(root.dataset.homeFit!==mode)root.dataset.homeFit=mode
  const bottom=inset('Bottom')||(wide?21:34)
  // iOS often mirrors the camera inset onto the unobstructed end. Reclaim
  // only that duplicate, on the full-width Home Screen dashboard. Retain
  // the actual smaller inset when it differs, and both while rotating.
  const camera=wide&&window.latitudeUnit==='phone'&&(!v||v.width>v.height)?housingSide():'both'
  const l=inset('Left'),r=inset('Right'),mirror=l===r
  const left=camera==='right'&&l<=r?(mirror?0:l):side
  const right=camera==='left'&&r<=l?(mirror?0:r):side
  for(const [k,n] of [['fill',height],['left',left],['right',right],['head',top],['gesture',bottom]]){
   const key='--sl-phone-'+k,val=n+'px'
   if(root.style.getPropertyValue(key)!==val)root.style.setProperty(key,val)
  }
  if(cut&&ready&&!turnHintShown&&!turnHintTimer&&!document.hidden){
   turnHintTimer=setTimeout(()=>{
    turnHintTimer=0
    if(document.hidden||!ready||root.dataset.homeFit!=='short')return
    turnHintShown=true
    turnHint=document.createElement('div')
    turnHint.id='sl-turn-hint';turnHint.setAttribute('role','status')
    turnHint.textContent=langEntry('画面没铺满？请转动手机，再转回来','To fill the screen, rotate your phone and turn it back.')
    document.body.append(turnHint)
    turnHintTimer=setTimeout(()=>{turnHint?.remove();turnHint=null;turnHintTimer=0},5200)
   },1300)
  }
  return {height,left,right,top,bottom}
 }
 function fitViewport(){
   const v=window.visualViewport,root=document.documentElement;
   const applePhone=/iPhone|iPod/.test(navigator.userAgent);
   // A rotated iOS web app can keep the old page scale even when the visual
   // viewport is already the new layout viewport. Only ignore a genuine zoom.
   if(v&&Math.abs(v.scale-1)>.05&&(!applePhone||v.width<innerWidth-2))return;
   const lim=getComputedStyle($('limits')),inset=k=>parseFloat(lim['padding'+k])||0;
   const settling=applePhone&&v&&(innerWidth>innerHeight)!==(v.width>v.height);
   const w=settling?innerWidth:v?.width||innerWidth,h=settling?innerHeight:v?.height||innerHeight,segment=glassSegments();
   const x=settling?0:v?.offsetLeft||0,y=settling?0:v?.offsetTop||0;
   const left=Math.max(inset('Left'),x,segment?.left||0),rawTop=Math.max(inset('Top'),y,segment?.top||0),
     right=Math.max(inset('Right'),innerWidth-x-w,segment?innerWidth-segment.left-segment.width:0),
     rawBottom=Math.max(inset('Bottom'),innerHeight-y-h,segment?innerHeight-segment.top-segment.height:0);
   const home=homeViewport(root,v,segment,inset)
   const [top,bottom]=phoneInsets(root,w,h,home?.top??rawTop,home?.bottom??rawBottom);
   const side=root.dataset.island;
   const edge=side?(parseFloat(root.style.getPropertyValue('--sl-island-depth'))||0):0;
   const l=home?.left??(side&&side!=='right'?Math.max(left,edge):left);
   const rr=home?.right??(side&&side!=='left'?Math.max(right,edge):right);
   const sizes={x:l,y:top,w:Math.max(1,innerWidth-l-rr),h:Math.max(1,(home?.height??innerHeight)-top-bottom),
      left:l,top,right:rr,bottom,edge:Math.max(inset('Left'),inset('Right'),edge)};
   const key=Object.values(sizes).map(n=>Math.round(n)).join(':')+':'+!!segment;
   if(layoutKey===key)return;
   layoutKey=key;
   const before=lastShape,ratio=sizes.w/sizes.h,profile=ratio>2.08?'cinema':ratio>1.42?'wide':ratio>1.12?'tablet':ratio>=.82?'book':ratio>=.62?'slate':'tall';
   lastShape={w:sizes.w,h:sizes.h,profile,split:!!segment};
   root.dataset.shape=profile;
   if(segment)root.dataset.split='pane';else delete root.dataset.split;
   for(const [k,n] of Object.entries(sizes))root.style.setProperty('--sl-'+k,Math.round(n)+'px');
   if(!before)return;
   const focus=document.activeElement;
   if(focus?.matches('input,textarea,[contenteditable=true]'))return;
   if(before.profile===profile&&before.split===!!segment&&Math.abs(sizes.w-before.w)<before.w*.22&&Math.abs(sizes.h-before.h)<before.h*.22)return;
   clearTimeout(layoutTimer);
   layoutTimer=setTimeout(()=>{
    if(document.hidden||matchMedia('(prefers-reduced-motion:reduce)').matches||document.querySelector('.emergency-warning:not([hidden]),.sl-hull-perimeter:not([hidden])'))return;
    const main=document.querySelector('.cockpit:not([hidden])');
    if(!main||main.dataset.quiet==='true'||main.inert)return;
    // Animate decoration, never the pointer geometry, and do not replay ship boot.
    const open=lastShape.w>before.w;
    for(const el of main.querySelectorAll('.ship-ident,.metric-label,.map-head,.qt-copy,.repair-name,.system-line')){
     if(!el.offsetWidth)continue;
     el.animate?.([{opacity:.66,translate:el.matches('.qt-copy')?'0 0':(open?'-5px':'5px')+' 0'},{opacity:1,translate:'0 0'}],
      {id:'sl-reflow',duration:310,easing:'cubic-bezier(.17,.74,.22,1)'})
    }
   },85)
 }
 navigator.devicePosture?.addEventListener?.('change',fitViewport);
 window.screen?.orientation?.addEventListener?.('change',fitViewport);
 for(const k of ['resize','orientationchange','pageshow','fullscreenchange','webkitfullscreenchange'])addEventListener(k,fitViewport)
 window.visualViewport?.addEventListener('resize',fitViewport);window.visualViewport?.addEventListener('scroll',fitViewport);
 new ResizeObserver(fitViewport).observe($('limits'));fitViewport()
 if(/iPhone|iPod/.test(navigator.userAgent)){
  let adjust,late;
  new ResizeObserver(fitViewport).observe(document.documentElement);
  matchMedia("(orientation:landscape)").addEventListener?.("change",fitViewport);
  const settle=()=>{
   clearTimeout(adjust);clearTimeout(late)
   if(document.hidden)return
   fitViewport()
   adjust=setTimeout(fitViewport,330)
   late=setTimeout(fitViewport,900)
  }
  for(const event of ['orientationchange','pageshow','resize','focus','focusout'])addEventListener(event,settle);
  document.addEventListener('visibilitychange',settle)
  settle()
 }
 const callbacks=new Map(),queue=new Map();
 // Native shells interpret this local signal inside their own WebView.
 // It carries only a layout or a reset, never a URL, session key or QR.
 function nativeState(state){
  if(!nativeResume)return
  fetch('/.well-known/star-latitude-receiver/'+state,{headers:{'X-Star-Latitude-Receiver':'1'},
   mode:'same-origin',redirect:'error',credentials:'omit',cache:'no-store',keepalive:true}).catch(()=>{})
 }
 function keepLayout(on){
  autoConnect=on===true&&canRemember
  if(canRemember)try{
   const storage=nativeRole?sessionStorage:localStorage
   if(autoConnect)storage.setItem(autoKey,receiver)
   else storage.removeItem(autoKey)
  }catch{}
 }
 function rememberLayout(){
  if(autoConnect)keepLayout(true)
  nativeState((autoConnect?'keep-':'')+receiver)
 }
 function save(v,keepOther=false,renewOnly=false){
  const old=key
  key=v
  try{
   if(key){sessionStorage.setItem(store,key);sessionStorage.setItem(roleKey,receiver)}
   else{sessionStorage.removeItem(store);sessionStorage.removeItem(roleKey)}
  }catch{}
  if(!remember||keepOther)return
  try{
   if(!key){
    // A stale tab losing its socket must not delete the winner's session.
    if(old&&readResume()?.key===old)localStorage.removeItem(store)
    return
   }
   if(renewOnly&&readResume()?.key!==key)return
   savedAt=Date.now()
   if(askRole)localStorage.setItem(roleKey,receiver)
   localStorage.setItem(store,JSON.stringify({key,unit:receiver,until:savedAt+ttl}))
  }catch{/* Storage can be disabled. Live pairing still works. */}
  if(key)rememberLayout()
 }
 function emit(type,msg){
  const cb=callbacks.get(type);
  if(cb)cb(msg);else queue.set(type,msg)
 }
 function on(type,cb){
  callbacks.set(type,cb);
  if(queue.has(type)){const value=queue.get(type);queue.delete(type);cb(value)}
  return ()=>callbacks.delete(type)
 }
 function present(title,detail,retry=false){
  repaintSkin()
  hideMenuHint()
  $('sl-role').hidden=$('sl-role-connect').hidden=true
  $('link').removeAttribute('data-selecting')
  $('pair-screen').hidden=$('pair-again').hidden=$('recover').hidden=$('manual').hidden=true;clearTimeout(uiTimer);$('actions').hidden=$('tip').hidden=true;
  $('link').classList.remove('ready');$('link').inert=false;$('hint').textContent=title;$('info').textContent=detail;$('retry').hidden=!retry
  $('retry').textContent=actionLabel('重新连接','Reconnect')
  $('pair-input').placeholder=actionLabel('粘贴新配对链接','Paste a new pairing link')
  $('pair-input').setAttribute('aria-label',actionLabel('配对链接','Pairing link'))
  $('pair-again').querySelector('button').textContent=actionLabel('配对','Pair')
  webUI?.paint()
 }
 function renew(){
  if(navigator.wakeLock&&window.isSecureContext&&!document.hidden&&ready&&!wake)
   navigator.wakeLock.request('screen').then(v=>{if(!ready||document.hidden){v.release().catch(()=>{});return}
    wake=v;v.addEventListener('release',()=>{if(wake===v)wake=null})}).catch(()=>{})
 }
 // "hello" and the independent wallpaper message can precede loading idle.js.
 // Keep one socket-scoped, validated packet for the live idle page only.
 let idlePacket,clockVisible=false
 const idleWatchers=new Set()
 function onIdleMedia(cb){
  if(typeof cb!=='function')return ()=>{}
  idleWatchers.add(cb)
  if(idlePacket)cb(idlePacket)
  return ()=>idleWatchers.delete(cb)
 }
 function forgetWallpaper(){
  const visible=!!idlePacket
  idlePacket=undefined;clockVisible=false
  if(visible)for(const cb of idleWatchers)try{cb({kind:'theme',key:'theme',seconds:30,urls:[]})}catch{}
 }
 function applyWallpaper(packet){
  if(!clockVisible||!packet||!Array.isArray(packet.urls)||![5,10,15,30,60,120,300].includes(packet.seconds))return
  const {kind,key,seconds,urls}=packet
  if(kind==='theme'||kind==='builtin'){
   if(urls.length||!(kind==='theme'?key==='theme':['nyx','dawn','veil'].includes(key)))return
  }else{
   if(!['image','video','folder'].includes(kind)||key!==''||!urls.length||urls.length>(kind==='folder'?250:1))return
   const match=typeof urls[0]==='string'&&/^\/sl-idle\/([\w-]{32})\/0$/.exec(urls[0])
   if(!match||!urls.every((url,i)=>url==='/sl-idle/'+match[1]+'/'+i))return
  }
  idlePacket={kind,key,seconds,urls:urls.slice()}
  for(const cb of idleWatchers)try{cb(idlePacket)}catch{}
 }
 function scene(id){
  if(id==='clock')clockVisible=true
  else forgetWallpaper()
  if(ready&&ws?.readyState===1)ws.send(id==='clock'?'clock':'flight')
 }
 // Only use an empty space in the telemetry footer for the first-use cue.
 // The controls never move, and the display menu stays available on a small screen.
 let menuHints,menuTime,menuWidth,menuHeight
 function resizedMenu(){if(innerWidth!==menuWidth||innerHeight!==menuHeight)hideMenuHint()}
 function hideMenuHint(){
  clearTimeout(menuTime)
  menuHints?.disconnect();menuHints=null
  const tip=$('menu-tip')
  tip.hidden=true
  tip.removeAttribute('data-fit')
  $('phone-menu')?.removeAttribute('data-first-use')
  document.removeEventListener('pointerdown',hideMenuHint,true)
  document.removeEventListener('keydown',hideMenuHint,true)
  window.removeEventListener('resize',resizedMenu)
 }
 function suggestMenu(){
  if(window.__shown||menuHints)return
  const menu=$('phone-menu'),bar=$('phone-dashboard')?.querySelector('.system-line'),tip=$('menu-tip')
  if(!menu||!bar)return
  const fields=[...bar.children]
  function place(){
   if(!menuHints)return
   const line=bar.getBoundingClientRect()
   if(!menu.offsetHeight||!line.height||document.hidden||!ready){
    if(window.__shown)hideMenuHint()
    return
   }
   if(!window.__shown){
    window.__shown=true
    const copy=cn('轻点右上角的菜单查看显示选项','Use the menu in the top right for display options')
    tip.setAttribute('aria-label',copy)
    tip.hidden=false
    menu.setAttribute('data-first-use','')
    document.addEventListener('pointerdown',hideMenuHint,{capture:true,passive:true})
    document.addEventListener('keydown',hideMenuHint,true)
    menuWidth=innerWidth;menuHeight=innerHeight
    window.addEventListener('resize',resizedMenu)
    menuTime=setTimeout(hideMenuHint,2120)
   }
   // Widths change with locale, connection, armistice state and font loading.
   // Measure only during this one-off cue. Never cover an occupied cell.
   const occupied=fields.map(n=>n.getBoundingClientRect()).filter(r=>r.width>0).sort((a,b)=>a.left-b.left)
   let start=line.left,width=0,end=line.left
   for(const r of [...occupied,{left:line.right}]){
    if(r.left-end>width){start=end;width=r.left-end}
    end=Math.max(end,r.right||r.left)
   }
   tip.removeAttribute('data-fit')
   const text=width<68?cn('点•••','Menu'):width<145?cn('••• 选项','••• Menu'):cn('轻点 ••• 查看选项','Tap ••• for options')
   if(tip.textContent!==text)tip.textContent=text
   if(line.height<13||line.top<0||line.bottom>innerHeight+1)return
   tip.style.fontSize=Math.min(13,Math.floor(line.height-2))+'px'
   const x=start+width/2,y=line.top+line.height/2
   if(tip.offsetWidth+10>width||x-width/2<0||x+width/2>innerWidth)return
   tip.style.left=x+'px';tip.style.top=y+'px'
   tip.style.color=getComputedStyle(bar).getPropertyValue('--accent').trim()||'currentColor'
   tip.dataset.fit='true'
  }
  menuHints=new ResizeObserver(place)
  for(const part of [menu,bar,...fields])menuHints.observe(part)
  place()
 }
 function reveal(){
  if(!ready||document.hidden)return;
  $('link').classList.add('ready');$('link').inert=true;renew();
  suggestMenu()
 }
 let request=0,waiting=null;
 function finish(status){if(waiting){clearTimeout(waiting.timer);waiting.resolve(status);waiting=null}}
 let alarmId=0
 function updateAlarm(id){
  alarmId=Number.isSafeInteger(id)&&id>0?id:0
  emit('evacuation',alarmId)
 }
 function silenceAlarm(id){
  if(!id||alarmId!==id||!ready||!ws||ws.readyState!==1||document.hidden||window.mobileMode?.demo)return false
  try{ws.send('evac:'+id);return true}catch{return false}
 }
 let voiceReply=null;
 function voiceWake(){
  if(!ready||voiceReply||!ws||ws.readyState!==1||document.hidden||window.mobileMode?.demo)return Promise.resolve(false)
  return new Promise(resolve=>{
   const timer=setTimeout(()=>voiceReply?.(false),1600)
   voiceReply=ok=>{clearTimeout(timer);voiceReply=null;resolve(ok===true)}
   try{ws.send('voice:wake')}catch{voiceReply(false)}
  })
 }
 let pinPending=null;
 function pinView(key){
  if(!ready||pinPending||!ws||ws.readyState!==1||document.hidden||window.mobileMode?.demo)return Promise.resolve(false);
  return new Promise(resolve=>{
   const stop=setTimeout(()=>pinPending?.(false),3400)
   pinPending=ok=>{
    clearTimeout(stop);pinPending=null;
    if(ok===true)window.latitudePrefs[window.latitudeUnit==='desktop'?'desktopPage':'phonePage']=key
    resolve(ok===true)
   }
   try{ws.send('view:'+key)}catch{pinPending(false)}
  })
 }
 let cargoPending=null,cargoSequence=0;
 let minePending=null,refreshPending=null,historyPending=null,sitesPending=null,armsPending=null;
 let quoteSeq=0,quotePending=null
 function stationQuotes(site,refresh=false){
  if(!ready||!ws||ws.readyState!==1||document.hidden||typeof site!=='string'||site!=='@cargo'&&!/^(?:stanton|pyro|nyx)\/[^/\x00-\x1f\x7f]{1,85}$/.test(site))return Promise.resolve(null)
  // A refresh can notify subscribers just before its own reply arrives.
  // Reuse that request instead of cancelling it with the cache read.
  if(quotePending?.site===site&&(!refresh||quotePending.refresh))return quotePending.result
  quotePending?.done(null)
  const id=String(quoteSeq=(quoteSeq+1)%1000000000)
  let finish
  const result=new Promise(resolve=>{finish=resolve})
  const done=x=>{clearTimeout(timer);if(quotePending?.id===id)quotePending=null;finish(x?.key===site?x:null)}
  const timer=setTimeout(()=>done(null),25000)
  quotePending={id,done,site,refresh:refresh===true,result}
  try{ws.send('prices:'+id+':'+(refresh===true?'1':'0')+':'+site)}catch{done(null)}
  return result
 }
 function armsCatalog(stamp=''){
  if(!ready||!ws||ws.readyState!==1||document.hidden||armsPending||typeof stamp!=='string'||!/^\d{0,16}$/.test(stamp))return Promise.resolve(null)
  return new Promise(resolve=>{
   const timer=setTimeout(()=>armsPending?.(null),6000)
   armsPending=x=>{clearTimeout(timer);armsPending=null;resolve(x)}
   try{ws.send('arms-index:'+stamp)}catch{armsPending(null)}
  })
 }
 function siteCatalog(stamp=''){
  if(!ready||!ws||ws.readyState!==1||document.hidden||sitesPending)return Promise.resolve(null);
  if(!/^\d{0,16}$/.test(stamp))return Promise.resolve(null);
  return new Promise(resolve=>{
   const timer=setTimeout(()=>sitesPending?.(null),6000);
   sitesPending=x=>{clearTimeout(timer);sitesPending=null;resolve(x)};
   try{ws.send('site-index:'+stamp)}catch{sitesPending(null)}
  })
 }
 function walletHistory(){
  if(!ready||!ws||ws.readyState!==1||document.hidden||historyPending||window.mobileMode?.demo)return Promise.resolve({state:'offline',sessions:[]});
  return new Promise(resolve=>{
   const off={state:'offline',sessions:[]};
   const timer=setTimeout(()=>historyPending?.(off),4500);
   historyPending=x=>{clearTimeout(timer);historyPending=null;resolve(x)};
   try{ws.send('ledger-history')}catch{historyPending(off)}
  })
 }
 async function miningData(refresh=false){
  if(!ready||ws?.readyState!==1||document.hidden)return null;
  if(refresh){
   if(refreshPending||window.mobileMode?.demo)return null;
   const ok=await new Promise(resolve=>{
    const wait=setTimeout(()=>refreshPending?.(false),27000);
    refreshPending=result=>{clearTimeout(wait);refreshPending=null;resolve(result)};
    try{ws.send('refresh-mine')}catch{refreshPending(false)}
   });
   if(!ok)return null;
  }
  try{return await (await fetch('/mining-50.json',{cache:'no-store'})).json()}catch{return null}
 }
 function cargoPlan(input){
  if(window.mobileMode?.demo||!ready||ws?.readyState!==1||document.hidden||cargoPending)return Promise.resolve({error:'offline'});
  const id=++cargoSequence,body='cargo-plan:'+JSON.stringify({id,input})
  if(new TextEncoder().encode(body).length>1024)return Promise.resolve({error:'size'});
  return new Promise(resolve=>{
   const timer=setTimeout(()=>cargoPending?.close({error:'offline'}),4200)
   cargoPending={id,close:data=>{clearTimeout(timer);cargoPending=null;resolve(data)}}
   try{ws.send(body)}catch{cargoPending.close({error:'offline'})}
  })
 }
 function mineLog(row){
  if(window.mobileMode?.demo||!ready||!ws||ws.readyState!==1||document.hidden||minePending)return Promise.resolve({error:'offline'});
  return new Promise(resolve=>{
   const timer=setTimeout(()=>minePending?.({error:'offline'}),3200);
   minePending=x=>{clearTimeout(timer);minePending=null;resolve(x)};
   try{ws.send('mine:'+JSON.stringify(row||null))}catch{minePending({error:'offline'})}
  })
 }
 function press(key,stamp){
  const phone=window.latitudeUnit==='phone';
  if(window.mobileMode?.demo)return Promise.resolve('UNAVAILABLE');
  if(!ready||document.hidden||ws?.readyState!==1||!stamp||waiting){
   const status=!ready||ws?.readyState!==1?'OFFLINE':document.hidden?'BACKGROUND':!stamp?'WAIT_CONTROL':'PENDING';
   return Promise.resolve(phone?status:'UNAVAILABLE')
  }
  return new Promise(resolve=>{
   const id=String(request=(request+1)%10000000);
   waiting={id,resolve,timer:setTimeout(()=>finish(phone?'NO_REPLY':'UNAVAILABLE'),2600)};
   try{ws.send(['press',key,stamp,id].join(':'))}catch{finish(phone?'OFFLINE':'UNAVAILABLE')}
  });
 }
 let speaker;
 const unlock=document.createElement('button');unlock.type='button';unlock.id='sl-enable-alerts';unlock.hidden=true;
 document.body.append(unlock);
 function syncAudioPrefs(prefs={}){
 const oldAudio=window.latitudePrefs;
 window.latitudePrefs=skinPrefs(prefs);
 window.SLNarration?.setSpeechVolume?.(prefs.speechVolume)
 narration?.setSpeechVolume?.(prefs.speechVolume)
 speaker?.setSpeechVolume?.(prefs.speechVolume)
 if(['briefingOutput','captainOutput','pilotOutput'].some(k=>prefs[k]!==oldAudio?.[k])||(oldAudio?.audioEnabled!==false)!==(prefs.audioEnabled!==false)||(oldAudio?.briefingVoice!==false)!==(prefs.briefingVoice!==false))window.dispatchEvent?.(new Event('sl-audio-prefs'));
 }
 let narration=null
function narrationPacket(packet){
 if(packet?.op==='stop'){narration?.stop();return}
 if(!ready||window.latitudeUnit!=='phone'||window.mobileMode?.demo||window.latitudePrefs?.audioEnabled===false||!window.SLNarration||document.hidden)return
 narration??=window.SLNarration.sink({
  resolve:({name})=>new URL('/v5/'+name,location.origin).href,
  unlock(){unlock.hidden=false;unlock.textContent=actionLabel('点此启用旁白','Enable narration')}
 })
 narration.receive(packet)
}
 function wantsAlerts(){
  return !!(ready&&window.latitudeUnit==='phone'&&window.latitudePrefs?.audioEnabled!==false&&window.latitudePrefs?.phoneSound&&!window.mobileMode?.demo)
 }
 // A gesture can already have unlocked Safari audio. Keep the resulting state
 // discoverable via the existing … menu only, without a permanent status bar.
 function audioStatus(){
  const field=$('sl-alert-state')
  if(!field)return
  field.hidden=!ready||window.latitudeUnit!=='phone'||!!window.mobileMode?.demo
  if(field.hidden)return
  const have=wantsAlerts(),enabled=have&&speaker?.ready(),key=$('sl-alert-resume')
  field.querySelector('strong').textContent=enabled?cn('告警声音已启用','Alert sounds enabled'):have?cn('告警声音待启用','Enable alert sounds'):cn('告警声音未送至此设备','Alerts not routed here')
  field.querySelector('span').textContent=enabled?cn('在电脑的「音频设置」点对应项目的「试听」','Test the selected alert in Audio settings on the PC'):have?cn('轻点启用  播放时请将仪表留在前台','Tap to enable and keep the dashboard in front'):cn('电脑 → 设置 → 音频设置  打开总开关并调高告警音量  将需要的项目选为「手机」','PC → Settings → Audio settings. Turn sound on, raise the level and set an alert to Phone.')
  key.textContent=actionLabel('启用告警声音','Enable alert sounds')
  key.hidden=!have||enabled
 }
 function showSound(){
 audioStatus()
 if(window.latitudePrefs?.audioEnabled===false){narration?.stop();window.SLQuantumMobile?.reset()}
 if(narration?.blocked){unlock.hidden=false;return}
  const expected=wantsAlerts();
  if(!expected){unlock.hidden=true;speaker?.hear(null);return}
  if(!window.StarAlert)return;
  speaker??=window.StarAlert.player(()=>{if(wantsAlerts()){unlock.hidden=false;audioStatus()}});
  speaker?.setSpeechVolume?.(window.latitudePrefs?.speechVolume)
  unlock.textContent=actionLabel('启用告警声音','Enable alert sounds');
  unlock.hidden=speaker.ready()
 }
 let alertStarting=false
 async function unlockAudio(e){
  if(alertStarting||!ready||e?.type==='pointerup'&&e.target?.closest?.('[data-menu],#actions,#sl-enable-alerts'))return
  if(!wantsAlerts()&&!narration?.blocked)return
  if(unlock.hidden&&speaker?.ready())return
 if(narration?.blocked){if(await narration.resume())showSound();return}
 if(!speaker)return;
  alertStarting=true
  try{
   if(await speaker.enable())unlock.hidden=true
   else unlock.textContent=actionLabel('点此重试声音','Tap to retry sound')
  }finally{alertStarting=false;audioStatus()}
 }
 document.addEventListener('pointerup',unlockAudio,{capture:true,passive:true});
 unlock.onclick=unlockAudio;
 if($('sl-alert-resume'))$('sl-alert-resume').onclick=unlockAudio;
 let watchingReplay=false,notifyReplay
 function observeReplay(v){watchingReplay=v===true;notifyReplay?.(watchingReplay&&ready)}
 function pause(){
  forgetWallpaper()
 window.SLReportInbox?.reset()
 window.SLQuantumMobile?.reset()
 narration?.stop()
  webMic?.stop();webUI?.close()
  hideMenuHint()
  observeReplay(false)
  unlock.hidden=true;speaker?.hear(null);
  if(devicePrompt)devicePrompt.cancel();
  if(refreshPending)refreshPending(false);
  if(pinPending)pinPending(false);
  if(cargoPending)cargoPending.close({error:'offline'});
  if(minePending)minePending({error:"offline"});
  historyPending?.({state:'offline',sessions:[]});
  armsPending?.(null);
  sitesPending?.(null);
  quotePending?.done(null);
  finish(window.latitudeUnit==='phone'?'LOST_REPLY':'UNAVAILABLE');
  clearTimeout(deadline);clearTimeout(retryTimer);clearTimeout(uiTimer);clearTimeout(hideTimer);
  ++generation;
  updateAlarm(0);voiceReply?.(false);emit('voice-input-status',null)
  if(ready||callbacks.has('control'))emit('control',{visible:false});
  ready=false;queue.clear();ws?.close(1000);ws=null;
  if(wake){wake.release().catch(()=>{});wake=null}
 }
 function script(file){
  return new Promise((ok,fail)=>{
   if(!/^v5\/[\w-]+\.js$/.test(file))return fail(Error('Unknown module'));
   const tag=document.createElement('script');
   tag.src='/'+file;tag.onload=ok;tag.onerror=fail;
   document.head.append(tag)
  })
 }
 async function verifyDevice(nonce,g){
  if(typeof nonce!=='string'||!/^[A-Za-z0-9_-]{32}$/.test(nonce))return;
  const sock=ws;
  try{
   let result;
   if(nativeTouch){
    const r=await fetch('/.well-known/star-latitude-proof/'+nonce,{headers:{'X-Star-Latitude-Proof':'1'},cache:'no-store',credentials:'omit',mode:'same-origin'});
    if(!r.ok)return;
    result=await r.json()
   }else{
    if(!window.StarDeviceProof)await script('v5/browser-proof.js');
    if(g!==generation||sock!==ws||sock?.readyState!==1)return;
    result=await window.StarDeviceProof.signChallenge(nonce);
   }
   const {key,sig}=result;
   if(typeof key!=='string'||typeof sig!=='string'||g!==generation||sock!==ws||sock?.readyState!==1)return;
   sock.send('proof:'+JSON.stringify({key,sig}));return true;
  }catch{/* Optional. Desktop can still allow the current pairing. */}
 }
 const appleUI=askRole&&!/^(?:zh|yue)(?:-|$)/i.test(navigator.language||'zh')
 const langEntry=(zh,en)=>window.latitudePrefs?.language?cn(zh,en):appleUI?en:zh
 function chooseLayout(desktop=false,mismatch=false){
  // QR secrets stay in memory. Pick the role before a ticket is consumed,
  // and keep the same QR available if the opposite tab was scanned.
  blocked=true;ask=false;compare=false
  receiver=desktop?'desktop':'phone'
  const title=mismatch?langEntry('配对地址与用途不一致','Layout does not match this address'):
    langEntry('这台设备怎么用','Choose this device’s role')
  const prompt=desktop?langEntry('请用电脑「副屏布局」的配对码。可播放任务简报和舰船导览。','Use the Panel layout code for briefings and ship tours.'):
    langEntry('请用电脑「手机布局」的配对码。连接后可在电脑授权触控。','Use the Phone layout code. Approve controls separately on the PC.')
  present(title,prompt)
  $('link').dataset.selecting='1'
  $('sl-role').hidden=$('sl-role-connect').hidden=false
  $('sl-as-phone').textContent=actionLabel('手机仪表盘','Dashboard').replace(' · ','\n')
  $('sl-as-panel').textContent=actionLabel('作为副屏','Second display').replace(' · ','\n')
  $('sl-as-phone').setAttribute('aria-pressed',String(!desktop))
  $('sl-as-panel').setAttribute('aria-pressed',String(desktop))
  $('sl-role-connect').textContent=desktop?actionLabel('连接副屏','Connect display'):actionLabel('连接仪表盘','Connect dashboard')
  if(!ticket&&!key&&!transfer){
   $('manual').hidden=false
   $('manual').textContent=actionLabel('粘贴配对链接','Paste pairing link')
  }
 }
 $('sl-as-phone').onclick=()=>chooseLayout(false)
 $('sl-as-panel').onclick=()=>chooseLayout(true)
 $('sl-role-connect').onclick=()=>{
  if(!askRole||!blocked||!receiver)return
  if(!standalone&&!document.fullscreenElement&&(document.fullscreenEnabled||document.webkitFullscreenEnabled))enterFull().catch(()=>{})
  blocked=false;attempt=0;ask=!ticket&&!key&&!transfer
  present(langEntry('正在连接','Connecting'),langEntry('如出现六位数字，请在电脑上核对。','Check the six digits on the PC if prompted.'))
  connect()
 }
 function wrongLayout(){
  pause();blocked=true;compare=false;ask=false;transfer=false;
  if(key||autoConnect){keepLayout(false);save('');nativeState('clear')}
  if(askRole){chooseLayout(receiver==='desktop',true);return}
  const phone=receiver==='phone';
  present(phone?cn('需要手机仪表盘地址','Phone dashboard address needed'):cn('需要副屏地址','Remote display address needed'),
   phone?cn('按返回键。在电脑配对窗选择「手机布局」，输入该页的地址和端口。','Go back. Enter the address and port under Phone on the PC.'):
   cn('按返回键。在电脑配对窗选择「副屏布局」，输入该页的地址和端口。','Go back. Use the address and port under Panel layout on the PC.'))
 }
 async function hello(v,g){
  if(receiver&&receiver!==v.unit){wrongLayout();return}
  clearTimeout(deadline);
  if(!validKey(v.key)||!roleOf(v.unit)){pause();expired(false);return}
  receiver=v.unit
  clockVisible=true
  waitingForHost=false;userPaused=false
  keepLayout(v.rememberView)
  verifyDevice(v.deviceChallenge,g);
  save(v.key);ticket='';attempt=0;transfer=false;compare=false;ask=false;
  if(standalone)handoff();
  else if(v.install&&appleInstall)handoff(v.install);
  window.latitudeUnit=v.unit==='desktop'?'desktop':'phone';
  syncAudioPrefs(v.displayPrefs||{});
  updateAlarm(v.demo?0:v.evacuation);emit('voice-input-status',v.demo?null:v.voice||null)
  window.slNewsSnapshot=v.news||null;window.SLIdleNews?.set(window.slNewsSnapshot);
  window.StarDisplay?.apply(window.latitudePrefs)
  window.pendingSteady=undefined;
  const config=[v.demo,v.highlights,v.tour,window.latitudeUnit].join('/');
  if(mode&&mode!==config){pause();location.reload();return}
  mode=config;
  document.body.dataset.mode=v.demo?'demo':'live';
  window.mobileMode={demo:!!v.demo,highlights:v.highlights,tour:v.tour};
  present(cn('已连接','Connected'),cn('正在载入仪表','Loading instruments'));
  try{
   loading??=(async()=>{
    // Fetch in parallel and execute once, in the same dependency order as the desktop.
    for(const f of v.code){
     if(!/^v5\/[\w-]+\.js$/.test(f))throw Error('Bad module');
     const l=document.createElement('link');l.rel='preload';l.as='script';l.href='/'+f;document.head.append(l)
    }
    // The two generated/demo sheets are local and loaded once per demo document.
    // Wait before boot so the browser never paints an unstyled ribbon over the HUD.
    if(v.demo)await Promise.all(['v5/demo-titles.css','v5/demo-workbench.css'].map(f=>new Promise((resolve,reject)=>{
     const l=document.createElement('link');l.rel='stylesheet';l.href='/'+f;
     l.onload=()=>resolve();l.onerror=()=>reject(Error('Demo stylesheet unavailable'));
     document.head.append(l)
    })));
    for(const f of v.code)await script(f);
    await window.mobileReady;
    if(!callbacks.has('control'))throw Error('Renderer')
   })();
   await loading
  }catch{
   loadingFailed=true;
    if(g===generation){pause();present(langEntry('仪表未能载入','Dashboard unavailable'),langEntry('已连到电脑，但界面没载入。请点重新连接。','Connected to the PC, but the display did not load. Tap Reconnect.')+' [L07]',true)}
   return
  }
  if(g!==generation||document.hidden)return;
  ready=true;repaintSkin();showSound();observeReplay(watchingReplay);
  if(standalone&&document.documentElement.dataset.iphone)fitViewport()
  webUI?.paint();try{peerTab?.postMessage('active')}catch{}
  emit('control',{visible:true,steady:window.pendingSteady??v.steady});window.pendingSteady=undefined;scene(window.__monitorStats?.id||'clock')
 }
 function expired(taken,rejected=false){
  // Only show the stage of the failure, never the address, key or server message.
  const reason=taken||rejected?'':ticket?
   langEntry('配对码未通过验证。请在电脑打开新码，再扫码连接。','Pairing code not accepted. Open a new code on the PC and scan it.')+' [L03]':
   key||autoConnect?langEntry('上次配对已失效。请重新扫码。','Previous pairing expired. Scan a fresh code.')+' [L04]':''
  if(!taken&&!ticket&&(key||reopening||autoConnect)){keepLayout(false);nativeState('clear')}
  waitingForHost=false;userPaused=false;blocked=true;ticket='';save('',taken);compare=false;ask=false;transfer=false;
  if(standalone)handoff();
  if(askRole){
   chooseLayout((receiver||previous)==='desktop')
   $('hint').textContent=taken?langEntry('已切换到另一页面','Connected in another view'):rejected?langEntry('本次连接未确认','Not confirmed'):langEntry('请在电脑打开配对码','Show the code on the PC')
   if(reason)$('info').textContent=reason
   return
  }
  const title=reopening&&!mode?cn('上次配对已结束','Previous pairing ended'):taken?cn('已切换到另一页面','Connected in another view'):rejected?cn('本次连接未确认','Not confirmed'):cn('连接星纬','Connect to Star Latitude');
  present(title,cn('在电脑打开「手机与平板」，显示配对码后点下方按钮，核对两边数字。','Show the pairing code on your PC, tap below and match the digits on both screens.'));
  $('recover').hidden=$('manual').hidden=false;
  const big=$('pair-screen')
  big.hidden=standalone||!(document.fullscreenEnabled||document.webkitFullscreenEnabled)||!!(document.fullscreenElement||document.webkitFullscreenElement)
  big.textContent=actionLabel('连接并全屏','Connect full screen')
  $('recover').textContent=actionLabel(big.hidden?'在电脑确认连接':'窗口连接',big.hidden?'Confirm on PC':'Connect in window');
  $('manual').textContent=actionLabel('粘贴配对链接','Paste pairing link');
 }
 // Use the same PC, layout, auth and consent when the browser cannot upgrade
 // /display. The transient stream identifier never enters a URL or storage.
 const streamBrowser=()=>!nativeTouch&&!nativeRole&&typeof fetch==='function'&&
   typeof AbortController==='function'&&typeof TextDecoder==='function'&&
   typeof ReadableStream==='function'&&typeof TextEncoder==='function'
 let linkMisses=0,preferStream=false,linkStage=''
 function streamClient(){
  const stop=new AbortController(),enc=new TextEncoder()
  let session='',sending=false,request=null,leave=false
  const waiting=[]
  const submit=(path,data,ctrl)=>fetch(path,{
   method:'POST',headers:{'X-SL-Link':'1','Content-Type':'application/json',...(session?{'X-SL-Session':session}:{})},
   body:JSON.stringify(data),cache:'no-store',redirect:'error',mode:'same-origin',
   // WebKit can emit Origin: null for a no-referrer POST. Send only the
   // origin on this same-origin request so host validation stays strict.
   credentials:'same-origin',referrerPolicy:'origin',signal:ctrl.signal
  })
  const end=(code=1006,drain=false)=>{
   if(client.readyState===3)return
   client.readyState=3;session='';waiting.length=0
   request?.abort();if(!drain)stop.abort();client.bufferedAmount=0
   client.onclose?.({code})
  }
  async function flush(){
   if(sending||!waiting.length||client.readyState!==1)return
   sending=true
   const batch=waiting.splice(0,16)
   const gate=request=new AbortController(),watch=setTimeout(()=>gate.abort(),4600)
   try{
    const res=await submit('/display-input',batch.map(x=>x.value),gate)
    if(res.status!==204)throw Error('link input')
    if(client.readyState===1)client.bufferedAmount-=batch.reduce((size,p)=>size+p.bytes,0)
   }catch{end()}
   finally{clearTimeout(watch);request=null;sending=false}
   if(waiting.length)void flush()
  }
  const client={stream:true,readyState:0,bufferedAmount:0,
   send(value){
    if(client.readyState!==1||typeof value!=='string')throw Error('link unavailable')
    if(value==='leave'){leave=true;return}
    const bytes=enc.encode(value).length
    if(bytes>1024||waiting.length>=64)throw Error('link busy')
    waiting.push({bytes,value});client.bufferedAmount+=bytes
    if(!sending)void flush()
   },
   close(){
    if(client.readyState===3)return
    // Cancel all queued input on navigation. Do not replay a stale touch.
    if(session&&client.readyState===1){
     const gate=new AbortController(),watch=setTimeout(()=>gate.abort(),1000)
     // The response stream owns the channel. Let an explicit leave reach
     // the PC before dropping it, even on a slow network.
     const drain=leave
     void submit('/display-input',drain?['leave','$close']:['$close'],gate).catch(()=>{}).finally(()=>{
      clearTimeout(watch);if(drain)stop.abort()
     })
     if(drain){end(1000,true);return}
    }
    end(1000)
   }
  }
  async function read(){
   const res=await submit('/display-stream',{},stop)
   if(res.status!==200||!res.body?.getReader||!/^application\/x-ndjson\b/i.test(res.headers.get('Content-Type')||''))throw Error('no stream')
   const channel=res.headers.get('X-SL-Session')
   if(!validKey(channel)||stop.signal.aborted)throw Error('no channel')
   const decoder=new TextDecoder(),reader=res.body.getReader()
   session=channel;client.readyState=1;client.onopen?.()
   let carry=''
   while(client.readyState===1){
    const part=await reader.read()
    if(part.done)break
    if(client.readyState!==1)return
    const chunks=(carry+decoder.decode(part.value,{stream:true})).split('\n')
    carry=chunks.pop()
    if(carry.length>8388608)throw Error('stream size')
    for(const line of chunks){
     if(client.readyState!==1)return
     if(!line)continue
     if(line.startsWith('["$')){
      const [event,n]=JSON.parse(line)
      if(event==='$close'){end(Number.isInteger(n)?n:1006);return}
      if(event==='$ping'&&Number.isSafeInteger(n)){client.send('$pong:'+n);continue}
     }
     client.onmessage?.({data:line})
    }
   }
   end()
  }
  void read().catch(()=>end())
  return client
 }
 function missed(sock){
  if(!streamBrowser())return
  linkStage=sock?.sawFrame?'L06':sock?.stream?'L05':sock?.requested?'L02':'L01'
  if(sock?.stream){linkMisses=0;preferStream=false}
  else if(!sock?.sawFrame)linkMisses++
 }
 async function checkReachable(id){
  if(!streamBrowser())return
  const ctrl=new AbortController(),watch=setTimeout(()=>ctrl.abort(),1600)
  try{
   const res=await fetch('/.well-known/sl-receiver-online',{signal:ctrl.signal,mode:'same-origin',
    redirect:'error',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'})
   if(id!==generation||blocked||ready||document.hidden)return
   if(res.status===204&&res.headers.get('X-SL-Receiver')==='1'){
    const stage=linkStage==='L02'?langEntry('电脑已接通，但没有收到配对回应。','The PC accepted the connection but did not reply to pairing.'):
     linkStage==='L05'?langEntry('电脑页面可达，兼容连接没有建成。','The PC is reachable but the compatibility connection failed.'):
     linkStage==='L06'?langEntry('电脑页面可达，已连接的画面中断。','The PC is reachable but the active display disconnected.'):
     langEntry('能打开电脑页面，但实时连接没有建成。','The PC is reachable but the live link failed.')
    $('info').textContent=stage+langEntry('请检查代理或 VPN 设置。',' Check your proxy or VPN settings.')+' ['+(linkStage||'L01')+']'
   }
  }catch{}finally{clearTimeout(watch)}
 }
 function timer(g,ms){
  clearTimeout(deadline);deadline=setTimeout(()=>{if(g===generation){missed(ws);pause();retry()}},ms)
 }
 function retry(){
  clearTimeout(retryTimer);waitingForHost=true;
  if(blocked||document.hidden)return;
  if(++attempt>6&&autoConnect){
   present(cn('等待电脑上线','Waiting for your PC'),cn('请在同一私人网络打开星纬，原地址可用后将自动重连。','Start Star Latitude on the same network. This display will reconnect automatically.'),true);
   retryTimer=setTimeout(connect,Math.min(30000,10000+3000*(attempt-7)));return
  }
  if(attempt>6){waitingForHost=false;present(langEntry('连接已暂停','Connection paused'),langEntry('未能建立实时连接。请检查设备能否打开电脑当前显示的地址。','Live link failed. Check that the address shown on your PC opens on this device.'),true);checkReachable(generation);return}
  present(cn('正在重连','Reconnecting'),cn('请确认电脑和手机仍在同一局域网。','Check both devices are on the same network.'));
  if(attempt>=3)checkReachable(generation)
  retryTimer=setTimeout(connect,Math.min(6000,400*2**(attempt-1)))
 }
 let devicePrompt=null;
 function deviceRequest(id,g){
  if(typeof id!=='string'||!/^[A-Za-z0-9_-]{32}$/.test(id)||devicePrompt||document.hidden||window.mobileMode?.demo)return;
  const sock=ws;
  let timer,box;
  function finish(device){
   if(devicePrompt?.id!==id)return;
   clearTimeout(timer);devicePrompt=null;box?.remove();
   if(g!==generation||ws!==sock||sock.readyState!==1||document.hidden)return;
   const out={};
   for(const k of ['model','chip','os'])if(typeof device?.[k]==='string'&&device[k].trim())out[k]=device[k].trim().slice(0,40);
   const msg='device:'+JSON.stringify({id,device:out});
   sock.send(new TextEncoder().encode(msg).length<=500?msg:'device:'+JSON.stringify({id,device:{}}));
  }
  devicePrompt={id,cancel:()=>finish(null)};
  timer=setTimeout(devicePrompt.cancel,27500);
  if(/StarLatitudeDevice\/6\b/.test(navigator.userAgent)){
   // The app displays its own confirmation before returning any Build fields.
   fetch('/.well-known/star-latitude-device',{headers:{'X-Star-Latitude-Device':'1'},mode:'same-origin',cache:'no-store',credentials:'omit'})
    .then(r=>r.ok?r.json():null).then(finish,()=>finish(null));
   return
  }
  const ua=navigator.userAgent,apple=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const android=/Android ([0-9.]+);\s*(?:[a-z]{2}(?:-[A-Z]{2})?;\s*)?([^;)\n]+?)(?: Build\/[^)]+)?\)/i.exec(ua);
  let device={};
  if(apple){
   // Do not infer hardware from the viewport or the frozen OS token.
   const tablet=/iPad/.test(ua)||navigator.platform==='MacIntel';
   device={model:tablet?'iPad':'iPhone',os:tablet?'iPadOS':'iOS'};
  }else if(android){
   const real=android[2]&&!/^(K|wv|Linux|unknown)$/i.test(android[2]);
   device={model:real?android[2].trim():'',os:'Android'+(real?' '+android[1]:'')};
  }else{finish(null);return}
  box=document.createElement('dialog');box.id='profile-prompt';
  const node=(name,text)=>{const e=document.createElement(name);e.textContent=text;box.append(e);return e};
  node('strong',cn('发送本次设备配置？','Share device details once?'));
  node('p',[device.model,device.os].filter(Boolean).join(' · '));
  node('small',cn('仅发给当前配对电脑的本地诊断页，缺失项可在电脑补填。','Only for local diagnostics on this PC. Fill missing fields on the PC.'));
  node('button',cn('不允许','Decline')).onclick=devicePrompt.cancel;
  node('button',cn('本次允许','Allow once')).onclick=()=>finish(device);
  box.oncancel=devicePrompt.cancel;box.addEventListener('click',e=>e.stopPropagation());
  document.body.append(box);if(box.showModal)box.showModal();else box.setAttribute('open','');
 }
 function connect(){
  if(document.hidden||ws||blocked)return;
  clearTimeout(retryTimer);
  if(!ticket&&!key&&!ask&&!transfer&&!autoConnect){expired(false);return}
  const g=++generation;
  const fallback=streamBrowser()&&(preferStream||linkMisses>=2)
  if(fallback)present(langEntry('正在尝试兼容连接','Trying a compatibility connection'),langEntry('保留当前配对，请稍候。','Keeping your pairing. Please wait.'))
  try{ws=fallback?streamClient():new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/display')}catch{missed({stream:fallback});retry();return}
  const current=ws;
  timer(g,6500);
  current.onopen=()=>{
   if(g!==generation)return;
   const request=ask?{requestInstall:true}:ticket?{pair:ticket}:key?{resume:key}:{};
   compare=ask;ask=false;
   if(!ask&&!compare&&!ticket&&autoConnect)request.rejoin=true
   current.requested=true
   current.send(JSON.stringify({...request,canRemember,...(receiver?{expectedUnit:receiver}:{}),standalone,appleInstall,nativeTouch,webTouch:!nativeTouch&&'indexedDB'in window}))
  };
  // Cache only within this socket. Never display a previous contract's
  // local reference while waiting for this one to be refreshed.
  let contractCache
  function restoreContract(c){
   if(!c?.refRevision){contractCache=undefined;return}
   if(c.reference)contractCache={rev:c.refRevision,id:c.id,title:c.title,data:c.reference}
   else if(contractCache?.rev===c.refRevision&&contractCache.id===c.id&&contractCache.title===c.title)c.reference=contractCache.data
   else contractCache=undefined
  }
  current.onmessage=e=>{
   if(g!==generation||document.hidden)return;
   timer(g,12500);
   const [topic,msg]=JSON.parse(e.data);
   current.sawFrame=true;linkMisses=0;preferStream=!!current.stream
   if(topic==='beat'&&remember&&ready&&key&&Date.now()-savedAt>1800000)save(key,false,true)
   if(topic==='rejoin-proof'&&autoConnect&&!compare&&!ticket){
    verifyDevice(msg,g).then(sent=>{
     if(!sent&&g===generation&&ws===current&&current.readyState===1)current.send('proof:{}')
    })
   }else if(topic==='remember-view'&&key&&canRemember){
    keepLayout(msg);rememberLayout()
   }else if(topic==='sleep'&&autoConnect){pause();retry()}
   else if(topic==='compare'&&compare&&/^\d{6}$/.test(msg)){
    present(cn('核对数字　','Match digits　')+msg,cn('只有两边数字一致，才在电脑上允许连接。','Approve on the PC only if both numbers match.'));
    timer(g,50000)
   }else if(topic==='hello'){
    emit('status',{kind:msg.kind});hello(msg,g);timer(g,12500)
   }else if(topic==='disabled'){pause();expired(false)}
   else if(topic==='idle-media')applyWallpaper(msg)
   else if(topic==='replay-watch')observeReplay(msg)
    else if(topic==='tour-speech'&&ready&&!window.mobileMode?.demo&&(window.latitudeUnit==='desktop'||window.latitudePrefs?.phoneBriefings===true))window.SLStories?.speech?.(msg)
    else if(topic==='brief'&&ready&&!window.mobileMode?.demo)window.SLStories?.queue(msg.key)
    else if(topic==='evacuation'&&ready)updateAlarm(msg)
   else if(topic==='voice-view'&&ready&&!window.mobileMode?.demo&&Number.isSafeInteger(msg?.seq)){
     let result='blocked'
     try{result=callbacks.get('voice-view')?.(msg)||'unavailable'}catch{}
     if(['opened','unchanged','unavailable','blocked'].includes(result))current.send('vreceipt:'+msg.seq+':'+result)
   }
   else if(topic==='report-inbox'&&window.latitudeUnit==='phone'&&!window.mobileMode?.demo){
    window.SLReportInbox?.offer(msg,{en:!!window.StarDisplay?.en,both:['both','dual','bi','bilingual'].includes(window.latitudePrefs?.language)})
   }
   else if(topic==='web-mic'&&!current.stream)webMic?.command(msg)
   else if(topic==='voice-input-status'){emit('voice-input-status',msg)}
    else if(topic==='voice-input-reply'){voiceReply?.(msg)}
    else if(topic==='official-news'){window.slNewsSnapshot=msg||null;window.SLIdleNews?.set(window.slNewsSnapshot)}
   else if(topic==='display-prefs'){syncAudioPrefs(msg||{});window.StarDisplay?.apply(window.latitudePrefs);webUI?.paint();showSound()}
   else if(topic==='qt-music'&&ready&&window.latitudeUnit==='phone'&&!window.mobileMode?.demo){
    window.SLQuantumMobile?.receive(msg,packet=>{
     if(current===ws&&ready&&current.readyState===1)current.send('qt-music:'+JSON.stringify(packet))
    })
   }
   else if(topic==='narration')narrationPacket(msg)
  else if(topic==='flight-alert'&&ready&&!window.mobileMode?.demo&&window.latitudeUnit==='phone'&&window.latitudePrefs?.audioEnabled!==false&&window.latitudePrefs?.phoneSound){if(document.hidden)speaker?.stop();else void speaker?.hear(msg)}
   else if(topic==='device-request')deviceRequest(msg?.id,g)
   else if(topic==='device-cancel'){if(devicePrompt?.id===msg?.id)devicePrompt?.cancel()}
   else if(topic==='mode'){
    // An explicit swap is initiated by the trusted PC. Keep the same slot
    // and session, and request its newly assigned layout on the next load.
    if(key&&(msg?.swapTo==='phone'||msg?.swapTo==='desktop')){
     receiver=msg.swapTo
     if(nativeRole)try{history.replaceState(null,'',location.pathname+'#sl-device='+receiver)}catch{}
     save(key)
    }
    pause();location.reload()
   }
   else if(topic==='steady'){if(ready)emit('control',{visible:true,steady:msg});else window.pendingSteady=msg}
   else if(topic==='mineref')refreshPending?.(msg?.ok)
   else if(topic==='view-saved')pinPending?.(msg)
   else if(topic==='cargo-plan'&&cargoPending&&msg?.id===cargoPending.id)cargoPending.close(msg.data)
   else if(topic==='mine')minePending?.(msg)
   else if(topic==='ledger')historyPending?.(msg)
   else if(topic==='armory')armsPending?.(msg)
   else if(topic==='sites')sitesPending?.(msg)
   else if(topic==='market-updated')window.dispatchEvent(new Event('sl-market-updated'))
   else if(topic==='prices'&&quotePending&&msg?.id===quotePending.id)quotePending.done(msg.quotes)
   else if(topic==='result'&&msg.id===waiting?.id)finish(msg.status)
   else if(topic==='telemetry'){restoreContract(msg?.contract);emit(topic,msg)}
   else if(topic==='hardware'||topic==='status'){
    emit(topic,msg)
   }
  };
  current.onclose=e=>{
   if(g!==generation)return;
   pause();
   if(receiver&&e.code===4006){wrongLayout();return}
   if(e.code===4004){expired(false,true);return}
   if([4001,4003,1008].includes(e.code)){expired(e.code===4001);return}
   missed(current);retry()
  }
 }
 window.monitor={
  onIdleMedia,
 narrate(packet){
  if(ready&&ws?.readyState===1&&!window.mobileMode?.demo){
   try{ws.send('narrate:'+JSON.stringify(packet))}catch{}
  }
 },
   silenceAlarm,onEvacuation:cb=>{on('evacuation',cb);cb(alarmId)},
   voiceWake,onVoiceView:cb=>on('voice-view',cb),onVoice:cb=>on('voice-input-status',cb),
   watchReplay(fn){notifyReplay=fn;fn(watchingReplay&&ready)},
   replayState(value){
    if(!watchingReplay||!ready||ws?.readyState!==1||document.hidden||ws.bufferedAmount>8192)return
    const packet='replay:'+JSON.stringify(value)
    if(new TextEncoder().encode(packet).length<=512)try{ws.send(packet)}catch{}
   },press,pinView,mineLog,cargoPlan,miningData,siteCatalog,armsCatalog,stationQuotes,walletHistory,onTelemetry:cb=>on('telemetry',cb),onHardware:cb=>on('hardware',cb),onTelemetryStatus:cb=>on('status',cb),onControl:cb=>on('control',cb),
   report(s){if(s?.error){loadingFailed=true;pause();present(cn('仪表绘制已暂停','Dashboard paused'),cn('轻点重新连接，再次载入仪表。','Select Reconnect to reload the dashboard.'),true)}
   else if(s?.id)scene(s.id)},reveal};
 function background(){
  if(blocked)return;
  if(compare||ask){pause();expired(false,true);return}
  if(remember&&ready&&key)save(key,false,true);
  pause();present(cn('仪表已暂停','Dashboard paused'),cn('返回此页即可继续。','Return to this page to continue.'))
 }
 function back(){
  if(!blocked&&!document.hidden&&!userPaused){attempt=0;connect();renew()}
 }
 document.addEventListener('visibilitychange',()=>document.hidden?background():back());
 addEventListener('pagehide',background);addEventListener('pageshow',back);addEventListener('online',back);
 document.addEventListener('fullscreenchange',()=>{renew();$('actions').hidden=true});
 $('recover').onclick=()=>{
  pause();ask=true;blocked=false;attempt=0;
  present(cn('等待电脑确认','Waiting for the PC'),cn('请保持此页打开。','Keep this page open.'));connect()
 };
 // Keep the user gesture. Waiting for a round trip before requesting full screen
 // loses transient activation, notably in Safari.
 const fullHint=()=>cn('浏览器未进入全屏。Windows 可按 F11，Mac 可点绿色全屏按钮。','For full screen press F11 on Windows or use the green window button on Mac.')
 const enterFull=()=>{
  const el=document.documentElement
  try{return Promise.resolve((el.requestFullscreen||el.webkitRequestFullscreen).call(el))}
  catch(e){return Promise.reject(e)}
 }
 $('pair-screen').onclick=()=>{
  const full=enterFull()
  $('recover').click()
  full.catch(()=>{if(!ready)$('info').textContent=fullHint()})
 }
 $('manual').onclick=()=>{$('pair-again').hidden=false;$('manual').hidden=true;$('pair-input').focus()};
 $('pair-again').onsubmit=e=>{
  e.preventDefault()
  const entry=$('pair-input'),txt=entry.value.trim();entry.value=''
  try{
   const u=new URL(txt)
   if(u.origin===location.origin&&u.pathname==='/'&&!u.username&&!u.password&&!u.search&&/^#pair=[A-Za-z0-9_-]{32}$/.test(u.hash)){
    pause();save('');ticket=u.hash.slice(6);blocked=false;attempt=0;present(cn('正在配对','Pairing'),cn('请保持此页打开。','Keep this page open.'));connect();return
   }
  }catch{}
  $('info').textContent=cn('请使用当前电脑上的新配对链接。','Use a new pairing link from this PC.')
 }
 $('retry').onclick=()=>{if(loadingFailed){location.reload();return}pause();back()};
 $('leave').onclick=()=>{blocked=true;if(ws?.readyState===1)ws.send('leave');pause();handoff();expired(false);$('hint').textContent=cn('已断开连接','Disconnected')};
 $('back').onclick=()=>$('actions').hidden=true;
 $('fullscreen').hidden=!document.fullscreenEnabled&&!document.webkitFullscreenEnabled;
 $('fullscreen').onclick=async()=>{
   $('actions').hidden=true;
   try{const el=document.documentElement;
    if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    else await enterFull()
   }catch{$('tip').textContent=fullHint();$('tip').hidden=false;clearTimeout(uiTimer);uiTimer=setTimeout(()=>$('tip').hidden=true,4600)}
 };
 document.addEventListener('keydown',e=>{
  if(!ready||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,[contenteditable]'))return
  if(e.key==='F11')return // leave browser controls native
  if(e.key.toLowerCase()==='f'&&!$('fullscreen').hidden)$('fullscreen').click()
 })
 document.addEventListener('click',e=>{
  if(!ready||(e.target.tagName!=='CANVAS'&&!e.target.closest('[data-menu]')))return;
  repaintSkin();$('tip').hidden=true;$('actions').hidden=false;showSound()
  webUI?.paint()
  $('leave').textContent=actionLabel('断开连接','Disconnect')
  $('back').textContent=actionLabel('返回仪表','Dashboard')
  $('fullscreen').textContent=document.fullscreenElement||document.webkitFullscreenElement?actionLabel('退出全屏','Exit full screen'):actionLabel('全屏显示','Full screen');
  clearTimeout(hideTimer);hideTimer=setTimeout(()=>$('actions').hidden=true,4500)
 });
 // A Home Screen launch may have the one-use Safari handoff cookie only.
 // Try that handoff without asking for the same layout a second time.
 setupWeb()
  if(askRole&&(ticket||(!key&&!transfer&&!autoConnect)))chooseLayout(previous==='desktop')
 else connect()
})();
