// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// Star Latitude. Draw schematic fittings from station and deck facts. No traced hull art.
const SLDeckPlans=(()=>{
 const D=DeckSurface.primitives, {path,rect,circle,many,square,bed,icon,xy,t,pallet,panel}=D;
 const cap=(n,a,b)=>Math.min(b,Math.max(a,n));
 const extras=typeof SLCabinBriefs!=='undefined'?SLCabinBriefs:require('./cabin-briefs.js');
 const data={...SLDeckPoints,...extras.catalog};
 for(const id of ['ironclad','ironcladassault']){
  const ref=data[id];
  if(ref?.levels?.length===4){
   const levels=ref.levels.slice();
   levels[3]=['船长舱/Captain',levels[3][1]];
   levels.push(['观景位/Lookout',[]]);
   data[id]={...ref,levels};
  }
 }
 for(const [edition,hull]of Object.entries(extras.equivalents)){
  const source=data[hull];if(source)data[edition]={...source,shared:hull}
 }
 const defaults={perseus:1,polaris:3,idrism:5,idrisp:5,ironclad:0,ironcladassault:0,hullc:0,railen:1,tyilui:1,tiburon:1,hermes:0};
 const words={...extras.moreTerms,
  aft:'尾门/Aft door/exit/exit/85',air:'维生/Life support/mech/engine/17',arms:'军械库/Armory/arm/chamber/57',atc:'飞行管制/Flight control/helm/control/72',
  bay:'机库/Hangar/base/hangar/86',baydoor:'机库门/Bay door/exit/exit/81',bomb:'炸弹舱/Bomb bay/arm/chamber/68',bridge:'舰桥/Bridge/helm/helm/99',brief:'简报室/Briefing/base/chamber/69',
  brig:'拘留舱/Brig/arm/chamber/68',bunk:'铺位/Bunk/bed/hab/24',capt:'船长室/Captain/bed/hab/85',console:'工程终端/Terminal/mech/chamber/18',
  cool:'冷却器/Cooler/mech/engine/13',copilot:'副驾驶 · 上遥控/Copilot · upper/amber/control/92',
  dock:'对接口/Docking/exit/dock/95',drive:'量子引擎/Quantum/mech/engine/29',drone:'无人机区/Drones/mech/engine/63',eng:'工程舱/Engineering/mech/engine/87',
  entry:'登舰梯/Entry lift/exit/lift/91',exit:'舱门/Exit/exit/exit/76',fore:'前门/Bow door/exit/exit/81',freight:'货梯/Freight lift/bay/lift/93',
  garage:'车辆舱/Garage/base/hangar/94',grid:'货格/Cargo grid/bay/cargo/42',gunLift:'炮塔升降梯/Turret lift/amber/control/77',hab:'船员舱/Crew/bed/hab/80',
  hatch:'货舱门/Cargo door/exit/exit/81',hold:'货仓/Cargo hold/bay/cargo/90',hospital:'医疗床/Med bed/med/med/58',ladder:'爬梯/Ladder/lift/ladder/40',
  lift:'电梯/Lift/lift/lift/62',lock:'气闸/Airlock/exit/dock/76',locker:'储物间/Storage/base/chamber/35',lounge:'休息区/Lounge/base/mess/67',
  mDown:'下炮位/Lower turret/amber/control/99',mUp:'上炮位/Upper turret/amber/control/99',med:'医疗区/Med bay/med/med/95',medP:'左舷医疗舱/Port bay/med/med/98',
  medS:'右舷医疗舱/Starboard bay/med/med/98',mess:'餐厅/Mess/base/mess/79',missile:'导弹舱/Missiles/arm/chamber/65',nav:'制图室/Cartography/helm/chamber/70',
  ops:'指挥室/Operations/helm/helm/83',over:'货仓上层/Upper hold/base/hangar/80',pass:'通道/Passage/base/stairs/10',pilot:'驾驶舱/Cockpit/helm/helm/98',
  pod:'逃生舱/Escape pod/exit/exit/42',power:'发电机/Power plant/mech/engine/19',rack:'武器架/Gun rack/arm/chamber/16',ramp:'坡道/Ramp/exit/exit/96',
  ready:'整备室/Ready room/arm/chamber/69',scan:'扫描台/Scanner/mech/chamber/49',seatG:'炮手 · 下遥控/Gunner · lower/amber/control/91',shield:'护盾发生器/Shield/mech/engine/16',
  spindle:'货架中轴/Spindle/mech/cargo/76',stairs:'楼梯/Stairs/lift/stairs/59',station:'炮控席/Gunner/amber/control/82',supply:'医疗补给/Med supply/med/cargo/55',
  t2c:'T2 · 单床/T2 · 1 BED/med/med/98',t2w:'T2 · 四床/T2 · 4 BEDS/med/med/98',t3w:'T3 · 四床/T3 · 4 BEDS/med/med/98',
  tender:'小艇舱/Tender bay/base/hangar/91',torp:'鱼雷舱/Torpedoes/arm/chamber/80',tow:'牵引台/Tractor/mech/chamber/63',
  turret:'炮塔位/Turret/amber/control/91',wc:'卫生间/WC/base/chamber/18',work:'维修区/Workshop/mech/engine/88',
  external:'外挂货架/Outer racks/bay/cargo/84',upperPad:'外部停机坪/Flight deck/base/hangar/84',podship:'指挥舱/Command pod/helm/helm/92',
  landing:'起降区/Landing deck/base/hangar/88',seat:'座舱/Flight seat/helm/helm/97',canopy:'座舱盖/Canopy/exit/exit/76',
  rear:'后舱/Rear cabin/base/chamber/56',craft:'制造台/Fabrication/mech/chamber/62',hospital1:'T1 医疗床/T1 MED/med/med/94',
  hospital2:'T2 医疗床/T2 MED/med/med/94',hospital3:'T3 医疗床/T3 MED/med/med/94'
 };
 const groups={
  mech:'systems',arm:'arms',bay:'stores',bed:'bunks',med:'med',exit:'exits',amber:'guns',lift:'exits',helm:'helm',base:'neutral'
 };
 const kinds={freight:'stores exits',hatch:'stores exits',gunLift:'exits guns',garage:'bays',bay:'bays',tender:'bays',upperPad:'bays',landing:'bays',baydoor:'exits bays',supply:'med',over:'neutral'};
 const terms=Object.fromEntries(Object.entries(words).map(([k,v])=>{
   const [zh,en,cls,sym,r]=v.split('/');return [k,{zh,en,cls,sym,rank:+r,tags:kinds[k]||groups[cls]}]
 }));
 // Fore and aft taper, shoulder, wing roots and engine guards for each schematic family.
 const sections={...extras.shapes,
  perseus:[[0,9],[32,18],[135,49],[189,61],[203,85],[351,112],[443,156],[498,153],[585,180],[730,195],[747,220],[827,223],[872,208],[885,177],[977,177],[996,158],[996,105],[916,93],[911,64],[982,60],[1000,42]],
  polaris:[[0,20],[48,42],[117,51],[159,84],[250,88],[311,116],[365,130],[440,170],[517,164],[565,195],[748,230],[833,213],[888,178],[968,176],[1000,147],[980,106],[916,92],[926,59],[990,55],[995,29]],
  idris:[[0,32],[26,67],[113,77],[155,102],[249,118],[299,149],[395,149],[446,177],[479,210],[668,224],[721,201],[772,226],[882,224],[916,188],[944,180],[977,150],[982,90],[906,75],[912,58],[990,55],[1000,29]],
  ironclad:[[0,99],[30,150],[58,183],[174,183],[221,203],[655,203],[734,220],[882,220],[902,211],[961,209],[996,175],[996,90],[953,73],[951,48],[976,38]],
  apollo:[[0,23],[69,46],[180,63],[236,92],[315,96],[415,130],[509,164],[588,185],[623,220],[752,217],[796,193],[864,192],[907,141],[984,123],[1000,91],[890,66],[970,49],[1000,13]],
  railen:[[0,18],[53,68],[167,94],[214,154],[405,226],[704,232],[813,173],[701,135],[893,98],[960,49],[1000,28]],
  hull:[[0,18],[41,54],[102,78],[196,94],[292,85],[333,54],[356,44],[770,40],[816,84],[911,96],[978,77],[1000,53],[1000,24]],
  herc:[[0,41],[110,86],[255,105],[448,167],[527,198],[705,227],[723,196],[639,143],[845,126],[946,99],[1000,59],[970,28]],
  round:[[0,21],[48,57],[177,88],[266,132],[453,170],[604,170],[790,140],[858,148],[912,115],[993,66],[1000,24]],
  box:[[0,55],[66,96],[173,118],[288,124],[358,155],[679,155],[712,139],[771,162],[931,162],[997,115],[1000,64],[984,44]],
  sweep:[[0,20],[59,55],[147,60],[270,87],[446,103],[683,183],[887,208],[909,160],[815,117],[879,105],[985,98],[1000,63],[963,29]]
 };
 function family(id,code){
  if(extras.shell[id])return extras.shell[id];
  if(/^(perseus|polaris|idris|ironclad|apollo|railen|hull)/.test(id))return id.match(/^(perseus|polaris|idris|ironclad|apollo|railen|hull)/)[1];
  return id==='tyilui'?'railen':/hercules/.test(id)?'herc':code==='orig'?'round':['misc','drak','argo','cnou'].includes(code)?'box':'sweep'
 }
 const outline=(name,x,y)=>{
  const points=sections[name]||sections.sweep;
  return 'M'+points.concat(points.slice().reverse().map(([u,v])=>[u,-v])).map(([u,v])=>x(u)+' '+y(v)).join('L')+'Z'
 };
 const textHint={
  perseus:['从主甲板舰艏进上炮塔，货运层舰艉进下炮塔。两座遥控炮由舰桥分控。','Upper access is forward on Main. Lower access is aft on Cargo. Remote controls are on the bridge.'],
  polaris:['货仓两舷设坡道，货梯通往机库。医疗区在机库左舷，拘留舱在右舷。','Side ramps reach cargo. Lifts connect to the hangar, with medical to port and the brig to starboard.'],
  idrism:['主甲板前部是医疗区，后部是货仓。飞行甲板两侧另有货格。','Main has a forward sickbay and an aft hold. Additional grids line the flight deck.'],
  idrisp:['主甲板有前后两处货仓。医疗区在前仓前方，飞行甲板两侧另有货格。','Two holds on Main. Medical is forward of the first hold. Additional grids line the flight deck.'],
  ironclad:['前坡道连通主货仓，货舱上盖可开启。对接口与上层生活区分开标注。','Bow ramp to main hold. The hold opens above. See the docking and crew levels separately.'],
  ironcladassault:['前坡道进入车辆舱。维修工位在舱后，车辆区与固定货格分开显示。','Bow ramp to vehicle bay. Workshop aft. Fixed cargo grids are highlighted separately.'],
  hullb:['船员舱在前段，货格在中后部外侧。俯视时重叠的货格按货架合并显示。','Living spaces forward. External cargo racks aft. Grids at the same station are grouped.'],
  hullc:['前段为驾驶与生活区。中央伸缩轴连接后气闸，货架均在舱外。','Forward cockpit and crew spaces. The spindle connects the aft lock. Freight is external.'],
  railen:['前部升降梯通向生活层。炮位在生活层两舷，舰桥层后端是对接口。','Entry lift to Main. Turrets flank the living deck. See Bridge for the aft lock.'],
  tiburon:['仅标资料可定位的出入口和设备。没有完整舱壁图。','Access points and equipment only. The complete bulkhead plan is unconfirmed.'],
  apollo:['两侧病房单独选装。选择每侧等级后，点病房查看再生范围。','Select each ward separately. Tap a configured ward for its regeneration range.']
 };
 const isArea=q=>!!q[3];
 const dist=(a,b)=>Math.hypot(a[1]-b[1],a[2]-b[2]);
 const roomArea=a=>(a[3]||0)*(a[4]||0);
 const contains=(a,b)=>Math.abs(b[1]-a[1])<=a[3]/2&&Math.abs(b[2]-a[2])<=a[4]/2;
 const cross=(a,b)=>Math.max(0,Math.min(a[1]+a[3]/2,b[1]+b[3]/2)-Math.max(a[1]-a[3]/2,b[1]-b[3]/2))*Math.max(0,Math.min(a[2]+a[4]/2,b[2]+b[4]/2)-Math.max(a[2]-a[4]/2,b[2]-b[4]/2));
 function arrange(entries,m,ix){
  const source=entries.map(a=>a.slice());
  if(ix===0&&m.base==='hullc'){
   for(const sign of [1,-1])for(const x of [414,526,638])source.push(['external',x,sign*89,85,62])
  }
  if(ix===1&&m.base==='railen'){
   for(const sign of [1,-1])source.push(['external',652,sign*301,215,68])
  }
  if(ix===0&&m.base==='hullb'){
   for(const sign of [1,-1])source.push(['external',726,sign*96,156,88])
  }
  const rooms=[],points=[],pass=[];
  const replace=(what,...withList)=>{
   for(let j=source.length-1;j>=0;j--)if(what(source[j]))source.splice(j,1);
   source.push(...withList)
  };
  if(m.base==='hammerhead'){
    for(const a of source){
     if(a[0]==='turret'&&Math.abs(a[2])<128&&a[1]<858)a[0]='pass'
    }
  }
  if(m.base==='idrism'&&ix===5){
    for(const a of source)if(a[0]==='turret'&&a[1]>890)a[0]='missile'
  }
  if(m.base.startsWith('ironclad')&&ix===1){
   replace(v=>v[0]==='turret',['turret',82,-102,34,34]);
   if(m.base==='ironcladassault')source.push(['turret',82,102,34,34])
  }
  if(m.base==='starlancertac'&&ix===0){
   replace(v=>v[0]==='turret',['turret',406,-29,42,41],['turret',406,29,42,41])
  }

  for(const x of source.sort((a,b)=>roomArea(b)-roomArea(a))){
   const k=x[0];
   if(k==='pass'){pass.push(x);continue}
   if(k==='turret'&&['railen','tyilui'].includes(m.base)&&Math.abs(x[2])<300)continue;
   if(!terms[k])continue;
   if(!isArea(x)){points.push(x);continue}
   // A logical room may straddle several acoustic volumes.
   const peer=rooms.find(a=>a[0]===k&&cross(a,x)>roomArea(x)*.72);
   if(peer||k==='bay'&&roomArea(x)<250&&rooms.some(a=>a[0]==='bay'))continue;
   if(rooms.some(a=>a[0]==='bay'&&k==='bay'&&contains(a,x)))continue;
   if(['hab','bridge','lock','capt'].includes(k)&&rooms.some(a=>a[0]===k&&dist(a,x)<16))continue;
   if(k==='turret'&&rooms.some(a=>a[0]===k&&dist(a,x)<29))continue;
   rooms.push(x)
  }
  const filtered=[];
  for(const x of points){
   const k=x[0];
   if(k==='grid'&&m.base==='hullb')continue;
   const near=['dock','lift','ladder','pod','wc','lock','baydoor','entry','hatch'].includes(k)?24:k==='grid'?10:5;
   const prev=filtered.find(y=>y[0]===k&&dist(x,y)<near);
   if(prev){prev.amount=(prev.amount||1)+1;continue}
   if(rooms.some(a=>a[0]===k&&dist(x,a)<(k==='dock'?48:near)))continue;
   filtered.push(x)
  }
  return {rooms,points:filtered,pass}
 }
 function shape(k,x,y,w,h){
  const r=Math.max(3,Math.min(w,h)*.46);
  if(['turret','mUp','mDown','station','copilot','seatG','gunLift'].includes(k))
   return 'M'+x+' '+(y-r)+'a'+r+' '+r+' 0 1 1 0 '+(2*r)+'a'+r+' '+r+' 0 1 1 0 -'+(2*r)+'Z';
  if(['bridge','pilot'].includes(k))return 'M'+(x-w*.5)+' '+(y-h*.23)+'l'+(w*.22)+' -'+(h*.27)+'h'+(w*.78)+'v'+h+'h-'+(w*.78)+'l-'+(w*.22)+' -'+(h*.27)+'Z';
  return square(x-w/2,y-h/2,w,h,Math.min(10,Math.min(w,h)*.19));
 }
 // Repeated graphical marks are schematic texture, never an inferred grid count.
 function fitting(k,x,y,w,h,sym,area){
  if(!area){
   if(k==='bunk')return '<g transform="'+xy(x,y)+' scale(.42) rotate(90)">'+bed(0,0,0,'mech')+'</g>';
   return icon(sym,x,y,Math.min(.72,w/33,h/33))
  }
  const g=Math.min(w,h),r=Math.min(18,g*.23);
  if(['bay','garage','tender','over','upperPad','landing'].includes(k)&&g>35){
   const a=w*.43,b=h*.41,c=Math.min(h*.16,w*.16);
   return '<g transform="'+xy(x,y)+'">'+circle(0,0,g*.3,'ds-parking')+
     path([1,-1].flatMap(i=>[1,-1].map(j=>'M'+(i*a)+' '+(j*b)+'h'+(-i*c)+'m'+(i*c)+' 0v'+(-j*c))).join(''),'ds-parking')+
     path('M-'+a+' 0H'+a,'ds-stitch')+'</g>'
  }
  if(['bunk','bunks','hospital1','hospital2','hospital3'].includes(k)){
   const color=k.startsWith('hospital')?'med':'mech';
   const scale=Math.min(w/45,h/30,2.4);
   return '<g transform="'+xy(x,y)+' scale('+scale+') rotate(90)">'+bed(0,0,0,color)+'</g>'
  }
  if(['seat','driver','driveSeat','pillion','jump'].includes(k)){
   const m=Math.min(1.3,w/47,h/52);
   return '<g transform="'+xy(x,y)+' scale('+m+')">'+rect(-13,-16,25,32,'ds-rack',7)+
    path('M-10 -19H11L17 -12V12L11 19H-10M9 -10V10','ds-wall')+'</g>'
  }
  if(['ramp','boarding','aft','exit','hatch'].includes(k)&&g>30){
   return many(4,i=>path('M'+(x-w*.32+w*.21*i)+' '+(y-h*.38)+'v'+(h*.76),'ds-stitch'))+
    icon(sym,x,y,Math.min(1.4,g/28))
  }
  if(k==='eng'&&g>=39){
   return '<g transform="'+xy(x,y)+'">'+circle(0,0,r,'ds-rotor')+circle(0,0,r*.56,'ds-wall')+
    many(6,i=>path('M0 -'+(r*.8)+'V-'+(r*1.29),'ds-plate','transform="rotate('+(i*60)+')"'))+'</g>'
  }
  if(k==='torp'&&g>29)return many(3,i=>rect(x-w*.39,y-h*.37+i*h*.26,w*.78,h*.18,'ds-rack',4));
  if(['hold','freight','external','grid'].includes(k))return path(square(x-w*.44,y-h*.42,w*.88,h*.84,1),'ds-lines');
  if(['med','medP','medS','hab','mess','capt','work','brig'].includes(k)&&g>32){
   const units=Math.min(5,Math.max(1,Math.floor(w/20))),tw=(w-12)/units;
   return many(units,i=>rect(x-w*.5+7+i*tw,y+h*.5-10,tw-2,6,'ds-rack',1))+
    path('M'+(x-w*.5+6)+' '+(y-h*.5+7)+'h'+(w-12),'ds-stitch')
  }
  if(k==='bridge'&&g>=24)return path('M'+(x-w*.15)+' '+(y-h*.38)+'L'+(x-w*.37)+' '+(y-h*.18)+'v'+(h*.36)+'l'+(w*.22)+' '+(h*.2),'ds-ticks');
  return icon(sym,x,y,Math.min(1.15,g/38))
 }
 const hullTable=new WeakMap();
 function fitHull(m,model){
  // Keep the same origin and beam when switching levels. Grow the local
  // shoulder where a compartment would otherwise protrude beyond our outline.
  const ref=m.refPlan;
  if(hullTable.has(ref))return hullTable.get(ref);
  const areas=ref.levels.flatMap(([,v],i)=>{
   const {rooms,points,pass}=arrange(v,m,i);
   return [...rooms,...points,...pass]
  });
  const maxY=Math.max(...areas.map(([,x,y,w,h])=>Math.abs(y)+(h||0)/2),74);
  const sy=Math.min(1.48,181/maxY);
  const span=cap(ref.w/485,.71,.99);
  const envelope=areas.map(([k,x,y,w,h])=>[x-(w||22)/2-9,x+(w||22)/2+9,Math.abs(y)*sy+Math.max((h||0)*sy/2,12)+9]);
  const left=Math.min(0,...envelope.map(a=>a[0])),right=Math.max(1000,...envelope.map(a=>a[1]));
  // The view from above may include a returning wing edge or thruster
  // notch. Use the outermost intersection, never sort zig-zag vertices into
  // an alternating edge profile.
  const pts=sections[model];
  const at=x=>{
   if(x<0)return pts[0][1]*span;
   if(x>=1000)return Math.max(12,pts.at(-1)[1]*span);
   let top=0;
   for(let i=1;i<pts.length;i++){
    const [a,u]=pts[i-1],[b,v]=pts[i];
    if(x<Math.min(a,b)||x>Math.max(a,b))continue;
    top=Math.max(top,a===b?Math.max(u,v):u+(v-u)*(x-a)/(b-a))
   }
   return Math.max(12,top*span)
  };
  const coords=[...new Set([left,right,...pts.map(a=>a[0]),...Array.from({length:41},(_,i)=>i*25)])].sort((a,b)=>a-b);
  const edge=coords.map((x,index)=>{
   const gapL=x-(coords[index-1]??x),gapR=(coords[index+1]??x)-x;
   const margin=Math.max(0,...envelope.map(([a,b,v])=>v-1.25*Math.max(0,a-x-gapR,x-b-gapL)));
   return [x,Math.ceil(Math.max(margin,at(x)))]
  });
  const result={sy,edge};hullTable.set(ref,result);return result
 }
 function frame(d,model,edge,X,sx){
  const flank=edge.map(([x,v])=>[X(x),v]);
  d.outline='M'+flank.concat(flank.slice().reverse().map(([a,b])=>[a,-b])).map(([a,b])=>a+' '+(256+b)).join('L')+'Z';
  const strakes=edge.filter(([x,h])=>x>55&&x<959&&h>35);
  const vents=Math.min(130,edge.find(([x])=>x>940)[1]-22);
  const strake='M'+strakes.map(([x,h])=>X(x)+' '+(274-h)).join('L');
  const one=(model==='hull'?'':path(strake,'ds-plate'))+
   (vents<44?'':path(square(X(830),256-vents,Math.round(130*sx),38,9),'ds-plate')+
     many(7,k=>path('M'+(X(874)+9*k)+' '+(264-vents)+'l11 19','ds-plate')))+
   edge.filter(([x,h])=>x>140&&x<900&&x%100===0&&h>95).map(([x,h])=>path('M'+X(x)+' '+(256-h)+'l12 18h20','ds-plate')).join('');
  d.geometry=path('M40 256H1160','ds-midline')+many(20,j=>path('M'+X(25+j*50)+' 251v10','ds-plate'))+
    one+'<g transform="translate(0 512) scale(1 -1)">'+one+'</g>'
 }
 function ironShell(){
  return 'M42 124L63 109H156L181 94H232L263 82H489L532 64H692L726 49H809L845 61H916L933 77H1068L1077 91H1133L1160 115V185L1130 198V218H1161V310H1130V330L1160 343V413L1133 437H1077L1068 451H933L916 467H845L809 479H726L692 464H532L489 446H263L232 434H181L156 419H63L42 404Z'
 }
 // Separate the drawing from the index. All five lift stops share one datum; the
 // forward opening and the two outer boarding ladders actually meet the skin.
 // Measurements are guide stations, not extracted art or a walkable navmesh.
 function guideTools(d){
  const {door}=D;
  const add=(id,k,poly,x,y,w,h,cn,en,rank,opts={})=>{
   const term=terms[k]||terms.pass;
   d.add(id,poly,x,y,cn||term.zh,(en||term.en).toUpperCase(),opts.sym||term.sym,opts.cls||term.cls);
   const r=d.rooms.at(-1);
   Object.assign(r,{kind:k,labelGroup:opts.group||k,rank:rank??term.rank,size:[w,h],isZone:!opts.pin,quantity:1,depth:Math.round((x-40)*1000/1120)});
   d.tags[id]=opts.tags??term.tags;
   d.pois[id]=[r.depth,Math.round(y-d.bh/2)];
   d.info[id]=opts.info||[r.zh+'　·　'+(x<430?'前段':x>780?'后段':'中段')+' / '+(Math.abs(y-d.bh/2)<14?'中线':y<d.bh/2?'右舷':'左舷'),r.en+' · '+(x<430?'Fore':x>780?'Aft':'Midship')+' / '+(Math.abs(y-d.bh/2)<14?'Centreline':y<d.bh/2?'Starboard':'Port')];
   return r;
  };
  const zone=(id,k,x,y,w,h,cn,en,rank,opts={})=>add(id,k,opts.path||square(x,y,w,h,Math.min(8,w*.18,h*.18)),x+w/2,y+h/2,w,h,cn,en,rank,opts);
  const mark=(id,k,x,y,w=32,h=32,cn,en,rank,opts={})=>{
   const r=zone(id,k,x-w/2,y-h/2,w,h,cn,en,rank,{...opts,pin:true});
   d.furniture+='<g class="ds-fixture '+r.cls+'">'+icon(r.symbol,x,y,Math.min(w,h)/32)+'</g>';
   return r
  };
  const portal=(x,y,v=true,w=19)=>{d.doors+=door(x,y,v,w)};
  const lane=(id,poly,x,y,cn,en,rank=85,opts={})=>add(id,'pass',poly,x,y,0,0,cn,en,rank,{cls:'passage',pin:true,group:id,tags:'corridor',...opts});
  const mesh=(x,y,w,h,cols,rows)=>{
   let p='';
   for(let j=1;j<cols;j++)p+='M'+(x+w*j/cols)+' '+y+'v'+h;
   for(let j=1;j<rows;j++)p+='M'+x+' '+(y+h*j/rows)+'h'+w;
   return path(p,'ds-load-net')+path('M'+(x+4)+' '+(y+15)+'v-11h14M'+(x+w-18)+' '+(y+4)+'h14v11M'+(x+4)+' '+(y+h-15)+'v11h14M'+(x+w-18)+' '+(y+h-4)+'h14v-11','ds-load-clamp')
  };
  return {add,zone,mark,portal,lane,mesh}
 }
 function ironcladDeck(m,i,d){
  const assault=m.base==='ironcladassault',Y=264;
  d.bh=528;d.guide='DRAK';d.isIron=true;
  const {add,zone,mark,portal,lane,mesh}=guideTools(d);
  // A common set of transverse bulkheads keeps the stair and shaft positions
  // stable when switching decks. In the plan, starboard is at the top.
  const mirror=s=>'<g transform="translate(0 528) scale(1 -1)">'+s+'</g>';
  d.outline=ironShell();
  const trim=path('M51 170V131L71 116H164L183 102H244L267 90H487L535 72H695L729 58H807L848 69H906L924 88H1052L1067 102H1127L1149 122V177L1117 190H979L943 166H890M156 115L182 163M208 102L222 128M304 91L324 120H443L465 91M723 65L744 92H803L822 64M900 91L926 113M950 192H1090V212H954M1139 227H1039L1000 247','ds-plate')+
   path('M510 103L547 82H697L680 104ZM939 110H1100L1118 126V164H970L939 143Z','ds-armor')+
   many(9,j=>path('M'+(966+14*j)+' 119l16 34','ds-plate'))+
   many(5,j=>path('M'+(301+38*j)+' 93v9h17','ds-plate'));
  d.geometry=trim+mirror(trim)+path('M22 264H1175','ds-midline')+
    many(23,j=>path('M'+(51+49*j)+' 256v16','ds-plate'));
  d.hints={
   stores:assault?['只高亮前段固定货网格。后段左右两处为车辆停泊位。','Only forward cargo grids. Aft parking pads are not grids.']:['前后两组固定货网格，左右各一排。','Port and starboard cargo grids, fore and aft.'],
   bays:['后段左、右两个车位通往维修作业区，不计为磁吸货格。','Two aft parking positions next to the workshop. No cargo snap grid here.'],
   exits:['薄荷绿为对外通道，淡紫色为舱内梯道。','External openings in mint, internal vertical access in violet.'],
   corridor:['青色标出本层通廊。双短线为通道门，不代表舱门实时开关。','Passages in cyan. Paired bars mark doorways, not their live state.'],
   bunks:['生活层为船员舱，上层为船长室。','Crew on the habitation deck. Owner’s room above.']
  };
  const shaft=()=>mark('lift_1','lift',722,411,38,35,i===4?'观景位':'主电梯',i===4?'Lookout':'Main lift',96,{info:['左舷主电梯依次连接主舱、对接层、生活层、船长舱与顶部观景位。','Port lift serves the main bay, docking, crew, captain and lookout stops.']});
  // Show the docked pod on the captain's deck only. Its entire footprint
  // clears the port skin at y=479. Reserve space below the fixed hull.
  function moduleAtCollar(){
   // CSG command_module, Bridge. Right-hand docking exit at station
   // 11.77 of 28.43, immediately abaft the flight deck. Ladder at 19.47.
   // Keep that longitudinal relationship in this schematic, not the old aft join.
   d.bh=722;
   const collar=773,span=310,x=Math.round(collar-span*11.77/28.43);
   const ladder=Math.round(x+span*19.47/28.43);
   lane('podGate','M757 426H789V523H757Z',collar,467,'指挥舱对接口','Pod collar',94,{tags:'corridor',info:['从主电梯旁穿过对接口，进入指挥舱中段。向舰艏是驾驶席，向舰尾是梯口。','From the lift, cross the collar to mid-pod. Cockpit forward, ladder aft.']});
   add('command','bridge','M'+x+' 564l16 -17 38 -13h35l15 -11h171l18 9v12h17v39h-17v13l-18 10H'+(x+104)+'l-15 -11h-35l-38 -13Z',x+152,563,span,83,'指挥舱','Command pod',105,{info:['指挥舱位于左舷外侧，对接口在驾驶室后方的右侧舷壁。','Outboard on the port side. The collar is on the starboard wall just aft of the cockpit.']});
   mark('cmLadder','ladder',ladder,581,30,31,'舱外梯','Pod ladder',74,{cls:'exit',tags:'exits'});
   d.furniture+=path('M658 564L673 552L697 544H727V585H697L673 577Z M748 530V549M748 579V599M913 529V599M830 530H897V542H830Z M890 556V591H901','ds-rail')+
    rect(697,548,15,12,'ds-rack',2)+rect(697,569,15,12,'ds-rack',2)+path('M773 411V546','ds-wayline');
   portal(collar,426,false,22);portal(collar,523,false,22);
  }
  const stairs=()=>{mark('stairs_1','stairs',772,364,51,36,'内楼梯','Stairs',72);d.furniture+=path('M752 380h40M752 349h40','ds-stitch')};
  const outboard=()=>{
   for(let j=0;j<2;j++){
    const port=!!j,side=port?'左舷':'右舷',suffix=port?'Port':'Stbd',mid=port?411:117,edge=port?464:64;
    const y=port?edge-22:edge+22;
    const tip=port?1:-1;
    lane('laneBoard'+j,square(564,mid-14,112,28,5)+' M570 '+(mid+14*tip)+'v'+(tip*17)+'h37v'+(-tip*17)+'Z',639,mid,side+'外廊',suffix+' gantry',46);
    mark('outLadder'+j,'ladder',589,y,38,44,side+'外梯',suffix+' access',103,{cls:'exit',group:port?'port-entry':'stbd-entry',tags:'exits',info:[side+'外梯接舷侧栈道，经侧门进入主层。与货舱内的四部爬梯分开。','External boarding ladder to the '+(port?'port':'starboard')+' catwalk and side entrance.']});
    d.furniture+=path('M565 '+edge+'h48M575 '+(y+tip*14)+'l14 '+(tip*6)+' 14 '+(-tip*6),'ds-threshold');
    portal(665,mid,true,23)
   }
  };
  const mainAccess=()=>{
   for(const port of [false,true]){
    const j=+port,base=port?1:-1;
    mark('forwardLift'+j,'lift',274,Y+base*78,31,34,port?'左升降梯':'右升降梯',port?'Port lift':'Stbd lift',57);
    for(let a=0;a<2;a++)mark('ladder_'+(a*2+j+1),'ladder',a?529:297,Y+base*113,22,23,'货舱爬梯','Hold ladder',41,{tags:'exits',info:['由货舱进入上方走道，不通船外。','Internal ladder from the hold to the upper catwalk.']})
   }
  };
  if(i===0){
   d.surface=path('M244 140H654L672 155V373L654 388H244L226 370V158Z','ds-cutaway')+
    path('M259 264H670M265 183H654M265 345H654','ds-midline');
   add('ramp_1','ramp','M42 176H218L242 195V333L218 352H42Z',128,Y,155,135,assault?'重型前坡道':'前坡道',assault?'Heavy ramp':'Bow ramp',101,{info:['从舰艏进入主甲板的车辆通道。','Bow loading ramp opens directly into the main hold.']});
   d.furniture+=path('M42 174V354M60 185V343M211 187V341M82 203H185M82 325H185','ds-rail')+
    many(5,j=>path('M'+(77+26*j)+' 220l10-9 10 9M'+(77+26*j)+' 308l10 9 10-9','ds-stitch'));
   const frontW=220,rearW=113;
   for(const port of [false,true]){
    const idx=+port,v=port?277:168,name=port?'左':'右',side=port?'Port':'Stbd';
    zone('grid_'+(idx+1),'grid',303,v,frontW,83,name+'前货格',side+' fore grid',84,{group:'grid'+idx});
    d.furniture+=mesh(303,v,frontW,83,9,4);
    if(assault){
     zone('vehicle'+idx,'garage',545,v-2,rearW,87,'车位 0'+(idx+1),'Parking 0'+(idx+1),96,{group:'parking'+idx,cls:'parking',tags:'bays',info:[name+'舷车位位于后段维修区前方，不属于货运网格。',side+' parking ahead of the workshop, without cargo snap points.']});
     d.furniture+=path('M552 '+(v+16)+'v-11h21M632 '+(v+5)+'h18v11M552 '+(v+67)+'v11h21M632 '+(v+78)+'h18v-11','ds-park-line')+many(2,l=>rect(572+40*l,v+8,22,6,'ds-wheel',2)+rect(572+40*l,v+68,22,6,'ds-wheel',2));
    }else{
     zone('grid_'+(idx+3),'grid',545,v,rearW,83,name+'后货格',side+' aft grid',88,{group:'rear'+idx});
     d.furniture+=mesh(545,v,rearW,83,5,4)
    }
   }
   lane('crossway','M665 103H707V143H694V377H706V425H665Z',682,264,'后横廊','Crossway',69);
   lane('foreAisle',square(242,252,423,24,2),398,264,'中央通道','Centre aisle',42);
   if(assault){
    zone('work_1','work',704,177,103,145,'维修区','Workshop',86,{tags:'systems',cls:'mech',info:['车辆维修作业区在车位后方。','Vehicle workshop aft of the parking pads.']});
    zone('kit_1','arms',710,104,86,56,'装备柜','Equipment',56);
    mark('turret_1','turret',857,279,49,42,'下炮位','Lower gun',78);
    d.furniture+=many(4,j=>rect(715+j*19,116,14,33,'ds-rack',2)+rect(714+j*22,296,18,12,'ds-rack',2));
   }else{
    zone('rear_1','rear',709,151,99,167,'后舱','Aft bay',78,{info:['后货格之后的横向舱段，连接工程舱与左舷梯间。','Behind the aft grids, linking engineering and port stairs.']});
    d.furniture+=many(5,j=>rect(718+16*j,165,11,21,'ds-rack',2))
   }
   lane('engLane','M808 236H837V279H808Z',822,258,'工程通道','Engineering link',30);
   zone('eng_1','eng',837,134,147,209,'工程舱','Engineering',89);
   d.furniture+=many(3,j=>panel(868+41*j,166)+panel(868+41*j,310));
   mainAccess();stairs();shaft();outboard();
   for(const v of [169,358])portal(242,v,true,20);
   portal(696,258);portal(837,258);portal(748,339,false);portal(721,391,false);
   d.summary=assault?['重型前坡道进入车辆舱。前段左右为货格，后段两处停车位接维修区。','Heavy bow ramp. Two forward grids, then two parking positions and a workshop.']:['前坡道直达主货仓。前后各有左右货格，两侧外梯经舷侧栈道进舱。','Bow ramp, port and starboard grids fore and aft. Boarding ladders lead to side doors.'];
  }else if(i===1){
   // Catwalks beside the open hold stay separate from the ramp on the deck below.
   d.surface=path(square(289,173,347,182,12),'ds-void')+path('M304 184L620 344M304 344L620 184','ds-plate');
   lane('sideHallS','M179 113H257L284 136H655L677 116H711V152L669 165H266L232 141H179Z',457,150,'右舷栈道','Stbd catwalk',82);
   lane('sideHallP','M179 415H257L284 392H655L677 412H711V376L669 363H266L232 387H179Z',457,378,'左舷栈道','Port catwalk',82);
   lane('rearHall','M691 137H744V206L789 225V275L755 293V404H689V374H722V272L756 254V242L711 220V164H691Z',736,240,'中央通廊','Central hall',81);
   lane('frontHall','M142 117H188V148H161V377H192V410H141Z',152,267,'前横廊','Forward passage',62);
   zone('roof','lock',596,80,62,53,'舱顶梯','Roof ladder',93,{tags:'exits',cls:'exit',info:['右舷栈道后段进入气闸，再经梯子上到船顶。','Aft on the starboard catwalk. The ladder inside the lock leads to the roof.']});
   mark('dock_1','dock',809,166,76,72,'右舷对接','Docking',98,{info:['右舷对接口在中央通廊一侧，与左舷指挥舱接口分开。','Starboard ship collar by the central hall. The command module connection is on the other side.']});
   d.furniture+=path('M791 130V86H828V130M783 87H836','ds-rail')+icon('ladder',627,107,.96);
   mark('ladder_5','ladder',745,169,28,32,'生活层梯','To crew',72);
   zone('aftMachinery','mech',823,224,149,111,'设备舱','Machinery',71,{cls:'mech',tags:'systems'});
   d.furniture+=many(3,j=>panel(853+44*j,250));
   for(let s=0;s<2;s++){
    const v=s?1:-1;
    mark('fLock'+s,'lock',221,264+v*135,48,34,'前气闸','Fore lock',42);
    mark('rLock'+s,'lock',683,264+v*123,36,33,'后气闸','Aft lock',43);
    for(const x of [194,248])portal(x,264+v*135,true,19);
    for(const x of [662,702])portal(x,264+v*123,true,19);
    d.furniture+=many(13,k=>path('M'+(292+26*k)+' '+(264+v*108)+'v'+v*8,'ds-stitch'))+
     path('M294 '+(264+v*114)+'H653','ds-wayline')
   }
   if(assault){
    zone('arms_1','arms',165,201,90,126,'军械库','Armory',93);
    d.furniture+=many(5,j=>rect(170+17*j,210,13,20,'ds-rack',2)+rect(170+17*j,299,13,20,'ds-rack',2));
    mark('turret_2','turret',105,369,43,45,'左炮位','Port gun',93)
   }else{
    zone('locker_1','locker',165,201,90,126,'保安货舱','Secure hold',93,{tags:'neutral',info:['位于舰艏，内部独立货格可用货运筛选查看。','Forward secure storage. Use Cargo to highlight its individual grids.']});
    for(const [j,dx,dy]of [[0,182,231],[1,182,264],[2,182,297],[3,238,231],[4,238,297]]){
     zone('secure'+j,'grid',dx-11,dy-12,22,24,'独立货格','Locker grid',25);
     d.furniture+=mesh(dx-11,dy-12,22,24,2,2)
    }
    mark('tow_1','tow',105,369,46,56,'牵引席','Tractor',76);
    d.hints.stores=['前方保安货舱有独立货格。主货仓在下一层。','Secure storage grids forward. Main hold below.']
   }
   mark('turret_1','turret',105,156,43,45,'右炮位','Stbd gun',93);
   mainAccess();stairs();shaft();
   for(const v of [205,323])portal(210,v,false);
   portal(770,166);portal(627,135,false);portal(722,393,false);portal(824,275);
   d.summary=assault?['前段为军械库，两条栈道通往后段中央通廊。右舷有舱顶梯和对接口。','Forward armory. Side catwalks meet the central passage aft. Roof access and docking to starboard.']:['两条栈道沿货仓两侧延伸，右舷后段是舱顶梯和对接口。','Twin catwalks beside the hold. Roof access and docking are aft on starboard.'];
  }else if(i===2){
   // Operations, ladder room, CM tunnel and habitation do not form one room.
   // The cross-passage links the offset side of the ops doorway to crew spaces.
   d.surface=path(square(246,143,339,241,16),'ds-void')+path('M264 155L571 371M264 371L571 155','ds-plate');
   add('ops_1','ops','M586 213L621 194H693L708 211V301L690 324H627L586 302Z',647,256,122,115,'指挥室','Operations',106);
   zone('hab_1','hab',797,209,132,83,'生活舱','Habitation',90,{tags:'neutral',info:['从船员舱走廊进入的公共生活区。','Shared habitation off the cabin passage.']});
   zone('crewBlock','bunk',782,139,137,43,'船员舱','Crew cabins',104,{group:'crew-hab',info:['舱门沿船员舱走廊排列。舱段表示所在区域，不按图标统计床数。','Cabins along the outboard corridor. Symbols indicate area, not berth count.']});
   // The crew passage and aft passage each terminate at a door, flush with
   // the end wall. Keep both rooms clear of the aft machinery hatching.
   for(const port of [false,true]){
    const cy=port?306:195;
    mark(port?'wc_2':'wc_1','wc',962,cy,42,36,'卫浴','WC',84,{
     group:port?'wcP':'wcS',tags:'wash',sym:'wc',info:port?['左舷后通廊直走到底，正前方入门。','Straight ahead at the end of the port passage.']:['右舷船员舱走廊直走到底，正前方入门。','Straight ahead at the end of the starboard passage.']});
    portal(941,cy,true,22)
   }
   d.hints.wash=['两间公用卫浴分别位于两条走廊正尽头，船长舱另有独立卫浴。','Both heads are straight ahead at the ends of the passages. The captain has a private head above.'];
   lane('opsHall','M708 198H740V293H768V323H704V293H714V226H708Z',726,264,'指挥室通廊','Ops passage',100);
   lane('crewHall','M708 182H941V208H768V293H740V198H708Z',854,195,'船员舱走廊','Crew passage',102);
   lane('ladderHall','M768 293H941V319H790V347H749V323H768Z',857,306,'后通廊','Aft passage',80);
   zone('dock_1','dock',704,323,36,70,'梯厅','Lift lobby',74,{tags:'corridor',cls:'passage',info:['主电梯在左舷，出梯直行进入横廊，上一层通指挥舱。','Go straight into the cross-passage. The pod is one stop up.']});
   mark('ladder_1','ladder',732,156,48,52,'梯间','Ladder room',76,{info:['由指挥室右后通道进梯间，可至下一层。','One deck down from the starboard side of operations.']});
   shaft();stairs();
   d.furniture+=path('M608 220L598 229V289L609 300M708 214H727V308H722V393M732 182V195H941M754 195V306H941M722 306H754M770 306V347','ds-wayline')+
    rect(624,222,61,12,'ds-rack',3)+rect(624,284,61,12,'ds-rack',3)+
    rect(836,224,50,10,'ds-rack',3)+rect(836,271,50,10,'ds-rack',3)+
    bed(805,161,90,'mech')+bed(893,161,90,'mech')+rect(821,215,12,30,'ds-rack',2)+
    path('M827 139V181M871 139V181','ds-wall')+icon('dock',722,365,.9);
   portal(708,214,true,20);portal(732,182,false,19);portal(722,323,false);portal(722,393,false);
   for(const x of [802,847,892])portal(x,182,false,16);
   portal(797,242);portal(859,292,false,21);portal(770,347,false,22);
   d.summary=['两条通廊直走到底各有一间卫浴。左舷主电梯上行一层到船长舱。','Both passages end at washrooms. Take the port lift one deck up for the captain’s cabin.'];
  }else if(i===3){
   // The upper stop opens aft, not into the CM collar below. The L-shaped
   // passage turns inboard and meets the door beside the private washroom.
   d.surface=path(square(578,181,356,160,14),'ds-ghost');
   lane('captHall','M741 396H816V311H849V426H741Z',832,359,'船长舱外廊','Captain’s passage',95);
   add('capt_1','capt','M727 237L735 229H862L870 237V303L862 311H778V279H744V290H727Z',807,254,143,82,'船长舱','Captain’s cabin',108,{info:['主电梯出门向舰尾，沿窄廊转向舰中，尽头进入船长舱。','Leave the lift toward the stern, turn inboard and follow the passage to the cabin.']});
   mark('wc_1','wc',761,295,34,32,'独立卫浴','Private WC',80,{tags:'wash',info:['由船长舱内进入。','Access from inside the captain’s cabin.']});
   shaft();moduleAtCollar();
   d.furniture+=bed(747,251,90,'mech')+rect(846,240,13,44,'ds-rack',2)+rect(778,237,48,9,'ds-rack',2)+
    path('M741 411H832V311M806 302H786V280','ds-wayline');
   portal(741,411,true,21);portal(832,311,false,21);portal(761,279,false,16);
   d.hints.wash=['船长舱内的独立卫浴。两间公用卫浴在下一层。','Private head in the cabin. Both crew washrooms are one deck below.'];
   d.summary=['主梯旁，向舰内沿窄廊进船长舱，向左舷经对接口进舰外指挥舱。','From the lift turn inboard for the cabin, or outboard through the port collar for the command pod.'];
  }else{
   // This is a stop in the same lift car, not another traversable floor.
   // The number of panes is unverified. Draw a continuous glazed rim only.
   shaft();
   d.furniture+=path('M699 432V399L708 389H736L745 399V432Z','ds-threshold')+
    path('M699 398L646 340M745 398L798 340M699 432L650 450M745 432L793 450','ds-stitch');
   d.summary=['主电梯最上端为观景位，停留在原梯厢内。下一层通往船长舱。','Top stop. View from inside the lift car. The captain’s cabin is one stop down.'];
   d.info.lift_1=d.summary;
   d.hints.corridor=d.summary;
  }
  return d
 }
 function layout(m,i){
  const deck=m.refPlan, [label,raw]=deck.levels[i],d=D.sheet(),id=m.base;
  const {rooms,points,pass}=arrange(raw,m,i);
  d.bw=1200;d.bh=512;d.catalog=true;d.overview=deck.kind;d.shared=deck.shared;d.surfaceVehicle=m.ship.kind==='surface';d.info={};d.pois={};d.medics={};
  if(id==='ironclad'||id==='ironcladassault')return ironcladDeck(m,i,d);
  const model=family(id,m.ship.code);
  const {sy,edge}=fitHull(m,model),sx=1.075;
  const X=n=>Math.round(61+n*sx),Y=n=>Math.round(256+n*sy);
  frame(d,model,edge,X,sx);
  for(const [,x,y,w,h] of pass){
   const u=X(x),v=Y(y),a=Math.max(9,w*sx),b=Math.max(8,h*sy);
   d.surface+=path(square(u-a*.5,v-b*.5,a,b,Math.min(7,a*.22,b*.22)),'ds-walkable')
  }
  const used=new Map();
  for(const item of [...rooms,...points]){
   const [k,xx,yy,ww,hh]=item,term=terms[k];
   const n=(used.get(k)||0)+1;used.set(k,n);
   const key=k+'_'+n;
   const x=X(xx),y=Y(yy),spot=term.rank>=72?25:k==='grid'?20:16;
   const w=ww?Math.max(spot*.83,ww*sx-3):spot,h=hh?Math.max(spot*.83,hh*sy-3):spot;
   const area=!!ww;
   const lead=term.rank+(!area?-3:0);
   const en=term.en.toUpperCase(),zh=term.zh;
   d.add(key,shape(k,x,y,w,h),x,y,zh,en,term.sym,term.cls);
   const q=d.rooms.at(-1);
   q.kind=k;q.isZone=area;q.rank=lead;q.size=[w,h];q.depth=xx;
   q.quantity=item.amount||1;
   q.clutter=term.rank<36||k==='stairs'&&rooms.length>26||k==='ladder'&&rooms.length>14;
   if(k==='bunk')q.clutter=false;
   if(k==='stairs'&&rooms.length>26)q.rank=34;
   if(k==='dock'||k==='turret'||k==='gunLift'){
    if(Math.abs(yy)>=38){q.zh=(yy>0?'左舷':'右舷')+(k==='dock'?'对接':k==='turret'?'炮位':'炮塔梯');
     q.en=(yy>0?'PORT':'STBD')+' '+(k==='dock'?'DOCK':k==='turret'?'GUN':'GUN LIFT')}
   }
   d.tags[key]=term.tags;
   d.pois[key]=[xx,yy];
   if(/^med[PS]$/.test(k)){
    const tier=m.beds[k==='medP'?'medPort':'medStar']?.[0]?.[0];
    if(tier){q.zh+=' T'+tier;q.en='T'+tier+' × '+tier;d.medics[key]=tier}
    else d.info[key]=['在上方的左、右舱选择医疗床等级。','Choose the tier in the port and starboard selectors.']
   }
   if(/^t[23][cw]$|^hospital[123]$/.test(k))d.medics[key]=Number(k.match(/\d/)[0]);
   if(k==='hospital'&&m.areas.length===1){
    const tier=m.areas[0].tier;d.medics[key]=tier;q.zh+=' T'+tier;q.en='T'+tier+' BED'
   }
   if(k==='med'&&m.areas.length===1)d.medics[key]=m.areas[0].tier;
   if(['lift','stairs','ladder','gunLift','freight'].includes(k)){
    const nearby=deck.levels.flatMap(([floor,all],j)=>j!==i&&all.some(x=>['lift','gunLift','ladder','freight','stairs'].includes(x[0])&&dist(x,item)<16)?[floor.split('/')]:[]);
    if(nearby.length)d.info[key]=['同一位置另有标记 · '+nearby.map(a=>a[0]).join('、'),'Also marked at this station · '+nearby.map(a=>a[1]).join(' / ')]
   }
   if(!d.info[key]){
    const fore=xx<345?['前段','Fore']:xx>655?['后段','Aft']:['中段','Midship'];
    const side=Math.abs(yy)<12?['中线','Centreline']:yy>0?['左舷','Port']:['右舷','Starboard'];
    if(d.overview){
     const type=d.overview==='seat'?['座舱位置','Cockpit']:d.surfaceVehicle?['设备位置','Equipment']:['功能分区','Zone'];
     d.info[key]=[label.split('/')[0]+'　·　'+type[0]+'示意',label.split('/')[1]+' · '+type[1]+' diagram'];
     if(k==='turret'&&m.base==='liberator')d.info[key]=['D03 右舷双联装炮塔','D03 manned starboard turret'];
   }else d.info[key]=[label.split('/')[0]+'　·　'+fore[0]+' / '+side[0],label.split('/')[1]+' · '+fore[1]+' / '+side[1]]
   }
   d.furniture+='<g class="ds-fixture '+term.cls+(q.clutter?' dr-dot':'')+'">'+fitting(k,x,y,w,h,term.sym,area)+'</g>'
  }
  d.summary=deck.note||textHint[id]||textHint[model]||[label.split('/')[0]+' · 点击舱位查看方位，缩放查看标记。','Tap a compartment for its orientation or zoom for details.'];
  d.hints={stores:['只高亮有货运功能的舱位和货格。重合货格合并示意。','Cargo areas and grids. Coincident markers are grouped.'],
   guns:['点击炮位核对内外位置和武备。','Select a gun station to inspect the mount and loadout.'],
   exits:['绿松石色标出舱口，淡紫色标垂直通道。通行前确认气压。','Green marks exits, violet marks vertical access. Check pressure before opening.']};
  return d
 }
 function adapt(m){
  const id=m.base;
  const ref=data[id]||data[m.ship.id];
  if(!ref)return m;
  m.refPlan=ref;m.open=defaults[id]??ref.first??ref.levels.length-1;
  m.decks=ref.levels.map(([lbl],i)=>{const [zh,en]=lbl.split('/');return {zh,en,columns:[[id+'_'+i]],kind:'survey'}});
  return m
 }
 return {adapt,layout,terms,data,family,outline,ironShell};
})();
if(typeof module!=='undefined')module.exports=SLDeckPlans;
