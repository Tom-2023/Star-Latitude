// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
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
  wc:'M-9-8H9V-3H-9ZM-7-2Q-8 7 0 9Q8 7 7-2M-4 9H4',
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
 const door=(x,y,vertical=true,w=24)=>'<g transform="'+xy(x,y)+(vertical?'':' rotate(90)')+'">'+path('M0 -'+w/2+' V'+w/2,'ds-gap')+rect(-4,-w/2-1,8,3,'ds-door')+rect(-4,w/2-2,8,3,'ds-door')+path('M-3 -'+Math.max(1,w/2-5)+'V'+Math.max(1,w/2-5)+'M3 -'+Math.max(1,w/2-5)+'V'+Math.max(1,w/2-5),'ds-hinge')+'</g>';
 const pallet=(x,y,w,h)=>rect(x,y,w,h,'ds-crate',2)+path('M'+x+' '+y+'l'+w+' '+h+'m-'+w+' 0l'+w+' -'+h,'ds-stitch');
 const panel=(x,y)=>'<g transform="'+xy(x,y)+'">'+rect(-12,-18,24,36,'ds-rack',3)+many(4,i=>path('M-7 '+(-11+7*i)+'h14','ds-stitch'))+'</g>';
 const t=(x,y,c,content,anchor='middle',attrs='')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" class="'+c+'" '+attrs+'>'+esc(content)+'</text>';
 const shipTint=(key)=>colors[DeckIndex.keys[key]?.[2]]||'base';
 function sheet(){
  const r={rooms:[],surface:'',furniture:'',doors:'',geometry:'',ann:[],sources:[],summary:[],bw:1200,bh:490,tags:{},masks:{},compact:[],vertical:{},tones:{},pinsOnly:[],unlabelled:[]};
  r.add=(k,d,x,y,zh,en,symbol,cls)=>{r.rooms.push({k,d,x,y,zh,en,symbol,cls:cls||shipTint(k)});return r};
  r.pin=(k,x,y,zh,en,side='middle',color)=>r.ann.push({k,x,y,zh,en,side,cls:color||shipTint(k)});
  return r
 }
 function galaxy(view,i){
  const d=sheet(),low=i===1,med=view.kit==='medical',cargo=view.kit==='cargo';
  d.bw=1240;d.bh=498;
  d.galaxy=true;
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
   d.add('controlS',square(143,186,138,61,7),212,212,'右炮控','STBD','control','amber');
   d.add('controlP',square(143,251,138,61,7),212,279,'左炮控','PORT','control','amber');
   d.compact.push('controlP','controlS');
   d.add('engineering',eng,392,217,'工程舱','ENGINEERING','engine');
   d.add('outer','M503 228H538L550 240V258L538 270H503Z',526,250,'出舱梯','ENTRY LIFT','lift','exit');
   d.add('readyS','M878 165V116H906L920 102H996L1023 118V165Z',952,131,'机库整备室','READY ROOM','arm');
   d.add('readyP','M878 333V382H906L920 396H996L1023 380V333Z',952,362,'机库整备室','READY ROOM','arm');
   d.add('hangar',hangar,962,258,'机库','HANGAR','hangar','base');
   d.add('gridS',square(876,172,170,27,4),960,185,'右舷货格','STBD GRID','cargo','bay');
   d.add('gridP',square(876,299,170,27,4),960,312,'左舷货格','PORT GRID','cargo','bay');
   d.unlabelled.push('gridS','gridP');
   d.tags.grid='stores';d.tags.hangar='bay';
   d.tags.readyS=d.tags.readyP='ready';
   d.info={gridS:['机库右舷货格 32 SCU，中央保留停机区。','32 SCU along the starboard wall. Keep the centre clear.'],
    gridP:['机库左舷货格 32 SCU，中央保留停机区。','32 SCU along the port wall. Keep the centre clear.'],
    hangar:['中央为停机区。两侧货格合计 64 SCU，独立于可换模块。','Landing area in the centre. Two cargo strips provide 64 SCU apart from the centre module.']};
   d.add('baydoor','M1055 194H1080L1093 210V288L1080 304H1055Z',1072,249,'尾门','AFT DOOR','exit','exit');
   d.pin('baydoor',1118,244,'尾门','AFT DOOR','start','exit');
   d.pin('outer',424,391,'出舱电梯','ENTRY LIFT','middle','exit');
   d.pin('grid',1089,386,'货格 64','64 SCU','start','bay');
   d.furniture+=path('M525 274V346L424 374M1029 316L1065 352 1085 365','ds-call')+many(4,j=>pallet(880+j*41,302,37,21)+pallet(880+j*41,175,37,21))+
    path('M902 207H888V221M1026 207H1040V221M902 291H888V277M1026 291H1040V277','ds-parking')+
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
    d.add('lifeLift',square(587,193,267,112,9),720,245,'医疗升降台','LIFE LIFT','lift','exit');
    d.add('t1S',square(718,110,76,78,8),755,149,'T1','T1','med','med');
    d.add('t1P',square(718,310,76,78,8),755,349,'T1','T1','med','med');
    d.add('wardS',square(537,110,169,78,10),627,80,'右舷病房'+tag(stbd),'STBD WARD'+tag(stbd),'med','med');
    d.add('wardP',square(537,310,169,78,10),627,421,'左舷病房'+tag(port),'PORT WARD'+tag(port),'med','med');
    d.add('prep',square(803,310,57,78,6),833,350,'医疗整备室','MED PREP','chamber','mech');
    d.pin('prep',817,430,'医疗整备室','MED PREP');
    d.add('wc',square(803,110,57,78,6),831,149,'卫生间','WC','chamber','base');
    d.pin('wc',821,79,'卫生间','WC');
    d.tags.prep='med stores';d.tags.lifeLift='exits med';
    d.pinsOnly.push('wc');
    d.furniture+=path('M831 110V101L821 97','ds-call')+rect(811,117,19,21,'ds-rack',3)+circle(841,161,10,'ds-wall')+rect(831,131,20,14,'ds-rack',3)+
     pallet(809,362,20,20)+pallet(832,362,20,20)+bed(740,149)+bed(740,349,180);
    const bay=(x,y,side,num)=>'<g data-berth="'+side+num+'" transform="'+xy(x,y)+'">'+
      '<g transform="rotate('+(side==='P'?180:0)+')">'+path('M-17 24V-23L-11-28H11L17-23V24','ds-wall')+
      bed(0,-3)+(side==='P'?path('M-12-13V-19L-8-24H8L12-19V-13','ds-wall'):rect(-8,-26,16,4,'ds-head',1))+rect(-9,19,18,5,'ds-head',1)+'</g></g>';
    d.furniture+=path('M833 388V398L819 406','ds-call')+
     many(3,j=>bay(570+j*52,148,'S',j+1)+bay(674-j*52,350,'P',j+1))+
     path('M560 198V300','ds-corridor')+
     path('M602 231V208H631M838 231V208H810M602 267V290H631M838 267V290H810','ds-ticks')+
     many(6,j=>path('M'+(603+j*40)+' 199h32M'+(603+j*40)+' 298h32','ds-warn'))+
     path('M734 150h12m-6-6v12M734 349h12m-6-6v12','ds-hospital');
    d.doors+=door(560,188,false,24)+door(560,310,false,24)+door(756,188,false,24)+door(756,310,false,24)+door(831,310,false,19)+door(831,188,false,19);
    d.summary=['从机库面向舰艏，左侧是医疗整备室，右侧是卫生间。点病房查看再生范围。','From the hangar, prep is on your left and the lavatory on your right. Tap a ward for range.'];
    const critical=['独立 T1 医疗室，靠近机库。','Private T1 room next to the hangar.'];
    d.info={...d.info,wc:['医疗整备室对面，靠近机库。','Across from prep, next to the hangar.'],t1P:critical,t1S:critical,wardS:['右舷三床病房。请在床端界面核对床位等级。','Three beds to starboard. Check the terminal for the tier.'],wardP:['左舷三床病房。可按床端界面校准左右病房的床位等级。','Three beds to port. Match the tier to the in-game terminal.'],lifeLift:['医疗升降台可搭载大熊座医疗车。使用前请确认舱外环境。','An Ursa Medivac fits the central lift. Check the exterior before lowering it.'],prep:['左舷医疗整备室设有 4 SCU 补给货格，与机库两侧的整备室分开。','Port-side medical prep has a 4 SCU supply grid, separate from the two hangar ready rooms.']};
   }else if(cargo){
    d.tags.loadlift='stores exits';
    d.add('loadlift',square(564,173,248,152,12),688,245,'中央货梯','LIFT · 144 SCU','lift','exit');
    d.add('hold',square(547,111,283,49),688,137,'货舱','256 SCU','cargo','bay');
    d.add('holdA',square(547,338,283,49),688,364,'货舱','256 SCU','cargo','bay');
    d.furniture+=many(6,j=>pallet(572+j*39,181,36,21)+pallet(572+j*39,296,36,21))+
     many(2,j=>many(2,l=>pallet(554+j*196+l*35,116,32,39)+pallet(554+j*196+l*35,343,32,39)));
    d.info={...d.info,hold:['右舷固定货格 256 SCU。','Starboard grid · 256 SCU.'],holdA:['左舷固定货格 256 SCU。','Port grid · 256 SCU.'],
     loadlift:['标准两层 144 SCU，已计入货运模块 656 SCU。配载可手动试排三层，不保证自动装卸。','Standard lift 144 SCU, part of the 656 SCU module. Manual three-tier trial only, auto-handling not assured.']};
    d.summary=['两舷各 256，中央货梯 144，机库两侧共 64，合计 720 SCU。','256 per side, 144 on the lift and 64 in the hangar. Total 720 SCU.'];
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
   // User's in-game D2 (first screenshot has bow right), reconciled with the
   // fore-facing bridge close-up. Both drawings use the D1 lift datum.
   d.galaxyUpper=true;
   d.surface=path(square(888,148,193,202,12),'ds-ghost')+
    path('M894 163L913 145H1058L1077 163V334L1058 353H913L894 334Z','ds-void')+
    path('M904 157L1070 341M904 341L1070 157','ds-plate');
   const hall='M508 209V167L516 159H701L723 143H750V376H742L715 365V342L736 328V318L715 309V289L736 276V265L715 253V232L736 213V201L710 184H548V209Z';
   d.add('corridor',hall,628,117,'右舷主廊','STBD HALL','chamber','passage');
   d.add('aft','M749 143L765 123H862L879 109H911V123H1051V153H913L903 165V333L916 345H1051V375H910V392H877L859 375H749V343H855L872 326V172L852 154H749Z',886,244,'后廊','AFT HALL','chamber','passage');
   d.add('bridge','M320 218L358 192H463L485 215V283L463 306H358L320 280Z',247,243,'四人舰桥','BRIDGE · 04','helm','helm');
   d.add('pilot',square(365,238,28,22,5),379,249,'驾驶席','PILOT','helm','helm');
   d.add('copilot',square(380,203,28,23,5),394,215,'副驾驶','CO-PILOT','helm','helm');
   d.add('control',square(380,272,28,23,5),307,364,'炮控席','GUNNERY','control','amber');
   d.add('commandSeat',square(438,234,31,30,6),446,162,'舰长位','CAPTAIN SEAT','chamber','command');
   d.add('foyer','M494 209H550L560 219V282L550 292H497L486 281V218Z',504,241,'门厅','FOYER','chamber','base');
   d.add('outer',square(525,229,34,40),542,249,'出舱电梯','CREW LIFT','lift','exit');
   d.pin('outer',571,422,'出舱电梯','CREW LIFT','middle','exit');
   d.add('window','M510 155V132L518 124H542L550 132V155Z',497,77,'右舷窗','PORTHOLE','chamber','helm');
   d.add('dock','M494 293H558V347H548V376H504V347H494Z',443,354,'左舷气闸','AIRLOCK','dock','exit');
   d.add('recreation','M593 184H648V365H576V279L591 265V197Z',613,287,'娱乐室','RECREATION','mess','hab');
   // Five equal-size cabin units. Three face aft and two are turned 90°.
   // The small attached heads have their own outlines and focus messages.
   const cabins=[],heads=[];
   for(const y of [240,296,352]){
    cabins.push('M668 '+(y-12)+'h39l9 5v14l-9 5h-39l-5-6v-12Z');
    heads.push(square(673,y+13,30,17,3))
   }
   for(const y of [269,320]){
    cabins.push('M750 '+(y-7)+'h15l7-6h30l5 5v16l-5 5h-30l-7-6h-15Z');
    heads.push(square(808,y-15,17,30,3))
   }
   d.add('crew',cabins.join(' '),689,408,'船员舱 × 5','CREW CABINS','hab','bed');
   d.add('crewWC',heads.join(' '),687,262,'船员卫浴','CREW WC','chamber','sanitary');
   d.add('captain','M792 154H828V238L824 242H796L792 238Z',784,79,'舰长室','CAPTAIN','hab','bed');
   d.add('captainWC',square(828,214,20,17,3),838,222,'舰长卫浴','PRIVATE WC','chamber','sanitary');
   d.tags.crewWC=d.tags.captainWC='wash';
   d.add('ladderS',square(1051,121,37,34),1069,138,'右舷梯','STBD LADDER','ladder','lift');
   d.add('ladderP',square(1051,343,37,34),1069,360,'左舷梯','PORT LADDER','ladder','lift');
   d.tags.crew=d.tags.captain='bunks';d.hints={corridor:['门厅沿右舷主廊通向生活区，穿过横廊后，机库两侧分别有梯道。','Starboard passage to crew spaces and the two aft ladders.']};d.tags.ladder='exits';
   d.compact.push('corridor','aft','commandSeat','foyer','dock','captain','window','recreation','crew');
   d.unlabelled.push('crewWC','captainWC','pilot','copilot','ladderS','ladderP','foyer');
   const seat=(x,y)=>path('M'+(x-9)+' '+(y-6)+'h12l4 3v6l-4 3h-12M'+(x+9)+' '+(y-7)+'v14','ds-seat');
   d.furniture+=path('M345 218L333 227V271L345 280M353 234Q342 249 353 264M368 205Q364 212 368 222M368 277Q364 285 368 293','ds-rail')+
    seat(379,249)+seat(394,215)+seat(394,284)+seat(453,249)+
    path('M305 249H348M314 331L371 307 392 294M445 186V209L453 233M498 102L531 125M628 136V163M437 376L486 347H503M569 397L560 380V283L544 270M697 387L684 378M783 102V174L792 180M1092 138H1114V360H1092','ds-call')+
    path('M515 131H544M516 127H543','ds-portglass')+
    path('M562 171H692M711 170L742 187V337M887 177V325M916 138H1041M916 360H1041','ds-wayline')+
    many(3,k=>rect(500+k*18,302,13,13,'ds-rack',2)+rect(500+k*18,325,13,12,'ds-rack',2))+
    icon('dock',526,361,.85)+rect(600,218,36,21,'ds-rack',4)+many(4,a=>rect(603+(a%2)*21,208+Math.floor(a/2)*34,10,7,'ds-rack',2))+
    rect(585,344,55,13,'ds-rack',3)+rect(618,319,20,20,'ds-rack',2)+
    [240,296,352].map(y=>rect(671,y-8,31,16,'ds-bunk',3)+rect(673,y-6,7,12,'ds-head',1)+icon('wc',689,y+21,.61)).join('')+
    [269,320].map(y=>rect(773,y-9,29,18,'ds-bunk',3)+rect(794,y-7,6,14,'ds-head',1)+icon('wc',816,y,.62)).join('')+
    rect(798,198,23,37,'ds-bunk',3)+rect(800,224,19,9,'ds-head',2)+rect(797,162,8,24,'ds-rack',2)+icon('wc',838,222,.54)+
    icon('ladder',1069,138)+icon('ladder',1069,360);
   d.pin('ladder',1112,241,'机库梯','TO BAY','middle','lift');
   d.doors=door(486,249)+door(522,209,false,22)+door(526,293,false)+door(526,347,false,19)+door(618,184,false,22)+
    [240,296,352].map(y=>door(716,y,true,14)+door(683,y+13,false,10)).join('')+
    [269,320].map(y=>door(750,y,true,14)+door(807,y,true,10)).join('')+door(810,154,false,20)+door(828,222,true,10)+
    door(914,138)+door(914,360);
   d.vertical={bridge:[262,244],control:[354,353],commandSeat:[423,145],window:[517,68],dock:[493,410],outer:[565,408],corridor:[630,100],recreation:[612,285],crew:[694,411],captain:[782,86],aft:[887,242],ladder:[1107,250]};
   d.summary=['舰艏朝左。门厅左舷是气闸，右舷是舷窗和主廊。穿过主廊到后廊，两侧各有一处机库梯。','Port airlock and starboard window at the foyer. Follow the starboard hall aft for the two hangar ladders.'];
   d.info={bridge:['前排中央驾驶，左舷炮控、右舷副驾。舰长位独立居中靠后。','Pilot in front, port gunner and starboard co-pilot. The captain sits behind, on centreline.'],
    pilot:['前排中央驾驶席。','Pilot forward on centreline.'],copilot:['右舷副驾驶席。','Starboard co-pilot station.'],
    commandSeat:['舰长位在前排三席后方，位于中线。','Command seat behind the pilot, on centreline.'],
    window:['门厅右舷观察窗，向后接主廊。','Starboard observation window at the foyer.'],
    corridor:['主廊沿右舷通过娱乐室，后接船员舱的横廊。','Starboard passage past recreation to the crew cross-passage.'],
    aft:['后廊从舰长室外分向机库两侧的梯道。','Aft passage to the port and starboard hangar ladders.'],
    recreation:['餐桌与娱乐设施位于同一舱室，从右舷主廊进入。','Recreation and dining share one room off the starboard hall.'],
    crew:['三间靠近娱乐室，另两间在横廊后侧。','Three cabins beside recreation, two aft of the cross-passage.'],
    captainWC:['舰长室靠后廊端的小卫浴。','Smaller private head at the aft end of the captain’s cabin.'],
    crewWC:['船员舱各自带卫浴，三间在舷侧，两间在舱尾。','Individual heads. Three outboard and two aft.'],
    captain:['舰长室沿左右舷方向延伸，门向右舷后廊开。独立卫浴在靠舰艉一侧。','The door faces the starboard aft passage. Compact private head on the aft wall.'],
    ladderS:['右舷梯通往下层机库整备室。','Starboard ladder to the hangar ready room.'],
    ladderP:['左舷梯通往下层机库整备室。','Port ladder to the hangar ready room.']};
  }
  d.hints={...d.hints,wash:['船员舱各设一处独立卫浴，舰长室另有一间较小的卫浴。','Five crew heads and a smaller head in the captain’s cabin.'],stores:med?['医疗补给货格 4 SCU，机库货格合计 64 SCU。','4 SCU medical supplies and 64 SCU in the hangar.']:cargo?d.summary:['机库两侧各 32 SCU。','32 SCU each side of the hangar.'],
    bunks:['各船员独立舱位及舰长室。','Individual crew cabins and captain’s quarters.']};
  d.info={...d.info,control:low?['舰艏设左右舷遥控炮塔的操作席。','Remote turret stations for port and starboard.']:['舰桥炮控席与下层炮控席分开。','Bridge station, separate from the lower stations.'],readyS:['右舷整备室，有机库门控制。','Starboard ready room with hangar controls.'],readyP:['左舷整备室，有机库门控制。','Port ready room with hangar controls.'],outer:med?['出舱电梯与医疗升降台为两套设备。','The crew lift is separate from the medical lift.']:cargo?['出舱电梯与中央货梯为两套设备。','The crew lift is separate from the central cargo lift.']:['出舱电梯位于工程舱后方。','The crew lift is aft of engineering.'],dock:['上层左舷对接气闸。','Upper deck, port airlock and docking collar.'],grid:['尾部机库的独立货格为 64 SCU。','The hangar has a separate 64 SCU cargo grid.']};
  return d
 }
 const options={};
 const matrices={galaxy};
 const categories={exit:'exits',lift:'exits',bay:'stores',amber:'guns',med:'med',bed:'bunks'};
 function tagged(d,k,topic){
  const t=d.tags[k]??categories[(d.rooms.find(r=>r.k===k)||d.ann.find(r=>r.k===k))?.cls]??'';
  return t.split(' ').includes(topic)
 }
 const allRooms=(d,topic)=>d.rooms.filter(q=>tagged(d,q.k,topic));
 const count=(d,topic)=>d?allRooms(d,topic).length:0;
 // The Syulen is a tail-sitter. Neither the shell nor the cabin plan is
 // rotated to imitate the other ships. Both panes use a uniform fit.
 let syulenHull=''
 function syulenSection(){
  if(syulenHull)return syulenHull
  const ink=['#6aa6dc','#b798fa','#82f9ff','#ffca84']
  const line=['#90bcff','#d7c1ff','#bdffff','#ffe4b3']
  const co=Math.cos(.265),si=Math.sin(.265),pitch=.207
  const project=([x,y,z])=>{
   const a=x*co-y*si,b=y*co+x*si
   return [208+16.75*a,404+16.75*(b*Math.sin(pitch)-z*Math.cos(pitch)),b*Math.cos(pitch)+z*Math.sin(pitch)]
  }
  let body=''
  if(typeof SLArmPlot!=='undefined'&&SLArmPlot.syulenBody){
   const faces=SLArmPlot.syulenBody().faces.map(({points,ink})=>{
    const xyz=points.map(project)
    return {xyz,ink,z:xyz.reduce((s,v)=>s+v[2],0)/xyz.length}
   }).sort((a,b)=>a.z-b.z)
   for(const {xyz,ink:k,z} of faces){
    const shape='M'+xyz.map(([x,y])=>x.toFixed(1)+' '+y.toFixed(1)).join('L')+'Z'
    const edge=k>1?.63:z<0?.23:.51
    body+='<path d="'+shape+'" fill="'+ink[k]+'" fill-opacity="'+(k===2?.28:k===3?.53:z<0?.075:.155)+'" stroke="'+line[k]+'" stroke-width=".94" stroke-opacity="'+edge+'"/>'
   }
  }else{
   // A compact vertical fallback also works in the standalone map viewer.
   body='<g fill="#988ae333" stroke="#c7b4ef"><path d="M208 76L171 145 154 186 156 293 177 326 208 349 239 326 260 293 262 186 245 145Z"/>'+
    [-1,1].map(s=>'<path transform="translate(208 0) scale('+s+' 1)" d="M45 205L102 242 177 128 145 305 184 390H148L107 323 46 284Z"/>').join('')+
    '<path d="M166 168L199 310 166 448H137L148 295Z"/></g>'
  }
  const pad='<ellipse cx="208" cy="403" rx="201" ry="46" stroke="#bc99f85c" stroke-dasharray="3 7"/>'+
   '<ellipse cx="208" cy="403" rx="174" ry="37" stroke="#84e7e755"/>'+
   many(3,j=>{
    const a=j*2*Math.PI/3,[x,y]=project([11.57*Math.sin(a),11.57*Math.cos(a),0])
    return '<g data-landing-leg="'+j+'"><ellipse cx="'+x+'" cy="'+y+'" rx="26" ry="6" fill="#b2eeff30" stroke="#bae8ff96"/>'+
     '<path d="M208 403L'+x+' '+y+'" stroke="#c6d8ff68" stroke-dasharray="5 6"/></g>'
   })
  syulenHull='<g data-sl-hull="syulen" data-bow="up" pointer-events="none">'+pad+body+'</g>'
  return syulenHull
 }
 let hyunHull=''
 function hyunSection(){
  if(hyunHull)return hyunHull
  const colors=['#3d6394','#9b8acb','#77e7f4','#ffc89a'],edges=['#8eb3dc','#cfb8fa','#b6ffff','#ffdcaa']
  const co=Math.cos(-.21),si=Math.sin(-.21),pitch=.067
  const project=([x,y,z])=>{
   const a=x*co-y*si,b=y*co+x*si
   return [207+10.5*a,410+10.5*(b*Math.sin(pitch)-z*Math.cos(pitch)),b*Math.cos(pitch)+z*Math.sin(pitch)]
  }
  let body=''
  if(typeof SLArmPlot!=='undefined'&&SLArmPlot.hyunBody){
   const faces=SLArmPlot.hyunBody().faces.map(({points,ink})=>{
    const xyz=points.map(project)
    return {xyz,ink,z:xyz.reduce((s,v)=>s+v[2],0)/xyz.length}
   }).sort((a,b)=>a.z-b.z)
   for(const {xyz,ink:k,z} of faces){
    const shape='M'+xyz.map(([x,y])=>x.toFixed(1)+' '+y.toFixed(1)).join('L')+'Z'
    const edge=k>1?.77:z<0?.22:.51
    body+='<path d="'+shape+'" fill="'+colors[k]+'" fill-opacity="'+(k===2?.47:k===3?.74:z<0?.155:.46)+'" stroke="'+edges[k]+'" stroke-width=".87" stroke-opacity="'+edge+'"/>'
   }
  }else{
   body='<path d="M18 406L34 260 100 147 162 93 224 73 303 128 392 407H341L283 306 247 195 179 172 97 324 52 406Z" stroke="#cbb8ff" fill="#9175c159"/>'
  }
  const pad='<ellipse cx="207" cy="410" rx="203" ry="26" fill="none" stroke="#b9aaff80" stroke-dasharray="3 7"/>'+
   '<ellipse cx="207" cy="410" rx="172" ry="19" fill="none" stroke="#84e7e755"/>'
  hyunHull='<g data-sl-hull="hyun" data-bow="up" pointer-events="none">'+pad+body+'</g>'
  return hyunHull
 }
  function hyunSheet(d,{en,portrait,topic,focus,width,height,clear,side}){
  // The two sides have separate access. Deck controls follow the cabin side only.
   const W=Math.max(1,(width||1200)-(side||0)),H=height||510,h=Math.max(1,H-(clear||0))
   const say=(zh,us)=>en?us:zh,sel=d.level,names=d.levels,serial=i=>'L'+(i+1)
   const ice='#8ceee7',violet='#c4baff',gold='#ffcf91',steel='#83a5c9',ink='#10213b',white='#f2f8ff'
   const txt=(x,y,s,size,fill=white,anchor='middle',weight=620)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+fill+'" font-size="'+size+'" font-weight="'+weight+'">'+esc(s)+'</text>'
   const path=(curve,c=steel,w=1.6,f='none',extra='')=>'<path d="'+curve+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+f+'" '+extra+'/>'
   const rect=(x,y,w,h,r,color,line=steel,sw=1.4)=>path(square(x,y,w,h,r),line,sw,color)
   const dot=(x,y,r,c,edge='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+edge+'" stroke-width="2"/>'
   const grad=(key,a,b)=>'<linearGradient id="hyn-'+key+'" x2=".22" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>'
   const defs='<defs>'+grad('deck','#223958','#12233e')+grad('seat','#68548d','#342d50')+grad('window','#6bbfcb','#1a3e60')+
    '<pattern id="hyn-floor" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 0H22V22" fill="none" stroke="#90c4d7" stroke-width="1.3" opacity=".13"/></pattern></defs>'
   const heading=(s)=>path('M16 51H126M16 51h37',steel,1.2)+path('M16 51h33',ice,3.5)+txt(16,35,s,26,ice,'start')
   const points=[[239,342],[261,283],[282,222],[306,154]]
   const tag=i=>{
    const [x,y]=points[i],active=sel===i,c=active?ice:'#8eabd1',text=active?'#0c2436':white
    const ti=say(...names[i]),size=en&&ti.length>9?18:21
    return '<g class="ds-room" role="button" tabindex="0" data-floor="'+serial(i)+'" data-sl="deck:'+i+'" aria-label="'+esc(serial(i)+' '+ti)+'" aria-pressed="'+active+'">'+
     path('M174 '+y+'H'+(x-39),c,active?3:1.7)+
     '<g transform="translate('+x+' '+y+') rotate(19.5)">'+rect(-38,-21,76,42,9,active?'#226478':'#183056',c,active?3:1.6)+
     path('M-31 5H-15V-9H-27V2M31 5H15V-9H27V2M-29 12H28',c,1.7)+
     '</g>'+rect(12,y-26,166,52,8,active?ice:'#132742',c,active?2:1.35)+
     txt(35,y+8,serial(i),22,text)+txt(114,y+7,ti,size,text)+
     '<path class="ds-space" d="'+square(12,y-26,166,52,8)+'" color="'+c+'"/><rect x="8" y="'+(y-29)+'" width="172" height="58" fill="transparent"/></g>'
   }
   const overview='<g data-section="vertical">'+heading(say('登船侧 · 四层剖面','CABIN  /  SECTION'))+
     '<g transform="translate(152 0)" opacity=".76">'+hyunSection()+'</g>'+
     [3,2,1,0].map(tag).join('')+
     '<g pointer-events="none" data-shaft="L1 L2 L3 L4">'+
     path('M236 352L310 143','#07162c',15)+path('M236 352L310 143',ice,2.5)+
     points.map(([x,y],i)=>dot(x,y,sel===i?8:5.6,sel===i?ice:ink,ice)).join('')+
     path('M309 132l-9 8m9 -8l2 11M232 359l-2 -10m2 10l10 -7',ice,3)+
     path('M268 387L241 407H86',ice,2)+dot(268,387,5,ice)+txt(87,397,say('坡道入口','Board here'),21,ice,'start')+
     '<g data-external="true">'+path('M493 292L545 329V404L526 423H338',gold,1.9)+dot(493,292,5,gold)+
     rect(222,416,366,60,10,'#211f34',gold,1.3)+
     txt(405,440,say('船外货架   32 SCU','EXTERNAL GRID   32 SCU'),20,gold)+
     txt(405,465,say('独立矿袋   4 × 8 SCU','ORE PODS   4 × 8 SCU'),20,gold)+'</g>'+
     txt(94,460,say('着陆姿态','LANDED'),20,steel)+'</g></g>'
   // Local plan axes are fixed to the entrance, independent of lift travel.
   const outline=[
    'M312 135H408L480 175 508 222V326L460 380 415 394H305L260 380 212 326V222L240 175Z',
    'M318 86H402L450 116 503 126 536 181V298L499 347 433 378 405 407H315L287 378 221 347 184 298V181L217 126 270 116Z',
    'M319 80H401L487 113 535 183V301L485 358 406 402H314L235 358 185 301V183L233 113Z',
    'M318 70H402L470 113 522 180 500 287 448 369 405 396H315L272 369 220 287 198 180 250 113Z'
   ][sel]
   const floor=path(outline,'#536792',2,'#0b1c34','transform="translate(0 8)"')+path(outline,steel,3,'url(#hyn-deck)')+
     '<g transform="translate(360 249) scale(.947) translate(-360 -249)">'+path(outline,'#6a7ca6',1.5,'url(#hyn-floor)')+'</g>'+
     path('M339 296H381L393 314H327ZM354 268l6 -6 6 6m-12 10 6 -6 6 6',ice,2.3,'#28465d')+
     path('M314 382L270 360 243 320 M406 382L450 360 477 320','#597393',2)
   const art={},pins={}
   const box=(key,pin,hue,diagram)=>{art[key]=diagram;pins[key]=[...pin,hue]}
   const lift=rect(302,309,116,86,22,'#193d54',ice,2.6)+rect(310,317,100,70,19,'#152c44',ice,1.5)+
    many(5,i=>path('M324 '+(331+i*10)+'H396','#558a9f',1.3))+
    path('M344 372V333l-11 11m11 -11 11 11 M376 333V372l-11 -11m11 11 11 -11',white,4)+path('M334 307H386',ice,5)
   box('lift',[402,366],ice,lift)
   if(sel===0){
    box('ramp',[318,81],ice,
     path('M302 126L320 60H400L418 126Z',ice,2.6,'#163652')+
     many(7,i=>path('M'+(325-i*2.1)+' '+(64+9*i)+'h'+(70+4.2*i),'#9ddfef',3.4))+
     path('M300 116L315 60M420 116L405 60',violet,2.5))
    box('airlock',[305,148],ice,rect(292,119,136,66,14,'#112437',steel,2.3)+
     rect(299,126,122,52,12,'#1a435b',ice,2.4)+
     path('M360 126V178M305 146H339V159H305M415 146H381V159H415',ice,2.6)+
     path('M432 142l14 8 -14 9Z',violet,1.5,'#926bf0')+path('M334 187H386',ice,4))
    const panel=rect(224,222,62,85,9,'#263753',violet,2)+rect(231,229,48,70,8,'#1d2e4c',steel,1.3)+
     many(3,i=>path('M240 '+(245+15*i)+'h29',steel,2.3))+path('M236 292H255',ice,3)
    box('modules',[238,256],violet,panel+'<g transform="translate(720 0) scale(-1 1)">'+panel+'</g>')
    art.service=rect(255,182,50,34,6,'#223450',steel)+
     many(5,i=>path('M262 '+(188+i*5)+'h35',violet,1.4))
    box('rack',[458,201],violet,rect(414,182,50,34,6,'#393064',violet,1.6)+
     path('M424 190v19m9 -19v19m10 -19v19m11 -17v12',white,2.2)+path('M420 187H458M420 211H458','#b596fd',2))
   }else if(sel===1){
    const bank='<g>'+rect(209,160,88,143,15,'#303153',violet,2.3)+
     many(3,i=>rect(217,168+i*44,72,39,6,'#19294a',violet,1.25)+
      rect(224,175+i*44,43,25,5,'#384d76','#839cbc',1.6)+
      many(3,j=>path('M'+(232+13*j)+' '+(180+i*44)+'v14',ice,2.3))+
      dot(277,186+i*44,4,ice))+path('M207 242V212M250 300H276',ice,3.2)+'</g>'
    box('eng',[211,221],violet,bank+'<g transform="translate(720 0) scale(-1 1)">'+bank+'</g>'+
     rect(297,109,126,84,23,'#362f58',violet,2.5)+
     rect(311,119,98,65,19,'#1a2747',violet,1.8)+
     path('M316 146H404M316 165H404M316 133H404M333 155H386','#bb8ffa',2.2)+path('M221 274H284M221 283H284',gold,4)+
     path('M316 204H404M322 211H398',steel,1.8))
    box('panel',[502,314],ice,
     path('M238 301H289L313 322 294 352 256 334ZM482 301H431L407 322 426 352 464 334Z',ice,2,'#214560')+
     path('M260 310L287 335M276 309l18 15M460 310L433 335M444 309l-18 15',ice,2))
    box('fire',[302,287],'#ffa28c',
     rect(295,272,16,36,6,'#ab575c','#ffc4ad',1.6)+path('M298 265H310L314 269M298 282H310','#ffcfbc',2.4))
   }else if(sel===2){
    box('window',[390,133],ice,path('M318 113L336 94H384L402 113 392 150H328Z',ice,2.1,'url(#hyn-window)')+
     path('M313 109L323 146H315ZM407 109L397 146H405Z',gold,1.2,'#f2be7d')+rect(329,152,61,14,4,'#8a6859',gold))
    box('wc',[243,152],violet,rect(229,131,87,86,16,'#2d3054',violet,2.2)+
     path('M236 183H305M276 144H296V157H276ZM281 161V170H293V161M275 213H302V189H275',violet,2.2)+
     dot(286,158,9,'#12233c',violet)+dot(244,163,6,'#24364d',white)+path('M257 208H294','#b28bff',3.2))
    box('bunk',[211,274],violet,rect(198,230,124,81,16,'#3c365c',violet,2.7)+
     rect(205,237,109,67,12,'#8f8eb872','#cfc9f5',1.4)+rect(212,244,26,53,6,'#c8c9e4',white)+
     path('M248 239L253 258 246 298H306L313 294V246L302 239Z',violet,1.5,'#5f648a')+
     path('M260 244L263 266 256 295M318 246V294',white,1.6))
    box('mess',[499,195],gold,rect(431,152,72,153,14,'#403446',gold,2)+
     dot(455,171,8,'#aa8b78',gold)+dot(478,171,8,'#aa8b78',gold)+
     rect(440,190,54,55,8,'#162741',gold,1.9)+path('M449 200H485V226H449ZM460 236H482',gold,2)+
     rect(441,257,51,38,7,'#25334b',gold,1.5)+path('M466 265H483V280',gold,2))
   }else{
    box('canopy',[258,131],ice,
     path('M218 181L265 116 320 81H400L455 116 502 181 450 173 405 131H315L270 173Z',ice,2.5,'url(#hyn-window)')+
     path('M305 95L317 131M415 95L403 131M269 115L280 164M451 115L440 164','#18344c',4)+
     path('M330 92H390M252 153l20 -26M468 153l-20 -26',white,2))
    const screen=path('M243 207L299 178 317 230 276 278Z',violet,2.4,'#232b51')+
     path('M254 210L295 189 304 224 278 257Z',ice,1.7,'#215067')+
     many(4,i=>path('M'+(266+i*4)+' '+(213+7*i)+'l20 -10','#8ccdff',2))
    box('bay',[265,217],violet,screen+'<g transform="translate(720 0) scale(-1 1)">'+screen+'</g>')
    box('pilot',[398,241],gold,
     dot(360,166,21,'#462f76',violet)+dot(360,166,12,'#293452',white)+
     path('M360 140V155M336 166H348M372 166H384',violet,2)+
     rect(318,196,84,87,20,'url(#hyn-seat)',white,2.5)+
     rect(326,208,68,66,14,'#594962',gold,1.6)+rect(332,215,56,33,9,'#203454','#f3c590',1.7)+
     path('M318 234H309V262H318M402 234H411V262H402M333 263H387',white,3)+
     path('M360 285l14 9 -14 9 -14 -9Z',violet,1.8,'#7448bb'))
   }
   // All four plans are aligned to the boarding entrance at six o'clock.
   const face=s=>'<g transform="rotate(180 360 240)">'+s+'</g>'
   const labels=[
    {ramp:[0,404],airlock:[1,354],modules:[1,204],rack:[0,280],lift:[0,122]},
    {eng:[1,257],panel:[0,222],fire:[1,145],lift:[0,99]},
    {bunk:[1,174],wc:[1,327],mess:[0,236],window:[0,370],lift:[0,110]},
    {pilot:[0,245],canopy:[1,365],bay:[1,227],lift:[0,110]}
   ][sel]
   const room=q=>{
    const k=q.k,[x0,y0,hue]=pins[k],[side,py]=labels[k],x=720-x0,y=480-y0
    const active=focus===k||tagged(d,k,topic)
    const c=active?white:hue,px=side?633:87,edge=side?552:168,sign=side?1:-1
    const label=say(q.zh,q.en),caption=q.en.toUpperCase()
    return '<g class="ds-room hy-room'+(active?' picked':'')+'" data-room="'+k+'" data-sl="room:'+k+'" role="button" tabindex="0" aria-label="'+esc(label)+'" aria-pressed="'+active+'" color="'+c+'">'+
     '<title>'+esc(d.info[k][en?1:0])+'</title>'+face(art[k])+
     path('M'+x+' '+y+'L'+(edge-11*sign)+' '+py+'H'+edge,'#091626',5.5)+
     path('M'+x+' '+y+'L'+(edge-11*sign)+' '+py+'H'+edge,c,active?3.5:1.9)+
     dot(x,y,active?7:5,ink,c)+
     rect(px-81,py-31,162,62,8,active?'#225274':'#12213a',c,active?3.2:1.4)+
     '<path class="ds-space" d="'+square(px-81,py-31,162,62,8)+'"/>'+
     txt(px,py+(en?7:0),label,en&&label.length>9?19:en&&label.length>8?21:25,white)+
     (en?'':txt(px,py+21,caption,17,c))+
     '<rect data-hit="'+k+'" x="'+(px-82)+'" y="'+(py-39)+'" width="164" height="78" fill="transparent"/></g>'
   }
   const detail='<g data-section="cabin">'+heading(serial(sel)+'   /   '+say(...names[sel]))+
    txt(705,34,say('舱内平面 · 示意','DECK PLAN'),21,steel,'end')+face(floor+(art.service||''))+d.rooms.map(room).join('')+
    txt(360,468,say('各层同向   /   下方为一层登船侧','L1 ENTRANCE AT BOTTOM'),21,steel)+'</g>'
   const fit=(s,x,y,w,h,bw,bh)=>{
    const scale=Math.min(w/bw,h/bh)
    return '<g transform="translate('+(x+(w-bw*scale)*.5)+' '+(y+(h-bh*scale)*.5)+') scale('+scale+')" stroke-linejoin="round">'+s+'</g>'
   }
   const sw=Math.min(W,h*2.82),x=(W-sw)*.5,part=portrait?h*.512:sw*.455
   const panes=portrait?fit(overview,0,0,W,part,604,490)+fit(detail,0,part,W,h-part,720,490):
     fit(overview,x,0,part,h,604,490)+fit(detail,x+part,0,sw-part,h,720,490)
   return '<svg xmlns="http://www.w3.org/2000/svg" class="ds-plan ds-rocket" data-axis="'+(portrait?'vertical':'wide')+'" data-deck="'+serial(sel)+'" viewBox="0 0 '+(width||W)+' '+H+'" preserveAspectRatio="xMidYMid meet" role="group" aria-label="'+say('混元四层舱图','Hyūn deck plans')+'">'+defs+panes+'</svg>'
  }
 function syulenSheet(d,{en,portrait,topic,focus,width,height,clear,side}){
  const W=(width||1200)-(side||0),H=height||510,h=H-(clear||0),stacked=portrait
  const say=(z,e)=>en?e:z
  const tint='#90f7f0',lav='#d8c2ff',warm='#ffc885',edge='#8c98df'
  const selected=d.level,labels=d.levels
  const serial=(i)=>'L'+(i+1)
  const color=(k)=>({airlock:tint,grid:warm,rack:lav,lift:tint,desk:warm,bunk:lav,wc:tint,pilot:warm,canopy:lav})[k]
  const txt=(x,y,msg,s,fill='#edf6ff',anchor='middle',wide=0)=>
   '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+fill+'" font-size="'+s+'" font-weight="620" letter-spacing="'+wide+'" stroke="#0c152c" stroke-opacity=".88" stroke-width="3.2" paint-order="stroke">'+esc(msg)+'</text>'
  const line=(str,stroke=edge,w=1.55,fill='none',more='')=>'<path d="'+str+'" stroke="'+stroke+'" stroke-width="'+w+'" fill="'+fill+'" '+more+'/>'
  const dia=(x,y,r)=>'M'+x+' '+(y-r)+'l'+r+' '+r+' -'+r+' '+r+' -'+r+' -'+r+'Z'
  const defs='<defs>'+
   '<linearGradient id="su-hold" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#252350"/><stop offset=".5" stop-color="#142438"/><stop offset="1" stop-color="#484580"/></linearGradient>'+
   '<linearGradient id="su-inner" x1="0" x2=".9" y1="0" y2=".8"><stop stop-color="#465587"/><stop offset=".47" stop-color="#21365b"/><stop offset=".8" stop-color="#182637"/><stop offset="1" stop-color="#373c6a"/></linearGradient>'+
   '<linearGradient id="su-glass" x1=".35" x2=".6" y1="0" y2="1"><stop stop-color="#90f9fe" stop-opacity=".85"/><stop offset=".61" stop-color="#708ec7" stop-opacity=".3"/><stop offset="1" stop-color="#88cafc" stop-opacity=".48"/></linearGradient>'+
   '<radialGradient id="su-orbit"><stop stop-color="#597aac" stop-opacity=".56"/><stop offset="1" stop-color="#3c2b79" stop-opacity="0"/></radialGradient>'+
   '</defs>'
  const levelTag=(i)=>{
   const y=[263,208,154][i],active=selected===i,ch=active?tint:lav
   const region=active?'#60e6dc59':'#27315970'
   return '<g class="ds-room" tabindex="0" role="button" data-sl="deck:'+i+'" data-floor="L'+(i+1)+'" aria-label="'+esc(serial(i)+' '+say(...labels[i]))+'" aria-pressed="'+active+'">'+
    '<title>'+esc(say(...labels[i]))+'</title>'+
    line('M157 '+(y-23)+'l28 -7h45l28 7v42l-28 8h-45l-28 -8Z',ch,active?2.6:1.3,region)+
    line('M157 '+(y+17)+'l28 7h45l28 -7M161 '+(y-15)+'h17m59 0h18',ch,2)+
    (active?line('M177 '+(y+20)+'h62',tint,5):'')+
    line('M260 '+y+'h90l8 -8h28',ch,active?2.4:1.35)+
    '<path d="'+square(379,y-25,85,49,11)+'" class="ds-space" color="'+ch+'"/>'+
    line(square(382,y-22,79,43,9),ch,active?2:1,active?tint:'#151f39')+
    '<text x="422" y="'+(y+9)+'" font-size="29" text-anchor="middle" fill="'+(active?'#102d3a':'#ede8ff')+'">'+serial(i)+'</text>'+
    '<rect x="364" y="'+(y-26)+'" width="112" height="53" fill="transparent"/></g>'
  }
  const hero='<g data-section="vertical">'+
   '<ellipse cx="213" cy="241" rx="229" ry="226" fill="url(#su-orbit)"/>'+
   line('M208 52V402',tint,1.3,'none','stroke-dasharray="4 7" opacity=".54"')+
   line('M200 55L208 43L216 55',tint,2.6)+
   txt(208,29,say('舰艏朝上   /   BOW','BOW UP'),23,tint,'middle',1.1)+
   syulenSection()+[2,1,0].map(levelTag).join('')+
   '<g pointer-events="none" data-shaft="L1 L2 L3">'+
   line('M200 129V289h16V129Z',tint,1.2,'#032c45c9')+
   many(20,n=>line('M203 '+(134+n*7.9)+'h10','#9eeaf5aa',1.1))+
   many(3,n=>line(dia(208,[263,208,154][n],8),'#c5f9ff',1.8,n===selected?'#ffffff':'#267a97'))+
   line('M202 143l6 -5 6 5M202 276l6 5 6 -5',tint,2.1)+
   '</g></g>'
  // Independent, foreshortened cutaway of the selected cabin. The wall,
  // deck ring and fittings are separate solids, not a stretched side view.
  const poly=(pts,z=0)=>'M'+pts.map(([x,y])=>x.toFixed(1)+' '+(y-z).toFixed(1)).join('L')+'Z'
  const band=(p,z,hue,top,side='#151833',w=1.8)=>{
   let out=''
   for(let n=0;n<p.length;n++){
    const a=p[n],b=p[(n+1)%p.length]
    if(a[0]<b[0])continue
    out+=line(poly([a,b,[b[0],b[1]+z],[a[0],a[1]+z]]),hue,1,side)
   }
   return out+line(poly(p),hue,w,top)
  }
  const oct=(x,y,rx,ry,cut=.34)=>[
   [x-rx*(1-cut),y-ry],[x+rx*(1-cut),y-ry],[x+rx,y-ry*(1-cut)],[x+rx,y+ry*(1-cut)],
   [x+rx*(1-cut),y+ry],[x-rx*(1-cut),y+ry],[x-rx,y+ry*(1-cut)],[x-rx,y-ry*(1-cut)]
  ]
  const ring=(r,y=246)=>Array.from({length:12},(_,j)=>{const a=(j+.5)*Math.PI/6;return [320+r*Math.cos(a),y+.735*r*Math.sin(a)]})
  const slab=band(ring(182),21,'#93addd','url(#su-inner)','#252550',2.2)+
   [175,161,108,96].map(r=>line(poly(ring(r)),'#b8b7f690',1.2)).join('')+
   many(12,n=>line(poly([ring(164)[n],ring(107)[n]]),'#94a0db84',1.2))+
   many(6,n=>line(poly([ring(177)[2*n],ring(177)[2*n+1]]),n%2?tint:lav,2.7))+
   many(4,n=>line('M'+(302+n*12)+' 319v36','#afc6fd66',1.1))
  const wall=many(6,n=>{
   const a=ring(177)[n+5],b=ring(177)[n+6],x=a[0],y=a[1],u=b[0],v=b[1]
   const stripe=(t,h)=>[x+(u-x)*t,y+(v-y)*t-h]
   return line(poly([a,b,[u,v-49],[x,y-49]]),'#93a4ce',1.35,'url(#su-hold)')+
    line(poly([stripe(.08,5),stripe(.92,5),stripe(.92,35),stripe(.08,35)]),'#7186b6',1.1,'#14204380')+
    line('M'+stripe(.06,43)+'L'+stripe(.94,43),n%2?lav:tint,2.5)+
    many(3,i=>line('M'+stripe(.56+i*.12,12)+'L'+stripe(.56+i*.12,22),'#748fc6',1.5))
  })
  const liftY=selected===2?308:239
  const lift=band(oct(320,liftY,47,33),10,tint,'#194158')+
   line(poly(oct(320,liftY,38,26)),tint,1,'#22495e')+
   many(4,n=>line('M296 '+(liftY-12+8*n)+'h48','#85c8e266',1.3))+
   line('M307 '+(liftY+12)+'v-22l-7 7m7 -7 7 7m18 -9v22l7 -7m-7 7 -7 -7',tint,3.3)
  const objects={lift}
  if(selected===0){
   // Three two-box pairs belong outside the pressure hull.
   const crate=(x,y)=>band(oct(x,y,18,12,.25),17,warm,'#805a44','#473442')+
    line('M'+(x-12)+' '+(y-7)+'l24 14m0 -14l-24 14m-2 10v9m28 -9v9',warm,1.4)
   objects.grid='<g data-external-scu="6">'+[[155,271],[494,118],[499,300]].map(([x,y],j)=>
    '<g data-rack="'+j+'">'+line('M'+(x-11)+' '+(y+18)+'l35 12 17 -16',warm,3.8)+crate(x-13,y-13)+crate(x+13,y+13)+'</g>').join('')+'</g>'
   objects.airlock=band(oct(320,366,57,33),11,tint,'#172440')+
    line('M273 374v-55l14 -17h66l14 17v55Z',tint,2.1,'url(#su-hold)')+
    line('M282 375v-51l11 -11h54l11 11v51M320 313v60M293 345h17m20 0h17',tint,2.4)+
    many(4,n=>line('M'+(282-n*2)+' '+(379+n*8)+'h'+(76+n*4),'#a7f7f6',4.2))
   objects.rack=band(oct(218,173,38,44),12,lav,'#272849')+
    line('M179 180l21 -70h48l9 12 -17 79h-53Z',lav,1.8,'#222640')+
    many(3,n=>line('M'+(198+n*15)+' 185l5 -31 -3 -4 4 -15 4 1 2 -13 4 2 -3 26 -3 5 -4 29Z','#e5deff',1.3,'#9284c6'))+
    line('M183 169l64 0',lav,2)
  }else if(selected===1){
   objects.bunk='<g transform="rotate(20 205 193)">'+band(oct(205,193,42,77),21,lav,'#372d57')+
    band(oct(205,186,36,66),8,lav,'#8172a0')+band(oct(205,137,27,13),4,'#e9eaff','#bbb4d7')+
    line('M171 164h68v62l-10 19h-49l-9 -19Z',lav,1.6,'url(#su-inner)')+
    many(4,n=>line('M178 '+(174+11*n)+'l18 6h20l17 -6','#8f96b8',1.5))+'</g>'
   objects.wc=band(oct(427,174,44,48),22,tint,'#17283e')+
    line('M385 182V121l16 -28h47l20 24v64l-22 13v-54l-11 -20h-22l-13 20v57Z',tint,1.8,'url(#su-glass)')+
    band(oct(423,168,17,12),15,'#c4f7ff','#87b1cb')+line('M403 108h38M433 132v15m7 -15v10m-14 -10v10',tint,2)
   objects.desk=band(oct(395,315,58,25),8,warm,'#644b53')+
    line('M341 313l15 -12h75l13 12H341M352 322v15m85 -15v15',warm,1.5)+
    line('M378 311l-3 -25h39l2 25Z','#aee7ff',1.4,'#273c60')+
    line('M381 293h26m-24 5h13',tint,1.5)
  }else{
   objects.canopy=line('M202 181L229 105 291 64H349L411 105 438 181 395 157 320 139 245 157Z',lav,2.4,'url(#su-glass)')+
    line('M229 105L320 90 411 105M291 64L245 157M349 64L395 157M320 90V139M206 174L248 142 320 126 392 142 434 174',tint,1.8)
   const desk=[1,-1].map(s=>'<g transform="translate(320 0) scale('+s+' 1)">'+
    band(oct(95,232,38,47),18,lav,'url(#su-inner)')+
    line('M57 214l18 -49 51 12 8 42Z',tint,1.8,'#183b5c')+
    many(3,n=>line('M'+(75-n*3)+' '+(177+n*12)+'l'+(34+n*4)+' 4',tint,1.5))+
    line('M80 252l5 -20 20 4 -2 18Z','#baccff',1.5,'#515c91')+'</g>').join('')
   objects.pilot=desk+band(oct(320,232,56,38),12,warm,'#333151')+
    line('M285 233L279 176 295 148H345L361 176 355 233Z',warm,2.1,'url(#su-hold)')+
    line('M303 153h34l6 16h-46Z M292 181l19 14h18l19 -14 -5 40h-46Z',warm,1.9,'#8b6370')+
    band(oct(320,232,37,23),9,warm,'#694455')+
    line('M275 216v28m90 -28v28M257 152Q280 107 331 121m-11 -10l11 10 -14 6',warm,4)
  }
  const pins={
   airlock:[293,351,78,380],grid:[507,313,562,385],
   rack:[198,150,78,108],lift:selected===2?[343,316,562,339]:selected===1?[293,254,78,339]:[347,228,562,224],
   bunk:[184,169,78,126],wc:[449,145,562,105],desk:[439,308,562,344],
   pilot:[289,179,78,145],canopy:[367,95,562,98]
  }
  const room=q=>{
   const k=q.k,[px,py,x,y]=pins[k],left=x<320,edgeX=x+(left?71:-71),a=left?1:-1
   const active=focus===k||tagged(d,k,topic),hue=active?'#fff':color(k)
   const second=k==='grid'?'6 × 1 SCU':en?'':q.en.toUpperCase()
   const label=say(q.zh,q.en)
   return '<g class="ds-room su-room'+(active?' picked':'')+'" data-room="'+k+'" data-sl="room:'+k+'" role="button" tabindex="0" aria-label="'+esc(label)+'" aria-pressed="'+active+'" color="'+hue+'">'+
    '<title>'+esc(d.info[k][en?1:0])+'</title>'+objects[k]+
    line('M'+px+' '+py+'L'+(edgeX+10*a)+' '+y+'H'+edgeX,hue,active?3.4:2)+
    line(dia(px,py,active?8.5:6),hue,2,'#13263c')+
    line(square(x-72,y-34,144,68,11),hue,active?3.1:1.3,active?'#315c7c':'#122338eb')+
    '<path class="ds-space" d="'+square(x-72,y-34,144,68,11)+'"/>'+
    line('M'+(x-22)+' '+(y+33)+'h44',hue,active?5:2.7)+
    txt(x,y+(second?-2:8),label,en?23:26)+
    (second?txt(x,y+21,second,17,hue):'')+
    '<rect data-hit="'+k+'" x="'+(x-75)+'" y="'+(y-42)+'" width="150" height="84" fill="transparent"/></g>'
  }
  const detail='<g data-section="cabin"><ellipse cx="320" cy="236" rx="263" ry="204" fill="url(#su-orbit)"/>'+
   txt(320,35,serial(selected)+'   ·   '+say(...labels[selected]),28,tint,'middle',1.2)+
   slab+wall+d.rooms.map(room).join('')+'</g>'
  const fit=(content,x,y,w,h,bw,bh)=>{
   const scale=Math.min(w/bw,h/bh)
   return '<g transform="translate('+(x+(w-bw*scale)*.5)+' '+(y+(h-bh*scale)*.5)+') scale('+scale+')">'+content+'</g>'
  }
  const sw=Math.min(W,h*2.6),x=(W-sw)*.5,part=stacked?h*.507:sw*.439
  const panes=stacked?fit(hero,0,0,W,part,480,465)+fit(detail,0,part,W,h-part,640,440):
   fit(hero,x,0,part,h,480,465)+fit(detail,x+part,0,sw-part,h,640,440)
  return '<svg xmlns="http://www.w3.org/2000/svg" class="ds-plan ds-rocket" data-axis="'+(stacked?'vertical':'wide')+'" data-deck="'+serial(selected)+'" viewBox="0 0 '+(width||W)+' '+H+'" preserveAspectRatio="xMidYMid meet" role="group" aria-label="'+say('苏伦号竖向剖面','Syulen vertical section')+'">'+defs+panes+'</svg>'
 }
 function drawSheet(d,{en,portrait,topic,focus,width,height,clear,side:barInset}){
  if(d.hyun)return hyunSheet(d,{en,portrait,topic,focus,width,height,clear,side:barInset})
  if(d.rocket)return syulenSheet(d,{en,portrait,topic,focus,width,height,clear,side:barInset})
  const local=(z,e)=>en?e:z;
  const w=d.bw,h=d.bh,flip=portrait;
  const ht=flip?w:h,wt=flip?h:w,sign=flip?' transform="translate('+h+' 0) rotate(90)"':'';
  const at=(x,y)=>flip?[h-y,x]:[x,y];
  const frame=(x,y)=>{const [a,b]=at(x,y);return 'transform="'+xy(a,b)+'"'};
  const title=(n,x,y,active=false)=>{
   const {k,zh,en:e,symbol,cls}=n;
   const ink=n.arm?' data-arm="'+n.arm+'" color="'+esc(n.tint)+'"':'';
   if(n.kind){
    const high=hot(k),tint=topic!=='all'&&!high&&!active;
    const rank=active?500:high?150+n.rank:tint?-1:(n.previewRank??n.rank);
    const [rw,rh]=n.size;
    const zone=' data-rank="'+rank+'" data-role="'+(n.labelGroup||n.kind)+'" data-inside="'+Number(n.isZone)+'" data-zone-width="'+(flip?rh:rw)+'" data-zone-height="'+(flip?rw:rh)+'"';
    const angle=flip?' rotate(-90)':'';
    const src=en?t(0,4,'dr-main',e):t(0,-1,'dr-main',zh)+t(0,16,'dr-sub',e);
    return '<g'+ink+' data-deck-label="'+k+'" '+zone+' class="ds-label dr-label '+cls+(high?' marked':'')+(active?' active':'')+'" transform="'+xy(x,y)+angle+'">'+src+'</g>'
   }
   if((d.unlabelled.includes(k)||d.pinsOnly.includes(k))&&!n.side)return '';
   const small=d.compact.includes(k)||['outer','dock','module','ladder','lift'].includes(k);
   const angle=flip?' rotate(-90)':'';
   if(k==='controlP'||k==='controlS'){
    const tag=n.arm||e;
    const src=flip?t(0,4,'ds-z',tag):t(0,-1,'ds-z',tag)+t(0,17,'ds-e',en?e:zh+' '+e);
    return '<g'+ink+' data-deck-label="'+k+'" class="ds-label mini amber" transform="'+xy(x,y)+angle+'">'+src+'</g>'
   }
   const glyph=['outer','baydoor'].includes(k)&&!n.side;
   const stays={engineering:[396,232],wardP:[626,432],wardS:[626,66],readyP:[953,407],readyS:[953,86],grid:[1076,394],hold:[684,132],holdA:[684,366],crew:[688,84],refinery:[694,176],refineryB:[755,322],control:[x,y]};
   const place=flip?(d.vertical[k]||(d.galaxy&&stays[k])||[x,y]):[x,y];
   if((k==='wardP'||k==='wardS')&&!n.side&&flip)place[1]=k==='wardP'?462:36;
   if(glyph)return icon(symbol,x,y,1.15);
   if(k==='prep'&&!n.side)return icon('med',x,y,1);
   if(/^t1[SP]$/.test(k))return '<g class="ds-label med'+(hot(k)?' marked':'')+'" data-deck-label="'+k+'" transform="'+xy(x+14,y+5)+angle+'">'+t(0,0,'ds-z','T1')+'</g>';
   let a='';
   if(d.galaxy&&!d.galaxyUpper&&symbol&&k!=='module'&&k!=='lifeLift'&&k!=='dock'&&!small&&(!flip||k==='hangar')&&['engineering','bridge','control','hangar','lifeLift','medical'].includes(k)){
    a=icon(symbol,0,-31,0.94)
   }
   const anchor=flip?'middle':(n.side||'middle');
   const shortLift=flip&&k==='lifeLift';
   if(n.arm&&k==='control')a=t(0,-27,'ds-z',n.arm);
   const src=en?t(0,5,'ds-z en',shortLift?'LIFT':e,anchor):t(0,0,'ds-z',shortLift?'升降台':zh,anchor)+t(0,20,'ds-e',shortLift?'LIFE LIFT':e,anchor);
   return '<g'+ink+' data-deck-label="'+k+'" class="ds-label '+cls+(hot(k)?' marked':'')+(active?' active':'')+(small?' mini':'')+(n.side?' pin':'')+(['wardP','wardS'].includes(k)?' ward':'')+'" transform="'+xy(...place)+angle+'">'+a+src+'</g>'
  };
  const hot=k=>tagged(d,k,topic);
  const press=(q,b)=>'<g'+(q.arm?' data-arm="'+q.arm+'" color="'+esc(q.tint)+'"':'')+' class="ds-room '+q.cls+(q.kind&&!q.isZone?' ds-point':'')+(q.clutter?' dr-dot':'')+(hot(q.k)?' pinned':'')+(focus===q.k?' picked':'')+'" role="button" tabindex="0" data-kind="'+(q.kind||q.k)+'" data-room="'+q.k+'" data-sl="room:'+q.k+'" aria-pressed="'+(focus===q.k||hot(q.k))+'" aria-label="'+esc(local(q.zh,q.en))+'"><title>'+esc(local(q.zh+' / '+q.en,q.en))+'</title>'+b+'</g>';
  const outline=path(d.outline,'ds-shadow','transform="translate(0 9)"')+path(d.outline,'ds-body')+d.geometry;
  const rooms=d.rooms.map(q=>press(q,path(q.d,'ds-space')+(hot(q.k)||focus===q.k?path(d.masks[q.k]||q.d,'ds-hilite','fill="url(#ds-grating)"'):''))).join('');
  const labels=d.rooms.map(q=>title(q,q.x,q.y,focus===q.k)).join('');
  const pins=d.ann.map(q=>press(q,rect(q.x+(q.side==='start'?0:q.side==='end'?-120:-60),q.y-22,120,49,'ds-hit')+title(q,q.x,q.y,focus===q.k))).join('');
  const side=(x,y,txt)=>t(x,y,'ds-side',txt);
  const marks=flip?side(wt/2,21,local('△   舰艏  FORE','△  FORE'))+side(wt/2,ht-17,local('舰艉  AFT   ▽','AFT  ▽'))+side(59,160,local('左舷','PORT'))+side(wt-63,160,local('右舷','STBD')):
  side(125,103,local('◁   舰艏   FORE','◁  FORE'))+side(w-94,68,local('舰艉  AFT ▷','AFT  ▷'))+
  side(w*.43,34,local('右舷   STARBOARD','STARBOARD'))+side(w*.39,h-19,local('左舷   PORT','PORT'));
  const markers=d.surfaceVehicle?marks.replaceAll('艏','头').replaceAll('艉','尾').replaceAll('舰头','车头').replaceAll('舰尾','车尾').replaceAll('FORE','FRONT').replaceAll('AFT','BACK').replaceAll('左舷','左侧').replaceAll('右舷','右侧').replaceAll('PORT','LEFT').replaceAll('STARBOARD','RIGHT').replaceAll('STBD','RIGHT'):marks;
  const defs='<defs><linearGradient id="ds-body-gradient" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="currentColor" stop-opacity=".20"/><stop offset=".46" stop-color="currentColor" stop-opacity=".055"/><stop offset="1" stop-color="currentColor" stop-opacity=".16"/></linearGradient><pattern id="ds-grating" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0V10" stroke="currentColor" stroke-opacity=".51" stroke-width="2.6"/></pattern></defs>';
  const children='<g'+sign+'>'+outline+d.surface+rooms+'<g class="ds-ink">'+d.furniture+d.doors+labels+'</g>'+pins+'</g>'+markers;
  return '<svg xmlns="http://www.w3.org/2000/svg" class="ds-plan'+(d.idris?' ds-idris':'')+(d.catalog?' dr-plan':'')+(topic==='all'?'':' focusing '+topic)+'" viewBox="0 0 '+wt+' '+ht+'" role="group" aria-label="'+local('甲板平面','Deck plan')+'">'+defs+children+'</svg>';
 }
 function sheetFor(m,i){
  const d=m.refPlan?SLDeckPlans.layout(m,i):matrices[m.base]?.(m,i);
  return d?.rocket||typeof SLArms==='undefined'?d:SLArms.decorate(m,i,d)
 }
 function storage(m,i,d){
  const key=m.ship.id+':'+(m.kit||'')+':'+i+':'+m.decks[i].columns.flat().join('.');
  return options[key]??(options[key]={zoom:1,offset:[0,0],focus:'',topic:'all'})
 }
 function render(m,i,{en,profiles,act}){
  const d=sheetFor(m,i),o=storage(m,i,d);
  const local=(z,e)=>en?e:z;
  const mode=(a,z,e)=>act('dsfilter:'+a,local(z,e),o.topic===a?'on':'','aria-pressed="'+(o.topic===a)+'"');
  const dense=m.decks.length>4&&!d.isIron;
  const deckMenu=dense?'<label class="dr-switch">'+local('甲板','Deck')+' <select data-level aria-label="'+local('切换甲板','Select deck')+'">'+m.decks.map((l,j)=>'<option value="'+j+'"'+(j===i?' selected':'')+'>'+String(j+1).padStart(2,'0')+'　'+local(l.zh+' / '+l.en,l.en)+'</option>').join('')+'</select></label>':m.decks.map((l,j)=>act('deck:'+j,'<b>'+(d.rocket?'L'+(j+1)+' · ':'')+local(l.zh,l.en)+'</b><small>'+(en?'D'+(m.refPlan?j+1:m.decks.length-j):l.en.toUpperCase())+'</small>',j===i?'on':'','aria-pressed="'+(j===i)+'"')).join('');
  const has=t=>[...d.rooms,...d.ann].some(r=>t.includes(r.cls));
  const filters=mode('all','全部','All')+[['exits','出入口','Exits'],['corridor','走廊','Halls'],['guns','炮位','Gunnery'],['stores','货运','Cargo'],['bunks','铺位','Bunks'],['wash','卫浴','Heads'],['med','医疗','Medical'],['bays',d.isIron?'车位':d.rooms.some(q=>q.kind==='garage')?'车库':'机库',d.isIron?'Parking':'Bays'],['systems','设备','Systems']].filter(([key])=>count(d,key)).map(args=>mode(...args)).join('');
  const meds=m.areas.map(b=>act('key:'+b.key,'<span>✚</span> T'+b.tier+' <small>× '+b.count+'</small>','ds-med','aria-label="T'+b.tier+' '+local('医疗床再生范围','regeneration range')+'"')).join('');
  const medDeck=m.base==='galaxy'&&m.kit==='medical'&&i===1;
  const wardSetup=medDeck&&o.focus==='wardSetup';
  const tune=medDeck?act('wardsetup',local('病房校准','Set tiers'),'ds-tune','aria-label="'+local('校准左右舷病房等级','Set port and starboard tiers')+'"'):'';
  const adjust=wardSetup?'<div class="ds-beds ds-calibrate"><b>'+local('校准左舷 / 右舷','SET PORT / STBD')+'</b>'+[2,3].map(val=>act('ward:'+val,'T'+val+' / T'+(5-val),m.portTier===val?'on':'')).join('')+act('ward:0',local('恢复','Reset'),'')+act('dsfilter:all',local('完成','Done'),'')+'</div>':'';
  const selected=[...d.rooms,...d.ann].find(x=>x.k===o.focus);
  const msg=!selected&&o.topic!=='all'&&d.hints?.[o.topic]?d.hints[o.topic][en?1:0]:wardSetup?local('从机库面向舰艏。左舷参考 T3，右舷参考 T2。按床端界面核对，选择会保存在本机。','Facing forward, check port (T3) and starboard (T2) on the terminals. Saved on this device.'):(selected&&d.info?.[selected.k]||d.summary)[en?1:0];
  const label=!selected&&o.topic!=='all'?local('已高亮 '+count(d,o.topic)+' 处',count(d,o.topic)+' highlighted'):m.kit==='refinery'&&i===1?local('规划方案','CONCEPT'):selected?local(selected.zh,selected.en):local('楼层提示','DECK NOTES');
  return '<div class="ds-bar'+(d.catalog?' dr-bar':'')+'"><nav class="ds-tabs">'+deckMenu+'</nav><nav class="ds-filters">'+filters+'</nav><div class="sl-config">'+profiles+'</div></div>'+
   '<section class="ds-stage"><div class="ds-plot"></div>'+
   (d.rocket?'':'<div class="ds-corner"><b>'+(d.surfaceVehicle?local('载具方位','VEHICLE'):d.overview==='seat'?local('座舱位置','COCKPIT'):d.overview?local('舱段方位','ORIENTATION'):local('甲板平面','DECK PLAN'))+'</b><small>'+(d.review?local('舰体等比 · 舱位示意','HULL TO SCALE • LAYOUT GUIDE'):(d.catalog&&!d.overview?'CSG　·　':'')+(d.overview?local('功能示意','SCHEMATIC'):local('方向示意 · 非比例','SCHEMATIC')))+'</small></div>')+
   '<div class="ds-tools">'+[['ccw','↶','向左转 90°','Left 90°'],['north','↑','原图朝向','Original orientation'],['cw','↷','向右转 90°','Right 90°']].map(([opt,g,z,e])=>'<button data-opt="'+opt+'" title="'+local(z,e)+'" aria-label="'+local(z,e)+'">'+g+'</button>').join('')+act('mapzoom:in','＋','','aria-label="Zoom in"')+act('mapzoom:reset',Math.round(o.zoom*100)+'%','ds-reset','aria-label="Fit"')+act('mapzoom:out','−','','aria-label="Zoom out"')+'<button data-expand>⛶</button></div>'+
   (d.rocket?'</section>':d.idris?'<div class="ds-key ds-traffic"><span>'+local('主廊','Main')+'</span><span>'+local('支路','Branch')+'</span><span>'+local('楼梯与升降梯','Stairs & lifts')+'</span></div></section>':'<div class="ds-key">'+(has(['exit'])?'<span>'+local('出入口','ACCESS')+'</span>':'')+(has(['amber'])?'<span>'+local('炮位','GUNS')+'</span>':'')+(has(['med'])?'<span>'+local('病房','WARD')+'</span>':'')+'</div></section>')+
   '<footer class="ds-bottom"><div class="ds-course"><b>'+esc(label)+'</b><span>'+esc(msg)+'</span></div>'+
   (adjust|| (meds?'<div class="ds-beds"><b>'+local('再生范围','RANGE')+'</b>'+tune+meds+'</div>':''))+'</footer>'
 }
 function mount(host,m,i,en){
  const box=host.querySelector('.ds-plot');
  if(!box)return;
  const d=sheetFor(m,i),o=storage(m,i,d);
  let lastSize='';
  const refresh=()=>{
   // All dimensions belong to the same layout pass, before replacing the
   // diagram and its text. Reading clientWidth after innerHTML forces reflow.
   const width=box.clientWidth,height=box.clientHeight,size=width+':'+height;
   if(size===lastSize||width===0||height===0)return;
   if(!lastSize)host.querySelector('.ds-tabs .on')?.scrollIntoView?.({block:'nearest',inline:'nearest'});
   lastSize=size;
   const portrait=d.rocket?window.innerWidth<window.innerHeight:width<height*.93;
   const mode=portrait?'vertical':'wide';
   if(o.axis&&o.axis!==mode){o.labels={};o.offset=[0,0]}
   o.axis=mode;
   const bar=d.rocket?host.querySelector('.ds-tools'):null
   // Keep the side rail out of narrow cabins while leaving space for 7 controls.
   if(bar)bar.style.flexDirection=portrait&&width<540?'row':''
   const side=bar&&bar.offsetHeight>bar.offsetWidth?bar.offsetWidth+width*.027:0
   const clear=bar&&!side?Math.min(height*.24,bar.offsetHeight+height*.035):0
   box.innerHTML=drawSheet(d,{...o,en,portrait,width,height,clear,side});
   if(d.catalog){
     const svg=box.querySelector('.ds-plan'),unit=Math.min(width/svg.viewBox.baseVal.width,height/svg.viewBox.baseVal.height);
     const z=cap(Math.min(width,height)*.036,12,22);
     const override=svg.style;
     override.setProperty('--dr-label',z/unit+'px');
     override.setProperty('--dr-sub',Math.max(9,z*.7)/unit+'px');
     svg.querySelectorAll('.dr-sub').forEach(n=>n.setAttribute('y',Math.max(11,z*.82)/unit));
    }
    window.SLMapLens.svgMap(box,o,{flow:d.catalog,observeFirst:host.dataset.fromSeat==='true',parentObserved:true,onChange:k=>{
    if(d.catalog)box.classList.toggle('dr-close',k.zoom>1.5);
     host.querySelector('.ds-reset').textContent=Math.round(k.zoom*100)+'%';
    const rotate=host.querySelector('[data-opt=north]');
    if(rotate){
     const deg=(k.turn+(portrait||d.rocket?0:270))%360;
     rotate.textContent=['↑','→','↓','←'][deg/90]+(d.surfaceVehicle?(en?' FRONT':' 前'):(en?' FORE':' 艏'));
    }
   }});
  };
  const full=host.querySelector('[data-expand]');
  const toggle=()=>window.SLMapLens.expand(host,!host.hasAttribute('data-map-full'));
  full.onclick=toggle;
  window.SLMapLens.expand(host,host.hasAttribute('data-map-full'));
  box.onclick=e=>{if(!e.target.closest('[data-sl],[data-float-label]'))toggle()};
  host.querySelectorAll('[data-opt],[data-sl^="mapzoom:"]').forEach(n=>n.onclick=e=>{
   e.stopPropagation();
   box.slZoom?.(n.dataset.opt||n.dataset.sl.split(':')[1])
  });
  box.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.target.closest('[data-sl]')?.dispatchEvent(new MouseEvent('click',{bubbles:true}))}};
  if(host._sheetSize)host._sheetSize.disconnect();
  if(typeof ResizeObserver!=='undefined'){
   host._sheetSize=new ResizeObserver(()=>{if(box.isConnected)refresh()});
   host._sheetSize.observe(box);
   // On leaving the seat the page is still updating both HUDs. The first
   // resize observation runs after their layout and before this frame paints.
   if(host.dataset.fromSeat==='true')return;
  }
  refresh();
 }
 function interact(op,arg,m,i){
  const d=sheetFor(m,i);if(!d)return false;
  const o=storage(m,i,d);
  if(op==='room'){o.focus=o.focus===arg?'':arg;if(!tagged(d,arg,o.topic))o.topic='all'}
  else if(op==='wardsetup'&&m.kit==='medical'&&i===1){o.focus='wardSetup';o.topic='all'}
  else if(op==='dsfilter'){o.topic=arg===o.topic?'all':arg;o.focus=''}
  else if(op==='mapzoom'){
   if(arg==='reset')window.SLMapLens.reset(o);else window.SLMapLens.change(o,0,0,arg==='in'?1.25:.8,0);
  }else return false;
  return true
 }
 // A spoken request selects a category. Repeating it must never toggle it off.
 function medicalLayer(m,i,select=false){
  const d=sheetFor(m,i);
  if(!d||!count(d,'med'))return false;
  if(select){
   const o=storage(m,i,d);o.topic='med';o.focus='';
  }
  return true
 }
 return {sheetFor,matrices,mount,render,interact,medicalLayer,primitives:{sheet,path,rect,circle,many,square,bed,door,pallet,panel,icon,xy,t}}
})();
if(typeof module!=='undefined')module.exports=DeckSurface;
