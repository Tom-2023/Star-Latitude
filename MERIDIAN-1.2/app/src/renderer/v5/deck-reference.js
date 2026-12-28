// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// Star Latitude. Draw schematic fittings from station and deck facts. No traced hull art.
const SLDeckPlans=(()=>{
 const D=DeckSurface.primitives, {path,rect,circle,many,square,bed,icon,xy,t,pallet,panel}=D;
 const cap=(n,a,b)=>Math.min(b,Math.max(a,n));
 const extras=typeof SLCabinBriefs!=='undefined'?SLCabinBriefs:require('./cabin-briefs.js');
 const data={...SLDeckPoints,...extras.catalog};
 // Hyūn: the pressurised, sloping stack is separate from both outside cargo systems.
 // Schematic positions are for wayfinding only. Use the ship's own floor numbers.
 const hyunRef={ref:'hyun',rocket:true,first:0,levels:[
  ['气闸层/Airlock',[['ramp',0,2],['airlock',0,1],['modules',1,0],['rack',-1,1],['lift',0,-1]]],
  ['工程层/Engineering',[['eng',-1,0],['panel',1,0],['fire',1,-1],['lift',0,-1]]],
  ['起居层/Habitation',[['bunk',1,-1],['wc',1,1],['mess',-1,0],['window',0,1],['lift',0,-1]]],
  ['驾驶舱/Cockpit',[['pilot',0,1],['canopy',0,2],['bay',-1,0],['lift',0,-1]]]
 ]}
 function hyunDeck(i,d){
  d.rocket=true;d.hyun=true;d.level=i;d.catalog=true;d.info={};d.medics={};d.pois={}
  d.levels=hyunRef.levels.map(([name])=>name.split('/'))
  d.summary=[
   ['从坡道进气闸。本层有防护服柜和武器架，上楼请搭升降梯。','Enter through the airlock. A suit locker and gun rack are on this deck. Take the lift up.'],
   ['在二层检修主要组件。去驾驶舱请乘升降梯到四层。','Service ship components on L2. Take the lift to L4 for the cockpit.'],
   ['三层是生活区，设有单人床、卫浴和备餐区。','On L3 you’ll find a recessed bunk, a washroom and a galley.'],
   ['四层是单人驾驶舱，采矿和回收都在驾驶席操作。','The single pilot flies, mines and salvages from the top deck.']
  ][i]
  const parts={
   ramp:['登船坡道','Ramp','exits','exit','从船外的坡道登舰，外部货架在另一侧。','Board via the ramp opposite the cargo rack.'],
   airlock:['气闸','Airlock','exits','exit','穿过气闸进入一层。装卸货物需要离舰。','Pass through the airlock to L1. Leave the ship to reach the cargo rack.'],
   rack:['武器架','Gun rack','systems','arm','面向出舱口，武器架在左侧。长枪和手枪分开存放。','Face the exit to find the gun rack on the left. Long guns and sidearms use separate slots.'],
   modules:['检修舱','Access','systems','base','气闸层两侧设有检修舱，主要组件请去二层查看。','There are access panels on both sides. Most ship components are on L2.'],
   fire:['灭火器','Extinguisher','systems','arm','从升降梯面向组件舱，灭火器装在舱壁立柱内。','The extinguisher is recessed in the column beside the component bays.'],
   window:['景观窗','Window','systems','base','景观窗下方有一张小台面。','There is a small counter below the illuminated window.'],
   bay:['设备柜','Modules','systems','base','驾驶席两侧的舱壁内也装有组件。','There are serviceable components in the side walls of the cockpit.'],
   lift:['升降梯','Lift','exits','lift','一层气闸，二层工程，三层起居，四层驾驶舱。','L1 airlock, L2 engineering, L3 habitation, L4 cockpit.'],
   eng:['主要组件','Components','systems','base','主要组件集中在二层，气闸层也有少量组件。','Most components are on L2. A few can also be accessed on L1.'],
   panel:['检修盖板','Access','systems','base','通过舱壁上的检修盖板查看组件。','Open the service panels to inspect the components.'],
   bunk:['单人床','Bunk','bunks','bed','床铺嵌在舱壁内，从过道一端进入。','The recessed sleeping berth opens onto the aisle.'],
   wc:['卫浴间','Washroom','wash','base','卫浴间在起居层，门框旁有控制面板。','Use the door panel to enter the washroom on the living deck.'],
   mess:['备餐区','Galley','stores','base','在三层起居区准备餐食。','Prepare meals in the galley on L3.'],
   pilot:['驾驶席','Pilot','systems','helm','驾驶员在这里控制飞行、采矿和回收设备。','Fly the ship and operate its mining and salvage equipment from this seat.'],
   canopy:['前舷窗','Canopy','systems','helm','驾驶席前方是折面舷窗，两侧是飞行仪表。','The faceted canopy sits ahead of the pilot, with instruments on either side.']
  }
  for(const [key,x,y] of hyunRef.levels[i][1]){
   const [zh,en,topic,cls,cn,us]=parts[key]
   d.rooms.push({k:key,kind:key,x,y,zh,en,cls})
   d.tags[key]=topic;d.info[key]=[cn,us]
  }
  return d
 }
 data.hyun={...data.hyun,...hyunRef}
 // The imported Syulen markers are a longitudinal projection: repeated
 // lift dots there are not separate lifts. Index the interior from the pad.
 const syulen={
  ref:'syulen',rocket:true,first:0,
  levels:[
   ['入口层/Access',[['airlock',0,1],['grid',1,1],['rack',-1,0],['lift',0,0]]],
   ['起居层/Habitation',[['bunk',-1,0],['wc',1,0],['desk',0,1],['lift',0,0]]],
   ['驾驶舱/Cockpit',[['pilot',0,-1],['canopy',0,-2],['lift',0,0]]]
  ]
 }
 data.syulen=syulen
 data.syulenpyamexec={...syulen,shared:'syulen'}
 const tour=typeof CommandTourSpec!=='undefined'?CommandTourSpec:
  typeof module==='object'&&module.exports?require('./command-tour-spec.js'):null;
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
 // Additional planforms. Input stations use the existing per-mille deck frame,
 // positive Y to port. Dimensions set the *display aspect*, never navigation
 // distances or load limits. A folded manufacturer's width is not a span.
 // Data sources and disagreements are documented in docs/TOUR-COVERAGE.md.
 const charts=Object.create(null);
 function defineCharts(){
  const split=s=>s.trim().split(/\s+/).map(q=>q.split(',').map(Number));
  const flip=ps=>ps.map(([x,y])=>[x,-y]),both=ps=>[ps,flip(ps)];
  const half=s=>{const p=split(s);return p.concat(flip(p).reverse())};
  const tile=(x,y,w,h,c=4)=>[[x+c,y],[x+w-c,y],[x+w,y+c],[x+w,y+h-c],[x+w-c,y+h],[x+c,y+h],[x,y+h-c],[x,y+c]];
  const pair=(...args)=>both(tile(...args));
  const bank=(x,y,w,h,n,step)=>Array.from({length:n},(_,i)=>tile(x+step*i,y,w,h,Math.min(5,h*.12)));
  function register(key,opt){
   const [length,beam,height]=opt.size,parts=opt.parts;
   const extent=ps=>[Math.min(...ps.map(p=>p[1])),Math.max(...ps.map(p=>p[1]))];
   const aperture=extent(parts.flat()),d=length/1000,q=beam/(aperture[1]-aperture[0]);
   const top=p=>p.map(([x,y])=>[x*d,y*q]),side=p=>p.map(([x,y])=>[x*d,height*y/100]);
   const ribs=split(opt.elevation),skin=ribs.map(([x,h])=>[x,h]).concat(ribs.slice().reverse().map(([x,,k])=>[x,k]));
   const sidePanels=[];
   for(let i=1;i<ribs.length;i++){
    const [x,t,b]=ribs[i-1],[xx,tt,bb]=ribs[i],w=xx-x;
    if(w<25)continue;
    sidePanels.push(side([[x,t*.81+b*.19],[xx,tt*.81+bb*.19],[xx-w*.12,bb*.74+tt*.26],[x,b*.74+t*.26]]));
   }
   const [gx,gy,gw,gh,gz]=opt.glass,glassPlan=top(tile(gx,gy,gw,gh,Math.min(9,gh*.18)));
   const [center,cap,...panelLines]=opt.plates.map(top);
   const body={
    id:key,style:'chart-'+key,chart:true,parts:parts.map(top),minY:aperture[0]*q,length,beam,height,
    sideParts:[side(skin),...(opt.extras||[]).map(side)],voids:[],panelLines,
    drawing:{center,cap,glassPlan,glassSide:side(tile(gx,gz,gw,10,3)),sidePanels,louvers:[]},
    doors:[],decks:[],stations:[],scales:opt.stations||{},datum:opt.datum||0,
    note:opt.note,labels:opt.labels,
    // Actual bridge and post fixes use the same chart for display and hit tests.
    survey:opt.survey||[0,1,0,1]
   };
   charts[key]=body;return body
  }

  // The Caterpillar's command pod lies to port. The cargo spine is offset,
  // with four lateral bays, a separate bow compartment and a single dorsal fin.
  register('caterpillar',{
   size:[111.5,39.5,13.4],
   parts:[
    split('0,-20 72,-25 90,-18 475,-18 502,-26 682,-26 724,-36 825,-36 870,-20 888,28 861,74 690,79 534,78 494,70 96,70 66,79 0,73'),
    split('494,-17 501,-52 590,-177 644,-177 637,-59 614,-59 608,-94 564,-81 533,-11'),
    split('481,123 538,93 636,94 690,119 666,142 610,155 551,155 496,137'),tile(545,-86,48,194),
    ...[-1,1].flatMap(s=>[tile(754,28+78*s-16*(s<0?1:0)-24,138,52,14),tile(805,28+34*s-18,195,35,9),tile(723,28+62*s-24,84,52,6)])],
   plates:[tile(47,-11,446,76),tile(542,111,113,30),
    ...bank(99,-10,88,75,4,97),...bank(92,-7,6,70,5,97),
    tile(557,-61,24,162),tile(619,-10,148,58),tile(704,21,121,14),
    tile(821,-16,150,20),tile(821,52,150,20),tile(762,-84,100,42),tile(762,90,100,42)],
   elevation:'0,61,31 72,69,26 150,70,27 481,72,27 541,86,19 697,84,20 746,88,11 824,81,15 891,83,44 1000,86,58',
   glass:[549,115,35,24,65],stations:{M1:[.16,.39],M2:[.70,.39]},
   note:['舰艏在左。驾驶舱在左舷指挥模块，右舷设牵引站。','Bow left. Command pod to port, tractor station to starboard.']
  })
  // The passenger section and equipment are fixed. Show the racks deployed
  // without stretching the crew section to fill the length of the spindle.
  register('hullb',{
   size:[71,16.7,10.7],survey:[0,.683,0,.687],
   parts:[half('0,23 26,47 104,74 176,90 308,96 349,116 409,116 447,62 447,22 760,22 765,68 793,116 843,104 910,104 981,71 1000,57'),
    ...both(tile(455,20,147,72)),...both(tile(610,20,147,72)),...both(split('97,52 164,112 184,106 148,59'))],
   plates:[half('8,11 88,43 286,50 394,47 440,21'),tile(799,-42,152,84),...bank(454,-90,149,180,2,156),...bank(477,-82,4,164,9,31),
    ...pair(202,57,163,28),...pair(780,51,132,27)],
   elevation:'0,54,43 60,66,34 153,75,27 294,81,18 378,85,17 446,78,26 450,59,42 752,59,42 759,78,26 948,77,28 1000,84,23',
   extras:[tile(460,5,140,90),tile(614,5,140,90)],glass:[13,-22,45,44,52],
   stations:{R1:[.225,.50],P1:[.08,.36],P2:[.08,.64]},
   note:['展开示意。居住与工程位于舰艏，后方两组外挂货架。','Extended view. Crew and engineering forward, two rack banks aft.']
  })
  register('retaliator',{
   size:[70.5,44,13.5],
   parts:[half('0,4 38,37 148,112 207,123 343,101 456,69 570,81 642,118 708,118 766,82 939,68 974,59 777,40 705,25 929,25 1000,12'),
    ...both(split('669,97 751,195 904,313 933,289 792,123 726,95')),
    ...both(split('731,94 842,141 929,199 979,190 918,129 792,77')),
    ...both(split('100,84 128,94 179,204 147,171')),...pair(456,99,212,60),...pair(551,76,146,94)],
   plates:[half('34,16 174,55 330,34 498,23 702,18 976,10'),tile(498,-25,174,50),
    ...pair(165,49,112,37),...pair(603,49,132,46),...pair(462,118,160,24),
    ...both(split('666,111 867,281 893,261 762,133'))],
   elevation:'0,47,44 76,68,31 165,87,21 229,86,35 428,69,36 535,63,37 632,69,24 693,75,19 773,68,31 1000,54,42',
   extras:[split('770,62 900,94 941,94 998,70 930,56'),split('835,45 940,15 892,41')],glass:[92,-22,63,44,68],
   note:['A、B 模块按舱段标识，实际载荷以装配为准。','Bays A and B show module positions. Check the fitted modules.']
  })
  // Apollo and Hermes use the same forward crew section. Their aft sections
  // have different doors, proportions and provisions. Do not label every room
  // on the ambulance as a medical bed.
  for(const name of ['apollotriage','apollomedivac','hermes']){
   const cargo=name==='hermes',armor=name==='apollomedivac';
   register(name,{
    size:[73,cargo?58:54,14],survey:cargo?[0,1,0,1]:[0,.993,0,1],
    parts:[half(cargo?'0,12 36,81 115,153 267,226 338,237 606,180 843,151 980,100 1000,79':
     '0,16 33,86 117,165 287,231 421,205 686,164 860,162 960,135 1000,68'),
     ...both(split('624,120 714,271 856,276 760,118')),
     ...both(split('599,259 662,201 744,199 803,222 921,240 1000,301 980,315 836,340 679,337')),
     ...both(split('706,309 735,338 858,383 816,340'))],
    plates:[half('26,40 280,74 558,67 948,54 986,29'),half('474,19 557,73 670,17'),
     ...both(split('191,116 346,212 619,159 474,83')),
     ...pair(713,256,161,52),...pair(758,272,215,27),
     ...(armor?[tile(350,-44,192,88),...pair(263,76,247,47)]:cargo?[tile(283,-93,514,186),...bank(382,-83,18,166,5,81)]:[tile(296,-49,241,98),...pair(224,89,133,27)])],
    elevation:'0,57,44 92,68,25 232,72,22 539,91,19 626,83,14 772,75,22 973,65,33 1000,61,44',
    extras:[split('684,62 976,89 925,66 788,54')],glass:[34,-65,63,130,59],
    note:cargo?['货舱位于工程舱后方，后部坡道通往舱外。','The cargo hold is aft of engineering. The ramp opens astern.']:
     ['医疗舱位于中段，进入前请核对左、右舷床位模块。','Medical bays amidships. Verify both port and starboard modules.']
   })
  }
  // Mk IV. The cargo-frame Taurus is longer and carries a lower tractor.
  // The Aquila's round bow and scanner, and Phoenix's aft salon, are distinct.
  for(const variant of ['andromeda','aquila','taurus','phoenix']){
   const cargo=variant==='taurus',explorer=variant==='aquila',salon=variant==='phoenix';
   const q=cargo?36:0,span=cargo?189:213;
   register('constellationmkiv'+variant,{
    size:cargo?[69,28.6,16.3]:[62,26.6,16.3],
    parts:[half((explorer?'0,11 6,32 18,47 38,63 75,74':'0,24 57,71 110,78')+
       ' 152,88 222,85 337,77 385,90 440,101 635,103 739,96 855,77 883,50 928,50 954,25'),
      ...both([[497+q,139],[533+q,177],[571+q,span],[688+q,span],[736+q,171],[851,161],[997,114],[938,106],[971,91],[1000,62],[896,67],[737+q,67],[644+q,131]]),
      ...both([[490+q,126],[572+q,152],[743+q,141],[813,112],[787,81],[616+q,86],[543+q,76]]),
      ...both([[105,74],[138,133],[204,142],[283,132],[352-q,88],[256,78]])],
    plates:[tile(193,-36,211,72),tile(407,-66,298+q,132),
     ...pair(169,93,94,30),...pair(552+q,129,163,36),
     ...both([[663+q,106],[796,144],[903,128],[964,92],[836,102],[730,90]]),
     ...(salon?[tile(466,-27,214,54)]:cargo?[...bank(430,-50,67,100,4,75),tile(854,-32,59,64)]:
        explorer?[tile(210,-24,81,48),...pair(416,53,205,18)]:[...bank(461,-41,77,82,3,84),...pair(366,76,302,22)])],
    elevation:'0,57,49 118,67,36 177,68,35 244,66,35 364,65,41 469,73,30 657,73,28 770,75,28 923,64,47 961,59,53',
    extras:[split('498,30 556,11 718,3 938,25 775,30 622,40'),split('626,68 733,97 795,96 1000,79 882,72 731,72')],
    glass:explorer?[4,-28,39,56,52]:[10,-21,48,42,49],
    note:salon?['下层为货台位置示意，上层设客房与会客区。','Lower cargo platform schematic. Guest cabins and lounge above.']:
     cargo?['中部加长货舱，船腹改用牵引台。','Extended cargo bay amidships, tractor station below.']:
     explorer?['圆弧舰艏，舰顶为扫描席，舰腹为载人炮位。','Rounded bow. Scanning above and a manned turret below.']:
     ['中部货运升降台与工程区分层显示。','The cargo platform and engineering area are shown separately.']
   })
  }
  register('redeemer',{
   size:[51,25,14],
   parts:[half('0,3 58,28 100,48 243,68 319,77 354,127 482,134 554,103 638,97 668,66 841,38 941,34 943,10'),
     ...both(split('834,32 925,139 991,142 907,29')),
     ...both(split('338,62 356,180 476,187 498,81')),
     ...pair(340,177,394,62),...pair(355,125,118,62)],
   plates:[tile(193,-53,381,106),tile(441,-59,119,118),...pair(350,179,354,40),...pair(350,103,94,52),
    ...pair(319,66,236,22),half('579,27 692,31 925,14')],
   elevation:'0,42,37 112,61,22 233,72,19 361,74,11 476,84,18 612,80,32 724,78,58 848,81,61 940,85,77 1000,98,89',
   extras:[tile(342,3,409,30),tile(352,43,399,22)],glass:[51,-18,53,36,47],
   note:['下层为登舰坡道和起居区，上层设舰桥、军械库与设备间。','Ramp and living area below. Bridge, armory and components above.']
  })
  const valk={
   size:[48,38,12],parts:[half('0,28 62,41 71,111 244,198 596,167 611,147 901,145 993,125 1000,80 959,55'),
    ...both(split('450,156 554,348 610,366 564,150')),...both(split('869,110 911,266 968,266 972,104')),
    ...pair(213,206,161,108),...pair(624,154,217,91),...pair(289,168,45,82),...pair(507,337,88,32)],
   plates:[tile(176,-75,676,150),tile(376,-69,183,138),...pair(231,220,110,70),...pair(657,167,155,51),
    ...pair(298,87,287,37),...bank(610,-74,46,148,5,58)],
   elevation:'0,53,41 83,70,28 165,80,23 298,82,10 394,94,8 655,94,13 777,87,15 880,80,48 981,76,53 1000,71,58',
   glass:[14,-28,69,56,54],stations:{R1:[.55,.038],R2:[.55,.962]},
   labels:['驾驶与车辆层/Flight & vehicles','战术与生活层/Tactical & habitation'],
   note:['两侧乘员席和车辆舱在下层，战术席与起居区在上层。','Troop seats and vehicles below. Tactical stations and bunks above.']
  }
  for(const k of ['valkyrie','valkyrieliberatoredition'])register(k,valk)
  register('mercury',{
   size:[55,51,19],parts:[
    split('0,-41 82,-164 244,-207 344,-256 406,-381 456,-461 524,-453 810,-366 854,-266 937,-228 986,-188 947,-154 965,-113 976,56 968,119 1000,167 922,220 852,244 801,371 585,461 483,463 431,351 311,264 130,213 117,133 258,124 305,95 81,53 0,35'),
    ...pair(541,124,406,76)],
   plates:[tile(198,-44,584,88),tile(389,-93,223,182),
    ...both(split('284,226 514,400 746,367 802,302 723,225')),
    ...both(split('414,268 533,313 763,305 740,282 567,276')),
    tile(461,-178,394,55),tile(461,125,394,55),...bank(694,-105,46,210,4,63)],
   elevation:'0,43,37 125,59,32 308,73,18 438,83,12 536,91,9 613,91,7 815,75,17 941,72,28 1000,55,47',
   glass:[25,-37,84,71,43],
   note:['舰桥在前，货舱在后。上下炮位为挂载投影。','Bridge forward and cargo aft. Turret markers show mount projections.']
  })
  // Corsair plan uses the survey spread. The published 30 m width describes
  // a different configuration and must never compress the long starboard wing.
  register('corsair',{
   size:[56.11,64.88,25],parts:[
    split('0,127 43,83 154,73 195,32 323,22 387,3 439,-36 531,-32 596,19 785,41 905,48 956,73 977,112 986,156 964,209 760,232 566,230 456,244 251,227 204,219 106,196 0,162'),
    split('466,-77 543,-209 793,-573 861,-576 857,-230 887,-194 869,-179 854,-85 686,-111 627,-32'),
    split('474,266 590,389 754,568 842,573 832,407 814,285 677,291 616,248'),
    tile(533,-90,252,131),tile(533,217,249,134),tile(545,-26,91,293)],
   plates:[tile(241,68,554,111),tile(616,93,244,93),tile(553,-74,206,87),tile(558,244,195,89),
    split('571,-147 790,-503 826,-499 821,-365 729,-359'),split('591,-114 734,-315 827,-321 820,-169'),
    split('592,368 774,531 802,514 788,361'),...bank(587,66,19,146,5,63)],
   elevation:'0,48,40 79,57,37 327,62,34 544,66,30 767,69,30 955,58,39 993,55,48',
   extras:[split('560,64 769,100 818,100 799,60'),split('551,31 783,1 828,1 798,38')],
   glass:[72,105,72,61,50],datum:140,
   stations:{M1:[.233,.337],M2:[.233,.454],R1:[.68,.38],P1:[.082,.356],P2:[.082,.401],P3:[.099,.361],P4:[.099,.402],P5:[.6,.155],P6:[.6,.155]},
   note:['此处为展翼示意，右舷长翼在图上方。停机宽度不适用于展翼图。','Wings spread. The long starboard wing is above. Parked width differs.']
  })
  register('railen',{
   size:[67,53,52],survey:[0,1,0,.83],parts:[
    half('0,38 68,119 116,169 228,204 349,217 526,219 711,183 927,107 1000,42'),
    ...both(split('166,171 244,330 293,440 384,474 430,398 416,223 313,145')),
    ...both(split('490,144 521,329 682,378 918,279 994,147 937,36'))],
   plates:[half('54,31 178,136 408,181 555,135 803,105 979,37'),tile(189,-71,145,142),
    ...both(split('221,184 308,348 382,421 358,272 334,164')),
    ...both(split('571,193 685,319 786,249 713,146')),...both(split('725,133 807,239 934,169 894,76'))],
   elevation:'0,55,45 86,69,32 179,76,25 302,82,16 493,78,18 677,68,21 839,65,27 1000,57,43',
   extras:[split('22,55 281,100 349,98 263,65'),split('34,44 269,0 343,2 230,38')],
   glass:[42,-58,78,116,53],stations:{M1:[.34,.107],M2:[.34,.893]},
   note:['前部为舰桥，两侧通往炮台。外架与主舱分开标识。','Bridge forward. Turrets to either side. External racks shown separately.']
  })
 }
 defineCharts()
 function chartFor(m){
  const key=typeof m==='string'?m:m?.base||m?.ship?.id||m?.id;
  return charts[key]||charts[data[key]?.shared]||null
 }
 function drawChart(d,h){
  const scale=1080/h.length,margin=55,mid=margin-h.minY*scale;
  d.bh=Math.ceil(h.beam*scale)+margin*2;
  d.chart=h.id;
  const orgX=x=>60+x*scale,orgY=y=>mid+y*scale;
  function line(pts){
   // Use one consistent nonzero winding for overlapping panels and booms.
   const area=pts.reduce((w,[x,y],i)=>{const [a,b]=pts[(i+1)%pts.length];return w+x*b-y*a},0);
   return 'M'+(area<0?pts.slice().reverse():pts).map(([x,y])=>Math.round(orgX(x))+' '+Math.round(orgY(y))).join('L')+'Z'
  }
  const key='ds-frame-'+h.id;
  d.outline=h.parts.map(line).join('');
  const pane=[h.drawing.center,h.drawing.cap,...h.panelLines].map((q,i)=>path(line(q),i%6===1?'ds-armor':'ds-plate')).join('');
  const center=Math.round(orgY(h.datum*h.length/1000));
  d.geometry='<defs><clipPath id="'+key+'"><path d="'+d.outline+'"/></clipPath></defs>'+
   '<g clip-path="url(#'+key+')">'+pane+path(line(h.drawing.glassPlan),'ds-portglass')+
   path('M60 '+center+'H1140','ds-stitch')+many(19,j=>path('M'+(114+54*j)+' '+(center-3)+'v6','ds-plate'))+'</g>';
  const [x,kx,y,ky]=h.survey,sx=1.08*kx,sy=1.08*ky;
  return {X:u=>Math.round(60+1.08*x+sx*u),Y:u=>Math.round(mid+1.08*y+sy*u),sx,sy}
 }
 function arrangeChart(source,m,ix,replace){
  const id=m.base;
  if(id==='mercury'){
   // These are mount projections. They are not additional entrances.
   source.push(ix?['mUp',610,0]:['mDown',560,0])
   if(!ix){
    for(const q of source)if(q[0]==='hold'&&q[2]<-105)q[0]='hidden';
    for(const q of source)if(q[0]==='ops')q[0]='access'
   }else{
    for(const q of source){
     if(q[0]==='pass'&&q[1]>=500&&q[1]<540)q[0]='servers';
     if(q[0]==='pass'&&q[2]>170)q[0]='sensorRoom'
    }
   }
  }
  if(id==='caterpillar'&&ix===1){
   // The port command module's habitation compartment lies in front of the bridge.
   replace(v=>v[0]==='pass'&&v[1]===578&&v[2]===130||v[0]==='hab'&&v[2]>100,
    ['podship',606,129,57,32],['hab',548,130,52,29]);
   source.push(['mUp',154,28])
  }
  if(id==='hullb'){
   replace(v=>v[0]==='external');
   for(const y of [-82,82])for(const x of [773,1000])source.push(['external',x,y,197,91])
  }
  if(id==='retaliator'){
   for(const q of source){
    if(q[0]==='pass'&&q[1]===584&&q[2]===0)q[0]='moduleB';
    if(q[0]==='pass'&&q[1]===262&&q[2]===0)q[0]='moduleA';
    if(q[0]==='pass'&&q[1]===308&&q[2]<0)q[0]='wc';
    // The five gun emplacements are already marked. This is a crew console, not a sixth gun.
    if(q[0]==='turret'&&q[1]===254)q[0]='auxiliary';
    if(q[0]==='pilot'&&q[1]===148)q[0]='pass'
   }
  }
  if(id.startsWith('constellationmkiv')&&ix===m.refPlan.levels.length-1){
   // Dual mounts share one axis. Offset their labels fore/aft so both can
   // be selected independently. Aquila and Taurus retain only one gun.
   const both=!/(taurus|aquila)$/.test(id);
   if(!id.endsWith('aquila'))source.push(['mUp',both?145:160,0]);
   if(!id.endsWith('taurus'))source.push(['mDown',both?192:160,0]);
  }
  if(id==='constellationmkivphoenix'){
   if(ix===0){
    // No mapped lower corridor. Indicate only the cargo platform beneath
    // the guest deck, without moving stray upper-deck bed markers downstairs.
    replace(()=>true,['freight',559,0,258,101])
   }else{
    for(const q of source){
     if(q[0]==='pass'&&q[1]===608)q[0]='salon';
     if(q[0]==='hab'&&q[1]>400)q[0]='guest'
    }
   }
  }
  if(id==='constellationmkivandromeda'&&ix===1)source.push(['freight',575,0,271,95])
  if(id==='valkyrie'||id==='valkyrieliberatoredition'){
   source.push(ix?['mUp',480,0]:['mDown',210,0]);
   if(!ix)source.push(['pilot',82,0,77,46]);
   if(!ix)for(const q of source){
    if(q[0]==='pass'&&q[1]===326)q[0]='dropSeats';
    if(q[0]==='hold'&&q[1]>545)q[0]='garage'
   }
   else for(const q of source){
    if(q[0]==='pass'&&q[1]===290)q[0]='ops';
    if(q[0]==='pass'&&q[1]===298)q[0]='shower'
   }
  }
 }
 const defaults={perseus:1,polaris:3,idrism:5,idrisp:5,ironclad:0,ironcladassault:0,hullc:0,railen:1,tyilui:1,tiburon:1,hermes:0};
 const words={...extras.moreTerms,
  access:'检修口/Sublevel hatch/exit/exit/69',hidden:'隐蔽货舱/Hidden hold/bay/cargo/86',
  sensorRoom:'扫描室/Scanning/mech/chamber/68',servers:'服务器间/Servers/mech/engine/59',
  moduleA:'A 模块/Bay A/base/chamber/81',moduleB:'B 模块/Bay B/base/chamber/81',
  salon:'会客区/Salon/base/mess/76',guest:'客房/Guest suite/bed/hab/70',
  dropSeats:'乘员区/Troop seats/bed/chamber/79',shower:'淋浴间/Shower/base/chamber/30',
  aft:'尾门/Aft door/exit/exit/85',air:'维生/Life support/mech/engine/17',arms:'军械库/Armory/arm/chamber/57',atc:'飞行管制/Flight control/helm/control/72',
  bay:'机库/Hangar/base/hangar/86',baydoor:'机库门/Bay door/exit/exit/81',bomb:'炸弹舱/Bomb bay/arm/chamber/68',bridge:'舰桥/Bridge/helm/helm/99',brief:'简报室/Briefing/base/chamber/69',
  brig:'拘留舱/Brig/arm/chamber/68',bunk:'铺位/Bunk/bed/hab/24',capt:'船长室/Captain/bed/hab/85',console:'工程终端/Terminal/mech/chamber/18',
  cool:'冷却器/Cooler/mech/engine/13',copilot:'副驾驶 · 上遥控/Copilot · upper/amber/control/92',
  dock:'对接口/Docking/exit/dock/95',drive:'量子引擎/Quantum/mech/engine/29',drone:'无人机区/Drones/mech/engine/63',eng:'工程舱/Engineering/mech/engine/87',
  entry:'登舰梯/Entry lift/exit/lift/91',exit:'舱门/Exit/exit/exit/76',fore:'前门/Bow door/exit/exit/81',freight:'货梯/Freight lift/bay/lift/93',
  garage:'车辆舱/Garage/base/hangar/94',grid:'货格/Cargo grid/bay/cargo/42',gunLift:'炮塔升降梯/Turret lift/amber/control/77',hab:'船员舱/Crew/bed/hab/80',
  hatch:'货舱门/Cargo door/exit/exit/81',hold:'货舱/Cargo hold/bay/cargo/90',hospital:'医疗床/Med bed/med/med/58',ladder:'爬梯/Ladder/lift/ladder/40',
  lift:'电梯/Lift/lift/lift/62',lock:'气闸/Airlock/exit/dock/76',locker:'储物间/Storage/base/chamber/35',lounge:'休息区/Lounge/base/mess/67',
  mDown:'下炮位/Lower turret/amber/control/99',mUp:'上炮位/Upper turret/amber/control/99',med:'医疗区/Med bay/med/med/95',medP:'左舷医疗舱/Port bay/med/med/98',
  medS:'右舷医疗舱/Starboard bay/med/med/98',mess:'餐厅/Mess/base/mess/79',missile:'导弹舱/Missiles/arm/chamber/65',nav:'制图室/Cartography/helm/chamber/70',
  ops:'指挥室/Operations/helm/helm/83',over:'货舱上层/Upper hold/base/hangar/80',pass:'通道/Passage/base/stairs/10',pilot:'驾驶舱/Cockpit/helm/helm/98',
  pod:'逃生舱/Escape pod/exit/exit/42',power:'发电机/Power plant/mech/engine/19',rack:'武器架/Gun rack/arm/chamber/16',ramp:'坡道/Ramp/exit/exit/96',
  ready:'整备室/Ready room/arm/chamber/69',scan:'扫描台/Scanner/mech/chamber/49',seatG:'炮手 · 下遥控/Gunner · lower/amber/control/91',shield:'护盾发生器/Shield/mech/engine/16',
  spindle:'货架中轴/Spindle/mech/cargo/76',stairs:'楼梯/Stairs/lift/stairs/59',station:'炮控席/Gunner/amber/control/82',auxiliary:'操作席/Crew station/base/control/72',supply:'医疗补给/Med supply/med/cargo/55',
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
  polaris:['货舱两舷设坡道，货梯通往机库。医疗区在机库左舷，拘留舱在右舷。','Side ramps reach cargo. Lifts connect to the hangar, with medical to port and the brig to starboard.'],
  idrism:['主甲板前部是医疗区，后部是货舱。飞行甲板两侧另有货格。','Main has a forward sickbay and an aft hold. Additional grids line the flight deck.'],
  idrisp:['主甲板有前后两处货舱。医疗区在前货舱的前方，飞行甲板两侧另有货格。','Two holds on Main. Medical is forward of the first hold. Additional grids line the flight deck.'],
  ironclad:['前坡道连通主货舱，货舱上盖可开启。对接口与上层生活区分开标注。','Bow ramp to main hold. The hold opens above. See the docking and crew levels separately.'],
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
  if(chartFor(m))arrangeChart(source,m,ix,replace);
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
   bays:assault?['两处后车位通往维修区。左舷另有两间并排的小车库，不计为货格。','Two aft parking positions lead to the workshop. Two separate small bays to port have no cargo grids.']:['从腹炮通道往主电梯走，左舷有两间并排的小车库，不计为货格。','Two side-by-side bays to port between the ventral turret and the main lift. No cargo grids.'],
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
    d.furniture+=mesh(303,v,frontW,83,20,6);
    if(assault){
     zone('vehicle'+idx,'garage',545,v-2,rearW,87,'车位 0'+(idx+1),'Parking 0'+(idx+1),96,{group:'parking'+idx,cls:'parking',tags:'bays',info:[name+'舷车位在后段维修区前方，不属于货运网格。',side+' parking ahead of the workshop, without cargo snap points.']});
     d.furniture+=path('M552 '+(v+16)+'v-11h21M632 '+(v+5)+'h18v11M552 '+(v+67)+'v11h21M632 '+(v+78)+'h18v-11','ds-park-line')+many(2,l=>rect(572+40*l,v+8,22,6,'ds-wheel',2)+rect(572+40*l,v+68,22,6,'ds-wheel',2));
    }else{
     zone('grid_'+(idx+3),'grid',545,v,rearW,83,name+'后货格',side+' aft grid',88,{group:'rear'+idx});
     d.furniture+=mesh(545,v,rearW,83,10,6)
    }
   }
   lane('crossway','M665 103H707V143H694V377H706V425H665Z',682,264,'后横廊','Crossway',69);
   lane('foreAisle',square(242,252,423,24,2),398,264,'中央通道','Centre aisle',42);
   // Two port bays, parallel with the aft grid, open onto the crossway.
   for(let n=0;n<2;n++){
    const y=291+n*46;
    zone('sideBay'+(n+1),'garage',702,y,86,40,'左舷车库 '+(n+1),'Port bay '+(n+1),90,{group:'sideBays',cls:'parking',tags:'bays',info:['左舷小车库 '+(n+1)+'  ·  从腹炮通道往主电梯走，两间并排，不计入货格。','Side-by-side bays to port between the ventral turret and lift. No cargo grid.']});
    d.furniture+=path('M711 '+(y+7)+'h69v7m0 12v7h-69','ds-park-line');
    portal(702,y+20,true,22)
   }
   lane('bayAccess','M694 285H701V377H694Z',698,331,'车库通道','Bay access',42);
   if(assault){
    zone('work_1','work',704,131,103,145,'维修区','Workshop',86,{tags:'systems',cls:'mech',info:['车辆维修作业区在车位后方。','Vehicle workshop aft of the parking pads.']});
    zone('kit_1','arms',835,79,65,50,'装备柜','Equipment',56);
    mark('turret_1','turret',857,279,49,42,'下炮位','Lower gun',78);
    d.furniture+=many(4,j=>rect(840+j*14,90,10,25,'ds-rack',2)+rect(714+j*22,251,18,12,'ds-rack',2));
   }else{
    zone('rear_1','rear',709,135,99,143,'后舱','Aft bay',78,{info:['后货格之后的横向舱段，连接工程舱与左舷梯间。','Behind the aft grids, linking engineering and port stairs.']});
    d.furniture+=many(5,j=>rect(718+16*j,200,11,21,'ds-rack',2))
   }
   lane('engLane','M808 236H837V279H808Z',822,258,'工程通道','Engineering link',30);
   zone('eng_1','eng',837,134,147,209,'工程舱','Engineering',89);
   d.furniture+=many(3,j=>panel(868+41*j,166)+panel(868+41*j,310));
   mainAccess();mark('stairs_1','stairs',819,366,44,36,'内楼梯','Stairs',72);shaft();outboard();
   for(const v of [169,358])portal(242,v,true,20);
   portal(696,258);portal(837,258);portal(748,282,false);portal(721,391,false);
   d.summary=assault?['重型前坡道进入车辆舱。前段左右为货格，后段两处停车位接维修区。','Heavy bow ramp. Two forward grids, then two parking positions and a workshop.']:['前坡道直达主货舱。前后各有左右货格，两侧外梯经舷侧栈道进舱。','Bow ramp, port and starboard grids fore and aft. Boarding ladders lead to side doors.'];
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
    zone('locker_1','locker',165,201,90,126,'独立货舱','Secure hold',93,{tags:'neutral',info:['位于舰艏，内部独立货格可用货运筛选查看。','Forward secure storage. Use Cargo to highlight its individual grids.']});
    for(const [j,dx,dy]of [[0,182,231],[1,182,264],[2,182,297],[3,238,231],[4,238,297]]){
     zone('secure'+j,'grid',dx-11,dy-12,22,24,'独立货格','Locker grid',25);
     d.furniture+=mesh(dx-11,dy-12,22,24,2,2)
    }
    mark('tow_1','tow',105,369,46,56,'牵引席','Tractor',76);
    d.hints.stores=['前方独立货舱有独立货格。主货舱在下一层。','Secure storage grids forward. Main hold below.']
   }
   mark('turret_1','turret',105,156,43,45,'右炮位','Stbd gun',93);
   mainAccess();stairs();shaft();
   for(const v of [205,323])portal(210,v,false);
   portal(770,166);portal(627,135,false);portal(722,393,false);portal(824,275);
   d.summary=assault?['前段为军械库，两条栈道通往后段中央通廊。右舷有舱顶梯和对接口。','Forward armory. Side catwalks meet the central passage aft. Roof access and docking to starboard.']:['两条栈道沿货舱两侧延伸，右舷后段是舱顶梯和对接口。','Twin catwalks beside the hold. Roof access and docking are aft on starboard.'];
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
 // Use one metre scale in both axes. Do not stretch the shoulders to fit labels.
 // The labels are resolved by MapLens and follow zoom and portrait rotation.
 // The flat navigation plate uses the guide's own forward projection.
 // Quantise the projected relief into five paths to avoid hundreds of SVG nodes
 // per phone repaint. It is decorative. Room hit-testing still uses deck data.
 const skinCache=new WeakMap();
 function shellPlate(h,xyPath){
  if(!tour?.skin)return '';
  const saved=skinCache.get(h);
  if(saved)return saved;
  const model=tour.skin(h),bands=['','','','',''];
  for(const f of model.faces){
   const p=f.points;
   let a=0;
   for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[i][0]*p[j][1]-p[j][0]*p[i][1];
   if(Math.abs(a)<.44||f.mid[2]<h.height*.36)continue;
   const group=f.ink?3:Math.min(2,Math.floor(f.k*7));
   bands[group]+=xyPath(p);
  }
  for(const p of model.edges)bands[4]+=xyPath(p,false);
  const g='<g data-layer="hull-projection" pointer-events="none">'+bands.map((b,i)=>
   '<path d="'+b+'" stroke="'+(i===3?h.colors[1]:h.colors[0])+'" stroke-width=".8" stroke-opacity="'+[.18,.22,.28,.37,.42][i]+
   '" fill="'+(i===4?'none':i===3?h.colors[1]:h.colors[0])+'" fill-opacity="'+[.025,.055,.098,.095,0][i]+'"/>').join('')+'</g>';
  skinCache.set(h,g);return g
 }

 // Shared navigation key. Use thin spurs and broad through-lines; all lines
 // remain behind the labelled compartments and never capture input.
 function routePlate(floor,X,Y){
  const wrap=(d,k)=>'<path d="'+d+'" class="dr-'+k+'"/>'
  let main='',spur='',nodes='',steps=''
  for(const p of floor.lanes){
   let d=''
   for(let n=0;n<p.xy.length;n+=2)d+=(n?'L':'M')+X(p.xy[n])+' '+Y(p.xy[n+1])
   if(p.role==='spur')spur+=d
   else main+=d
  }
  for(const [x,y] of floor.nodes)nodes+='<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="4.3"/>'
  for(const a of floor.transfers){
   const stairs=a.kind==='stairs'||a.kind==='ladder'
   const x=X(a.x),y=Y(a.y),r=stairs?10:11
   const sym=stairs?'M-6 5H-2V1H2V-3H6':'M-5 -2L0 -6L5 -2M-5 2L0 6L5 2'
   steps+='<g transform="translate('+x+' '+y+')"><rect x="'+-r+'" y="'+-r+'" width="'+2*r+'" height="'+2*r+'" rx="3"/><path d="'+sym+'"/></g>'
  }
  const clear=floor.lanes.filter(p=>p.role!=='spur').flatMap(p=>{
   const segments=[]
   for(let i=2;i<p.xy.length;i+=2)segments.push([X(p.xy[i-2]),Y(p.xy[i-1]),X(p.xy[i]),Y(p.xy[i+1]),5])
   return segments
  })
  for(const a of floor.transfers)clear.push([X(a.x),Y(a.y),X(a.x),Y(a.y),12])
  return ['<g class="dr-net" data-clearway="'+clear.flat().join(',')+'" pointer-events="none">'+wrap(main,'casing')+wrap(spur,'spur')+wrap(main,'trunk')+
     '<g class="dr-node">'+nodes+'</g></g>','<g class="dr-shift" pointer-events="none">'+steps+'</g>']
 }
 function surveyDeck(i,d,h){
  const floor=h.decks[i],scale=1120/h.length,mid=Math.ceil(scale*h.beam*.5)+46;
  d.review=true;d.bh=mid*2;d.idris=h.style==='idris';
  const {add,lane}=guideTools(d),X=n=>Math.round(40+n*scale),Y=n=>Math.round(mid+n*scale);
  const xyPath=(pts,close=true)=>'M'+pts.map(([x,y])=>X(x)+' '+Y(y)).join('L')+(close?'Z':'');
  const block=(x,y,w,b)=>square(x-w/2,y-b/2,w,b,Math.min(w/6,b/6,6));
  const lines=(pts,cls='ds-plate')=>path(xyPath(pts,false),cls);
  // Put all plates inside the hull clip. Mirrored contours have opposite
  // orientation, so make each one clockwise to keep the overlapped mount solid.
  d.outline=h.parts.map(p=>xyPath(clockwise(p))).join('')+h.voids.map(p=>xyPath(clockwise(p).slice().reverse())).join('');
  function clockwise(p){
   let total=0;
   for(let j=0;j<p.length;j++){
    const a=p[j],b=p[(j+1)%p.length];total+=a[0]*b[1]-a[1]*b[0];
   }
   return total<0?p.slice().reverse():p
  }
  let plate=h.panelLines.map((p,j)=>path(xyPath(p),j%9===6?'ds-armor':'ds-plate')).join('');
  for(const p of [h.drawing.cap,h.drawing.center])plate+=path(xyPath(p),'ds-plate');
  for(const [x,y,count,step] of h.drawing.louvers){
   for(const side of [-1,1])for(let n=0;n<count;n++){
    const a=x+n*step,b=side*y;plate+=lines([[a,b-1.3],[a+.55,b+1.3]])
   }
  }
  const clip='ds-hull-'+h.id+'-'+i;
  d.geometry='<defs><clipPath id="'+clip+'"><path d="'+d.outline+'"/></clipPath></defs>'+
   '<g clip-path="url(#'+clip+')" opacity="'+(d.idris?'.14':'.73')+'">'+shellPlate(h,xyPath)+plate+path(xyPath(h.drawing.glassPlan),'ds-portglass')+
    lines([[0,0],[h.length,0]],'ds-stitch')+'</g>';
  // The plan is only a guide. Draw corridors only along identified runs, never
  // generate doors or a shortest path between arbitrarily adjacent spaces.
  for(const [j,p] of floor.lanes.entries()){
   const span=scale*p.width;
   for(let n=2;n<p.xy.length;n+=2){
    const ax=X(p.xy[n-2]),ay=Y(p.xy[n-1]),bx=X(p.xy[n]),by=Y(p.xy[n+1]);
    const w=Math.abs(ax-bx)+span,b=Math.abs(ay-by)+span;
    const x=(ax+bx)/2,y=(ay+by)/2;
    const r=Math.max(5,span*.5),len=Math.max(1,Math.hypot(ay-by,bx-ax)),vx=r*(ay-by)/len,vy=r*(bx-ax)/len;
    const poly=d.idris?'M'+[ax+vx,ay+vy]+'L'+[bx+vx,by+vy]+'L'+[bx-vx,by-vy]+'L'+[ax-vx,ay-vy]+'Z':block(x,y,w,b);
    if(!d.idris)d.surface+=path(poly,'ds-walkable');
    const spur=p.role==='spur';
    lane('pass_'+j+'_'+n,poly,x,y,d.idris?(spur?'支路':'主廊'):'通廊',d.idris?(spur?'Branch':'Main corridor'):'Passage',5,{group:'pass',info:[floor.zh+'　·　通廊方向示意',floor.en+' · Indicative corridor']});
   }
  }
  function grids(a){
   for(const [cx,cy,n,m] of tour.grids(a)){
    const k=scale*1.25*(a.gridScale||1),w=n*k,b=m*k,x=X(cx)-w/2,y=Y(cy)-b/2;
    const ln=[];
    for(let q=0;q<=n;q++)ln.push('M'+(x+q*k)+' '+y+'v'+b);
    for(let q=0;q<=m;q++)ln.push('M'+x+' '+(y+q*k)+'h'+w);
    d.furniture+=path(ln.join(''),'ds-load-net')
   }
  }
  for(const a of floor.rooms){
   const x=X(a.x),y=Y(a.y),w=scale*a.l,b=scale*a.w;
   const tag=a.kind==='pass'?'corridor':undefined;
   // A tractor, exploration suite or shared aft seats have no gun ID.
   const kind=a.kind==='station'?({scan:'scan',tractor:'tow',station:/^starlancer/.test(h.id)?'auxiliary':a.kind}[a.id]||a.kind):a.kind;
   const item=add(a.id,kind,xyPath(tour.compartment(a)),x,y,w,b,a.zh,a.en,a.rank,{pin:a.pin,group:a.group,tags:tag});
   if(h.family==='connie4'&&(a.id==='mUp'||a.id==='mDown')){
    item.kind=a.id;item.cls='amber'
   }
   item.depth=Math.round(1000*a.x/h.length);
   d.pois[a.id]=[item.depth,Math.round(a.y*scale)];
   item.clutter=a.rank<52;
   // Keep the most useful landmarks at 1×. The smaller stations remain
   // selectable and return to their own priority in a filter or when zoomed.
   if(floor.rooms.length>16&&a.rank<80)item.previewRank=Math.min(a.rank,42);
   if(floor.rooms.length>25&&a.rank<88&&!['arms','brig'].includes(a.id))item.previewRank=Math.min(a.rank,45);
   const fore=a.x<h.length*.34?['前段','Fore']:a.x>h.length*.657?['后段','Aft']:['中段','Midships'];
   const side=Math.abs(a.y)<.1?['中线','Centre']:a.y>0?['左舷','Port']:['右舷','Starboard'];
   d.info[a.id]=a.nav||[floor.zh+'　·　'+fore[0]+' / '+side[0],floor.en+' · '+fore[1]+' / '+side[1]];
   if(['freight','lift','ladder','gunLift','stairs','entry'].includes(a.kind)){
    const linked=h.decks.filter(p=>p!==floor&&p.rooms.some(q=>a.id===q.id&&q.kind===a.kind&&Math.abs(q.x-a.x)<1.5&&Math.abs(q.y-a.y)<1.5));
    if(!a.nav&&linked.length)d.info[a.id]=['同一位置另有标记　·　'+linked.map(p=>p.zh).join('、'),'Also marked here · '+linked.map(p=>p.en).join(' / ')]
   }
   if(a.beds?.length===1)d.medics[a.id]=a.beds[0][0];
   if(a.beds?.length>1){
    // Idris: treatment bed to port and a separate four-bed ward to starboard.
    for(const [tier,count] of a.beds){
     const key=a.id+'T'+tier,ly=y+(tier===2?1:-1)*b*.265,lx=x+w*.18;
     add(key,tier===2?'t2c':'t3w',block(lx,ly,w*.55,b*.375),lx,ly,w*.55,b*.375,'T'+tier+' · '+count+'床','T'+tier+' × '+count,77,{pin:true}).previewRank=42;
     d.medics[key]=tier
    }
   }
   if(a.stairLink){
    // Treads and a direction chevron distinguish the side stair from a lift.
    const dir=a.stairLink==='hab'?1:-1
    const tread=j=>x+(j/7-.5)*w*.8
    d.furniture+='<g class="ds-fixture '+item.cls+'">'+
     many(6,j=>path('M'+tread(j+1)+' '+(y-b*.39)+'v'+(b*.78),'ds-plate'))+
     '<path fill="none" stroke="currentColor" stroke-width="2.2" d="M'+(x-dir*w*.32)+' '+y+'h'+(dir*w*.64)+'m'+(-dir*w*.16)+' '+(-b*.22)+'l'+(dir*w*.16)+' '+(b*.22)+'l'+(-dir*w*.16)+' '+(b*.22)+'"/></g>'
    continue
   }
   if(a.fittings){
    for(const [u,v,len,wid,detail] of tour.fittings(a)){
     const q=detail==='berth'?u-len*.24:u
     d.furniture+=path(block(X(u),Y(v),len*scale,wid*scale),'ds-plate')+
      lines([[q,v-wid*.5],[q,v+wid*.5]],'ds-stitch')
    }
    continue
   }
   if(a.mesh||a.subgrids){grids(a);continue}
   if(a.cells){
    const step=w/a.cells;
    d.furniture+=many(a.cells,j=>path(block(x-w*.5+step*(j+.5),y,step*.79,b*.69),'ds-plate'));
    continue
   }
   if(a.beds){
    for(const [tier,count] of a.beds){
     const step=w*.74/count,dy=a.beds.length>1?y+(tier===2?1:-1)*b*.265:y;
     const bw=Math.min(step*.73,b*.34),bh=Math.min(b*(a.beds.length>1?.29:.54),bw*1.84);
     d.furniture+=many(count,j=>{
      const cx=x-w*.37+step*(j+.5)
      return path(block(cx,dy,bw,bh),'ds-plate')+path(block(cx,dy-bh*.25,bw*.8,bh*.16),'ds-stitch')
     })
    }
    continue
   }
   if(a.kind==='pass')continue;
   d.furniture+='<g class="ds-fixture '+item.cls+(item.clutter?' dr-dot':'')+'">'+fitting(a.kind,x,y,w,b,item.symbol,!a.pin)+'</g>'
  }
  if(d.idris){
   const [net,symbols]=routePlate(floor,X,Y)
   d.surface+=net;d.doors+=symbols;
   if(floor.id==='main'){
    const keep={med:108,dockP:108,dockS:106,hold:104,capt:102,shaft:110,arms:103,brig:103,console:90,mess:90,bunks:96,downS:98,downP:98,front:85}
    for(const a of d.rooms)if(a.kind!=='pass')a.previewRank=keep[a.k]||39
   }
  }
  d.summary=floor.hint;
  d.hints={
   stores:['只标固定货网和货运通道，装箱按配载页逐格计算。','Secured grids and freight access. Use the load planner to pack boxes.'],
   guns:['炮位和操作台分开标记。点已关联的炮位查看配置。','Mounts and control seats are distinct. Tap a linked gun to inspect the fit.'],
   exits:['绿色为舱口，紫色为垂直通道。出舱前请确认气压。','Access points in green. Vertical travel in violet. Check pressure before exiting.'],
   corridor:d.idris?['青色粗线为主廊，细线为支路。琥珀色阶梯为楼梯，双箭头为升降梯。','Wide cyan lines are main corridors. Thin lines are branches. Amber steps and chevrons mark stairs and lifts.']:['仅表示已知通道走向，转角和舱门请看实舰导视。','Corridor directions only. Check ship signage for turns and doors.']
  };
  return d
 }
 // Original sectional guide. Functional positions, not surveyed coordinates.
 // https://api.star-citizen.wiki/comm-links/19601
 // https://annabunches.net/posts/2025-12-18-starter-ships-4.5/
 function syulenDeck(i,d){
  d.rocket=true;d.level=i;d.catalog=true;d.info={};d.medics={};d.pois={}
  d.levels=syulen.levels.map(([name])=>name.split('/'))
  d.summary=[
   ['从气闸进入　升降梯通往三层　6 × 1 SCU 货箱挂在艇外','Enter through the airlock. The lift serves all three decks. Six 1 SCU boxes mount outside.'],
   ['起居层设有床铺和卫浴　小桌从舱壁展开','The middle deck has a bunk, a bathroom and a desk that folds out of the wall.'],
   ['驾驶椅转向上方舷窗　落地姿态下舰艏朝上','The seat turns toward the overhead canopy. The bow points up when parked.']
  ][i]
  const parts={
   airlock:['气闸','Airlock','exits','exit','底层气闸通向舱外　进舱后搭升降梯','Enter through the lower airlock, then take the lift.'],
   grid:['外置货架','Racks','stores','bay','艇外共有三组货架　每组可挂两个 1 SCU 货箱','Three external racks take two 1 SCU containers each.'],
   rack:['武器架','Gun rack','systems','arm','入口层的随身武器收纳架','The entry deck holds your personal weapons.'],
   lift:['升降梯','Lift','exits','lift','一层入口　二层起居　三层驾驶舱','L1 access, L2 habitation, L3 cockpit.'],
   bunk:['床铺','Bunk','bunks','bed','起居层的单人床位','Single bunk on the habitation deck.'],
   wc:['卫浴','Bathroom','wash','base','起居层的独立卫浴','Enclosed bathroom on the habitation deck.'],
   desk:['折叠桌','Desk','systems','base','从舱壁拉出桌面使用','The desk folds out of the cabin wall.'],
   pilot:['驾驶椅','Pilot seat','systems','helm','入座后座椅翻转升起　面向舰艏','The pilot seat rotates and rises to face the bow.'],
   canopy:['舷窗','Canopy','systems','helm','停在地面时　前方舷窗位于驾驶椅上方','On the pad, the forward canopy is above the pilot seat.']
  }
  for(const [key,x,y] of syulen.levels[i][1]){
   const [zh,en,topic,cls,cn,us]=parts[key]
   d.rooms.push({k:key,kind:key,x,y,zh,en,cls})
   d.tags[key]=topic;d.info[key]=[cn,us]
  }
  return d
 }
 function layout(m,i){
  const deck=m.refPlan, [label,raw]=deck.levels[i],d=D.sheet(),id=m.base;
  if(deck.ref==='hyun')return hyunDeck(i,d);
  if(deck.rocket)return syulenDeck(i,d);
  const {rooms,points,pass}=arrange(raw,m,i);
  d.bw=1200;d.bh=512;d.catalog=true;d.overview=deck.kind;d.shared=deck.shared;d.surfaceVehicle=m.ship.kind==='surface';d.info={};d.pois={};d.medics={};
  if(id==='ironclad'||id==='ironcladassault')return ironcladDeck(m,i,d);
  if(deck.review)return surveyDeck(i,d,deck.review);
  const model=family(id,m.ship.code);
  const chart=chartFor(m);
  let X,Y,sx,sy;
  if(chart){
   ({X,Y,sx,sy}=drawChart(d,chart))
  }else{
   const fit=fitHull(m,model);sx=1.075;sy=fit.sy;
   X=n=>Math.round(61+n*sx);Y=n=>Math.round(256+n*sy);
   frame(d,model,fit.edge,X,sx)
  }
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
   if(chart&&(k==='mUp'||k==='mDown')){
    q.previewRank=44;
    d.info[key]=[k==='mUp'?'上炮位投影，具体入口请看舰内标识。':'下炮位投影，具体入口请看舰内标识。',
     (k==='mUp'?'Dorsal':'Ventral')+' mount projection. Check ship signage for access.']
   }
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
  d.summary=chart?.note||deck.note||textHint[id]||textHint[model]||[label.split('/')[0]+' · 点击舱位查看方位，缩放查看标记。','Tap a compartment for its orientation or zoom for details.'];
  d.hints={stores:['只高亮有货运功能的舱位和货格。重合货格合并示意。','Cargo areas and grids. Coincident markers are grouped.'],
   guns:['点击炮位核对内外位置和武备。','Select a gun station to inspect the mount and loadout.'],
   exits:['绿松石色标出舱口，淡紫色标垂直通道。通行前确认气压。','Green marks exits, violet marks vertical access. Check pressure before opening.']};
  return d
 }
 function adapt(m){
  const id=m.base;
  let ref=data[id]||data[m.ship.id];
  if(ref?.rocket){
   m.refPlan=ref;m.open=ref.first
   m.decks=ref.levels.map(([label,parts])=>{
    const [zh,en]=label.split('/')
    return {zh,en,columns:parts.map(([k])=>[k]),kind:'survey'}
   })
   return m
  }
  if(!ref)return m;
  const labels=chartFor(m)?.labels;
  if(labels)ref={...ref,levels:ref.levels.map(([name,q],i)=>[labels[i]||name,q])};
  const h=tour?.hulls[id]||tour?.hulls[ref.shared];
  // Keep the reviewed two-variant Drake plan with its fifth lookout stop.
  // Keep the existing two-dimensional Caterpillar cargo walkways and weapon anchors.
  const detailed=h&&h.style!=='ironclad'&&h.style!=='caterpillar';
  m.refPlan=detailed?{...ref,review:h,levels:h.decks.map((f,n)=>[f.zh+'/'+f.en,ref.levels[n]?.[1]||[]])}:ref;
  m.open=detailed?h.focus:defaults[id]??ref.first??ref.levels.length-1;
  m.decks=m.refPlan.levels.map(([lbl],i)=>{const [zh,en]=lbl.split('/');return {zh,en,columns:[[id+'_'+i]],kind:'survey'}});
  return m
 }
 return {adapt,layout,terms,data,family,outline,ironShell,chartFor};
})();
if(typeof module!=='undefined')module.exports=SLDeckPlans;
