// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
(()=>{
 const $=id=>document.getElementById(id),store='star-latitude.021.resume';
 const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
 const nativeTouch=/StarLatitudeAndroid\/(?:4|5|6)\b/.test(navigator.userAgent);
 const appleInstall=!standalone&&(/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1));
 const cn=(zh,en)=>window.StarDisplay?.en?en:zh;
 let ask=false,compare=false,transfer=standalone;
 function handoff(value=''){
   // Temporary one-time transfer ticket for iOS. No game credential, session key or URL.
   if(value&&!/^[A-Za-z0-9_-]{32}$/.test(value))return;
   try{document.cookie='sl_home_'+location.port+'='+value+'; Max-Age='+(value?'600':'0')+'; Path=/display; SameSite=Strict'}catch{}
 }
 let key='',ticket=new URLSearchParams(location.hash.slice(1)).get('pair')||'';
 try{
   key=sessionStorage.getItem(store)||'';
   if(standalone&&!key){const saved=JSON.parse(localStorage.getItem(store)||'null');if(saved?.until>Date.now())key=saved.key;else localStorage.removeItem(store)}
 }catch{}
 if(location.hash)try{history.replaceState(null,'',location.pathname)}catch{}
 let ws,deadline,generation=0,loading=null,mode='',retryTimer,attempt=0,ready=false,blocked=false,wake,uiTimer,hideTimer,loadingFailed=false;
 function fitViewport(){
   const v=window.visualViewport,root=document.documentElement;
   if(v&&Math.abs(v.scale-1)>.05)return;
   const lim=getComputedStyle($('limits')),inset=k=>parseFloat(lim['padding'+k])||0;
   const w=v?.width||innerWidth,h=v?.height||innerHeight,
     offsetLeft=v?.offsetLeft||0,offsetTop=v?.offsetTop||0;
   // Never move the artwork into the safe area. Only inset text and touch controls.
   // VisualViewport may already exclude the keyboard or part of a system inset.
   const left=Math.max(inset('Left'),offsetLeft),top=Math.max(inset('Top'),offsetTop),
     right=Math.max(inset('Right'),innerWidth-offsetLeft-w,0),
     bottom=Math.max(inset('Bottom'),innerHeight-offsetTop-h,0);
   const sizes={x:left,y:top,w:Math.max(1,innerWidth-left-right),h:Math.max(1,innerHeight-top-bottom),
      left,top,right,bottom,edge:Math.max(left,right)};
   for(const [k,n] of Object.entries(sizes))root.style.setProperty('--sl-'+k,Math.round(n)+'px')
 }
 for(const k of ['resize','orientationchange','pageshow','fullscreenchange','webkitfullscreenchange'])addEventListener(k,fitViewport)
 window.visualViewport?.addEventListener('resize',fitViewport);window.visualViewport?.addEventListener('scroll',fitViewport);
 new ResizeObserver(fitViewport).observe($('limits'));fitViewport()
 const callbacks=new Map(),queue=new Map();
 function save(v){
  key=v;
  if(standalone)try{if(v)localStorage.setItem(store,JSON.stringify({key:v,until:Date.now()+43200000}));else localStorage.removeItem(store)}catch{}
  try{if(key)sessionStorage.setItem(store,key);else sessionStorage.removeItem(store)}catch{}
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
  $('pair-again').hidden=$('recover').hidden=$('manual').hidden=true;clearTimeout(uiTimer);$('actions').hidden=$('tip').hidden=true;
  $('link').classList.remove('ready');$('hint').textContent=title;$('info').textContent=detail;$('retry').hidden=!retry
 }
 function renew(){
  if(navigator.wakeLock&&window.isSecureContext&&!document.hidden&&ready&&!wake)
   navigator.wakeLock.request('screen').then(v=>{if(!ready||document.hidden){v.release().catch(()=>{});return}
    wake=v;v.addEventListener('release',()=>{if(wake===v)wake=null})}).catch(()=>{})
 }
 function scene(id){
  if(ready&&ws?.readyState===1)ws.send(id==='clock'?'clock':'flight')
 }
 function reveal(){
  if(!ready||document.hidden)return;
  $('link').classList.add('ready');renew();
  if(!window.__shown){
   window.__shown=true;$('tip').hidden=false;uiTimer=setTimeout(()=>$('tip').hidden=true,2120)
  }
 }
 let request=0,waiting=null;
 function finish(status){if(waiting){clearTimeout(waiting.timer);waiting.resolve(status);waiting=null}}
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
 let minePending=null,refreshPending=null,historyPending=null,sitesPending=null;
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
 function mineLog(row){
  if(window.mobileMode?.demo||!ready||!ws||ws.readyState!==1||document.hidden||minePending)return Promise.resolve({error:'offline'});
  return new Promise(resolve=>{
   const timer=setTimeout(()=>minePending?.({error:'offline'}),3200);
   minePending=x=>{clearTimeout(timer);minePending=null;resolve(x)};
   try{ws.send('mine:'+JSON.stringify(row||null))}catch{minePending({error:'offline'})}
  })
 }
 function press(key,stamp){
  if(window.mobileMode?.demo||!ready||document.hidden||ws?.readyState!==1||!stamp||waiting)return Promise.resolve('UNAVAILABLE');
  return new Promise(resolve=>{
   const id=String(request=(request+1)%10000000);
   waiting={id,resolve,timer:setTimeout(()=>finish('UNAVAILABLE'),2600)};
   try{ws.send(['press',key,stamp,id].join(':'))}catch{finish('UNAVAILABLE')}
  });
 }
 let speaker;
 const unlock=document.createElement('button');unlock.type='button';unlock.id='sl-enable-alerts';unlock.hidden=true;
 document.body.append(unlock);
 function showSound(){
  const expected=ready&&window.latitudeUnit==='phone'&&window.latitudePrefs?.phoneSound&&!window.mobileMode?.demo;
  if(!expected){unlock.hidden=true;speaker?.stop();return}
  if(!window.StarAlert)return;
  speaker??=window.StarAlert.player(()=>{unlock.hidden=false});
  unlock.textContent=cn('启用告警声音','Enable alert sounds');
  unlock.hidden=speaker.ready()
 }
 async function unlockAudio(){
  if(unlock.hidden||!speaker||!ready)return;
  if(await speaker.enable())unlock.hidden=true;
  else unlock.textContent=cn('点此重试声音','Tap to retry sound');
 }
 document.addEventListener('pointerup',unlockAudio,{capture:true,passive:true});
 unlock.onclick=unlockAudio;
 function pause(){
  unlock.hidden=true;speaker?.stop();
  if(devicePrompt)devicePrompt.cancel();
  if(refreshPending)refreshPending(false);
  if(pinPending)pinPending(false);
  if(minePending)minePending({error:"offline"});
  historyPending?.({state:'offline',sessions:[]});
  sitesPending?.(null);
  finish('UNAVAILABLE');
  clearTimeout(deadline);clearTimeout(retryTimer);clearTimeout(uiTimer);clearTimeout(hideTimer);
  ++generation;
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
   sock.send('proof:'+JSON.stringify({key,sig}));
  }catch{/* Optional. Desktop can still allow the current pairing. */}
 }
 async function hello(v,g){
  clearTimeout(deadline);
  verifyDevice(v.deviceChallenge,g);
  save(v.key);ticket='';attempt=0;transfer=false;compare=false;ask=false;
  if(standalone)handoff();
  else if(v.install&&appleInstall)handoff(v.install);
  window.latitudePrefs=v.displayPrefs||{};
  window.StarDisplay?.apply(window.latitudePrefs)
  window.pendingSteady=undefined;
  window.latitudeUnit=v.unit==='desktop'?'desktop':'phone';
  const config=[v.demo,v.highlights,v.tour,window.latitudeUnit].join('/');
  if(mode&&mode!==config){pause();location.reload();return}
  mode=config;
  document.body.dataset.mode=v.demo?'demo':'live';
  window.mobileMode={demo:!!v.demo,highlights:v.highlights,tour:v.tour};
  present('已连接','正在载入仪表');
  try{
   loading??=(async()=>{
    // Fetch in parallel and execute once, in the same dependency order as the desktop.
    for(const f of v.code){
     if(!/^v5\/[\w-]+\.js$/.test(f))throw Error('Bad module');
     const l=document.createElement('link');l.rel='preload';l.as='script';l.href='/'+f;document.head.append(l)
    }
    for(const f of v.code)await script(f);
    await window.mobileReady;
    if(!callbacks.has('control'))throw Error('Renderer')
   })();
   await loading
  }catch{
   loadingFailed=true;
   if(g===generation){pause();present('仪表未能载入','请确认手机能访问电脑，再重新连接。',true)}
   return
  }
  if(g!==generation||document.hidden)return;
  ready=true;showSound();
  emit('control',{visible:true,steady:window.pendingSteady??v.steady});window.pendingSteady=undefined;scene(window.__monitorStats?.id||'clock')
 }
 function expired(taken,rejected=false){
  blocked=true;ticket='';save('');compare=false;ask=false;transfer=false;
  if(standalone)handoff();
  const title=taken?cn('已切换到另一页面','Connected in another view'):rejected?cn('本次连接未确认','Not confirmed'):cn('连接星纬','Connect to Star Latitude');
  present(title,cn('在电脑打开「手机与平板」，显示配对码后点下方按钮，核对两边数字。','Show the pairing code on your PC, tap below and match the digits on both screens.'));
  $('recover').hidden=$('manual').hidden=false;
  $('recover').textContent=cn('在电脑确认连接','Confirm on PC');
  $('manual').textContent=cn('粘贴配对链接','Paste pairing link');
 }
 function timer(g,ms){
  clearTimeout(deadline);deadline=setTimeout(()=>{if(g===generation){pause();retry()}},ms)
 }
 function retry(){
  clearTimeout(retryTimer);
  if(blocked||document.hidden)return;
  if(++attempt>6){present('连接已暂停','确认电脑已开启手机输出，或重新扫码配对。',true);return}
  present('正在重连','请确认电脑和手机仍在同一局域网。');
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
  if(!ticket&&!key&&!ask&&!transfer){expired(false);return}
  const g=++generation;
  try{ws=new WebSocket('ws://'+location.host+'/display')}catch{retry();return}
  const current=ws;
  timer(g,6500);
  current.onopen=()=>{
   if(g!==generation)return;
   const request=ask?{requestInstall:true}:ticket?{pair:ticket}:key?{resume:key}:{};
   compare=ask;ask=false;
   current.send(JSON.stringify({...request,standalone,appleInstall,nativeTouch,webTouch:!nativeTouch&&'indexedDB'in window}))
  };
  current.onmessage=e=>{
   if(g!==generation||document.hidden)return;
   timer(g,12500);
   const [topic,msg]=JSON.parse(e.data);
   if(topic==='compare'&&compare&&/^\d{6}$/.test(msg)){
    present(cn('核对数字　','Match digits　')+msg,cn('只有两边数字一致，才在电脑上允许连接。','Approve on the PC only if both numbers match.'));
    timer(g,50000)
   }else if(topic==='hello'){
    emit('status',{kind:msg.kind});hello(msg,g);timer(g,12500)
   }else if(topic==='disabled'){pause();expired(false)}
       else if(topic==='brief'&&ready&&!window.mobileMode?.demo)window.StrikeBrief?.queue(msg.key,window.latitudeUnit==='desktop'&&msg.full===true)
    else if(topic==='display-prefs'){window.latitudePrefs=msg;window.StarDisplay?.apply(msg);showSound()}
   else if(topic==='flight-alert'&&ready&&!window.mobileMode?.demo&&window.latitudeUnit==='phone'&&window.latitudePrefs?.phoneSound){if(document.hidden)speaker?.stop();else void speaker?.hear(msg)}
   else if(topic==='device-request')deviceRequest(msg?.id,g)
   else if(topic==='device-cancel'){if(devicePrompt?.id===msg?.id)devicePrompt?.cancel()}
   else if(topic==='mode'){pause();location.reload()}
   else if(topic==='steady'){if(ready)emit('control',{visible:true,steady:msg});else window.pendingSteady=msg}
   else if(topic==='mineref')refreshPending?.(msg?.ok)
   else if(topic==='view-saved')pinPending?.(msg)
   else if(topic==='mine')minePending?.(msg)
   else if(topic==='ledger')historyPending?.(msg)
   else if(topic==='sites')sitesPending?.(msg)
   else if(topic==='result'&&msg.id===waiting?.id)finish(msg.status)
   else if(topic==='telemetry'||topic==='hardware'||topic==='status')emit(topic,msg)
  };
  current.onclose=e=>{
   if(g!==generation)return;
   pause();
   if([4001,4003,1008].includes(e.code)){expired(e.code===4001);return}
   retry()
  }
 }
 window.monitor={press,pinView,mineLog,miningData,siteCatalog,walletHistory,onTelemetry:cb=>on('telemetry',cb),onHardware:cb=>on('hardware',cb),onTelemetryStatus:cb=>on('status',cb),onControl:cb=>on('control',cb),
   report(s){if(s?.error){loadingFailed=true;pause();present('仪表绘制已暂停','轻点重新连接，再次载入仪表。',true)}
   else if(s?.id)scene(s.id)},reveal};
 function background(){
  if(blocked)return;
  if(compare||ask){pause();expired(false,true);return}
  if(standalone&&ready&&key)save(key);
  pause();present('仪表已暂停','返回此页即可继续。')
 }
 function back(){
  if(!blocked&&!document.hidden){attempt=0;connect();renew()}
 }
 document.addEventListener('visibilitychange',()=>document.hidden?background():back());
 addEventListener('pagehide',background);addEventListener('pageshow',back);addEventListener('online',back);
 document.addEventListener('fullscreenchange',()=>{renew();$('actions').hidden=true});
 $('recover').onclick=()=>{
  pause();ask=true;blocked=false;attempt=0;
  present(cn('等待电脑确认','Waiting for the PC'),cn('请保持此页打开。','Keep this page open.'));connect()
 };
 $('manual').onclick=()=>{$('pair-again').hidden=false;$('manual').hidden=true;$('pair-input').focus()};
 $('pair-again').onsubmit=e=>{
  e.preventDefault()
  const entry=$('pair-input'),txt=entry.value.trim();entry.value=''
  try{
   const u=new URL(txt)
   if(u.origin===location.origin&&u.pathname==='/'&&!u.username&&!u.password&&!u.search&&/^#pair=[A-Za-z0-9_-]{32}$/.test(u.hash)){
    pause();save('');ticket=u.hash.slice(6);blocked=false;attempt=0;present('正在配对','Connecting');connect();return
   }
  }catch{}
  $('info').textContent='请使用当前电脑上的新配对链接 / Use a new link from this PC'
 }
 $('retry').onclick=()=>{if(loadingFailed){location.reload();return}pause();back()};
 $('leave').onclick=()=>{blocked=true;if(ws?.readyState===1)ws.send('leave');pause();handoff();expired(false);$('hint').textContent=cn('已断开连接','Disconnected')};
 $('back').onclick=()=>$('actions').hidden=true;
 $('fullscreen').hidden=!document.fullscreenEnabled&&!document.webkitFullscreenEnabled;
 $('fullscreen').onclick=async()=>{
   $('actions').hidden=true;
   try{const el=document.documentElement;
    if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    else await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)
   }catch{}
 };
 document.addEventListener('click',e=>{
  if(!ready||(e.target.tagName!=='CANVAS'&&!e.target.closest('[data-menu]')))return;
  $('tip').hidden=true;$('actions').hidden=false;
  $('fullscreen').textContent=document.fullscreenElement||document.webkitFullscreenElement?'退出全屏':'全屏显示';
  clearTimeout(hideTimer);hideTimer=setTimeout(()=>$('actions').hidden=true,4500)
 });
 connect()
})();