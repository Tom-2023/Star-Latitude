// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
// The desktop, paired phone and offline visual review all mount this instrument.
const Cockpit=(()=>{
 const base=document.currentScript?.src;
 const brands={
  rsi:['rsi','罗伯茨太空工业','RSI'],crus:['crusader','十字军工业','CRUSADER'],misc:['misc','武藏工业','MISC'],drak:['drake','德雷克星际','DRAKE'],orig:['origin','起源跃动','ORIGIN'],
  anvl:['anvil-aerospace','铁砧航天','ANVIL'],aegs:['aegis','圣盾动力','AEGIS'],argo:['argo-astronautics','阿尔戈航天','ARGO'],cnou:['consolidated-outland','联合外域','C.O.'],
  mrai:['mirai','未来','MIRAI'],banu:['banu','巴努','BANU'],espr:['esperia','埃斯佩里亚','ESPERIA'],gama:['gatac','盖塔克制造','GATAC'],grin:['greycat','灰猫工业','GREYCAT'],krig:['kruger-intergalactic','克鲁格星际','KRUGER'],tmbl:['tumbril','图姆布里尔','TUMBRIL'],xnaa:['aopoa','奥波阿','AOPOA'],grey:['greys-market','格雷市场',"GREY'S MARKET"],vncl:[null,'剜度','VANDUUL']
 };
 const code=ship=>Object.hasOwn(brands,ship?.makerKey)?ship.makerKey:({ 'Roberts Space Industries':'rsi','Origin Jumpworks':'orig','Crusader Industries':'crus','Drake Interplanetary':'drak','MISC':'misc' })[ship?.manufacturer]||'default';
 const shipName=s=>s?.nameZh?s.nameZh+'  /  '+(s.nameEn||s.name):s?.name||'';
 const logo=k=>brands[k]?.[0]?new URL('../logos/logo-'+brands[k][0]+'.svg',base).href:'';
 const roles={'Pathfinder':'探路','Light Fighter':'轻型战斗机','Light Freight':'轻型货运','Luxury Touring':'豪华巡游','Interceptor':'截击机','Racing':'竞速','Medium Fighter':'中型战斗机','Stealth Fighter':'隐形战斗机','Expedition':'远征','Medium Freight':'中型货运','Gun Ship':'炮艇',Gunship:'炮艇',Medical:'医疗',Interdiction:'拦截',Dropship:'运输登陆',Bomber:'轰炸机','Heavy Refueling':'重型加油',Modular:'模块化',Frigate:'护卫舰','Snub Fighter':'舰载战斗机',Starter:'入门','Medium Data':'数据运输','Heavy Freight':'重型货运','Heavy Salvage':'重型打捞','Heavy Fighter':'重型战斗机',Reporting:'新闻报道','Light Science':'科研','Light Mining':'轻型采矿',Corvette:'轻型护卫舰',Touring:'巡游','Stealth Bomber':'隐形轰炸机',Passenger:'客运','Anti-Vehicle':'反载具','Anti-Air':'防空','Heavy Gunship':'重型炮艇','Heavy Tank':'重型坦克','Heavy Bomber':'重型轰炸机','Light Salvage':'轻型打捞',Recovery:'救援','Medium Mining':'中型采矿','Light Carrier':'轻型航母','Light Tank':'轻型坦克','Heavy Dropship':'重型登陆',Cargo:'货运',Mining:'采矿',Combat:'战斗',Battlecruiser:'战列巡洋舰',Destroyer:'驱逐舰',Refining:'精炼',Generalist:'多用途','Medium Salvage':'中型打捞','Light Refueling':'轻型加油','Snub Carrier':'小型舰载机母舰',Cleaning:'清洁'};
 const num=(n,d=0)=>Number.isFinite(n)?n.toFixed(d):'—';
 const pct=n=>Number.isFinite(n)?num(n)+'%':'—';
 const gm=n=>Number.isFinite(n)&&n>=0?(n>0&&n<1e7?(n/1e9).toPrecision(3):(n/1e9).toFixed(2)):'—';
 const eta=n=>{if(!Number.isFinite(n)||n<0)return '––:––';const s=Math.ceil(n);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
 function mount(host,{desktop=false,demo=false}={}){
  const id=k=>'phone-'+k;
  const meter=(k,zh,en)=>'<section class="meter"><div><span>'+zh+' <small>'+en+'</small></span><b id="'+id(k)+'">—</b></div><i><em id="'+id(k+'bar')+'"></em></i></section>';
  host.classList.add('cockpit');host.dataset.unit=desktop?'desktop':'phone';
  host.innerHTML=`<div class="instrument">
    <header class="flight-head">
     <span class="brand-mark"><img id="phone-logo" hidden alt=""><span id="phone-monogram">M</span></span>
     <div class="ship-ident"><strong id="phone-ship"></strong><div id="phone-ship-role"></div></div>
     <div class="mode-tag" id="phone-mode"></div>
     <div class="flight-network"><div class="network"><span>服务器 <small>FPS</small></span><b id="phone-server"></b></div>
     <div class="network"><span>延迟 <small>PING</small></span><b id="phone-ping"></b><small>ms</small></div></div>
     <button data-menu aria-label="显示选项 / MENU" id="phone-menu">•••</button>
    </header>
    <div class="main-instruments">
     <section id="phone-flight">
      <div class="kinematics">
       <div class="spd-block"><div class="metric-label">速度 <small>VELOCITY</small></div><div class="readout"><b id="phone-speed"></b><span>m/s</span></div></div>
       <div id="phone-altitude-panel"><div class="metric-label">离地高度 <small>AGL</small></div><div class="readout"><b id="phone-altitude"></b><span id="phone-altitude-unit"></span></div></div>
      </div>
      <div class="flight-tape"><div class="ticks"></div><span id="phone-heading"></span></div>
      <div class="fuel-pair">`+meter('h2','氢燃料','H₂')+meter('qf','量子燃料','QF')+`</div>
     </section>
     <section id="phone-quantum" hidden>
      <div class="qt-top"><div class="qt-route">航向 <small>TO</small><strong id="phone-destination"></strong></div>`+meter('qt-fuel','量子燃料','QF')+`</div>
      <div class="qt-display"><div class="qt-copy"><div id="phone-qtitle"></div><div id="phone-qenglish"></div></div>
       <div class="qt-fig"><b id="phone-qvalue"></b><span id="phone-qunit"></span></div></div>
      <div id="phone-progress" hidden><i></i><small id="phone-observed"></small></div><div class="qt-controls"><div id="phone-qsecondary"></div><button id="phone-qswitch"></button></div>
     </section>
     <section class="nav-map" id="phone-map">
      <div class="map-head"><b id="phone-system"></b><span id="phone-projection"></span></div>
      <div class="orbits" id="phone-orbits"></div>
      <div id="phone-objective" hidden></div><div class="map-area"><i></i><small id="phone-location-label"></small><strong id="phone-position"></strong></div>
     </section>
    </div>
    <div class="ship-condition">`+meter('hull','船体','HULL')+meter('shield','护盾','SHIELD')+`<div id="phone-faces"></div></div>
    <div class="repair" id="phone-service"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M14 2 4 8v14l12 7 12-7V8l-9-5M21 10l-6 6 2 2 6-6a6 6 0 0 1-7 8l-5 5-4-4 6-6a6 6 0 0 1 8-5" fill="none" stroke="currentColor" stroke-width="2"/></svg>
     <div class="repair-name"><span id="phone-service-label"></span><b id="phone-facility"></b></div>
     <div class="repair-kind" id="phone-access"></div><div class="repair-range" id="phone-distance"></div>
    </div>
    <div id="phone-strip"></div>
    <div class="system-line"><span id="phone-status"></span><span id="phone-land"></span><span id="phone-zone"></span></div>
   </div>`;
  const tracery=document.createElement('div');tracery.className='gatac-traces';tracery.setAttribute('aria-hidden','true');
  const wing=(i,mirror)=>'<g transform="'+(mirror?'translate(1000 0) scale(-1 1)':'')+'"><path d="M-6 39 H172 L188 46 H375 L395 51 H459 L475 63 H500 M-6 310 L78 291 H302 L323 284 H396 L415 278 H452 L481 267 H500"/><path d="M0 45H166L183 51H370L405 59H450L473 69H499 M0 298 L73 282 H297 L329 275 H394" opacity=".47"/><path d="M6 45H106 M383 52L407 57 H445 M461 281L485 271 H498" stroke-width="2.7" class="gatac-tip"/></g>';
  tracery.innerHTML='<svg viewBox="0 0 1000 340" preserveAspectRatio="none" fill="none" stroke="var(--accent)" stroke-width="1.65">'+wing(0,false)+wing(1,true)+'</svg>';
  host.querySelector('.instrument').prepend(tracery);
  const nodes=Object.fromEntries([...host.querySelectorAll('[id]')].map(n=>[n.id.slice(6),n]));
  const set=(k,v)=>{
   const el=nodes[k];if(el.textContent===v)return;
   if(!/\d:\d/.test(v)){el.textContent=v;return}
   el.replaceChildren(...String(v).split(/(:)/g).map(part=>{
    if(part!==':')return part;
    const n=document.createElement('span');n.textContent=':';n.className='time-sep';n.style.animationDelay=-(Date.now()%1000)+'ms';return n;
   }));
  };
  const hide=(k,h)=>{if(nodes[k].hidden!==!!h)nodes[k].hidden=!!h};
  function measure(k,n){
   set(k,pct(n)); const bar=nodes[k+'bar'],v=Number.isFinite(n)?Math.max(0,Math.min(100,n)):0;
   if(bar.dataset.level!==String(v)){bar.dataset.level=v;bar.style.width=v+'%';bar.parentElement.parentElement.classList.toggle('low',Number.isFinite(n)&&n<=15)}
  }
  hide('menu',desktop&&!window.latitudeUnit);
  const feet=GroundNav.mount(desktop);
  const cash=Utility.wallet(host,[...host.querySelectorAll('.network')],nodes.menu);
  const ports=Utility.services(host,nodes);
  nodes.strip.append(FlightStatus.strip);
  let previousChart='',previousFaces='!!',which='time',last=null,prevCode='',prevShip='';
  const pages=FlightPages.mount(host,nodes,desktop,()=>update(last,!last));
  let mapMode='auto';
  const expanded=SectorChart.buildView();
  nodes.map.tabIndex=0;nodes.map.setAttribute('role','button');nodes.map.title='点开星系全图、空间站和星门';
  nodes.map.onclick=()=>expanded.open(nodes.map);
  nodes.map.onkeydown=e=>{if([' ','Enter'].includes(e.key))nodes.map.click()};
  function setQuantum(q){
   const time=which==='time';
   set('destination',q.dest||'目的地未知 / UNKNOWN');
   set('qtitle',time?'距量子结束还剩':'距目的地还剩');
   set('qenglish',time?'QUANTUM TRAVEL · TIME REMAINING':'QUANTUM TRAVEL · DISTANCE REMAINING');
   set('qvalue',time?eta(q.etaSeconds):gm(q.remainingM));
   set('qunit',time?'分秒  MIN / SEC':'吉米  GM');
   set('qsecondary',time?'剩余航程 / DIST   '+gm(q.remainingM)+' GM':'剩余时间 / ETA   '+eta(q.etaSeconds));
   set('qswitch',time?'切换距离 / GM':'倒计时 / ETA');
   nodes.qvalue.classList.toggle('long',nodes.qvalue.textContent.length>6);
  }
  nodes.qswitch.onclick=()=>{which=which==='time'?'distance':'time';if(last?.quantum)setQuantum(last.quantum)};
  function service(nav,ship){
   const dist=nav?.distanceM; const reason=nav?.quality;
   set('service-label',({onsite:'本站维修 / LOCAL SERVICE',quantum:'目的地维修 / ARRIVAL SERVICE',reference:'维修导航 · 地点估算 / REFERENCE','destination-reference':'目的地周边维修 / REFERENCE','destination-region':'目的地区域维修 / ARRIVAL AREA'})[reason]||'区域维修 / REPAIR FACILITY');
   set('facility',(nav?.name?Utility.placeName(last?.location?.map?.system,nav.name,nav.nameZh):'')||(!ship?'等待载具 / NO VEHICLE':!ship.size&&!ship.padType?'机库规格未知 / PAD UNKNOWN':!last?.location?.map?.system?'等待定位 / LOCATING':'未找到适配站点 / NO MATCH'));
   const dock=nav?.berth==='dock'||(!nav?.berth&&nav?.docking&&!nav?.checkPad&&(ship?.padType==='XL'||ship?.size==='Capital'));
   const pad=nav?.berth||nav?.pads?.at(-1);
   const badge=nav?.referenceOnly?'≈ ':'';
   const access=!nav?'':nav.checkPad?'机位待核 / CHECK':dock?badge+'对接口 / DOCK':
     pad==='XL'?badge+'超大型 / XL':pad?badge+'停机位 / '+pad:'';
   set('access',access);
   set('distance',Number.isFinite(dist)?(reason==='quantum'?'剩余 / DTG ':'参考 / EST ≈ ')+(dist>=1e9?gm(dist)+' GM':num(dist/1000,1)+' km'):nav?'距离待定 / NO RANGE':'');
  }
  let damage=null;
  const matchesMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const hit=(el,t,layer=false)=>{
   if(!el)return;
   const previous=Number(el.dataset.hitAt);
   if(previous&&t-previous<300)return;
   el.dataset.hitAt=String(t);
   const flash=layer?[{stroke:'var(--amber)',strokeWidth:15,opacity:1},{stroke:'var(--danger)',strokeWidth:12,opacity:.68},{}]:
     [{backgroundColor:'color-mix(in srgb, var(--accent) 54%, transparent)',boxShadow:'inset 0 -2px var(--amber)'},{backgroundColor:'color-mix(in srgb, var(--amber) 18%, transparent)'},{backgroundColor:'transparent'}];
   el.animate?.(flash,{duration:345,easing:'ease-out'});
  };
  function damageFeedback(m,ship,faces,still,travel){
   const now=performance.now(),hull=m?.defense?.hull,shield=m?.defense?.shield;
   const signature=ship?[ship.makerKey,ship.className||ship.name,m.source].join('/'):'';
   const prior=damage;
   const skip=!signature||still||matchesMotion?.matches||travel||m.flags?.shieldPowered===false||m.context?.power?.shield===false;
   const gauge=nodes.hull.closest('.meter');
   const health=Number.isFinite(hull)?Math.min(100,Math.max(0,hull)):100;
   if(gauge.dataset.health!==String(health)){
    gauge.dataset.health=String(health);
    const tint=health>=80?'var(--accent)':health>=45?'color-mix(in srgb,var(--amber) '+((80-health)*100/35)+'%,var(--accent))':'color-mix(in srgb,var(--danger) '+Math.min(100,(45-health)*100/30)+'%,var(--amber))';
    gauge.style.setProperty('--hull-ink',tint);
   }
   damage=signature?{signature,faces:faces.slice(),hull,shield,skip,now}:null;
   if(!prior||!signature||signature!==prior.signature||now-prior.now>1600||still||matchesMotion?.matches)return;
   const fell=(before,after)=>Number.isFinite(before)&&Number.isFinite(after)&&after<before-.001;
   if(fell(prior.hull,hull))hit(gauge,now);
   if(skip||prior.skip||prior.faces.length!==faces.length)return;
   if(faces.length){
    faces.forEach((value,i)=>{
     if(!fell(prior.faces[i],value))return;
     hit(nodes.faces.children[i],now);
     const j=faces.length===4?[0,2,3,1][i]:i;
     hit(host.querySelector('[data-shield-arc="'+j+'"]'),now,true);
    })
   }else if(fell(prior.shield,shield)){
    hit(nodes.shield.closest('.meter'),now);hit(host.querySelector('[data-shield-arc="0"]'),now,true)
   }
  }
  function update(input,stale=false,still=false){
   last=stale?null:input;
   feet.update(last,stale);
   const m=last, ship=m?.flags?.hasVehicle?m.ship:null,k=code(ship),f=ship?m.flight:null;
   const family=k==='gama'?(/railen/i.test(ship?.nameEn||ship?.name||'')?'railen':'syulen'):'';
   const mx=String(k==='mrai'&&/guardian[\s_-]*mx|守护者\s*MX/i.test([m?.ship?.name,m?.ship?.nameEn,m?.ship?.className].join(' ')));
   if(host.dataset.mx!==mx)host.dataset.mx=mx;
   if(host.dataset.gatac!==family)host.dataset.gatac=family;
   if(k!==prevCode){
    prevCode=k;document.body.dataset.maker=host.dataset.maker=k;
    hide('logo',!logo(k));hide('monogram',!!logo(k));
    if(logo(k))nodes.logo.src=logo(k);else nodes.logo.removeAttribute('src');
    set('monogram',brands[k]?.[2]||'M');
   }
   const sys=[ship?.name,ship?.role,ship?.cargoScu,k,ship?.manufacturer].join('|');
   if(sys!==prevShip){
    prevShip=sys;
    set('ship',shipName(ship)||'等待飞船 / STANDBY');
    const role=String(ship?.role||'').split(' / ')[0],zh=roles[role]||'';
    const parts=[brands[k]?brands[k][1]+' '+brands[k][2]:ship?.manufacturer,zh?zh+' '+role:'',Number.isFinite(ship?.cargoScu)?'额定 / CAP '+ship.cargoScu+' SCU':''];
    host.querySelector('.ship-ident').dataset.brief=[brands[k]?.[2]||ship?.manufacturer,Number.isFinite(ship?.cargoScu)?ship.cargoScu+' SCU':zh||role].filter(Boolean).join('   /   ');
    set('ship-role',ship?parts.filter(Boolean).join('  ·  '):'STAR LATITUDE   /   飞行仪表');
   }
   set('server',num(m?.telemetry?.serverFps,1));set('ping',num(m?.telemetry?.ping));
   const combat=FlightStatus.combat(m)&&!['MINING','SALVAGE'].includes(m?.context?.op),travel=!!ship&&m.quantum?.state==='TRAVELING';
   const mode=travel?'量子 / QT':!ship?'待机 / IDLE':combat?'战斗 / SCM':FlightStatus.preflight(m)?'飞行准备 / PREP':'巡航 / NAV';
   set('mode',mode);
   nodes.destination.onclick=()=>expanded.open(nodes.map);
   if(host.dataset.phase!==mode)host.dataset.phase=mode;
   hide('flight',travel);hide('quantum',!travel);hide('map',travel&&!desktop&&host.clientWidth>host.clientHeight);
   host.classList.toggle('qt',travel);
   if(travel){setQuantum(m.quantum);measure('qt-fuel',m.resources?.qf)}
   {
    set('speed',num(f?.speedMps));
    nodes.speed.classList.toggle('long',nodes.speed.textContent.length>3);
    const agl=f?.radarAltitude,valid=Number.isFinite(agl)&&agl>=0&&agl<1e9;
    hide('altitude-panel',!valid);
    if(valid){set('altitude',agl>=1000?num(agl/1000,agl>=1e5?0:2):num(agl));set('altitude-unit',agl>=1000?'km':'m')}
    const heading=Number.isFinite(f?.heading)?String((Math.round(f.heading)%360+360)%360).padStart(3,'0')+'°':'—';
    set('heading','航向  HDG   '+heading);
    measure('h2',ship?m.resources?.h2:null);measure('qf',ship?m.resources?.qf:null);
   }
   measure('hull',ship?m.defense?.hull:null);measure('shield',ship?m.defense?.shield:null);
   const faces=ship?m.defense?.faces||[]:[],signature=faces.map(pct).join('|');
   if(signature!==previousFaces){
    previousFaces=signature;
    const labels={1:['全向 OMNI'],2:['前 FWD','后 AFT'],4:['前 FWD','后 AFT','左 L','右 R']}[faces.length]||[];
    if(nodes.faces.children.length!==labels.length)nodes.faces.replaceChildren(...labels.map(lbl=>{
     const n=document.createElement('div');n.append(lbl,document.createElement('b'));return n;
    }));
    labels.forEach((lbl,i)=>{
     const n=nodes.faces.children[i];n.querySelector('b').textContent=pct(faces[i]);n.classList.toggle('low',faces[i]<=15);
    });
    hide('faces',!labels.length);
   }
   const s=SectorChart.get(m?.location),map=s.map;
   expanded.update(s,k,!m||FlightStatus.threat(m)||m.defense?.hull<=10&&m.defense?.hull!=null||travel&&Number.isFinite(m.quantum?.etaSeconds)&&m.quantum.etaSeconds<=3);
   const nearest=map.level==='site'||!!map.site;
   const surface=nearest&&(m?.context?.kind==='GROUND'||m?.context?.kind==='GRAVLEV'||m?.flags?.landed||map.site==='Area18'&&Number.isFinite(f?.altitude)&&f?.radarAltitude<=5000);
   const local=!travel&&(mapMode==='site'&&nearest||mapMode==='auto'&&surface);
   const flat=mapMode==='flat';
   const key=[k,s.key,s.body?.name,local,flat,s.place,map.origin,map.destination,Number.isFinite(map.progress)].join('/');
   if(previousChart!==key){
    previousChart=key;
    set('system',local?(map.site==='Area18'?'十八区 / AREA18':(s.body?.zh||'站点')+' / '+(s.body?.name||'SITE').toUpperCase()):s.sys?s.sys.zh+' / '+s.sys.en.toUpperCase():'星图 / SYSTEM');
    set('projection',local?'站点 / SITE  ⇄':flat?'俯视 / XY  ⇄':'简报 / NAV  ⇄');
    nodes.orbits.innerHTML=SectorChart.draw(s,k==='drak',flat,local);
    if(s.sys&&!matchMedia('(prefers-reduced-motion: reduce)').matches)nodes.orbits.firstElementChild?.animate([{opacity:.42,transform:'scale(.92)'},{opacity:1,transform:'scale(1)'}],{duration:410,easing:'cubic-bezier(.2,.78,.32,1)'});
    if(!s.sys)nodes.orbits.textContent='等待星系数据 / NO SYSTEM DATA';
    set('location-label',travel?'航向 / TO':map.level==='site'?'站点 / SITE':map.level==='moon'?'卫星 / MOON':'当前区域 / AREA');
   }
   SectorChart.move(nodes.orbits,map.progress);
   const name=travel?[map.destZh,map.destName||m.quantum.dest]:[map.zh,s.place||s.body?.name];
   set('position',Utility.placeName(s.key||map.system,name[1],name[0])||'位置未知 / UNKNOWN');
   const progress=Number.isFinite(map.progress)?Math.round(100*map.progress):null;
   hide('progress',!travel||progress==null);
   if(travel&&progress!=null){
    nodes.progress.style.setProperty('--nav-percent',progress+'%');
    set('observed','本段观测 / LEG  '+progress+'%');
   }
   const objective=m?.contract?.objective;
   const task=!!objective&&!travel&&!!(local||m?.context?.kind==='GROUND'||m?.context?.kind==='GRAVLEV'||!ship);
   hide('objective',!task);
   if(task)set('objective','◇  任务 / OBJ   '+String(objective).slice(0,140));
   pages.update(m,travel,combat);
   damageFeedback(m,ship,faces,still,travel);
   service(m?.location?.service,ship);
   ports.update(m,travel,combat);
   cash.update(m,combat||!ship||travel&&m.quantum.etaSeconds<=3);
   if(!['home','work'].includes(host.dataset.page))set('mode',({flight:'飞行 / FLT',combat:'战斗 / SCM',cargo:'货运 / CARGO',work:'作业 / OPS'})[host.dataset.page]||mode);
   const stats=Number.isFinite(m?.telemetry?.serverFps)&&Number.isFinite(m?.telemetry?.ping);
   const z=m?.context?.armistice;
   set('zone',z===true?'禁火区内 / ARMISTICE':z===false?'禁火区外 / OUTSIDE':'');
   nodes.zone.dataset.inside=String(z===true);
   set('land',m?.context?.landedKnown?(m.flags.landed?'已着陆 / LANDED':'飞行中 / IN FLIGHT'):'');
   set('status',demo?'演示 / DEMO':stale||!m?'等待游戏遥测 / NO SIGNAL':!ship?'请进入飞船驾驶座 / AWAITING PILOT':!stats?'调试统计未就绪 / DEBUG STATS UNAVAILABLE':'遥测在线 / TELEMETRY LIVE');
  }
  return {update,feet};
 }
 return {mount,code,logo,brands,shipName};
})();