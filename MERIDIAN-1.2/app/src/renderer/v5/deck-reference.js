// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
// Star Latitude. Draw schematic fittings from station and deck facts. No traced hull art.
const SLDeckPlans=(()=>{
 const D=DeckSurface.primitives, {path,rect,circle,many,square,bed,icon,xy,t,pallet}=D;
 const cap=(n,a,b)=>Math.min(b,Math.max(a,n));
 const extras=typeof SLCabinBriefs!=='undefined'?SLCabinBriefs:require('./cabin-briefs.js');
 const data={...SLDeckPoints,...extras.catalog};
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
 function layout(m,i){
  const deck=m.refPlan, [label,raw]=deck.levels[i],d=D.sheet(),id=m.base;
  const {rooms,points,pass}=arrange(raw,m,i);
  d.bw=1200;d.bh=512;d.catalog=true;d.overview=deck.kind;d.shared=deck.shared;d.surfaceVehicle=m.ship.kind==='surface';d.info={};d.pois={};d.medics={};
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
 return {adapt,layout,terms,data,family,outline};
})();
if(typeof module!=='undefined')module.exports=SLDeckPlans;
