// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
const FlightPages=(()=>{
 const phases={sunrise:'日出 SUNRISE',sunset:'日落 SUNSET',morning:'上午 AM',noon:'正午 NOON',afternoon:'午后 PM',evening:'傍晚 EVE',night:'夜间 NIGHT',dawn:'黎明 DAWN',dusk:'暮光 DUSK',polarDay:'极昼 POLAR DAY',polarNight:'极夜 POLAR NIGHT'};
 const primary={power:['主电源','MAIN'],engine:['引擎','ENG'],weapon:['武器','WPN'],shield:['护盾','SHLD']};
 const secondary={qdrv:['量子','QDRV'],cooling:['散热','COOL'],life:['生命','LIFE'],gravity:['重力','GRAV'],sensors:['传感','SNS'],shieldGen:['发生器','GEN'],emitters:['发射器','EMIT']};
 const num=v=>Number.isFinite(v)?String(Math.round(v)):'—';
 const status=v=>v===true?'ON':v===false?'OFF':'—';
 function mount(host,n,desktop,render){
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
  const combat=document.createElement('section');combat.className='battle-data';
  combat.innerHTML='<div class="battle-top"><span>防御 <small>DEFENSE</small></span><small class="battle-mode"></small></div><div class="battle-body"><div class="shield-scan"></div><div class="battle-ammo"><div><span>热诱弹 <small>DECOY</small></span><b>—</b></div><div><span>干扰场 <small>NOISE</small></span><b>—</b></div></div></div><div class="battle-low"></div>';
  const cargo=document.createElement('section');cargo.className='cargo-data';
  cargo.innerHTML='<div class="cargo-stats"><div><span>额定货舱 <small>CAPACITY</small></span><strong></strong></div><div><span>运输目标 <small>OBJECTIVES</small></span><strong></strong></div></div><div class="cargo-progress"><i></i></div><div class="cargo-job"><small>跟踪任务 / CONTRACT</small><b></b><span></span></div><div class="cargo-stop"></div>';
  rail.before(combat,cargo);host.append(tabs);
  const loader=document.createElement('button');loader.className='cargo-request';loader.dataset.key='cargo';loader.textContent='申请装卸区 / LOADING AREA';
  loader.onclick=()=>FlightDeck.press('cargo');
  const end=document.createElement('div');end.className='cargo-end';cargo.append(end);end.append(cargo.querySelector('.cargo-stop'),loader);
  const job=cargo.querySelector('.cargo-job'),detail=Utility.popup(host,'job-detail','跟踪任务','CONTRACT');
  job.setAttribute('role','button');job.tabIndex=0;job.title='展开完整任务 / DETAILS';
  job.onclick=()=>{const c=lastModel?.contract;if(!c?.title&&!c?.objective)return;detail.panel.hidden=false;detail.body.replaceChildren();for(const line of [c.title,c.giver,c.objective,Number.isFinite(c.completed)&&c.total>0?c.completed+' / '+c.total:''])if(line){let p=document.createElement('p');p.textContent=line;detail.body.append(p)}};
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
   if(manual&&previousPin!=='auto')override=true;
   if(!pages.includes(p)&&p!=='work')return;
   showTabs(false);page=p;side=p==='combat'||p==='flight'?'power':'nav';
   if(manual)render();
  };
  const ops=Operations.mount(host,()=>view('home'));
  const work=document.createElement('button');work.dataset.page='work';work.hidden=true;tabs.append(work);
  const station=bar.appendChild(document.createElement('button'));station.className='ops-reopen';station.hidden=true;station.onclick=()=>view('work');
  for(const b of tabs.children)b.onclick=()=>view(b.dataset.page);
  const resume=document.createElement('button');
  resume.className='resume-page';resume.hidden=true;
  resume.onclick=()=>{override=false;phase='';showTabs(false);render()};
  if(desktop)tabs.append(resume);
  for(const b of bar.querySelectorAll('button[data-view]'))b.onclick=()=>{side=b.dataset.view;render()};
  if(!desktop){
   host.addEventListener('touchstart',e=>{
    if(page==='work'||e.touches.length!==1||e.target.closest('button,[data-key]')){drag=null;return}
    drag={x:e.touches[0].clientX,y:e.touches[0].clientY,t:performance.now()};
   },{passive:true});
   host.addEventListener('touchend',e=>{
    if(!drag||!e.changedTouches.length)return;
    const touch=e.changedTouches[0],x=touch.clientX-drag.x,y=touch.clientY-drag.y;
    if(Math.abs(x)>Math.max(42,host.clientWidth*.09)&&Math.abs(x)>Math.abs(y)*1.8&&performance.now()-drag.t<820)view(pages[(pages.indexOf(page)+(x<0?1:3))%4]);
    drag=null;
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
   write(combat.querySelector('.battle-low'),'速度 VEL  '+num(m?.flight?.speedMps)+' m/s　·　'+height.compact+'　·　'+(m?.weapons?.preset||'武器 / WEAPONS'));
  }
  function freight(m){
   const state=FlightDeck.state('cargo');
   loader.hidden=m?.quantum?.state==='TRAVELING'||!FlightDeck.enabled(m,'cargo');
   loader.dataset.state=state;loader.disabled=state==='sent'||state==='pending';
   write(loader,state==='sent'?'已发送 / SENT':state==='pending'?'申请中 …':'申请装卸区 / CARGO');
   const c=m?.contract||{},cap=m?.ship?.cargoScu;
   const p=c.total>0&&Number.isFinite(c.completed);
   const stats=cargo.querySelectorAll('strong');
   stats[0].parentElement.hidden=!Number.isFinite(cap);
   stats[1].parentElement.hidden=!p;
   cargo.querySelector('.cargo-progress').hidden=!p;
   cargo.querySelector('.cargo-stop').hidden=false;
   cargo.querySelector('.cargo-job span').hidden=!c.objective;
   write(stats[0],num(cap)+' SCU');write(stats[1],p?c.completed+' / '+c.total:'—');
   cargo.querySelector('i').style.width=(p?Math.max(0,Math.min(100,100*c.completed/c.total)):0)+'%';
   write(cargo.querySelector('.cargo-job b'),c.title||'没有跟踪任务 / NO CONTRACT');
   write(cargo.querySelector('.cargo-job span'),c.objective||'目标未提供 / NO OBJECTIVE');
   write(cargo.querySelector('.cargo-stop'),m?.quantum?.dest?'量子 / QT   '+m.quantum.dest:'任务详情 / DETAILS  ↗');
  }
  function update(m,travel,fight,pin='auto',height){
   const working=['SALVAGE','MINING'].includes(m?.context?.op)&&!travel&&!FlightStatus.threat(m);
   const next=!m?.flags?.hasVehicle?'none':travel?'qt':working?m.context.op:FlightStatus.preflight(m)?'preflight':fight?'combat':m?.context?.op==='QUANTUM_NAVIGATION'?'route':'cruise';
   const identity=[m?.ship?.name,m?.ship?.nameEn,m?.ship?.role,m?.ship?.nameZh].join(' ');
   const native=working?next:/salvag|vulture|reclaimer|fortune|打捞/i.test(identity)?'SALVAGE':/mining|prospector|mole|golem|arrastra|hy[uū]n|采矿/i.test(identity)?'MINING':'';
   const capable=!!(m?.flags?.hasVehicle&&native&&!travel&&!FlightStatus.threat(m));
   work.hidden=!capable;station.hidden=!working||page==='work';
   if(capable)write(work,native==='MINING'?'采矿 MINING':'打捞 SALVAGE');
   if(working){write(work,next==='MINING'?'采矿 MINING':'打捞 SALVAGE');write(station,work.textContent)}
   if(!capable&&page==='work')view('home',false);
   const requested=desktop&&m?.flags?.hasVehicle?pin:'auto';
   const changed=next!==phase||requested!==previousPin;
   if(changed)override=false;
   const fixed=override?'auto':requested;
   if(changed){
    if(fixed!=='auto')view(fixed==='combat'?'combat':'home',false);
    else if(working)view('work',false);
    else view(next==='combat'?'combat':'home',false);
    phase=next;previousPin=requested;
   }
   host.dataset.pin=fixed;
   resume.hidden=requested==='auto';
   if(!resume.hidden)write(resume,window.StarDisplay?.en?'Pinned view':'常驻页');
   const urgent=!!m&&(FlightStatus.threat(m)||(Number.isFinite(m.defense?.hull)&&m.defense.hull<=10)||
     (travel&&Number.isFinite(m.quantum?.etaSeconds)&&m.quantum.etaSeconds<=3));
   for(const key of cabinKeys){
    key.hidden=!m?.flags?.hasVehicle||!m.ship||!window.ShipAtlas||(key.parentElement!==bar&&host.clientWidth<=host.clientHeight);
    key.disabled=urgent;
   }
   if(m?.source==='demo'&&m.demoRun!==lastModel?.demoRun&&m.demoPage)view(m.demoPage,false);
   if(page!=='cargo'||lastModel?.contract?.title!==m?.contract?.title)detail.close();
   lastModel=m;const onDuty=capable&&page==='work';ops.update(m,onDuty,native,height);host.dataset.page=page;host.dataset.view=side;
   for(const b of tabs.children)b.setAttribute('aria-current',String(b.dataset.page===page));
   for(const b of bar.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===side));
   const inQ=(fixed==='quantum'||fixed==='auto'&&travel)&&page==='home';
   rail.hidden=onDuty||inQ&&!desktop&&host.clientWidth>host.clientHeight;
   n.flight.hidden=onDuty||inQ||page==='combat'||page==='cargo';n.quantum.hidden=!inQ;
   n.map.hidden=side!=='nav';power.hidden=side==='nav';combat.hidden=page!=='combat';cargo.hidden=page!=='cargo';
   const visible=onDuty?native:inQ?'qt':page;
   const right=rail.hidden?'':side;
   if(shown&&m?.flags?.hasVehicle&&!FlightStatus.threat(m)&&!(Number.isFinite(m.defense?.hull)&&m.defense.hull<=10)){
    const changed=visible!==shown;
    if(changed&&shown!=='qt')Cockpit.motion?.page(onDuty?host.querySelector('.ops-unit'):inQ?n.quantum:page==='combat'?combat:page==='cargo'?cargo:n.flight);
    if(right&&right!==instrument&&shown!=='qt')Cockpit.motion?.page(side==='power'?power:n.map,changed?1:0)
   }
   shown=m?.flags?.hasVehicle?visible:'';instrument=right;
   write(bar.firstElementChild,side==='power'?(travel||m?.context?.op==='QUANTUM_NAVIGATION'?'量子 / QT':fight?'战斗 / SCM':'巡航 / NAV'):n.system.textContent);
   if(onDuty){n.mode.textContent=native==='MINING'?'采矿 / MINE':'打捞 / SALV';return false}
   if(!combat.hidden)battle(m,height);if(!cargo.hidden)freight(m);
   const p=m?.context?.power||{};
   if(side==='power'){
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
  return {update,unpinMap(){if(previousPin==='map')override=true}};
 }
 return {mount,phases};
})();
