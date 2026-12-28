// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
const FlightPages=(()=>{
 const phases={sunrise:'日出 SUNRISE',sunset:'日落 SUNSET',morning:'上午 AM',noon:'正午 NOON',afternoon:'午后 PM',evening:'傍晚 EVE',night:'夜间 NIGHT',dawn:'黎明 DAWN',dusk:'暮光 DUSK',polarDay:'极昼 POLAR DAY',polarNight:'极夜 POLAR NIGHT'};
 const primary={power:['主电源','MAIN'],engine:['引擎','ENG'],weapon:['武器','WPN'],shield:['护盾','SHLD']};
 const secondary={qdrv:['量子','QDRV'],cooling:['散热','COOL'],life:['生命','LIFE'],gravity:['重力','GRAV'],sensors:['传感','SNS'],shieldGen:['发生器','GEN'],emitters:['发射器','EMIT']};
 const num=v=>Number.isFinite(v)?String(Math.round(v)):'—';
 const status=v=>v===true?'ON':v===false?'OFF':'—';
 function mount(host,n,desktop,render,launchPlan){
  const tabs=document.createElement('nav');tabs.className='flight-pages';tabs.hidden=true;
  const pages=['home','flight','combat','cargo'];
  tabs.innerHTML=['总览 <small>HOME</small>','飞行 <small>FLIGHT</small>','战斗 <small>COMBAT</small>','货运 <small>CARGO</small>'].map((x,i)=>'<button data-page="'+pages[i]+'">'+x+'</button>').join('');
  const rail=document.createElement('div');rail.className='side-instrument';
  const bar=document.createElement('div');bar.className='switch-nav';
  bar.innerHTML='<b class="section-name"></b><button data-view="nav">导航 <small>NAV</small></button><button data-view="power">系统 <small>SYS</small></button>';
  // Reuse the NAV/SYS rail so maker-specific stagger, scan and press feedback
  // apply to this local-only action. It never reaches the game control IPC.
  const cabinKeys=[];
  function cabinButton(){
   const b=document.createElement('button');
   b.type='button';b.className='sl-cabin';b.dataset.cabin='';
   b.setAttribute('aria-haspopup','dialog');
   b.title=window.StarDisplay?.en?'Ship decks and loadout':'舰船舱图与武备';
   b.setAttribute('aria-label',b.title);
   b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.65"><path d="M2 9 12 3l10 6-10 5.6zM2 13l10 5.5L22 13M2 17l10 5 10-5"/></svg><span>'+(window.StarDisplay?.en?'Deck':'舱图')+'</span>';
   b.onclick=()=>{
    if(b.disabled||!lastModel?.flags?.hasVehicle||!lastModel.ship)return;
    showTabs(false);
    window.ShipAtlas?.open(lastModel.ship,{map:lastModel.location?.map,demo:lastModel.source==='demo',fromHelm:true});
   };
   cabinKeys.push(b);
   return b;
  }
  if(!desktop||host.id==='phone-dashboard'){
   bar.insertBefore(cabinButton(),bar.querySelector('[data-view]'));
   if(!desktop)n.qswitch.after(cabinButton());
  }
  const forecast=document.createElement('div');forecast.className='solar-read';
  const power=document.createElement('div');power.className='power-board';
  power.innerHTML='<div class="power-grid">'+Object.entries(primary).map(([k,a])=>'<button data-circuit="'+k+'"><span>'+a[0]+' <small>'+a[1]+'</small></span><strong>—</strong><i></i></button>').join('')+'</div><div class="feed-bus"><i></i><small>系统状态　SYSTEMS</small><i></i></div><div class="circuit-leds">'+Object.entries(secondary).map(([k,a])=>'<div data-led="'+k+'"><i></i><span>'+a[0]+'</span><small>'+a[1]+'</small></div>').join('')+'</div>';
  n.map.before(rail);rail.append(bar,n.map,power,forecast);
  n.map.querySelector('.map-head').hidden=true;
  // Share the original four guarded circuits. There is only one owner and one
  // click handler per circuit, including while the combat sheet is open.
  const isEn=()=>!!window.StarDisplay?.en;
  const circuits=Utility.popup(host,'combat-power',isEn()?'Power':'电源管理','POWER');
  const powerKey=document.createElement('button');powerKey.type='button';powerKey.className='combat-power-key';powerKey.hidden=true;
  powerKey.setAttribute('aria-haspopup','dialog');powerKey.title=isEn()?'Open power panel':'打开电源面板';
  powerKey.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M11 1 4 11h5l-1 8 8-11h-6z" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round"/></svg>'+(isEn()?'PWR':'电源');
  bar.append(powerKey);
  circuits.foot.textContent=isEn()?'Main · Engines · Weapons · Shields    /    Other circuits are read only':'主电、引擎、武器、护盾可切换　·　其余系统仅显示状态';
  if(isEn())circuits.panel.querySelector('header button').textContent='Back  ×';
  powerKey.onclick=()=>{
   if(powerKey.hidden||powerKey.disabled||page!=='combat'||!lastModel?.flags?.hasVehicle)return;
   showTabs(false);circuits.panel.hidden=false;render();
  };
  const combat=document.createElement('section');combat.className='battle-data';
  combat.innerHTML='<div class="battle-top"><span>防御 <small>DEFENSE</small></span><small class="battle-preset"></small><small class="battle-mode"></small></div><div class="battle-body"><div class="shield-scan"></div><div class="battle-ammo"><div><span>热诱弹 <small>DECOY</small></span><b>—</b></div><div><span>噪声场 <small>NOISE</small></span><b>—</b></div></div></div><div class="battle-low"></div>';
  const simple=()=>document.documentElement.dataset.instruments==='simple';
  let simpleBefore=simple();
  const compactTape=document.createElement('div');compactTape.className='sl-old-tape battle-low';combat.append(compactTape);
  const battleTape=FlightStatus.ribbon(combat.querySelector('.battle-low'));
  const cargo=document.createElement('section');cargo.className='cargo-data';
  cargo.innerHTML='<div class="cargo-stats"><div><span>额定货舱 <small>CAPACITY</small></span><strong></strong></div><div><span>运输目标 <small>OBJECTIVES</small></span><strong></strong></div></div><div class="cargo-progress"><i></i></div><div class="cargo-job"><small>跟踪任务 / CONTRACT</small><b></b><span></span></div><div class="cargo-stop"></div>';
  rail.before(combat,cargo);host.append(tabs);
  const loader=document.createElement('button');loader.className='cargo-request';loader.dataset.key='cargo';loader.textContent='申请装卸区 / LOADING AREA';
  FlightDeck.guardGesture(loader,'cargo');
  loader.onclick=()=>{if(!loader.hidden&&!loader.disabled&&page==='cargo')FlightDeck.press('cargo')};
  const end=document.createElement('div');end.className='cargo-end';cargo.append(end);end.append(cargo.querySelector('.cargo-stop'),loader);
  // A local help surface, never a second command. The game chooses the
  // destination and does not return allocation or autoload progress to us.
  const tip=document.createElement('button');tip.type='button';tip.className='sl-loading-tip';tip.hidden=true;
  tip.setAttribute('aria-haspopup','dialog');cargo.append(tip);
  const how=Utility.popup(host,'sl-loading-help','装卸区申请','F11 / COMMS MFD');
  function loadingSteps(){
   const en=isEn(),locked=!!lastModel?.control?.locked,missing=!FlightDeck.enabled(lastModel,'cargo');
   const title=en?'Request a loading area':'申请装卸区';
   const close=how.panel.querySelector('header button');
   close.textContent=en?'Back　×':'返回　×';close.setAttribute('aria-label',en?'Back':'返回');
   how.panel.setAttribute('aria-label',title);write(how.panel.querySelector('header strong'),title);
   const lines=en?[
    locked?'Touch control is off. Allow it on the paired PC or use in-game Comms.':missing?'No dedicated loading action is available. No request was sent.':'Check your in-game marker. A hangar or docking collar is for berthing.',
    'Open Comms (default F11) or the Comms MFD. Hail the station’s cargo or loading service directly, if listed.',
    'Wait for a loading zone marker. Follow the station’s instructions. A freight elevator alone does not confirm automatic loading.',
    'If the action is missing, check Options → Comms, FOIP, VR & Head Tracking → Game Telemetry Actions → Yes.'
   ]:[
    locked?'触控未授权。请在电脑配对页允许触控，或使用游戏内通讯。':missing?'当前没有独立装卸区指令，未发出申请。':'先看游戏内的分配标记。机库和对接口用于停靠。',
    '打开通讯（默认 F11）或通讯 MFD。如列表里有本站货运或装卸服务，直接呼叫该项。',
    '等游戏标出装卸区，再按站点提示操作。看到货梯不代表已获自动装卸区。',
    '缺少操作时，在游戏选项 → 通讯、面部捕捉、VR 和头瞄中，将「游戏遥测操作」设为「是」。'
   ];
   how.body.replaceChildren(...lines.map(line=>Object.assign(document.createElement('p'),{textContent:line})));
   write(how.foot,en?'Cargo → F11 tip · This guide sends no request.':'货运页 → F11 提示可重看，本说明不会发送请求。');
   how.body.scrollTop=0;
  }
  tip.onclick=()=>{
   if(tip.hidden||tip.disabled||page!=='cargo')return;
   showTabs(false);loadingSteps();how.panel.hidden=false;
  };
  // Local navigation, deliberately outside FlightDeck's [data-key] dispatch.
  function routeKey(where){
   const b=document.createElement('button');
   b.type='button';b.className='sl-route-key';b.dataset.planFrom=where;
   b.setAttribute('aria-haspopup','dialog');
   b.title=isEn()?'Route planner':'航线规划 / Route planner';
   b.setAttribute('aria-label',b.title);
   b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="5" cy="17" r="2.6"/><circle cx="19" cy="7" r="2.6"/><path d="M7.6 17h7.2a2.5 2.5 0 0 0 0-5H9.2a2.5 2.5 0 0 1 0-5h7.2"/></svg>'+
    (isEn()?'Route':'航线 <small>PLAN</small>');
   b.onclick=()=>{
    if(!b.hidden&&!b.disabled&&lastModel?.flags?.hasVehicle){
     showTabs(false);launchPlan(b);
    }
   };
   return b;
  }
  const cruisePlan=routeKey('cruise'),cargoPlan=routeKey('cargo');
  bar.insertBefore(cruisePlan,bar.querySelector('[data-view]'));
  end.insertBefore(cargoPlan,loader);
  const cargoList=document.createElement('button');
  cargoList.type='button';cargoList.className='sl-cargo-key';cargoList.hidden=true;
  cargoList.setAttribute('aria-haspopup','dialog');
  cargoList.onclick=()=>{if(!cargoList.hidden&&!cargoList.disabled){showTabs(false);window.SLCargoPlan.open()}};
  const capacityRow=cargo.querySelector('.cargo-stats');
  const actions=document.createElement('nav'),marketKey=document.createElement('button');
  actions.className='sl-cargo-actions';
  marketKey.className='sl-cargo-key sl-market-key';
  marketKey.type='button';marketKey.hidden=true;
  marketKey.setAttribute('aria-haspopup','dialog');
  marketKey.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="m2 7 9-5 9 5-9 5-9-5Zm0 0v10l8 4m1-9v5"/><circle cx="16.5" cy="16" r="4"/><path d="m19.4 19 3 3"/></svg>';
  const keyLabel=(key,cn,en,briefCN,briefEN)=>{
   const full=document.createElement('i'),short=document.createElement('i');
   key.append(full,short);
   return english=>{
    const label=english?en:cn;
    if(key.title===label)return;
    key.title=label;key.setAttribute('aria-label',label);
    full.textContent=label;short.textContent=english?briefEN:briefCN;
   }
  };
  const updateMarket=keyLabel(marketKey,'矿物与商店','Minerals & shops','查货价','Prices');
  const updateManifest=keyLabel(cargoList,'合约配载','Manifest','配载','Load');
  marketKey.onclick=()=>{
   if(marketKey.disabled||marketKey.hidden||page!=='cargo'||!lastModel?.flags?.hasVehicle)return;
   showTabs(false);
   window.SLCargoMarket?.open({host,trigger:marketKey,model:lastModel});
  };
  actions.append(cargoList,marketKey);
  capacityRow.insertBefore(actions,capacityRow.lastElementChild);
  const job=cargo.querySelector('.cargo-job'),detail=Utility.popup(host,'job-detail','跟踪任务','CONTRACT');
  job.setAttribute('role','button');job.tabIndex=0;job.title='展开完整任务 / DETAILS';
  let spokenContract=false;
  function showContract(){
    if(window.SLContractCard){detail.panel.hidden=false;window.SLContractCard.update(detail,lastModel);return}
    const c=lastModel?.contract;if(!c?.title&&!c?.objective)return;detail.panel.hidden=false;detail.body.replaceChildren();for(const line of [c.title,c.giver,c.objective,Number.isFinite(c.completed)&&c.total>0?c.completed+' / '+c.total:''])if(line){let p=document.createElement('p');p.textContent=line;detail.body.append(p)}
    const tag=[c.title,c.objective,c.giver].join(' '),target=/tactical strike|战术打击|战术小队|gabe windell/i.test(tag)?'tsg':window.FieldAtlas?.match(tag);
    if(target&&window.FieldAtlas){
     const open=document.createElement('button');open.type='button';open.className='sl-job-brief';
     open.textContent=window.StarDisplay?.en?(target==='tsg'?'▶  Strike briefing':'Open mission map'):(target==='tsg'?'▶　战术打击群 · 行动简报':'查看任务地图');
     open.onclick=()=>{detail.close();FieldAtlas.open(target,{brief:true})};detail.body.append(open)
    }
   };
  job.onclick=showContract;
  end.firstChild.onclick=()=>job.click();
  job.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();job.click()}};
  const showTabs=visible=>{const opening=visible&&tabs.hidden;tabs.hidden=!visible;if(opening)Cockpit.motion?.page(tabs);n.mode.setAttribute('aria-expanded',String(!!visible))};
  {
   showTabs(false);
   n.mode.setAttribute('role','button');n.mode.tabIndex=0;n.mode.title='切换仪表页 / PAGES';
   n.mode.onclick=()=>showTabs(tabs.hidden);
   n.mode.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();n.mode.click()}};
   host.addEventListener('click',e=>{if(!tabs.hidden&&!tabs.contains(e.target)&&!n.mode.contains(e.target))showTabs(false)});
   document.addEventListener('keydown',e=>{if(e.key==='Escape')showTabs(false)})
  }
  const shortcuts=[...power.querySelectorAll('[data-circuit]')],indicators=[...power.querySelectorAll('[data-led]')];
  for(const b of shortcuts){FlightDeck.guardGesture(b,b.dataset.circuit);b.onclick=()=>FlightDeck.press(b.dataset.circuit)}
  const write=(el,v)=>{if(el.textContent!==v)el.textContent=v};
  let page='home',side='nav',phase='',lastModel=null,drag=null,signature='',shown='',instrument='';
  let previousPin='auto',override=false;
  const view=(p,manual=true)=>{
   if(manual)window.SLCargoPlan?.manualPage();
   if(manual&&previousPin!=='auto')override=true;
   if(!pages.includes(p)&&p!=='work')return;
   showTabs(false);page=p;side=p==='flight'||p==='combat'&&simple()?'power':'nav';
   if(manual)render();
  };
  const ops=Operations.mount(host,()=>view('home'));
  const work=document.createElement('button');work.dataset.page='work';work.hidden=true;tabs.append(work);
  const station=bar.appendChild(document.createElement('button'));station.className='ops-reopen';station.hidden=true;station.onclick=()=>view('work');
  for(const b of tabs.children)b.onclick=()=>view(b.dataset.page);
  const engineering=Engineering.mount(host,combat,tabs,()=>{showTabs(false);circuits.close()});
  const resume=document.createElement('button');
  resume.className='resume-page';resume.hidden=true;
  resume.onclick=()=>{override=false;phase='';showTabs(false);render()};
  tabs.append(resume);
  const lock=document.createElement('label'),picker=document.createElement('select'),pinLabel=document.createElement('span')
  lock.className='sl-panel-lock';lock.append(pinLabel,picker);tabs.append(lock)
  picker.setAttribute('aria-label','常驻页面 / Pinned view')
  const choices=[["auto","自动切页","Auto"],["cruise","巡航","Cruise"],["quantum","量子导航","Quantum"],["combat","战斗","Combat"],["map","星图","Star map"],["cargo","货运","Cargo"],["mining","采矿助手","Mining"],["salvage","打捞","Salvage"]]
  let optionLang='',pendingPin=false,pinMessage=0
  const en=()=>!!window.StarDisplay?.en
  function displayPin(requested,sample){
   lock.hidden=sample||typeof window.monitor?.pinView!=='function'
   if(lock.hidden)return
   const lang=en()?'en':'zh'
   if(lang!==optionLang){
    optionLang=lang;picker.replaceChildren()
    for(const [key,name,label] of choices){
     const opt=document.createElement('option');opt.value=key;opt.textContent=en()?label:name;picker.append(opt)
    }
   }
   if(!pendingPin&&picker.value!==requested)picker.value=requested
   if(!pinMessage)write(pinLabel,en()?'Pin page':'常驻页面')
  }
  picker.onchange=async()=>{
   if(pendingPin||!lastModel?.flags?.hasVehicle||lastModel.source==='demo'||!window.monitor?.pinView)return
   pendingPin=picker.disabled=true
   let ok=false
   try{ok=await window.monitor.pinView(picker.value)}catch{}
   clearTimeout(pinMessage)
   if(ok){
    override=false;phase='';pinMessage=0
    host.dataset.desktopPage=picker.value;showTabs(false)
   }else{
    picker.value=previousPin;write(pinLabel,en()?'Retry':'保存失败')
    pinMessage=setTimeout(()=>{pinMessage=0;write(pinLabel,en()?'Pin page':'常驻页面')},2200)
   }
   pendingPin=picker.disabled=false;render()
  };
  for(const b of bar.querySelectorAll('button[data-view]'))b.onclick=()=>{
   if(page==='combat'&&!simple()){if(b.dataset.view==='nav')n.map.click();return}
   side=b.dataset.view;render()
  };
  if(!desktop){
   const reduce=matchMedia('(prefers-reduced-motion:reduce)');
   const glides=new WeakMap();
   function settle(dx,speed){
    if(reduce.matches||document.hidden||host.inert||!lastModel?.flags?.hasVehicle||FlightStatus.threat(lastModel))return;
    // Only the reading surfaces coast. The header, controls, star map and
    // action targets stay fixed, so an immediate second tap remains accurate.
    const distance=Math.sign(-dx)*Math.min(host.clientWidth*.038,10+speed*18,28);
    const duration=285+Math.min(145,speed*120);
    const panel=page==='combat'?combat:page==='cargo'?cargo:n.flight;
    if(panel.hidden)return;
    for(const item of panel.querySelectorAll('.spd-block,#phone-altitude-panel,.flight-tape,.fuel-pair,.battle-top,.battle-ammo,.battle-low,.cargo-stats,.cargo-job b,.cargo-job span')){
     if(!item.animate||item.hidden)continue;
     glides.get(item)?.cancel();
     glides.set(item,item.animate([{translate:distance+'px 0',opacity:.78},{translate:'0px 0',opacity:1}],
       {id:'sl-phone-glide',duration,easing:'cubic-bezier(.16,.68,.31,1)'}));
    }
   }
   host.addEventListener('touchstart',e=>{
    if(page==='work'||e.touches.length!==1||e.target.closest('button,[data-key],select,input,.util-popup,.flight-pages,.sl-space-camera,.sl-field,.sl-atlas,.sl-fire,.nav-choices,.sl-port-scene,.news-copy')){drag=null;return}
    const x=e.touches[0].clientX,t=performance.now();
    drag={x,y:e.touches[0].clientY,t,lastX:x,lastTime:t,speed:0};
   },{passive:true});
   host.addEventListener('touchmove',e=>{
    if(!drag||e.touches.length!==1){drag=null;return}
    const x=e.touches[0].clientX,t=performance.now(),dt=t-drag.lastTime;
    if(dt<4)return;
    drag.speed=drag.speed*.35+.65*(x-drag.lastX)/dt;
    drag.lastX=x;drag.lastTime=t;
   },{passive:true});
   host.addEventListener('touchend',e=>{
    const start=drag;drag=null;
    if(!start||!e.changedTouches.length||page==='work'||host.inert)return;
    const touch=e.changedTouches[0],x=touch.clientX-start.x,y=touch.clientY-start.y,t=performance.now();
    const speed=t-start.lastTime>90||x*start.speed<=0?0:Math.min(2.5,Math.abs(start.speed));
    if(Math.abs(x)>Math.abs(y)*1.8&&t-start.t<820&&
       (Math.abs(x)>Math.max(42,host.clientWidth*.09)||Math.abs(x)>34&&speed>.66)){
     view(pages[(pages.indexOf(page)+(x<0?1:3))%4]);
     settle(x,speed);
    }
   },{passive:true});
   host.addEventListener('touchcancel',()=>{drag=null});
  }
  function battle(m,height){
   const pods=m?.weapons?.countermeasures||[],faces=m?.defense?.faces||[];
   const count=k=>{const p=pods.filter(z=>String(z.type).endsWith(k));return p.length&&p.every(z=>Number.isFinite(z.amount)&&z.amount>=0)?p.reduce((a,z)=>a+z.amount,0):null};
   const sig=JSON.stringify([faces,m?.defense?.shield]);
   if(sig!==signature){
    const arc=(i,n,value)=>{
     const a=-90-180/n+360*i/n,span=360/n;
     const part=Number.isFinite(value)?Math.max(0,Math.min(1,value/100)):0;
     const circle=(ratio,c,track=false)=>'<circle '+(track?'data-shield-arc="'+i+'" ':'')+'cx="90" cy="90" r="68" pathLength="360" transform="rotate('+(a+3)+' 90 90)" stroke="'+c+'" stroke-width="11" stroke-dasharray="'+((span-6)*ratio)+' 360" fill="none"/>';
     return circle(1,'var(--line)',true)+circle(part,part<.2?'var(--danger)':'var(--accent)');
    };
    const shields=faces.length===4?[faces[0],faces[3],faces[1],faces[2]]:faces.length?faces:[m?.defense?.shield];
    const value=num(m?.defense?.shield);
    combat.querySelector('.shield-scan').innerHTML='<svg viewBox="0 0 180 180" aria-label="护盾分区">'+shields.map((v,i)=>arc(i,shields.length,v)).join('')+'<circle cx="90" cy="90" r="81" fill="none" stroke="var(--soft)" stroke-dasharray="1 6"/><path d="M90 40L98 54 90 50 82 54Z" fill="var(--ink)"/><text x="90" y="102" font-size="43" fill="var(--ink)" text-anchor="middle">'+value+(value==='—'?'':'%')+'</text><text x="90" y="124" font-size="14" text-anchor="middle" fill="var(--soft)">护盾 SHLD</text></svg>';
    signature=sig;
   }
   const ammo=combat.querySelectorAll('.battle-ammo b');
   write(ammo[0],num(count('DECOY')));write(ammo[1],num(count('NOISE')));
   write(combat.querySelector('.battle-mode'),m?.flight?.masterMode||'—');
   const original=m?.weapons?.preset||'',preset=combat.querySelector('.battle-preset');
   const group=typeof FireControl==='undefined'?original:FireControl.presetTitle(original,!!window.StarDisplay?.en);
   write(preset,group);
   if(preset.title!==original)preset.title=original;
   if(simple())write(compactTape,'速度 VEL  '+num(m?.flight?.speedMps)+' m/s　·　'+height.compact+'　·　'+(group||'武器 / WEAPONS'));
   else battleTape(m?.flight,height,m?.ship?.className||m?.ship?.name);
  }
  function freight(m){
   const state=FlightDeck.state('cargo');
   const ruin=FlightDeck.cargoAtRuin(m),can=FlightDeck.enabled(m,'cargo')&&!m?.control?.locked;
   const pilot=m?.context?.role==='PILOT'&&m.context.motion==='SEATED'&&!m.context.turret&&m.context.op!=='TURRET'&&m.context.menuOpen===false&&m.quantum?.state!=='TRAVELING';
   const missing=pilot&&!can&&!m.control?.locked;
   const hint=ruin?FlightDeck.cargoHint(isEn(),true):missing?(isEn()?'No loading action · F11 / Comms MFD → Cargo':'装卸指令不可用 · F11 或通讯 MFD → 货运'):'';
   tip.hidden=!hint;
   tip.disabled=!!m?.context?.menuOpen||host.inert;
   if(hint)write(tip,hint);
   loader.hidden=m?.quantum?.state==='TRAVELING'||!can&&!ruin;
   loader.dataset.state=state;loader.disabled=!can||state==='sent'||state==='pending';
   write(loader,isEn()?(state==='sent'?'Sent':state==='pending'?'Sending…':!can?'Unavailable':'Request loading'):(state==='sent'?'申请已发':state==='pending'?'发送中…':!can?'申请不可用':'申请装卸区'));
   if(!how.panel.hidden&&(tip.hidden||tip.disabled))how.close();
   const c=m?.contract||{},cap=m?.ship?.cargoScu;
   const p=c.total>0&&Number.isFinite(c.completed);
   const stats=cargo.querySelectorAll('strong');
   stats[0].parentElement.hidden=!Number.isFinite(cap);
   stats[1].parentElement.hidden=!p;
   cargo.querySelector('.cargo-progress').hidden=!p;
   cargo.querySelector('.cargo-stop').hidden=false;
   cargo.querySelector('.cargo-job span').hidden=!c.objective;
   write(stats[0],num(cap)+' SCU');write(stats[1],p?c.completed+' / '+c.total:'—');
   cargo.querySelector('.cargo-progress > i').style.width=(p?Math.max(0,Math.min(100,100*c.completed/c.total)):0)+'%';
   write(cargo.querySelector('.cargo-job b'),c.title||'没有跟踪任务 / NO CONTRACT');
   write(cargo.querySelector('.cargo-job span'),c.objective||'目标未提供 / NO OBJECTIVE');
   const stopLink=cargo.querySelector('.cargo-stop');
   stopLink.classList.toggle('sl-opens-details',!m?.quantum?.dest);
   write(stopLink,m?.quantum?.dest?'量子 / QT   '+m.quantum.dest:'任务详情 / DETAILS');
  }
  function update(m,travel,fight,pin='auto',height,still=false){
   if(simpleBefore!==simple()){
    simpleBefore=simple();circuits.close();
    if(page==='combat')side=simpleBefore?'power':'nav'
   }
   const threat=FlightStatus.threat(m);
   const working=['SALVAGE','MINING'].includes(m?.context?.op)&&!travel&&!threat;
   const next=!m?.flags?.hasVehicle?'none':threat?'threat':travel?'qt':working?m.context.op:FlightStatus.preflight(m)?'preflight':fight?'combat':m?.context?.op==='QUANTUM_NAVIGATION'?'route':'cruise';
   const identity=[m?.ship?.name,m?.ship?.nameEn,m?.ship?.role,m?.ship?.nameZh].join(' ');
   const natural=working?next:/salvag|vulture|reclaimer|fortune|打捞/i.test(identity)?'SALVAGE':/mining|prospector|mole|golem(?![ _-]*ox)|arrastra|hy[uū]n|采矿/i.test(identity)?'MINING':'';
   const requested=m?.flags?.hasVehicle&&m.source!=='demo'&&choices.some(a=>a[0]===pin)?pin:'auto';
   const changed=next!==phase||requested!==previousPin;
   if(changed)override=false;
   const fixed=override?'auto':requested;
   const pinnedWork=fixed==='mining'||fixed==='salvage'
   const native=pinnedWork?fixed.toUpperCase():natural
   const capable=!!(m?.flags?.hasVehicle&&native&&(!travel||pinnedWork)&&!threat);
   const urgent=!!m&&(threat||
     (travel&&Number.isFinite(m.quantum?.etaSeconds)&&m.quantum.etaSeconds<=3));
   if(changed){
    if(threat&&!travel)view('combat',false)
    else if(fixed!=='auto')view(pinnedWork&&capable?'work':fixed==='combat'||fixed==='cargo'?fixed:'home',false);
    else if(working)view('work',false);
    else view(next==='combat'?'combat':'home',false);
    phase=next;previousPin=requested;
   }
   if(page==='work'&&!capable)view('home',false)
   work.hidden=!capable;station.hidden=!working||page==='work';
   if(capable)write(work,native==='MINING'?'采矿 MINING':'打捞 SALVAGE');
   if(working)write(station,work.textContent);
   displayPin(requested,m?.source==='demo')
   host.dataset.pin=threat?'auto':fixed;
   resume.hidden=requested==='auto'||!override;
   if(!resume.hidden)write(resume,window.StarDisplay?.en?'Resume pinned':'返回常驻页');
   if(urgent)showTabs(false);
   engineering.update(m,page==='combat',urgent,still);
   // Treat a near-square inner screen as two instrument columns on either rotation.
   // An off-screen pilot panel has no dimensions. Measuring it on exit
   // would force an early layout of the still-mounting deck and walk maps.
   const hidden=!m?.flags?.hasVehicle&&host.hidden,w=hidden?0:host.clientWidth,h=hidden?0:host.clientHeight;
   const spread=!desktop&&w>=540&&h>=480&&w*10>=h*8&&w*10<=h*13;
   if(spread!==host.hasAttribute('data-spread'))host.toggleAttribute('data-spread',spread);
   for(const key of cabinKeys){
    key.hidden=!m?.flags?.hasVehicle||!m.ship||!window.ShipAtlas||(key.parentElement!==bar&&(spread||w<=h));
    key.disabled=urgent;
   }
   if(m?.source==='demo'&&m.demoRun!==lastModel?.demoRun&&m.demoPage)view(m.demoPage,false);
   if(detail.panel.hidden)spokenContract=false;
   if(spokenContract&&(urgent||threat||host.inert||!m?.flags?.hasVehicle||m.context?.menuOpen||lastModel?.contract?.title!==m?.contract?.title||
      lastModel?.contract?.id!==m?.contract?.id||!(m?.contract?.title||m?.contract?.objective))){detail.close();spokenContract=false}
   if(page!=='cargo'||urgent||m?.context?.menuOpen||host.inert||!m?.flags?.hasVehicle||lastModel?.ship?.name!==m?.ship?.name){
    how.close();
    if(window.SLCargoMarket?.visible)window.SLCargoMarket.close()
   }
   if(page!=='cargo'&&!spokenContract||(!window.SLContractCard&&lastModel?.contract?.title!==m?.contract?.title))detail.close();
   else if(!detail.panel.hidden)window.SLContractCard?.update(detail,m);
   lastModel=m;const onDuty=capable&&page==='work';ops.update(m,onDuty,native,height,{planning:pinnedWork&&(!working||native!==m.context.op),urgent});host.dataset.page=page;host.dataset.view=side;
   for(const b of tabs.children)b.setAttribute('aria-current',String(b.dataset.page===page));
   const enriched=page==='combat'&&!simple();
   if(enriched){
    side=host.dataset.view='nav';
    if(power.parentElement!==circuits.body)circuits.body.append(power)
   }else if(power.parentElement!==rail)rail.insertBefore(power,forecast);
   powerKey.hidden=!enriched;
   powerKey.disabled=urgent||!m?.flags?.hasVehicle;
   if(powerKey.hidden||powerKey.disabled||m?.context?.menuOpen||host.inert)circuits.close();
   for(const b of bar.querySelectorAll('[data-view]')){
    b.hidden=enriched&&b.dataset.view==='power';
    b.setAttribute('aria-pressed',String(b.dataset.view===side))
   }
   const inQ=(fixed==='quantum'||fixed==='auto'&&travel)&&page==='home';
   rail.hidden=onDuty||inQ&&!desktop&&!spread&&w>h;
   const planAvailable=!!launchPlan&&typeof SLHaulUI!=='undefined'&&m?.flags?.hasVehicle;
   cruisePlan.hidden=!planAvailable||page!=='home'||inQ;
   cargoPlan.hidden=!planAvailable||page!=='cargo';
   cargoList.hidden=page!=='cargo'||!window.SLCargoPlan?.available();
   cargoList.disabled=urgent||!!m?.context?.menuOpen;
   marketKey.hidden=page!=='cargo'||!window.SLCargoMarket;
   marketKey.disabled=cargoList.disabled;
   actions.hidden=cargoList.hidden&&marketKey.hidden;
   if(!cargoList.hidden)updateManifest(isEn());
   if(!marketKey.hidden)updateMarket(isEn());
   window.SLCargoPlan?.observe(m,{urgent,travel,fight,pin:requested,page,override,host});
   cruisePlan.disabled=cargoPlan.disabled=urgent||!!m?.context?.menuOpen;
   n.flight.hidden=onDuty||inQ||page==='combat'||page==='cargo';n.quantum.hidden=!inQ;
   n.map.hidden=side!=='nav';power.hidden=side==='nav'&&(page!=='combat'||circuits.panel.hidden);combat.hidden=page!=='combat';cargo.hidden=page!=='cargo';
   const visible=onDuty?native:inQ?'qt':page;
   const right=rail.hidden?'':side;
   if(shown&&m?.flags?.hasVehicle&&!FlightStatus.threat(m)){
    const changed=visible!==shown;
    if(changed&&shown!=='qt')Cockpit.motion?.page(onDuty?host.querySelector('.ops-unit'):inQ?n.quantum:page==='combat'?combat:page==='cargo'?cargo:n.flight);
    if(right&&right!==instrument&&shown!=='qt')Cockpit.motion?.page(side==='power'?power:n.map,changed?1:0)
   }
   shown=m?.flags?.hasVehicle?visible:'';instrument=right;
   write(bar.firstElementChild,side==='power'?(travel||m?.context?.op==='QUANTUM_NAVIGATION'?'量子 / QT':fight?'战斗 / SCM':'巡航 / NAV'):page==='combat'?(n.system.textContent.split(/ *\/ */)[isEn()?1:0]||n.system.textContent):n.system.textContent);
   if(onDuty){n.mode.textContent=native==='MINING'?'采矿 / MINE':'打捞 / SALV';return false}
   if(!combat.hidden)battle(m,height);if(!cargo.hidden)freight(m);
   const p=m?.context?.power||{};
   if(!power.hidden){
    for(const b of shortcuts){
     const key=b.dataset.circuit,prop=key==='power'?'main':key,lit=key==='power'?FlightPower.supply(m):p[prop],s=FlightDeck.state(key,lit);
     b.dataset.state=s;
     const enabled=FlightDeck.enabled(m,key);
     b.disabled=s==='pending'||s==='sent';
     b.setAttribute('aria-disabled',String(!enabled||b.disabled));b.setAttribute('aria-pressed',String(lit===true));
     write(b.querySelector('strong'),s==='pending'?'…':key==='power'&&FlightPower.standby(m)?(window.StarDisplay?.en?'STBY':'待机'):status(lit));
    }
    for(const el of indicators){
     const v=p[el.dataset.led],drive=el.dataset.led==='qdrv',q=m?.context?.lamps?.qdrv;
     const flag=drive?(travel?'QT':q==='NOMINAL'?'OK':q==='OFF'?'OFF':/^(MINOR|MAJOR)/.test(q||'')?'!':'—'):status(v);
     el.dataset.state=flag;el.title=el.textContent+' / '+flag;el.setAttribute('aria-label',el.title);
    }
   }
   const map=m?.location?.map,clock=map?.time;
   const summary=clock?((map.timeBasis==='reference'?'参考时间 REF ':'当地时间 LT ')+clock+(phases[map.phase]?'   ·   '+phases[map.phase]:'')):'';
   forecast.hidden=!summary;
   if(forecast.textContent!==summary){
    forecast.replaceChildren(...summary.split(/(:)/g).map(x=>{if(x!==':')return x;const dot=document.createElement('span');dot.className='time-sep';dot.textContent=x;dot.style.animationDelay=-(Date.now()%1000)+'ms';return dot}));
   }
   return inQ;
  }
  function voice(id){
   if(id==='view.back'&&!how.panel.hidden){how.close();return 'opened'}
   if(id==='view.back'&&!detail.panel.hidden){detail.close();spokenContract=false;return 'opened'}
   if(id!=='contract.open')return engineering.voice(id);
   const c=lastModel?.contract;
   if(!c?.title&&!c?.objective)return 'unavailable';
   if(!detail.panel.hidden)return 'unchanged';
   showContract();spokenContract=!detail.panel.hidden;
   return spokenContract?'opened':'unavailable'
  }
  function backToFlight(){
   if(!tabs.hidden){showTabs(false);return 'opened'}
   if(page==='home'&&(previousPin==='auto'||override))return 'unchanged';
   view('home');return 'opened'
  }
  return {update,voice,backToFlight,engineering,tabs,hideMenu(){showTabs(false);circuits.close()},unpinMap(){if(previousPin==='map')override=true}};
 }
 return {mount,phases};
})();
