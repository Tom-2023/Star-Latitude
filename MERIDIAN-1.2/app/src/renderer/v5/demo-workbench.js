// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// Only demo.html and the paired demo entry request this module. No presses,
// identifiers, balance records or flight events are taken from the live host.
(()=>{
 if(document.body.dataset.mode!=='demo'||!window.DemoLettering)return;
 const en=!!window.StarDisplay?.en,z=(cn,us)=>en?us:cn;
 const {TitleMotion,TitleFace,LatitudeLayout}=window.DemoLettering;
 const sheets=[
  ['boot','舰船启动','Ship startup',6200],
  ['ready','起飞准备','Preflight',7500],
  ['cruise','巡航仪表','Cruise',8500],
  ['flight','飞行与供电','Flight & power',6000],
  ['quantum','量子航行','Quantum travel',14700],
  ['combat','护盾受击','Shield impacts',7000],
  ['missile','导弹来袭','Missile warning',4300],
  ['eject','紧急弹射','Emergency ejection',3800],
  ['cargo','货运目标','Cargo objectives',6500],
  ['mine','采矿作业','Mining',7000],
  ['salvage','打捞作业','Salvage',7000],
  ['walk','步行导航','On foot',8500],
  ['original','A　原版','A　Original',3000],
  ['cinematic','B　地点大字','B　Cinematic',7500],
  ['military','C　战术简报','C　Briefing',7500],
  ['engineering','D　危机字卡','D　Countdown',3000],
 ];
 const titleTypes=sheets.slice(-4);
 const el=(tag,cls='',label='')=>Object.assign(document.createElement(tag),{className:cls,textContent:label});
 const btn=(name,fn,id='')=>{const b=el('button','',name);b.type='button';b.onclick=fn;if(id)b.dataset.demo=id;return b};
 const put=(n,v)=>{if(n.textContent!==v)n.textContent=v};
 const ships=FlightRoster.filter(v=>v.kind==='ship').sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}));
 const makers=[...new Set(ships.map(v=>v.code))];
 const brand=k=>Cockpit.brands[k]||[null,k.toUpperCase(),k.toUpperCase()];
 const shipName=r=>!en&&r.zh&&r.zh!==r.name?r.zh+' / '+r.name:r.name;
 const findShip=id=>ships.find(r=>r.id===id);
 const planets=SiteGuide5.rows.filter(r=>r.named&&r.name&&r.status!=='removed');
 const ids=['stanton','pyro','nyx'];
 const zone=k=>z({stanton:'斯坦顿',pyro:'派罗',nyx:'尼克斯'}[k]||k,k.slice(0,1).toUpperCase()+k.slice(1));
 const networkSystem=r=>r.station?.system||(['check','orbit','ruin'].includes(r.id)?'pyro':['levski','qv'].includes(r.id)?'nyx':'stanton');
 const nets=Object.values(FootRoutes.nets);
 let activeShip=findShip('400i')||ships[0],stop='orison';
 let place=planets.find(v=>/Seraphim Station/i.test(v.name))||planets[0];
 const entry=Date.now();
 const wallet={total:'1246380',at:entry,start:entry-58*3600000,rowCount:5,rows:[
  [entry-5000,'-120','1246380'],[entry-360000,'82000','1246500'],[entry-900000,'-3800','1164500'],
  [entry-29*3600000,'-42000','1168300'],[entry-57*3600000,'90000','1210300']
 ]};
 let index=0,span=0,ms=0,origin=null,run=0,primary=null,frameId=0,local={},auto=true,paused=false,started=false;
 let lastModel=null,animationStamp='',bootDuration=0,nowTitle=null,tick=0,auxLabel='',nextPaint=null;
 const chapter=()=>sheets[index][0],isTitle=()=>index>=sheets.length-4;
 const chooseShip=()=>{
  if(chapter()==='mine'&&!/\bMining\b/i.test(activeShip.role))return findShip('prospector')||activeShip;
  if(chapter()==='salvage'&&!/\bSalvage\b/i.test(activeShip.role))return findShip('vulture')||activeShip;
  return activeShip
 };
 const vessel=r=>{
  const l=r.length||0,size=l>120?'XL':l>=55?'L':l>=25?'M':l?'S':'';
  return {name:r.name,nameZh:r.zh||'',nameEn:r.name,makerKey:r.code,manufacturer:brand(r.code)[2],role:r.role||'',
   className:r.classes?.[0]||r.id,cargoScu:r.capacity??null,length:r.length||undefined,padType:size,size}
 };
 const head=el('section','demo-ribbon');
 head.setAttribute('aria-label',z('演示播放控制','Showcase controls'));
 const mark=el('strong','sl-demo-mark',z('演示','DEMO')),cur=el('div','sl-demo-chapter'),label=el('b'),detail=el('span');
 const prev=btn('‹',()=>advance(-1),'prev'),next=btn('›',()=>advance(1),'next');
 const lang=(n,v)=>{n.title=n.ariaLabel=v;n.setAttribute('aria-label',v)};
 lang(prev,z('上一段','Previous'));lang(next,z('下一段','Next'));
 const play=btn('',()=>{if(ms>=span-10){start(index,true)}else{auto=true;setPaused(!paused)}},'play');
 const repeat=btn('↻',()=>start(index,auto),'repeat');
 lang(repeat,z('重播本段','Replay'));
 const choose=btn(z('分类选看','Browse'),()=>browse('scenes'),'browse');
 const fill=el('i','sl-demo-meter');
 cur.append(label,detail);const switchEdition=btn('',()=>{
  window.slTryingEdition=true;
  const root=document.documentElement,compact=root.dataset.instruments!=='simple';
  root.dataset.instruments=compact?'simple':'plus';

  if(!['boot','ready','cruise','flight','combat','missile','cargo','mine','salvage'].includes(chapter()))go('combat')
  else if(chapter()==='missile'||chapter()==='boot')start(index,false)
 },'layout');
 lang(switchEdition,z('仅预览，切换简洁版与增强版','Preview only · switch layout'));
 head.append(mark,cur,switchEdition,prev,play,next,repeat,choose,fill);
 const dlg=el('dialog','sl-demo-catalog');
 dlg.setAttribute('aria-label',z('分类选看','Explore the showcase'));
 const backdrop=el('section','demo-letter-stage'),face=el('div','location-group');
 backdrop.hidden=true;face.innerHTML='<strong class="location-main"></strong><div class="location-sub"></div><div class="title-clock"></div>';
 const viewport=el('div','demo-title-viewport');
 viewport.append(face);backdrop.append(viewport);
 document.body.classList.add('sl-showcase');
 document.body.append(backdrop,head,dlg);
 function drawHeader(){
  const [,cn,us]=sheets[index];
  const main=auxLabel||z(cn,us);
  put(label,main);
  const subtitle=isTitle()?place.name:chapter()==='walk'?FootRoutes.nets[stop]?.en:primary?Cockpit.shortNames(primary).model:'';
  put(detail,[!en&&!auxLabel?us:'',subtitle||'',auto?z('循环','Loop'):z('单段','Single')].filter(Boolean).join('　·　'));
  put(play,paused?'▶':'Ⅱ');
  lang(play,paused?z('继续循环','Resume loop'):z('暂停循环','Pause loop'));
  play.setAttribute('aria-pressed',String(!paused));head.dataset.scene=chapter();
 }
 function setPaused(value){
  paused=value;origin=null;drawHeader();
  syncTitle()
 }
 function advance(d){start((index+d+sheets.length)%sheets.length,false)}
 function start(n,loop=false,after){
  if(n<0||n>=sheets.length)return;
  if(dlg.open)dlg.close();
  if(started){
   ShipBoot.stop();window.ShipAtlas?.close();window.FieldAtlas?.close();
   FlightDeck.update(null,true,false,true);
   for(const selector of ['.util-popup:not([hidden]) header button','.control-pad:not([hidden]) [data-close]','.flight-pages:not([hidden])']){
    const x=document.querySelector(selector);
    if(x?.matches('button'))x.click();else if(x)x.hidden=true
   }
  }
  started=true;index=n;auto=loop;paused=false;origin=null;ms=0;run++;lastModel=null;local={};auxLabel='';nextPaint=after;
  primary=vessel(chooseShip());span=sheets[n][3];animationStamp='';nowTitle=null;
  backdrop.hidden=!isTitle();face.classList.remove('entering');face.style.opacity='';face.style.scale='';
  if(chapter()==='boot'){
   const pref=window.StarDisplay?.boot;
   bootDuration=pref>0?pref*1000:BootTiming.duration(primary);span=bootDuration+1350;
  }
  if(isTitle())beginTitle();
  drawHeader();
 }
 function go(key,loop=false,after){start(sheets.findIndex(s=>s[0]===key),loop,after)}
 const placements={original:[50,50],cinematic:[7,45],military:[7,54],engineering:[2,54]};
 function settings(key){
  const [x,y]=placements[key],p=window.latitudePrefs||{};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {titleStyle:key,titleWidth:key==='engineering'?83:85,titleX:x,titleY:y,detailScale:100,
   mode:en?'en':'both',titleSide:'left',customPlacement:false,titleTiming:'short',
   motionB:p.motionB==='classic'?'classic':'new',motionC:p.motionC==='classic'?'classic':'new',
   zoomMs:key==='original'&&!reduced&&p.quantumZoom===true?TitleMotion.RAMP_MS:0};
 }
 function drawTitle(){
  if(!nowTitle||backdrop.hidden)return;
  const w=backdrop.clientWidth,h=backdrop.clientHeight;
  if(!w||!h)return;
  viewport.style.transform='none';
  // Portrait previews show the original widescreen face at a readable size,
  // keeping its aspect ratio and margins instead of stretching the type.
  const compact=w<h||w<600, sw=compact?1280:w,sh=compact?720:h;
  viewport.style.width=sw+'px';viewport.style.height=sh+'px';
  const bounds=LatitudeLayout.place(face,nowTitle,sw,sh);
  if(!compact||!bounds)return;
  const {x,y,w:bw,h:bh}=bounds;
  const inset=e=>Math.max(0,parseFloat(getComputedStyle(backdrop).getPropertyValue(e))||0);
  const left=inset('--demo-left'),right=inset('--demo-right'),available=Math.max(1,w-left-right);
  const scale=Math.min(available*.86/Math.max(bw,1),h*.63/Math.max(bh,1));
  const dx=left+(available-bw*scale)/2-x*scale,dy=(h-bh*scale)/2-y*scale;
  viewport.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')'
 }
 function beginTitle(){
  const key=chapter(),area=place.planet||place.body||'';
  const owner=({Crusader:'Crusader Industries',ArcCorp:'ArcCorp',microTech:'microTech',Hurston:'Hurston Dynamics'})[area];
  const data={title:place.name.toUpperCase(),subtitle:en?'':place.zh||'',body:area,
   owner,maker:primary.manufacturer,system:place.system,time:referenceClock(),timeBasis:'deviceLocal'};
  nowTitle=settings(key);
  face.querySelector('.location-main').textContent=data.title;
  face.querySelector('.location-sub').textContent=data.subtitle;
  TitleFace.apply(face,data,nowTitle);
  drawTitle();TitleMotion.play(face,nowTitle);
  const sch=TitleMotion.schedule(nowTitle);
  span=Math.round(sch.total*1000+nowTitle.zoomMs);
  syncTitle();
 }
 function syncTitle(){
  if(!nowTitle)return;
  const t=ms-nowTitle.zoomMs;
  if(nowTitle.zoomMs){
   const zt=TitleMotion.zoom(ms/nowTitle.zoomMs);
   face.style.scale=String(zt.scale);face.style.opacity=t<0?String(zt.opacity):'';
  }
  for(const a of face.getAnimations({subtree:true})){
   if(!Number.isFinite(a.effect?.getTiming().iterations))continue;
   if(a.playState!=='paused')a.pause();a.currentTime=Math.max(0,t)
  }
 }
 new ResizeObserver(drawTitle).observe(backdrop);
 document.fonts.ready.then(drawTitle);
 function pickSite(){if(planets.length<2)return;const i=planets.indexOf(place);place=planets[(i+1+Math.floor(Math.random()*(planets.length-1)))%planets.length]}
 const stantonPoint=name=>AtlasData.points.find(p=>p.system==='stanton'&&p.name===name);
 const launchPoint=stantonPoint('Crusader'),targetPoint=stantonPoint('microTech');
 const legMetres=launchPoint?.xyz&&targetPoint?.xyz?Math.hypot(...launchPoint.xyz.map((n,i)=>n-targetPoint.xyz[i])):null;
 const locations={mine:stantonPoint('ARC-L1 Wide Forest Station'),salvage:stantonPoint('CRU-L1 Ambitious Dream Station')};
 const referenceClock=()=>{
  const d=new Date();
  return [d.getHours(),d.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':')
 };
 function jobModel(m,key,t){
  const mining=key==='mine',zone=locations[key],code=mining?'ARC-L1':'CRU-L1';
  const c=m.context,f=m.flight;
  c.op=mining?'MINING':'SALVAGE';c.lastTool=mining?'minfract':'salboth';
  c.armistice=false;
  const body=zone?.body||(mining?'ArcCorp':'Crusader');
  m.location={
   map:{system:'stanton',body,place:code,level:'site',time:referenceClock(),timeBasis:'reference'},
   hierarchy:['STANTON',body.toUpperCase(),code],
   service:zone?{name:zone.name,nameZh:zone.zh,distanceM:null,quality:'reference'}:null
  };
  // The wreck and ore belt are in space. No inherited planetary altitude,
  // boost, gravity, or 187 m/s cruise sample while positioning tools.
  const speed=(mining?6:3)*Math.max(0,1-t/4)**2;
  Object.assign(f,{speedMps:speed,heading:(mining?76:218)+Math.min(t,4)*.65,
   altitude:undefined,radarAltitude:undefined,vsi:undefined,gForce:0,gPeak:0,
   boost:{engaged:false,critical:false,reserves:1,output:0}});
  m.resources.boost=100;
  m.contract=mining?
   {id:'demo-mine',title:z('扫描矿区','Survey the belt'),objective:z('扫描 ARC-L1 矿区','Scan the ARC-L1 belt'),completed:1,total:3}:
   {id:'demo-salvage',title:z('残骸回收','Wreck recovery'),objective:z('回收 CRU-L1 附近的残骸','Salvage the wreck near CRU-L1'),completed:1,total:3};
 }
 function makeModel(){
  const key=chapter(),t=ms/1000,i=Math.floor(ms/50);
  const foot=key==='walk',dock=key==='ready'||key==='boot',qt=key==='quantum',fight=['combat','missile','eject'].includes(key);
  const m=sampleFrame(foot?155:dock?271:qt?1640+Math.min(i,292):420+i%204);
  const c=m.context,f=m.flight,p=c.power;
  Object.assign(m,{source:'demo',demoRun:run,timestamp:Date.now(),frameSeq:++frameId,bootAt:1,wallet,ship:foot?null:primary});
  Object.assign(m.flags,{hasVehicle:!foot,onFoot:foot,landed:dock});c.landedKnown=!foot;
  c.game='IN_GAME';c.motion=foot?'ON_FOOT':'SEATED';c.role=foot?'':'PILOT';
  m.contract=(key==='cargo'||qt)?{title:z('奥里森 → 新巴贝奇','Orison → New Babbage'),objective:z('将货物送至新巴贝奇','Deliver the shipment to New Babbage'),completed:1,total:2,id:'demo-haul'}:null;
  if(foot){
   const n=FootRoutes.nets[stop];m.demoStop=stop;
   m.location={map:{system:networkSystem(n),place:n.en,zh:n.zh,level:'site',time:referenceClock(),timeBasis:'reference'}};
   m.contract=null;return m
  }
  c.door='CLOSED';c.doorLock='UNLOCKED';c.lights=true;c.hud=false;c.vtol='RETRACTED';
  Object.assign(f.ifcs,{esp:true,proximity:true,coupled:true,gSafe:true});
  c.lamps.misl=key==='missile'?'MAJOR_FLASHING':'NOMINAL';
  f.masterMode=fight?'SCM':'NAV';c.op=fight?'COMBAT':qt?'QUANTUM_NAVIGATION':'FLIGHT';
  if(!qt){
   p.shield=true;m.flags.shieldPowered=true;m.defense.faces=[100,100,100,100];m.defense.shield=100;
   c.gear=dock?'DEPLOYED':'RETRACTED';
   Object.assign(m.location.map,{time:referenceClock(),timeBasis:'reference'});
  }
  Object.assign(p,{gravity:true,sensors:true,emitter:true,generator:true,cooling:true,life:true});
  if(dock){
   f.speedMps=f.radarAltitude=f.altitude=0;
   c.vtol='DEPLOYED';
   p.main=p.shield=p.weapon=p.engine=p.gravity=p.sensors=p.emitters=p.shieldGen=false
  }
  if(qt&&m.quantum.state==='TRAVELING'&&legMetres){
   const progress=Math.max(0,Math.min(1,1-m.quantum.etaSeconds/8.3));
   Object.assign(m.location.map,{origin:launchPoint.name,destination:targetPoint.name,progress});
   m.quantum.remainingM=legMetres*(1-progress);m.resources.qf=78-progress*17;
   m.quantum.travelProgress=progress;
   m.quantum.leg={progress,seconds:progress*8.3,km:legMetres*progress/1000,kmps:legMetres/8300,spentPct:progress*17,projectedPct:progress>=.25?17:null};
  }
  if(fight){
   const a=Math.min(4,Math.max(0,Math.floor((t-.15)/.95)));
   m.defense.faces=[0,1,2,3].map(j=>key==='eject'||j<a?0:Math.max(0,100-j*4));
   m.defense.shield=Math.round(m.defense.faces.reduce((a,b)=>a+b,0)/4);
   m.defense.hull=key==='eject'?6:a===4?Math.max(28,100-Math.floor((t-3.95)*4)*6):100;
  }
  if(key==='mine'||key==='salvage')jobModel(m,key,t);
  if(key==='cruise'&&starSystem!=='stanton'){m.location={map:{system:starSystem,level:'system'},hierarchy:[starSystem.toUpperCase()],service:null}}
  if(key==='flight'||key==='cargo')m.demoPage=key;
  for(const [target,group] of [[c,local.context],[f,local.flight],[p,local.power],[f.ifcs,local.ifcs]])Object.assign(target,group);
  if(!p.shield){m.flags.shieldPowered=false;m.defense.faces=[0,0,0,0];m.defense.shield=0}
  return m
 }
 function interact(k){
  if(!lastModel?.flags.hasVehicle||isTitle())return;
  setPaused(true);
  const m=lastModel,x=m.context,f=m.flight,p=x.power;
  const set=(name,fields)=>Object.assign(local[name]??={},fields);
  if(k==='power'||k==='ready'){
   const on=k==='ready'||!FlightPower.supply(m);
   set('power',{main:on,engine:k==='ready',weapon:on,shield:on,shieldGen:on,emitters:on,gravity:on,life:on,cooling:on,sensors:on});
  }else if(['shield','engine','weapon'].includes(k))set('power',{[k]:!p[k],main:true});
  else if(k==='gear'||k==='vtol')set('context',{[k]:x[k]==='DEPLOYED'?'RETRACTED':'DEPLOYED'});
  else if(k==='lights'||k==='hud')set('context',{[k]:!x[k]});
  else if(k==='lock')set('context',{doorLock:x.doorLock==='LOCKED'?'UNLOCKED':'LOCKED'});
  else if(k.startsWith('door')){
   const opening=k==='dooropen'||k!=='doorclose'&&x.door!=='OPENED';
   set('context',{door:opening?'OPENED':'CLOSED'})
  }else if(['coupled','gsafe','assist','esp'].includes(k)){
   const id=({gsafe:'gSafe',assist:'proximity'})[k]||k;
   set('ifcs',{[id]:!f.ifcs[id]})
  }else if(['scm','nav','mode'].includes(k)){
   const scm=k==='scm'||k==='mode'&&f.masterMode!=='SCM';
   set('flight',{masterMode:scm?'SCM':'NAV'});set('context',{op:scm?'COMBAT':'FLIGHT'})
  }else if(['minemode','salvmode','flymode','scan'].includes(k)){
   const op={minemode:'MINING',salvmode:'SALVAGE',flymode:'FLIGHT',scan:x.op==='SCANNING'?'FLIGHT':'SCANNING'}[k];
   set('context',{op,lastTool:''});set('flight',{masterMode:'NAV'});
  }else if(['minfract','minextract','markfrac','markextr','minclear','minetype'].includes(k)){
   set('context',{lastTool:({markfrac:'minfract',markextr:'minextract',minclear:'',minetype:x.lastTool==='minfract'?'minextract':'minfract'})[k]??k});
  }else if(['salfrac','saldiss','salcycle','salboth','salleft','salright'].includes(k)){
   set('context',{lastTool:k==='salcycle'?(x.lastTool==='salfrac'?'salboth':'salfrac'):k})
  }else if(k==='map'){document.getElementById('phone-map')?.click();return}
  FlightDeck.notice('cmd'+k,Cockpit.code(primary),true)
 }
 FlightDeck.demo(interact);
 function frame(now){
  put(switchEdition,document.documentElement.dataset.instruments==='simple'?z('简洁版 ⇄','Simple ⇄'):z('增强版 ⇄','Enhanced ⇄'));
  if(!started)start(0,true);
  if(!paused&&!dlg.open&&origin!==null)ms+=Math.max(0,Math.min(500,now-origin));
  origin=now;
  if(!paused&&ms>=span){
   if(auto){if(index===sheets.length-1)pickSite();start((index+1)%sheets.length,true)}
   else{ms=span;setPaused(true);if(isTitle()){ms=nowTitle.zoomMs+(TitleMotion.schedule(nowTitle).enter+.25)*1000;syncTitle()}}
  }
  if(!animationStamp&&chapter()==='boot'){ShipBoot.launch(primary,now,bootDuration,run,'pilot');animationStamp='boot'}
  if(isTitle())syncTitle();
  fill.style.transform='scaleX('+Math.min(1,ms/span)+')';
  if(nextPaint&&lastModel?.demoRun===run){
   const after=nextPaint,scene=run;nextPaint=null;
   requestAnimationFrame(()=>{if(scene!==run)return;setPaused(true);after()})
  }
  if(!lastModel||now-tick>42){lastModel=makeModel();tick=now}
  return lastModel
 }
 function slTouch(e){
  if(head.contains(e.target)||dlg.contains(e.target)||e.target===dlg||!started)return;
  if(!paused&&!isTitle()&&chapter()!=='boot')setPaused(true)
 }
 document.addEventListener('pointerdown',slTouch,true);
 document.addEventListener('keydown',e=>{
  if(dlg.open||document.querySelector('dialog[open]')||e.target.closest?.('input,select,textarea,button,[contenteditable],.sl-space-camera'))return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();advance(e.key==='ArrowLeft'?-1:1)}
  if(e.code==='Space'){e.preventDefault();play.click()}
 });
 document.addEventListener('click',event=>{
  const item=event.target.closest?.('.flight-pages [data-page]');
  if(!item)return;
  auxLabel=({home:z('巡航总览','Overview'),flight:z('飞行与供电','Systems'),combat:z('战斗仪表','Combat'),cargo:z('货运目标','Cargo'),work:z('作业面板','Industry')})[item.dataset.page]||'';
  drawHeader()
 });
 document.addEventListener('visibilitychange',()=>{origin=null});
 const heading=el('header'),name=el('strong','',z('演示目录','Showcase')),quit=btn('×',()=>dlg.close(),'exit');
 lang(quit,z('关闭','Close'));heading.append(name,quit);
 const groups=el('nav'),filters=el('div','sl-demo-filters'),hint=el('p'),body=el('div','sl-demo-results');
 dlg.append(heading,groups,filters,hint,body);
 const addFilter=(options,current,change,title)=>{
  const field=el('select');lang(field,title);
  for(const [id,display] of options)field.add(new Option(display,id));
  field.value=current;field.onchange=()=>change(field.value);filters.append(field);return field
 };
 function finder(place,update){
  const query=el('input');query.type='search';query.autocomplete='off';query.placeholder=place;lang(query,place);
  query.oninput=()=>update(query.value);filters.append(query);return query
 }
 const norm=s=>String(s||'').normalize('NFKD').toLowerCase().replace(/[\s\p{P}\p{M}]/gu,'');
 const match=(text,q)=>!q||norm(text).includes(norm(q));
 const entryButton=(title,sub,fn,selected,ref)=>{
  const b=btn('',fn);b.dataset.item=ref;b.setAttribute('aria-current',String(!!selected));b.append(el('b','',title),el('small','',sub||''));
  body.append(b)
 };
 const shipButton=(r,fn,active)=>{
  const short=Cockpit.shortNames(r),full=shipName(r),line=en?brand(r.code)[2]:brand(r.code)[1];
  const box=el('div','fleet-choice'),b=btn('',fn),expand=el('details');
  b.dataset.item=r.id;b.setAttribute('aria-current',String(!!active));b.setAttribute('aria-label',full);
  b.append(el('small','',r.code.toUpperCase()+' · '+line),el('b','',en?short.model:short.cn||short.model));
  if(!en&&short.model!==short.cn)b.append(el('span','',short.model));
  if(short.tag)b.append(el('em','',en?'Wikelo · '+(short.suffix.split('·')[1]||'Special'):short.tag));
  expand.append(el('summary','',z('完整名称','Full name')),el('span','',full+'\n'+(en?brand(r.code)[2]:line+' / '+brand(r.code)[2])));
  box.append(b,expand);body.append(box)
 };
 const clearBody=()=>{body.replaceChildren();body.scrollTop=0};
 const empty=()=>{if(!body.children.length)body.append(el('p','',z('未找到。试试中文、英文或缩写。','No matches. Try a name or abbreviation.')))};
 const tabs=[['scenes',z('功能','Scenes')],['fleet',z('船厂与船型','Fleet')],['title',z('地点大字','Titles')],['maps',z('地图','Maps')]];
 let starSystem='stanton',filterMaker='',region='',kind='foot',seenBefore=null;
 function estimate(key,d){
  if(key==='boot'){
   const pref=window.StarDisplay?.boot;
   return (pref>0?pref*1000:BootTiming.duration(vessel(activeShip)))+1350
  }
  if(Object.hasOwn(placements,key)){
   const opts=settings(key);return TitleMotion.schedule(opts).total*1000+opts.zoomMs
  }
  return d
 }
 function browse(id){
  if(!dlg.open){seenBefore={paused,run};dlg.showModal()}
  groups.replaceChildren();filters.replaceChildren();clearBody();
  for(const [code,label] of tabs){
   const b=btn(label,()=>browse(code),code);
   b.setAttribute('aria-pressed',String(code===id));groups.append(b)
  }
  body.dataset.tab=id;filters.hidden=false;
  if(id==='scenes'){
   filters.hidden=true;
   hint.textContent=z('选一段单独看。点仪表可试操作，▶ 恢复循环。演示不控制游戏。','Pick a scene. Interact to pause, ▶ to loop. No commands reach the game.');
   sheets.forEach(([key,cn,us,d],i)=>entryButton(z(cn,us),String(i+1).padStart(2,'0')+'  /  '+(en?Math.round(estimate(key,d)/1000)+' s':us),()=>start(i,false),i===index,key))
  }
  if(id==='fleet'){
   let q='';
   const draw=()=>{
    clearBody();
    for(const r of ships){
     if(filterMaker&&r.code!==filterMaker||!match([r.name,r.zh,r.code,...brand(r.code),...r.aliases||[]].join(' '),q))continue;
     shipButton(r,()=>{activeShip=r;go('boot')},activeShip.id===r.id)
    }
    empty()
   };
   hint.textContent=z('选船后重播启动。采矿和打捞时会临时换用合适的船型，结束后恢复所选船型。','Choose a ship to replay startup. Mining and salvage use a suitable ship, then switch back to your selection.');
   const vendors=makers.map(k=>[k,en?brand(k)[2]:brand(k)[1]+' / '+brand(k)[2]]).sort((a,b)=>a[1].localeCompare(b[1]));
   addFilter([['',z('全部船厂','All makers')],...vendors],filterMaker,v=>{filterMaker=v;draw()},z('船厂','Maker'));
   finder(z('船名 / 型号 / 厂商','Name or model'),v=>{q=v;draw()});
   filters.append(btn(z('推荐搭配','Defaults'),()=>{activeShip=findShip('400i')||ships[0];filterMaker='';go('boot')},'reset-fleet'));
   draw()
  }
  if(id==='title'){
   hint.textContent=z('选择地点后点样式预览。演示时钟显示本机时间。','Choose a location and style. The demo clock uses your device time.');
   let q='';const draw=()=>{
    clearBody();for(const [key,cn,us] of titleTypes)entryButton(z(cn,us),en?place.name:(place.zh||place.name)+' / '+place.name,()=>go(key),key===chapter(),key);
   };
   const choices=addFilter([],0,v=>{if(planets[+v])place=planets[+v];draw()},z('地点','Location'));
   const search=()=>{
    choices.replaceChildren();
    planets.forEach((r,i)=>{if(match([r.name,r.zh,r.body,r.system,zone(r.system)].join(' '),q))choices.add(new Option((en?'':(r.zh||'')+'  ')+r.name,i))});
    if(!choices.length){clearBody();empty();return}
    const target=planets.indexOf(place);if(Array.from(choices.options).some(o=>+o.value===target))choices.value=String(target);
    place=planets[+choices.value];draw()
   };
   const input=finder(z('搜索地名','Find place'),v=>{q=v;search()});
   filters.append(btn(z('随机地点','Shuffle'),()=>{pickSite();q=input.value='';search()},'random'));
   search()
  }
  if(id==='maps'){
   let q='';
   hint.textContent=z('在任务图和舱内图上拖动平移，双指捏合或滚轮缩放。可旋转、点开全屏。','Drag to pan deck and mission plans. Pinch or scroll to zoom. Rotate or expand to full screen.');
   const draw=()=>{
    clearBody();location.disabled=kind==='ship';
    const test=(sys,text)=>(!region||region===sys)&&match(text+' '+zone(sys)+' '+sys,q);
    if(kind==='foot'){
     for(const v of nets){
      const sys=networkSystem(v);
      if(test(sys,v.zh+v.en))entryButton(z(v.zh,v.en),zone(sys)+' · '+(en?'Transit':v.en),()=>{stop=v.id;go('walk',false,()=>{})},stop===v.id,v.id)
     }
    }else if(kind==='mission'){
     for(const v of FieldIndex.areas){
      const sys=ids[v.sys];
      if(test(sys,[v.zh,v.en,v.marks].join(' ')))entryButton(z(v.zh,v.en),zone(sys)+' · '+(en?'Mission':v.en),()=>go('walk',false,()=>FieldAtlas.open(v.id)),false,v.id)
     }
    }else if(kind==='system'){
     for(const k of ids)if(test(k,zone(k)))entryButton(zone(k),k.toUpperCase(),()=>{starSystem=k;go('cruise',false,()=>document.getElementById('phone-map')?.click())},false,k)
    }else{
     for(const r of ships){
      if(!match([r.name,r.zh,r.code,r.aliases,...brand(r.code)].join(' '),q))continue;
      shipButton(r,()=>{activeShip=r;go('cruise',false,()=>ShipAtlas.open(primary,{demo:true,map:lastModel?.location?.map}))},activeShip.id===r.id,r.id)
     }
    }
    empty()
   };
   addFilter([['foot',z('步行与交通','On foot')],['mission',z('任务与副本','Missions')],['ship',z('舰内甲板','Deck plans')],['system',z('星系导航','Star charts')]],kind,v=>{kind=v;draw()},z('地图类型','Map type'));
   const location=addFilter([['',z('全部星系','All systems')],...ids.map(k=>[k,zone(k)])],region,v=>{region=v;draw()},z('星系','System'));
   finder(z('搜索地图','Find maps'),v=>{q=v;draw()});draw()
  }
 }
 dlg.addEventListener('close',()=>{origin=null;if(seenBefore?.run===run)paused=seenBefore.paused;seenBefore=null});
 window.SLDemo={frame,go,browse,get chapter(){return chapter()},get model(){return lastModel},get paused(){return paused},get span(){return span}};
})();
