// Star Latitude · orientation & deck guide. See docs/TOUR-EVIDENCE.md.
// Overall envelope uses the listed L/B. Interior points and relief are schematic, not survey data.
// x = aft of bow, y = port of centre, z = deck datum, in metres. Screen axes may rotate.
'use strict'
;(function(root){
 const revision='5.0.0-LIVE.13468618'
 const catalog={
  caterpillar:['Caterpillar','毛虫','DRAK','Medium freighter','中型货船',111.5,39.5,13.4,576,'2–4','drake-caterpillar'],
  polaris:['Polaris','北极星','RSI','Corvette','护卫舰',181,87,40,576,'12','rsi-polaris'],
  idrisp:['Idris-P','伊德里斯-P','AEGS','Patrol frigate','巡逻护卫舰',243,127,57.5,1374,'22–28','aegs-idris-p'],
  idrism:['Idris-M','伊德里斯-M','AEGS','Military frigate','军用护卫舰',243,127,57.5,1326,'21–28','aegs-idris-m'],
  ironclad:['Ironclad','铁甲','DRAK','Armoured freighter','装甲货船',117,50,25,2200,'6–7','drak-ironclad'],
  ironcladassault:['Ironclad Assault','铁甲突袭','DRAK','Heavy dropship','重型登陆舰',117,50,25,1440,'7–8','drak-ironclad-assault'],
  '890jump':['890 Jump','890 跃动','ORIG','Luxury yacht','豪华游艇',210,80,45,388,'8','orig-890jump'],
  reclaimer:['Reclaimer','回收者','AEGS','Heavy salvage','重型打捞舰',160,120,55,420,'5–12','aegs-reclaimer']
 }
 const fleet=typeof module==='object'&&module.exports?require('./command-tour-fleet.js'):root.CommandTourFleet
 const hulls=Object.create(null)
 function area(id,kind,x,y,l,w,label,rank=60,opts={}){
  const [zh,en]=label.split('/')
  return {id,kind,x,y,l,w,zh,en,rank,...opts}
 }
 // Positive is left (port) looking at the bow. The landscape plan points left.
 function pair(id,kind,x,y,l,w,label,rank,opts){
  const [zh,en]=label.split('/')
  return [1,-1].map(sign=>area(id+(sign>0?'P':'S'),kind,x,sign*y,l,w,
   (sign>0?'左':'右')+zh+'/'+(sign>0?'Port ':'Stbd ')+en,rank,{group:id,...opts}))
 }
 function passage(width,...xy){return {width,xy}}
 function floor(id,z,title,hint,rooms,lanes=[]){
  const [zh,en]=title.split('/')
  return {id,z,zh,en,hint:hint.split('|'),rooms,lanes}
 }
 function install(id,style,edge,panels,engines,decks,focus,stations,opts={}){
  // "edge" describes one half only. The command pod is explicitly outboard.
  const [name,zh,code,kind,kindZh,length,beam,height,cargo,crew,source]=catalog[id]
  const outline=[...edge,...edge.slice().reverse().map(([x,y])=>[x,-y])]
  hulls[id]={id,style,name,zh,code,kind,kindZh,length,beam,height,cargo,crew,source,edge,outline,panels,engines,
   decks,focus,stations,...opts}
 }
 function fits(id){
  if(!id)return ''
  if(typeof id==='object'){
   const d=id.ship||id
   if(typeof d==='string')return fits(d)
   if(typeof d.id==='string'&&d.id.startsWith('constellationmkiv')&&Object.hasOwn(hulls,d.id))return d.id
   if(d.base?.startsWith?.('constellationmkiv')&&typeof d.className==='string'){
    const alt=fleet?.aliases[d.className.toLowerCase().replace(/[^a-z0-9]/g,'')]
    if(alt&&Object.hasOwn(hulls,alt))return alt
   }
   if(typeof d.base==="string"&&Object.hasOwn(hulls,d.base))return d.base
   if(typeof d.id==="string"&&Object.hasOwn(hulls,d.id))return d.id
   if(typeof DeckIndex!=='undefined'&&typeof DeckIndex.identify==='function'){
    const row=DeckIndex.identify(d),key=(row?.id?.startsWith('constellationmkiv')&&Object.hasOwn(hulls,row.id))?row.id:row?.base||row?.id
    if(key&&Object.hasOwn(hulls,key))return key
   }
   for(const key of [d.className,d.nameEn,d.name,d.nameZh]){if(typeof key!=='string')continue;const k=fits(key);if(k)return k}
   return ''
  }
  if(typeof id!=='string')return ''
  if(typeof DeckIndex!=='undefined'&&typeof DeckIndex.identify==='function'){
   const row=DeckIndex.identify(id),base=(row?.id?.startsWith('constellationmkiv')&&Object.hasOwn(hulls,row.id))?row.id:row?.base||row?.id
   if(base&&Object.hasOwn(hulls,base))return base
  }
  const extended=fleet?.aliases[id.toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'')]
  if(extended&&Object.hasOwn(hulls,extended))return extended
  const key=id.toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'').replace(/^(?:aegisdynamics|robertsspaceindustries|drakeinterplanetary|originjumpworks|aegs|rsi|drake|drak|origin|orig|aegis)/,'')
  if(Object.hasOwn(hulls,key))return key
  const alias=({
   caterpillarpirate:'caterpillar',caterpillarpirateedition:'caterpillar',caterpillarbestinshowedition:'caterpillar',caterpillarbestinshow:'caterpillar',caterpillar2019:'caterpillar',毛虫:'caterpillar',毛毛虫:'caterpillar',毛虫海盗版:'caterpillar',毛虫年度展会版:'caterpillar',
   polariscollectormilitary:'polaris',北极星:'polaris',北极星维科洛战争版:'polaris',polariswikelowarspecial:'polaris',小伊p:'idrisp',小伊m:'idrism',伊德里斯p:'idrisp',伊德里斯m:'idrism',
   伊德里斯p维科洛战争版:'idrisp',idrispcollectormilitary:'idrisp',idrispwikelowarspecial:'idrisp',idrispfw25:'idrisp',
   ironcladwikeloworkspecial:'ironclad',ironcladassaultwikelowarspecial:'ironcladassault',
   铁甲:'ironclad',铁甲货运型:'ironclad',铁甲维科洛工作版:'ironclad',铁甲突袭维科洛战争版:'ironcladassault',铁甲突击型:'ironcladassault',铁甲突袭:'ironcladassault',铁甲突袭型:'ironcladassault',
   '890j':'890jump','890跃动':'890jump',reclaimerbestinshow:'reclaimer',reclaimerbestinshowedition:'reclaimer',reclaimershowdown:'reclaimer',
   reclaimerteach:'reclaimer',reclaimerteachsspecial:'reclaimer',回收者:'reclaimer'
  })[key]
  return typeof alias==='string'?alias:''
 }
 // Paired nodes share a common label anchor. The cross-deck shaft is not a corridor.

 const polEdge=[
  [0,2.5],[6,4.6],[11,6.2],[14,9],[23,13.5],[32,15],[37,17.5],[45,17.4],[52,14.1],[58,15],
  [64,20],[72,21.2],[74,24.2],[78,24.2],[93,28],[109,31.5],[114,34.6],[122,35],[133,32.5],[143,27],[154,24.5],
  [159,18],[151,15.5],[157,13],[166,11],[173,11],[175,9.5],[181,9.5],[181,0]
 ]
 const polStruts=[
  [[135,28],[145,23.5],[156,26.8],[162,31],[156,34],[145,32]],
  [[164,29],[170,29],[181,9.0],[174,8.9]],
  [[142,29],[149,27],[170,27],[173,31],[176,31],[176,39],[174,39],[174,42],[159,42],[159,43.5],[154,42],[151,37],[144,36]]
 ]
 const polPanels=[
  [[3,.6],[12,.6],[13,6],[8,4]],[[13,6.5],[18,6.2],[33,12.6],[32,14],[20,11.5]],
  [[13,5],[20,6],[34,6.2],[43,9],[35,12],[22,7]],[[32,14],[37,12],[47,12],[51,14],[42,16.8],[36,16.6]],
  [[40,6],[49,5],[57,7.5],[54,11],[48,11]],[[54,13],[57,7],[67,7],[72,12],[62,17]],
  [[66,18],[76,14],[88,14],[79,17],[78,21.5],[71,20]],[[71,6.4],[91,6],[91,13],[76,12]],
  [[75,19],[93,15],[100,17],[95,20],[90,21.6],[83,21]],[[83,23],[95,21],[112,21],[115,25],[108,30]],
  [[111,29],[115,25],[120,27],[133,30],[132,32],[122,34],[116,33]],[[115,23],[130,21],[142,18],[149,21],[142,25],[135,28],[123,26]],
  [[152,30],[166,29],[172,33],[170,37],[154,37],[149,34]],[[158,39],[171,39],[168,41],[161,41]],
  [[144,13],[148,5],[155,5.5],[161,10.3],[151,14]],[[156,4],[168,3],[175,8],[165,9.5]],
  [[26,1.1],[55,1.1],[60,4],[38,4.6],[26,4]],[[69,.8],[80,.8],[87,4],[73,5]]
 ]
 // The two collars sit below separate landings forward of the hangar.
 // They are not on a cross-ship corridor. The step length represents
 // the access zone, not measured stair pitch or a count of treads.
 const collarStairs=upper=>pair('dockSteps','stairs',83.3,19.3,6.6,3.5,
  upper?'舷对接梯 ↓/To collar':'舷机库梯 ↑/To hangar',93,{
   stairLink:upper?'utility':'hab',
   nav:upper?
    ['从机库前侧廊下楼，到同侧对接口。换舷请走上层横廊。','Descend from the forward hangar walk to this side’s collar. Cross on the upper deck.']:
    ['沿舷侧楼梯上到机库前的横廊。对接口之间不直通。','Take the side stairs up to the passage forward of the hangar. No direct crossing here.']
  })
 install('polaris','polaris',polEdge,polPanels,[[176,35,9],[181,4.7,7.4]],[
  floor('lower',7.2,'工程下层/Lower engineering','设备从动力区向下延伸。两侧爬梯接回上层，前方另有登舰电梯。|Lower plant access is by ladders. The boarding lift is forward.',[
   area('entry','entry',47,-3.6,6,5,'登舰电梯/Boarding lift',96),
   area('power','eng',123,0,24,10,'动力检修区/Plant access',106),
   ...pair('ladder','ladder',134,6,3,1.9,'爬梯/Ladder',84)
  ]),
  floor('cargo',10.8,'货运与动力/Cargo & power','两片货网各 288 SCU。坡道位于两舷，货梯向上通机库。动力装置在货舱之后。|Twin 288 SCU grids. Side ramps lead in. Two freight lifts serve the hangar. The plant is aft.',[
   ...pair('grid','grid',82,5,15,7.5,'货网 288/Grid 288',100,{mesh:[12,6]}),
   ...pair('ramp','ramp',80,15,11,10,'坡道/Ramp',96),
   ...pair('freight','freight',100,6,7,7,'货梯/Freight',85),
   ...pair('ladder','ladder',95,12,2,2,'梯/Ladder',42),
   area('torpLift','lift',68,0,5,4,'鱼雷升降台/Torpedo lift',86),
   area('power','power',137,0,10,9,'动力装置/Power plant',98),
   area('shaft','lift',151,0,4,4,'后升降梯/Aft lift',69)
  ],[passage(2.2,71,0,130,0),passage(2.1,91,12,91,-12)]),
  floor('utility',13.1,'鱼雷与工程/Ordnance & engineering','鱼雷控制在前，主工程台在后。两舷对接口各有楼梯，上到机库前横廊再换舷。|Torpedoes forward, engineering aft. Each collar has its own stair up to the forward hangar walk. Cross there.',[
   area('bridge','bridge',15,0,11,8.5,'舰桥/Bridge',100),
   area('chin','turret',19,0,4,4,'舰艏下炮位/Chin turret',76,{pin:true}),
   area('torpedo','torp',35,0,16,10,'鱼雷控制/Torpedo control',105),
   area('forelift','lift',48,-2,4,3.5,'前升降梯/Forward lift',67),
   ...pair('dock','dock',77,21,6,6,'舷对接口/Collar',98,{
    nav:['从对接舱往舰尾方向上楼，可到机库前侧廊。','Head aft up the stairs to the forward hangar passage.']
   }),
   ...collarStairs(false),
   area('shield','shield',114,0,7,7,'护盾/Shield',50),area('cool','cool',132,0,6,6,'冷却/Cooler',48),
   area('console','console',144,0,7.5,8,'主工程台/Engineering',109),
   area('shaft','lift',151,0,3.9,3.9,'后升降梯/Aft lift',82),
   area('life','air',152,-9,6,6,'维生/Life support',46),
   area('radar','scan',152,9,6,6,'雷达/Radar',36),
   area('drive','drive',171,0,6,7,'量子引擎/Quantum',78)
  ],[passage(2.4,137,0,168,0)]),
  floor('hab',18.5,'生活与机库/Habitation & hangar','从舰桥向机库走，过背炮梯，左手是舰员宿舍，右手是餐厅。机库两侧分设医疗舱和拘留舱。|Walk aft from the bridge past the turret lifts. Bunks on your left, mess on your right. Medical and brig flank the hangar.',[
   area('bridge','bridge',23,0,11,6,'舰桥入口/To bridge',92),
   ...pair('pods','pod',38,4.7,12,3.6,'逃生舱/Escape pods',91,{cells:4}),
   area('forelift','lift',48,-2,4,3.5,'前升降梯/Forward lift',64),
   area('arms','arms',51.3,6.3,13,7.1,'军械库/Armory',91),
   area('capt','capt',54.9,-7,9.1,7,'舰长室/Captain',106),
   ...pair('dorsal','gunLift',60.9,5.4,2.5,3.9,'背炮升降梯/Turret lift',55),
   // Directly abaft the starboard turret hoist, extending forward of the mess.
   area('bunks','hab',75.2,-8.4,24.3,8.8,'舰员宿舍/Quarters',99,{
    nav:['右舷，舰长室之后。离开舰桥往机库走，过背炮升降梯，宿舍在左手。','Starboard, aft of the captain. Walk from bridge to hangar. Bunks are on your left past the turret lift.'],
    fittings:'sleep'
   }),
   area('mess','mess',78.3,8.7,17.9,10.6,'餐厅与休息区/Crew mess',98,{
    nav:['左舷，军械库之后。往机库走，餐厅在右手，入口比宿舍稍靠后。','Port, aft of the armory. Walk toward the hangar and look right, just past the crew quarters.'],
    fittings:'rec'
   }),
   ...collarStairs(true),
   ...pair('freight','freight',99,6.5,7,6.5,'货梯/Freight',60),
   ...pair('podsAft','pod',105,26,5,4,'后逃生舱/Aft pods',85,{cells:2}),
   area('hangar','bay',119,0,32,33,'机库/Hangar',110,{shape:'pad'}),
   area('med','med',121,26,20,9.4,'医疗舱 · 4×T2/Med · 4×T2',104,{beds:[[2,4]]}),
   area('brig','brig',121,-25.7,20,9,'拘留舱/Brig',88,{cells:2}),
   area('shaft','lift',151,0,3.9,3.9,'后升降梯/Aft lift',76)
  ],[passage(3.8,28.5,0,45,0,45,1.8,52,1.8,52,0,103,0),passage(2,90,-20,90,20),passage(2.5,135,0,149,0),
    passage(2,86.6,19.3,90,19.3),passage(2,86.6,-19.3,90,-19.3),
    passage(2,90,19.6,137,19.6,137,-19.6,90,-19.6)])
 ],3,[
   area('chin','turret',20,0,7,7,'双联 S6/Twin S6',104,{size:'2 × S6',z:5}),
   ...pair('dorsal','turret',61,9,7,7,'背炮 · 四联 S4/Dorsal · 4×S4',92,{size:'4 × S4',z:26}),
   ...pair('flank','turret',100,25,6,6,'舷炮 · 四联 S3/Flank · 4×S3',88,{size:'4 × S3',z:19}),
   area('remote','station',154,0,6,6,'下遥控 · 四联 S3/Remote · 4×S3',81,{size:'4 × S3',z:5}),
   ...[[28,9,22],[28,-9,22],[96,0,7],[111,29,11],[111,-29,11],[146,0,28],[174,0,10.5]].map(([x,y,z],i)=>area('pdc'+i,'station',x,y,2.5,2.5,'近防/PDC',48,{z,group:'pdc'}))
 ],{family:'polaris',booms:polStruts,summary:'5 MAN   /   7 PDC   /   4 × S10',colors:['#76daf8','#5f94fc','#f2c376']})

 // The frigate's narrow central runway intersects the raised command island only in plan view.
 // Keep the lift/trunk and aft side compartments distinguishable from that through-hangar.

 const idEdge=[
  [0,3.1],[7,4.7],[16,12],[32,17.5],[43,24],[54,29],[69,31],[75,30.2],[81,32],[109,32],[115,35],[127,35],
  [131,45],[137,49],[142,52],[184,52],[190,50],[197,50],[201,46],[207,34],[213,22],[227,17],[241,10],[243,7],[243,0]
 ]
 const idStruts=[
  [[69,29.8],[76,34],[102,34],[102,32],[93,31.5],[78,28]],
  [[72,33],[84,31.5],[108,34],[110,36],[110,42],[81,42],[81,44],[76,43],[76,41],[72,41]],
  [[165,53],[171,49],[194,49],[196,54],[180,57],[166,57]],
  [[159,56],[170,55],[175,53.5],[189,54],[195,56],[203,56],[203,62],[198,62],[186,63.5],[162,62]]
 ]
 const idPanels=[
  [[4,2.1],[17,3],[22,9],[17,8]],[[19,2.4],[57,2.4],[64,7],[61,10],[38,9],[28,7]],
  [[19,8.5],[46,11],[60,26],[47,23],[38,17]],[[23,10.8],[33,14],[42,20],[36,17]],
  [[47,12],[72,12],[76,16],[76,27],[70,29],[59,24]],[[63,27],[66,25],[73,26],[71,29]],
  [[77,13],[89,14],[97,20],[97,28],[84,28],[79,24]],[[74,35],[89,34],[103,35],[106,40],[81,41],[76,39]],
  [[98,12],[125,12],[128,17],[124,29],[99,29]],[[116,31],[131,30],[135,35],[127,34],[118,34]],
  [[129,14],[151,14],[159,21],[154,26],[135,26],[129,23]],[[133,37],[138,29],[154,30],[160,39],[156,45],[137,45]],
  [[141,47],[181,44],[191,47],[185,50],[149,50]],[[163,56],[190,55],[198,57],[193,61],[177,62],[168,60]],
  [[152,14],[163,14],[179,18],[196,18],[197,22],[164,21]],[[155,28],[161,25],[176,24],[184,34],[181,39],[165,38]],
  [[178,26],[195,23],[202,30],[196,42],[187,42]],[[190,12],[213,12],[223,17],[210,21],[193,20]],
  [[204,7],[226,7],[232,12],[222,15],[212,11]],[[226,3],[242,2],[240,9],[229,10]]
 ]

 // Paths identify the circulation network, not an automatic walking route.
 // Draw both rails continuously. Distinguish side doors from vertical transfer.
 function idrisLanes(mil){
  const main=(...xy)=>({...passage(2.4,...xy),role:'main'})
  const spur=(...xy)=>({...passage(1.45,...xy),role:'spur'})
  const sides=[-1,1].flatMap(s=>[
   main(35,0,35,10*s,40,13.4*s,65,13.4*s,72,17*s,85,17*s,99,17*s,106,15*s,
    118,15*s,...(s<0?[124,-16,128,-22.7,140,-22.7]:[141,15]),145,18*s,161,18*s,
    166,14*s,175,14*s,192,14*s,201,14*s,205,10*s,205,0),
   main(175,14*s,175,3*s),
   spur(27,0,27,5*s),spur(46,13.4*s,46,11*s),spur(61,13.4*s,61,5*s),
   spur(85,17*s,85,25.7*s),spur(90,17*s,90,s===1?12:-9.4),
   spur(105,15.3*s,105,25*s),spur(115,15*s,115,s===1?10:-4),
   spur(141,s===1?15:-21.5,141,32*s),
   spur(146,18*s,146,15.6*s),spur(160,18*s,160,11.6*s),
   spur(192,14*s,192,23.8*s)
  ])
  return [main(18,0,35,0),...sides,
   spur(74,17,74,14.6),spur(74,-17,74,-14.6),
   spur(128,15,128,9),spur(134,-22.7,134,-20.5),
   spur(141,32,141,38,165,38,165,39.1),
   spur(141,-32,141,-39.8,158,-39.8,158,-36,162,-36),spur(158,-39.8,158,-45,161,-45),
   spur(192,-14,192,-8),...(mil?[]:[spur(219,0,225,0)])]
 }
 function idris(id,mil){
  const fore=mil?area('front','missile',64,0,11,10,'导弹舱/Missiles',91):
   area('front','grid',61,0,6.3,10,'前货舱 · 48/Fwd · 48',91,{subgrids:[[-1.4,2.4,2,3,2],[-1.4,-2.4,2,3,2],[1.4,2.4,2,3,2],[1.4,-2.4,2,3,2]]})
  const detail=mil?'医疗区后方是导弹舱。主货舱在舰员宿舍之后，左右舷分别通往拘留舱和军械库。|Missiles behind medical. Main hold abaft the bunks, brig port, armory starboard.':
   '医疗区后方是 48 SCU 前货舱。主货舱在舰员宿舍之后，左舷为拘留舱，右舷为军械库。|48 SCU behind medical. Main hold abaft the bunks, brig port, armory starboard.'
  const turret=mil?'双联 S7/Twin S7':'双联 S5/Twin S5'
  const sides=[62,71,78,94,101,117,124,154].flatMap((x,i)=>pair('slot'+i,'grid',x,17,5,5,'货格 '+(i+1)+'/Grid '+(i+1),20,{mesh:[4,4],group:'grid'}))
  install(id,'idris',idEdge,idPanels,[[203,59,5.8],[110,38,6]],[
   floor('tender',13.2,'小艇舱/Tender bay','小艇舱在飞行甲板下方，独立于上方贯通式机库。|Separate utility craft bay below the through-hangar.',[
    area('gravity','eng',91,0,15,9,'重力装置/Gravity',70),
    area('tender','tender',118,0,25,15,'勤务艇舱/MPUV bay',110,{shape:'pad'}),
    ...pair('access','stairs',116,13,7,3.5,'通飞行层/To hangar',87),
    area('door','baydoor',120,0,6,6,'艇舱口/Hatch',65,{pin:true})
   ]),
   floor('ventral',15.7,'下炮位/Lower guns','下方两座有人炮位各有独立梯道，中央为小艇舱所在区域。|Separate ladders serve the two lower gun stations on either side of the tender bay.',[
    ...pair('bottom','turret',123,20,7,7,'下炮位/Lower gun',98),
    ...pair('ladder','ladder',120,24.8,3.2,2,'梯/Ladder',67)
   ]),
   floor('hangar',18.7,'飞行甲板/Flight deck','中轴贯通，两侧各八片 64 SCU 货网。机库货格合计 1,024 SCU，勿把中线当作货网。|Clear central runway. Each side has eight 64 SCU grids, 1,024 SCU together.',[
    area('hangar','bay',99,0,150,25,'贯通机库/Flight deck',110,{shape:'runway'}),
    area('bow','fore',20,0,6,22,'舰艏门/Bow door',100),
    area('stern','aft',176,0,4,24,'舰艉门/Aft door',94),
    ...sides,...pair('shields','shield',86,21.5,5,5,'护盾/Shield',55),
    ...pair('transfer','freight',146,14,5,3,'转运梯/Freight',88),
    area('quantum','drive',138,24,6.4,6,'量子引擎/Quantum',68),area('life','air',138,-24,6.4,6,'维生/Life support',60),
    ...pair('access','stairs',113,27,5,4,'通小艇舱/To tender',64)
   ],[passage(1.8,44,25,132,25),passage(1.8,44,-25,132,-25)]),
   floor('gallery',26.2,'机库夹层/Gallery','沿机库上方通道，右舷为飞行管制区，左舷为训练区。两侧楼梯通往主甲板。|Flight control to starboard, training to port. Stairs lead up to Main.',[
    area('flight','atc',124,-25,23,9,'飞行管制/Flight control',102),
    area('training','lounge',124,26,20,10,'健身房/Gym',94),
    ...pair('up','stairs',106,26,4.5,4,'上层梯/To main',83),
    ...pair('down','stairs',142,26,4.5,4,'下层梯/To hangar',80),
    ...pair('walk','pass',121,18,48,3,'舷廊/Gallery',57)
   ],[passage(2.2,106,26,106,18,142,18,142,26),passage(2.2,106,-26,106,-18,142,-18,142,-26)]),
   floor('eng',30.6,'动力层/Engine room','双动力装置设在后部机房。两处横向廊桥在机库上方，图中分开标记。|Paired power plants aft. Two crosswalks above the hangar.',[
    area('power','eng',192,0,20,20,'机房/Engine room',105),
    ...pair('plant','power',191,4.5,6,5,'动力装置/Plant',65,{pin:true}),
    area('spanF','pass',85,0,5,42,'前廊桥/Fwd span',88),area('spanA','pass',139,0,5,42,'后廊桥/Aft span',89)
   ]),
   floor('main',33.7,'主甲板/Main deck',detail,[
    area('nose','turret',15,0,6.3,6.3,'前炮位/Bow turret',91),
    ...pair('pods','pod',27,7.5,10,5,'艏逃生舱/Fwd pods',86,{cells:3}),
    area('med','med',48,0,16,23,'医疗区 T2·T3/Medical T2·T3',108,{beds:[[2,1],[3,4]]}),
    fore,...pair('frontguns','turret',74,12.3,5.8,5.8,'遥控炮/Remote',68),
    ...pair('eva','lock',74,19,5,4,'气闸/Airlock',58),
    ...pair('dock','dock',85,29,7,7,'对接口/Collar',104),
    area('capt','capt',90,7.3,11,10,'舰长室/Captain',106),
    area('xo','capt',90,-6,11,7.5,'大副舱/XO cabin',88),
    area('head','wc',104,3.6,7,8,'卫浴/Heads',42),area('mess','mess',115,3,12,14,'餐厅/Mess',91),
    area('bunks','hab',128,0,12,18,'舰员宿舍/Quarters',94),
    area('flightcrew','hab',134,-16,12,9,'飞行组/Aircrew',67),
    ...pair('down','stairs',105,27,6,4.4,'舷梯/Gallery stair',92),
    ...pair('outboard','stairs',141,32,6,4.5,'舷侧梯/Side stairs',72),
    area('hold','hold',153,0,19,23,'主货舱 · 302/Hold 302',106,{shape:'cargo',subgrids:[[-7.7,0,1,5,2],[-7.7,7.4,1,2,2],[-7.7,-7.4,1,2,2],[-3.7,0,5,14,2],[4.2,0,4,18,2]]}),
    ...pair('transfer','freight',146,14,5,3.4,'转运梯/Freight',76),
    area('brig','brig',166,43,30,8.2,'拘留舱/Brig',81,{cells:6}),
    area('arms','arms',170,-36,15,8,'军械库/Armory',94),
    area('range','ready',171,-45,20,5.5,'靶场/Range',82),
    area('shaft','lift',175,0,5.3,6,'舰桥梯/To bridge',97),
    area('console','console',192,-4,11,8,'工程台/Engineering',90),
    ...pair('podsAft','pod',193,30,7,13,'艉逃生舱/Aft pods',82,{cells:3}),
    area('brief','brief',212,0,14,16,'简报室/Briefing',86),
    ...(mil?[]:[area('tail','turret',228,0,6,6,'尾炮位/Tail turret',79)])
   ],idrisLanes(mil)),
   floor('battery',37.6,'舷侧炮位/Lateral guns','两舷炮室按前后两组标记。位置为出入区与炮室，火控请点对应炮位。|Two pairs of lateral gun stations. Select a crewed mount for armament.',[
    ...pair('sides','turret',135,39,9,8,'侧炮/Side gun',98),
    ...pair('upperRear','turret',168,40,9,9,'后上炮/Aft gun',91)
   ],[...[-1,1].map(q=>passage(2,140,39*q,163,39*q))]),
   floor('access',40.8,'上炮位通道/Upper access','上层炮位通道由舰桥两侧进入。图示为通道，未重复增加火炮。|Upper turret access is via the bridge wings. Access points are not extra mounts.',[
    ...pair('gunaccess','pass',166,39,13,5,'炮廊/Gun access',96),
    ...pair('wing','stairs',159,24,7,5,'舰桥梯/Stairs',88)
   ],[...[-1,1].map(q=>passage(2,159,24*q,159,35*q,166,35*q,166,38*q))]),
   floor('bridge',47.4,'舰桥/Bridge','舰桥在后半段上方。后部升降梯通往主甲板，舷侧通道通向上炮位。|Raised bridge aft of midships. The aft lift serves Main. Side passages lead to gun access.',[
    area('bridge','bridge',155,0,22,18,'舰桥/Bridge',110),
    area('radar','scan',148,0,3,3,'雷达/Radar',39,{pin:true}),area('shaft','lift',175,0,5,6,'主升降梯/Lift',95),
    area('lock','lock',181,0,4,6,'气闸/Airlock',77),
    ...pair('access','stairs',159,21,8,5,'炮位通道/Gun access',82)
   ],[passage(2.2,166,0,172,0),passage(2,159,18,159,9),passage(2,159,-18,159,-9)])
  ],5,[
   area('nose','turret',mil?24:15,0,8,8,turret,102,{size:mil?'2 × S7':'2 × S5',z:31}),
   ...pair('bottom','turret',123,19,7,7,'下炮位/Lower gun',85,{size:'2 × S5',z:11}),
   ...pair('sides','turret',138,36,7,7,'舷炮/Side guns',90,{size:'2 × S5',z:38}),
   ...pair('aft','turret',170,39,7,7,'后上炮/Aft guns',89,{size:'2 × S5',z:41}),
   ...(mil?[area('rail','station',56,0,44,6,'S10 轨道炮/S10 railgun',105,{size:'S10',z:7})]:
     [area('tail','turret',233,0,7,7,'尾炮/Tail gun',77,{size:'2 × S5',z:27})]),
   ...pair('remoteFore','station',72,24,5,5,'前遥控炮/Fwd remote',72,{z:30,size:'2 × S4'}),
   ...pair('remoteAft','station',189,39,5,5,'后遥控炮/Aft remote',72,{z:11,size:'2 × S4'}),
   ...[[55,24],[55,-24],[83,15],[83,-15],[94,0],[104,15],[104,-15],[196,27],[196,-27],[219,11],[219,-11]].map(([x,y],i)=>area('pdc'+i,'station',x,y,3,3,'近防/PDC',45,{z:(i===5||i===6)?9:32,group:'pdc'}))
  ],{family:'idris',booms:idStruts,summary:mil?'7 MAN   /   11 PDC   /   S10':'8 MAN   /   11 PDC   /   S5',colors:['#91ecbf','#60aec5','#f7b974']})
 }
 idris('idrisp',false)
 idris('idrism',true)

 // Caterpillar, standard / Pirate / Best in Show. Port is positive Y. The
 // bridge is an offset assembly, never mirrored across the hold. Coordinates
 // use the two historical deck plans, not a guessed detachment operation.
 const catModules=[23,34.6,46.2,57.8]
 const catCab=[[56,18.5],[58,16.5],[65,16.2],[68,15],[81,15],[84,16.4],[86.4,16.4],[86.4,22],[81,22],[80,23.5],[67,23.5],[63,22.4],[58.6,22.4],[56,21]]
 const catNeck=[[66,6.6],[75,6.6],[75,16.4],[66,16.4]]
 const catWing=[[65,-5.5],[69,-11],[81,-11],[82,-14],[96,-14],[98,-16],[110.5,-16],[111.5,-9.5],[103,-4]]
 const catShell=[[0,5.2],[1.4,6.2],[5.1,6.2],[6,7.5],[16.1,7.5],[17,6.95],
  ...catModules.flatMap(x=>[[x-5.6,7.4],[x-4.55,8],[x+4.55,8],[x+5.6,7.4]]),
  [64.2,7.3],[66.2,8.7],[73,8.7],[75.5,9.1],[85,9.1],[87,10],[96,10],[100,9],[105.2,9],[105.2,6.4],[111.5,6.4],[111.5,2.55],[108.5,2.55],[108.5,0]]
 const catLadder=()=>area('access','stairs',77.5,0,5.5,3.2,'层间楼梯/Stairs',91)
 const catWalk=()=>catModules.map((x,n)=>area('hatch'+(n+1),'ladder',x+3.1,3.55,1.55,1.8,'货舱梯 '+(n+1)+'/Ladder '+(n+1),73,{group:'accessBay'}))
 install('caterpillar','caterpillar',catShell,
  catModules.flatMap(x=>[[[x-5.3,.5],[x+5.2,.5],[x+5.2,2.6],[x+4,3.55],[x-4,3.55],[x-5.3,2.6]],
   [[x-4.1,4.3],[x+4.1,4.3],[x+4.8,6.8],[x-4.8,6.8]]]),[[111.5,4.5,4.1]],[
   floor('hold',2.85,'主甲板下层/Lower main deck','生活区在货舱与后部机房之间  外侧开口连接各段货舱|Crew quarters sit between the cargo modules and engineering.',[
    area('nose','hold',9.5,0,13.2,10.1,'舰艏货舱/Forward hold',100,{subgrids:[[-1.2,0,4,5,3],[2.75,0,2,5,2]]}),
    ...catModules.map((x,i)=>area('bay'+(i+1),'grid',x,0,10.35,12.1,'货舱 '+(i+1)+'/Bay '+(i+1),99,{group:'bays',subgrids:[[-.69,.7,6,4,4],[3.82,.7,1,4,2],[-.69,-2.66,5,1,4]]})),
    area('quarters','hab',69,0,8.6,10.6,'舰员宿舍/Crew quarters',99,{fittings:'sleep'}),
    catLadder(),area('lower','turret',83,0,4.7,4.7,'腹炮通道/Ventral access',86),
    area('eng','eng',95.4,0,15.6,12.4,'机房/Engineering',96),
    area('entry','lift',75.2,-5.15,3.4,2.9,'登舰梯/Boarding lift',79),
    area('podBottom','hab',74.3,19.3,14.5,4.7,'指挥舱下层/Lower pod',77)
   ],[passage(1.35,8,5.8,64,5.8,64,0,99,0),passage(1.5,75.2,-5.15,75.2,0)]),
   floor('upper',8.07,'主甲板上层/Upper main deck','指挥舱在左舷  沿横廊回到船体可到右舷牵引台|Port command module. The cross passage leads to the starboard tractor station.',[
    area('bridge','bridge',63.6,19.4,10.4,5.5,'左舷指挥舱/Command module',110),
    area('link','pass',70.1,11.8,3.8,9.65,'横廊/Cross passage',86),
    area('pod','hab',76.4,19.2,10.6,5.4,'指挥舱后段/Aft pod',75),
    area('tow','tow',72,-8.25,6.1,4.3,'右舷牵引台/Starboard tractor',91),
    area('catwalk','pass',39,-5.45,51,1.9,'货舱栈道/Cargo catwalk',91),
    ...catWalk(),catLadder(),area('power','power',90.4,0,13.9,8.5,'动力设备/Power plant',95)
   ],[passage(1.5,63,19.4,70,19.4,70,-5.45,14,-5.45),passage(1.6,70,0,93,0)])
  ],0,[
   area('upperGun','turret',17.9,0,4.2,4.2,'背部炮塔/Dorsal',98,{z:12.8,size:'2 × S4'}),
   area('lowerGun','turret',81.8,0,4.5,4.5,'腹部炮塔/Ventral',98,{z:.55,size:'2 × S4'})
  ],{family:'caterpillar',summary:'2 MAN   /   576 SCU',colors:['#ffbd62','#ee8344','#a8efdc'],offsetParts:[catCab,catNeck,catWing]})

 // Retain the reviewed five-stop Ironclad layout. The port command-pod hatch
 // lies 11.77 m along the 28.43 m module, forward of the ladder at 19.47 m.

 const drakEdge=[
  [0,13],[3,13],[3,16],[8,16],[10,19],[16,19],[18,19.8],[29,19.8],[33,20.5],[46,20.5],[46,19.5],[69,19.5],
  [71,20.3],[78,20.3],[81,19],[92,19],[96,17.6],[110,17.6],[111,17],[117,17],[117,10],[109,9],[108,4],[117,4],[117,0]
 ]
 const drakPanels=[
  [[.9,8],[4,7],[10,9],[13,12.5],[9,15],[5,14],[.9,12]],[[6,11],[18,11],[24,14],[21,16],[12,16]],
  [[16,16],[40,16],[45,18],[39,19],[23,19]],[[21,12],[51,12],[59,14],[24,14]],
  [[45,16],[69,16],[74,19],[51,18.5]],[[69,9],[80,9],[86,16.5],[74,18],[70,16]],
  [[78,12],[89,10],[106,10],[110,15],[90,17],[82,17]],[[91,.6],[111,.6],[111,3],[89,5]],
  [[66,6],[73,7],[75,10],[64,10]],[[85,5],[108,5],[106,8],[89,9]]
 ]
 function ironclad(id,assault){
  const lift=()=>area('shaft','lift',71,15.2,4,3.8,'主电梯/Main lift',97)
  const holds=pair('grid','grid',39.1,6.4,25,7.5,'前货网 720/Bay 720',105,{mesh:[20,6]})
  const after=assault?pair('aftbay','garage',58,6.4,11,8,'车位/Parking',99,{shape:'parking'}):pair('aftbay','grid',58.5,6.4,12.5,7.5,'后货网 360/Aft 360',93,{mesh:[10,6]})
  const collar=76.6,head=collar-11.77
  const shaftStops=assault?[3.41,7.56,11.67,15.67,20.1]:[3.38,7.53,10.59,15.69,20.1]
  install(id,'ironclad',drakEdge,drakPanels,[[117,13,6.5],[117,0,6]],[
   floor('cargo',shaftStops[0],'主甲板/Cargo deck',assault?'前货网各 720 SCU，车位无固定货格。|Two forward grids, 720 SCU apiece. Vehicle pads are not cargo grids.':'前网各 720 SCU，后网各 360 SCU。|Forward grids 720 SCU each. Aft grids 360 each.',[
    area('ramp','ramp',10,0,19,18,assault?'重型坡道/Heavy ramp':'前坡道/Bow ramp',94),
    ...holds,...after,lift(),area('work',assault?'work':'rear',80.75,0,4.25,12,assault?'维修区/Workshop':'后舱/Aft bay',82),
    // Two small port bays abreast on the approach to the main lift, distinct
    // from the Assault's aft vehicle spaces. Layout only, no added cargo.
    area('sideBay1','garage',73.5,5.06,8.56,4.48,'左舷小车库 1/Port bay 1',97,{group:'sideBays',shape:'parking',entry:'inboard'}),
    area('sideBay2','garage',73.5,10.21,8.56,4.48,'左舷小车库 2/Port bay 2',97,{group:'sideBays',shape:'parking',entry:'inboard'}),
    area('lowerWell','turret',73.8,0,4.5,4.5,'腹炮入口/Ventral access',103),
    area('machinery','eng',91,0,16,12,'工程舱/Engine room',88)
   ],[passage(2,20,0,66,0),passage(1.85,66,-11.2,66,15,69,15),passage(1.65,66,5.06,69.22,5.06),passage(1.65,66,10.21,69.22,10.21),passage(1.8,66,0,71.55,0)]),
   floor('utility',shaftStops[1],'对接与工程/Docking & engineering','右舷是空间站对接口。左舷指挥模块另有接口。|Station collar to starboard. Separate command-pod connection to port.',[
    area('secure',assault?'arms':'locker',17,0,10,13,assault?'军械库/Armory':'独立货舱 40/Secure 40',96,assault?{cells:4}:{subgrids:[[-2.3,-3.8,2,2,2],[-2.3,0,2,2,2],[-2.3,3.8,2,2,2],[2.3,-3.8,2,2,2],[2.3,3.8,2,2,2]]}),
    ...(!assault?[area('tow','tow',8,10.5,6,6,'牵引台/Tractor beam',81)]:[area('noseP','turret',8,10.5,6,6,'左炮位/Port gun',81)]),
    area('noseS','turret',8,-10.5,6,6,'右炮位/Stbd gun',81),
    ...pair('walk','pass',42,12.4,39,2,'栈道/Catwalk',74),area('roof','lock',61,-16,4,4,'舱顶梯/Roof ladder',68),
    lift(),area('dock','dock',80,-11,7,7,'右舷对接/Collar',103),
    area('console','console',91,5.3,5,4,'主工程台/Engineering',101),area('power','power',86,1,10,4,'动力装置/Power',74),
    area('drive','drive',87,-5,6,5,'量子引擎/Quantum',54)
   ],[passage(2,13,13,13,-13),passage(2,13,12.4,71,12.4,71,-12.4,13,-12.4)]),
   floor('hab',shaftStops[2],'生活层/Crew deck','两条走道的尽头各有一间卫浴，不另分出小径。|One washroom directly at each passage end.',[
    area('ops','ops',63.5,0,12,13,'指挥室/Operations',104),lift(),
    area('hab','hab',86,-11,14,4.6,'舰员宿舍/Quarters',102),
    area('common','lounge',86,-1.4,13,8.3,'生活舱/Habitation',90),
    area('head1','wc',96,-7.2,4,3.5,'卫浴/WC',80,{group:'heads'}),
    area('head2','wc',96,4.4,4,3.5,'卫浴/WC',80,{group:'heads'}),
    area('ladder','ladder',72,-11,3.6,4,'梯间/Ladder',60)
   ],[passage(2.3,71,13.2,71,-7.2,94,-7.2),passage(2.3,71,4.4,94,4.4),passage(2.3,75,-7.2,75,4.4)]),
   floor('capt',shaftStops[3],'船长舱与指挥舱/Captain & command pod','左舷向外经侧接口连接指挥舱，向内是船长舱。|Port collar to the command pod, inboard passage to the captain’s cabin.',[
    lift(),area('capt','capt',80,-1.1,15.5,5.4,'船长舱/Captain',107),area('head','wc',75,3.6,3.4,3,'独立卫浴/Private WC',64),
    area('collar','dock',collar,19.3,3.4,5.2,'侧接口/Side collar',96),
    area('command','podship',head+14.215,25.7,28.43,7.6,'指挥模块/Command pod',112,{shape:'pod'}),
    area('access','ladder',head+19.47,27.1,2,2,'外梯/Ladder',53,{pin:true})
   ],[passage(2.4,73,15.2,82.4,15.2,82.4,3.6),passage(2.4,collar,16.2,collar,22.2)]),
   floor('lookout',shaftStops[4],'顶部观景位/Observation stop','顶端观景仍在电梯轿厢内。|The lookout is the lift car at its top stop.',[area('shaft','lift',71,15.2,4,3.8,'观景位/Lookout',108)])
  ],0,[
   area('noseS','turret',9.5,-12,4.8,4.8,'右前炮/Stbd bow',96,{z:14,group:'nose',size:'2 × S3'}),
   ...(assault?[area('noseP','turret',9.5,12,4.8,4.8,'左前炮/Port bow',96,{z:14,group:'nose',size:'2 × S3'})]:[]),
   area('lower','turret',74,0,6,6,'腹炮/Ventral',91,{z:4,size:assault?'4 × S5':'2 × S5'}),
   ...pair('rack','launcher',86,11.6,8.5,3.4,'鱼雷发射井/Torpedo cells',74,{z:20,size:'5 × S5',cells:5}),
   ...(assault?pair('ram','station',9.2,11.4,4,4,'前遥控炮/Fwd remote',69,{z:4,size:'4 × S3'}):[]),
   area('inside','station',62,0,3.2,3.2,'货舱内炮/Interior remote',59,{z:11,size:'2 × S2'}),
   ...pair('remote','station',80,13,4.5,4.5,'遥控炮/Remote',73,{z:19,size:'2 × S3'})
  ],{family:'ironclad',summary:(assault?'3 MAN   /   1,440':'2 MAN   /   2,200')+' SCU',colors:['#ffc571','#eb8255','#99e3c8'],module:'command'})
 }
 ironclad('ironclad',false)
 ironclad('ironcladassault',true)


 const yachtEdge=[
  [0,1],[8,4.1],[17,6.8],[30,11],[43,14.3],[58,18],[74,21],[87,23],[97,26],[110,28],[116,32],
  [132,35],[150,38],[161,39.4],[174,40],[186,39.6],[195,37.5],[202,35],[205,33],[205,30],[201,25],[198,20],[200,14],[205,10],[209,8],[210,5],[210,0]
 ]
 const yachtPanels=[
  [[6,1.2],[15,4],[67,13],[82,18],[67,16],[30,9],[12,4]],[[40,4],[81,7],[101,13],[112,18],[94,16],[73,11]],
  [[89,17],[111,18],[135,23],[167,34],[150,27],[135,25],[113,21]],
  [[101,4],[130,5],[157,17],[184,27],[152,21],[134,12],[113,9]],
  [[163,30],[180,35],[192,36],[201,33],[199,25],[192,29],[182,31]],
  [[169,22],[187,21],[197,16],[202,30],[185,28]],
  [[156,2],[181,4],[191,10],[180,15],[173,12]]
 ]
 const pairs890=(x,y)=>pair('lift','lift',x,y,4,3.2,'升降梯/Lift',62)
 install('890jump','yacht',yachtEdge,yachtPanels,[[200,27,8],[205,6,5]],[
  floor('belly',5.9,'舰腹炮位/Ventral gun','舰腹炮位在中前段下方。|The lower gun sits below the forward half of the hull.',[
   area('lower','turret',94,0,7,7,'下炮位/Lower gun',100)
  ]),
  floor('cargo',12.1,'机库与货舱/Hangar & cargo','前部机库货网共 100 SCU，后平台 288 SCU。动力与量子组件靠近后部平台。|Forward hangar grids total 100 SCU. Rear platform takes 288. Machinery is aft.',[
   area('hangar','bay',69,0,33,16,'前机库/Hangar',110,{shape:'pad'}),
   ...pair('front','grid',58,9.5,6.25,1.25,'货格 · 10/Grid 10',41,{mesh:[5,1]}),
   ...pair('mid','grid',71,12,6.25,1.25,'货格 · 10/Grid 10',42,{mesh:[5,1]}),
   ...pair('back','grid',83,13,6.25,3.75,'货格 · 30/Grid 30',46,{mesh:[5,3]}),
   area('platform','freight',165,0,15,7.5,'后平台 · 288/Lift 288',106,{mesh:[12,6]}),
   ...pairs890(155,14),area('eng','eng',181,0,13,17,'机房/Machinery',98),
   area('drive','drive',180.5,0,3.6,3.6,'量子引擎/Quantum',52,{pin:true}),
   ...pair('cool','cool',185,5,3,3,'冷却器/Cooler',45,{pin:true})
  ]),
  floor('hab',17.6,'舰员层/Crew deck','医疗舱在左舷，舰员宿舍在右舷。备用舰桥与军械库位于舰员区后方。|Port medical, starboard cabins. Secondary bridge and armory aft of the crew spaces.',[
   ...pair('lock','lock',94,9.5,4,4,'气闸/Airlock',60),
   area('games','lounge',101,0,8,10,'娱乐室/Games',62),
   area('med','med',117.5,10,12,7,'医疗舱 · T2/Medical T2',100,{beds:[[2,1]]}),
   area('bunks','hab',119,-12,18,7,'舰员宿舍/Quarters',99,{cells:4}),
   area('lounge','lounge',117,0,12,9,'舰员休息室/Lounge',76),
   area('mess','mess',134,0,8,17,'餐厅与厨房/Mess',78),
   area('arms','arms',141.4,10.4,6,6,'军械库/Armory',85),
   area('battle','bridge',147,-2,7.5,8,'备用舰桥/Secondary',103),
   area('escape','pod',148,-12,5,6,'逃生舱/Escape',91),...pairs890(154,13)
  ],[passage(1.8,96,5.4,129,5.4,129,-7,100,-7),passage(2,139,7,139,-9)]),
  floor('atrium',24.4,'中庭下层/Lower atrium','泳池在前，救生区分列中庭两侧。迎宾厅两端为对接入口。|Pool forward. Lifeboats to either side of the atrium. Docking access from the entrance hall.',[
   area('upper','turret',35,0,7,7,'上炮位/Upper gun',72),
   area('pool','lounge',125,0,12,9,'泳池/Pool',88),
   ...pair('spa','lounge',137,10,10,7,'水疗/Spa',73),
   area('atrium','lounge',154,0,20,13,'中庭/Atrium',110),
   ...pair('pods','pod',150,18,9,5,'救生区/Lifeboats',99,{cells:3}),
   ...pairs890(154,11),area('hall','lounge',176,0,12,34,'迎宾厅/Entrance',96),
   ...pair('dock','dock',176,25,8,7,'对接/Collar',100)
  ],[passage(2.4,132,0,144,0),passage(2.2,164,0,170,0),passage(3,176,17,176,21.5),passage(3,176,-17,176,-21.5)]),
  floor('suites',28.9,'套房与餐厅/Suites & dining','船主套房在中庭后方。两侧是客房，前方是酒吧和餐厅。|Owner’s suite aft of the atrium. Guest suites to either side. Bar and dining forward.',[
   area('dining','mess',109,0,19,13,'餐厅/Dining',96),area('bar','lounge',128,0,9,10,'酒吧/Bar',88),
   area('atrium','lounge',152,0,18,12,'中庭/Atrium',97),
   ...pair('guests','hab',141,14,18,8,'客房/Guest suites',90,{cells:2}),
   ...pair('foyer','pass',158,13.5,11,4,'回廊/Gallery',66),
   area('capt','capt',173,0,13,17,'船主套房/Owner’s suite',107),
   area('office','capt',176,-12.8,9,7,'书房/Office',71),
   area('private','lounge',176,12.8,9,7,'会客室/Salon',71)
  ],[passage(2.2,118,0,124,0),passage(2.2,133,0,143,0),passage(2.2,161,0,166,0)]),
  floor('bridge',31.7,'舰桥与回廊/Bridge & gallery','舰桥向后接上层回廊，可沿中庭下行至套房层。|The upper gallery runs aft from the bridge. Descend through the atrium to the suite deck.',[
   area('bridge','bridge',125,0,11,14,'主舰桥/Bridge',107),
   area('gallery','pass',145,0,18,11,'上回廊/Gallery',97),
   area('stairs','stairs',161,0,5,6,'中庭梯/Stairs',85)
  ],[passage(2.4,130,0,159,0)])
 ],2,[
   area('upper','turret',35,0,5.6,5.6,'上炮位/Upper gun',103,{size:'2 × S4',z:24}),
   area('lower','turret',94,0,6.2,6.2,'下炮位/Lower gun',94,{size:'2 × S4',z:6}),
   // Longitudinal references inherited from the loadout chart. Do not
   // infer seats or a port/starboard assignment from a weapon hardpoint ID.
   area('remote1','station',155,0,4.5,4.5,'遥控炮/Remote',78,{group:'remotes',z:12,size:'2 × S3'}),
   area('remote2','station',187,0,4.5,4.5,'遥控炮/Remote',78,{group:'remotes',z:36,size:'2 × S3'})
  ,...[[3,50,49],[8,50,21],[32,27,21],[32,73,21],[57,50,59],[90,50,59],[92,50,23]].map(([x,y,z],i)=>area('pdc'+i,'station',x*2.1,(50-y)*.8,2.5,2.5,'近防/PDC',48,{z:(100-z)*.4,group:'pdc',size:'S1'}))
 ],{family:'origin',summary:'2 MAN   /   2 REMOTE   /   7 PDC   /   388 SCU',colors:['#b2ebfc','#babafa','#ffe1a6']})

 // Reclaimer: central box girder, articulated salvage claw below the nose and paired
 // engine booms. Power is in the centre, never in the outboard engine pods.
 const recEdge=[[0,2.6],[3,6],[16,8],[26,12],[31,13.5],[35,20],[70,20],[74,16],[93,15],[99,13],[119,13],[121,18],[137,18],[139,14],[153,13],[158,9],[160,7],[160,0]]
 const recPanels=[
  [[4,3.2],[17,5],[26,8],[34,13],[25,10],[10,6]],[[15,2],[33,2],[36,5],[30,6],[19,5]],
  [[32,9],[57,10],[65,12],[72,15],[65,17],[36,17]],[[42,4],[64,3],[68,8],[42,8]],
  [[69,6],[90,7],[96,10],[92,13],[78,12]],[[101,1],[108,5],[129,6],[130,9],[108,11],[100,8]],
  [[121,14],[134,14],[134,17],[122,17]],[[133,6],[154,6],[154,10],[144,11],[133,10]]
 ]
 const recBoom=[
  [[37,17],[60,17],[60,47],[37,47]],[[34,46],[42,43],[64,43],[70,46],[70,58],[66,60],[36,60],[34,57]],
  [[74,12],[85,12],[85,35],[76,35]],[[68,34],[73,31],[90,31],[94,34],[94,43],[87,46],[72,46],[68,41]]
 ]
 const recLift=()=>area('shaft','lift',98,0,6.5,7,'主升降梯/Main lift',94)
 const salvageLift=()=>area('freight','freight',147,0,5,6,'后升降梯/Aft lift',85)
 install('reclaimer','reclaimer',recEdge,recPanels,[[70,51.5,10],[94,38,9]],[
  floor('cargo',10,'货舱/Cargo hold','主货舱位于舰体中部下方。八片货网合计 180 SCU。|The lower hold is amidships. Eight secured grids total 180 SCU.',[
   area('mainhold','hold',84,0,20,10.6,'主货舱 · 180/Hold 180',109,{shape:'cargo',subgrids:[-8.2,-3,3,8.2].flatMap(x=>[-3.2,3.2].map(y=>[x,y,Math.abs(x)>5?2:3,3,3]))}),
   recLift(),area('door','hatch',105,0,4,6,'舱口/Hatch',82)
  ]),
  floor('bridge',13.1,'舰桥/Bridge','舰桥在前部，驾驶舱后方设工程终端和炮控台。前部升降梯通往生活区。|The forward cockpit has engineering and fire controls behind it. The forward lift serves the crew deck.',[
   area('bridge','bridge',12,-1,9,9,'舰桥/Bridge',109),area('station','station',21,0,4,4,'炮控台/Turret station',82),
   area('terminal','console',29,0,4,4,'工程终端/Terminal',100),area('lift','lift',26,-5,4,3,'前梯/Fwd lift',92),
   area('ladder','ladder',22,-6,2,2,'爬梯/Ladder',40),area('entry','entry',24,-9,3,2,'登舰梯/Entry',80)
  ],[passage(2,16,0,19,0),passage(2,23,0,27,0),passage(1.8,26,0,26,-3.5)]),
  floor('storage',15.5,'回收舱/Salvage hold','按升降梯停靠区单列。回收舱在处理区下方，不额外计入货网。|Lift-stop diagram. The salvage hold is beneath processing and adds no rated grid space.',[
   recLift(),area('hold','hold',124,0,38,13,'回收舱/Salvage hold',106),salvageLift()
  ]),
  floor('salvage',17.9,'工程与处理/Salvage processing','工程台在动力装置附近，处理区四片货网合计 240 SCU。|The engineering station is by the power plant. Four processing grids provide 240 SCU.',[
   area('power','power',75.5,0,6,5,'动力装置/Plant',84),area('console','console',81,0,4,4.5,'工程台/Engineering',103),
   area('shield','shield',85,-5,6,5,'护盾/Shield',61),area('cooler','cool',84,8,6,5,'冷却器/Cooler',58),
   area('drive','drive',91,0,4,6,'量子引擎/Quantum',69),recLift(),
   ...pair('fore','grid',113,6.5,8.75,6.25,'前网 · 70/Grid 70',82,{mesh:[7,5]}),
   ...pair('factory','craft',126,6.5,10,5,'处理台/Processor',100),
   ...pair('aft','grid',140,6.5,6.25,6.25,'后网 · 50/Grid 50',79,{mesh:[5,5]}),
   salvageLift()
  ],[passage(2,101,0,144,0)]),
  floor('hab',25.1,'生活与对接/Crew & docking','船长舱在右舷，舰员舱在左舷。对接枢纽靠近餐厅，身后是气闸与主升降梯。|Captain to starboard, crew to port. Docking hub near the mess, airlocks and main lift aft.',[
   area('lift','lift',26,-5,4,3,'前梯/Fwd lift',67),area('comp','eng',41,0,15,11,'设备舱/Equipment',69),
   area('pods','pod',55,-6,7,5,'逃生舱室/Escape',92),area('server','scan',55,6,7,5,'服务器间/Server room',56),
   area('dock','dock',65,0,6,5,'对接枢纽/Docking hub',97),area('mess','mess',65,-8,7,6,'餐厅/Mess',81),
   area('capt','capt',79,-7,11,7,'船长舱/Captain',105),area('bunks','hab',79,7,11,7,'舰员宿舍/Quarters',89,{fittings:'sleep'}),
   ...pair('airlock','lock',91,12,5,5,'气闸/Airlock',93),recLift()
  ],[passage(1.9,49,0,62,0),passage(2,68,0,95,0),passage(2,91,-9.5,91,9.5)])
 ],4,[
  area('top','turret',22,0,6,6,'上炮位/Top gun',100,{size:'2 × S5',z:32}),
  ...pair('nose','station',9,5,3.8,3.8,'前遥控/Forward',88,{size:'2 × S3',z:14}),
  ...pair('aft','station',141,11,3.8,3.8,'后遥控/Aft',83,{size:'2 × S3',z:14}),
  area('ventral','station',76,0,5,5,'腹遥控/Ventral',86,{size:'2 × S3',z:5}),area('upper','station',104,0,5,5,'背遥控/Dorsal',85,{size:'2 × S3',z:38})
 ],{family:'reclaimer',booms:recBoom,summary:'1 MAN   /   6 REMOTE   /   420 SCU',colors:['#e0cd88','#76cdb5','#eda868']})


 // These are draughtsman's stations for a legible side elevation. The crown and keel
 // are interpolated independently. Superstructure and pods have their own profiles.
 const drawings={
  caterpillar:{
   sections:[[0,8.4,2.1],[3,9.38,1.8],[15,9.5,1.7],[17.8,11,1.1],[19.8,10,1.1],[63,10,1.1],[66,11.2,1.2],[72,11.5,1.3],[78,11.7,.4],[81,11.7,.1],[86,12,.1],[89,13.4,.5],[99,13.4,1.2],[104.8,11.7,1.9],[108,10.8,2.1],[111.5,10.8,2.1]],
   sideExtras:[[[56,9.1],[59,10.5],[76,10.5],[85,9.3],[86,4.3],[78,3.4],[66,3.4],[56,6.1]]],
   sidePanels:[...catModules.map(x=>[[x-4.9,2],[x-4.9,8.4],[x-4.1,9.3],[x+4.15,9.3],[x+4.9,8.4],[x+4.9,2]]),
    [[2,3],[4,8],[14.7,8],[14.7,3]],[[66,4],[69,10],[79,10],[83,4]],[[86,3],[88.8,12],[102,10.5],[102,4]]],
   cap:[[65,17],[76,17],[81,18],[81,21],[65,21]],center:[[72,-3],[99,-3],[103,0],[99,3],[72,3]],
   glassSide:[[56.4,7.7],[57,9.3],[60,10.2],[64,10.2],[64,9],[59,8.7]],
   glassPlan:[[56,18.7],[59.2,17.2],[62,17.2],[62,21.9],[58.4,21.9],[56,20.8]],
   louvers:[[66,6,5,1.44],[88,6,8,1.7],[5,4.3,5,1.58]]
  },

  polaris:{
   sections:[[0,15,13],[12,18,11],[20,20,8],[36,22,7],[53,22,5],[70,22,4],[95,24,4],[116,25,4],[130,25,4],[143,23,3],[159,23,4],[173,20,7],[181,18,11]],
   sideExtras:[
    [[138,25],[145,31],[151,31],[151,34],[168,34],[170,32],[178,31],[179,26],[174,25],[153,25],[150,19],[146,19],[146,23]],
    [[156,32],[162,32],[176,39.8],[176,40],[170,38],[160,34]],
    [[118,20],[127,21],[139,26],[140,25],[132,19],[125,18]],
    [[37,19],[46,23],[50,23],[56,20]],
    [[11,8],[22,8],[24,5],[20,4],[17,5],[11,5]],
    [[139,5],[150,7],[159,4],[159,2],[157,1],[149,0],[142,0]]
   ],
   sidePanels:[
    [[14,17],[34,21],[37,19],[31,16],[23,16]],[[14,12],[33,12],[40,14],[35,15],[17,15]],
    [[31,8],[43,10],[48,12],[61,12],[61,7],[50,6]],[[44,16],[64,20],[72,21],[61,18],[54,16]],
    [[65,9],[80,9],[84,12],[77,14],[63,14]],[[63,6],[81,6],[84,8],[68,8]],
    [[69,17],[84,21],[108,22],[112,20],[94,19],[84,16]],[[84,10],[94,15],[105,14],[110,10],[108,6],[98,8]],
    [[109,18],[126,24],[130,23],[117,17]],[[109,6],[112,14],[120,16],[127,14],[126,5]],
    [[118,16],[140,19],[148,17],[138,14],[132,14]],[[128,6],[132,11],[141,12],[145,7],[141,5]],
    [[151,31],[165,31],[168,29],[176,29],[177,27],[166,27],[164,28],[151,28]],
    [[166,12],[168,16],[177,18],[179,15],[178,11],[174,9],[167,10]]
   ],
   glassSide:[[1,14.4],[12,17],[16,16],[12,13.4],[4,13.4]],
   glassPlan:[[1,2],[6,4],[13,4.8],[17,3],[19,1],[19,-1],[17,-3],[13,-4.8],[6,-4],[1,-2]],
   cap:[[89,8],[96,15],[116,17],[135,17],[145,11],[145,-11],[135,-17],[116,-17],[96,-15],[89,-8]],
   center:[[22,5],[27,7],[52,7],[59,3],[68,2],[68,-2],[59,-3],[52,-7],[27,-7],[22,-5]],
   louvers:[[14,4,5,1.2],[39,13,5,1.1],[78,11,4,1.5],[98,22,5,1.1],[129,31,4,1.5],[154,35,8,1.6]],
   pods:[{z:17.5,h:9},{z:15,h:10},{z:20,h:12}]
  },
  idris:{
   sections:[[0,26,24],[12,27,10],[37,29,6],[62,30,5],[78,29,4],[83,30,2],[137,30,2],[145,34,6],[164,36,6],[175,38,11],[189,39,14],[203,35,19],[209,33,23],[243,32,25]],
   sideExtras:[
    [[139,36],[151,37],[158,43],[162,44],[143,45],[139,48],[146,50],[169,50],[190,48],[184,46],[182,45],[181,35]],
    [[211,30],[221,38],[224,38],[225,57.5],[226,39],[228,32],[229,42],[230,32],[242,32],[243,31],[240,24],[220,24]],
    [[132,14],[151,12],[175,10],[190,15],[210,17],[213,23],[201,23],[193,25],[202,27],[210,26],[213,35],[201,37],[158,40],[139,33]],
    [[68,18],[81,23],[101,22],[110,21],[110,18],[99,15],[72,15]],
    [[114,2],[122,0],[128,0],[136,3]]
   ],
   sidePanels:[
    [[9,24],[32,25],[54,26],[52,21],[34,19],[23,11],[14,12]],[[43,13],[49,20],[67,20],[60,17],[56,9],[47,9]],
    [[57,22],[72,27],[92,26],[94,21],[73,22],[72,20],[59,20]],[[73,11],[78,16],[94,14],[99,10],[86,10]],
    [[94,26],[122,26],[126,21],[92,21]],[[93,12],[109,15],[115,11],[124,10],[127,7],[101,6]],
    [[131,22],[145,30],[153,33],[152,25],[141,17],[132,17]],[[142,11],[150,20],[159,25],[165,22],[160,12],[169,8],[151,8]],
    [[168,29],[173,35],[189,34],[191,32],[180,26],[172,26]],[[170,15],[184,18],[192,24],[200,21],[195,17],[184,14]],
    [[191,27],[196,31],[200,33],[210,32],[208,28]],[[214,28],[220,30],[237,31],[235,26],[218,26]],
    [[146,48],[162,50],[176,48],[169,45],[157,46]]
   ],
   glassSide:[[140,48],[156,48],[165,47],[160,44],[145,45]],
   glassPlan:[[142,5],[145,9],[154,9],[160,5],[160,-5],[154,-9],[145,-9],[142,-5]],
   cap:[[139,6],[143,11],[160,10],[184,5],[193,1],[193,-1],[184,-5],[160,-10],[143,-11],[139,-6]],
   center:[[9,2],[54,4],[72,8],[132,8],[138,4],[138,-4],[132,-8],[72,-8],[54,-4],[9,-2]],
   louvers:[[36,12,6,2.7],[82,20,7,2.1],[111,18,4,2.9],[144,45,5,2.2],[176,59,6,2.8],[196,34,4,1.7]],
   pods:[{z:17,h:4},{z:15,h:7},{z:18,h:13},{z:15,h:21}]
  },
  ironclad:{
   sections:[[0,13,6],[5,16,3],[13,17,3],[22,17,4],[27,16,5],[43,16,5],[59,17,4],[63,20,3],[67,21,2],[81,21,1],[87,20,5],[93,19,4],[102,19,3],[110,18,4],[117,18,5]],
   sideExtras:[
    [[2,3],[6,3],[8,0],[12,0],[17,4]],[[55,16],[63,22],[73,23],[75,24],[82,24],[84,20],[97,20],[89,14],[62,12]],
    [[60,17],[74,15],[93,15],[93,19],[89,23],[77,23],[70,25],[66,23],[61,21]]
   ],
   sidePanels:[
    [[4,14],[10,14],[12,12],[11,6],[4,7]],[[16,15],[26,14],[27,10],[18,9],[16,10]],
    [[28,14],[55,14],[57,12],[52,10],[28,10]],[[38,6],[66,6],[63,9],[36,9]],
    [[65,11],[67,14],[78,14],[85,10],[88,5],[76,3],[68,4]],
    [[71,18],[76,22],[89,21],[91,17]],[[87,12],[97,17],[104,16],[105,13],[93,11]],
    [[93,6],[105,10],[114,9],[113,5]]
   ],
   glassSide:[[61,19],[66,22],[72,22],[68,19]],glassPlan:[[65,26],[68,28.2],[72,28],[70,25],[68,23.5]],
   cap:[[19,11],[56,11],[59,7],[59,-7],[56,-11],[19,-11],[17,-9],[17,9]],
   center:[[57,5],[59,7],[70,7],[72,5],[94,4],[94,-4],[72,-5],[70,-7],[59,-7],[57,-5]],
   louvers:[[24,15,6,2.4],[57,14,6,1.1],[89,13,5,2.8],[91,6,8,1.8]]
  },
  yacht:{
   sections:[[0,24,22],[8,25,15],[11,25,11],[27,26,11],[56,26,10],[91,26,7],[121,29,4],[143,32,2],[164,34,1],[187,34,2],[197,32,4],[200,27,8],[206,25,10],[210,20,14]],
   sideExtras:[
    [[0,10],[11,12],[68,18],[101,19],[108,14],[75,14],[17,9],[1,9]],
    [[99,26],[116,30],[139,37],[165,40],[182,40],[195,39],[198,36],[189,35],[187,28],[142,24]],
    [[116,29],[120,33],[132,42],[144,45],[166,45],[181,43],[164,41],[147,40],[136,36],[128,32]]
   ],
   sidePanels:[
    [[4,23],[26,25],[87,25],[95,23],[61,20],[31,18],[25,12],[12,13]],[[41,11],[94,17],[107,15],[117,7],[103,9],[88,13]],
    [[93,22],[109,23],[120,18],[137,14],[158,16],[160,10],[138,9],[122,10],[110,17]],
    [[131,23],[177,23],[203,21],[191,20],[159,20],[153,16],[138,17]],
    [[134,32],[158,36],[176,35],[166,30],[145,27]],[[175,8],[196,13],[204,14],[196,7],[184,4]]
   ],
   glassSide:[[106,28],[126,34],[146,39],[175,39],[194,38],[186,36],[157,32],[129,30]],
   glassPlan:[[117,1],[123,7],[134,13],[145,14],[151,10],[145,4],[143,0],[145,-4],[151,-10],[145,-14],[134,-13],[123,-7],[117,-1]],
   cap:[[48,5],[72,11],[81,11],[84,7],[84,-7],[81,-11],[72,-11],[48,-5],[45,-2],[45,2]],
   center:[[92,1],[106,8],[128,15],[153,19],[175,19],[190,15],[197,9],[199,0],[197,-9],[190,-15],[175,-19],[153,-19],[128,-15],[106,-8],[92,-1]],
   louvers:[[97,20,4,2.4],[128,25,5,2.3],[173,31,8,2.3]]
  },
  reclaimer:{
   sections:[[0,23,15],[8,29,13],[22,32,12],[34,33,10],[53,33,9],[70,30,11],[87,30,12],[96,31,10],[105,43,11],[127,43,17],[143,40,20],[155,37,23],[160,34,25]],
   sideExtras:[
    [[6,10],[19,12],[26,11],[64,11],[70,9],[80,10],[85,7],[77,3],[44,4],[23,4],[11,3],[9,5],[17,6],[29,5],[29,8],[15,8],[6,7]],
    [[32,9],[33,31],[38,34],[52,34],[61,37],[66,37],[70,33],[70,12],[65,7],[38,7]],
    [[67,24],[74,31],[88,31],[92,27],[90,13],[85,11],[76,13]],
    [[96,34],[105,42],[109,44],[116,45],[134,45],[142,42],[152,40],[143,38],[114,40],[102,36]]
   ],
   sidePanels:[
    [[2,20],[13,25],[20,24],[27,20],[20,17],[7,16]],[[12,27],[21,31],[28,31],[37,25],[26,25]],
    [[35,27],[42,32],[60,31],[68,26],[67,17],[58,11],[42,10],[35,19]],
    [[70,17],[77,24],[85,27],[85,22],[79,15]],[[87,16],[103,22],[120,21],[119,16],[105,13]],
    [[84,27],[112,33],[118,28],[104,22],[90,23]],[[111,39],[128,41],[151,36],[149,31],[128,30],[121,34]],
    [[123,24],[151,31],[148,25],[134,21]]
   ],
   glassSide:[[.4,21],[5,23],[9,21],[9,17],[1,16]],glassPlan:[[.5,2],[4,5],[8,5],[10,2],[10,-2],[8,-5],[4,-5],[.5,-2]],
   cap:[[14,4],[31,4],[34,3],[34,-3],[31,-4],[14,-4],[11,0]],
   center:[[64,3],[70,6],[136,6],[152,4],[153,-4],[136,-6],[70,-6],[64,-3]],
   louvers:[[36,35,4,5.5],[38,52,5,5.6],[76,37,4,3.4],[109,11,5,1.8],[128,11,6,3.8]],
   pods:[{z:16,h:11},{z:8,h:26},{z:14,h:8},{z:11,h:16}]
  }
 }
 function mirror(poly){return poly.map(([x,y])=>[x,-y])}
 function heightPair(h,x){
  const row=h.drawing.sections
  for(let i=1;i<row.length;i++)if(row[i][0]>=x){
   const a=row[i-1],b=row[i],u=Math.max(0,(x-a[0])/(b[0]-a[0]))
   return [a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u]
  }
  return row.at(-1).slice(1)
 }
 function compartment(a){
  // Cabin traces in the same ship axes as the survey. Do not change the
  // exterior mesh or the nominal dimensions used for picking and labels.
  if(a.corners)return a.corners
  const x=a.x-a.l/2,y=a.y-a.w/2,b=x+a.l,c=y+a.w,m=a.y,s=Math.min(a.l,a.w)
  if(a.shape==='pod')return [[x,m],[x+4,y+1.1],[x+11,y],[b-5,y],[b,y+2],[b,c-1],[x+10,c],[x+5,c-1]]
  if(['turret','gunLift','station'].includes(a.kind))return Array.from({length:12},(_,i)=>[a.x+s*.48*Math.cos(i*Math.PI/6),m+s*.48*Math.sin(i*Math.PI/6)])
  if(a.kind==='bridge')return [[x,m-s*.22],[x+s*.25,y],[b,y],[b,c],[x+s*.25,c],[x,m+s*.22]]
  const k=a.mesh?0:s*(a.kind==='bay'?.083:.136)
  return [[x+k,y],[b-k,y],[b,y+k],[b,c-k],[b-k,c],[x+k,c],[x,c-k],[x,y+k]]
 }
 // Schematic fixtures shared by the tactical projection and the deck plan.
 // A turret seat and its externally visible barrel are different landmarks.
 function battery(h){
  if(!h.hardware)return []
  const pieces=[]
  const fit=(p,foot,top,k=.36,ink=0,taper=.88)=>{
    pieces.push({p,foot,top,k,ink,taper})
    h.parts.push(p)
    h.panelLines.push(p)
  }
  const shape=(x,y,u,v)=>compartment({x,y,l:u,w:v})
  for(const [x,offset,z,r,n,dir,b] of h.turrets){
   for(const side of offset?[-1,1]:[1]){
    const y=side*offset
    const height=dir===0?2.65:2.05
    fit(shape(x,y,r*2.08,r*2),z-height,z+height,.35,0,.72)
    fit(shape(x-.24*r*dir,y-.24*r*side*(dir===0),r*.91,r*.99),z+height,z+height+.32,.48,1)
    const space=n===1?0:n===2?r*.57:r*.64,width=n===1?r*.39:n===2?r*.29:r*.15
    for(let j=0;j<n;j++){
     const f=n===1?0:n===2?(j?1:-1):[-1,-.62,.62,1][j]
     const start=r*.72,end=dir===0?Math.min(h.beam*.5-offset,r+b):r+b
     const l=end-start
     const along=(start+end)*.5,depth=width*.6
     fit(dir===0?shape(x+f*space,y+side*along,width,l):shape(x+dir*along,y+f*space,l,width),z-depth,z+depth,.57,1,.96)
    }
   }
  }
  // A distinct axial assembly for the Tiburon. The inboard spine is occupied
  // by the weapon and the bridge is below it. No void or upper manned turret.
  if(h.hardware==='tiburon'){
   fit(shape(32.5,0,48,3.4),13.6,14.94,.16,1)
   for(const s of [-1,1]){
    fit([[1.9,.61],[6.8,1.39],[19,2.2],[37,2.8],[46,1.9],[52,1.36],[52,.65],[19,.73]].map(([x,y])=>[x,s*y]),11.3,14.85,.49,2,.88)
    fit([[26,2.53],[33,5.3],[48,5.9],[52,2],[37,2.6]].map(([x,y])=>[x,y*s]),13.1,14.55,.29,1)
    for(let x=34;x<49;x+=2.75)fit(shape(x,4.1*s,1.99,2.2),14.5,15,.38,0,.8)
   }
   fit(shape(24.1,0,39.8,.64),14.8,15.1,.72,1)
   fit(shape(62,0,25.5,3.4),13.8,15.3,.3,0)
  }else if(h.hardware==='perseus'){
   fit([[46,0],[52,4],[71,4.5],[78,1.4],[78,-1.4],[71,-4.5],[52,-4]],13.5,18.9,.29,0,.73)
   fit(shape(66,0,16.6,5.35),18.7,20.3,.25,1,.81)
   fit(shape(68.8,0,7,3.3),20,20.7,.34,0,.76)
  }else if(h.hardware==='hammerhead'){
   fit(shape(13,0,19.3,6.2),9.8,11.6,.22,1)
   fit(shape(20.5,0,6,4.6),10.7,11.89,.28)
   for(const s of [-1,1])fit([[17,4],[29,3.9],[48,4.2],[51,5.6],[41,9.1],[17,8.2]].map(([x,y])=>[x,s*y]),9.7,11.59,.25,1,.91)
  }
  return pieces
 }
 fleet?.register({catalog,drawings,hulls,install,area,pair,passage,floor,compartment})
 for(const h of Object.values(hulls)){
  h.drawing=drawings[h.style]
  h.parts=[h.outline,...(h.offsetParts||[]),...(h.booms||[]).flatMap(b=>[b,mirror(b)])]
  h.panelLines=h.panels.flatMap(p=>[p,mirror(p)])
  h.sideParts=[h.drawing.sections.map(([x,z])=>[x,z]).concat(h.drawing.sections.slice().reverse().map(([x,,z])=>[x,z])),...h.drawing.sideExtras]
  if(h.module){
   const ab=h.decks.find(d=>d.id==='capt').rooms
   h.parts.push(compartment(ab.find(a=>a.id==='collar')),compartment(ab.find(a=>a.id===h.module)))
  }
  if(h.style==='idris'){
   for(const f of h.decks){
    f.transfers=f.rooms.filter(a=>['stairs','ladder','lift','freight'].includes(a.kind))
    f.nodes=f.id==='main'?[[35,0],[85,17],[85,-17],[105,15],[105,-15],[141,15],[141,-21.5],[175,14],[175,-14],[192,14],[192,-14]]:[]
   }
  }
  h.voids=h.openRail?[h.openRail.concat(h.openRail.slice().reverse().map(([x,y])=>[x,-y]))]:[]
  h.battery=battery(h)
  h.minY=Math.min(...h.parts.flat().map(p=>p[1]))
 }
 function grids(a){
  if(a.subgrids)return a.subgrids.map(([x,y,n,m,h])=>[a.x+x,a.y+y,n,m,h])
  return a.mesh?[[a.x,a.y,...a.mesh]]:[]
 }
 // The station datum refers to a mount, not to the centre of its illustration.
 // Keep the pivot inside the side elevation and let the barrel extend beyond it.
 function mountZ(h,p){
  const [top,low]=heightPair(h,p.x)
  const inset=Math.min(.45,(top-low)*.15)
  return Math.min(top-inset,Math.max(low+inset,p.z??(top+low)*.5))
 }
 // Diagram symbols only. Exact furnishings vary by build.
 function fittings(a){
  if(Array.isArray(a.fittings))return a.fittings
  if(a.fittings==='sleep'){
   const marks=[]
   for(let j=0;j<3;j++){
    const u=a.x+a.l*(j-1)*.28
    marks.push([u,a.y-a.w*.24,a.l*.22,a.w*.31,'berth'])
    marks.push([u,a.y+a.w*.24,a.l*.22,a.w*.31,'berth'])
   }
   return marks
  }
  if(a.fittings==='rec')return [[a.x-a.l*.23,a.y,a.l*.32,a.w*.48,'table'],[a.x+a.l*.23,a.y,a.l*.32,a.w*.48,'table']]
  return []
 }
 // Generate one metrical shell for top-down navigation and the moving camera.
 const PI=Math.PI,TAU=PI*2,rad=PI/180,sin=Math.sin,cos=Math.cos
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
 const ease=u=>(u=clamp(u))*u*(3-2*u)
 const mix=(a,b,t)=>a+(b-a)*t
 const norm=(v,a,b)=>ease((v-a)/(b-a))
 const halfBreadth=(h,x)=>{
  let w=0
  for(let n=1;n<h.edge.length;n++){
   const a=h.edge[n-1],b=h.edge[n]
   if(x>=a[0]&&x<=b[0]&&b[0]>a[0])w=Math.max(w,mix(a[1],b[1],(x-a[0])/(b[0]-a[0])))
  }
  return w
 }
 const height=(h,x,y)=>{
  const [top,bottom]=heightPair(h,x)
  return top-(top-bottom)*.32*norm(Math.abs(y)/Math.max(1,halfBreadth(h,x)),.53,1)
 }
 const oval=(x,y,a,b,n=16)=>Array.from({length:n},(_,i)=>[x+a*cos(TAU*i/n),y+b*sin(TAU*i/n)])
 const plate=(x,y,a,b)=>compartment({x,y,l:a,w:b})
 const plane=(p,z)=>p.map(([x,y])=>[x,y,z])
 function skin(h){
  if(h.id==='galaxy'&&h.galaxyBody)return h.galaxyBody()
  const faces=[],edges=[]
  function add(points,k,ink=0,shine=.38,weight=.75){
   const mid=[0,1,2].map(i=>points.reduce((n,a)=>n+a[i],0)/points.length)
   faces.push({points,k,ink,shine,weight,mid})
  }
  function solid(p,z,to,k=.25,ink=0,s=.48){
   const low=plane(p,z),high=plane(p,to)
   for(let i=0;i<p.length;i++){
    const j=(i+1)%p.length
    add([low[i],low[j],high[j],high[i]],k*(.39+.09*(i%3)),ink,s*.75)
   }
   add(high,k,ink,s)
  }
  function relief(p,offset=.2){return p.map(([x,y])=>[x,y,height(h,x,y)+offset])}
  // Fair side hatches over the bevel. Each vertex is evaluated on its own
  // section of the hull so no lighting seam stretches across a wide shoulder.
  function shellPoint(x,z,side){
   const w=halfBreadth(h,x)
   const [top,low]=heightPair(h,x)
   const f=clamp((z-low)/Math.max(1,top-low),.035,.92)
   const b=f<.15?mix(.57,.86,f/.15):f<.42?mix(.86,1,(f-.15)/.27):
    f<.69?1:mix(1,narrow,(f-.69)/.285)
   return [x,(w*b+.06)*side,mix(low,top,f)]
  }
  // Rounded reinforced casing. The nose of a thruster has a collar and
  // cooling ribs, and its nozzle is inset rather than painted on a block.
  function casing(x0,x1,y,z,ry,rz,steps=10){
   const stations=[[0,.58],[.09,.89],[.17,1],[.71,1],[.77,.87],[.85,.97],[.91,.97],[1,.83]]
   let prev
   for(let i=0;i<stations.length;i++){
    const [f,r]=stations[i],x=mix(x0,x1,f)
    const bank=Array.from({length:steps},(_,j)=>{
     const a=(j+.5)*TAU/steps
     return [x,y+ry*cos(a)*r,z+rz*sin(a)*r]
    })
    if(i===0)add(bank,.12,1,.44)
    else for(let j=0;j<steps;j++){
     const n=(j+1)%steps
     add([prev[j],prev[n],bank[n],bank[j]],i===5?.38:.13+.08*(j%2),i===4?1:0,.35,.72)
    }
    if(i===stations.length-1)add(bank,.08,1,.8)
    prev=bank
   }
  }
  // Original survey solids. Each section holds x, centre, half beam, keel,
  // crown and optional bank. Keep a shared seam on each chine for clean orbits.
  function shipFairing(stations,side,main=.25,ink=0,chine=.61){
   const sections=stations.map(([x,y,w,low,top,tilt=0])=>
    [[-1,.43],[-.86,.27],[-.58,.05],[.58,.05],[.86,.27],[1,.43],[.91,.66],[chine,.925],[0,1],[-chine,.925],[-.91,.66]]
     .map(([r,z])=>[x,(y+w*r)*side,low+(top-low)*z+r*tilt]))
   for(let j=1;j<sections.length;j++){
    const a=sections[j-1],b=sections[j]
    for(let k=0;k<a.length;k++){
     const f=(k+1)%a.length
     add([a[k],a[f],b[f],b[k]],main*[.56,.43,.5,.43,.56,.7,1,.88,.88,1,.7][k],(k===5||k===10)?1:ink,.31,.57)
    }
   }
   add(sections[0],main*.6,ink,.46);add(sections.at(-1),main*.8,1,.5)
  }
  function flank(pts,side,t,ink=0,width=.66){
   add(pts.map(([x,y,z])=>[x,y*side,z]),t,ink,.47,width)
  }
  function wingPanel(vertices,side,thickness,t,ink=0){
   const upper=vertices.map(([x,y,z])=>[x,y*side,z])
   const lower=upper.map(([x,y,z])=>[x,y,z-thickness])
   add(upper,t,ink,.56);add(lower,t*.53,ink,.24)
   for(let j=0;j<lower.length;j++){
    const i=(j+1)%upper.length;add([lower[j],upper[j],upper[i],lower[i]],t*.6,ink^1,.35,.57)
   }
  }
  function outlet(x,cy,cz,a,b,bank,sgn){
   const circ=(dx,s)=>Array.from({length:12},(_,i)=>{const q=(i+.5)*TAU/12;return [x+dx,(cy+a*cos(q)*s)*sgn,cz+(b*sin(q)+bank*cos(q))*s]})
   const rim=circ(0,1),throat=circ(.12,.7)
   add(rim,.38,0,.72);add(throat,.21,1,.73);edges.push([...rim,rim[0]])
  }
  // The Orbit hulls use continuous roof and chine strips. Each y and z is
  // evaluated in ship space, so a window cannot slide off when the view rolls.
  // Keel and upper seam angles are independent; these are survey sketches.
  function yachtBody(section,breaks){
   const sweep=([x,w,hi,lo],r,b)=>[x,r*w,mix(lo,hi,b)]
   for(const side of [-1,1]){
    const p=section.map(v=>breaks.map(([r,b])=>sweep(v,r*side,b)))
    for(let i=1;i<p.length;i++)for(let j=1;j<breaks.length;j++){
     const [, ,k,ink]=breaks[j]
     add([p[i-1][j-1],p[i][j-1],p[i][j],p[i-1][j]],k,ink||0,.19,.53)
    }
    for(const [j,width] of [[3,1.02],[5,.67],[7,.72]]){
     const rib=p.map(a=>a[j]);rib.side=side;rib.aspect='side';rib.weight=width;edges.push(rib)
    }
   }
  }
  function crownGlass(rows,tone=1){
   for(const side of [-1,1])for(let i=1;i<rows.length;i++){
    const [x,y,z,w]=rows[i-1],[X,Y,Z,W]=rows[i]
    flank([[x,0,z],[x,y,w],[X,Y,W],[X,0,Z]],side,.15,tone,.92)
    const p=[[x,y*side,w+.04],[X,Y*side,W+.04]];p.weight=1.4;edges.push(p)
   }
  }
  function mounts(){
   for(const part of h.battery){
    const {p,foot,top,k,ink,taper}=part
    const u=p.reduce((t,a)=>t+a[0],0)/p.length,v=p.reduce((t,a)=>t+a[1],0)/p.length
    const a=plane(p,foot),b=p.map(([x,y])=>[u+(x-u)*taper,v+(y-v)*taper,top])
    for(let j=0;j<p.length;j++){
     const next=(j+1)%p.length
     add([a[j],a[next],b[next],b[j]],k*.47,ink,.46,.65)
    }
    add(b,k,ink,.77,.89)
   }
  }
  if(h.family==='600i'||h.id==='400i'){
   const six=h.family==='600i'
   const section=h.edge.map(([x,w],i)=>[x,w,...h.drawing.sections[i].slice(1)])
   yachtBody(section,[[0,1],[.39,.973,.31],[.73,.868,.27],[.925,.68,.24],[1,.519,.14,1],[.981,.425,.072,1],[.89,.253,.23],[.621,.073,.19],[0,0,.13]])
   if(six){
    const expedition=h.id==='600iexplorer'
    // A long unbroken observation gallery aft of the shared three-seat bridge.
    crownGlass([[.9,1.21,11.78,11.58],[2.5,4.72,12.97,11.87],[5.4,7.15,14.06,12.26],
     [10,8.65,15,13.04],[13.4,8.22,15.55,13.57],[15,4.3,15.75,15.31]])
    crownGlass([[45.3,.8,17.13,17.07],[50,5.9,17.11,16.58],[56,8.49,16.93,16.23],[63,8.75,16.47,15.48],
     [69,7.78,16,14.98],[74,5.65,15.3,14.57],[78,2.1,14.47,14.27]])
    for(const side of [-1,1]){
     // The broad shoulder lip thins into a turned-under trailing edge.
     shipFairing([[13,10.03,.4,8.01,8.65],[20,12.49,2.16,6.42,9.19,-.24],[29,15.1,3.55,5.6,9.62,-.74],
      [39,17.82,4.78,5.02,10.16,-.9],[47,19.37,5.41,4.6,10.56,-1.08],[54,20.04,5.73,4.49,10.74,-1.18],
      [59.5,20.63,5.37,4.67,10.65,-1.12],[65,20.79,4.98,4.79,10.2,-.97],[70,20.43,4.52,5.02,9.79,-.74],
      [75,19.17,3.99,5.31,9.26,-.4],[79,17.97,3.17,5.68,8.94,-.24],[82,16.68,2.17,6.08,8.14],[85.2,14.8,.25,6.8,7.4]],side,.294,0,.52)
     // The darker engine bed is recessed between the central body and the lip.
     shipFairing([[36,14,.54,7.31,9.4],[45,15.27,3.15,5.36,9.92],[56,16.5,4.08,4.27,10.49,.23],
      [64,16.26,3.95,4.12,10.66,.3],[73,14.96,3.71,4.36,10.22,.39],[81,12.4,3.5,4.63,9.34,.44],
      [87,10.46,2.66,4.73,9.12,.34],[89,9.95,2.13,5.21,8.82,.29]],side,.187,1)
     shipFairing([[71,5,3.81,5.7,10.87],[82,4.45,3.67,5.74,10.66],[88,3.54,2.57,6.55,10.53],[90.4,3.1,2.22,7.29,10.27]],side,.192,0)
     outlet(89,9.95,7.04,1.93,1.34,.29,side)
     outlet(90.4,3.1,8.88,1.96,1.09,.14,side)
     flank([[2.13,5.45,10.59],[4.5,8.2,11.9],[10,10.1,12.68],[15.58,11.84,12.28],[12.9,11.5,10.9],[5.4,9.15,9.27]],side,.11,1)
     flank([[1.7,4,8.11],[4.4,7.71,8.94],[11.2,11.73,9.13],[15.55,12.83,8.7],[11.3,11.46,7.2],[5,8.11,7.1]],side,.1,1)
     flank([[20,12.92,9.98],[33,14.18,11.16],[46,15.7,11.99],[57,15.68,12.46],
      [67,13.6,12.47],[60,15.98,10.81],[47,17.4,10.44],[34,15.67,10.26]],side,.096,1)
     flank([[46,19.07,10.58],[55,21.1,10.67],[62,21.63,10.25],[71,20.28,9.55],[61,23.76,9],[53,22.7,9.61]],side,.12,1)
     const strip=[[15.3,12.1,9.21],[27,17.08,9.39],[41,21.86,9.08],[52,24.42,8.96],[60,24.69,8.84],[67,23.95,8.94],[76,21.08,8.74],[82,17.6,7.91]]
     for(let i=1;i<strip.length;i++){
      const a=strip[i-1],b=strip[i]
      flank([a,b,[b[0],b[1]+.27,b[2]-.24],[a[0],a[1]+.27,a[2]-.24]],side,.43,2,.63)
     }
     for(let j=0;j<5;j++){
      const x=52+2.15*j
      flank([[x,16.7,10.93],[x+.47,16.61,10.93],[x+1.3,19.36,11.07],[x+.68,19.23,11.07]],side,.17,1,.54)
     }
     const sill=expedition?[[21.4,1.5,16.44],[35.3,1.5,17.01],[36.45,5.7,16.69],[31,7.27,16.07],[24.7,6.6,15.87]]:
      [[20,1.8,16.25],[32,2.1,17],[40,5.77,16.84],[38,9.15,16.45],[27,7,16],[21,5.3,16]]
     flank(sill,side,expedition?.23:.126,expedition?0:1)
     if(!expedition)for(const x of [23,28,33])flank([[x,11.82,13.84],[x+3.5,11.88,13.88],[x+2.7,13.02,12.07],[x-.8,12.76,12.04]],side,.13,1)
    }
    if(expedition){
     const bay=plate(26.3,0,11.85,10.3)
     solid(bay,1.18,2.29,.22,1)
     for(const s of [-1,1])edges.push([[20.7,s*4.7,1.15],[31.95,s*4.7,1.15]])
    }
   }else{
    // The 400i's glazing is a curved belt set under a shallow cap, not
    // two flat lights on the roof. Section rings keep the lip continuous.
    const rim=(cx,a,b,z,lean=0)=>Array.from({length:36},(_,k)=>{
     const q=TAU*k/36
     return [cx+a*cos(q),b*sin(q),z+lean*cos(q)]
    })
    const rings=[rim(35.62,10.79,8.34,8.42,-.52),rim(35.16,10.69,8.38,8.94,-.2),
     rim(35.3,10.12,8.02,11.04,-.13),rim(35.25,10.61,8.27,11.15,-.12),
     rim(35.49,9.82,7.89,11.56,-.21),rim(35.51,8.28,6.7,12.13,-.09),rim(35.64,4.98,4.41,12.45)]
    for(let i=1;i<rings.length;i++){
     const p=rings[i-1],q=rings[i]
     for(let j=0;j<p.length;j++){
      const k=(j+1)%p.length,bar=[0,6,29,35].includes(j)
      const glass=i===2&&!bar
      add([p[j],p[k],q[k],q[j]],glass?1.02:i===3?.52:.32,glass?3:0,glass?.04:.17,glass?.16:.31)
     }
     if(i===1||i===3||i===5){
      const lip=q.concat([q[0]]);lip.weight=i===5?.66:1.4;edges.push(lip)
     }
    }
    add(rings.at(-1),.39,0,.14,.52)
    // The lower lip of the forward fin is wider than its root in profile.
    add([[0,-.59,.12],[0,.59,.12],[3.72,1.03,.26],[3.72,-1.03,.26]],.44)
    for(const side of [-1,1]){
     flank([[0,.59,.12],[3.72,1.03,.26],[4.06,1.71,3.77],[3.05,1.61,6.47],[1.18,.86,4.48]],side,.36)
     flank([[.44,.74,.16],[1.24,1.04,4.18],[1.86,1.24,4.11],[1.21,.93,.18]],side,.98,3)
     flank([[.7,.9,.49],[1.32,1.18,3.71],[1.56,1.19,3.65],[1,1.01,.48]],side,.43,0)
    }
    for(const side of [-1,1]){
     // Smooth paired delta surfaces. Outboard webs rise sharply at the
     // tips while the two drive openings are set under the trailing edge.
     const halfWing=[[13.2,1.91,27.8,5.69,51.42,2.97,7.94,8.34,5.82],
      [20.65,3.34,32.34,7.71,54.13,4.96,8.01,8.41,6.37],
      [25.49,5.93,34.06,9.29,52.22,7.92,8.04,8.07,6.46],
      [30.38,8.71,38.02,11.63,50.23,10.42,7.91,7.25,6.31],
      [35.06,11.38,40.32,13.21,48.19,12.79,7.23,6.82,6.18],
      [39.28,13.97,42.21,14.65,46.96,14.91,6.81,6.45,5.97],
      [41.83,15.85,43.19,15.98,46.27,15.99,6.61,6.36,5.98]]
      .map(([a,b,x,y,l,w,z,m,r],j)=>[[a,b,z-.73],[a+.25,b+.05,z],[x,y,m],[l,w,r],[l,w,r-.96],[x,y,m-(6-j)*.53-1.51]]
       .map(([x,y,z])=>[x,y*side,z]))
     for(let i=1;i<halfWing.length;i++){
      const p=halfWing[i-1],q=halfWing[i]
      for(let j=0;j<p.length;j++){
       const k=(j+1)%p.length
       add([p[j],p[k],q[k],q[j]],[.39,.33,.285,.22,.16,.244][j],j===4||j===3?1:0,.24,.64)
      }
     }
     add(halfWing.at(-1),.37,0,.4)
     for(const i of [0,1,3]){
      const r=halfWing.map(p=>p[i]);r.weight=i===1?1.41:.83;r.side=side;edges.push(r)
     }
     flank([[40.86,15.06,6.01],[42.94,15.9,7.04],[44.78,16,9.97],[45.66,16,10.51],[46.58,15.95,5.29],[44.6,15.86,4.61]],side,.42)
     flank([[43.16,15.94,6.51],[44.91,16.02,9.68],[45.58,16.03,10.14],[45.52,16.03,7.28]],side,.79,3)
     flank([[43.23,15.91,5.65],[46.46,15.99,5.49],[44.7,15.89,4.26],[43.99,15.92,4.71]],side,.31,1)
     shipFairing([[31.22,6.23,.71,4.42,7.31],[37.03,7.03,2.01,3.16,7.84],[42,7.32,2.33,3.42,7.89],
      [47.23,7.47,2.15,3.61,7.42],[51.49,7.42,1.45,4.31,6.23]],side,.24,1)
     outlet(51.49,7.42,5.23,1.27,.81,.04,side)
     flank([[31.96,10.11,7.58],[38.69,13.01,6.92],[43.19,14.71,6.62],[37.47,12.78,7.29]],side,.35)
     flank([[30.21,8.86,6.9],[36.14,11.95,6.17],[40.01,14.05,5.53],[35.29,11.43,5.04],[32.36,9.69,5.41]],side,.82,3)
     flank([[5.76,1.9,6.32],[13.29,2.41,6.97],[20.33,3.71,7.34],[25.19,5.95,6.95],[18.42,3.12,6.11],[9.96,2.13,5.93]],side,.76,3)
     flank([[.32,.51,.36],[1.13,1.02,4.56],[1.87,1.12,4.19],[1.1,.9,.59]],side,.86,3)
     flank([[2.32,1.21,5.21],[2.82,1.3,6.64],[5.82,1.94,6.63],[4.82,1.79,5.93]],side,.86,3)
     flank([[20.26,3.13,8.46],[26.51,6.5,8.43],[33.09,8.68,8.51],[32.32,9.58,8.2],[26.32,6.71,8.13]],side,.44)
     wingPanel([[28.93,1.46,12.11],[33.42,3.54,12.52],[37.85,3.61,12.55],[42.12,2.15,12.17],[35.24,2.6,12.68]],side,.27,.51)
     flank([[28.91,1.32,12.16],[33.67,2.34,12.61],[39.77,1.47,12.64],[36.68,3.11,12.68],[33.21,2.86,12.65]],side,.86,3)
     flank([[25.57,1.83,11.29],[32.42,5.54,12.18],[36.43,5.73,12.21],[38.93,6.56,11.97],[32.05,6.37,11.92]],side,.35)
    }
    add([[5.63,-.62,7.97],[5.63,.62,7.97],[14.62,1.27,8.36],[18.05,.85,8.49],[18.05,-.85,8.49],[14.62,-1.27,8.36]],.83,3)
    for(const x of [7,8,9,10,11,12,13,14])solid(plate(x,0,.19,1.74),8.06+(x-7)*.04,8.21+(x-7)*.04,.3)
    solid(plate(10.06,0,6.31,2.41),4.84,5.44,.19,1)
   }
   mounts()
   return {faces,edges}
  }
  if(h.family==='starfarer'){
   const gem=h.id==='starfarergemini'
   // Raised central service tunnel over an open stern. Rounded fuel pods are
   // deliberately independent of the outboard jackets and luminous engines.
   shipFairing(h.edge.slice(0,-3).map(([x,w],i)=>[x,0,w,...h.drawing.sections[i].slice(1).reverse()]),1,.245,0,.72)
   const pod=(x,y)=>{
    let prev
    for(const [offset,r] of [[-5.5,.45],[-4.4,.91],[-3.72,1],[-3.13,1.015],[3.13,1.015],[3.72,1],[4.4,.91],[5.5,.45]]){
     const ring=Array.from({length:10},(_,j)=>{const a=TAU*(j+.5)/10;return [x+offset,y+4.2*r*cos(a),5.2+4.2*r*sin(a)]})
     const belt=offset===-3.13||offset===3.72
     if(prev)for(let j=0;j<ring.length;j++){
      const k=(j+1)%ring.length
      add([prev[j],prev[k],ring[k],ring[j]],belt?.39:.21,belt?1:0,belt?.57:.3,belt?.76:.49)
     }
     if(Math.abs(offset)===5.5)add(ring,.135,1,.5)
     prev=ring
    }
   }
   for(const side of [-1,1]){
    shipFairing([[20,11.7,1.24,6.6,11.74],[24.91,14.44,3.71,3.15,13.2],[29,17.4,4.8,2.3,16.18],
     [33,18.71,5.54,1.5,16.8],[43.3,18.55,5.7,1.7,16.54],[48.8,18.58,4.36,2.11,14.82],[51.8,19.8,3.09,4.74,12.6]],side,.28,0,.66)
    shipFairing([[49,11,.85,13.39,16.1],[58,12.04,2.44,11.99,17.15],[71,12.98,4.12,10.46,17.65],
     [83,12.83,4.27,9.8,17.19],[88,12.71,3.07,10.88,16.31],[95.9,12.75,2.55,11.09,15.42]],side,.21)
    outlet(95.9,12.75,13.5,2.04,1.85,0,side);outlet(51.8,19.8,8.6,2.58,3.23,0,side)
    for(const x of [57,69,81]){
     pod(x,side*10.25)
     solid(plate(x,side*10.25,4.8,3.7),8.6,12.1,.24,1)
     flank([[x-3.79,13.81,9.92],[x-3.04,13.81,9.92],[x-3.04,14.44,6.12],[x-3.75,14.44,6.12]],side,.43,1)
    }
    flank([[51.4,14.52,5.89],[86.66,14.52,5.89],[86.66,14.49,5.6],[51.4,14.49,5.6]],side,.49,1)
    flank([[1.72,6.06,10.47],[4.8,7.84,12.1],[12.74,9.52,12.21],[14.11,9.52,10.78],[7.21,9.15,10.1]],side,.064,0)
    flank([[22,12.97,13.25],[31,15.59,15.93],[47,15.08,15.8],[49.5,14,14.62],[26,13.38,12.74]],side,.36,1)
    flank([[32.2,24.26,8.4],[43.6,24.25,8.4],[48.6,22.83,8.77],[47.9,22.86,6.74],[33.12,24.17,6.53]],side,.14,1)
    for(let i=0;i<6;i++){
     const x=32.55+2.15*i
     flank([[x,16.89,16.98],[x+.97,16.89,16.98],[x+.83,21.28,16.37],[x-.32,21.28,16.37]],side,.13,1)
    }
    solid(plate(84.8,side*10.8,9,3.3),15,17.17,.35)
    if(gem){
     for(const u of [1.3,3.53])solid(plate(3.02,u*side,5.96,1.89),7.08,10.72,.3,1)
     for(const x of [27,36.8,46.6])solid(plate(x,side*12.38,5.9,4.25),17.66,19.44,.34)
    }else flank([[.1,.23,7.13],[.1,3.83,7.26],[1.65,6.16,8.87],[.3,.19,9.55]],side,.095,1)
   }
   crownGlass([[1.78,.33,12.05,11.8],[3.45,4.34,12.97,12.06],[6.02,6.78,13.87,12.44],[8.6,5.27,14.15,13.58]],0)
   solid(plate(36.84,0,18.13,11.6),18.88,20.85,.31)
   solid(plate(48.06,0,4.92,6.58),18.21,24.12,.28)
   solid(plate(58.45,0,14.32,9.9),17.3,19.22,.293)
   solid(plate(68.29,0,36.8,2.51),8.3,9.8,.22,1)
   // Separate the pressurised collar by the bow from the transfer nozzle.
   solid(oval(10.7,0,3.15,2.7,12),2.25,3.1,.22,1)
   solid(oval(10.7,0,2.25,1.95,12),2.13,2.25,.34)
   shipFairing([[79,0,2.56,8.1,11.28],[84.7,0,2.35,6.43,9.64],[91.1,0,1.15,5.66,7.82],
    [99,0,.83,5.97,7.61],[99.4,0,1.43,5.42,8.21],[102,0,1.36,5.37,8.19]],1,.35,1)
   for(const s of [-1,1])edges.push([[84,s*1.9,9.1],[91.1,s*.9,6.97],[99,s*.92,6.85],[102,s*1.4,6.85]])
   mounts()
   return {faces,edges}
  }
  if(h.id==='asgard'){
   // The turret below the cockpit and the raised missile tray on the
   // roof have different silhouettes. Both remain on the centreline.
   const bevelSection=(rows,side=1,k=.31,ink=0)=>{
    const bands=rows.map(([x,y,w,low,top])=>{
     const v=top-low
     return [[-.73,0],[.73,0],[1,.22],[1,.77],[.74,1],[-.74,1],[-1,.77],[-1,.22]].map(([u,t])=>[x,side*(y+u*w),low+t*v])
    })
    for(let i=1;i<bands.length;i++){
     const p=bands[i-1],q=bands[i]
     for(let j=0;j<p.length;j++){
      const l=(j+1)%p.length
      add([p[j],p[l],q[l],q[j]],k*[.51,.7,.58,.83,1,.83,.58,.7][j],j===2||j===6?1:ink,.33,.63)
     }
    }
    add(bands[0],.77,3,.46,.87);add(bands.at(-1),.91,3,.47,.84)
   }
   bevelSection([[.06,0,1.73,3.37,6.21],[1.62,0,2.15,3.06,7.32],[4.64,0,2.48,2.3,8.7],[6.6,0,4.86,1.41,8.86],
    [10.42,0,6.43,1,9.23],[18.12,0,7.14,.29,9.58],[33.21,0,7.48,.13,9.49],[40.24,0,7.32,.52,9.24],[45.17,0,6.58,1.2,7.32]])
   // Strong windscreen brow and a shallow reversed step under the deck.
   add([[.22,-1.67,6.24],[.22,1.67,6.24],[2.31,2.1,7.94],[4.82,2.04,8.99],[4.82,-2.04,8.99],[2.31,-2.1,7.94]],1,3,.8,.84)
   solid(plate(9.01,0,8.34,4.85),8.55,9.56,.31)
   solid(plate(14.71,0,3.08,4.29),9.06,9.68,.32)
   for(const x of [5.45,6.25,7.05])solid(plate(x,0,.32,4.56),9.53,9.68,.24,1)
   solid(plate(28.84,0,16.13,6.24),8.94,10.07,.31)
   solid(plate(37.3,0,11.13,3.9),9.07,9.73,.26)
   solid(oval(19.11,0,5.41,4.29,20),9.42,10.17,.91,3)
   solid(oval(19.11,0,4.37,3.28,16),10.12,10.7,.35,1)
   for(const side of [-1,1]){
    // Front intakes sit outside a projecting central cockpit.
    bevelSection([[1.95,4.07,1.38,3.3,6.53],[4.87,4.71,1.96,2.32,7.22],[9.84,5.75,2.08,1.48,7.18],
     [14.21,6.03,2.17,1.47,6.63],[19.7,6.22,1.78,1.44,6.81],[38.47,5.74,1.91,1.08,7.38],[43.4,5.54,1.47,2,7.71]],side,.3)
    for(const z of [3.85,4.41,4.97,5.53,6.09])flank([[1.87,3.18,z],[1.87,5.04,z],[1.87,5.04,z+.12],[1.87,3.18,z+.12]],side,.31,1)
    flank([[.47,1.72,5.9],[2.45,2.34,7.84],[5.02,2.48,8.74],[5.72,2.91,6.51],[2.09,2.1,5.59]],side,.96,3)
    wingPanel([[2.41,3.38,7.21],[4.56,6.19,7.32],[10.83,7.65,7.81],[17.64,7.56,8.21],[13.83,3.15,8.91],[5.57,2.22,8.45]],side,1.36,.33)
    wingPanel([[6.4,2.38,8.87],[9.12,7.04,8.7],[13.69,8.92,8.18],[17.54,8.62,8.22],[16.38,3.48,9.88],[11.41,2.63,9.71]],side,1.14,.35)
    flank([[9.72,3.55,9.55],[11.63,6.23,9.17],[14.21,6.22,9.27],[13.62,3.86,9.91]],side,.53,1)
    flank([[3.13,2.59,7.59],[6.33,6.41,7.18],[12.61,6.67,7.77],[9.15,3.31,8.52]],side,.49,3)
    flank([[2.82,2.08,5.97],[5.58,2.84,6.4],[7.2,2.94,7.85],[4.21,2.51,8.01]],side,.73,3)
    wingPanel([[16.3,5.23,9.59],[19.77,8.66,8.28],[30.18,8.83,8.19],[34.79,7.88,8.59],[29.42,3.31,10.08],[22.73,3.64,10.21]],side,1.12,.32)
    wingPanel([[29.38,3.52,10.21],[34.74,8.21,8.6],[39.78,7.64,8.42],[44.16,5.43,8.53],[41.84,2.17,9.87]],side,1.15,.35)
    flank([[12.46,8.24,5.32],[21.03,7.89,5.78],[34.14,7.72,5.8],[41.65,7.25,5.84],[34.44,7.86,4.36],[20.56,8.35,4.24]],side,.79,3)
    // Two independent spars per side, no bridging plate in the gap.
    wingPanel([[9.08,6.6,7.39],[12.81,15.17,6.66],[16.74,15.2,6.55],[18.76,6.81,7.66]],side,1.67,.33)
    wingPanel([[30.12,6.87,7.69],[36.38,15.5,6.6],[40.16,15.49,6.62],[39.66,6.61,7.72]],side,1.88,.3)
    for(const [x,y,a,b] of [[12.29,9.3,16.17,13.89],[33.18,9.23,38.33,13.57]]){
     flank([[x,y,7.36],[a,b,6.91],[a-.74,b,6.91],[x-.82,y,7.34]],side,.55,1)
    }
    for(const [x,y,l] of [[8.11,16.08,10.92],[32.86,16.11,15.14]]){
     bevelSection([[x,y,1.58,4.06,7.33],[x+l*.21,y,2.57,3.34,8.86],
      [x+l*.44,y,2.72,2.77,9.48],[x+l*.8,y,2.82,2.65,9.63],[x+l,y,2.35,3.08,8.96]],side,.34)
     const tip=x+l
     flank([[x+1.71,y+2.42,5.72],[x+l*.45,y+2.83,6.31],[tip-1.41,y+2.78,6.44],[tip-.61,y+2.54,4.26],[x+2.73,y+2.75,4.67]],side,.88,3)
     solid(plate(x+l*.6,y*side,l*.56,2.95),9.11,9.82,.32)
     for(const s of [.34,.43,.52,.61])solid(plate(x+l*s,y*side,.32,2.31),9.41,9.97,.33,1)
     for(const z of [3.96,5.89,7.82]){
      flank([[tip+.04,y-1.78,z-.53],[tip+.04,y+1.78,z-.53],[tip+.04,y+1.78,z+.53],[tip+.04,y-1.78,z+.53]],side,.54,2)
     }
    }
    // Paired tops of the bespoke missile assembly. Do not add another
    // turret or an extra player station to the telemetry schema.
    bevelSection([[15.68,1.68,.71,10.35,11.09],[17.82,1.68,1.08,10.08,11.96],[20.51,1.68,1.08,10.21,11.96],[22.42,1.68,.76,10.23,11.57]],side,.42,1)
    for(const x of [17.8,19.36,20.92])solid(plate(x,side*1.68,.81,1.29),11.68,12,.41,1)
    flank([[15.95,1.34,11.39],[17.85,1.43,11.94],[21.32,1.53,11.92],[21.11,1.78,11.77],[17.43,1.93,11.98]],side,.82,3)
    for(const x of [21.9,23.92,25.94])solid(plate(x,side*5.01,1.2,.84),9.65,10.03,.19,1)
    for(const y of [.64,1.53])solid(plate(2.7,side*y,5.31,.47),1.61,2.09,.42,1)
    for(const y of [3.44,4.32])solid(plate(2.92,side*y,5.33,.52),2.26,2.62,.56,1)
    for(const x of [25.44,28.71,31.98])solid(plate(x,side*1.74,2.39,1.28),9.98,10.29,.23,1)
    wingPanel([[42.3,0,3],[42.3,6.33,3],[45.91,6.33,1.38],[45.91,0,1.38]],side,.47,.27,1)
   }
   solid(oval(8.16,0,2.22,2.13,16),.71,2.33,.31,1)
   solid(plate(7.89,0,2.38,3.37),.12,1.69,.36)
   for(const s of [-1,1])solid(plate(5.12,s*1.24,6.41,.36),.26,.74,.49,1)
   mounts()
   return {faces,edges}
  }
  // Anvil's offset bridge and recessed foredeck need their own cross
  // sections. These are Star Latitude's original diagram solids in metres.
  // The flight-deck plan and skin share all three landing-area footprints.
  if(h.id==='liberator'){
   const deck=h.decks.find(d=>d.id==='flight')
   const seam=(v,side=1,weight=.82,aspect='deck')=>{
    const a=v.map(([x,y,z])=>[x,side*y,z])
    a.side=side;a.weight=weight;a.aspect=aspect;edges.push(a)
   }
   const lid=(p,z,t=.23,i=0,light=.46)=>add(plane(p,z),t,i,light,.65)
   // Chamfered boxes with flat tops. Join each matched pair of sections.
   function box(rows,s=1,k=.22,ink=0){
    const ribs=rows.map(([x,c,w,b,t])=>{
     const u=Math.min(1.4,w*.26,(t-b)*.25)
     return [[-w+u,b],[-w,b+u],[-w,t-u],[-w+u,t],[w-u,t],[w,t-u],[w,b+u],[w-u,b]].map(([v,z])=>[x,s*(c+v),z])
    })
    for(let i=1;i<ribs.length;i++)for(let j=0;j<8;j++){
     const a=ribs[i-1],b=ribs[i],n=(j+1)%8
     add([a[j],a[n],b[n],b[j]],k*[.46,.63,.86,1,.84,.62,.52,.34][j],j===1||j===5?1:ink,.28,.57)
    }
    add(ribs[0],k*.73,1,.57);add(ribs.at(-1),k*.58,1,.54)
   }
   // Empty, lowered forward platform. Keep the V-shaped void between
   // the two short bow rails; there is no glazed, rounded nose here.
   box([[4.7,0,14.4,4.08,7.32],[7,0,14.5,3.53,7.4],[27.5,0,14.4,2.75,7.4],[38,0,14.2,1.56,7.4]])
   box([[28.8,0,13.8,1.65,7.28],[40.9,0,14.4,.6,16.25],[74,0,14.4,.55,16.25],
    [101,0,14.4,1.35,16.25],[112.8,0,14.3,2.62,16.25],[119,0,12.1,3.9,14.6]])
   // Bow garage threshold, sloping roller door, two tracks, aft ramp.
   const ramp=x=>7.52+(x-29)*.733
   add([[29,-11.75,7.52],[29,11.75,7.52],[41,11.75,16.32],[41,-11.75,16.32]],.123,1,.71)
   for(let n=0;n<12;n++){
    const a=29+n
    seam([[a,-10.9,ramp(a)],[a,10.9,ramp(a)]],1,.48)
   }
   add([[118.85,-9.8,5],[118.85,9.8,5],[118.85,9.8,13.75],[118.85,-9.8,13.75]],.21,1,.7)
   for(const s of [-1,1]){
    flank([[29,11.38,7.62],[41,11.38,16.39],[41,12.8,16.39],[29,12.8,7.62]],s,.38,0)
    for(const x of [31,35,39])flank([[x,11.45,ramp(x)+.15],[x+.58,11.45,ramp(x+.58)+.15],
     [x+.58,12.71,ramp(x+.58)+.15],[x,12.71,ramp(x)+.15]],s,.57,2)
    // Inner deck wall, low snout, long raised sponson. The bridge
    // projects from only the starboard side (negative ship Y).
    box([[3.4,17,3.25,4.2,11.56],[7,17.7,4.03,2.5,12.17],[25.2,18.28,4.5,1.3,15.85],
     [39.5,18.52,4.83,.88,18.62],[57,18.92,5.22,.62,18.7],[71,18.72,5.02,.65,18.8],
     [84.6,18.65,5.04,1.36,18.75],[96.6,18.12,4.84,1.12,14.79],[109,17.7,4,2.8,11.7]],s,.26)
    // Front and aft armor blocks are separated by a recessed side bay.
    box([[5,21.7,1.72,4.55,8.53],[9.1,23.42,2.9,3.05,10.06],[30,24.27,4.52,2.97,13.5],
     [42.2,24.47,4.5,3,14.8],[53.3,23.74,2.9,4.1,12.81],[57,22.9,1.21,5.6,10.45]],s,.19,1)
    wingPanel([[0,16.6,5.6],[5.2,15.7,6.08],[8.62,17.1,6.4],[5.6,18.45,6.2],[0,17.92,5.7]],s,1.07,.34,1)
    flank([[3.32,14.7,8.2],[3.32,19.25,8.2],[3.32,19.25,10.88],[3.32,14.7,10.88]],s,.065,1)
    flank([[3.29,15.6,6.21],[3.29,18.72,6.21],[3.29,18.72,6.96],[3.29,15.6,6.94]],s,.71,0)
    for(let j=0;j<3;j++)seam([[3.3,15,8.8+j*.68],[3.3,19.1,8.8+j*.68]],s,.69,'side')
    wingPanel([[27,20.2,16.12],[39.2,19.4,18.48],[59,21.1,18.21],[52.3,33.5,12.58],
     [39,32.4,12.03],[35.8,29.6,13.2]],s,1.88,.25)
    wingPanel([[70.85,19.3,17.33],[82.3,18.4,17.82],[96,22.28,15.2],[95.4,30.31,12.12],
     [82.15,30.82,12.2],[79.26,25.09,14.42]],s,2.04,.22)
    seam([[32.2,21.1,17.14],[38.1,29.7,13.28],[40.34,31.72,12.44]],s)
    seam([[40.9,19.72,18.51],[45,24.72,16.76],[45.45,32.87,12.63]],s)
    seam([[75.4,19.9,17.6],[81.6,24.12,15],[83.72,30.4,12.66]],s)
    box([[77,23.8,1.85,6.08,13.24],[82,25.11,4.94,2.6,13.35],[94.1,24.9,5.22,3.5,13.5],[98,22,2.9,5.1,12.72]],s,.16,1)
    for(const z of [5.66,10.23])casing(69.5,84.58,s*25.9,z,2.1,2.09,8)
    casing(79.2,117.45,s*19.75,17.2,6.68,7.74,14)
    outlet(117.45,19.75,17.2,5.46,6.24,0,s)
    for(const x of [88.49,91.7,105.83,109.12,114.8]){
     const radius=x<100?6.55:6.27
     seam(Array.from({length:17},(_,i)=>[x,19.75+radius*cos(PI*i/16),17.2+radius*1.157*sin(PI*i/16)]),s,.74)
    }
    flank([[46,15.36,18.81],[57,15.43,18.86],[58.32,17.8,18.86],[47.8,17.8,18.85]],s,.12,1)
    for(let i=0;i<5;i++)seam([[46.64+i*2.08,15.7,18.94],[48.1+i*2.08,17.53,18.94]],s,.64)
    seam([[5.15,14.87,11.97],[29.3,14.93,16.74],[39.5,14.8,18.63],[82.5,14.8,18.8]],s,1.18)
    seam([[9.16,26.4,8.67],[30,28.94,11.9],[35,29.06,12.04]],s,.83,'side')
    seam([[9.16,26.4,4.95],[30,28.94,5.1],[49,27.43,5.4]],s,1.21,'side')
   }
   box([[26.45,17.35,2.66,15.23,17.85],[30.34,17.69,3.64,16.5,21.72],
    [33.75,17.72,4.1,17.6,22.67],[39.7,17.72,4.11,18.28,22.71],
    [44.55,17.8,3.6,18.44,19.36]],-1,.41)
   for(const sign of [-1,1]){
    const y=-17.69
    add([[28.08,y+.13*sign,19.68],[28.08,y+2.51*sign,19.68],[30.4,y+2.9*sign,21.81],
     [30.4,y+.13*sign,21.81]],.1,1,.94)
    add([[30.51,y+sign*3.68,21.12],[31.86,y+sign*3.86,19.52],
     [36.24,y+sign*4.15,19.63],[36.65,y+sign*4.16,21.44]],.13,1,.82)
   }
   lid(plate(37.45,-17.72,5.5,5.03),22.81,.31,0,.65)
   for(const [x,y,k] of [[65,-18,1],[62,17.4,.61]]){
    const z=18.8
    solid(oval(x,y,3.3*k,3.3*k),z,z+.88*k,.34)
    solid(plate(x,y,4.36*k,4.76*k),z+.88*k,z+3.12*k,.33,1)
    for(const s of [-1,1])solid(plate(x-4.84*k,y+1.16*k*s,6.29*k,.59*k),z+2*k,z+2.54*k,.4,0)
   }
   for(const r of deck.rooms.filter(r=>r.group==='pads')){
    const {x,y,l,w}=r,z=r.id==='fore'?7.49:16.34
    lid(plate(x,y,l,w),z,.154,1,.75)
    lid(plate(x,y,l-1.84,w-1.41),z+.04,.113,0,.41)
    for(const s of [-1,1]){
     for(const sign of [-1,1]){
      const a=x+sign*(l*.5-1.9),b=w*.5-1.64
      seam([[a-sign*3.48,b,z+.14],[a,b,z+.14],[a,b-3.29,z+.14]],s,1.43)
      flank([[a,b-1.7,z+.12],[a-sign*.63,b-1.7,z+.12],[a-sign*.63,b-3.11,z+.12],[a,b-3.11,z+.12]],s,.76,2)
     }
     seam([[x-l*.31,w*.48,z+.12],[x+l*.31,w*.48,z+.12]],s,.61)
     seam([[x-2.24,0,z+.15],[x+.16,2.21,z+.15],[x+.16,1.04,z+.15],[x+2.32,1.04,z+.15]],s,.97)
    }
   }
   return {faces,edges}
  }
  const modelH=h.family==='hercules',modelC=h.family==='centaurus'
  if(modelH||modelC){
   if(modelH){
    // The high spine and the low flight deck meet at a fine beak.
    shipFairing([[0,0,.65,12.15,12.58],[1.9,0,2.65,11.79,14.25],[5.2,0,4.65,11.22,16.67],[10.8,0,5.18,10.82,17.42],
     [19,0,6.6,9.14,17.12],[28,0,7.47,6.05,16.95],[37,0,11.57,3.13,18],[45.45,0,15.58,1.54,19.87],[53.65,0,17.7,.92,21.56],
     [62.28,0,17.89,.58,22.95],[69.78,0,16.24,.47,20.31],[75.4,0,8.84,2.1,14.85],[79.34,0,5.67,3.71,9.87]],1,.25,0,.43)
    flank([[1.49,1.72,14.05],[2.65,2.37,15.21],[4.1,3.05,15.51],[4.57,2.61,15.77],[2.92,1.61,15.37],[2.58,0,15.21],[2.92,-1.61,15.37],[4.57,-2.61,15.77],[4.1,-3.05,15.51],[2.65,-2.37,15.21],[1.49,-1.72,14.05]],1,.53,1,1.14)
    for(const sign of [-1,1]){
     wingPanel([[1.4,2.2,12.74],[11.2,6.66,13.74],[32.16,12.97,14.72],[48.26,19,12.48],[56.09,16.53,10.8],[39,10.42,14.12],[23,6.83,15.2],[8.3,3.15,14.75]],sign,1.04,.29)
     wingPanel([[28.6,6.8,16.51],[45,15.78,16.47],[58,19.32,15.69],[66.63,18.42,15.72],[59.69,16.04,16.06],[44.2,12.24,17.05],[34.21,7.07,17.54]],sign,1.49,.22,1)
     flank([[25.13,6.21,16.38],[33.76,9.06,15.73],[52.8,20.7,11.36],[61.55,22.63,10.88],[61.66,19.87,13.89],[46.49,13.78,16.7],[35.62,7.31,17.18]],sign,.19,1)
     // Swept leading edge, separate inner lift duct, downward outer wing.
     wingPanel([[30.13,10.42,14.85],[32.65,13.32,13.68],[38.47,23.5,9.08],[48.34,27.86,7.27],[51.9,22.04,10.15],[42.41,13.61,13.91]],sign,2.18,.26)
     shipFairing([[34.31,23.58,3.83,3.07,10.21,-1.43],[35.46,23.31,4.38,2.22,11.19,-1.47],[39.82,23.26,4.61,1.95,11.71,-1.35],[47.7,23.84,4.29,2.72,10.86,-1.27],[52.34,22.65,4.14,3.37,10.17,-1.22]],sign,.31)
     for(const s of [-1,1])outlet(34.13,23.59+s*1.68,6.82-s*.68,1.39,1.45,-.57,sign)
     wingPanel([[46.47,21.08,11.08],[48.71,28.91,7.7],[52.47,33.34,5.62],[64.16,35,4.78],[64.7,26.83,9.32],[62.17,25.32,9.92],[57.62,17.55,12.49]],sign,1.3,.27)
     wingPanel([[59.4,19.24,14.32],[62.17,25.32,9.92],[64.7,26.83,9.32],[68.04,18.76,13.68]],sign,1.71,.35)
     flank([[51.92,30.37,7.17],[63.31,32.08,6.27],[63.66,33.54,5.57],[52.38,31.91,6.57]],sign,.33,1)
     // Two open booms above the aft ramp. The fork must stay open from above.
     wingPanel([[59.77,16.63,16.04],[69.52,18.78,15.46],[87.55,19.98,16.56],[89.16,21.66,18.02],[93.78,21.6,18.52],[94,11.24,20.81],[89.6,11.06,20.1],[82.7,15.48,17.37],[75.8,15.2,16.93],[68.46,10.44,18.77]],sign,1.27,.34)
     flank([[61,17.07,16.08],[70,17.82,15.85],[87.2,18.64,17.17],[91.64,18.94,18.64],[91.71,11.44,20.75],[89.57,11.28,20.83],[82.3,15.97,17.79],[75.32,15.45,17.23],[69.31,9.93,19.28]],sign,.13,1)
     wingPanel([[69,4.49,19.78],[75.51,15.44,16.73],[73.12,19.1,15.39],[66.53,16.48,17.26],[63.42,5.36,22.32]],sign,1.23,.24)
     for(const s of [-1,1])outlet(74.67,10.54+s*1.69,10.07-s*1.16,1.86,1.8,-.83,sign)
     flank([[37.16,4.76,18.37],[41.92,6.55,18.54],[42.61,4.51,19.02],[39.91,4.61,18.92]],sign,.3,1)
     // Variant-specific protection, vertical lift shutters and ventral stores.
     if(h.id!=='c2hercules')wingPanel([[22.53,7.28,12.98],[35.92,11.13,8.15],[50.16,13.97,3.24],[64,12.1,4.03],[63.77,16.98,7.1],[46.62,16.33,7.16],[33.74,12.87,11.74]],sign,.72,.29,1)
     if(h.id==='a2hercules'){
      solid(plate(58,sign*6.05,17,6.97),.31,3.3,.34,1)
      for(let i=0;i<2;i++)casing(50.4+i*7.96,57.58+i*7.96,sign*6,.96,1.55,.81,8)
      solid(plate(46,sign*23,4.83,3.93),1.41,4.89,.35,1)
     }
    }
    for(let i=0;i<7;i++)edges.push([[30+i*2.8,-4.84,5-i*.42],[30+i*2.8,4.84,5-i*.42]])
    flank([[35,-2.9,17.76],[53.07,-4.7,21.52],[66,-4.72,22.4],[66,4.72,22.4],[53.07,4.7,21.52],[35,2.9,17.76]],1,.21)
    solid(plate(57,0,6.13,4.65),20.33,21.8,.19,1)
   }else{
    // Centaurus. A split flight deck under a projecting brow, a separate
    // cargo cradle, two armoured cheek planes and staggered propulsion rafts.
    shipFairing([[.72,0,2.89,10.5,11.34],[4.19,0,4.84,9.24,11.93],[11.89,0,5.43,7.7,13.79],[19.42,0,7.75,7.26,14.5],
     [27.46,0,10.33,5.28,15.51],[35.3,0,12.17,3.85,15.33],[44,0,14.77,2.08,14.65],[54,0,13.61,1.92,13.73],[63.13,0,11.92,1.18,13.34],[71.3,0,9.23,2.03,12.17],[79.96,0,5.67,4.68,10.21]],1,.22,0,.56)
    shipFairing([[37.66,0,5.42,2.61,6.54],[42.45,0,7.42,.74,6.7],[61.37,0,7.58,.5,6.26],[66.18,0,5.28,1.39,5.82]],1,.32,1)
    for(const s of [-1,1]){
     // Clear nose glazing and the faceted beam below it.
     wingPanel([[0,.06,12.08],[1.32,3.19,12.21],[8.14,4.6,13.79],[15.51,3.83,14.48],[15.26,0,14.51]],s,.51,.33)
     flank([[.47,.34,11.6],[1.62,3.39,11.76],[8.47,4.89,13.36],[7.39,4.87,10.07],[2.39,3.4,10.28],[.63,0,10.58]],s,.57,1,1.21)
     wingPanel([[.36,.15,10.9],[1.31,3.43,10.69],[6.37,5.29,10.32],[10.44,5.13,9.2],[5.46,2.61,9.14]],s,.62,.31)
     wingPanel([[7.71,4.28,12.32],[11.37,7.66,12.43],[21.01,8.72,13.51],[28.51,6.2,15.07],[19.33,4.14,14.25],[14.56,3.62,13.96]],s,2.38,.36)
     flank([[11.51,7.74,12.39],[18.53,8.45,13.04],[19.41,8.61,12.12],[18.02,8.65,10.28],[13.41,8,10.5]],s,.22,1)
     wingPanel([[14.85,7.15,10.91],[23.3,10.76,11.37],[35.4,16.41,10.68],[49.11,21.58,9.8],[53.68,16.13,9.02],[44.18,9.72,10.69],[27.67,6.83,12.55]],s,1.81,.31)
     flank([[21.29,8.33,11.96],[36.46,15.87,10.91],[49.11,21.58,9.81],[47.25,18.7,10.45],[31.32,10.23,11.94]],s,.17,1)
     wingPanel([[19.7,6.23,13.84],[27.21,9.94,14.71],[45.58,18.83,14.5],[50.41,19.25,14.07],[51.73,16.48,15.36],[46.38,11.72,16.78],[32.4,6.64,16.29],[25.84,4.61,15.51]],s,2.06,.37)
     flank([[30.45,8.48,15.87],[45.18,16.27,15.48],[47.6,15.67,15.57],[40.71,10.28,16.67],[32.63,8.12,16.62]],s,.17,1)
     wingPanel([[28,5.81,15.74],[45.25,12.16,16.84],[49.12,13.41,16.69],[60.38,8.53,16.17],[52.18,3.86,16.35],[39.08,3.52,16.59]],s,1.49,.25)
     wingPanel([[43.86,11.32,15.48],[51.93,18.6,15.81],[65.92,17.82,14.72],[73.05,10.69,11.95],[64.75,7.16,9.8],[53.69,8.2,13.41]],s,2.67,.23,1)
     wingPanel([[55.34,11.37,7.44],[66.26,18.16,6.34],[79.51,20.98,7.21],[81.24,20.05,7.4],[75.48,10.89,9.32],[65.9,8.17,10.13]],s,1.8,.28)
     wingPanel([[65.54,12.6,9.19],[76.23,12.14,9.38],[80.95,18.21,10.81],[79.88,20.26,10.88],[73.34,17.65,10.28]],s,.77,.24)
     wingPanel([[49.1,12.4,15.73],[56.84,17.74,17.23],[64.52,18.37,16.53],[70.25,13.49,12.1],[58.16,9.81,13.33]],s,2.25,.26,1)
     // Upper drive ends forward of the lower pair. No large solid sidewall.
     shipFairing([[46.33,16.81,.91,15.12,16.39],[49.54,17.75,2.35,14.49,18.93],[57.3,18.61,3.12,14.61,20.24],[67.96,20.11,3.64,14.15,20.3],[74.47,20.31,2.43,14.86,19.32]],s,.34,0,.55)
     shipFairing([[54.5,14.31,1.08,3.37,5.38],[61.4,15.36,2.97,2.98,6.78],[71.2,17.2,4.14,2.19,7.8],[78.33,17.57,3.64,2.76,7.07],[82.5,17.01,2.66,3.08,7.03]],s,.3)
     flank([[51.3,16.97,18.84],[63.48,17.73,19.44],[71.1,19.59,20.14],[68.1,21.29,20.43],[56.36,20.49,19.76]],s,.27,1)
     outlet(74.56,20.11,17.27,2.6,2.21,0,s);outlet(82.5,16.99,5.15,2.65,1.92,0,s)
     flank([[60.91,9.66,12.47],[66.08,10.33,15.03],[72.77,12.61,17.68],[74.11,13.13,17.79],[71.22,12,11.18]],s,.31)
     for(let j=0;j<4;j++){
      const x=54.49+j*1.45;edges.push([[x,(15.86+.09*j)*s,18.94],[x+.67,(19.82+.24*j)*s,20.06]])
      edges.push([[x+12,14.23*s,6.89],[x+13,18.67*s,7.85]])
     }
    }
    solid(plate(23,0,4.8,4.68),13.68,16.1,.34)
    solid(plate(23,0,4.43,4.61),4.08,7.81,.25)
    solid(plate(23,0,6.34,5.69),6.22,8.64,.19,1)
    for(let i=0;i<6;i++)edges.push(plane([[43+i*3.27,-6.77],[43+i*3.27,6.77]],.68))
    shipFairing([[59,0,1.79,12.18,14.51],[66.53,0,4.6,11.57,14.94],[75.31,0,5.71,10.12,13.72],[78.41,0,4.48,9.89,11.68]],1,.28,1)
   }
  }
  const role=h.style
  const narrow=h.margin??(role==='ironclad'?.91:role==='yacht'?.48:.64)
  if(!modelH&&!modelC){
  for(const sign of [-1,1]){
   const rails=h.edge.map(([x,w])=>{
    const [top,low]=heightPair(h,x),y=w*sign
    const gap=h.openRail?.find(p=>p[0]===x)?.[1]||0
    return [[x,y*.57,low],[x,y*.86,mix(low,top,.15)],[x,y,mix(low,top,.42)],
     [x,y,mix(low,top,.69)],[x,y*narrow,mix(low,top,.975)],[x,gap*sign,top]]
   })
   for(let j=1;j<rails.length;j++){
    const a=rails[j-1],b=rails[j]
    if(h.openRail&&(a[5][1]||b[5][1]))add([a[5],b[5],[b[5][0],b[5][1],b[0][2]],[a[5][0],a[5][1],a[0][2]]],.11,1)
    for(let band=0;band<5;band++){
     const k=([.09,.16,.23,.27,.16][band])*(1+.2*sin(j*3.46+band+sign))
     add([a[band],b[band],b[band+1],a[band+1]],k,band===2?1:0,band===4?.17:.35)
    }
   }
   add(rails[0].concat([[0,0,rails[0][0][2]]]),.18,1)
   for(const [idx,plate] of h.drawing.sidePanels.entries()){
    const face=plate.map(([x,z])=>shellPoint(x,z,sign))
    add(face,idx%3===1?.24:.12,idx%2,.58,.84)
    const n=face.length,a=face[0],b=face[1]
    if(n>=4&&Math.abs(b[0]-a[0])>11){
     const d=face[n-1]
     for(let j=1;j<=4;j++){
      const p=j*.145
      const u=a.map((v,i)=>v+(.35+p*.2)*(d[i]-v)+p*(b[i]-v))
      const v=u.map((k,i)=>k+.23*(d[i]-a[i]))
      edges.push([u,v])
     }
    }
   }
   for(let i=0;i<(h.booms||[]).length;i++){
    const wing=h.booms[i],p=wing.map(([x,y])=>[x,y*sign]),d=h.drawing.pods[i]
    const engine=h.extended?d.engine:role==='polaris'?i===2:i%2===1
    if(role==='reclaimer'&&engine){
     const span=Math.max(...p.map(a=>a[1]))-Math.min(...p.map(a=>a[1]))
     const x=i===1?70:94,cy=(i===1?51.5:38)*sign
     const front=Math.min(...p.map(a=>a[0]))
     casing(front,x,cy,d.z+d.h*.5,Math.min(span*.5,8.5),d.h*.48,10)
     continue
    }
    solid(p,d.z,d.z+d.h,.19,engine?0:1,.68)
    if(engine){
     const xs=p.map(a=>a[0]),ys=p.map(a=>a[1])
     const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2
     const a=Math.max(...xs)-Math.min(...xs),b=Math.max(...ys)-Math.min(...ys)
     solid(plate(x,y,a*.84,b*.62),d.z+d.h,d.z+d.h*1.08,.31,1)
     add(plane(plate(x,y,a*.72,b*.39),d.z+d.h*1.09),.06,0,.62)
     for(let j=0;j<6;j++){
      const xi=x+a*(j-2.5)*.093
      edges.push(plane([[xi,y-.16*b],[xi+.025*a,y+.16*b]],d.z+d.h*1.10))
     }
    }
   }
   if(role==='polaris'){
    const fin=[[157,sign*36,31],[161,sign*38,32],[175,sign*42,40],[175,sign*41,38],[164,sign*35,31]]
    add(fin,.48,0,.78)
    edges.push([[147,sign*27,24],[161,sign*37,32],[171,sign*37,32]])
    // Couplers join each propulsion pod to the afterbody along both struts.
    for(let i=0;i<5;i++)edges.push([[142+i*1.8,sign*(24.4+i*.29),25.75],[146+i*1.8,sign*(31+i*.19),26.65]])
    for(let i=0;i<6;i++)edges.push([[168+i*2,sign*(27-i*3.1),25],[165+i*2,sign*(27-i*3.1),25]])
    for(let i=0;i<3;i++){
     const x=154+i*6.4
     add(plane([[x,sign*37.6],[x+4.5,sign*37.6],[x+4.4,sign*40.2],[x+1,sign*40.2]],32.38),.2,1,.65)
    }
    solid(plate(81,sign*20,10,1.7),11.5,17,.3,1)
    solid(plate(100,sign*23.5,9,3.4),18,21,.27,1)
    casing(168.5,176,35*sign,26.6,4.35,4.8,8)
    // Paired backstays and lateral strips on the tapered forebody.
    add([[36,sign*13,19],[39,sign*14,19.3],[50,sign*17,20.5],[45,sign*16.2,18.7]],.29,1,.7)
    edges.push([[3,sign*2,15],[13,sign*5.5,18.5],[32,sign*6,21],[39,sign*6.5,21.8]])
    for(let j=0;j<7;j++)edges.push(relief([[26+2.8*j,sign*7],[25+2.8*j,sign*10.3]],.55))
   }
   if(role==='ironclad'){
    casing(98,117,sign*13,12,4.5,6.4,8)
    for(const x of [12,19,49,57,65,90]){
     const y=halfBreadth(h,x)
     solid(plate(x,sign*(y-1.8),2.4,3.3),6.4,14.7,.24,1)
    }
    for(let j=0;j<7;j++){
     const x=30+j*3.2
     edges.push([[x,sign*19.92,10.9],[x+1.4,sign*19.92,13.65]])
    }
   }
   if(role==='reclaimer'){
    for(let j=0;j<4;j++)solid(plate(39+j*5.7,sign*31,4,26),15,30,.23,1)
   }
  }
  for(const [i,p] of h.panelLines.entries()){
   if(h.battery.length&&i>=h.panels.length*2)continue
   // Engine nacelles stand above the shell and are fitted separately.
   if(role==='polaris'&&p[0][0]>149&&Math.abs(p[0][1])>26)continue
   if(role==='idris'&&Math.abs(p[0][1])>50)continue
   if(h.openRail&&p.some(([x,y])=>x>h.openRail[0][0]&&x<h.openRail.at(-1)[0]&&Math.abs(y)<h.openRail[1][1]))continue
   add(relief(p,.35),i%3===1?.21:.1,i%3===1?1:0,.55,.86)
  }
  for(const [x,y,n,d] of h.drawing.louvers)for(const s of [-1,1])for(let i=0;i<n;i++){
   const t=x+i*d
   edges.push(relief([[t,s*(y-1.3)],[t+.5,s*(y+1.3)]],.63))
  }
  }
  if(role==='polaris'){
   solid(h.drawing.center,17,21.7,.24,1)
   solid(h.drawing.cap,19,25.6,.26,0)
   for(let side of [-1,1])for(let i=0;i<4;i++){
    const x=98+i*11
    add(plane(plate(x,side*(i?8:6.8),10.5,i?14.5:12),25.9),.09,1,.64)
    add(plane(plate(x,side*6.6,9,9),26),.16,0,.26)
   }
   solid(plate(118,0,51,2),25.8,26,.33,0)
   for(let i=0;i<5;i++)solid(plate(74+i*2.8,0,1.8,6),21,22.8,.19)
   solid(plate(48,0,40,3.8),21.7,22,.11)
   for(const s of [-1,1]){
    edges.push(plane([[94,s*5.7],[99,s*11.9],[108,s*11.9],[112,s*8],[128,s*8],[132,s*10.4],[139,s*10.4]],26.15))
    edges.push(plane([[94,s*3.8],[100,s*7],[108,s*7],[111,s*5],[120,s*5]],26.15))
    for(const x of [116,128,139])edges.push(plane([[x,s*.8],[x,s*12]],26.15))
    solid(plate(34,s*4,12,1.5),21,22.2,.28)
   }
  }else if(role==='idris'){
   solid(h.drawing.center,26,30,.15,1)
   for(const s of [-1,1]){
    for(let i=0;i<2;i++){
     const p=plate(93+i*39,19*s,27,12)
     solid(p,26,31,.31,1)
     for(let j=0;j<3;j++)add(plane(plate(86+i*39+j*7.2,19*s,5.9,10),31.2),.12,0,.42)
    }
   }
   for(const s of [-1,1]){
    const inner=[[139,4],[157,4],[161,10],[168,10],[165,11],[156,9],[149,7],[140,8]].map(([x,y])=>[x,s*y])
    solid(inner,30,44.7,.19)
    edges.push([[143,s*7,44.8],[152,s*7,41.2],[166,s*7,40],[177,s*5.6,34]])
    for(let j=0;j<5;j++)edges.push([[151+j*3,s*7.1,42.4],[150+j*3,s*7.6,38]])
    casing(192,203,s*59,26,4.1,4.5,8)
    solid(plate(167,s*42,15,7),29.9,34.1,.29,1)
    for(let j=0;j<5;j++)edges.push(plane([[163+j*2,s*39],[162+j*2,s*44]],34.3))
   }
   solid(plate(163,0,36,13),30,45,.23,1)
   solid(h.drawing.cap,44.7,49,.39)
   solid(plate(163,0,24,7),49,50,.19,1)
   solid(oval(210,0,12,11),31,34,.23)
   for(let i=0;i<3;i++)edges.push([[221+i*3,0,32],[221+i*3,0,i===1?57.5:49]])
   if(h.id==='idrism')solid(plate(32,0,61,4.5),2,7,.32)
  }else if(role==='caterpillar'){
   // Each bay has its own door, upper hinge and sill. The bridge projects
   // forward of the port-side support. Never extrude a second starboard pod.
   solid(catWing,2.9,8.6,.24)
   solid(catNeck,4.8,9.5,.39,1)
   solid(catCab,3.6,9.75,.37)
   solid(plate(73,19.4,14.2,5.75),9.62,10.7,.19,1)
   for(let j=0;j<3;j++)solid(plate(66+j*3.3,19.4,.66,6.35),10.45,11.1,.42)
   for(const side of [-1,1]){
    casing(93,111.5,side*4.32,7.2,5.4,6.4,10)
    casing(84,110.2,side*8.42,5.5,3.25,7.3,10)
    for(const x of catModules){
     solid(plate(x,side*7.47,9.8,1.01),1.9,8.85,.27)
     solid(plate(x,side*7.52,10.2,1.12),8.6,9.46,.35,1)
     solid(plate(x-5.38,side*6.9,.92,2.35),1.26,10.38,.4,1)
     for(const z of [2.12,5.5,8.52])edges.push([[x-4.9,side*8.06,z],[x+4.9,side*8.06,z]])
     edges.push([[x-4.2,side*8.05,2.7],[x-3.5,side*8.05,7.55],[x+3.5,side*8.05,7.55],[x+4.2,side*8.05,2.7]])
    }
   }
   casing(90,111,-13,5.6,4.8,6.25,10)
   for(let i=0;i<5;i++)solid(plate(17.2+i*11.6,0,1.15,13.7),9.88,10.58,.41)
   solid(plate(42,0,47,2.3),9.84,10.55,.32,1)
   solid(plate(7.95,0,14.9,10),8.7,9.56,.21)
  }else if(role==='ironclad'){
   // Recessed twin doors open inboard. The hull stays closed to vacuum.
   for(const a of h.decks[0].rooms.filter(a=>a.group==='sideBays')){
    for(const sy of [-1,1])solid(plate(a.x,a.y+sy*(a.w-.32)/2,a.l,.32),2.1,6.79,.21,1)
    solid(plate(a.x,a.y,a.l-.32,a.w-.32),2.12,2.41,.31)
    for(let j=0;j<4;j++)edges.push([[a.x-a.l/2,a.y-1.83,2.8+.87*j],[a.x-a.l/2,a.y+1.83,2.8+.87*j]])
   }
   casing(101,117,0,12,3.89,6.23,10)
   solid(h.drawing.cap,15,16.7,.28)
   for(let i=0;i<5;i++)solid(plate(21+i*7.4,0,7,19.5),16.7,17.15,.1,1)
   solid(h.drawing.center,17.8,20.8,.24)
   for(const a of h.decks.find(d=>d.id==='capt').rooms){
    if(a.id==='collar')solid(compartment(a),14,17.9,.39)
    if(a.id==='command')solid(compartment(a),13.9,19.7,.39,1)
   }
   for(let i=0;i<3;i++)solid(plate(75+i*4,25.7,2.8,6),19.7,20.1,.12)
   solid(plate(72,14.2,5.4,4.5),19,23,.41)
  }else if(role==='yacht'){
   solid(h.drawing.cap,24,26.3,.09,0)
   solid(h.drawing.center,25,33.9,.25,0)
   solid(oval(153,0,38,15,24),30,35.4,.19,1)
   for(const sign of [-1,1]){
    const glass=[[110,3],[131,13],[151,17],[171,15],[187,8],[174,16.1],[158,18.34],[137,16.34],[122,12],[113,6]].map(([x,y])=>[x,y*sign])
    solid(glass,29.7,35.2,.2,1)
    for(let j=0;j<10;j++){
     const x=118+j*5.9,y=Math.sqrt(1-Math.pow((x-153)/38,2))*15
     edges.push([[x,y*sign,35.5],[x-2,(y+2.1)*sign,31.75]])
    }
   }
   solid(oval(157,0,28,13,24),35.4,37.3,.13,0)
   add(plane(oval(163,0,22,11,20),37.4),.07,1,.61)
   edges.push(plane([[45,0],[84,0]],26.7))
  }else if(h.extended){
   for(const [x,y,z,l,w,d,k] of h.blocks){
    const shape=plate(x,y,l,w)
    solid(shape,z,z+d,k===1?.13:.28,k||0,.65)
    if(l>7&&w>4){
     const inside=plate(x,y,l*.87,w*.78)
     add(plane(inside,z+d+.035),.14,k===1?0:1,.6)
     for(let j=-1;j<=1;j++)edges.push(plane([[x+j*l*.21,y-.32*w],[x+j*l*.21+.35,y+.32*w]],z+d+.07))
    }
   }
   for(const [u,v,y,z,r,b,n] of h.ducts){
    for(const sign of y?[-1,1]:[1])casing(u,v,y*sign,z,r,b,n)
   }
   mounts()
   if(h.hardware==='tiburon'||h.hardware==='perseus'){
    const tb=h.hardware==='tiburon'
    const fin=tb?[[54,14.9],[69,20],[73.4,20],[74.7,14.4]]:[[70,20],[76,25],[76.45,25],[74,20]]
    for(const s of [-1,1]){
     const pts=fin.map(([x,z])=>[x,s*(tb?1.1:.36),z])
     add(pts,.33,0,.76,.92)
     if(tb){
      edges.push([[59,1.13*s,15.7],[69.4,1.13*s,19.15],[72,1.13*s,19.17]])
      for(let i=0;i<7;i++){
       const x=36+i*2.77,y=15.5+s*.1
       add([[x,s*(y-.8),12.45],[x+1.8,s*y,12.4],[x+.6,s*(y+2.45),10],[x-.96,s*(y+1.97),10]],.32,1,.73)
      }
      for(const z of [2.2,9.6]){
       const up=z>6
       add([[88,15.5*s,z],[101,15.3*s,up?16.5:.5],[103.3,15.4*s,up?16.5:.8],[102,15*s,z]],.29,0,.71)
      }
     }else{
      const flank=[[52.5,5.6],[63,15.4],[71.6,15.45],[75.1,11],[76.4,7],[74.7,5.7]]
      const wing=flank.map(([x,y])=>[x,y*s,14.2])
      add(wing,.26,1,.86)
      edges.push([[57,s*7,14.28],[64,s*14,14.16],[71,s*14,14.17],[74.1,s*9.1,14.39]])
      for(let i=0;i<6;i++)edges.push([[62+i*.73,s*6.9,14.31],[63.2+i*.73,s*8,14.29]])
      add([[71,3.6*s,20.1],[76.8,4*s,20],[91,8.4*s,9.8],[80.2,7*s,11.5]],.45,0,.75)
      for(const z of [4.9,14.8]){
       add([[78.6,s*14.9,z],[90,s*16.9,z],[99,s*15.58,z],[98,s*14.65,z],[87.5,s*13.8,z]],.34,1,.81)
      }
     }
    }
   }
   for(const [u,y,b,d,z] of h.gaps)add(plane(plate(u,y,b,d),z),.02,1,.50)
  }else{
   solid(h.drawing.center,20,31,.18)
   solid(h.drawing.cap,30,32,.24,1)
   solid(plate(130,0,48,10),34,44,.11,0)
   solid(plate(51,0,58,7),4,10,.28)
   for(const s of [-1,1])solid([[7,s*4],[13,s*8],[23,s*8],[33,s*2],[20,s*3.5],[11,s*2]],4,8,.3,1)
  }
  const glassHeight=role==='caterpillar'?10.05:h.extended?h.glazeZ:role==='idris'?48.9:role==='ironclad'?20:role==='yacht'?37.7:null
  const glazing=glassHeight===null?relief(h.drawing.glassPlan,1):plane(h.drawing.glassPlan,glassHeight)
  if(!modelH&&!modelC)add(glazing,.49,0,.84)
  if(role==='polaris'){
   for(const sign of [-1,1]){
    for(const [x,y] of [[4,3],[8,4],[12,4.3],[16,3.3]])edges.push(relief([[x,0],[x+1,y*sign]],1.04))
    edges.push(relief([[1,1*sign],[8,2.4*sign],[13,2.5*sign],[18,1.2*sign]],1.04))
   }
   for(const [x,y] of [[.8,1.4],[3,3.4],[7,4.1],[13,4.4],[15,3.8]]){
    edges.push(relief([[x,-y],[x,y]],1.04))
   }
  }
  return {faces,edges}
 }

 const api=Object.freeze({fleet,skin,oval,plate,plane,height,revision,fittings,grids,catalog,hulls,fits,heightPair,mountZ,compartment,resolve:id=>hulls[fits(id)]||null})
 if(typeof module==='object'&&module.exports)module.exports=api
 else root.CommandTourSpec=api
})(globalThis)
