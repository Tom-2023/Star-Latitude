// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
const ShipAtlas=(()=>{
 const D=DeckIndex,R=RecoveryRange;
 let arms,anchor='',edited=false,launchPlan=null;
 let host,view,current,settings,deckId=0,focus='',mode='plan',origin=null,scope='local',tier=0,zone='all',last=null,liveMap=null,restore,activeKit={},reported={};
 const escape=x=>String(x??'').replace(/[&<>"']/g,n=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[n]));
 const en=()=>window.StarDisplay?.en||document.documentElement.lang==='en';
 const local=(z,e)=>en()?e:z;
 const pair=(z,e)=>en()?escape(e):escape(z)+'<small>'+escape(e)+'</small>';
 const name=s=>en()?s.name:(s.zh||s.name)+(s.zh&&s.name!==s.zh?' / '+s.name:'');
 const title=p=>en()||!p.zh?p.name:p.zh+' / '+p.name;
 const labels={rsi:'#83d8f7',drak:'#efbf6d',misc:'#b6d8a5',aegs:'#9dbbff',orig:'#b6e0ff',crus:'#e6f4ff',anvl:'#92d9d2',argo:'#ffaf74',gama:'#c5a9ef',mrai:'#88c9ed'};
 const use=v=>{
  const k=D.identify(v);if(!k||!D.profile(k))return null;
  const label=D.classLabel?.(v,k);
  return label?{...k,name:label.name,zh:label.zh}:k
 };
 const items=D.listed.slice().sort((a,b)=>a.name.localeCompare(b.name,'en'));
 const symbol={
  helm:'M12 3L21 21L12 16L3 21Z M12 9V16',captain:'M3 8L8 13L12 5L16 13L21 8L19 18H5Z M6 21H18',
  bunk:'M3 5V20M21 12V20M3 17H21M3 12H21M7 9V8H10V9Z',mess:'M4 3V10H11V3M7.5 3V21M17 3L14 13H18V21M18 3V13',
  hab:'M4 19V9L12 3L20 9V19H4ZM10 19V13H14V19',engine:'M4 8L12 3L20 8V16L12 21L4 16ZM12 7V17M7 10L17 14M7 14L17 10',
  module:'M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM17 13V21M13 17H21',med:'M9 3H15V9H21V15H15V21H9V15H3V9H9Z',
  lift:'M12 2L17 7H7ZM12 22L17 17H7ZM4 10H20V14H4Z',outer:'M12 3L17 8M12 3L7 8M12 3V17M3 12V21H21V12',
  dock:'M8 3H4V21H8M16 3H20V21H16M8 8V16M16 8V16M8 12H16',ramp:'M3 6H11L21 17H14L3 6ZM3 11V19H11',hatch:'M13 3H4V21H13M10 12H22M17 7L22 12L17 17',
  hangar:'M3 21V9L12 3L21 9V21H3ZM7 21V11H17V21M7 15H17',garage:'M3 14H21L18 7H6ZM3 14V19H21V14M5 19V21M19 19V21M7 16V17M17 16V17',
  cargo:'M3 7L12 2L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22',loading:'M4 19V5H14M8 16H20M15 10L20 16L15 21',
  gun:'M12 2V8M12 16V22M2 12H8M16 12H22M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12Z',control:'M3 4H21V16H3ZM12 16V20M7 20H17M7 10H17M12 6V14',
  arm:'M4 5L12 3L20 5V13L12 22L4 13Z',seat:'M5 3L8 14H17L21 21M4 17H13V21',
  tool:'M15 3L13 7L17 11L21 9Q21 16 14 15L7 22L3 18L10 11Q8 4 15 3Z'
 };
 symbol.remote=symbol.gun;symbol.escape=symbol.hatch;symbol.airlock=symbol.dock;
 function icon(k){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(symbol[k]||symbol.module)+'"/></svg>'}
 function act(a,label,cls='',attrs=''){return '<button type="button" data-sl="'+a+'" class="'+cls+'" '+attrs+'>'+label+'</button>'}
 const bedNames=(k)=>view.beds[k]?.map(([t,c])=>'T'+t+' × '+c).join('　');
 function attach(){
  if(host)return;
  host=document.createElement('section');host.className='sl-atlas';host.hidden=true;
  host.setAttribute('aria-label',local('舰内导览','Ship directory'));host.setAttribute('role','dialog');
  host.tabIndex=-1;document.body.append(host);
  // The automatic disembarkation map can stay behind a location film.
  // Interacting with it makes this an active task which playback must respect.
  for(const event of ['pointerdown','keydown','wheel','input'])host.addEventListener(event,()=>host.removeAttribute('data-passive'),{capture:true,passive:true});
  // Voice navigation must not destroy a manual cargo mix, weapon loadout,
  // hand-entered coordinates or a pending confirmation. Explicit touch wins.
  const trackEdit=e=>{
   if(e.target.closest('.fr-root,.sa-root,.sl-xyz'))edited=true
  };
  host.addEventListener('input',trackEdit,true);
  host.addEventListener('change',trackEdit,true);
  host.addEventListener('click',e=>{
   if(e.target.closest('[data-f],[data-sa]'))trackEdit(e)
  },true);
  host.addEventListener('click',e=>{
   const b=e.target.closest('[data-sl]');if(!b)return;
   const [op,arg]=b.dataset.sl.split(':');
   if(op==='engineering'&&host.dataset.fromSeat==='true'){
    document.querySelector('.ground-nav:not([hidden]) .sl-walk-eng')?.click();return
   }
   if(op==='plan-route'&&mode==='cargo'&&host.dataset.fromHelm==='true'){launchPlan?.(b);return}
   if(op==='cargo'&&view&&SLFreightPanel.get(view)){mode='cargo';draw();return}
   if(op==='arms'&&view&&(SLArms.resolve(view)||SLArms.armor?.(view))){anchor=arg||'';mode='arms';draw();return}
   if(op==='close'&&mode==='arms'&&arms?.back())return;
   if(op==='close'){if(mode==='plan'||!current){const walk=host.dataset.fromSeat==='true';close();if(walk&&typeof Cockpit!=='undefined')Cockpit.motion?.page(document.querySelector('.ground-nav:not([hidden]) .walk-frame'))}else{mode='plan';draw()}return}
   if(op==='pick'){mode='pick';draw();host.querySelector('.sl-query')?.focus({preventScroll:true});return}
   if(op==='ward'&&view?.kit==='medical'&&['0','2','3'].includes(arg)){
    const fitted={...load(current),portTier:Number(arg)};
    try{localStorage.setItem('sl.module.'+current.id,JSON.stringify(fitted))}catch{}
    settings.portTier=+arg;view=D.profile(current,settings);draw();return
   }
   if(op==='room'&&mode==='plan'&&SLArms.resolve(view)){
    const sheet=DeckSurface.sheetFor(view,deckId),seat=sheet?.rooms.find(r=>r.k===arg);
    if(seat?.arm||seat?.cls==='amber'){
     anchor=seat.arm||'';mode='arms';draw();return
    }
   }
   if(op==='room'&&view?.refPlan){const med=DeckSurface.sheetFor(view,deckId)?.medics?.[arg];if(med){showRange(med);return}}
   if(op==='room'&&view?.base==='galaxy'&&view.kit==='medical'&&deckId===1){
    if(['t1P','t1S'].includes(arg)){showRange(1);return}
    if(['wardP','wardS'].includes(arg)){showRange(arg==='wardP'?view.portTier:5-view.portTier);return}
   }
   if(host.dataset.sheet==='true'&&DeckSurface.interact(op,arg,view,deckId)){draw();return}
   if(op==='choose'){
    const row=D.byId.get(arg),label=b.hasAttribute('data-shared')&&row.classLabel;
    choose(label?{...row,name:label.name,zh:label.zh}:row,arg===last?.id?activeKit:undefined);return
   }
   if(op==='deck'){deckId=Number(arg);focus='';zone='all';draw();return}
   if(op==='key'){
    focus=arg;
    const beds=view.beds[arg];
    if(beds?.length===1){showRange(beds[0][0]);return}
    if(D.keys[arg][2]==='med'&&!beds?.length){host.querySelector('[data-bay="'+arg+'"]')?.focus();return}
    if(beds?.length>1)zone='med';
    draw();return
   }
   if(op==='filter'){
    zone=arg;focus='';
    if(arg!=='all'){
     const hit=view.decks.findIndex(d=>d.columns.flat().some(k=>matches(k,arg)));
     if(!view.decks[deckId].columns.flat().some(k=>matches(k,arg))&&hit>=0)deckId=hit;
    }
    draw();return
   }
   if(op==='jump'){const [di,k]=arg.split('.');deckId=+di;focus=k;draw();return}
   if(op==='range'){showRange(+arg);return}
   if(op==='scope'){scope=scope==='local'?'system':'local';draw();return}
   if(op==='coord'){const form=host.querySelector('.sl-xyz');form.hidden=!form.hidden;return}
   if(op==='xyz'){
    const fields=[...host.querySelectorAll('.sl-xyz input')];
    if(!fields.every(t=>t.reportValidity()&&Number.isFinite(t.valueAsNumber)))return;
    origin={sys:origin.sys,km:fields.map(t=>t.valueAsNumber),zh:'手动坐标',name:'Manual XYZ',type:'manual',err:0};
    draw()
   }
  });
  host.addEventListener('change',e=>{
   const t=e.target;
   if(t.matches('[data-level]')){deckId=+t.value;focus='';zone='all';draw();return}
   if(t.dataset.ds&&DeckSurface.interact(t.dataset.ds,t.value,view,deckId)){draw();return}
   if(t.dataset.bay){settings[t.dataset.bay]=t.value;save();view=D.profile(current,settings);if(view.module==='galaxy')deckId=1;zone='all';focus='';draw()}
   if(t.dataset.system){origin=defaultSite(t.value);draw()}
   if(t.dataset.point){origin=R.site(origin.sys,t.value)||origin;draw()}
   if(t.matches('.sl-family,.sl-type'))filterShips()
  });
  host.addEventListener('input',e=>{if(e.target.matches('.sl-query'))filterShips()});
  host.addEventListener('keydown',e=>{
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(mode==='plan'||!current)close();else{mode='plan';draw()}}
   if(e.key==='Enter'&&e.target.matches('.sl-query'))host.querySelector('.sl-results button')?.click();
  });
 }
 function save(){try{localStorage.setItem('sl.module.'+current.id,JSON.stringify(settings))}catch{}}
 function load(s){
  try{
   const x=JSON.parse(localStorage.getItem('sl.module.'+s.id))||{};
   const config={};
   if(['medical','cargo','refinery','empty'].includes(x.module))config.module=x.module;
   if([2,3].includes(+x.portTier))config.portTier=+x.portTier;
   for(const k of ['medPort','medStar'])if([0,1,2,3].includes(+x[k]))config[k]=+x[k];
   return config
  }catch{return {}}
 }
 function choose(ship,config={},manual={}){
  reported=config;
  current=ship;settings={...load(current),...config,...manual};view=D.profile(ship,settings);
  deckId=view.module==='galaxy'?1:(view.open??0);focus='';zone='all';mode='plan';origin=null;
  draw()
 }
 function open(ship,opts={}){
  attach();
  if(host.hidden)restore=document.activeElement;
  host.hidden=false;
  host.dataset.fromSeat=String(!!opts.fromSeat);
  host.toggleAttribute('data-passive',!!opts.fromSeat&&!opts.manual);
  host.dataset.fromHelm=String(!!opts.fromHelm);
  host.dataset.persistent=String(!!opts.persistent);host.dataset.demo=String(!!opts.demo);
  if(opts.map)liveMap=opts.map;
  const s=ship?use(ship):(use(last)||current);
  if(s)choose(s,{...(s.id===last?.id?activeKit:{}),...D.configuration(ship)},opts.config);else{current=null;view=null;mode='pick';draw()}
  if((opts.fromHelm||opts.manual)&&typeof Cockpit!=='undefined')Cockpit.motion?.page(host.firstElementChild);
  if(!opts.fromSeat)host.focus({preventScroll:true});
 }
 function close(){
  host?.removeAttribute('data-map-full');
  if(!host||host.hidden)return;
  arms?.dispose();arms=null;host._sheetSize?.disconnect();
  host.querySelector('.ds-plot')?.__slDispose?.();
  host.hidden=true;host.replaceChildren();mode='plan';
  if(host.dataset.fromSeat!=='true'&&restore?.isConnected)restore.focus?.({preventScroll:true});
  if(host.dataset.fromHelm==='true'&&typeof Cockpit!=='undefined')Cockpit.motion?.page(document.querySelector('.cockpit:not([hidden]) .main-instruments'));
  delete host.dataset.fromSeat;delete host.dataset.fromHelm
 }
 function observe(m,stale){
  // A brief link hold is not an exit. The deck sheet contains only static
  // references. A disconnected session receives null and is cleared below.
  if(stale&&m?.flags?.onFoot&&!m.flags.hasVehicle&&host?.dataset.fromSeat==='true')return;
  if(stale||!m){last=null;liveMap=null;activeKit={};if(host?.dataset.persistent!=='true')close();return}
  liveMap=m.location?.map;
  if(m.flags?.hasVehicle&&m.ship){
   const found=use(m.ship),kit=D.configuration(m.ship),changed=last?.id!==found?.id;
   const kitChange=JSON.stringify(kit)!==JSON.stringify(activeKit);
   if(host&&!host.hidden&&host.dataset.persistent!=='true'&&(changed||host.dataset.fromSeat==='true'))close();
   last=found;activeKit=kit;
   if(!changed&&kitChange&&found&&current?.id===found.id&&host&&!host.hidden&&mode!=='pick'){
    // React to a newly confirmed class, never reapply a stale kit over a manual choice on every frame.
    choose(found,kit);
   }
  }
  if(host&&!host.hidden&&host.dataset.persistent!=='true'){
   const helm=host.dataset.fromHelm==='true',q=m.quantum;
   const alert=typeof FlightStatus!=='undefined'&&FlightStatus.threat(m);
   if(m.context?.motion==='EVA'||(q?.state==='TRAVELING'&&(!helm||Number.isFinite(q.etaSeconds)&&q.etaSeconds<=3))||
      (helm&&(!m.flags?.hasVehicle||alert)))close();
  }
 }
 function heading(){
  const showBack=mode!=='plan';
  const arm=mode==='plan'&&SLArms.resolve(view);
  const hull=mode==='plan'&&!arm&&SLArms.armor?.(view);
  const freight=mode==='plan'&&typeof SLFreightPanel!=='undefined'&&SLFreightPanel.get(view);
  const word=current?(en()?current.name:current.zh||current.name):local('选择舰船','Select a ship');
  return '<header class="sl-head"><div class="sl-emblem">'+icon('helm')+'<div><small>STAR LATITUDE</small><b>'+(mode==='cargo'?local('货运配载','FREIGHT'):mode==='arms'?(SLArms.resolve(view)?local('武备配置','LOADOUT'):local('装甲参考','ARMOUR')):current?.kind==='surface'?local('载具导览','VEHICLE'):local('舰内导览','DECK GUIDE'))+'</b></div></div>'+
   act('pick','<span>'+escape(word)+(en()||!current?'':'<i>'+escape(current.name)+'</i>')+'</span><b>⌕</b>','sl-picker')+
   (host.dataset.fromSeat==='true'&&mode==='plan'?act('engineering',local('工程','ENG'),'sl-deck-eng'):'')+
   (mode==='cargo'&&launchPlan&&host.dataset.fromHelm==='true'?act('plan-route',local('航线 <small>PLAN</small>','Route'),'fr-go sl-freight-route','aria-haspopup="dialog" aria-label="'+local('航线规划 / Route planner','Route planner')+'"'):'')+
   (freight?act('cargo',icon('cargo')+local('配载','Cargo'),'fr-go'):'')+
   (arm?act('arms','<span aria-hidden="true">⌾</span> '+local('武备','Guns')+' <small>'+local('ARMORY','')+'</small>','sl-arm-go'):hull?act('arms',local('装甲','Armour'),'sl-arm-go'):mode==='arms'||mode==='cargo'||freight?'':'<div class="sl-seatmark">'+escape(makerLabel(current?.code||'SC'))+'　/　'+(view?.medical?'MED':'NAV')+'</div>')+
   (showBack&&current?act('close',local('‹ 返回','‹ Back'),'sl-back'):host.dataset.persistent==='true'?'':act('close',host.dataset.fromSeat==='true'?local('步行导航','On foot'):local('返回 ×','Back ×'),'sl-back'))+'</header>'
 }
 const matches=(k,q=zone)=>{
  const cat=D.keys[k][2];
  return q==='all'||q==='exits'&&D.exits.has(cat)||q==='guns'&&['control','gun','remote'].includes(cat)||q==='stores'&&['hangar','garage','cargo','loading'].includes(cat)||q==='med'&&cat==='med'
 };
 const option=(value,z,e,active)=>'<option value="'+escape(value)+'" '+(String(active)===String(value)?'selected':'')+'>'+escape(local(z,e))+'</option>';
 const brand=code=>typeof Cockpit==='undefined'?null:Cockpit.brands[code];
 function makerLabel(code){
  const tag=code.toUpperCase(),label=brand(code)?.[en()?2:1];
  return label&&label.toUpperCase()!==tag?tag+' · '+label:tag
 }
 function selector(){
  const codes=[...new Set(items.map(x=>x.code))].sort();
  return '<section class="sl-menu"><div class="sl-search"><input type="search" class="sl-query" aria-label="Search" placeholder="'+local('搜索中文名、型号或厂商','Search name, model or yard')+'"><select aria-label="Manufacturer" class="sl-family">'+option('','全部厂商','All manufacturers')+codes.map(c=>option(c,makerLabel(c),makerLabel(c))).join('')+'</select><select aria-label="Filter" class="sl-type">'+option('','全部型号','All models')+option('med','有医疗配置','Medical')+option('ship','飞船','Ships')+option('normal','基础型号','Base models')+option('special','特别版','Editions')+option('vehicle','地面载具','Ground vehicles')+'</select><strong class="sl-count"></strong></div><div class="sl-results"></div></section>'
 }
 function filterShips(){
  const q=D.clean(host.querySelector('.sl-query').value),c=host.querySelector('.sl-family').value,kind=host.querySelector('.sl-type').value;
  const results=[];
  const hit=y=>D.clean(y).includes(q);
  for(const x of items){
   if(c&&c!==x.code)continue;
   const alt=x.classLabel;
   const target=alt&&((kind==='special'&&alt.name.includes('Wikelo'))||
    (q&&[alt.zh,alt.name,alt.cls].some(hit)&&![x.zh,x.name,x.code].some(hit)));
   const edition=x.base||(target&&alt.name.includes('Wikelo'));
   if(kind&&!(kind==='med'&&D.medical[x.base||x.id]||kind==='ship'&&x.kind==='ship'||kind==='normal'&&!edition||kind==='special'&&edition||kind==='vehicle'&&x.kind==='surface'))continue;
   if(q&&![x.name,x.zh,x.code,...(brand(x.code)||[]),makerLabel(x.code),...(x.aliases||[]),...(x.classes||[])].some(hit)&&!hit(x.code+x.name))continue;
   const label=target?alt:x;
   const hint=target?local('共用基础图 · '+x.zh,'Shared layout · '+x.name):'';
   const subtitle=en()?escape(hint||(x.base?'Edition':'')):escape(label.name)+(hint?'<br>'+escape(hint):'');
   results.push(act('choose:'+x.id,'<small>'+escape(makerLabel(x.code))+(D.medical[x.base||x.id]?'　✚':'')+'</small><b>'+escape(en()?label.name:label.zh)+'</b><span>'+subtitle+'</span>',x.id===current?.id?'selected':'',target?'data-shared':''));
  }
  host.querySelector('.sl-count').textContent=results.length+' / '+items.length;
  host.querySelector('.sl-results').innerHTML=results.join('')||'<p>'+local('未找到这个型号','No matching model')+'</p>'
 }
 function profiles(){
  if(view.module==='galaxy')return '<label>'+(reported.module&&reported.module===settings.module?local('自动识别','Auto'):local('手选模块','Module'))+'<select aria-label="Galaxy module" data-bay="module">'+[['unknown','选择当前模块','Choose module'],['medical','医疗 · 8 床','Medical · 8 beds'],['cargo','货运','Cargo'],['empty','基础通舱','Base shell'],['refinery','精炼 · 概念','Refinery · concept']].map(v=>option(...v,settings.module||'unknown')).join('')+'</select></label>';
  if(view.module==='apollo')return ['medPort','medStar'].map((k,i)=>'<label>'+local(i?'右舱':'左舱',i?'STBD':'PORT')+'<select aria-label="'+k+'" data-bay="'+k+'">'+[0,1,2,3].map(t=>option(t,t?'T'+t+' × '+t:'待选',t?'T'+t+' × '+t:'Select',view.beds[k]?.[0]?.[0]||0)).join('')+'</select></label>').join('');
  return ''
 }
 function details(){
  const h=view.ship,groups=view.decks.flatMap((d,i)=>d.columns.flat().map(k=>[k,i]));
  let extra='',headline=local('舱位索引','Directory');
  let selected=groups.filter(([k])=>matches(k));
  if(zone==='all')selected=selected.filter(([k,i])=>i===deckId&&(!focus||k===focus));
  if(zone==='med'||focus&&D.keys[focus][2]==='med'){
   headline=local('医疗与再生','Regeneration');
   selected=[];
   extra=view.areas.map(z=>act('range:'+z.tier,'<b>'+local(...D.keys[z.key])+'　T'+z.tier+' × '+z.count+'</b><small>'+R.dist(R.radii[z.tier])+'　↗︎</small>','sl-bedtag')).join('');
   if(!extra)extra='<p>'+local('请按已安装的模块手选。','Choose the installed medical configuration.')+'</p>'
  }
  if(zone==='exits')headline=local('出入口','Access points');
  if(zone==='stores')headline=local('机库与装卸','Bays & access');
  if(zone==='guns'){
   headline=local('炮位记录','Turret records');
   const s=h.stats?.guns;
   if(s){
    const pos={P:['左舷','Port'],S:['右舷','Stbd'],D:['下','Lower'],U:['上','Upper'],F:['前','Fore'],A:['后','Aft'],'?':['机位','Mount']};
    for(const [id,label] of [['manned',['有人','Manned']],['remote',['遥控','Remote']],['pdc',['近防','PDC']]])if(s[id]?.length){
     const bins={};for(const g of s[id]){const n=Array.from(g,x=>local(...pos[x])).join(local('',' '));bins[n]=(bins[n]||0)+1}
     extra+='<div class="sl-gunline"><b>'+local(...label)+' × '+s[id].length+'</b><span>'+Object.entries(bins).map(([x,c])=>x+(c>1?' ×'+c:'')).join(' · ')+'</span></div>';
    }
    extra+='<p>'+local('4.10.3 挂点记录。炮控席与炮塔分列，改装以实船为准。','4.10.3 mounts. Seats and mounts differ. Check your loadout.')+'</p>'
   }
  }
  const links=selected.map(([key,index])=>{
   const d=view.decks[index],k=D.keys[key];
   return act('jump:'+index+'.'+key,icon(k[2])+'<span>'+pair(k[0],k[1])+'</span><i>'+String(index+1).padStart(2,'0')+'</i>',focus===key&&index===deckId?'on':'')
  }).join('');
  const desc=view.note?local(...view.note):view.cockpit?local('从驾驶席核对座舱出入。仅列已知机位。','Check access at the cockpit. Known stations only.'):local('分区示意，按游戏内舱号和导视通行。','Wayfinding diagram. Check in-game signage.');
  return '<aside class="sl-info"><h3>'+headline+'<small> / '+(zone==='all'?'DECK':zone.toUpperCase())+'</small></h3><div class="sl-scroll">'+extra+links+(!links&&!extra?'<p>'+local('暂无核实的机位记录。','No verified positions yet.')+'</p>':'')+'<p>'+desc+'</p></div></aside>'
 }
 // Original contour sketches. Station spacing follows the label grid, not physical scale.
 const outlines={
  galaxy:'M16 158 99 111 209 82 281 55H304L329 74 465 28H580L601 50V97L567 115V223L601 241V288L580 310H465L329 264 304 283H281L209 256 99 227 16 180Z',
  idris:'M17 116H55L79 80H195L228 52H320L337 27H439L466 51H558L574 78H607V135H563V203H607V260H574L558 287H466L439 311H337L320 286H228L195 258H79L55 222H17Z',
  apollo:'M14 160 61 118 136 86H187L211 50H431L479 30H582L601 50V108L543 135V203L601 230V288L582 308H479L431 288H211L187 252H136L61 220 14 178Z',
  polaris:'M16 160 256 87 302 68H329L480 22H520L580 60 604 73V114H538L570 145V193L538 224H604V265L580 278 520 316H480L329 270H302L256 251 16 178Z',
  ironclad:'M23 72H61V45H202V23H313V45H521V33H598V119H577V219H598V305H521V293H61V266H23Z',
  hercules:'M16 141 60 102H195L368 23H421L383 91H520L557 47 603 50V126L555 155V183L603 212V288L557 291 520 247H383L421 315H368L195 236H60L16 197Z',
  carrack:'M20 142 66 94 196 62H370L420 24H533L594 55V104L556 141V197L594 234V283L533 314H420L370 276H196L66 244 20 196Z',
  origin:'M18 164Q90 66 231 53L459 36Q546 36 603 88L554 119Q585 169 554 219L603 250Q546 302 459 302L231 285Q90 272 18 174Z',
  cutlass:'M23 151 60 117 172 109 300 46H398V29H584V94H531L489 125V213L531 244H584V309H398V292H300L172 229 60 221 23 187Z',
  constellation:'M25 135H127L168 98H298L379 52H421V24H595V96H475L442 120 539 150V188L442 218 475 242H595V314H421V286H379L298 240H168L127 203H25Z',
  caterpillar:'M16 109H87V88H403L437 63H504L561 90H602V248H561L504 275H438L409 251H325V300H189V251H87V229H16Z'
 };
 function hullShape(m){
  const family=Object.keys(outlines).find(n=>m.base.startsWith(n))||(/^[acm]2hercules/.test(m.base)?'hercules':m.ship.code==='orig'&&!m.cockpit?'origin':'');
  return outlines[family]
 }
 // Draw connector paths in the gutters only, never across a label or an icon.
 function plan(){
  const m=view,deck=m.decks[deckId],cfg=profiles();
  const col=deck.columns,model=m.ship,axial=deck.kind==='axis';
  const nameplate=(a,b)=>en()?escape(b):escape(a)+' <span>/ '+escape(b.toUpperCase())+'</span>';
  const deckMenu=m.decks.map((d,i)=>{
   const lit=zone!=='all'&&d.columns.flat().some(k=>matches(k));
   return act('deck:'+i,'<i>'+String(i+1).padStart(2,'0')+'</i><span>'+pair(d.zh,d.en)+'</span>',(i===deckId?'on':'')+(lit?' hit':''),'aria-pressed="'+(deckId===i)+'"')
  }).join('');
  const shipHull=hullShape(m)||(m.wide?'M22 149 L90 60 L200 38 H423 L458 53 H554 L600 80 V251 L549 279 H453 L427 298 H186 L80 270 L22 201 Z':
   m.cockpit?'M28 160 L115 109 L264 100 L406 32 L441 32 L459 90 H552 L595 118 V216 L552 246 H459 L441 302 H406 L264 237 L115 228 L28 184 Z':
   'M24 128 L101 61 L219 50 L269 25 H480 L514 61 L597 72 V266 L514 278 L480 314 H269 L219 289 L101 277 L24 210 Z');
  const profile=typeof SLArmPlot!=='undefined'&&SLArmPlot.compactHull?.(m);
  const upright=profile&&SLArmPlot.vertical?.(m);
  const art=profile?'<svg class="sl-blue" aria-hidden="true" viewBox="0 0 1000 480" preserveAspectRatio="xMidYMid meet"><path class="sl-hull" fill="none" d="'+profile+'"/></svg>':
   '<svg class="sl-blue" aria-hidden="true" viewBox="0 0 620 338" preserveAspectRatio="none"><g vector-effect="non-scaling-stroke" fill="none"><path d="'+shipHull+'" class="sl-hull"/><path d="M5 169H615M310 7V331" stroke-dasharray="6 4"/><path d="M6 45V6H45M575 6H614V45M614 293V332H575M45 332H6V293M42 169H575M112 169V64M499 169V273"/><circle cx="310" cy="169" r="112" stroke-dasharray="1.5 7"/></g></svg>';
  const node=k=>{
   const [z,e,c]=D.keys[k],beds=bedNames(k);
   const active=k===focus?' selected':'';
   const dim=(zone!=='all'&&!matches(k))?' dim':'';
   const l=beds?'<b>'+local(z,e)+'</b><small>'+beds+'</small>':pair(z,e);
   return act('key:'+k,icon(c)+'<span>'+l+'</span>',(D.exits.has(c)?'egress':c==='med'?'medical':['gun','remote','control'].includes(c)?'gun':c==='lift'?'elevator':['hangar','garage','cargo','loading'].includes(c)?'storage':'')+active+dim,'data-room="'+k+'" title="'+escape(local(z+' / '+e,e))+'"')
  };
  const block=col.map((keys,i)=>'<div class="sl-col">'+keys.map(node).join('')+'</div>').join('');
  const floors='<aside class="sl-levels"><h3>'+local('舱区','Sections')+' <small>/ '+String(m.decks.length).padStart(2,'0')+'</small></h3><div>'+deckMenu+'</div></aside>';
  const cap='<div class="sl-plan-title"><h2>'+nameplate(deck.zh,deck.en)+'</h2><small>'+local(axial?'舱位示意':'功能分区',axial?'SCHEMATIC':'DIRECTORY')+'</small></div>';
  const heading=upright?'<div class="sl-axis"><span>△ '+local('舰艏向上','BOW UP')+'</span><span>'+local('垂直升降井','LIFT SHAFT')+'</span><span>'+local('支脚向下','FEET DOWN')+' ▽</span></div>':axial?'<div class="sl-axis"><span>◁ '+local('舰艏 FORE','FORE')+'</span><span>'+local('中段 MID','MID')+'</span><span>'+local('舰艉 AFT','AFT')+' ▷</span></div>':'';
  const filters=[['all','总览','All'],['exits','出入口','Exits'],['stores','货运与机库','Cargo'],['guns','炮塔','Turrets'],['med','医疗','Medical']];
  const filtersHTML=filters.filter(([a])=>a==='all'||a==='guns'&&model.stats?.guns||a==='med'&&m.medical||m.decks.some(s=>s.columns.flat().some(k=>matches(k,a)))).map(([a,z,e])=>act('filter:'+a,local(z,e),zone===a?'on':'','aria-pressed="'+(zone===a)+'"')).join('');
  return '<div class="sl-toolbar"><nav>'+filtersHTML+'</nav><div class="sl-config">'+cfg+'</div></div>'+
   '<div class="sl-deck-grid">'+floors+'<section class="sl-map">'+cap+'<div class="sl-diagram">'+art+heading+'<div class="sl-matrix">'+block+'</div></div>'+
   '<div class="sl-key"><span class="exit">'+local('出入口','Access')+'</span><span class="lift">'+local('内部电梯 / 楼梯','Lift / stairs')+'</span><span class="wep">'+local('炮位','Guns')+'</span><span class="bed">'+local('医疗','Medical')+'</span></div></section>'+details()+'</div>'+
   '<footer class="sl-foot"><span>'+local('按功能与舱层整理 · 非比例图','Sections and levels · not to scale')+(model.base?'　/　'+local('按同系列舱体索引','Family layout'):'')+'</span><span>'+local('亮色标注出入设施 · 请确认气压与对接状态','Check pressure and docking before exiting')+'</span></footer>'
 }
 function defaultSite(sys){return R.site(sys,({stanton:'Seraphim Station',pyro:'Checkmate',nyx:'Levski'})[sys])||R.points.find(p=>p.type==='port'&&p.sys===sys)}
 function showRange(t){
  tier=t;mode='range';
  if(!origin){
   const sys=Object.hasOwn(R.systems,liveMap?.system)?liveMap.system:'stanton';
   origin=[liveMap?.site,liveMap?.place].map(x=>R.site(sys,x)).find(x=>x?.type==='port')||defaultSite(sys);
  }
  scope=t===1?'system':'local';
  draw()
 }
 function range(){
  const s=origin.sys,r=R.radii[tier],all=R.coverage(origin,tier),on=all.filter(x=>['full','part'].includes(x.status));
  const bodies=on.filter(x=>x.type!=='port');
  const state={full:['全域','Full'],part:['部分','Partial'],edge:['边界待核','Uncertain'],out:['范围外','Out'],unknown:['半径待核','No radius']};
  const xyz=origin.km.map((q,i)=>'<label>'+['X','Y','Z'][i]+'<input type="number" step="any" min="-1000000000" max="1000000000" required inputmode="decimal" value="'+q+'"></label>').join('');
  const list=(kind)=>all.filter(x=>kind==='port'?x.type==='port'&&x.status!=='out':x.type!=='port').map(q=>{
   const lbl=kind==='port'&&q.status==='full'?local('点内','In'):local(...state[q.status]);
   return '<li class="'+q.status+'"><span>'+pair(q.zh||q.name,q.zh?q.name:'')+'</span><small>'+(Number.isFinite(q.near)?R.dist(q.near):'—')+'</small><b>'+lbl+'</b></li>';
  }).join('');
  const head='<div class="sl-toolbar sl-filters"><strong>T'+tier+'　'+R.dist(r)+'</strong><div class="sl-config"><select data-system="1" aria-label="System">'+Object.entries(R.systems).map(([key,n])=>option(key,...n,s)).join('')+'</select><label>'+local('圆心','Centre')+'<select data-point="1" aria-label="Reference point">'+(origin.type==='manual'?option(origin.name,'手动坐标','Manual XYZ',origin.name):'')+R.points.filter(p=>p.sys===s&&p.type==='port').map(p=>option(p.name,title(p),p.name,origin.name)).join('')+'</select></label>'+act('coord','XYZ')+'</div></div>';
  const tiers=[...new Set(view.areas.map(a=>a.tier))].sort().map(t=>act('range:'+t,'T'+t,t===tier?'on':'')).join('');
  return head+'<div class="sl-range-grid"><div class="sl-radar"><div class="sl-plan-title"><nav>'+tiers+'</nav>'+act('scope',scope==='local'?local('星系全图 ↗︎','System ↗︎'):local('复活半径 ↗︎','Radius ↗︎'))+'</div>'+R.chart(origin,tier,scope,en())+
   '<div class="sl-chart-label">'+escape(title(origin))+' · '+local('参考点','Reference')+'</div><div class="sl-xyz" hidden><h3>'+local('星系三维坐标（公里）','System coordinates (km)')+'</h3>'+xyz+act('xyz',local('使用坐标','Apply'))+'</div></div>'+
   '<aside class="sl-range-info"><h3>'+local('覆盖天体','Bodies in range')+'　'+bodies.length+' / '+all.filter(q=>q.type!=='port').length+'</h3><div class="sl-scroll"><ul>'+list('body')+'</ul><h3>'+local('区内站点与边界','Ports & boundaries')+'</h3><ul>'+ (list('port')||'<li>—</li>')+'</ul></div></aside></div>'+
   '<footer class="sl-foot">'+local('静态资料坐标 · 按球面最近距离计算，不代表已绑定或具备再生条件。','Static reference · nearest spherical surface. Check imprint and regeneration requirements in game.')+'</footer>'
 }
 function draw(){
  host.style.setProperty('--sl',labels[current?.code]||'#90dcd8');
  arms?.dispose();arms=null;
  if(host.dataset.view!==mode)edited=false;
  host.dataset.view=mode;
  if(mode!=='plan')host.removeAttribute('data-map-full');
  const drawn=mode==='plan'&&typeof DeckSurface!=='undefined'&&!!DeckSurface.sheetFor(view,deckId);
  host._sheetSize?.disconnect();
  host.querySelector('.ds-plot')?.__slDispose?.();
  host.dataset.sheet=String(drawn);
  host.innerHTML='<div class="sl-deck-body">'+heading()+(mode==='cargo'?'<div class="fr-root"></div>':mode==='arms'?'<div class="sa-root"></div>':drawn?DeckSurface.render(view,deckId,{en:en(),act,profiles:profiles()}):mode==='plan'?plan():mode==='pick'?selector():range())+'</div>';
  if(mode==='cargo'){SLFreightPanel.mount(host,view,en());return}
  if(mode==='arms'){arms=SLArmory.mount(host,view,en(),anchor);return}
  if(drawn){DeckSurface.mount(host,view,deckId,en());return}
  if(mode==='pick')filterShips();
  if(mode==='plan'){
   const matrix=host.querySelector('.sl-matrix');
   matrix.style.setProperty('--n',matrix.childElementCount);
   for(const group of matrix.children)group.style.setProperty('--row',group.childElementCount);
  }
 }
 function voice(id,ship,map,value){
  const visible=!!host&&!host.hidden;
  if(visible){
   host.removeAttribute('data-passive');
   if(host.dataset.persistent==='true'||host.dataset.demo==='true'||mode==='pick'||
      host.hasAttribute('data-map-full')||edited||host.querySelector('.sa-pop:not([hidden]),.sl-xyz:not([hidden]),.ds-calibrate'))return 'blocked';
   if(id==='view.back'||id==='walk.open'){
    if(id==='walk.open'&&host.dataset.fromSeat!=='true')return 'unavailable';
    if(mode==='plan'||id==='walk.open')close();else{mode='plan';draw()}
    return 'opened'
   }
   if(id.startsWith('deck.'))return deckVoice(id,value);
   if(host.dataset.fromSeat!=='true'&&current?.id!==use(ship)?.id)return 'blocked'
  }
  if(!['ship.open','cargo.open','armory.open','medical.open','medical.range'].includes(id))return 'unavailable';
  const s=visible?current:use(ship);
  if(!s)return 'unavailable';
  const model=visible?view:D.profile(s,{...load(s),...(s.id===last?.id?activeKit:{}),...D.configuration(ship)});
  if(!model?.decks?.length)return 'unavailable';
  const target=id==='cargo.open'?'cargo':id==='armory.open'?'arms':id==='medical.range'?'range':'plan';
  if(visible&&mode===target&&id!=='medical.open')return 'unchanged';
  if(visible&&mode!=='plan'&&id!=='ship.open')return 'blocked';
  let layer=-1,site=null,t=0;
  if(target==='cargo'&&(typeof SLFreightPanel==='undefined'||!SLFreightPanel.get(model)))return 'unavailable';
  if(target==='arms'&&(typeof SLArms==='undefined'||typeof SLArmory==='undefined'||!SLArms.resolve(model)))return 'unavailable';
  if(id==='medical.open'||target==='range'){
   if(!model.areas?.length)return 'unavailable';
   if(target==='range'){
    // Never substitute a default port for an unknown current position.
    site=[map?.site,map?.place].map(x=>R.site(map?.system,x)).find(x=>x?.type==='port'&&R.valid(x));
    if(!site)return 'unavailable';
    t=Math.min(...model.areas.filter(x=>x.count>0&&Object.hasOwn(R.radii,x.tier)).map(x=>x.tier));
    if(!Number.isFinite(t))return 'unavailable'
   }else{
    layer=model.decks.findIndex((d,i)=>typeof DeckSurface!=='undefined'&&DeckSurface.sheetFor(model,i)?
      DeckSurface.medicalLayer(model,i):d.columns.flat().some(k=>D.keys[k]?.[2]==='med'));
    if(layer<0)return 'unavailable';
    if(visible&&deckId===layer&&host.querySelector('[data-sl="dsfilter:med"].on,[data-sl="filter:med"].on'))return 'unchanged'
   }
  }
  if(!visible)open(ship,{map,fromHelm:true});
  if(target==='range'){origin=site;showRange(t)}
  else if(layer>=0){
   deckId=layer;zone='med';focus='';
   if(typeof DeckSurface!=='undefined')DeckSurface.medicalLayer(view,layer,true);
   draw()
  }else if(!visible&&target==='plan')return 'opened';
  else{mode=target;anchor='';draw()}
  return 'opened'
 }
 function deckVoice(id,value){
  if(mode!=='plan'||!view?.decks?.length)return 'blocked';
  const rows=view.decks;
  if(rows.length===1)return 'unavailable';
  // Follow the actual deck tabs. Galaxy's upper deck is displayed before D1.
  const reverse=!view.refPlan&&typeof DeckSurface!=='undefined'&&!!DeckSurface.sheetFor(view,deckId);
  const order=rows.map((d,i)=>({index:i,number:reverse?rows.length-i:i+1}));
  let next;
  if(id==='deck.name'){
   const hits=order.filter(({index:i})=>[rows[i].zh,rows[i].en].some(s=>s?.toLowerCase()===value));
   if(hits.length!==1)return 'unavailable';
   next=hits[0].index
  }else{
   if(id==='deck.up'||id==='deck.down'){
    // A model's tab order is not evidence of vertical adjacency. Never
    // infer a direction for a functional grouping or a single cutaway.
    const confirmed=/^(polaris|idris|add-600i(?:explorer|touring))$/.test(view.refPlan?.review?.style)||
     view.module==='galaxy'||/^ironclad/.test(view.base||view.id);
    if(!confirmed)return 'unavailable'
   }
   const n=id==='deck.level'?value:order[deckId].number+(['deck.next','deck.up'].includes(id)?1:-1);
   next=order.find(d=>d.number===n)?.index
  }
  if(next==null)return 'unavailable';
  if(next===deckId)return 'unchanged';
  deckId=next;zone='all';focus='';draw();return 'opened'
 }
 return {open,close,observe,voice,setRoutePlanner(fn){launchPlan=fn},
  hasInterior(ship){const s=D.identify(ship);return !!(s&&s.kind==='ship'&&D.plans[s.base||s.id]&&!D.plans[s.base||s.id].cockpit)},
  get fromHelm(){return !!host&&!host.hidden&&host.dataset.fromHelm==='true'},
  get fromSeat(){return !!host&&!host.hidden&&host.dataset.fromSeat==='true'},
  get visible(){return !!host&&!host.hidden}};
})();
window.ShipAtlas=ShipAtlas;
