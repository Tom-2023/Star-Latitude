// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// The desktop, paired phone and offline visual review all mount this instrument.
const Cockpit=(()=>{
 const base=document.currentScript?.src;
 const brands={
  rsi:['rsi','罗伯茨太空工业','RSI'],crus:['crusader','十字军工业','CRUSADER'],misc:['misc','武藏工业','MISC'],drak:['drake','德雷克星际','DRAKE'],orig:['origin','起源跃动','ORIGIN'],
  anvl:['anvil-aerospace','铁砧航天','ANVIL'],aegs:['aegis','圣盾动力','AEGIS'],argo:['argo-astronautics','阿尔戈航天','ARGO'],cnou:['consolidated-outland','联合外域','C.O.'],
  mrai:['mirai','未来','MIRAI'],banu:['banu','巴努','BANU'],espr:['esperia','埃斯佩里亚','ESPERIA'],gama:['gatac','盖塔克制造','GATAC'],grin:['greycat','灰猫工业','GREYCAT'],krig:['kruger-intergalactic','克鲁格星际','KRUGER'],tmbl:['tumbril','图姆布里尔','TUMBRIL'],xnaa:['aopoa','奥波阿','AOPOA'],grey:['greys-market','格雷市场',"GREY'S MARKET"],vncl:[null,'剜度','VANDUUL']
 };
 // Resolve the current telemetry sample only. An early turret sample may
 // lack a hull profile. Never use a previous vessel's palette for that seat.
 const makers=new Map(Object.keys(brands).map(k=>[k,k]));
 const makerNames={rsi:'Roberts Space Industries',crus:'Crusader Industries',misc:'Musashi Industrial and Starflight Concern',drak:'Drake Interplanetary',orig:'Origin Jumpworks',
  anvl:'Anvil Aerospace',aegs:'Aegis Dynamics',argo:'Argo Astronautics',cnou:'Consolidated Outland',grin:'Greycat Industrial',krig:'Kruger Intergalactic',gama:'Gatac Manufacture'};
 for(const [key,fields] of Object.entries(brands)){
  for(const label of [fields[1],fields[2],makerNames[key]])if(label)makers.set(label.toLowerCase(),key);
 }
 function code(ship){
  if(!ship)return 'default';
  if(Object.hasOwn(brands,ship.makerKey))return ship.makerKey;
  for(const field of [ship.makerKey,ship.manufacturer]){
   const found=typeof field==='string'&&makers.get(field.trim().toLowerCase());if(found)return found;
  }
  // Catalog keys are short standalone prefixes, never a substring of a name.
  for(const hint of [ship.className,ship.name]){
   const id=typeof hint==='string'&&hint.match(/^\s*([a-z]{3,4})[_\s]+[a-z0-9]/i)?.[1]?.toLowerCase();
   if(id&&Object.hasOwn(brands,id))return id;
  }
  return 'default';
 }
 // Keep identity, telemetry names, searches and presets intact. Compact only the presentation.
 // A new seat can report the class before the translated profile. Only
 // resolve exact catalogue matches. Do not rewrite telemetry or preset IDs.
 function hullLabel(ship){
  const row=typeof DeckIndex==='undefined'?null:DeckIndex.byId?.get(ship?.id)||DeckIndex.identify(ship);
  const alt=row&&DeckIndex.classLabel?.(ship,row);
  if(alt)return {raw:alt.name,zh:alt.zh};
  const local=String(ship?.nameZh||ship?.zh||'').trim();
  const registered=local&&row&&DeckIndex.identify(local)===row;
  const zh=(local&&!registered?local:row?.zh)||'';
  const supplied=String(ship?.nameEn||ship?.name||'').trim();
  const raw=(row&&(!ship?.nameEn||supplied.includes('_')||supplied===zh)?row.name:supplied)||row?.name||ship?.className||ship?.class_name||'';
  return {raw,zh}
 }
 function shortNames(ship){
  const {raw,zh}=hullLabel(ship);
  const edition=raw.match(/\sWikelo(?:\s+(War|Sneak|Work|Speedy|Savior))?(?:\s+Special)?$/i);
  const family=edition?.[1]?.toLowerCase();
  const flavors={war:['战争版','War'],sneak:['鬼祟版','Sneak'],work:['工作版','Work'],speedy:['极速版','Speed'],savior:['拯救者版','Rescue']};
  const [zc,ec]=flavors[family]||['版',''];
  const model=raw.replace(/\sWikelo\b.*$/i,'').replace(/^(MISC|ARGO) /i,'').replace(/Best In Show Edition/i,'BIS')
   .replace(/\bEdition$/i,'').replace('Ares Star Fighter','Ares').replace('Hercules Starlifter','Hercules')
   .replace(/^Constellation Mk (IV|V) /,'Connie ').replace(/(F7\S*) (?:Super )?Hornet (.+) Mk /,'$1 $2 Mk ')
   .replace(/\sMk (III|II|I)\b/gi,' Mk$1').trim();
  const cn=zh.replace(/\s*维(?:克[罗洛]|科洛).*$/,'').replace(/年度展会版/,'展会版').replace(/\sMk (III|II|I)\b/gi,' Mk$1').trim();
  const suffix=edition?('W'+(ec?'·'+ec:'')):'';
  const tag=edition?'维科洛'+zc:'';
  const label=[cn,model].filter((v,i)=>v&&(!i||v!==cn)).join(' / ');
  const callsign=/(?:^|\s)(?:F7[A-Z-]*|F8C|A2|C1|L-2[12])\b/i.exec(model)?.[0]?.trim();
  return {cn,model,tag,suffix,label,shortZh:cn.replace(/^星际枪骑兵/,'枪骑兵').replace(/(F7\S+) (?:超级)?大黄蜂 /,'$1 ').replace(/^星座 /,'')||model,
    shortEn:callsign&&model.length>17?model.replace(/(?:Super )?Hornet /,''):model};
 }
 // Use the same measured labels on both seats. A short label must still
 // distinguish the model or special edition. Full names remain accessible.
 function labelChoices(id,en){
  const {cn,model,shortZh,shortEn,tag,suffix,label}=id;
  const bases=en?[model,shortEn]:[label,shortZh+' / '+shortEn,cn,shortZh];
  const compact=(en?shortEn:shortZh)||(en?shortZh:shortEn);
  const names=suffix?[...(!en&&cn?[cn+' · '+tag+' / '+model,shortZh+' · '+tag]:[]),...bases.filter(Boolean).map(x=>x+' · '+suffix)]:bases;
  return {names:[...new Set(names.filter(Boolean))],last:compact?compact+(suffix?' · '+suffix:''):'—'}
 }
 const unmarked='<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M6 16V6h12m28 0h12v10M6 32v10h12m28 0h12V32M32 8l13 27-13-6-13 6z"/><path d="M32 19v8M8 24h9m30 0h9"/></svg>';
 function shipName(s,en=false){
  const {raw,zh}=hullLabel(s);
  return en||raw===zh?raw||zh:[zh,raw].filter(Boolean).join('  /  ')
 }
 const logo=k=>brands[k]?.[0]?new URL('../logos/logo-'+brands[k][0]+'.svg',base).href:'';
 const roles={
  "Pathfinder":"探路舰",
  "Light Fighter":"轻型战斗机",
  "Light Freight":"轻型货运船",
  "Luxury Touring":"豪华旅游船",
  "Interceptor":"截击机",
  "Racing":"竞速",
  "Medium Fighter":"中型战斗机",
  "Stealth Fighter":"隐形战斗机",
  "Expedition":"远征探索船",
  "Medium Freight":"中型货运船",
  "Gun Ship":"炮艇",
  "Gunship":"炮艇",
  "Medical":"医疗船",
  "Interdiction":"拦截",
  "Dropship":"登陆运输船",
  "Bomber":"轰炸机",
  "Heavy Refueling":"重型加油舰",
  "Modular":"模块化舰船",
  "Frigate":"护卫舰",
  "Snub Fighter":"舰载战斗机",
  "Starter":"入门船",
  "Medium Data":"中型数据运输船",
  "Heavy Freight":"重型货运船",
  "Heavy Salvage":"重型打捞船",
  "Heavy Fighter":"重型战斗机",
  "Reporting":"新闻报道",
  "Light Science":"轻型科研船",
  "Light Mining":"轻型采矿船",
  "Corvette":"轻型护卫舰",
  "Touring":"旅游船",
  "Stealth Bomber":"隐形轰炸机",
  "Passenger":"客运",
  "Anti-Vehicle":"反载具",
  "Anti-Air":"防空",
  "Heavy Gunship":"重型炮艇",
  "Heavy Tank":"重型坦克",
  "Heavy Bomber":"重型轰炸机",
  "Light Salvage":"轻型打捞船",
  "Recovery":"救援",
  "Medium Mining":"中型采矿船",
  "Light Carrier":"轻型航母",
  "Light Tank":"轻型坦克",
  "Heavy Dropship":"重型登陆船",
  "Cargo":"货运",
  "Mining":"采矿",
  "Combat":"战斗",
  "Battlecruiser":"战列巡洋舰",
  "Destroyer":"驱逐舰",
  "Refining":"精炼",
  "Generalist":"多用途船",
  "Medium Salvage":"中型打捞船",
  "Light Refueling":"轻型加油舰",
  "Snub Carrier":"小型舰载机母舰",
  "Cleaning":"清洁",
  "Heavy Mining":"重型采矿船",
  "Freight":"货运船",
  "Medium Gunship":"中型炮艇",
  "Command Module":"分离式指挥舱",
  "Cargo Transport":"货运穿梭机",
  "Personnel Transport":"人员穿梭机",
  "Medical Support":"医疗支援车",
  "Fabrication":"移动制造车",
  "Cargo Handling":"载货车",
  "Tanker":"加油舰",
  "Refueling":"加油舰",
  "Exploration":"探索船"
 };
 // Returned roles sometimes differ in spacing or case ("Heavy Drop Ship").
 // Keep the original English and localize only an exact normalized match.
 const roleKey=x=>String(x||'').toLowerCase().replace(/[\s_-]+/g,'')
 const roleNames=new Map(Object.keys(roles).map(k=>[roleKey(k),k]))
 // Use the specific role in a dual-purpose entry. "Starter" by itself
 // tells a pilot nothing about the job the ship is built to do.
 // Local role captions for the six plans which predate matrix entries.
 // Keep the raw reported role when provided. These captions are UI-only.
 const roleFallback=new Map(Object.entries({hm6auxilia:'Medical Support',mfc:'Fabrication',pelican:'Cargo Handling',
  commandmodule:'Command Module',mpuvcargo:'Cargo Transport',mpuvpersonnel:'Personnel Transport'}));
 function roleInfo(ship){
  const row=typeof DeckIndex==='undefined'?null:DeckIndex.byId?.get(ship?.id)||DeckIndex.identify(ship);
  const raw=String(ship?.role||row?.role||roleFallback.get(row?.id)||'').trim();
  const parts=raw.split(/\s*\/\s*/).filter(Boolean);
  const jobs=parts.length>1?parts.filter(x=>x!=='Starter'):parts;
  const ground=row?.kind==='surface'||ship?.kind==='surface'||ship?.type==='surface'||ship?.vehicleKind==='surface';
  const surface={'Light Mining':'车载采矿','Light Freight':'轻型货运车',Pathfinder:'探索车','Luxury Touring':'豪华旅游车',Medical:'医疗车',Passenger:'载客车',Mining:'采矿',Cargo:'货运',Racing:'竞速'};
  const zh=x=>{
   const k=roleNames.get(roleKey(x))
   if(k)return (ground&&surface[k])||roles[k]
   const local=ship?.roleZh||row?.roleZh
   return parts.length===1&&typeof local==='string'&&/[一-龥]/.test(local)?local.trim():x
  };
  const full=parts.map(zh).join(' / '),en=jobs.join(' / '),cn=jobs.map(zh).join(' / ');
  return {raw,full,en,cn,primary:zh(jobs[0]),primaryEn:jobs[0]}
 }
 // Rated removable ore bags are distinct from general cargo and live stock.
 function capacityText(ship,en){
  const row=typeof DeckIndex==='undefined'?null:DeckIndex.byId?.get(ship?.id)||DeckIndex.identify(ship);
  if(row?.id==='mole'||row?.base==='mole')return (en?'Ore ':'矿袋 ')+'96 SCU';
  return Number.isFinite(ship?.cargoScu)&&ship.cargoScu>=0?ship.cargoScu+' SCU':(en?'SCU unknown':'舱容未知')
 }
 // Same capacity and translated role for the pilot and the captain.
 function shipSummary(ship,k,en){
   const role=roleInfo(ship);
   const maker=brands[k]?.[2]||ship?.manufacturer||'';
   const brand=!en&&brands[k]?[brands[k][1],maker].join(' '):maker;
   const cap=capacityText(ship,en);
   const desc=(en?role.en:role.cn)||(en?'Role unknown':'定位未知');
   const first=(en?role.primaryEn:role.primary)||desc;
   const both=!en&&role.en&&role.cn!==role.en?[role.cn,role.en].filter(Boolean).join(' '):desc;
   const pack=(...p)=>p.filter(Boolean).join('  ·  ');
   const yard=!en&&brands[k]?.[1]||maker;
   const choices=[...new Set([pack(brand,both,cap),pack(yard,both,cap),pack(brand,desc,cap),pack(yard,desc,cap),pack(maker,desc,cap),pack(yard,first,cap),pack(maker,first,cap),pack(desc,cap),pack(first,cap)])];
   return {choices,first,desc,maker,cap,compact:choices}
 }
 const num=(n,d=0)=>Number.isFinite(n)?n.toFixed(d):'—';
 const pct=n=>Number.isFinite(n)?num(n)+'%':'—';
 const gm=n=>Number.isFinite(n)&&n>=0?(n>0&&n<1e7?(n/1e9).toPrecision(3):(n/1e9).toFixed(2)):'—';
 const eta=n=>{if(!Number.isFinite(n)||n<0)return '––:––';const s=Math.ceil(n);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
 // One cadence for the phone and the auxiliary display. Never animate a telemetry tick.
 const industrial=maker=>['drak','cnou','argo','grin','tmbl'].includes(maker);
 const motion=(()=>{
  // Entry direction, reveal geometry, interval between rows, settle time (ms).
  const profiles={
   rsi:[8,0,'sweep',31,177],orig:[0,5,'float',34,198],drak:[-4,0,'scan',26,145],
   aegs:[0,-6,'split',28,162],anvl:[-6,0,'lock',25,159],argo:[5,3,'lock',29,168],
   misc:[6,0,'split',30,182],crus:[-7,3,'wing',31,179],cnou:[-3,5,'float',28,176],
   mrai:[0,0,'bloom',27,174],gama:[6,-4,'wing',30,190],xnaa:[-4,-5,'split',33,178],
   krig:[5,-2,'float',26,182],banu:[0,4,'bloom',29,196],espr:[-6,2,'wing',28,168],
   grin:[0,4,'scan',25,157],tmbl:[7,0,'lock',28,152],grey:[5,0,'scan',28,147],
   vncl:[-7,-3,'sweep',24,154],default:[0,4,'plain',26,163]
  };
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)');
  const handles=new WeakMap();
  let still=false,root;
  const allowed=()=>!still&&!reduced?.matches;
  function play(el,frames,opt){
   if(!allowed()||!el?.animate||el.hidden)return;
   handles.get(el)?.cancel();
   const a=el.animate(frames,opt);
   handles.set(el,a)
  }
  const ease='cubic-bezier(.2,.78,.21,1)';
  function reveal(el,style,group=0,page=false){
   if(!el||el.hidden||!allowed())return;
   let [x,y,kind,gap,duration]=profiles[style]||profiles.default;
   if(kind==='split'||kind==='wing')x=group%2?-x:x;
   const lead={opacity:page ? .83 : .93,translate:(page?x*.56:0)+'px '+(page?y*.55:0)+'px'};
   const end={opacity:1,translate:'0px 0px'};
   if(!page){
    // Only the outgoing plane masks the HUD. Never hide already-visible readings.
    if(kind==='bloom'){lead.scale='.992';end.scale='1'}
    if(kind==='float'){lead.scale='.994';end.scale='1'}
   }
   play(el,[lead,end],{id:'sl-'+(page?'page':'boot')+'-'+style+'-'+group,duration:page?Math.min(166,duration):duration,delay:page?group*12:group*gap,easing:kind==='float'?'cubic-bezier(.24,.61,.24,1)':ease,fill:'backwards'})
  }
  // Fly the readings in independently. The layout grid, header anchors and
  // all hit boxes stay in place throughout the handoff.
  function positionData(style,budget){
   const scale=Math.min(1,Math.max(.04,budget/1660));
   const q=s=>root.querySelector(s),w=root.clientWidth,h=root.clientHeight;
   const compact=w<h,ratio=Math.min(1.48,Math.max(.64,Math.min(w/925,h/432)));
   let serial=0;
   const row=(selector,at,ms,x,y,opts={})=>{
    const items=Array.from(root.querySelectorAll(selector)).filter(n=>n.getClientRects().length);
    for(const [i,n]of items.entries()){
     const delay=at+(opts.step||0)*i;
     const u=x+(opts.dx||0)*i,v=y+(opts.dy||0)*i;
     const span=Math.round(ms+(opts.slow||0)*i);
     const from={opacity:0,translate:Math.round(u*ratio)+'px '+Math.round(v*ratio)+'px'};
     const end={opacity:1,translate:'0px 0px'};
     if(opts.aperture){from.clipPath=opts.aperture;end.clipPath='inset(0% 0% 0% 0%)'}
     play(n,[from,end],{id:'sl-boot-'+style+'-datum-'+serial++,duration:span*scale,delay:delay*scale,fill:'backwards',easing:'cubic-bezier(.18,.78,.22,1)'})
    }
   };
   if(style==='rsi'){
    row('#phone-ship-role',225,338,-16,0);
    // Reveal each control inside its own column. Translating the button
    // over an adjacent field briefly obscured the name on narrow screens.
    row('.ready-button,#phone-mode,.flight-network>.network,[data-menu]',272,340,0,0,{step:61,slow:9,aperture:'inset(0% 88% 0% 0%)'});
    row('.spd-block',242,430,-65,6);
    row('#phone-altitude-panel',345,484,-40,0);
    row('.flight-tape',360,464,-27,0,{aperture:'inset(0% 100% 0% 0%)'});
    row('.fuel-pair>.meter',443,452,-34,4,{step:108,dx:13,dy:6});
    row('.switch-nav>*,.map-head>*',473,400,-25,-4,{step:49,dx:4});
    row('.map-area,.solar-read',687,430,-18,9,{step:83});
    row('.ship-condition>.meter',565,434,-49,0,{step:95,dx:17});
    row('#phone-faces>div',692,396,-18,4,{step:58,dx:2,dy:2});
    row('.repair>*',681,410,-28,3,{step:58,dx:4});
    row('.flight-status>[data-key]',753,368,0,0,{step:58,aperture:'inset(0% 100% 0% 0%)'});
    row('#phone-strip [data-key]>*,#phone-strip button:not([data-key])>*',772,364,-15,7,{step:23,dx:.56,dy:-.32});
    row('.system-line>span',935,375,-14,2,{step:60,dx:4});
    row('.power-board>:not([hidden]),.battle-data>:not([hidden]),.cargo-data>:not([hidden]),.ops-unit>:not([hidden])',383,430,-26,2,{step:45,dx:4});
   }else if(style==='crus'){
    // The centre slit opens first. Meter ticks meet in the middle, then
    // speed, altitude, status lamps and the two lower banks come on line.
    row('.flight-tape',426,426,0,0,{aperture:'inset(0% 0% 0% 100%)'});
    row('.map-head>*,.switch-nav>*',532,367,0,-11,{step:82});
    row('#phone-altitude-panel .metric-label',579,394,0,12);
    row('#phone-altitude-panel .readout',646,493,0,21);
    row('.spd-block .metric-label',599,424,-18,1);
    row('.spd-block .readout',690,458,-26,2);
    row('.brand-mark,.ship-ident',661,407,0,-16,{step:55});
    row('.ready-button,#phone-mode,.flight-network,[data-menu]',753,382,0,-10,{step:61});
    row('.fuel-pair>.meter',750,401,-16,6,{step:88,dx:31,aperture:'inset(0% 50% 0% 50%)'});
    row('.map-area,.solar-read',838,416,0,11,{step:67});
    row('.ship-condition>.meter',857,431,0,14,{step:72});
    row('#phone-faces>div',911,358,0,9,{step:52});
    row('.repair>*',967,393,0,14,{step:39});
    row('.flight-status>[data-key],.flight-status .control-key',1036,354,0,17,{step:39,dy:-1.5});
    row('.system-line>span',1163,340,0,8,{step:45});
    row('.power-board>:not([hidden]),.battle-data>:not([hidden]),.cargo-data>:not([hidden]),.ops-unit>:not([hidden])',637,394,0,12,{step:58});
   }else if(style==='gama'){
    // Gate AV first, then AGL, fuel and the perimeter. Do not translate the
    // 2-column grid: the centre line and the button hit areas stay anchored.
    row('.brand-mark,.ship-ident,.ready-button,#phone-mode,.flight-network,[data-menu]',390,455,0,-13,{step:53});
    row('.spd-block .metric-label',285,420,-18,0);
    row('.spd-block .readout',333,574,0,23,{aperture:'inset(0% 0% 75% 0%)'});
    row('#phone-altitude-panel .metric-label',437,398,15,0);
    row('#phone-altitude-panel .readout',506,511,0,17,{aperture:'inset(0% 0% 64% 0%)'});
    row('.flight-tape',558,470,0,0,{aperture:'inset(0% 50% 0% 50%)'});
    row('.fuel-pair>.meter',629,442,-14,6,{step:99,dx:27});
    row('.map-head>*,.switch-nav>*',370,422,10,-7,{step:72});
    row('.map-area,.solar-read',740,426,0,9,{step:81});
    row('.ship-condition>.meter,#phone-faces>div',711,413,0,12,{step:47,dy:-1});
    row('.repair>*,.system-line>span',864,414,0,10,{step:41});
    for(const [i,key] of [...root.querySelectorAll('.flight-status [data-key],.flight-status .control-key')].entries()){
     play(key,[{opacity:0,translate:'0px 13px',scale:'.88'},{opacity:1,translate:'0px 0px',scale:'1'}],
     {id:'sl-boot-gama-station-'+i,delay:(893+Math.abs(i-2.5)*83)*scale,duration:446*scale,fill:'backwards',easing:ease})
    }
    row('.power-board>:not([hidden]),.battle-data>:not([hidden]),.cargo-data>:not([hidden]),.ops-unit>:not([hidden])',412,454,0,17,{step:62});
   }else{
    // Origin: a slower vertical rise, without moving the emblem's endpoint.
    row('#phone-ship-role,.ready-button,#phone-mode,.flight-network,[data-menu]',222,414,0,9,{step:45});
    row('.spd-block,#phone-altitude-panel',255,540,0,22,{step:81,dy:-5});
    row('.flight-tape,.fuel-pair>.meter,.map-head,.switch-nav',373,487,0,13,{step:51});
    row('.ship-condition>.meter,#phone-faces,.map-area,.solar-read',537,496,0,12,{step:50});
    row('.flight-status>[data-key]',704,431,0,0,{step:49});
    row('.repair>*,.system-line>span',688,418,0,9,{step:29});
    row('#phone-strip [data-key]>*,#phone-strip button:not([data-key])>*',719,405,0,10,{step:17});
    row('.power-board>:not([hidden]),.battle-data>:not([hidden]),.cargo-data>:not([hidden]),.ops-unit>:not([hidden])',372,460,0,14,{step:32});
   }
   const map=q('#phone-orbits');
   const chartStart=(style==='crus'?735:compact?385:350)*scale;
   if(map?.clientWidth&&map.clientHeight)SectorChart.unfoldMini?.(map,style,chartStart,Math.min(budget,1980)-chartStart);
  }
  // Adjust the brightness of one bank at a time. The phosphor holds between
  // fields. Do not move hit targets or change the underlying meter values.
  function powerFields(style,budget){
   const vertical=style==='cnou'||style==='tmbl';
   const span=Math.min(1,budget/1420);
   let index=0;
   const illuminate=(sel,at,ms,gap=0,trim=true)=>{
    let j=0;
    for(const n of root.querySelectorAll(sel)){
     if(!n.getClientRects().length)continue;
     const i=++index,delay=at+Math.min(j++,8)*gap+(i*31)%45;
     const len=Math.min(ms+(i%3)*32,1416-delay);
     const edge=i%2===0?'0%':'100%';
     // Each region has its own short return stroke. Lines remain aligned
     // with the axes of the mask on the departing identification plate.
     const inset=vertical?'inset(0% '+edge+' 0% '+(i%2?'0':'100')+'%)':'inset('+edge+' 0% '+(i%2?'0':'100')+'% 0%)';
     const g0={opacity:0,filter:'brightness(.51) blur(1.4px)'};
     const g1={offset:.45,opacity:.55,filter:'brightness(1.35) blur(.48px)'};
     const final={opacity:1,filter:'brightness(1) blur(0px)'};
     if(trim){g0.clipPath=inset;g1.clipPath=final.clipPath='inset(0% 0% 0% 0%)'}
     play(n,[g0,g1,{offset:.59,opacity:.48,filter:'brightness(.89) blur(.25px)'},final],
      {id:'sl-boot-'+style+'-field-'+i,duration:len*span,delay:delay*span,easing:'cubic-bezier(.33,.12,.24,.98)',fill:'backwards'})
    }
   };
   illuminate('.brand-mark,.ship-ident',77,418,54);
   illuminate('.ready-button,#phone-mode,.flight-network>.network,[data-menu]',134,486,55,false);
   illuminate('.map-head>*,.switch-nav>*',212,462,75);
   illuminate('.flight-tape,.spd-block .metric-label,#phone-altitude-panel .metric-label',154,446,63);
   illuminate('.spd-block .readout,#phone-altitude-panel .readout',268,510,73);
   illuminate('.fuel-pair>.meter',355,490,81);
   illuminate('.map-area,.solar-read',402,462,56);
   illuminate('.power-board>:not([hidden]),.battle-data>:not([hidden]),.cargo-data>:not([hidden]),.ops-unit>:not([hidden])',207,452,47);
   illuminate('.ship-condition>.meter,#phone-faces>div',397,469,43);
   illuminate('.repair>*',493,475,47,false);
   illuminate('#phone-strip .flight-status>:not([hidden])',599,456,45,false);
   illuminate('.system-line>span',738,416,53);
   const map=root.querySelector('#phone-orbits'),start=181*span;
   if(map?.clientWidth&&map.clientHeight)SectorChart.unfoldMini?.(map,style,start,Math.max(1,budget-start))
  }
  function enter(style,budget=1680){
   if(!root||root.hidden||!allowed()||root.dataset.maker!==style)return;
   if(style==='rsi'||style==='orig'||style==='gama'||style==='crus'){positionData(style,budget);return}
   if(style!=='drak'&&industrial(style)){powerFields(style,budget);return}
   const chart=root.querySelector('#phone-orbits');
   if(style!=='drak'&&chart){const delay=Math.min(214,budget*.14);SectorChart.unfoldMini?.(chart,style,delay,Math.min(1430,budget-delay))}
   const q=s=>root.querySelector(s);
   reveal(q('.flight-head'),style);
   reveal(q('#phone-flight:not([hidden]),#phone-quantum:not([hidden]),.battle-data:not([hidden]),.cargo-data:not([hidden]),.ops-unit:not([hidden])'),style,1);
   reveal(q('.side-instrument'),style,2);
   reveal(q('.ship-condition'),style,2);
   for(const el of root.querySelectorAll('.repair,#phone-strip,.system-line'))reveal(el,style,3)
  }
  // Reveal live panels by information priority. On every branch the header,
  // safety annunciators, map gesture plane and buttons stay in place.
  const pageUnits=[
   ['#phone-flight','.kinematics>div,.flight-tape,.fuel-pair>.meter'],
   ['#phone-quantum','.qt-top,.qt-copy,.qt-fig,.qt-course'],
   ['.battle-data','.battle-top,.shield-scan,.battle-ammo,.battle-low'],
   ['.cargo-data','.cargo-stats>div,.cargo-progress,.cargo-job>*,.cargo-end>div'],
   ['.power-board','.power-grid>button>span,.power-grid>button>strong,.feed-bus,.circuit-leds'],
   ['#phone-map','#phone-orbits,.map-area']
  ];
  function page(el,group=0){
   if(!el||el.hidden||!allowed())return;
   const key=root?.dataset.maker||'default';
   const spec=pageUnits.find(([s])=>el.matches(s));
   if(!spec){reveal(el,key,group,true);return}
   const [x,y,kind,gap,ms]=profiles[key]||profiles.default;
   const units=el.querySelectorAll(spec[1]);
   const grid=el.classList.contains('power-board');
   let index=0;
   for(const part of units){
    if(part.hidden)continue;
    const beat=grid?Math.floor(index/2):index;
    const delay=group*17+Math.min(4,beat)*Math.round(gap*.59);
    const move=part.id!=='phone-orbits'&&!part.matches('.shield-scan,.feed-bus,.circuit-leds');
    const origin={opacity:move ? .55 : .77},target={opacity:1};
    if(move){
     const dir=(kind==='split'||kind==='wing')&&beat%2?-1:1;
     origin.translate=(x*.8*dir)+'px '+(y||(!x?4:0))+'px';
     target.translate='0px 0px'
    }
    play(part,[origin,target],{id:'sl-page-'+key+'-'+index++,duration:Math.min(ms,172),delay,easing:ease,fill:'backwards'})
   }
  }
  function press(e){
   if(!allowed()||e.isPrimary===false||e.button>0||e.repeat)return;
   const el=e.target?.closest?.('button,[role=button],summary,[data-sa],[data-sl],.flight-pages [data-page],.network,.nav-row');
   if(!el||el===root||el.disabled||el.matches('.nav-map,.nav-large,.sl-space-camera,.cockpit,.brand-surface')||el.getAttribute('aria-disabled')==='true')return;
   // Inset feedback keeps the hit box fixed, including at panel edges and on long presses.
   play(el,[{filter:'brightness(1.04)',boxShadow:'inset 0 0 0 90vmax #d4faff0a'},
    {filter:'brightness(1.20)',boxShadow:'inset 0 0 0 90vmax #d4faff25',offset:.3},
    {filter:'brightness(1)',boxShadow:'inset 0 0 0 90vmax #d4faff00'}],{id:'sl-press',duration:106,easing:'ease-out'})
  }
  function attach(host){
   if(!root&&document.addEventListener){
    document.addEventListener('pointerdown',press,{capture:true,passive:true});
    document.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')press(e)},true);
    // Dialog and map controls can replace their own contents on click. Animate
    // the new layer only after that event, never observe the live DOM for changes.
    document.addEventListener('click',e=>{
     if(!allowed()||!e.target?.closest?.('button,[role=button],summary,[data-sa],[data-sl],.network'))return;
     const item=e.target.closest('[data-tool],[data-sl],[data-sa],[data-mode-tab],[data-category]');
     const before=document.querySelector('.util-popup:not([hidden]),.control-pad:not([hidden]),dialog[open]');
     requestAnimationFrame(()=>{
      const panel=document.querySelector('.util-popup:not([hidden]),.control-pad:not([hidden]),dialog[open]');
      if(panel&&panel!==before){page(panel.querySelector('section')||panel);return}
      if(item?.dataset.tool!=null)page(panel?.querySelector('main'));
      if(/^(deck|arms|pick|plan):?/.test(item?.dataset.sl||''))page(document.querySelector('.sl-deck-body .ds-stage,.sl-deck-body .sa-root,.sl-deck-body .sl-grid'));
      if(/^(select|next|prev|bar):?/.test(item?.dataset.sa||''))page(document.querySelector('.sa-root .sa-details'))
     })
    },true)
   }
   root=host
  }
  return {attach,enter,page,steady(v){still=!!v}}
 })();
 // Composite a single dim monochrome signal over the glass. Low-frequency
 // gain changes and defocused, curved bands affect all controls at once.
 // Keep layout, readability, pointer coordinates and warning layers intact.
 function tubeField(host,matchesMotion){
  let glass,canvas,ctx,frame,scheduled=0,stamp=-1,last=0,active=false,seed=11877;
  const hash=i=>{let x=Math.imul(i,1597334677);x=Math.imul(x^(x>>>16),0x45d9f3b);return (x^(x>>>16))/2147483648};
  function noise(p){const i=Math.floor(p),v=p-i;return hash(i)+(hash(i+1)-hash(i))*v*v*(3-2*v)}
  function draw(now){
   scheduled=0;
   if(!active||!host.isConnected||document.hidden||matchesMotion?.matches){
    glass.hidden=true;return;
   }
   scheduled=requestAnimationFrame(draw);
   if(now-last<39&&stamp>=0)return;
   last=now;
   const size=glass.clientWidth>glass.clientHeight?0:1;
   if(size!==stamp){
    stamp=size;canvas.width=size?128:240;canvas.height=size?240:128;
    frame=ctx.createImageData(canvas.width,canvas.height);
   }
   const {data,w=frame.width,h=frame.height}=frame,t=now*.001;
   const hum=noise(t*.93+31)*.66+noise(t*2.64+34)*.40+noise(t*6.87+146)*.19;
   const drift=t*.38+noise(t*.36)*.14,phase=noise(t*.39+61)*.44;
   let j=0;
   for(let y=0;y<h;y++){
    const v=y/h;
    const signal=hum+noise(v*3.3-drift*2.1+60)*.28+noise(v*12+t*1.15+91)*.078;
    const bow=phase+v*1.84-drift*2.4;
    for(let x=0;x<w;x++){
     const u=x/w-.5;
     const b=signal+noise(bow+u*u*.53)*.34;
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     const grain=(seed>>>24)*.12-15;
     const value=55-58*b+grain;
     data[j++]=value*1.15;data[j++]=value;data[j++]=value*.76;
     data[j++]=Math.min(26,Math.max(4,13+12*b+grain*.11));
    }
   }
   ctx.putImageData(frame,0,0);
   glass.hidden=false;
  }
  return enabled=>{
   active=enabled;
   if(!enabled){
    if(scheduled)cancelAnimationFrame(scheduled);
    scheduled=0;if(glass&&!glass.hidden)glass.hidden=true;
    return;
   }
   if(scheduled||document.hidden)return;
   if(!canvas){
    canvas=document.createElement('canvas');canvas.className='sl-phosphor-field';
    // Command, gunner, deck and atlas are body siblings of the cockpit.
    // Keep one non-interactive signal layer below alerts, even across page changes.
    glass=document.createElement('div');glass.className='sl-crt';glass.hidden=true;
    glass.setAttribute('aria-hidden','true');glass.append(canvas);
    ctx=canvas.getContext('2d');if(ctx)document.body.append(glass);
   }
   if(ctx)scheduled=requestAnimationFrame(draw);
  }
 }
 function mount(host,{desktop=false,demo=false}={}){
  motion.attach(host);let steadyFrame=false;
  const id=k=>'phone-'+k;
  const meter=(k,zh,en)=>'<section class="meter"><div><span>'+zh+' <small>'+en+'</small></span><b id="'+id(k)+'">—</b></div><i><em id="'+id(k+'bar')+'"></em></i></section>';
  host.classList.add('cockpit');host.dataset.unit=desktop?'desktop':'phone';
  host.innerHTML=`<div class="instrument">
    <header class="flight-head">
     <span class="brand-mark"><img id="phone-logo" hidden alt=""><span id="phone-monogram" aria-hidden="true">${unmarked}</span></span>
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
       <div id="phone-altitude-panel"><div class="metric-label"><span id="phone-altitude-label"></span> <small id="phone-altitude-key">AGL</small></div><div class="readout"><b id="phone-altitude"></b><span id="phone-altitude-unit"></span></div></div>
      </div>
      <div class="flight-tape"><span class="sl-g-read" id="phone-overload"></span><div class="ticks"><i aria-hidden="true"></i></div><span id="phone-heading"><span class="hdg-caption">航向 <small>HDG</small></span> <b id="phone-bearing"></b></span></div>
      <div class="fuel-pair">`+meter('h2','氢燃料','H₂')+meter('qf','量子燃料','QF')+`</div>
     </section>
     <section id="phone-quantum" hidden>
      <div class="qt-top"><div class="qt-route"><span>航向 <small>TO</small></span><strong id="phone-destination"></strong></div>`+meter('qt-fuel','量子燃料','QF')+`</div>
      <div class="qt-display"><div class="qt-copy"><div id="phone-qtitle"></div><div id="phone-qenglish"></div></div>
       <div class="qt-fig"><b id="phone-qvalue"></b><span id="phone-qunit"></span></div></div>
      <div class="qt-controls"><div id="phone-qsecondary"></div><button id="phone-qswitch"></button></div>
      <div id="phone-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" hidden><i></i><small id="phone-observed"></small></div>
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
  const fire=typeof FireControl==='undefined'?null:FireControl.mount(host,{demo});
  const cash=Utility.wallet(host,[...host.querySelectorAll('.network')],nodes.menu);
  const ports=Utility.services(host,nodes);
  nodes.strip.append(FlightStatus.strip);
  const matchesMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const signal=tubeField(host,matchesMotion);
  let previousChart='',previousFaces='!!',which='time',last=null,prevCode='',prevShip='';
  const ident=host.querySelector('.ship-ident'),english=()=>window.StarDisplay?.en||document.documentElement.lang==='en';
  // Separate targets. Give the inline deck key its own intrinsic width before
  // measuring the bilingual label. Every ship uses the same wrapping rules.
  const shipInfo=!desktop&&window.ShipAtlas?nodes.ship:ident;
  if(shipInfo!==ident){
   const line=document.createElement('div'),shortcut=document.createElement('button');
   line.className='sl-ship-line';nodes.ship.before(line);line.append(nodes.ship);
   shortcut.className='sl-phone-deck';shortcut.type='button';
   shortcut.setAttribute('aria-haspopup','dialog');
   shortcut.title=english()?'Decks, cargo and weapons':'舰内导览 · 配载与武备';
   shortcut.setAttribute('aria-label',shortcut.title);
   shortcut.innerHTML='<span aria-hidden="true">'+(english()?'DECK':'舰内')+'</span>';
   shortcut.onclick=e=>{
    e.stopPropagation();
    if(last?.ship)window.ShipAtlas.open(last.ship,{map:last.location?.map,fromHelm:true})
   };
   line.append(shortcut)
  }
  const identity=Utility.popup(host,'ship-info',english()?'Ship identity':'舰船识别',english()?'':'SHIP ID');
  shipInfo.setAttribute('role','button');shipInfo.setAttribute('aria-haspopup','dialog');shipInfo.tabIndex=0;
  ident.onclick=()=>{
   const s=last?.ship;if(!s)return;
   const r=roleInfo(s),en=english(),{raw,zh}=hullLabel(s),brand=brands[code(s)];
   const maker=s.manufacturer&&s.manufacturer!==brand?.[1]?s.manufacturer:brand?.[2];
   const lines=[en||zh===raw?'':zh,raw||en&&zh,en?maker:[brand?.[1],maker].filter(Boolean).join(' / '),
    [en||r.raw===r.full?'':r.full,r.raw].filter(Boolean).join(' · '),capacityText(s,en)];
   identity.body.replaceChildren(...lines.filter(Boolean).map((line,i)=>Object.assign(document.createElement(i?'div':'strong'),{textContent:line})));
   if(window.ShipAtlas){
    const open=document.createElement('button');
    open.type='button';open.className='sl-from-helm';open.textContent=en?'Decks & weapons':'舰内导览与武备';
    open.onclick=()=>{identity.close();window.ShipAtlas.open(s,{map:last?.location?.map,fromHelm:true})};
    identity.body.append(open)
   }
   identity.panel.hidden=false;identity.panel.querySelector('button').focus({preventScroll:true})
  };
  shipInfo.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();ident.click()}};
  let shortId,fitTick;
  let roleSignature='';
  function fitRole(){
   const e=nodes['ship-role'],ship=last?.flags?.hasVehicle?last.ship:null;
   if((!ship&&host.hidden)||!e?.clientWidth)return;
   const en=english(),k=code(ship),sig=[prevShip,e.clientWidth,e.clientHeight,host.clientHeight,en].join('|');
   if(sig===roleSignature)return;
   roleSignature=sig;
   e.style.removeProperty('font-size');
   if(!ship){e.removeAttribute('title');e.removeAttribute('aria-label');set('ship-role',en?'STAR LATITUDE   /   FLIGHT':'STAR LATITUDE   /   飞行仪表');return}
   const {choices,first,cap}=shipSummary(ship,k,en);
   e.title=choices[0];e.setAttribute('aria-label',e.title);
   // Measure the real line after the power button, network badges and
   // font have settled. Never abbreviate a ship role to a clipped prefix.
   for(const str of choices){
    set('ship-role',str);
    if(e.scrollWidth<=e.clientWidth)return
   }
   set('ship-role',first+' · '+cap);
   if(e.scrollWidth>e.clientWidth)e.style.fontSize=Math.max(9,parseFloat(getComputedStyle(e).fontSize)*.98*e.clientWidth/e.scrollWidth)+'px'
  }
  const fitName=()=>{
   fitRole();
   if(!shortId||!ident.clientWidth)return;
   const {names,last}=labelChoices(shortId,english());
   const e=nodes.ship;e.style.removeProperty('font-size');
   for(const n of names){set('ship',n);if(e.scrollWidth<=e.clientWidth)return}
   set('ship',last);
   if(e.scrollWidth>e.clientWidth)e.style.fontSize=Math.max(.84,Number.parseFloat(getComputedStyle(e).fontSize)/Number.parseFloat(getComputedStyle(ident).fontSize)*e.clientWidth/e.scrollWidth*.98)+'em'
  };
  new ResizeObserver(()=>{cancelAnimationFrame(fitTick);fitTick=requestAnimationFrame(fitName)}).observe(ident);
  document.fonts?.ready?.then?.(()=>{roleSignature='';fitName()});
  const pages=FlightPages.mount(host,nodes,desktop,()=>update(last,!last,steadyFrame),origin=>expanded.launchPlan(origin));
  const crew=typeof CrewConsole!=='undefined'?CrewConsole.mount(host,pages,()=>update(last,!last,steadyFrame)):null;
  const altitudeReading=FlightStatus.altimeter();
  // The phone's landscape quantum view already owns the whole instrument
  // row. Lend it the live chart, rather than running two independent cameras.
  const routeSlot=document.createElement('div');
  routeSlot.className='sl-qt-track';routeSlot.hidden=true;routeSlot.setAttribute('role','button');
  routeSlot.tabIndex=0;routeSlot.setAttribute('aria-label',english()?'Open route map':'展开航线');
  routeSlot.onclick=()=>nodes.destination.click();
  routeSlot.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();routeSlot.click()}};
  nodes.quantum.querySelector('.qt-copy').after(routeSlot);
  const chartHome=nodes.orbits.parentNode,chartAfter=nodes.orbits.nextSibling;
  function routePocket(on){
   const show=!!(!desktop&&on&&nodes.map.parentElement.hidden);
   if(show!==routeSlot.hidden)return;
   routeSlot.hidden=!show;
   if(show)routeSlot.append(nodes.orbits);
   else chartHome.insertBefore(nodes.orbits,chartAfter)
  }
  let mapMode='auto';
  const chartJourney=SectorChart.flightTrack();
  const expanded=SectorChart.buildView();
  if(typeof SLHaulUI!=='undefined')window.ShipAtlas?.setRoutePlanner?.(expanded.launchPlan);
  const groundPanel=typeof GroundCabin!=='undefined'?GroundCabin.mount(host,{desktop,atlas:expanded}):null;
  nodes.map.tabIndex=0;nodes.map.setAttribute('role','button');nodes.map.title='点开星系全图、空间站和星门';
  nodes.map.onclick=e=>{
    if(e.detail>0){nodes.map.setAttribute('data-pointer-open','');nodes.map.blur()}
    else nodes.map.removeAttribute('data-pointer-open');
    expanded.open(nodes.map)
   };
  nodes.map.onkeydown=e=>{if([' ','Enter'].includes(e.key))nodes.map.click()};
  let lastRoute='';
  function routeLabel(q){
   const map=last?.location?.map;
   const dest=String(q?.dest||map?.destName||map?.destination||'');
   const match=!q?.dest||!map?.destName||map.destName===q.dest;
   const full=(dest&&Utility.placeName(map?.system,dest,match?map?.destZh:null))||(english()?'Unknown destination':'目的地未知');
   const node=nodes.destination,w=node.parentElement.clientWidth;
   const sig=[full,w,english(),host.clientHeight].join('|');if(!w||lastRoute===sig)return;
   lastRoute=sig;node.title=full;node.setAttribute('aria-label',full);
   const short=full.replace(/人民服务(?:空间)?站\s*[·-]?\s*/g,'人民站 · ').replace(/people['’]?s service station\s+/ig,'PSS ');
   const candidates=[...new Set([full,short,short.split(/\s+\/\s+/)[english()?1:0]].filter(Boolean))];
   node.style.removeProperty('font-size');
   const natural=parseFloat(getComputedStyle(node).fontSize);
   for(const name of candidates){
    node.textContent=name;node.style.removeProperty('font-size');
    const fit=Math.min(1,(w-2)/Math.max(1,node.scrollWidth));
    if(fit<.78&&name!==candidates.at(-1))continue;
    if(fit<1)node.style.fontSize=Math.max(natural*.78,natural*fit*.99)+'px';
    if(node.scrollWidth<=w+1)return;
   }
   // Keep identifying endings visible even on a narrow secondary screen.
   const units=Array.from(node.textContent);
   for(let n=units.length-1;n>=4;n--){
    node.textContent=units.slice(0,Math.ceil(n*.48)).join('')+'…'+units.slice(-Math.floor(n*.52)).join('');
    if(node.scrollWidth<=w+1)break;
   }
  }
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{lastRoute='';if(!nodes.quantum.hidden)routeLabel(last?.quantum)}).observe(nodes.destination.parentElement);
  function setQuantum(q){
   const time=which==='time';
   routeLabel(q);
   if(q?.state!=='TRAVELING'){
    set('qtitle',english()?'Quantum navigation':'量子导航待命');
    set('qenglish','QUANTUM NAVIGATION · STANDBY');
    set('qvalue','—');set('qunit','');
    set('qsecondary',english()?'Waiting for travel':'等待进入量子航行');
    nodes.qvalue.classList.remove('long');
    nodes.qswitch.disabled=true;set('qswitch','待命 / IDLE');
    return;
   }
   nodes.qswitch.disabled=false;
   set('qtitle',time?'距量子结束还剩':'距目的地还剩');
   set('qenglish',time?'QUANTUM TRAVEL · TIME REMAINING':'QUANTUM TRAVEL · DISTANCE REMAINING');
   set('qvalue',time?eta(q.etaSeconds):gm(q.remainingM));
   set('qunit',time?'分秒  MIN / SEC':'吉米  GM');
   set('qsecondary',time?'剩余航程 / DIST   '+gm(q.remainingM)+' GM':'剩余时间 / ETA   '+eta(q.etaSeconds));
   set('qswitch',time?'切换距离 / GM':'倒计时 / ETA');
   nodes.qvalue.classList.toggle('long',nodes.qvalue.textContent.length>6);
  }
  function quantumUnits(unit){
   which=unit;
   if(last?.quantum)setQuantum(last.quantum)
  }
  nodes.qswitch.onclick=()=>quantumUnits(which==='time'?'distance':'time');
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
   still=still||window.latitudePrefs?.lowMemory===true;
   steadyFrame=still;motion.steady(still);last=stale?null:input;
   const gunner=!!fire?.update(last,code(last?.ship),still);
   const specialist=!!crew?.update(last,code(last?.ship),still);
   const hiddenStation=(gunner||specialist)&&!input?.flags?.hasVehicle;
   feet.update(hiddenStation?null:input,stale||hiddenStation);
   const m=last, ship=m?.flags?.hasVehicle?m.ship:null,k=code(ship),f=ship?m.flight:null;
   const height=altitudeReading(f,ship?.nameEn||ship?.name||ship?.className);
   const family=k==='gama'?(/railen/i.test(ship?.nameEn||ship?.name||'')?'railen':'syulen'):'';
   const mx=String(k==='mrai'&&/guardian[\s_-]*mx|守护者\s*MX/i.test([m?.ship?.name,m?.ship?.nameEn,m?.ship?.className].join(' ')));
   const tube=industrial(ship?k:code(feet.instrumentShip))&&!still&&!matchesMotion?.matches?'on':'off';
   if(host.dataset.tube!==tube)host.dataset.tube=tube;
   signal(tube==='on');
   if(host.dataset.mx!==mx)host.dataset.mx=mx;
   if(host.dataset.gatac!==family)host.dataset.gatac=family;
   if(k!==prevCode){
    prevCode=k;document.body.dataset.maker=host.dataset.maker=k;
    hide('logo',!logo(k));hide('monogram',!!logo(k));
    if(logo(k))nodes.logo.src=logo(k);else nodes.logo.removeAttribute('src');

   }
   const sys=[ship?.id,ship?.className,ship?.class_name,ship?.name,ship?.nameZh,ship?.nameEn,ship?.role,ship?.roleZh,ship?.cargoScu,k,ship?.manufacturer,english()].join('|');
   if(sys!==prevShip){
    prevShip=sys;
    identity.close();shortId=ship?shortNames(ship):null;
    shipInfo.setAttribute('aria-label',ship?shipName(ship,english()):'STANDBY');
    shipInfo.tabIndex=ship?0:-1;
    if(!shortId)set('ship',english()?'STANDBY':'等待飞船 / STANDBY');
    roleSignature='';fitName();
   }
   set('server',num(m?.telemetry?.serverFps,1));set('ping',num(m?.telemetry?.ping));
   const combat=FlightStatus.combat(m),travel=!!ship&&m.quantum?.state==='TRAVELING';
   const mode=travel?'量子 / QT':!ship?'待机 / IDLE':combat?'战斗 / SCM':FlightStatus.preflight(m)?'飞行准备 / PREP':m?.context?.op==='QUANTUM_NAVIGATION'?'量子导航 / QNAV':'巡航 / NAV';
   set('mode',mode);
   nodes.destination.onclick=()=>{nodes.map.setAttribute('data-pointer-open','');expanded.open(nodes.map)};
   if(host.dataset.phase!==mode)host.dataset.phase=mode;
   {
    set('speed',num(f?.speedMps));
    nodes.speed.classList.toggle('long',nodes.speed.textContent.length>3);
    // Width classes change only at digit boundaries. Never measure the DOM on a telemetry tick.
    for(const [el,value] of [[nodes.speed,nodes.speed.textContent],[nodes.altitude,height.value]]){
     const digits=String(value).replace('.','').length;
     const width=digits>6?'7':digits>5?'6':digits>4?'5':digits>3?'4':'3';
     if(el.dataset.columns!==width)el.dataset.columns=width;
    }
    hide('altitude-panel',!ship);
    set('altitude-label',english()?'':height.key==='ALT'?'海拔':'离地高度');
    set('altitude-key',height.key);set('altitude',height.value);set('altitude-unit',height.unit);
    const heading=FlightStatus.heading(f?.heading);
    set('bearing',heading);
    const bearing=Number.isFinite(f?.heading)?((Math.round(f.heading)%360+360)%360)/360:null;
    const tape=nodes.heading.parentElement;
    const dir=bearing===null?'':(100*bearing).toFixed(2)+'%';
    if(tape.dataset.bearing!==dir){
     tape.dataset.bearing=dir;
     if(dir)tape.style.setProperty('--bearing',dir);else tape.style.removeProperty('--bearing')
    }
    FlightStatus.gIndicator(nodes.overload,f,sys);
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
   // The phone can receive a city in map.destination but its parent in quantum.dest.
   // Keep both on the short-lived view model. Never rewrite telemetry or atlas data.
   if(!desktop&&travel)s.phoneQuantum=m.quantum;
   const urgent=!!ship&&(FlightStatus.threat(m)||travel&&Number.isFinite(m.quantum?.etaSeconds)&&m.quantum.etaSeconds<=3);
   const nearest=map.level==='site'||!!map.site;
   const surface=nearest&&(m?.context?.kind==='GROUND'||m?.context?.kind==='GRAVLEV'||m?.flags?.landed||map.site==='Area18'&&Number.isFinite(f?.altitude)&&f?.radarAltitude<=5000);
   const quiet=!!(still||matchesMotion?.matches||!m||!ship||FlightStatus.threat(m)||Number.isFinite(m.defense?.hull)&&m.defense.hull<=10);
   const {focus,arrived}=chartJourney(s,m,performance.now(),quiet);
   const flat=mapMode==='flat';
   const scene=mapMode==='auto'&&!travel&&focus;
   const local=!travel&&!scene&&(mapMode==='site'&&nearest||mapMode==='auto'&&surface);
   const key=[k,s.key,travel?'':s.body?.name,local,flat,scene?scene.name:travel?'':s.place,scene?.kind,scene?.body,scene?.site,quiet,map.origin,map.originName,map.destination,map.destName,s.phoneQuantum?.dest,travel,english()].join('/');
   const overview=scene&&(scene.kind==='moon'||scene.kind==='family'||scene.kind==='planet'||scene.kind==='surface'||scene.kind==='station');
   if(previousChart!==key){
    previousChart=key;
    const group=overview?s.sys?.planets.find(p=>p.name===scene.body):null;
    const groupZh=group?.zh,groupEn=group?.name.toUpperCase();
    set('system',group?(english()?groupEn:groupZh+' / '+groupEn):local?(map.site==='Area18'?'十八区 / AREA18':(s.body?.zh||'站点')+' / '+(s.body?.name||'SITE').toUpperCase()):s.sys?s.sys.zh+' / '+s.sys.en.toUpperCase():'星图 / SYSTEM');
    set('projection',local?'站点 / SITE  ⇄':flat?'俯视 / XY  ⇄':scene?'局部 / LOCAL  ⇄':'简报 / NAV  ⇄');
    const dissolve=quiet?null:SectorChart.capture(nodes.orbits);
    SectorChart.remember(nodes.orbits,s,local);
    if(!(scene?SectorChart.orbital(nodes.orbits,s,scene,k,quiet):(!flat&&!local&&SectorChart.mini3D(nodes.orbits,s,k,quiet)))){
     nodes.orbits.innerHTML=SectorChart.draw(s,k==='drak',flat,local);
     if(s.sys&&!quiet&&!arrived)nodes.orbits.firstElementChild?.animate([{opacity:.68,transform:'scale(.97)'},{opacity:1,transform:'scale(1)'}],{duration:310,easing:'cubic-bezier(.2,.78,.32,1)'});
    }
    if(s.sys)dissolve?.();
    if(!s.sys)nodes.orbits.textContent='等待星系数据 / NO SYSTEM DATA';
    set('location-label',travel?'航向 / TO':map.level==='site'?'站点 / SITE':map.level==='moon'?'卫星 / MOON':'当前区域 / AREA');
   }
   SectorChart.move(nodes.orbits,map.progress,s);
   const name=travel?[map.destZh,map.destName||m.quantum.dest]:[map.zh,s.place||s.body?.name];
   const fullPlace=Utility.placeName(s.key||map.system,name[1],name[0])||'位置未知 / UNKNOWN';
   const label=travel&&desktop&&fullPlace.length>32?(english()?name[1]:name[0])||fullPlace:fullPlace;
   set('position',label);if(nodes.position.title!==fullPlace)nodes.position.title=fullPlace;
   const qdata=m?.quantum||{},fraction=qdata.travelProgress??map.progress;
   const legPercent=Number.isFinite(fraction)?Math.min(100,Math.max(0,Math.floor(fraction*1000+1e-7)/10)):null;
   hide('progress',!travel);
   if(travel){
    const bar=nodes.progress;
    bar.style.setProperty('--nav-percent',(legPercent??0)+'%');
    bar.classList.toggle('qt-sampling',legPercent==null);
    if(legPercent==null)bar.removeAttribute('aria-valuenow');else bar.setAttribute('aria-valuenow',String(legPercent));
    const partial=qdata.leg?.partial;
    bar.setAttribute('aria-label',english()?(partial?'Observed leg only':'Quantum progress'):(partial?'本段观测进度':'量子航程进度'));
    set('observed',legPercent==null?'—':(partial?'≈ ':'')+legPercent+'%');
   }
   const objective=m?.contract?.objective;
   const task=!!objective&&!travel&&!!(local||m?.context?.kind==='GROUND'||m?.context?.kind==='GRAVLEV'||!ship);
   hide('objective',!task);
   if(task)set('objective','◇  任务 / OBJ   '+String(objective).slice(0,140));
   const showQt=pages.update(m,travel,combat,host.dataset.desktopPage||'auto',height,still);
   host.classList.toggle('qt',showQt);
   routePocket(showQt&&travel&&s.sys);
   if(showQt){setQuantum(m.quantum);measure('qt-fuel',m.resources?.qf)}
   const pin=host.dataset.pin;
   if(!demo)window.SLStories?.tick(m,{dock:nodes.map,role:crew?.station,still,travel,urgent,gunner,specialist,pin,k});
   window.StrikeBrief?.tick(nodes.map,m,!ship||urgent||gunner||specialist||travel||pin==='map',still);
    expanded.update(s,k,(!ship&&!GroundNav.previewVehicle(m))||urgent||gunner||specialist,pin==='map'&&!window.ShipAtlas?.visible?nodes.map:null,pages.unpinMap,m?.contract);
   if(pin==='quantum')set('mode','量子导航 / QNAV');
   if(pin==='cruise')set('mode','巡航 / NAV');
   if(arrived&&!local){
    if(k==='drak'&&!scene)nodes.orbits.firstElementChild?.animate?.([{clipPath:'inset(0 0 93% 0)',opacity:.66},{clipPath:'inset(0)',opacity:1}],{duration:470,easing:'cubic-bezier(.2,.7,.23,1)'});
    else SectorChart.unfoldMini(nodes.orbits,k,0,k==='drak'?520:k==='orig'?1700:k==='gama'?1550:1380);
   }
   damageFeedback(m,ship,faces,still,travel);
   service(m?.location?.service,ship);
   ports.update(m,travel,combat);
   cash.update(m,combat||!ship||urgent||gunner||specialist,!!ship&&!urgent&&!gunner&&!specialist);
   if(!['home','work'].includes(host.dataset.page))set('mode',({flight:'飞行 / FLT',combat:'战斗 / SCM',cargo:'货运 / CARGO',work:'作业 / OPS'})[host.dataset.page]||mode);
   const netHint=Utility.netHint(m);
   const z=m?.context?.armistice;
   set('zone',z===true?'禁火区内 / ARMISTICE':z===false?'禁火区外 / OUTSIDE':'');
   nodes.zone.dataset.inside=String(z===true);
   set('land',m?.context?.landedKnown?(m.flags.landed?'已着陆 / LANDED':'飞行中 / IN FLIGHT'):'');
   groundPanel?.update(input,stale,still);
   set('status',demo?'演示 / DEMO':stale||!m?'等待游戏遥测 / NO SIGNAL':!ship?'请进入飞船驾驶座 / AWAITING PILOT':netHint||'遥测在线 / TELEMETRY LIVE');
  }
  // A read-only display entry point. Use the same local view models as the
  // controls; never dispatch input events, press a game control or change pins.
  const localViews=new Set(['map.open','map.place','map.close','view.back','qt.toggle','qt.time','qt.distance',
   'ship.open','cargo.open','medical.open','medical.range','armory.open','deck.level','deck.name','deck.up','deck.down','deck.next','deck.previous',
   'walk.open','walk.place','engineering.open','contract.open','gunner.open']);
  const displayed=q=>[...document.querySelectorAll(q)].some(el=>!el.closest('[hidden]')&&el.getClientRects().length);
  function navigationBlocked(preview=false,replay=false,tour=false){
   const x=last?.context,q=last?.quantum;
   return demo||document.hidden||!host.isConnected||x?.menuOpen||
    !!window.mobileMode?.demo||!replay&&(!!window.SLMissionFilm?.current||!!window.StrikeBrief?.current)||
    !tour&&!!window.CommandTour?.state?.()?.active||typeof ShipBoot!=='undefined'&&ShipBoot.presenting||
    FlightStatus.combat(last)||['COMBAT','MISSILE','TURRET'].includes(x?.op)||x?.role==='GUNNER'||
    Number.isFinite(last?.defense?.hull)&&last.defense.hull<=10||
    Object.values(x?.lamps||{}).some(v=>/^(MINOR|MAJOR)_(ON|FLASHING)$/.test(v))||
    q?.state==='TRAVELING'&&Number.isFinite(q.etaSeconds)&&q.etaSeconds<=3||
    document.activeElement?.matches('textarea,input,select,[contenteditable=true]')||
    displayed('dialog[open]:not(.sl-field)'+(replay?':not(.sl-mission-film)':'')+',[role=alertdialog],[role=dialog]:not(.map-detail,.sl-atlas,.sl-maint,.sl-walk-monitor,.job-detail,.mission-panel),.emergency-warning,.sl-hull-perimeter,.seat-transfer,.sl-fire')||!preview&&displayed('.sl-crew-console')
  }
  function voiceView(id,value,fromDeck=false){
   if(!localViews.has(id))return 'unavailable';
   if(id==='deck.level'){
    if(!(typeof value==='string'||Number.isSafeInteger(value))||!/^(?:0|-?(?:[1-9]|1[0-9]|20))$/.test(String(value)))return 'unavailable';
    value=Number(value)
   }
   if(id==='deck.name'){
    if(typeof value!=='string'||!value.trim()||value.length>100)return 'unavailable';
    value=value.trim().toLowerCase()
   }
   if(!last||last.source!=='live'||last.context?.game!=='IN_GAME')return 'unavailable';
   if(id==='gunner.open'&&CrewStation.role(last)==='gunner'&&displayed('.sl-fire'))return 'unchanged';
   const preview=crew?.previewGuns&&!window.ShipAtlas?.visible&&(id==='gunner.open'||id==='view.back');
   if(navigationBlocked(preview))return 'blocked';
   if(preview)return crew.preview(id);
   const atlas=window.ShipAtlas,walk=feet.visible;
   if(displayed('dialog.sl-field[open]'))return window.FieldAtlas?.voice?.(id,value)||'blocked';
   const popup=[...document.querySelectorAll('.sl-maint,.sl-walk-monitor,.job-detail,.mission-panel')].find(el=>el.matches('.util-popup')&&!el.closest('[hidden]')&&el.getClientRects().length);
   if(popup){
    if(id==='view.back'){
     if([...popup.querySelectorAll('input,textarea')].some(n=>n.value))return 'blocked';
     return (walk?feet:pages).voice(id,value)
    }
    if(id==='contract.open'&&popup.matches('.job-detail,.mission-panel')||id==='engineering.open'&&popup.matches('.sl-maint,.sl-walk-monitor'))return 'unchanged';
    return 'blocked'
   }
   if(atlas?.visible)return id==='view.back'||id==='walk.open'||/^(deck|ship|cargo|medical|armory)\./.test(id)?
    atlas.voice(id,last.ship,last.location?.map,value):'blocked';
   if(walk)return feet.voice(id,value);
   if(!last.ship||!last.flags?.hasVehicle||host.hidden||host.inert||!host.getClientRects().length)return 'unavailable';
   if(last.context.role!=='PILOT')return 'blocked';
   if(fromDeck&&id==='view.back'&&!expanded.visible)return pages.backToFlight();
   const deckSheet=fromDeck&&['ship.open','cargo.open','armory.open','medical.open','medical.range'].includes(id);
   if(host.dataset.page==='work'&&!deckSheet)return 'blocked';
   if(expanded.visible&&deckSheet){
    if(!expanded.maySwitch())return 'blocked';
    // Resolve the ship and the requested data first. A ship without freight
    // data stays on the map. A pinned map returns after closing the atlas.
    const result=atlas?.voice?.(id,last.ship,last.location?.map,value)||'unavailable';
    if(result==='opened')expanded.close(true);
    return result
   }
   if(id.startsWith('map.')||expanded.visible&&id==='view.back'){
    if(host.dataset.pin==='map'&&id!=='map.open'&&!fromDeck)return 'blocked';
    return expanded.voice(id,value,routeSlot.hidden?nodes.map:routeSlot,fromDeck)
   }
   if(expanded.visible)return 'blocked';
   if(id==='contract.open'||id==='engineering.open')return pages.voice(id);
   if(id==='gunner.open')return crew?.preview(id)||'unavailable';
   if(id==='view.back')return 'unchanged';
   if(id.startsWith('qt.')){
    const q=last.quantum;
    if(q?.state!=='TRAVELING'||nodes.qswitch.disabled||!nodes.qswitch.getClientRects().length)return 'unavailable';
    const target=id==='qt.toggle'?(which==='time'?'distance':'time'):id.slice(3);
    if(!Number.isFinite(target==='time'?q.etaSeconds:q.remainingM))return 'unavailable';
    if(which===target)return 'unchanged';
    quantumUnits(target);return 'opened'
   }
   return atlas?.voice?.(id,last.ship,last.location?.map,value)||'unavailable'
  }
  function canPresent(id){
   const tour=id==='tour.play'
   const realCaptain=!!last&&(tour||id==='film.play')&&crew?.station==='captain'&&CrewStation.role(last)==='captain'
   return !!last&&last.source==='live'&&last.context?.game==='IN_GAME'&&
    !navigationBlocked(realCaptain,id==='film.play',tour)&&!window.ShipAtlas?.visible&&!expanded.visible&&
    !displayed('dialog[open]:not(.sl-mission-film),.util-popup,.map-detail,.sl-field')
  }
  window.SLVoiceViews=Object.freeze({open:voiceView,canPresent});
  return {update,feet};
 }
 return {mount,code,logo,brands,unmarked,shipName,shortNames,labelChoices,roleInfo,shipSummary,industrial,motion};
})();
