// Star Latitude · Pilot 04b · added for the integrated build, 2026-12-22. See NOTICE.
'use strict';
// Star Latitude. Original schematic vector drawings. Doors and fittings are authored separately
// from the decorative hull, with starboard up and the bow to the left on the landscape plan.
const DeckSurface=(()=>{
 const cap=(x,a,b)=>Math.max(a,Math.min(x,b));
 const esc=t=>String(t??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
 const xy=(x,y)=>'translate('+x+' '+y+')';
 const svg=(tag,attrs='',inner='')=>'<'+tag+' '+attrs+'>'+inner+'</'+tag+'>';
 const path=(d,cls='',attr='')=>'<path class="'+cls+'" d="'+d+'" '+attr+'/>';
 const rect=(x,y,w,h,c='',r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" class="'+c+'"/>';
 const circle=(x,y,r,c='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" class="'+c+'"/>';
 const many=(n,cb)=>Array.from({length:n},(_,i)=>cb(i)).join('');
 const square=(x,y,w,h,c=5)=>'M'+(x+c)+' '+y+'h'+(w-2*c)+'l'+c+' '+c+'v'+(h-2*c)+'l-'+c+' '+c+'h-'+(w-2*c)+'l-'+c+' -'+c+'v-'+(h-2*c)+'Z';
 const colors={engine:'mech',helm:'helm',control:'amber',gun:'amber',remote:'amber',med:'med',dock:'exit',airlock:'exit',outer:'exit',escape:'exit',ramp:'exit',hatch:'exit',lift:'lift',loading:'exit',hangar:'bay',garage:'bay',cargo:'bay'};
 const symbols={
  helm:'M0-12L10 8 0 4 -10 8ZM0-11V4',
  engine:'M-10-6L0-12 10-6V6L0 12 -10 6ZM-4-3L0-5 4-3V3L0 5 -4 3Z',
  control:'M0-14V-5M0 5V14M-14 0H-5M5 0H14M-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0',
  dock:'M-9-12H-3V12H-9M9-12H3V12H9M-14 0H-3M3 0H14',
  lift:'M-10-5L-4-11 2-5M-4-11V7M-2 5L4 11 10 5M4 11V-7',
  med:'M-4-11H4V-4H11V4H4V11H-4V4H-11V-4H-4Z',
  hangar:'M-11 10V-5L0-11 11-5V10M-6 10V-2H6V10M-6 5H6',
  cargo:'M0-12L11-6V6L0 12 -11 6V-6ZM-11-6L0 0 11-6M0 0V12',
  hab:'M-11 8V-7M-11 4H11V8M-4-2H8L11 2M-8-3H-6',
  exit:'M0-10H-10V10H0M-5 0H12M7-5L12 0 7 5',
  mess:'M-8-11V-3H0V-11M-4-11V11M7 11V-11L4-5V1H7',
  stairs:'M-11 9H-5V3H1V-3H7V-9H11',
  ladder:'M-6-12V12M6-12V12M-6-8H6M-6 0H6M-6 8H6',
  chamber:'M-11-8H11V8H-11ZM-6 8V-2H6V8'
 };
 const icon=(k,x,y,s=1)=>'<g transform="'+xy(x,y)+' scale('+s+')">'+path(symbols[k]||symbols.chamber,'ds-mark')+'</g>';
 const bed=(x,y,a=0,c='med')=>'<g class="ds-furniture '+c+'" transform="'+xy(x,y)+' rotate('+a+')">'+
   rect(-10,-19,20,38,'ds-bed',4)+rect(-6,-15,12,9,'ds-head',2)+path('M-6-2H6M-5 3H5M-5 8H5','ds-stitch')+'</g>';
 const door=(x,y,vertical=true,w=24)=>'<g transform="'+xy(x,y)+(vertical?'':' rotate(90)')+'">'+path('M0 -'+w/2+' V'+w/2,'ds-gap')+rect(-4,-w/2-1,8,3,'ds-door')+rect(-4,w/2-2,8,3,'ds-door')+path('M-3 -'+(w/2-6)+'V'+(w/2-6)+'M3 -'+(w/2-6)+'V'+(w/2-6),'ds-hinge')+'</g>';
 const pallet=(x,y,w,h)=>rect(x,y,w,h,'ds-crate',2)+path('M'+x+' '+y+'l'+w+' '+h+'m-'+w+' 0l'+w+' -'+h,'ds-stitch');
 const panel=(x,y)=>'<g transform="'+xy(x,y)+'">'+rect(-12,-18,24,36,'ds-rack',3)+many(4,i=>path('M-7 '+(-11+7*i)+'h14','ds-stitch'))+'</g>';
 const t=(x,y,c,content,anchor='middle',attrs='')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" class="'+c+'" '+attrs+'>'+esc(content)+'</text>';
 const shipTint=(key)=>colors[DeckIndex.keys[key]?.[2]]||'base';
 function sheet(){
  const r={rooms:[],surface:'',furniture:'',doors:'',geometry:'',ann:[],sources:[],summary:[],bw:1200,bh:490};
  r.add=(k,d,x,y,zh,en,symbol,cls)=>{r.rooms.push({k,d,x,y,zh,en,symbol,cls:cls||shipTint(k)});return r};
  r.pin=(k,x,y,zh,en,side='middle',color)=>r.ann.push({k,x,y,zh,en,side,cls:color||shipTint(k)});
  return r
 }
 function galaxy(view,i){
  const d=sheet(),low=i===1,med=view.kit==='medical',cargo=view.kit==='cargo';
  d.bw=1240;d.bh=498;
  // Hull silhouette is diagrammatic. Thin double walls represent adjacent decks and service space.
  d.outline='M32 232L96 200 200 160 390 101 479 91 543 74 722 35 762 34 783 19H866L895 40H947L984 68H1026L1000 23H1085L1149 96 1201 116V173L1160 190V308L1201 325V382L1149 402 1085 475H1000L1026 430H984L947 458H895L866 479H783L762 464 722 463 543 424 479 407 390 397 200 338 96 298 32 266Z';
  const wing=path('M181 173L389 114 600 85 767 43H882L943 61 1013 102H1130L1184 128V156L1150 175M390 114L475 147M466 101L521 132 692 95 718 62M806 43L873 83H929L973 105M998 73L1027 83 1053 113M1026 38H1075L1128 101H1062ZM79 231L158 199M624 100L852 62','ds-plate')+
   path('M484 130L592 96 710 70 659 105 543 137Z M879 56L925 57 961 82H919ZM1142 128H1198V148H1142Z','ds-armor')+
   many(7,a=>path('M'+(1052+a*7)+' 70l15 18','ds-plate'));
  d.geometry=wing+'<g transform="translate(0 498) scale(1 -1)">'+wing+'</g>';
  const eng='M282 170L503 135V363L282 328Z',hangar=square(869,165,185,168,6);
  const ready=path('M873 165V116H1013L1032 135V165ZM873 333V382H1013L1032 363V333Z','ds-ghost');
  const main='M454 211H570V161H767L799 137H939V361H799L767 337H570V287H454Z';
  if(low){
   d.surface=path(main,'ds-ghost')+ready;
   d.add('control',square(138,182,144,134,10),211,236,'炮控席','GUNNERY','control','amber');
   d.add('engineering',eng,392,217,'工程舱','ENGINEERING','engine');
   d.add('outer','M503 228H538L550 240V258L538 270H503Z',526,250,'出舱梯','ENTRY LIFT','lift','exit');
   d.add('readyS','M878 165V116H906L920 102H996L1023 118V165Z',952,131,'机库整备室','READY ROOM','arm');
   d.add('readyP','M878 333V382H906L920 396H996L1023 380V333Z',952,362,'机库整备室','READY ROOM','arm');
   d.add('hangar',hangar,957,219,'机库','HANGAR','hangar','bay');
   d.add('baydoor','M1055 194H1080L1093 210V288L1080 304H1055Z',1072,249,'尾门','AFT DOOR','exit','exit');
   d.pin('baydoor',1118,244,'尾门','AFT DOOR','start','exit');
   d.pin('outer',424,391,'出舱电梯','ENTRY LIFT','middle','exit');
   d.pin('grid',1089,386,'货格','CARGO GRID','start','bay');
   d.furniture+=path('M525 274V346L424 374M1029 316L1065 352 1085 365','ds-call')+many(3,j=>pallet(890+j*52,301,42,23))+
    path('M897 185H888V201M1031 185H1040V201M897 291H888V275M1031 291H1040V275','ds-parking')+
    many(2,j=>'<g transform="translate(0 '+(j?498:0)+') scale(1 '+(j?-1:1)+')">'+
     panel(316,194)+panel(469,172)+path('M175 203H222M175 210H206M318 161L469 139M603 44H756','ds-stitch')+
     rect(883,134,10,19,'ds-rack',2)+rect(1005,134,9,19,'ds-rack',2)+'</g>')+
    path('M155 214V284 M164 219V278 M250 225V276 M258 225V276','ds-stitch');
   d.doors+=door(282,205)+door(282,293)+door(503,249)+door(869,249,true,34)+door(1056,249,true,78)+door(911,165,false)+door(911,333,false);
   if(med){
    // Facing each outer wall, the consoles read 01/02/03 from left to right.
    // The isolated rooms are aft, between the wards and the hangar.
    const port=view.portTier,stbd=port?5-port:0;
    const tag=tier=>tier?' T'+tier:'';
    d.add('lifeLift',square(693,205,158,88,9),772,245,'医疗升降台','LIFE LIFT','lift','exit');
    d.add('t1S',square(718,110,76,78,8),755,149,'T1','T1','med','med');
    d.add('t1P',square(718,310,76,78,8),755,349,'T1','T1','med','med');
    d.add('wardS',square(537,110,169,78,10),627,80,'右舷病房'+tag(stbd),'STBD WARD'+tag(stbd),'med','med');
    d.add('wardP',square(537,310,169,78,10),627,421,'左舷病房'+tag(port),'PORT WARD'+tag(port),'med','med');
    d.add('prep',square(803,310,57,78,6),833,350,'医疗整备室','MED PREP','chamber','mech');
    d.pin('prep',819,429,'医疗整备室','MED PREP');
    const bay=(x,y,side,num)=>'<g data-berth="'+side+num+'" transform="'+xy(x,y)+'">'+
      '<g transform="rotate('+(side==='P'?180:0)+')">'+path('M-17 24V-23L-11-28H11L17-23V24','ds-wall')+
      bed(0,-3)+(side==='P'?path('M-12-13V-19L-8-24H8L12-19V-13','ds-wall'):rect(-8,-26,16,4,'ds-head',1))+rect(-9,19,18,5,'ds-head',1)+'</g></g>';
    d.furniture+=path('M833 388V398L819 406','ds-call')+
     many(3,j=>bay(570+j*52,148,'S',j+1)+bay(674-j*52,350,'P',j+1))+
     path('M555 196H852V302H555M565 224H662L678 215V283L662 274H565','ds-corridor')+
     path('M704 235V216H721M840 235V216H824M704 263V282H721M840 263V282H824','ds-ticks')+
     many(4,j=>path('M'+(704+j*37)+' 209h22M'+(704+j*37)+' 289h22','ds-warn'))+
     path('M732 144h16m-8-8v16M732 347h16m-8-8v16','ds-hospital');
    d.doors+=door(560,188,false,24)+door(560,310,false,24)+door(756,188,false,24)+door(756,310,false,24)+door(831,310,false,19);
    d.summary=['从机库面向舰艏，左侧有一间医疗整备室。两间 T1 分列走廊两侧。点病房查看再生范围。','Face the bow from the hangar. Medical prep is on the left. The two T1 rooms face each other. Tap a ward for range.'];
    const critical=['独立 T1 医疗室，靠近机库。','Private T1 room next to the hangar.'];
    d.info={t1P:critical,t1S:critical,wardS:['右舷三床病房。床位等级请核对床端终端。','Three beds to starboard. Check the terminal for the tier.'],wardP:['左舷三床病房。可根据床端终端校准左右病房。','Three beds to port. Match the tier to the in-game terminal.'],lifeLift:['医疗升降台可进出医疗大熊。使用前请确认舱外环境。','An Ursa Medivac fits the central lift. Check the exterior before lowering it.'],prep:['面向舰艏，在左舷。此处与机库两侧的整备室分开。','On the port side. This is separate from the two hangar ready rooms.']};
   }else if(cargo){
    d.add('loadlift',square(585,171,216,156,15),693,242,'中央货梯','FREIGHT LIFT','lift','exit');
    d.add('hold',square(547,111,283,49),688,137,'货仓','CARGO HOLD','cargo');
    d.add('holdA',square(547,338,283,49),688,364,'货格','CARGO GRID','cargo','bay');
    d.furniture+=many(6,j=>pallet(594+j*33,181,29,21)+pallet(594+j*33,292,29,21));
    d.summary=['货运模块 656 SCU，尾部机库独立货格 64 SCU。升降台位于模块中央。','656 SCU cargo module plus a separate 64 SCU hangar grid. Lift in the centre.'];
   }else if(view.kit==='refinery'){
    d.add('refinery',square(551,126,282,110,12),726,172,'反应堆 A','REACTOR A','engine','mech');
    d.add('refineryB',square(551,262,282,110,12),726,311,'反应堆 B','REACTOR B','engine','mech');
    for(const y of [181,317])d.furniture+=circle(610,y,40,'ds-schematic')+circle(610,y,31,'ds-schematic')+path('M583 '+y+'h54M610 '+(y-27)+'v54','ds-stitch');
    d.summary=['精炼概念预览 · 双反应堆为公布的功能，舱位及通道尚未实装核验。','Refinery concept · two proposed reactors. Actual positions and access are unconfirmed.'];
   }else if(view.kit==='empty'){
    d.add('module',square(560,139,274,220,12),697,247,'基础通舱','BASE SHELL','chamber');
    d.summary=['基础通舱，无专业模块。尾部机库和两侧整备室保留。','Base shell with no specialist module. The hangar and both ready rooms remain.'];
   }else{
    d.add('module',square(560,139,274,220,16),697,247,'可换模块','MODULE BAY','chamber');
    d.summary=['先在上方选择已装模块。中央舱室随配置切换。','Choose the fitted module above to map the central bay.'];
   }
  }else{
   d.surface=path(eng,'ds-ghost')+path(hangar,'ds-ghost')+ready+path(square(557,164,274,170,12),'ds-ghost');
   d.add('bridge','M297 219L342 194H453V304H342L297 279Z',374,242,'舰桥','BRIDGE','helm');
   d.add('outer',square(425,133,84,60,5),467,164,'电梯','LIFT','lift','exit');
   d.add('dock','M468 295H537V366L521 382H484L468 366Z',502,335,'对接','DOCK','dock','exit');
   d.add('lounge','M541 221H624L635 233V351H541Z',588,286,'休息区','LOUNGE','hab');
   d.add('mess','M527 113H664V117H695V191H570L557 207H509V143Z',601,158,'餐厅','MESS','mess');
   d.add('crew','M647 223H705L712 231V276L703 284H647Z M648 298H709V367H648Z M775 259H839V326H775Z',682,251,'船员舱','CREW','hab');
   d.add('captain',square(735,99,118,102,6),794,144,'船长室','CAPTAIN','hab');
   d.pin('outer',485,85,'出舱梯','ENTRY LIFT','middle','exit');
   d.add('lift','M876 108H1062V165H943V333H1062V390H876L860 374V124Z',903,244,'通道','PASSAGE','stairs','base');
   d.furniture+=path('M449 245H511V220H629L656 207H748V355H854V227H765M819 231H882','ds-corridor')+
    path('M456 244V288H533V248M809 201V239M385 307V353H450L478 343M1083 145H1111V356H1083','ds-call')+
    bed(694,331,180,'mech')+bed(666,331,180,'mech')+bed(822,292,0,'mech')+bed(791,292,0,'mech')+
    path('M492 371H515M498 364H509 M352 216L328 230V268L352 280','ds-stitch')+many(2,j=>rect(1001,120+j*226,32,32,'ds-rack',3)+icon('ladder',1017,136+j*226));
   d.pin('dock',383,388,'左舷对接口','DOCKING PORT','middle','exit');d.pin('control',258,158,'炮控席','TURRET CONTROL','middle','amber');
   d.furniture+=path('M259 185V209L335 261','ds-call');
   d.pin('ladder',1110,243,'机库梯','TO BAY','middle','lift');
   d.doors=door(453,249)+door(502,295,false)+door(466,192,false)+door(535,206,false)+door(595,221,false)+door(748,239)+door(806,201,false)+door(859,225);
   d.summary=['对接口在左舷，船尾两侧的梯道通往下层机库。','Bridge forward. The docking collar is on the port side. Aft ladders lead to the hangar.'];
  }
  d.info={...d.info,control:low?['舰艏设左右舷遥控炮塔的操作席。','Remote turret stations for port and starboard.']:['舰桥炮控席与下层炮控席分开。','Bridge station, separate from the lower stations.'],readyS:['右舷整备室，有机库门控制。','Starboard ready room with hangar controls.'],readyP:['左舷整备室，有机库门控制。','Port ready room with hangar controls.'],outer:['出舱电梯与医疗升降台为两套设备。','The crew lift is separate from the module lift.'],dock:['上层左舷对接气闸。','Upper deck, port airlock and docking collar.'],grid:['尾部机库的独立货格为 64 SCU。','The hangar has a separate 64 SCU cargo grid.']};
  return d
 }
 const options={};
 const matrices={galaxy};
 function drawSheet(d,{en,portrait,topic,focus}){
  const local=(z,e)=>en?e:z;
  const w=d.bw,h=d.bh,flip=portrait;
  const ht=flip?w:h,wt=flip?h:w,sign=flip?' transform="translate('+h+' 0) rotate(90)"':'';
  const at=(x,y)=>flip?[h-y,x]:[x,y];
  const frame=(x,y)=>{const [a,b]=at(x,y);return 'transform="'+xy(a,b)+'"'};
  const title=(n,x,y,active=false)=>{
   const {k,zh,en:e,symbol,cls}=n;
   const small=['outer','dock','module','ladder','lift'].includes(k);
   const angle=flip?' rotate(-90)':'';
   const glyph=['outer','baydoor'].includes(k)&&!n.side;
   const stays={engineering:[396,232],wardP:[626,432],wardS:[626,66],readyP:[953,407],readyS:[953,86],grid:[1076,394],hold:[684,125],holdA:[684,366],crew:[676,256],refinery:[694,176],refineryB:[755,322],control:[x,y]};
   const place=flip&&stays[k]?stays[k]:[x,y];
   if((k==='wardP'||k==='wardS')&&!n.side&&flip)place[1]=k==='wardP'?462:36;
   if(glyph)return icon(symbol,x,y,1.15);
   if(k==='prep'&&!n.side)return icon('med',x,y,1);
   if(/^t1[SP]$/.test(k))return '<g class="ds-label med" transform="'+xy(x+14,y+5)+angle+'">'+t(0,0,'ds-z','T1')+'</g>';
   let a='';
   if(symbol&&k!=='module'&&k!=='lifeLift'&&k!=='dock'&&!small&&(!flip||k==='hangar')&&['engineering','bridge','control','hangar','lifeLift','medical'].includes(k)){
    a=icon(symbol,0,-31,0.94)
   }
   const anchor=flip?'middle':(n.side||'middle');
   const shortLift=flip&&k==='lifeLift';
   const src=en?t(0,5,'ds-z en',shortLift?'LIFT':e,anchor):t(0,0,'ds-z',shortLift?'升降台':zh,anchor)+t(0,20,'ds-e',shortLift?'LIFE LIFT':e,anchor);
   return '<g class="ds-label '+cls+(active?' active':'')+(small?' mini':'')+(n.side?' pin':'')+(['wardP','wardS'].includes(k)?' ward':'')+'" transform="'+xy(...place)+angle+'">'+a+src+'</g>'
  };
  const known=k=>d.rooms.find(r=>r.k===k)||d.ann.find(r=>r.k===k);
  const hot=k=>{
   const tone=known(k)?.cls;
   return topic==='exits'&&['exit','lift'].includes(tone)||topic==='guns'&&tone==='amber'||topic==='stores'&&tone==='bay'||topic==='med'&&(tone==='med'||k==='lifeLift')
  };
  const press=(q,b)=>'<g class="ds-room '+q.cls+(hot(q.k)?' pinned':'')+(focus===q.k?' picked':'')+'" role="button" tabindex="0" data-room="'+q.k+'" data-sl="room:'+q.k+'" aria-label="'+esc(local(q.zh,q.en))+'"><title>'+esc(local(q.zh+' / '+q.en,q.en))+'</title>'+b+'</g>';
  const outline=path(d.outline,'ds-shadow','transform="translate(0 9)"')+path(d.outline,'ds-body')+d.geometry;
  const rooms=d.rooms.map(q=>press(q,path(q.d,'ds-space'))).join('');
  const labels=d.rooms.map(q=>title(q,q.x,q.y,focus===q.k)).join('');
  const pins=d.ann.map(q=>press(q,rect(q.x+(q.side==='start'?0:q.side==='end'?-120:-60),q.y-22,120,49,'ds-hit')+title(q,q.x,q.y,focus===q.k))).join('');
  const side=(x,y,txt)=>t(x,y,'ds-side',txt);
  const markers=flip?side(wt/2,21,local('△   舰艏  FORE','△  FORE'))+side(wt/2,ht-17,local('舰艉  AFT   ▽','AFT  ▽'))+side(59,160,local('左舷','PORT'))+side(wt-63,160,local('右舷','STBD')):
  side(125,103,local('◁   舰艏   FORE','◁  FORE'))+side(w-94,68,local('舰艉  AFT ▷','AFT  ▷'))+
  side(w*.43,34,local('右舷   STARBOARD','STARBOARD'))+side(w*.39,h-19,local('左舷   PORT','PORT'));
  const defs='<defs><linearGradient id="ds-body-gradient" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="currentColor" stop-opacity=".20"/><stop offset=".46" stop-color="currentColor" stop-opacity=".055"/><stop offset="1" stop-color="currentColor" stop-opacity=".16"/></linearGradient><pattern id="ds-grating" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0V10" stroke="currentColor" stroke-opacity=".23" stroke-width="2"/></pattern></defs>';
  const children='<g'+sign+'>'+outline+d.surface+rooms+'<g class="ds-ink">'+d.furniture+d.doors+labels+'</g>'+pins+'</g>'+markers;
  return '<svg xmlns="http://www.w3.org/2000/svg" class="ds-plan" viewBox="0 0 '+wt+' '+ht+'" role="group" aria-label="'+local('甲板平面','Deck plan')+'">'+defs+children+'</svg>';
 }
 function sheetFor(m,i){return matrices[m.base]?.(m,i)}
 function storage(m,i,d){
  const key=m.ship.id+':'+(m.kit||'')+':'+i+':'+m.decks[i].columns.flat().join('.');
  return options[key]??(options[key]={zoom:1,offset:[0,0],focus:'',topic:'all'})
 }
 function render(m,i,{en,profiles,act}){
  const d=sheetFor(m,i),o=storage(m,i,d);
  const local=(z,e)=>en?e:z;
  const mode=(a,z,e)=>act('dsfilter:'+a,local(z,e),o.topic===a?'on':'','aria-pressed="'+(o.topic===a)+'"');
  const deckMenu=m.decks.map((l,j)=>act('deck:'+j,'<b>'+local(l.zh,l.en)+'</b><small>'+(en?'D'+(m.decks.length-j-1):l.en.toUpperCase())+'</small>',j===i?'on':'','aria-pressed="'+(j===i)+'"')).join('');
  const has=t=>[...d.rooms,...d.ann].some(r=>t.includes(r.cls));
  const filters=mode('all','全部','All')+(has(['exit','lift'])?mode('exits','出入口','Exits'):'')+(has(['amber'])?mode('guns','炮位','Gunnery'):'')+(has(['bay'])?mode('stores','货运','Cargo'):'')+(has(['med'])?mode('med','医疗','Medical'):'');
  const meds=m.areas.map(b=>act('key:'+b.key,'<span>✚</span> T'+b.tier+' <small>× '+b.count+'</small>','ds-med','aria-label="T'+b.tier+' '+local('医疗床再生范围','regeneration range')+'"')).join('');
  const medDeck=m.base==='galaxy'&&m.kit==='medical'&&i===1;
  const wardSetup=medDeck&&o.focus==='wardSetup';
  const tune=medDeck?act('wardsetup',local('病房校准','Set tiers'),'ds-tune','aria-label="'+local('校准左右舷病房等级','Set port and starboard tiers')+'"'):'';
  const adjust=wardSetup?'<div class="ds-beds ds-calibrate"><b>'+local('校准左舷 / 右舷','SET PORT / STBD')+'</b>'+[2,3].map(val=>act('ward:'+val,'T'+val+' / T'+(5-val),m.portTier===val?'on':'')).join('')+act('ward:0',local('恢复','Reset'),'')+act('dsfilter:all',local('完成','Done'),'')+'</div>':'';
  const selected=[...d.rooms,...d.ann].find(x=>x.k===o.focus);
  const msg=wardSetup?local('从机库面向舰艏。左舷参考 T3，右舷参考 T2。按床端界面核对，选择会保存在本机。','Facing forward, check port (T3) and starboard (T2) on the terminals. Saved on this device.'):(selected&&d.info?.[selected.k]||d.summary)[en?1:0];
  const label=m.kit==='refinery'&&i===1?local('规划方案','CONCEPT'):selected?local(selected.zh,selected.en):local('楼层提示','DECK NOTES');
  return '<div class="ds-bar"><nav class="ds-tabs">'+deckMenu+'</nav><nav class="ds-filters">'+filters+'</nav><div class="sl-config">'+profiles+'</div></div>'+
   '<section class="ds-stage"><div class="ds-plot"></div>'+
   '<div class="ds-corner"><b>'+local('甲板平面','DECK PLAN')+'</b><small>'+local('方向示意 · 非比例','SCHEMATIC')+'</small></div>'+
   '<div class="ds-tools">'+act('mapzoom:in','＋','','aria-label="Zoom in"')+act('mapzoom:reset',Math.round(o.zoom*100)+'%','ds-reset','aria-label="Fit"')+act('mapzoom:out','−','','aria-label="Zoom out"')+'</div>'+
   '<div class="ds-key">'+(has(['exit'])?'<span>'+local('出入口','ACCESS')+'</span>':'')+(has(['amber'])?'<span>'+local('炮位','GUNS')+'</span>':'')+(has(['med'])?'<span>'+local('病房','WARD')+'</span>':'')+'</div></section>'+
   '<footer class="ds-bottom"><div class="ds-course"><b>'+esc(label)+'</b><span>'+esc(msg)+'</span></div>'+
   (adjust|| (meds?'<div class="ds-beds"><b>'+local('再生范围','RANGE')+'</b>'+tune+meds+'</div>':''))+'</footer>'
 }
 function mount(host,m,i,en){
  const box=host.querySelector('.ds-plot');
  if(!box)return;
  const d=sheetFor(m,i),o=storage(m,i,d);
  const place=()=>{
   const svg=box.querySelector('svg');
   const z=o.zoom;
   const lim=[box.clientWidth*(z-1)*.5,box.clientHeight*(z-1)*.5];
   o.offset=o.offset.map((n,j)=>cap(n,-lim[j],lim[j]));
   svg.style.transform='translate('+o.offset[0]+'px,'+o.offset[1]+'px) scale('+z+')';
   host.querySelector('.ds-reset').textContent=Math.round(z*100)+'%';
  };
  const refresh=()=>{
   const portrait=box.clientWidth<box.clientHeight*.93;
   box.innerHTML=drawSheet(d,{...o,en,portrait});
   place()
  };
  let xy0,dragged=false;
  box.onpointerdown=e=>{if(o.zoom<=1)return;dragged=false;xy0=[e.clientX,e.clientY,...o.offset]};
  box.onpointermove=e=>{if(!xy0)return;
   const dx=e.clientX-xy0[0],dy=e.clientY-xy0[1];
   if(!dragged&&Math.hypot(dx,dy)<5)return;
   dragged=true;box.setPointerCapture?.(e.pointerId);
   o.offset=[xy0[2]+dx,xy0[3]+dy];place()};
  box.onpointerup=box.onpointercancel=()=>{xy0=null};
  box.addEventListener('click',e=>{if(dragged){e.stopPropagation();dragged=false}},true);
  box.onwheel=e=>{e.preventDefault();o.zoom=cap(o.zoom+(e.deltaY>0?-.2:.2),1,3.8);place()};
  box.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.target.closest('[data-sl]')?.dispatchEvent(new MouseEvent('click',{bubbles:true}))}};
  if(host._sheetSize)host._sheetSize.disconnect();
  if(typeof ResizeObserver!=='undefined'){
   host._sheetSize=new ResizeObserver(()=>{if(box.isConnected)refresh()});
   host._sheetSize.observe(box)
  }
  refresh();
 }
 function interact(op,arg,m,i){
  const d=sheetFor(m,i);if(!d)return false;
  const o=storage(m,i,d);
  if(op==='room'){o.focus=arg;o.topic='all'}
  else if(op==='wardsetup'&&m.kit==='medical'&&i===1){o.focus='wardSetup';o.topic='all'}
  else if(op==='dsfilter'){o.topic=arg;o.focus=''}
  else if(op==='mapzoom'){
   o.zoom=arg==='reset'?1:cap(o.zoom+(arg==='in'?.4:-.4),1,3.8);
  }else return false;
  return true
 }
 return {sheetFor,matrices,mount,render,interact,primitives:{sheet,path,rect,circle,many,square,bed,door,pallet,panel,icon,xy,t}}
})();
if(typeof module!=='undefined')module.exports=DeckSurface;
