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
  ['flight','飞行与供电','Systems',6000],
  ['quantum','量子航行','Quantum travel',14700],
  ['combat','护盾受击','Shield impacts',7000],
  ['missile','导弹来袭','Missile warning',4300],
  ['eject','紧急弹射','Emergency ejection',3800],
  ['cargo','货运目标','Cargo',6500],
  ['mine','采矿作业','Mining',7000],
  ['salvage','打捞作业','Salvage',7000],
  ['walk','步行导航','On foot',8500],
  ['original','A　原版','A　Original',4050],
  ['cinematic','B　地点','B　Location',7700],
  ['military','C　战术简报','C　Briefing',7700],
  ['engineering','D　红线字卡','D　Time card',4050],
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
 let activeShip=findShip('400i')||ships[0],chosen=false,stop='orison';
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
  if(!chosen&&chapter()==='mine')return findShip('prospector')||activeShip;
  if(!chosen&&chapter()==='salvage')return findShip('vulture')||activeShip;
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
  chosen=true;
  if(!['boot','ready','cruise','flight','combat','missile','cargo','mine','salvage'].includes(chapter()))go('combat')
  else if(chapter()==='missile'||chapter()==='boot')start(index,false)
 },'layout');
 lang(switchEdition,z('仅预览，切换简洁版与增强版','Preview only · switch layout'));
 head.append(mark,cur,switchEdition,prev,play,next,repeat,choose,fill);
 const dlg=el('dialog','sl-demo-catalog');
 dlg.setAttribute('aria-label',z('分类选看','Explore the showcase'));
 const backdrop=el('section','demo-letter-stage'),face=el('div','location-group');
 backdrop.hidden=true;face.innerHTML='<strong class="location-main"></strong><div class="location-sub"></div><div class="title-clock"></div>';
 backdrop.append(face);
 document.body.classList.add('sl-showcase');
 document.body.append(backdrop,head,dlg);
 const css=el('style');
 css.textContent=String.raw`
body.sl-showcase{--barH:clamp(40px,6.3vh,66px);--safeBar:calc(var(--barH) + max(env(safe-area-inset-top,0px),var(--sl-top,0px)))}
body[data-mode=demo].sl-showcase>:is(#desktop-dashboard,#phone-dashboard,.cockpit,.ground-nav,.ship-boot,.control-pad,.departure){top:var(--safeBar)!important;padding-top:0!important}
.demo-ribbon,.sl-demo-catalog{font:500 clamp(13px,1.65vh,19px)/1.25 B,'Microsoft YaHei UI',sans-serif;color:#e8f9ff;text-align:left;box-sizing:border-box}
.demo-ribbon *,.sl-demo-catalog *{box-sizing:border-box;min-width:0}
.demo-ribbon{position:fixed;inset:0 0 auto;height:var(--safeBar);z-index:1400;display:flex;align-items:center;gap:clamp(3px,1vw,20px);background:#0a1a27;border-bottom:1px solid #244456;padding:env(safe-area-inset-top,0px) max(1.8vw,env(safe-area-inset-right,0px)) 0 max(1.8vw,env(safe-area-inset-left,0px))}
.sl-demo-mark{color:#8ce6d9;letter-spacing:.12em;font-size:.83em;border:1px solid #417476;padding:.36em .54em}
.sl-demo-chapter{flex:1;display:flex;align-items:baseline;gap:1.1em;min-width:0}
.sl-demo-chapter b{font-size:1.14em;white-space:nowrap}
.sl-demo-chapter span{font-size:.89em;color:#9cbccc;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.demo-ribbon button,.sl-demo-catalog button,.sl-demo-catalog select,.sl-demo-catalog input{font:inherit;display:block;box-shadow:none;letter-spacing:normal;text-transform:none;background:#102738;border:1px solid #2a485b;border-radius:.4em;color:inherit;cursor:pointer;min-height:2.3em;padding:.48em .86em;touch-action:manipulation;margin:0;line-height:1.22}
.demo-ribbon button{height:calc(var(--barH) - 8px);min-width:2em;min-height:28px;padding:0 .56em;font-weight:600;font-size:1.12em}
.demo-ribbon :is([data-demo=prev],[data-demo=next]){font-size:1.6em;min-width:1.5em;padding:0 .2em}
.demo-ribbon [data-demo=layout]{color:#a0ede0;white-space:nowrap;min-width:max-content;font-size:.94em}
@media(max-width:560px){.demo-ribbon [data-demo=prev],.demo-ribbon [data-demo=repeat]{display:none}}
.demo-ribbon [data-demo=browse],.sl-demo-catalog button[aria-pressed=true]{background:#94e4d8;color:#062032;border-color:#94e4d8;font-weight:700}
.demo-ribbon button:is(:focus-visible,:hover),.sl-demo-catalog button:is(:focus-visible,:hover,[aria-current=true]){border-color:#a2efe2;outline-offset:2px}
.sl-demo-meter{position:absolute;background:#83d7cd;bottom:-1px;height:2px;width:100%;left:0;transform-origin:left}
.sl-demo-catalog[open]{display:grid;grid-template-rows:auto auto auto auto minmax(0,1fr);gap:.75em;position:fixed;inset:0;max-width:none;max-height:none;margin:auto;padding:1.25em;width:min(94vw,1080px,calc(100vw - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px) - 16px));height:min(90dvh,790px,calc(100dvh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 14px));background:linear-gradient(135deg,#102838,#08151f 72%);border:1px solid #315264;border-radius:.8em;overflow:hidden;color-scheme:dark}
.sl-demo-catalog .sl-demo-results{grid-row:5}.sl-demo-catalog::backdrop{background:#020b14dc}
.sl-demo-catalog header{display:flex;align-items:center;justify-content:space-between;font-size:1.25em}
.sl-demo-catalog header button{min-height:0;font-size:1.38em;line-height:1em;padding:.16em .46em}
.sl-demo-catalog nav,.sl-demo-filters:not([hidden]){display:flex;gap:.4em}
.sl-demo-catalog nav button,.sl-demo-filters :is(select,input){flex:1;white-space:nowrap}
.sl-demo-catalog input{font-size:max(16px,1em)}
.sl-demo-catalog p{padding:0;margin:0;color:#a7c6d6;line-height:1.45;font-size:.95em}
.sl-demo-results{min-height:0;overflow:auto;display:grid;align-content:start;grid-template-columns:repeat(auto-fit,minmax(min(100%,13em),1fr));gap:.5em;touch-action:pan-y;overscroll-behavior:contain;scrollbar-color:#46707a transparent}
.sl-demo-results button{min-height:4.1em;text-align:left;padding:.72em 1em;white-space:normal;touch-action:pan-y;overflow-wrap:anywhere}
.sl-demo-results button[aria-current=true]{box-shadow:inset 3px 0 #8ce6d9;background:#18404b}
.sl-demo-results small{display:block;margin-top:.33em;font-size:.84em;color:#a1c7d5}
.demo-letter-stage{position:fixed;inset:var(--safeBar) 0 0;z-index:1300;pointer-events:auto;overflow:hidden;background:radial-gradient(ellipse at 98% 140%,#476675 0,#122c3c 56%,#366478 56.6%,#0b2333 58%,transparent 62%),linear-gradient(150deg,#07121d,#0b2235)}
.demo-letter-stage[hidden],.sl-demo-catalog [hidden]{display:none!important}
.demo-letter-stage .location-group{position:absolute;text-align:center;width:max-content;white-space:nowrap;font-family:Bahnschrift,'Microsoft YaHei UI',sans-serif}
.demo-letter-stage .location-main,.demo-letter-stage .location-sub{display:block;font-weight:700;width:max-content;line-height:1.06}
.demo-letter-stage [data-style=original] :is(.location-main,.location-sub){margin-inline:auto}
.demo-letter-stage [data-style=original] .location-sub{letter-spacing:.19em;line-height:1.25}
.demo-letter-stage .location-sub:empty{display:none}
@media(max-width:720px){
 .demo-ribbon{gap:4px}.sl-demo-chapter{display:block}.sl-demo-chapter b,.sl-demo-chapter span{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.sl-demo-chapter b{font-size:1em}.sl-demo-chapter span{font-size:.8em}
 .sl-demo-catalog[open]{padding:.7em;gap:.55em}
 .sl-demo-catalog nav button,.sl-demo-filters :is(select,input,button){padding:.6em .2em}
 .sl-demo-results{grid-template-columns:repeat(2,minmax(0,1fr))}.sl-demo-results button{padding:.65em}
}
@media(max-width:500px){.sl-demo-mark{display:none}.demo-ribbon button{font-size:1em}.sl-demo-filters:not([hidden]){flex-wrap:wrap}.sl-demo-filters input{order:2;flex-basis:100%}.sl-demo-catalog nav button{font-size:12px;flex:auto}}
@media(max-height:480px){body.sl-showcase{--barH:38px}.sl-demo-catalog[open]{padding:.55em .9em;gap:.45em;height:calc(100dvh - env(safe-area-inset-bottom,0px) - env(safe-area-inset-top,0px) - 8px)}.sl-demo-catalog p{font-size:12px}.sl-demo-catalog header{font-size:1.1em}.sl-demo-results{grid-template-columns:repeat(3,minmax(0,1fr))}.sl-demo-catalog nav button{min-height:32px}}
.sl-demo-catalog[open]{grid-template-columns:minmax(0,1fr)}
.sl-demo-catalog .sl-demo-results{grid-auto-rows:max-content}
.sl-demo-catalog .sl-demo-results button{height:auto;max-height:none;min-width:0;width:100%;white-space:normal;overflow-wrap:anywhere;line-height:1.3}
.sl-demo-results :is(b,small,span){display:block;text-overflow:clip;white-space:normal;max-width:100%;height:auto;overflow-wrap:anywhere;line-height:1.3}
.sl-demo-results .fleet-choice{display:grid;grid-template-rows:1fr auto;min-width:0;border:1px solid #2a485b;border-radius:.4em;background:#102738;align-content:start}
.sl-demo-results .fleet-choice button{display:flex;flex-direction:column;justify-content:start;align-items:stretch;padding:.72em .82em .54em;gap:.24em;border:0;background:transparent;border-radius:.4em .4em 0 0;text-align:left}
.sl-demo-results .fleet-choice:is(:hover,:focus-within){border-color:#8ce6d9}
.sl-demo-results .fleet-choice button[aria-current=true]{background:#18404b}
.sl-demo-results .fleet-choice b{font-weight:650;font-size:1.07em;color:#f1f9ff}
.sl-demo-results .fleet-choice small{margin:0;letter-spacing:.02em;color:#8ce6d9}
.sl-demo-results .fleet-choice span{color:#b1cddc;font-size:.93em}
.sl-demo-results .fleet-choice em{margin-top:auto;padding-top:.28em;font-size:.85em;color:#e3c69c;font-style:normal}
.sl-demo-results .fleet-choice summary{cursor:pointer;padding:.53em .92em;color:#a9c8d9;font-size:.86em;border-top:1px solid #264351;line-height:1.3;touch-action:manipulation}
.sl-demo-results .fleet-choice details[open] summary{color:#8ce6d9}
.sl-demo-results .fleet-choice details span{padding:.2em .85em .78em;white-space:pre-line;user-select:text}
@media(max-width:370px){.sl-demo-catalog[open] nav button{font-size:11px;padding:.5em .1em}.sl-demo-catalog[open] .sl-demo-results{gap:.34em}.sl-demo-results .fleet-choice button{padding:.62em}}
`;
 document.head.append(css);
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
  backdrop.hidden=!isTitle();face.classList.remove('entering');face.style.opacity='';
  if(chapter()==='boot'){
   const pref=window.StarDisplay?.boot;
   bootDuration=pref>0?pref*1000:BootTiming.duration(primary);span=bootDuration+1350;
  }
  if(isTitle())beginTitle();
  drawHeader();
 }
 function go(key,loop=false,after){start(sheets.findIndex(s=>s[0]===key),loop,after)}
 function drawTitle(){
  if(!nowTitle)return;
  const w=backdrop.clientWidth,h=backdrop.clientHeight;
  LatitudeLayout.place(face,nowTitle,w,h)
 }
 function beginTitle(){
  const key=chapter(),style={original:[78,50,50],cinematic:[83,7,58],military:[85,8,48],engineering:[83,10,52]}[key];
  const data={title:place.name.toUpperCase(),subtitle:en?'':place.zh||'',body:place.body||'',maker:primary.manufacturer,
   system:place.system,time:'17:42',timeBasis:'reference',timeLabel:'参考时间'};
  nowTitle={titleStyle:key,titleWidth:style[0],titleX:style[1],titleY:style[2],detailScale:100,mode:en?'en':'both',titleTiming:'short'};
  face.querySelector('.location-main').textContent=data.title;
  face.querySelector('.location-sub').textContent=data.subtitle;
  TitleFace.apply(face,data,nowTitle);
  drawTitle();TitleMotion.play(face,nowTitle);
  const sch=TitleMotion.schedule(nowTitle);
  span=Math.round(sch.total*1000+TitleMotion.RAMP_MS+220);
  syncTitle();
 }
 function syncTitle(){
  if(!nowTitle)return;
  const t=ms-TitleMotion.RAMP_MS;
  const zt=TitleMotion.zoom(ms/TitleMotion.RAMP_MS);
  face.style.scale=String(zt.scale);face.style.opacity=t<0?String(zt.opacity):'';
  for(const a of face.getAnimations({subtree:true})){
   if(!Number.isFinite(a.effect?.getTiming().iterations))continue;
   if(a.playState!=='paused')a.pause();a.currentTime=Math.max(0,t)
  }
  if(t>=TitleMotion.schedule(nowTitle).total*1000)face.style.opacity='0'
 }
 new ResizeObserver(drawTitle).observe(backdrop);
 document.fonts.ready.then(drawTitle);
 function pickSite(){if(planets.length<2)return;const i=planets.indexOf(place);place=planets[(i+1+Math.floor(Math.random()*(planets.length-1)))%planets.length]}
 function makeModel(){
  const key=chapter(),t=ms/1000,i=Math.floor(ms/50);
  const foot=key==='walk',dock=key==='ready'||key==='boot',qt=key==='quantum',fight=['combat','missile','eject'].includes(key);
  const m=sampleFrame(foot?155:dock?271:qt?1640+Math.min(i,292):420+i%204);
  const c=m.context,f=m.flight,p=c.power;
  Object.assign(m,{source:'demo',demoRun:run,timestamp:Date.now(),frameSeq:++frameId,bootAt:1,wallet,ship:foot?null:primary});
  Object.assign(m.flags,{hasVehicle:!foot,onFoot:foot,landed:dock});c.landedKnown=!foot;
  c.game='IN_GAME';c.motion=foot?'ON_FOOT':'SEATED';c.role=foot?'':'PILOT';
  m.contract={title:z('行星间货运','Interplanetary freight'),objective:z('运送货物至新巴贝奇','Deliver the cargo to New Babbage'),completed:2,total:4,id:'demo'};
  if(foot){
   const n=FootRoutes.nets[stop];m.demoStop=stop;
   m.location={map:{system:networkSystem(n),place:n.en,zh:n.zh,level:'site',time:'17:42',timeBasis:'reference'}};
   m.contract=null;return m
  }
  c.door='CLOSED';c.doorLock='UNLOCKED';c.lights=true;c.hud=false;c.vtol='RETRACTED';
  Object.assign(f.ifcs,{esp:true,proximity:true,coupled:true,gSafe:true});
  c.lamps.misl=key==='missile'?'MAJOR_FLASHING':'NOMINAL';
  f.masterMode=fight?'SCM':'NAV';c.op=fight?'COMBAT':qt?'QUANTUM_NAVIGATION':'FLIGHT';
  if(!qt){
   p.shield=true;m.flags.shieldPowered=true;m.defense.faces=[100,100,100,100];m.defense.shield=100;
   c.gear=dock?'DEPLOYED':'RETRACTED';
   Object.assign(m.location.map,{time:'17:42',timeBasis:'reference',phase:'day'});
  }
  Object.assign(p,{gravity:true,sensors:true,emitter:true,generator:true,cooling:true,life:true});
  if(dock){
   f.speedMps=f.radarAltitude=f.altitude=0;
   c.vtol='DEPLOYED';
   p.main=p.shield=p.weapon=p.engine=p.gravity=p.sensors=p.emitters=p.shieldGen=false
  }
  if(qt&&m.quantum.state==='TRAVELING'){
   const progress=Math.max(0,Math.min(1,1-m.quantum.etaSeconds/8.3));
   Object.assign(m.location.map,{origin:'Crusader',destination:'microTech',progress});
   m.quantum.remainingM=30500000000*(1-progress);m.resources.qf=78-progress*17;
   m.quantum.travelProgress=progress;
   m.quantum.leg={progress,seconds:progress*8.3,km:30500000*progress,kmps:30500000/8.3,spentPct:progress*17,projectedPct:progress>=.25?17:null};
  }
  if(fight){
   const a=Math.min(4,Math.max(0,Math.floor((t-.15)/.95)));
   m.defense.faces=[0,1,2,3].map(j=>key==='eject'||j<a?0:Math.max(0,100-j*4));
   m.defense.shield=Math.round(m.defense.faces.reduce((a,b)=>a+b,0)/4);
   m.defense.hull=key==='eject'?6:a===4?Math.max(28,100-Math.floor((t-3.95)*4)*6):100;
  }
  if(key==='mine'||key==='salvage'){
   const mining=key==='mine';c.op=mining?'MINING':'SALVAGE';c.lastTool=mining?'minfract':'salboth';
   if(mining)Object.assign(m.location.map,{place:'ARC-L1',body:'ArcCorp'});
  }
  if(key==='cruise'&&starSystem!=='stanton'){m.location.map={system:starSystem,level:'system'};m.location.service=null}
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
   else{ms=span;setPaused(true);if(isTitle()){ms=TitleMotion.RAMP_MS+(TitleMotion.schedule(nowTitle).enter+.25)*1000;syncTitle()}}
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
   sheets.forEach(([key,cn,us,d],i)=>entryButton(z(cn,us),String(i+1).padStart(2,'0')+'  /  '+(en?Math.round(d/1000)+' s':us),()=>start(i,false),i===index,key))
  }
  if(id==='fleet'){
   let q='';
   const draw=()=>{
    clearBody();
    for(const r of ships){
     if(filterMaker&&r.code!==filterMaker||!match([r.name,r.zh,r.code,...brand(r.code),...r.aliases||[]].join(' '),q))continue;
     shipButton(r,()=>{activeShip=r;chosen=true;go('boot')},activeShip.id===r.id)
    }
    empty()
   };
   hint.textContent=z('选船重播启动，后续沿用此船。作业演示仅用于查看页面。','Select a ship to preview startup and retain the theme. Work modes are illustrative.');
   const vendors=makers.map(k=>[k,en?brand(k)[2]:brand(k)[1]+' / '+brand(k)[2]]).sort((a,b)=>a[1].localeCompare(b[1]));
   addFilter([['',z('全部船厂','All makers')],...vendors],filterMaker,v=>{filterMaker=v;draw()},z('船厂','Maker'));
   finder(z('船名 / 型号 / 厂商','Name or model'),v=>{q=v;draw()});
   filters.append(btn(z('推荐搭配','Defaults'),()=>{chosen=false;activeShip=findShip('400i')||ships[0];filterMaker='';go('boot')},'reset-fleet'));
   draw()
  }
  if(id==='title'){
   hint.textContent=z('选择地点，再点样式预览。时间为排版示例。','Choose a location, then a style. The clock is an example.');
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
      shipButton(r,()=>{activeShip=r;chosen=true;go('cruise',false,()=>ShipAtlas.open(primary,{demo:true,map:lastModel?.location?.map}))},activeShip.id===r.id,r.id)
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
