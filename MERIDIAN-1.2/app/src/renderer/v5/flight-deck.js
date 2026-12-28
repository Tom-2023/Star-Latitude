// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
const FlightDeck=(()=>{
 const label={
  gear:['起落架','GEAR'],door:['舱门控制','DOORS'],lock:['舱门锁','LOCK'],atc:['申请起降','ATC'],dock:['申请对接','DOCK'],cargo:['申请装卸区','LOADING AREA'],
  power:['主电源','POWER'],engine:['引擎','ENGINES'],weapon:['武器供电','WPN POWER'],shield:['护盾供电','SHIELDS'],ready:['飞行准备','FLIGHT READY'],lights:['航灯','LIGHTS'],
  mode:['切换模式','MODE'],nav:['巡航模式','NAV'],scm:['战斗模式','SCM'],vtol:['垂直起降','VTOL'],coupled:['耦合飞行','COUPLED'],gsafe:['过载保护','G-SAFE'],
  hud:['高级显示','ADV HUD'],map:['打开星图','STAR MAP'],ping:['雷达脉冲','PING'],scan:['扫描模式','SCAN'],assist:['接近辅助','PROX ASSIST'],esp:['精准辅助','ESP'],
  doorclose:['只关闭舱门','CLOSE ALL'],dooropen:['只打开舱门','OPEN ALL'],doortoggle:['切换舱门','TOGGLE ALL']
 };
 const doors=new Set(['door','doorclose','dooropen','doortoggle','lock']);
 const deploy=k=>k==='gear'||k==='vtol';
 const movement=k=>deploy(k)&&['DEPLOYING','RETRACTING'].includes(source?.context?.[k]);
 const words={
  noGearEcho:['起落架状态未确认，请查看座舱','GEAR UNCONFIRMED · CHECK COCKPIT'],
  noVtolEcho:['垂直起降状态未确认','VTOL UNCONFIRMED'],noCoupledEcho:['耦合状态未确认','COUPLED MODE UNCONFIRMED'],
  NO_IFCS:['当前飞控不允许切换耦合','COUPLING UNAVAILABLE IN THIS MODE'],NO_COUPLED:['等待耦合状态回传','WAIT FOR COUPLING STATE'],
  noDoorEcho:['舱门回传未变，请目视确认','DOORS UNCONFIRMED · CHECK SHIP'],
  noLockEcho:['锁定回传未变，请目视确认','LOCK UNCONFIRMED · CHECK SHIP'],
  noPowerEcho:['电源状态未改变，请检查座舱','NO POWER CHANGE · CHECK COCKPIT'],noEngineEcho:['引擎状态未改变，请检查座舱','NO ENGINE CHANGE · CHECK COCKPIT'],
  noReadyEcho:['整船启动未确认，请检查座舱','START UNCONFIRMED · CHECK COCKPIT'],
  seatOn:['已落座','SEAT OCCUPIED'],seatOff:['已离座','SEAT VACATED'],gearOn:['起落架已放下','GEAR DOWN'],gearOff:['起落架已收起','GEAR UP'],
  doorOn:['舱门回传为开','DOOR SIGNAL · OPEN'],doorOff:['舱门回传为关','DOOR SIGNAL · SHUT'],lockOn:['舱门已锁定','DOORS LOCKED'],lockOff:['舱门已解锁','DOORS UNLOCKED'],
  zoneOn:['已进入禁火区','ARMISTICE ZONE ENTERED'],zoneOff:['已离开禁火区','ARMISTICE ZONE EXITED'],landOn:['已着陆','TOUCHDOWN'],landOff:['已离地','LIFTOFF'],
  modeNAV:['已切换巡航模式','NAVIGATION MODE'],modeSCM:['已切换战斗模式','SCM MODE'],modeSTEALTH:['已切换隐身模式','STEALTH MODE'],
  qtOn:['进入量子航行','QUANTUM TRAVEL'],qtOff:['量子航行结束','QUANTUM COOLDOWN'],
  cmdatc:['起降申请操作已执行','ATC REQUEST SENT'],cmddock:['对接申请操作已执行','DOCKING REQUEST SENT'],cmdcargo:['装卸申请已发 请核对游戏分配','REQUEST SENT · CHECK IN GAME'],
  cargoRuin:['装卸申请已发 请核对游戏分配','Request sent · check in game'],
  cargoMissing:['装卸申请不可用 请联系货运','Loading unavailable · contact cargo services'],
  warningthr:['推进系统警告','THRUSTER WARNING'],warningpwr:['电源系统警告','POWER WARNING'],warningwpn:['武器系统警告','WEAPONS WARNING'],
  warningshld:['护盾系统警告','SHIELD WARNING'],warningradr:['雷达系统警告','RADAR WARNING'],warningqdrv:['量子引擎警告','QUANTUM DRIVE WARNING'],
  warningcool:['冷却系统警告','COOLING WARNING'],warningprox:['接近警告','PROXIMITY WARNING'],
  LOCKED:['请先解锁舱门','UNLOCK DOORS FIRST'],SHUT:['请先关闭舱门','CLOSE DOORS FIRST'],UNKNOWN:['等待舱门状态回传','WAIT FOR DOOR STATUS'],
  DENIED:['请在电脑配对页允许触控','ENABLE PHONE CONTROL ON PC'],RATE_LIMITED:['操作过快，请稍候','RATE LIMITED'],UNAVAILABLE:['操作未确认，请检查遥测','CHECK TELEMETRY ACTIONS'],
  STALE:['状态已变化，请重新操作','STATE CHANGED'],MAP_INACTIVE:['当前模式不可用','ACTION MAP INACTIVE'],FILTERED:['游戏暂时禁止此操作','BLOCKED BY GAME'],UNKNOWN_ACTION:['此版本未提供该操作','ACTION UNAVAILABLE'],FAILED:['操作未成功','ACTION FAILED']
 };
 // Only the live phone uses these receipts. No missing or inferred action is ever sent.
 const phone=window.latitudeUnit==='phone'&&!!window.mobileMode&&!window.mobileMode.demo;
 const guidance=phone?{
  QT_WAIT:['量子中禁止使用','Unavailable','during quantum travel'],
  PAUSED:['请先关闭游戏暂停菜单','Game paused','Close the pause menu'],
  PILOT_ONLY:['请确认您在驾驶席','Pilot controls unavailable','Check your seat'],
  WAIT_GAME:['请等待游戏状态更新','Waiting for game state','Check the game'],
  WAIT_CONTROL:['请等待操控数据更新','Waiting for controls','Check the PC link'],
  NO_ACTIONS:['未收到可用操作，请检查游戏设置','No actions available','Check Game Telemetry Actions = Yes'],
  NOT_MAPPED:['当前按键不可用，请核对飞行模式','Action unavailable','Check flight mode'],
  OFFLINE:['未发送，请检查手机与电脑连接','Not sent','Check the connection to your PC'],
  BACKGROUND:['未发送，请保持手机页面在前台','Not sent','Keep this page visible'],
  PENDING:['上一操作等待回执，请勿连按','Awaiting reply','Do not press again'],
  NO_REPLY:['回执超时，请先核对游戏状态','Reply timed out','Check in game before tapping again'],
  LOST_REPLY:['连接中断，请先核对游戏状态','Connection lost','Check in game before tapping again'],
  UNAVAILABLE:['操作未确认，请先核对游戏状态','Action unconfirmed','Check in game before tapping again'],
  DENIED:['请在电脑配对页核对触控授权','Check touch access','Review pairing on your PC'],
  PC_DENIED:['电脑未允许本次触控，请查看配对页','Touch request denied','Check pairing on your PC'],
  STALE:['状态已变化，请核对座舱','State changed','Check the cockpit'],
  RATE_LIMITED:['操作过快，请稍候','Too many requests','Please wait'],
  MAP_INACTIVE:['当前操作未启用，请核对游戏模式','Action map inactive','Check game mode'],
  FILTERED:['游戏已拦截，请核对操作条件','Blocked by game','Check the game state'],
  UNKNOWN_ACTION:['游戏不支持此操作，请核对版本','Unsupported action','Check game version'],
  FAILED:['游戏操作失败，请核对座舱','Action failed','Check the cockpit']
 }:{};
 for(const [code,[zh,en,detail]] of Object.entries(guidance))words[code]=[zh,en+(code==='QT_WAIT'?' ':' · ')+detail];
 // Mirror only the known blockers from commandMap, never diagnose a disabled SDK from an empty list.
 function phoneBlock(m,k){
  const x=m.context||{},a=m.control;
  if(a?.locked)return 'DENIED';
  if(m.quantum?.state==='TRAVELING'&&!['map','lights','hud'].includes(k))return 'QT_WAIT';
  if(x.menuOpen===true)return 'PAUSED';
  if(x.game!=='IN_GAME')return 'WAIT_GAME';
  if(x.role!=='PILOT')return 'PILOT_ONLY';
  if(!a?.token||!Array.isArray(a.keys))return 'WAIT_CONTROL';
  return a.keys.length?'':'NO_ACTIONS'
 }
 for(const [k,[zh,en]] of Object.entries(label)){
  words['cmd'+k]??=[zh+'操作已执行',en+' · SENT'];
  words[k+'On']??=[zh+'已开启',en+' ON'];words[k+'Off']??=[zh+'已关闭',en+' OFF'];
 }
 const auxiliary={mobiglas:['已发送手环切换请求','MOBIGLAS TOGGLE SENT'],markfrac:['已标记当前为碎裂','CALIBRATED · FRACTURE'],markextr:['已标记当前为提取','CALIBRATED · EXTRACTION'],minclear:['请对照游戏当前档位','CALIBRATE'],minfract:['已请求切换到碎裂','FRACTURE SENT'],minextract:['已请求切换到提取','EXTRACTION SENT'],minemode:['已请求采矿模式','MINING REQUESTED'],salvmode:['已请求打捞模式','SALVAGE REQUESTED'],flymode:['已请求飞行模式','FLIGHT REQUESTED'],salfrac:['碎裂选择已发送','FRACTURE SENT'],saldiss:['分解选择已发送','DISINTEGRATE SENT'],salcycle:['切换模块已发送','CYCLE MODULE'],minetype:['已请求切换激光模式','LASER TYPE'],salleft:['选择左打捞头','LEFT HEAD'],salright:['选择右打捞头','RIGHT HEAD'],salboth:['选择全部打捞头','ALL HEADS'],salminus:['减小光束间距','DECREASE SPACING'],salplus:['增大光束间距','INCREASE SPACING'],salreset:['云台复位','RESET GIMBAL']};
 for(const [k,text] of Object.entries(auxiliary))words['cmd'+k]=text;
 let earlySeatUntil=0,readyAfter=0,current=null,source=null,stamp='',steady=false,prev='',until=0,open=false,waiting=false,tab=0,lastShip='',lastAt=0,lastToken='',demoTap=null;
 const seen=new Set(),pending=[],held=new Map();
 const make=(cls,tag='div')=>Object.assign(document.createElement(tag),{className:cls});
 // Only an observed station is a match. A route destination, nearby facility
 // or the last-known label after leaving Ruin must not trigger this advice.
 function cargoAtRuin(m){
  const x=m?.context,h=m?.ship,l=m?.location,map=l?.map,port=l?.port;
  if(!h||!m.flags?.hasVehicle||x?.role!=='PILOT'||x.motion!=='SEATED'||x.menuOpen||x.turret||x.op==='TURRET'||m.quantum?.state==='TRAVELING')return false;
  if(![h.className,h.nameEn,h.name,h.nameZh].some(v=>typeof v==='string'&&/^(?:misc[ _-]*)?(?:hull|货轮)[ _-]*c$/i.test(v.trim())))return false;
  if(map?.system&&!/^pyro$/i.test(map.system))return false;
  const site=port?.source==='current'?port:null,local=l?.service?.quality==='onsite'?l.service:null;
  const id=map?.stationId||site?.stationId;
  if(id)return /^(?:pyro:)?RR_P6_LEO$/i.test(id);
  return /^(?:ruin station|废墟(?:空间)?站)$/i.test(String(site?.name||local?.name||map?.site||map?.place||'').trim());
 }
 const cargoHint=(en,compact=false)=>en?(compact?'Hangar or dock? F11 / Comms MFD → Cargo':'Assigned a hangar or dock? Contact cargo services via F11 or the Comms MFD.'):(compact?'分到机库或对接口？F11 或通讯 MFD → 货运':'若分到机库或对接口，请用 F11 或通讯 MFD 直接联系货运服务。');
 const popup=make('brand-surface flight-notice');popup.hidden=true;popup.setAttribute('role','status');popup.setAttribute('aria-live','polite');
 popup.innerHTML='<div class="notice-logo"><img alt=""><i></i></div><div class="notice-copy"><small></small><b></b><span></span></div><div class="notice-tick"></div>';
 const pad=make('brand-surface control-pad');pad.hidden=true;
 pad.innerHTML='<section><header><div><b>飞行控制</b> <small>FLIGHT CONTROLS</small></div><button class="sl-crew-show">舰内 <small>DECK</small></button><button class="ground-help" hidden>地勤服务</button><button data-close aria-label="关闭">返回　×</button></header><nav><button>起降 / ATC</button><button>系统 / SYS</button><button>飞行 / FLT</button><button>辅助 / AUX</button><button>舱门 / BAY</button></nav><main></main><footer><span></span></footer></section>';
 const float=make('native-keys','button');float.type='button';float.hidden=true;float.textContent='飞行控制 / CTRL';
 document.body.append(popup,pad,float);
 const doorActions=[],keys={},shortcuts={},group=Object.keys(label),expected=new Map();
 let states={},gateStatus='';
 const readout=make('gate-receipt');
 readout.innerHTML='<div><small>舱门回传 / DOORS</small><b></b></div><div><small>操作结果 / RECEIPT</small><b aria-live="polite"></b></div>';
 readout.hidden=true;pad.querySelector('main').append(readout);
 const isPower=k=>k==='ready'||k==='power'||k==='engine';
 const powerPending=k=>isPower(k)&&(!!source?.control?.powerPending||[...expected.values()].some(w=>w.power));
 const gatePending=()=>[...expected.keys()].some(k=>doors.has(k));
 const gestureSignature=k=>{
  const {context:x,flight:f,control:a}=source||{};
  return [lastShip,x?.role,x?.op,x?.door,x?.doorLock,x?.gear,x?.vtol,
   x?.power?.main,FlightPower.standby(source),x?.power?.engine,x?.power?.[k],x?.lights,x?.hud,
   f?.ifcs?.coupled,f?.ifcs?.canCouple,f?.ifcs?.gSafe,f?.ifcs?.esp,f?.ifcs?.proximity,f?.masterMode,
   a?.locked,a?.token?.split('-').slice(0,2).join('-')].join('/');
 };
 // Bind a pointer gesture to the state the pilot saw, including toggle-only SDK versions.
 function guardGesture(node,k){
  if(k==='ctrl')return;
  let start='';
  node.addEventListener('pointerdown',()=>{start=gestureSignature(k)});
  node.addEventListener('pointercancel',()=>{start=''});
  node.addEventListener('click',e=>{
   const stale=e.detail&&start&&start!==gestureSignature(k);start='';
   if(stale){e.preventDefault();e.stopImmediatePropagation();notice('STALE',prev,true)}
  },true)
 }
 for(const key of group){
  const b=make('control-key','button');b.type='button';b.dataset.key=key;
  const value=document.createElement('span');b.append(document.createElement('strong'),document.createElement('small'),value);
  b.children[0].textContent=label[key][0];b.children[1].textContent=label[key][1];guardGesture(b,key);b.onclick=()=>{if(key==='door'){tab=4;render()}else press(key)};keys[key]=b;pad.querySelector('main').append(b);
 }
 function show(v){open=!!v&&!!source;pad.hidden=!open;if(open)render()}
 float.onclick=()=>show(true);
 pad.querySelector('[data-close]').onclick=()=>show(false);
 pad.onclick=e=>{if(e.target===pad)show(false)};
 document.addEventListener('keydown',e=>{if(e.key==='Escape')show(false)});
 pad.querySelector('.sl-crew-show').onclick=()=>{show(false);window.ShipAtlas?.open(source?.ship,{map:source?.location?.map,fromHelm:true})};
 const ground=pad.querySelector('.ground-help');
 ground.textContent='地勤服务';ground.hidden=true;
 ground.onclick=()=>{show(false);document.dispatchEvent(new Event('sl-ground-guide'))};
 const tabs=[...pad.querySelectorAll('nav button')];
 tabs.forEach((b,i)=>b.onclick=()=>{tab=i;render()});
 function shortcut(node,key){
  if(!node)return;
  shortcuts[key]=node;node.setAttribute('role','button');node.tabIndex=0;node.dataset.key=key;
  guardGesture(node,key);node.onclick=()=>key==='ctrl'?show(!open):press(key);
  node.onkeydown=e=>{if(!e.repeat&&[' ','Enter'].includes(e.key)){e.preventDefault();node.click()}};
 }
 function connect(strip){
  shortcut(strip.children[0],'gear');shortcut(strip.children[2],'coupled');shortcut(strip.children[3],'vtol');
  // The SDK has one aggregate reading. Never choose direction from that bit.
  const gate=strip.children[1];gate.dataset.key='door';gate.setAttribute('role','group');
  for(const [key,zh,en] of [['doorclose','全关','SHUT'],['dooropen','全开','OPEN']]){
   const button=make('gate-action','button');button.type='button';button.dataset.doorAction=key;
   guardGesture(button,key);
   button.onclick=()=>press(key);gate.append(button);doorActions.push({button,key,zh,en});
  }
  for(const [k,name,sub] of [['lock','舱门锁','LOCK'],['ctrl','飞行控制','CTRL']]){
   const item=make('shortcut');item.innerHTML='<span>'+name+'</span><b>'+sub+(k==='ctrl'?'<svg aria-hidden="true" class="sl-control-arrow" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="miter"><path d="M3 13 13 3M4.5 3H13v8.5"/></svg>':'  ↗︎')+'</b>';if(k==='lock')strip.children[1].after(item);else strip.append(item);shortcut(item,k);
  }
 }
 function dismissNotices(matches){
  for(let i=pending.length-1;i>=0;i--)if(matches(pending[i]))pending.splice(i,1);
  if(current&&matches(current)){popup.hidden=true;current=null;until=0}
 }
 function notice(code,maker,priority=false,powerCheck){
  if(!words[code])return;
  const t=performance.now(),item={code,maker,when:t,powerCheck};
  const family=code.replace(/(On|Off)$/,'');
  for(let i=pending.length-1;i>=0;i--)if(pending[i].code.replace(/(On|Off)$/,'')===family)pending.splice(i,1);
  if(priority||code.startsWith('warning')||code.startsWith('cmd')){
   pending.unshift(item);if(current&&t-current.when>450)until=0;
  }else pending.push(item);
  if(pending.length>10)pending.pop();
 }
 function pop(t,blocked){
  if(blocked){popup.hidden=true;current=null;until=0;return}
  if(t<until)return;
  while(pending.length&&t-pending[0].when>14000)pending.shift();
  current=pending.shift()||null;popup.hidden=true;
  if(!current)return;
  const {code,maker}=current,k=code==='seatOn'?prev:(maker||prev),icon=popup.querySelector('img'),src=Cockpit.logo(k);
  const area=code.startsWith('warning')?'系统警告 / CAUTION':code==='cmdatc'?'空中交通管制 / ATC':code.startsWith('cmd')||code==='cargoRuin'?'操作回执 / COMMAND':'飞行播报 / STATUS';
  popup.dataset.maker=k;popup.dataset.kind=code.startsWith('warning')?'warning':'info';popup.dataset.steady=String(steady);
  const guide=guidance[code],english=!!window.StarDisplay?.en;
  const heading=guide?(english?'FLIGHT CONTROLS':'飞行控制 / CONTROLS'):area;
  popup.querySelector('small').textContent=(source?.source==='demo'?'演示 · ':'')+heading;
  const loading=code==='cargoRuin'||code==='cargoMissing',en=window.StarDisplay?.en;
  popup.dataset.loading=String(loading);
  popup.querySelector('b').textContent=guide&&english?guide[1]:words[code][loading&&en?1:0];
  popup.querySelector('span').textContent=guide&&english?guide[2]:loading?(code==='cargoRuin'?cargoHint(en,true):en?'F11 / Comms MFD → Cargo':'F11 或通讯 MFD → 货运'):words[code][1];
  icon.hidden=!src;if(src)icon.src=src;popup.querySelector('i').textContent=src?'':Cockpit.brands[k]?.[2]||'M';
  const duration=loading?4600:guide?3700:pending.length>2?1650:code==='cmdatc'?3300:2350;
  popup.style.setProperty('--stay',duration+'ms');until=t+duration;
  popup.hidden=false;
 }
 function render(){
  const m=source;if(!m)return;
  const x=m.context||{},p=x.power||{},a=m.control,mode=m.flight?.masterMode;
  const state={gear:({DEPLOYED:'已放下 DOWN',RETRACTED:'已收起 UP',DEPLOYING:'放下中 ↓',RETRACTING:'收起中 ↑'})[x.gear],door:({OPENED:'回传开 OPEN',CLOSED:'回传关 SHUT'})[x.door],lock:({LOCKED:'已锁定 LOCK',UNLOCKED:'已解锁 OPEN'})[x.doorLock],
   lights:x.lights,power:FlightPower.supply(m),engine:p.engine,weapon:p.weapon,shield:p.shield,vtol:({DEPLOYED:true,RETRACTED:false})[x.vtol],gsafe:m.flight?.ifcs?.gSafe,coupled:m.flight?.ifcs?.coupled,mode,nav:mode?mode==='NAV':null,scm:mode?mode==='SCM':null,hud:x.hud,assist:m.flight?.ifcs?.proximity,esp:m.flight?.ifcs?.esp,scan:x.op?x.op==='SCANNING':null};
  states={...state,ready:FlightPower.running(m),gear:({DEPLOYED:true,RETRACTED:false})[x.gear],door:({OPENED:true,CLOSED:false})[x.door],lock:({LOCKED:true,UNLOCKED:false})[x.doorLock]};
  // A manual cockpit action or late telemetry can arrive after the timeout.
  // Clear just the superseded receipt, including any still waiting behind an alert.
  if(current||pending.length)dismissNotices(({code,powerCheck})=>{
   if(code==='DENIED')return !a?.locked&&!!a?.token;
   if(code==='QT_WAIT')return m.quantum?.state!=='TRAVELING';
   if(code==='PAUSED')return x.menuOpen!==true;
   if(code==='PILOT_ONLY')return x.role==='PILOT';
   if(code==='WAIT_GAME')return x.game==='IN_GAME';
   if(code==='WAIT_CONTROL'||code==='NO_ACTIONS')return !!a?.keys?.length;
   if(!powerCheck)return false;
   const lit=states[powerCheck.observe];
   return typeof lit==='boolean'&&lit!==powerCheck.old;
  });
  function color(b,key){
   const lit=states[key],now=performance.now();
   const moving=['DEPLOYING','RETRACTING'].includes(x[key]);
   const phase=expected.has(key)||powerPending(key)||key==='door'&&[...expected.keys()].some(k=>k.startsWith('door'))||moving?'pending':(held.get(key)||0)>now&&typeof lit!=='boolean'?'sent':lit===true?'on':lit===false?'off':Object.hasOwn(states,key)?'unknown':'tap';
   if(b.dataset.state!==phase){b.dataset.state=phase;if(['on','off'].includes(phase))b.setAttribute('aria-pressed',String(phase==='on'));else b.removeAttribute('aria-pressed')}
   if(deploy(key)||doors.has(key)||key==='coupled'||['atc','cargo','dock'].includes(key)){
    const busy=String(phase==='pending'||phase==='sent'&&['atc','cargo','dock'].includes(key));
    if(b.getAttribute('aria-busy')!==busy)b.setAttribute('aria-busy',busy);
    if(b.dataset.hold!==String(steady))b.dataset.hold=String(steady);
   }
   return phase;
  }
  // Expire confirmations even while SYS is closed. Power and engines have no permanent shortcut in that panel.
  for(const [key,w] of expected){
   const now=performance.now();
   // Keep a delayed engine echo associated with the original click.
   const partial=key==='ready'&&FlightPower.supply(m)===true&&p.engine!==true;
   const observed=states[w.observe||key];
   const settled=typeof observed==='boolean'&&w.old!==observed&&(w.target===undefined||w.target===observed);
   if(!settled&&now<w.until+(partial?6500:0))continue;
   if(!settled&&w.accepted&&movement(key)&&now<w.until+21000)continue;
   expected.delete(key);
   if(doors.has(key))gateStatus=settled?'updated':w.accepted?'check':'';
   if(!settled&&w.accepted&&doors.has(key))notice(key==='lock'?'noLockEcho':'noDoorEcho',prev,true);
   if(!settled&&w.accepted&&(deploy(key)||key==='coupled'))notice(key==='gear'?'noGearEcho':key==='vtol'?'noVtolEcho':'noCoupledEcho',prev,true);
   if(!settled&&w.accepted&&w.power){
    const engineOnly=key==='engine'||(key==='ready'&&FlightPower.supply(m)===true);
    notice(engineOnly?'noEngineEcho':key==='ready'?'noReadyEcho':'noPowerEcho',prev,true,{observe:w.observe,old:w.old});
   }
  }
  const ok=k=>enabled(m,k)&&!movement(k)&&(!doors.has(k)||!gatePending())&&!powerPending(k)&&!expected.has(k)&&(held.get(k)||0)<=performance.now();
  shortcuts.lock.lastElementChild.textContent=x.doorLock==='LOCKED'?'已锁 LOCK':x.doorLock==='UNLOCKED'?'未锁 FREE':'—';
  const english=!!window.StarDisplay?.en;
  const lockHint=x.doorLock==='LOCKED'?(english?'Unlock doors':'解锁舱门'):(english?'Lock closed doors':'关闭后落锁');
  shortcuts.lock.title=lockHint;shortcuts.lock.setAttribute('aria-label',lockHint);
  const gate=doorActions[0]?.button.parentElement;
  if(gate){
   const hint=english?'Aggregate signal only. Check individual doors visually.':'仅回传一组舱门状态，请目视确认具体舱门';
   if(gate.title!==hint){gate.title=hint;gate.setAttribute('aria-label',hint)}
   for(const {button,key,zh,en} of doorActions){
    const pending=expected.has(key),can=ok(key),txt=pending?'…':english?en:zh;
    if(button.textContent!==txt)button.textContent=txt;
    button.disabled=waiting||gatePending()||(held.get(key)||0)>performance.now();
    button.setAttribute('aria-disabled',String(!can||button.disabled));
    button.dataset.hold=String(steady);button.setAttribute('aria-busy',String(pending));button.setAttribute('aria-label',label[key][english?1:0]);
    button.title=doorGuard(m,key)==='LOCKED'?(english?'Unlock before opening':'请先解锁舱门'):label[key][english?1:0];
   }
  }
  for(const [key,b] of Object.entries(shortcuts))if(key!=='ctrl'){b.setAttribute('aria-disabled',String(!ok(key)));const phase=color(b,key);if(key==='atc')b.lastElementChild.textContent=phase==='sent'?'已发送 SENT':phase==='pending'?'发送中 …':'ATC  ↗︎'}
  if(!open)return;
  ground.hidden=tab!==0||!document.querySelector('.cockpit:not([hidden]) .service-guide:not([hidden])');
  // Keep the same six cells and handlers. Moving the real buttons keeps
  // keyboard focus order and accessible names in sync with the printed row.
  const separate=window.latitudePrefs?.pilotControls==='independent';
  if(pad.dataset.separate!==String(separate)){
   pad.dataset.separate=String(separate);
   keys.mode.parentElement.insertBefore(keys.mode,separate?keys.scm:keys.nav);
  }
  const middle=separate&&tab===2;
  pad.classList.toggle('sl-mode-row',middle);
  if(tab===1){
   const b=keys.engine,known=typeof p.engine==='boolean';
   const name=separate&&known?(p.engine?['关引擎','ENG OFF']:['开引擎','ENG ON']):label.engine;
   const title=english?name[1]:name[0];
   if(b.firstElementChild.textContent!==title)b.firstElementChild.textContent=title;
   if(b.children[1].textContent!==name[1])b.children[1].textContent=name[1];
  }
  pad.dataset.bay=String(tab===4);readout.hidden=tab!==4;
  if(!readout.hidden){
   const receipt=gatePending()?[...expected.values()].some(w=>w.accepted&&w.observe==='door'||w.accepted&&w.observe==='lock')?'received':'pending':gateStatus;
   const t={pending:['发送中','Sending'],received:['已接收 · 待回传','Awaiting state'],updated:['已收到新状态','State changed'],check:['未确认 · 请目视核对','Verify visually'],failed:['请求未完成','Not accepted']};
   const labels=readout.querySelectorAll('b');
   const text=t[receipt]?.[window.StarDisplay?.en?1:0]||'—';
   if(labels[0].textContent!==(state.door||'—'))labels[0].textContent=state.door||'—';
   if(labels[1].textContent!==text)labels[1].textContent=text;
   readout.dataset.outcome=receipt;
  }
  tabs.forEach((b,i)=>b.setAttribute('aria-selected',String(i===tab)));
  for(const [i,k] of group.entries()){
   const b=keys[k],v=state[k];b.hidden=Math.floor(i/6)!==tab&&!(tab===4&&k==='lock');if(b.hidden)continue;
   if(k==='ready'&&FlightStatus.launchKey(m)!=='ready'){b.hidden=true;continue}
   if(k==='door'){color(b,k);b.disabled=false;b.lastElementChild.textContent=(state.door||'—')+'  ↗︎';continue}
   if(k==='doortoggle'&&(demoTap||a?.keys?.some(v=>v==='doorclose'||v==='dooropen'))){b.hidden=true;continue}
   const active=ok(k);
   b.disabled=waiting||(!active&&!['coupled','lock'].includes(k));b.setAttribute('aria-disabled',String(!active||waiting));const phase=color(b,k);
   const text=k==='engine'&&separate&&typeof v==='boolean'?(v?(english?'Running':'当前已开'):(english?'Stopped':'当前已关')):typeof v==='boolean'?(v?'开启 ON':'关闭 OFF'):v||'';
   b.lastElementChild.textContent=phase==='pending'?(window.StarDisplay?.en?'Awaiting state …':expected.get(k)?.accepted?'已接收 · 待回传':'等待回传 …'):phase==='sent'?'已发送 / SENT':text||(!active?'不可用 / N/A':'点按 / TAP');
  }
  window.SLVoice?.attach(pad)
  const zoneHint=tab===0&&!demoTap&&!a?.locked&&cargoAtRuin(m);
  pad.toggleAttribute('data-loading-hint',zoneHint);
  const receipt=zoneHint&&current?.code==='cargoRuin'?(english?'Sent · Check in game. ':'已发 请核对游戏标记　'):'';
  const hint=zoneHint?receipt+cargoHint(english,true):!demoTap&&tab===4&&a?.keys?.length&&!a.locked?(window.StarDisplay?.en?'One signal for the ship. Check individual doors visually.':'游戏只回传一组状态。全关和全开方向固定，请目视确认各扇舱门。'):demoTap?'预览 / DEMO':a?.locked?'请在电脑配对页允许触控 / ENABLE ON PC':a?.keys?.length?'':'请确认驾驶席和游戏内 Game Telemetry Actions 设置';
  const reason=phone&&!demoTap?phoneBlock(m,'gear'):'';
  const help=reason==='NO_ACTIONS'&&!english?'请核对游戏设置 · Game Telemetry Actions = Yes':reason?words[reason][english?1:0]:hint;
  const foot=pad.querySelector('footer span');if(foot.textContent!==help)foot.textContent=help;
 }
 async function press(k){
  const m=source;
  if(waiting||!m?.flags?.hasVehicle||(!Object.hasOwn(keys,k)&&!Object.hasOwn(auxiliary,k))||document.hidden)return;
  if(k==='mobiglas'&&(demoTap||m.control?.locked||!m.flags.landed||m.context?.landedKnown!==true))return;
  if(movement(k)||doors.has(k)&&gatePending())return;
  const power=isPower(k);
  if((held.get(k)||0)>performance.now()||expected.has(k)||powerPending(k))return;
  if(k==='ready'&&FlightStatus.launchKey(m)!=='ready')return;
  if(phone&&!demoTap&&!m.control?.keys?.includes(k)){
   const reason=phoneBlock(m,k);
   if(reason){notice(reason,prev,true);return}
  }
  const problem=doorGuard(m,k)||(!demoTap&&k==='coupled'&&(m.flight?.ifcs?.canCouple===false?'NO_IFCS':typeof m.flight?.ifcs?.coupled!=='boolean'?'NO_COUPLED':''));
  if(problem){notice(problem,prev,true);return}
  if(!demoTap&&(!m.control?.keys?.includes(k)||k==='cargo'&&m.control.locked)){notice(m.control?.locked?'DENIED':k==='cargo'?'cargoMissing':phone?'NOT_MAPPED':'UNAVAILABLE',prev,true);return}
  if(demoTap){if(Object.hasOwn(auxiliary,k))held.set(k,performance.now()+1050);if(typeof states[k]!=='boolean')held.set(k,performance.now()+1050);demoTap(k);render();return}
  if(!m.control?.token||!window.monitor?.press){notice(phone?'WAIT_CONTROL':'STALE',prev,true);return}
  const observe=k.startsWith('door')?'door':k;
  const old=states[observe],target=k==='doorclose'?false:k==='dooropen'?true:undefined;
  const request={old,observe,target,power,accepted:false,until:performance.now()+(deploy(k)?9000:power||doors.has(k)||k==='coupled'?5500:2400)},unit=lastShip;
  if(power)dismissNotices(n=>n.powerCheck);
  if(doors.has(k))gateStatus='';
  waiting=true;expected.set(k,request);render();
  try{
   const code=await window.monitor.press(k,m.control.token);
   if(unit!==lastShip||expected.get(k)!==request)return;
   if(code==='OK'){request.accepted=true;if(k!=='mobiglas'&&Object.hasOwn(auxiliary,k))notice('cmd'+k,prev,true);if(!power)held.set(k,performance.now()+(k==='mobiglas'?4500:['atc','cargo','dock'].includes(k)?2550:950));if(typeof old!=='boolean'&&!doors.has(k)&&!deploy(k)&&k!=='coupled')expected.delete(k)}
   else {
    expected.delete(k);if(doors.has(k))gateStatus='failed';
    // A denial can beat the next locked frame. Never clear that reply on an old unlocked token.
    const failure=phone&&code==='DENIED'?'PC_DENIED':k==='cargo'&&code==='UNKNOWN_ACTION'?'cargoMissing':Object.hasOwn(words,code)?code:'UNAVAILABLE';
    if(k!=='mobiglas')notice(failure,prev,true)
   }
   if(k==='mobiglas')return code;
  }catch{if(expected.get(k)===request){expected.delete(k);if(doors.has(k))gateStatus='failed';if(k!=='mobiglas')notice('UNAVAILABLE',prev,true)}}finally{waiting=false;render()}
 }
 // An actual change of seat state is required. A fresh mobile connection on foot
 // or a missing vehicle packet must never create a disembark cue.
 const leave=make('brand-surface seat-transfer','section');
 leave.hidden=true;leave.setAttribute('role','status');
 leave.innerHTML='<div class="sl-ribs" aria-hidden="true"></div><div class="transfer-band"><div class="transfer-shaft"><img hidden alt=""><svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M19 47H8V9H32V20M32 36V47H24M19 28H48M39 19L48 28 39 37"/></svg></div><div><small></small><strong></strong><span></span></div></div>';
 document.body.append(leave);
 let occupiedAt=-Infinity,seatTimer=0,settleAt=0,previousMaker='',inside=false,publicArea=null;
 function endTransfer(){
  clearTimeout(seatTimer);seatTimer=0;leave.hidden=true;occupiedAt=-Infinity;settleAt=0;
  inside=false;publicArea=null;previousMaker='';
 }
 function seatTransfer(m,t,blocked){
  const motion=m.context?.motion;
  if(blocked||m.context?.game!=='IN_GAME'||motion==='EVA'){endTransfer();return}
  if(m.flags?.hasVehicle&&(!motion||motion==='SEATED')){
   if(!leave.hidden)endTransfer();
   previousMaker=Cockpit.code(m.ship);
   // A free-standing emplacement has no parent vessel to disembark from.
   if(!m.ship||(previousMaker==='default'&&(m.context?.turret||m.context?.op==='TURRET'))){endTransfer();return}
   occupiedAt=t;inside=false;publicArea=null;return
  }
  // Vacating a seat puts the deck plan in control. Do not announce an exit
  // just for standing up, walking through the hangar or opening a map by hand.
  if(motion!=='ON_FOOT'||!m.flags.onFoot||m.flags.hasVehicle||m.context?.turret){
   publicArea=null;return
  }
  const calm=steady||!!window.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
  if(t-occupiedAt<=2200){
   occupiedAt=-Infinity;settleAt=t+3200;inside=true;
   const map=document.querySelector('.sl-atlas[data-from-seat=true]:not([hidden])');
   if(map&&!calm)map.animate?.([{opacity:.55,transform:'translateY(1.3%) scale(.99)'},{opacity:1,transform:'none'}],{duration:390,easing:'cubic-bezier(.22,.82,.2,1)'});
  }
  if(!inside||m.location?.walkingArea!=='public'){publicArea=null;return}
  const sample=m.frameSeq??m.timestamp??m;
  publicArea??={at:t,sample};
  // The same two-sample 650ms confirmation as Ground.areaGuide. A pause,
  // repeated frame, manual deck selection or loss of link cannot count twice.
  if(t-publicArea.at<650||sample===publicArea.sample)return;
  if(window.ShipAtlas?.fromSeat){
   if(t-publicArea.at>1800)endTransfer();
   return
  }
  inside=false;publicArea=null;settleAt=t+1700;
  leave.dataset.maker=previousMaker;leave.dataset.steady=String(calm);
  const en=!!window.StarDisplay?.en;
  leave.querySelector('small').textContent=en?'NAVIGATION':'导航切换  /  NAV';
  leave.querySelector('strong').textContent=en?'DISEMBARKED':'已离舰';
  leave.querySelector('span').textContent=en?'ON FOOT':'步行导航  /  ON FOOT';
  const emblem=leave.querySelector('img'),symbol=leave.querySelector('.transfer-shaft svg'),logo=Cockpit.logo(previousMaker);
  symbol.style.display=logo?'none':'';emblem.hidden=!logo;
  if(logo){emblem.onerror=()=>{emblem.hidden=true;symbol.style.display=''};emblem.src=logo}
  leave.querySelector('.sl-ribs').innerHTML=typeof ShipPresence!=='undefined'&&!calm?ShipPresence.bands(previousMaker):'';
  leave.hidden=false;
  seatTimer=setTimeout(()=>{leave.hidden=true;seatTimer=0},calm?920:1240);
 }
 function update(m,stale,still,blocked){
  window.ShipAtlas?.observe(m,stale);
  const t=performance.now();steady=!!still;
  if(stale||!m){
   gateStatus='';
   const holdingWalk=inside&&stale&&m?.flags?.onFoot&&!m.flags.hasVehicle&&m.context?.motion==='ON_FOOT';
   if(holdingWalk)publicArea=null;
   else endTransfer();
   earlySeatUntil=0;readyAfter=0;source=null;show(false);float.hidden=popup.hidden=true;pending.length=0;current=null;until=0;held.clear();expected.clear();lastShip='';return}
  seatTransfer(m,t,blocked);
  const ok=m.flags?.hasVehicle;
  source=m;
  if(ok){prev=Cockpit.code(m.ship);pad.dataset.maker=prev}
  const ship=ok?(m.ship?.className||m.ship?.name):'';
  if(ship!==lastShip){gateStatus='';readyAfter=ship?t+285:0;show(false);pending.length=0;held.clear();expected.clear();lastShip=ship;current=null;until=0;popup.hidden=true}
  // The 5.0 feed can mark the actor SEATED seconds before the vehicle channel opens.
  const turretSeat=typeof CrewStation!=='undefined'&&CrewStation.role(m)==='gunner';
  if(turretSeat||m.context?.motion==='ON_FOOT'||m.context?.motion==='EVA')earlySeatUntil=0;
  if(ok&&earlySeatUntil>t&&m.context?.motion==='SEATED'){notice('seatOn',prev);earlySeatUntil=0}
  for(const n of m.reports||[])if(n.id&&!seen.has(n.id)){
   seen.add(n.id);if(seen.size>160)seen.delete(seen.values().next().value);
   if(n.code==='seatOff'){
    earlySeatUntil=0;
    if(t<settleAt||t-occupiedAt<2200)continue;
   }
   // Fire control already shows the active seat. An early seat report may
   // have no parent ship, so it cannot supply an independent brand splash.
   if(n.code==='seatOn'&&turretSeat)continue;
   if(n.code==='seatOn'&&!ok){if(m.context?.motion==='SEATED')earlySeatUntil=t+20000;continue;}
   notice(n.code==='cmdcargo'&&cargoAtRuin(m)?'cargoRuin':n.code,n.maker);
  }
  const emergency=blocked;
  if(emergency)show(false);
  const native=document.getElementById('desktop-dashboard')?.hidden;
  float.hidden=!ok||!native||open||!!emergency;
  if(t-lastAt>110||states.power!==FlightPower.supply(m)||states.engine!==m.context?.power?.engine||lastToken!==m.control?.locked||states.door!==({OPENED:true,CLOSED:false})[m.context?.door]||states.lock!==({LOCKED:true,UNLOCKED:false})[m.context?.doorLock]){lastAt=t;lastToken=m.control?.locked;render()}
  // Include vehicle confirmation and the entire closing sequence on both screens.
  // Do not dequeue then discard a status during boot. Urgent warnings use their own layer.
  if(ok&&((typeof ShipBoot!=='undefined'&&ShipBoot.presenting)||document.querySelector('.ship-boot:not([hidden])'))){
   readyAfter=t+205;
   for(const event of pending)if(event.code==='seatOn')event.when=t;
  }
  if(!emergency&&ok&&t<readyAfter){popup.hidden=true;return}
  if(!leave.hidden){popup.hidden=true;return}
  pop(t,emergency);
 }
 function doorGuard(m,k){
  const c=m?.context||{};
  if((k==='dooropen'||k==='doortoggle')&&c.doorLock!=='UNLOCKED')return c.doorLock==='LOCKED'?'LOCKED':'UNKNOWN';
  if(k==='door'&&c.door!=='OPENED')return c.doorLock==='LOCKED'?'LOCKED':c.door!=='CLOSED'||c.doorLock!=='UNLOCKED'?'UNKNOWN':'';
  if(k==='lock'&&c.doorLock!=='LOCKED')return c.doorLock!=='UNLOCKED'?'UNKNOWN':c.door==='CLOSED'?'':c.door==='OPENED'?'SHUT':'UNKNOWN';
  return '';
 }
 function launch(k){
  if(!k||k!==FlightStatus.launchKey(source))return false;
  press(k);return enabled(source,k);
 }
 const enabled=(m,k)=>(k!=='ready'||FlightStatus.launchKey(m)==='ready')&&!doorGuard(m,k)&&(!!demoTap||m?.control?.keys?.includes(k)===true);
 const state=(k,lit)=>movement(k)||expected.has(k)||powerPending(k)?'pending':(held.get(k)||0)>performance.now()?'sent':lit===true?'on':lit===false?'off':'unknown';
 return {cargoAtRuin,cargoHint,connect,update,notice,guardGesture,holdStill:()=>steady,demo:fn=>{demoTap=fn},show,press,launch,enabled,state};
})();
