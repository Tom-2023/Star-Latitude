// Star Latitude · bridge orientation. Each id names one immutable spoken take.
// Short welcome already exists. Punctuation and pause (s) are never spoken as instructions.
'use strict'
;(function(root){
 const lines={
  'welcome.pilot':["Welcome aboard, Pilot.","欢迎登舰  驾驶员",.45],
  'common.end.pilot':["That concludes the walk-through. Standing by.","导览结束  伊森待命",.6],
  'welcome.captain':["Welcome aboard, Captain.","欢迎登舰  舰长",.45],
  'common.eason':["I'm Eason, your onboard assistant.","我是伊森  您的舰载智能助理",.55],
  'common.tour':["Before we get under way, let's go over the deck plan.","出发前  我带您熟悉一下各层甲板",.45],
  'common.end':["That concludes the walk-through, Captain. Standing by.","导览结束  舰长  伊森待命",.6],
  'pol.home':["You're aboard an RSI Polaris-class corvette.","这里是 RSI 北极星级护卫舰",.36],
  'pol.dim':["Length overall, one hundred and eighty-one meters. Standard complement, twelve.","全舰长一百八十一米  标准编制十二人",.65],
  'pol.pods':["Just aft of the bridge, you'll find escape pods on both sides of the passageway.","舰桥后方  走廊两侧都有逃生舱",.4],
  'pol.capt':["Past the forward lift, your quarters are to starboard. The armory's opposite.","过了前升降梯  右舷是您的舱室  对面是军械库",.36],
  'pol.crew':["Past the turret lifts, the crew quarters are to starboard.","过了背炮升降梯  右舷是舰员宿舍",.38],
  'pol.mess':["A little farther aft, the mess is to port, just before the hangar.","再往舰尾走几步  左舷是餐厅和休息区  前面就是机库",.45],
  'common.collars':["The docking collars are amidships, one on either side.","舰体中段  左右舷各有一座对接口",.44],
  'pol.hangar':["Keep heading aft for the hangar. Watch for the escape pods on either side of the entrance.","再往后就是机库  记住入口两侧的逃生舱",.4],
  'pol.med':["Medical is to port of the hangar, with four tier-two beds. The brig is to starboard.","机库左舷是医疗舱  有四张二级医疗床  右舷是拘留舱",.64],
  'pol.engine':["Take the aft lift down to engineering. The main console is just forward of the lift.","搭后升降梯到工程层  主工程台在升降梯前方",.52],
  'pol.power':["The power plant sits lower in the hull, aft of the cargo hold.","动力装置在舰体下层  货舱后方",.43],
  'pol.cargo':["The hold has a ramp on each side. Each grid takes two hundred and eighty-eight S C U.","货舱两侧都有装卸坡道  两片货网各能装二百八十八 SCU",.45],
  'pol.tubes':["Torpedo control is forward of the hold. Four launch tubes, size ten.","货舱前方是鱼雷控制室  共四具 S10 发射管",.62],
  'pol.chin':["Of the five manned turrets, the one under the bow carries twin size-six guns.","全舰五座有人炮塔  舰艏下方配双联装 S6 火炮",.35],
  'pol.guns':["The two dorsal mounts carry four size-fours each. The side mounts carry four size-threes each.","舰背两座各配四门 S4  两舷炮塔各配四门 S3",.4],
  'pol.pdc':["Seven automated mounts provide point defense.","近防由七座自动炮塔负责",.68]
 }
 const routes={
  polaris:[
   ['pol.home','hull','bridge'],['pol.dim','hull','hull'],['common.tour','stack','stack'],
   ['pol.pods','hab','pods'],['pol.capt','hab','capt'],['pol.crew','hab','bunks'],['pol.mess','hab','mess'],
   ['common.collars','utility','dock'],['pol.hangar','hab','hangar'],['pol.med','hab','med'],
   ['pol.engine','utility','console'],['pol.power','lower','power'],['pol.cargo','cargo','grid'],['pol.tubes','utility','torpedo'],
   ['pol.chin','weapons','chin'],['pol.guns','weapons','dorsal'],['pol.pdc','weapons','pdc']
  ]
 }
 const idrisRoute=mil=>[
  [mil?'id.mhome':'id.phome','hull','bridge'],['id.dim','hull','hull'],['common.tour','stack','stack'],
  ['id.bridge','bridge','bridge'],['id.pods','main','pods'],['id.med','main','med'],
  [mil?'id.mstore':'id.pstore','main','front'],['id.dock','main','dock'],['id.capt','main','capt'],
  ['id.mess','main','bunks'],['id.stern','main','arms'],['id.console','main','console'],
  ['id.plant','eng','power'],['id.battery','battery','sides'],['id.flight','gallery','flight'],
  ['id.hangar','hangar','hangar'],['id.cargo','hangar','grid'],
  [mil?'id.mhold':'id.phold','main','hold'],['id.tender','tender','tender'],['id.low','ventral','bottom'],
  [mil?'id.mguns':'id.pguns','weapons','nose'],['id.pdc','weapons','pdc']
 ]
 const ironRoute=assault=>[
  [assault?'ic.ahome':'ic.home','hull','command'],['ic.dim','hull','hull'],['common.tour','stack','stack'],
  ['ic.collar','capt','command'],['ic.cabin','capt','capt'],['ic.look','lookout','shaft'],
  ['ic.living','hab','hab'],['ic.off','hab','heads'],['ic.dock','utility','dock'],['ic.engine','utility','console'],
  [assault?'ic.arms':'ic.safe','utility','secure'],['ic.front','cargo','grid'],
  [assault?'ic.trucks':'ic.stores','cargo','aftbay'],[assault?'ic.aguns':'ic.guns','weapons','nose']
 ]
 Object.assign(lines,{
  'id.mhome':["You're aboard an Aegis Idris M, the military frigate.","这里是圣盾伊德里斯 M 型军用护卫舰",.45],
  'id.phome':["You're aboard an Aegis Idris P, the patrol frigate.","这里是圣盾伊德里斯 P 型巡逻护卫舰",.45],
  'id.dim':["Length overall, two hundred and forty-three meters. She's built for a crew of over twenty.","全舰长二百四十三米  编制二十余人",.55],
  'id.bridge':["The bridge sits above the aft half of the ship. Take the lift down to the main deck.","舰桥在舰体后半段上方  乘升降梯下到主甲板",.46],
  'id.pods':["Your escape pods are in two groups. One near the bow, the other on both sides aft.","逃生舱分两处  一处在舰艏  另一处在舰尾两舷",.5],
  'id.med':["Medical is just behind the forward pods. One tier-two bed, four tier-threes.","前部逃生舱后方是医疗区  一张二级床  四张三级床",.46],
  'id.mstore':["The missile room is just aft of medical.","医疗区后方是导弹舱",.32],
  'id.pstore':["The small hold just aft of medical adds forty-eight S C U.","医疗区后方的小货舱能再装四十八 SCU",.32],
  'id.dock':["The port and starboard docking collars are level with the officers' quarters.","两侧对接口与军官舱在同一段",.42],
  'id.capt':["Your cabin is to port. Your executive officer's is opposite.","左舷是您的舱室  对面是大副舱",.43],
  'id.mess':["Moving aft, you'll pass the mess, the crew bunks, then the main hold.","往后依次是餐厅  舰员宿舍和主货舱",.46],
  'id.stern':["The armory and firing range are to starboard. The brig is across the ship, to port.","军械库和靶场在右舷  拘留舱在对面左舷",.42],
  'id.console':["Engineering is aft of the hold, just before the briefing room.","过了主货舱就是工程区  再往后是简报室",.42],
  'id.plant':["The engine room is one level down, near the stern.","下一层靠近舰尾是机房",.42],
  'id.battery':["Access to the upper gun positions runs down both sides of the ship.","上层炮位从舰体两侧进入",.43],
  'id.flight':["Above the flight deck, look to starboard for flight control. The gym is to port.","飞行甲板上层  右舷是飞行管制室  左舷是健身房",.41],
  'id.hangar':["The hangar runs right through the ship, with doors at the bow and stern.","机库沿中轴贯通  舰艏舰尾各有一道舱门",.43],
  'id.cargo':["There are eight cargo grids along each wall. Keep the centerline clear for flight operations.","机库两侧各有八片货网  中线留给舰载机通行",.43],
  'id.mhold':["With the main hold, that's thirteen hundred and twenty-six S C U in all.","连同主货舱  总容量一千三百二十六 SCU",.42],
  'id.phold':["Counting both holds, total capacity is thirteen hundred and seventy-four S C U.","算上前后两座货舱  总容量一千三百七十四 SCU",.42],
  'id.tender':["Below the flight deck is a separate bay for the utility craft.","飞行甲板下方另设勤务艇舱",.48],
  'id.low':["The two lower turret positions flank the centerline.","两座下炮位分布在中轴两侧",.46],
  'id.mguns':["The main gun is a size-ten railgun. Seven gun turrets, with twin size-sevens forward and twin size-fives on the other six.","主炮是 S10 轨道炮  七座炮塔中  前炮双联 S7  其余六座双联 S5",.49],
  'id.pguns':["Standard fit is eight manned turrets, with two size-five guns apiece.","标准配置是八座有人炮塔  每座配两门 S5 火炮",.48],
  'id.kit':["The K kit adds a size-ten beam weapon. Its fit depends on the installed package.","K 套件可加装 S10 光束炮  以实际装配为准",.45],
  'id.pdc':["Point defense covers both approaches.","前后方向都有近防火力覆盖",.56],
  'ic.home':["You're aboard a Drake Ironclad, the armored freighter.","这里是德雷克铁甲装甲货船",.4],
  'ic.ahome':["You're aboard a Drake Ironclad Assault, the heavy dropship.","这里是德雷克铁甲突袭重型登陆舰",.4],
  'ic.dim':["Length overall, one hundred and seventeen meters. Allow for a crew of about seven.","全舰长一百一十七米  舰员约七人",.5],
  'ic.collar':["The command module sits outboard to port. Its side hatch leads in to the main lift.","指挥舱在左舷外侧  从中部侧舱门进去就是主电梯",.47],
  'ic.cabin':["Stay on this level for your cabin. Follow the short passage aft, then turn inboard.","您的舱室就在同一层  沿窄廊向后  再转向舰中",.45],
  'ic.look':["One stop higher, the lift itself becomes the lookout.","再往上一站  电梯轿厢就是观景位",.4],
  'ic.living':["Below your cabin is the crew deck. Operations is forward, with the crew quarters aft.","船长舱下面是生活层  前部是指挥室  后面是舰员舱",.42],
  'ic.off':["Each of the two passages ends at a washroom.","两条走廊的尽头各有一间卫浴",.36],
  'ic.dock':["Down on the next level, use the starboard collar for station access.","再下一层  右舷对接口通往空间站",.4],
  'ic.engine':["The engineering console is aft, on the port side of the machinery space.","主工程台在后部机房  靠左舷一侧",.41],
  'ic.safe':["The secure hold is forward. The tractor station is to port.","前方是独立货舱  牵引操作台靠左舷",.46],
  'ic.arms':["The armory is above the forward ramp, alongside the troop seats.","军械库在前坡道上方  附近是登陆队座位",.46],
  'ic.front':["On the cargo deck, the two forward grids take seven hundred and twenty S C U each.","在货运甲板  前部两片货网各能装七百二十 SCU",.46],
  'ic.stores':["With the aft grids and secure storage, total capacity is twenty-two hundred S C U.","加上后部货网和独立货舱  总容量两千二百 SCU",.49],
  'ic.trucks':["That's fourteen hundred and forty S C U. Leave the space aft for vehicles.","总容量一千四百四十 SCU  后面给载具留出位置",.49],
  'ic.guns':["Two manned turrets. Twin size-threes forward, twin size-fives underneath.","两座有人炮塔  舰艏双联 S3  舰腹双联 S5",.6],
  'ic.aguns':["Three manned turrets. Two with twin size-threes at the bow, and twin size-fives underneath.","三座有人炮塔  舰艏两座双联 S3  舰腹一座双联 S5",.6]
 })
 Object.assign(routes,{
  idrisp:idrisRoute(false),idrism:idrisRoute(true),
  ironclad:ironRoute(false),ironcladassault:ironRoute(true)
 })
 Object.assign(lines,{
  'oj.home':["You're aboard an Origin eight-ninety Jump.","这里是起源 890 跃动",.4],
  'oj.dim':["Length overall, two hundred and ten meters. Standard crew, eight.","全舰长二百一十米  标准编制八人",.58],
  'oj.bridge':["From the bridge, the upper gallery leads back to the atrium.","从舰桥向后  沿上层回廊通往中庭",.4],
  'oj.title':["Your suite is aft of the atrium, with guest suites along both sides.","您的套房在中庭后方  客房分列两侧",.38],
  'oj.dine':["The dining room and bar are forward of the atrium.","餐厅和酒吧都在中庭前方",.4],
  'oj.pods':["On the lower atrium level, mark the escape stations on both sides.","到了中庭下层  请记住两边的逃生位",.42],
  'oj.dock':["Both docking collars open off the aft entrance hall.","两舷对接口都通往后方迎宾厅",.4],
  'oj.pool':["The spa and pool are forward on this level.","水疗区和泳池在本层前部",.39],
  'oj.crew':["On the crew deck, the cabins are to starboard. Medical is to port, with one tier-two bed.","到舰员层  右舷是宿舍  左舷医疗舱有一张二级医疗床",.48],
  'oj.cmd':["The secondary bridge is aft of the crew spaces. There's another escape station to starboard.","备用舰桥在生活区后面  右舷另有逃生位",.49],
  'oj.hangar':["The hangar is forward. Use the aft platform for ground vehicles.","机库在舰艏  地面载具从后部平台装卸",.4],
  'oj.engine':["Engineering is aft, near the cargo lift. Total grid capacity, three hundred and eighty-eight S C U.","工程区在船尾货梯附近  全舰货网共三百八十八 SCU",.47],
  'oj.guns':["Two manned turrets carry twin size-fours. The two remote gun turrets carry twin size-threes.","两座有人炮塔配双联 S4  两座遥控机炮配双联 S3",.59],
  'rc.home':["You're aboard an Aegis Reclaimer, the heavy salvage ship.","这里是圣盾回收者重型打捞舰",.39],
  'rc.dim':["Length overall, one hundred and sixty meters. A working crew of five to twelve.","全舰长一百六十米  作业编制五到十二人",.52],
  'rc.bridge':["The bridge is forward, with salvage control and both tractor stations close at hand.","舰桥位于舰艏  打捞控制和两处牵引台就在附近",.43],
  'rc.terminal':["There's an engineering screen just behind the cockpit.","驾驶舱后面有一处工程终端",.38],
  'rc.capt':["On the habitation deck, your cabin is to starboard. The crew quarters are opposite.","生活层右舷是您的舱室  对面是舰员宿舍",.42],
  'rc.pods':["The escape pod room is forward of the mess, to starboard.","逃生舱室在餐厅前方  靠右舷",.42],
  'rc.dock':["The docking hub is amidships, with airlocks farther aft on either side.","对接枢纽位于舰中  后方两舷各有气闸",.51],
  'rc.engine':["The main engineering station is below the crew spaces, beside the power plant.","主工程台在生活区下方  紧挨动力装置",.42],
  'rc.line':["Head aft for salvage processing. Keep both sides of the production floor clear.","再向后是打捞处理区  两侧作业通道要留出来",.41],
  'rc.storage':["The salvage hold is below processing. Use the aft lift to move material between them.","回收物存放区在处理区下方  两层之间用后升降梯转运",.43],
  'rc.cargo':["The main cargo hold is farther forward. Combined grid capacity, four hundred and twenty S C U.","主货舱更靠前  所有货网合计四百二十 SCU",.47],
  'rc.guns':["One manned turret carries twin size-fives. Six remote gun turrets carry twin size-threes.","一座有人炮塔配双联 S5  六座遥控机炮配双联 S3",.52]
 })
 Object.assign(routes,{
  '890jump':[
   ['oj.home','hull','bridge'],['oj.dim','hull','hull'],['common.tour','stack','stack'],
   ['oj.bridge','bridge','bridge'],['oj.title','suites','capt'],['oj.dine','suites','dining'],
   ['oj.pods','atrium','pods'],['oj.dock','atrium','dock'],['oj.pool','atrium','pool'],
   ['oj.crew','hab','med'],['oj.cmd','hab','battle'],['oj.hangar','cargo','hangar'],['oj.engine','cargo','eng'],
   ['oj.guns','weapons','upper']
  ],
  reclaimer:[
   ['rc.home','hull','bridge'],['rc.dim','hull','hull'],['common.tour','stack','stack'],
   ['rc.bridge','bridge','bridge'],['rc.terminal','bridge','terminal'],['rc.capt','hab','capt'],
   ['rc.pods','hab','pods'],['rc.dock','hab','dock'],['rc.engine','salvage','console'],
   ['rc.line','salvage','factory'],['rc.storage','storage','hold'],['rc.cargo','cargo','mainhold'],
   ['rc.guns','weapons','top']
  ]
 })
 // Use exactly the same registration in the browser and Node, even if lines load first.
 const extra=typeof module==='object'&&module.exports?require('./command-tour-spec.js').fleet:root.CommandTourSpec?.fleet
 if(extra){Object.assign(lines,extra.takes);Object.assign(routes,extra.briefings)}
 function script(ship,role='captain'){
  if(!Object.hasOwn(routes,ship)||!['pilot','captain'].includes(role))return []
  return [['welcome.'+role,'hull','hull'],['common.eason','hull','hull'],...routes[ship],[role==='pilot'?'common.end.pilot':'common.end','hull','hull']].map(([id,deck,target])=>{
   const [en,zh,pause]=lines[id]
   return {id,en,zh,pause,deck,target}
  })
 }
 // Native-rate cue boundaries. The offline packer replaces only the JSON literal below.
 const recordings=/*TOUR_RECORDINGS*/{"polaris":{"captain":[[0,2405],[2855,4865],[4865,8210],[8210,12300],[12300,15120],[15120,19507],[19507,23890],[23890,27233],[27233,31450],[31450,34967],[34967,39913],[39913,45215],[45215,49853],[49853,53423],[53423,58297],[58297,62540],[62540,67430],[67430,72925],[72925,75461],[75461,78365]],"pilot":[[0,2043],[2493,4503],[4503,7848],[7848,11938],[11938,14758],[14758,19145],[19145,23528],[23528,26871],[26871,31088],[31088,34605],[34605,39551],[39551,44853],[44853,49491],[49491,53061],[53061,57935],[57935,62178],[62178,67068],[67068,72563],[72563,75093],[75773,78891]]},"idrisp":{"captain":[[0,2405],[2855,4865],[5415,8077],[8077,12663],[13213,15948],[16398,20790],[20790,25983],[25983,30970],[30970,35161],[35161,39000],[39000,43368],[43368,47513],[47513,52160],[52160,55560],[55560,58413],[58413,62200],[62200,66626],[66626,70503],[70503,75615],[75615,81173],[81173,84380],[84380,87316],[87316,91803],[91803,94016],[94576,97395]],"pilot":[[0,2043],[2493,4503],[5053,7715],[7715,12301],[12851,15586],[16036,20428],[20428,25621],[25621,30608],[30608,34799],[34799,38638],[38638,43006],[43006,47151],[47151,51798],[51798,55198],[55198,58051],[58051,61838],[61838,66264],[66264,70141],[70141,75253],[75253,80811],[80811,84018],[84018,86954],[86954,91441],[91441,93654],[94214,97332]]},"idrism":{"captain":[[0,2405],[2855,4865],[5415,8753],[9203,13718],[14268,17003],[17453,21845],[21845,27038],[27038,32026],[32486,34599],[34919,38639],[38639,43007],[43007,47152],[47152,51799],[51799,55199],[55199,58052],[58052,61839],[61839,66264],[66264,70142],[70142,75254],[75684,80459],[80879,84087],[84087,87022],[87482,94087],[94577,96765],[97325,100144]],"pilot":[[0,2043],[2493,4503],[5053,8391],[8841,13356],[13906,16641],[17091,21483],[21483,26676],[26676,31664],[32124,34237],[34557,38277],[38277,42645],[42645,46790],[46790,51437],[51437,54837],[54837,57690],[57690,61477],[61477,65902],[65902,69780],[69780,74892],[75322,80097],[80517,83725],[83725,86660],[87120,93725],[94215,96403],[96963,100081]]},"ironclad":{"captain":[[0,2580],[3030,5120],[5670,8598],[8598,12933],[13433,15971],[16421,21256],[21256,26261],[26261,29611],[29611,35161],[35161,37919],[37919,42159],[42159,46376],[46376,50579],[50579,56189],[56189,62123],[62123,67319],[67919,71097]],"pilot":[[0,1380],[1830,3920],[4470,7398],[7398,11733],[12233,14771],[15221,20056],[20056,25061],[25061,28411],[28411,33961],[33961,36719],[36719,40959],[40959,45176],[45176,49379],[49379,54989],[54989,60923],[60923,66119],[66719,70087]]},"ironcladassault":{"captain":[[0,2580],[3030,5120],[5670,9455],[9855,14190],[14690,17228],[17678,22513],[22513,27518],[27518,30868],[30868,36418],[36418,39176],[39176,43416],[43416,47633],[48043,51721],[52181,57601],[58061,63699],[63699,69654],[70254,73432]],"pilot":[[0,1380],[1830,3920],[4470,8255],[8655,12990],[13490,16028],[16478,21313],[21313,26318],[26318,29668],[29668,35218],[35218,37976],[37976,42216],[42216,46433],[46843,50521],[50981,56401],[56861,62499],[62499,68454],[69054,72422]]},"890jump":{"captain":[[0,2640],[3090,5350],[5900,8213],[8213,12583],[13163,16391],[16841,20081],[20081,24321],[24321,27559],[27559,31856],[31856,35983],[35983,39196],[39196,45781],[45781,51671],[51671,56533],[56533,63731],[63731,70099],[70689,74039]],"pilot":[[0,2404],[2854,5114],[5664,7977],[7977,12347],[12927,16155],[16605,19845],[19845,24085],[24085,27323],[27323,31620],[31620,35747],[35747,38960],[38960,45545],[45545,51435],[51435,56297],[56297,63495],[63495,69863],[70453,74404]]},"reclaimer":{"captain":[[0,1565],[2015,4000],[4550,7380],[7380,11677],[12197,14916],[15366,20011],[20011,22956],[22956,28231],[28231,31566],[31566,35721],[35721,39691],[39691,44036],[44036,49096],[49096,55896],[55896,61703],[62223,64955]],"pilot":[[0,1407],[1857,3842],[4392,7222],[7222,11519],[12039,14758],[15208,19853],[19853,22798],[22798,28073],[28073,31408],[31408,35563],[35563,39533],[39533,43878],[43878,48938],[48938,55738],[55738,61545],[62065,64452]]},"perseus":{"captain":[[0,2405],[2855,4865],[5415,8300],[8300,12053],[12483,15218],[15668,18170],[18170,21383],[21383,24943],[24943,27108],[27108,33059],[33489,37213],[37213,42225],[42225,46143],[46573,49392]],"pilot":[[0,2043],[2493,4503],[5053,7938],[7938,11691],[12121,14856],[15306,17808],[17808,21021],[21021,24581],[24581,26746],[26746,32697],[33127,36851],[36851,41863],[41863,45781],[46211,49329]]},"hammerhead":{"captain":[[0,2405],[2855,4865],[5415,8818],[8818,12558],[12988,15723],[16173,20018],[20018,23618],[23618,28048],[28048,31368],[31368,34753],[34753,38988],[38988,45048],[45478,48297]],"pilot":[[0,2043],[2493,4503],[5053,8456],[8456,12196],[12626,15361],[15811,19656],[19656,23256],[23256,27686],[27686,31006],[31006,34391],[34391,38626],[38626,44686],[45116,48234]]},"tiburon":{"captain":[[0,2405],[2855,4865],[5415,8310],[8310,12530],[12960,15695],[16145,19842],[19842,24387],[24387,27622],[27622,30170],[30600,33910],[33910,38145],[38575,43230],[43230,47168],[47598,50417]],"pilot":[[0,2043],[2493,4503],[5053,7948],[7948,12168],[12598,15333],[15783,19480],[19480,24025],[24025,27260],[27260,29808],[30238,33548],[33548,37783],[38213,42868],[42868,46806],[47236,50354]]},"carrack":{"captain":[[0,2205],[2655,4828],[5378,8906],[8906,13436],[13866,16874],[17324,21909],[21909,24859],[24859,29684],[29684,34406],[34406,38962],[38962,42146],[42146,47666],[47666,52820],[52820,56832],[57262,60295]],"pilot":[[0,2220],[2670,4843],[5393,8921],[8921,13451],[13881,16889],[17339,21924],[21924,24874],[24874,29699],[29699,34421],[34421,38977],[38977,42161],[42161,47681],[47681,52835],[52835,56847],[57277,60878]]},"carrackexpedition":{"captain":[[0,2205],[2655,4828],[5378,9296],[9726,14206],[14636,17644],[18094,22679],[22679,25629],[25629,30454],[30454,35176],[35176,39732],[39732,42916],[42916,48436],[48436,53590],[53590,57602],[58032,61065]],"pilot":[[0,2220],[2670,4843],[5393,9311],[9741,14221],[14651,17659],[18109,22694],[22694,25644],[25644,30469],[30469,35191],[35191,39747],[39747,42931],[42931,48451],[48451,53605],[53605,57617],[58047,61648]]},"liberator":{"captain":[[0,2170],[2620,5482],[6032,9412],[9412,14312],[14742,17982],[18432,23272],[23272,27600],[27600,32774],[32774,40707],[40707,45659],[45659,50662],[50662,55895],[55895,62190],[62620,66525]],"pilot":[[0,1753],[2203,5065],[5615,8995],[8995,13895],[14325,17565],[18015,22855],[22855,27183],[27183,32357],[32357,40290],[40290,45242],[45242,50245],[50245,55478],[55478,61773],[62203,66131]]},"galaxy":{"captain":[[0,2205],[2655,4828],[5378,9380],[9380,14741],[15171,18179],[18629,23309],[23309,27259],[27259,31767],[31767,37801],[37801,42954],[42954,49059],[49059,54739],[55169,58202]],"pilot":[[0,2220],[2670,4843],[5393,9395],[9395,14756],[15186,18194],[18644,23324],[23324,27274],[27274,31782],[31782,37816],[37816,42969],[42969,49074],[49074,54754],[55184,58785]]},"c2hercules":{"captain":[[0,2205],[2655,4828],[5378,9363],[9363,12866],[13296,16304],[16754,22354],[22354,26926],[26926,31212],[31212,36389],[36389,41946],[41946,44726],[44726,48854],[49284,52317]],"pilot":[[0,2220],[2670,4843],[5393,9378],[9378,12881],[13311,16319],[16769,22369],[22369,26941],[26941,31227],[31227,36404],[36404,41961],[41961,44741],[44741,48869],[49299,52900]]},"m2hercules":{"captain":[[0,2405],[2855,4865],[5415,9235],[9235,12943],[13373,16108],[16558,21815],[21815,26086],[26516,30116],[30546,35717],[36147,40957],[41387,43811],[44241,47961],[48391,51210]],"pilot":[[0,2043],[2493,4503],[5053,8873],[8873,12581],[13011,15746],[16196,21453],[21453,25724],[26154,29754],[30184,35355],[35785,40595],[41025,43449],[43879,47599],[48029,51147]]},"a2hercules":{"captain":[[0,2405],[2855,4865],[5415,8503],[8503,12135],[12565,15300],[15750,21007],[21007,25278],[25708,29308],[29738,34909],[35339,42397],[42827,45251],[45681,49776],[50206,53025]],"pilot":[[0,2043],[2493,4503],[5053,8141],[8141,11773],[12203,14938],[15388,20645],[20645,24916],[25346,28946],[29376,34547],[34977,42035],[42465,44889],[45319,49414],[49844,52962]]},"starlancertac":{"captain":[[0,2405],[2855,4865],[5415,9212],[9212,15203],[15633,18368],[18818,23275],[23275,27783],[27783,33283],[33283,38283],[38283,43893],[43893,49846],[49846,54006],[54006,57413],[57843,60662]],"pilot":[[0,2043],[2493,4503],[5053,8850],[8850,14841],[15271,18006],[18456,22913],[22913,27421],[27421,32921],[32921,37921],[37921,43531],[43531,49484],[49484,53644],[53644,57051],[57481,60599]]},"starlancermax":{"captain":[[0,2205],[2655,4828],[5378,8493],[8493,13238],[13668,16676],[17126,22376],[22806,26431],[26861,32301],[32301,37424],[37854,42904],[43334,49474],[49474,54557],[54987,58020]],"pilot":[[0,2220],[2670,4843],[5393,8508],[8508,13253],[13683,16691],[17141,22391],[22821,26446],[26876,32316],[32316,37439],[37869,42919],[43349,49489],[49489,54572],[55002,58603]]},"starfarer":{"captain":[[0,2205],[2655,4828],[5378,8596],[8596,14676],[15106,18114],[18564,24432],[24432,29481],[29481,34619],[34619,40035],[40465,46110],[46110,49077],[49077,54123],[54553,57586]],"pilot":[[0,2220],[2670,4843],[5393,8611],[8611,14691],[15121,18129],[18579,24447],[24447,29496],[29496,34634],[34634,40050],[40480,46125],[46125,49092],[49092,54138],[54568,58169]]},"starfarergemini":{"captain":[[0,2405],[2855,4865],[5415,9218],[9648,15283],[15713,18448],[18898,24593],[24593,29540],[29540,34268],[34268,38646],[38646,43838],[43838,46843],[47273,52488],[52918,55737]],"pilot":[[0,2043],[2493,4503],[5053,8856],[9286,14921],[15351,18086],[18536,24231],[24231,29178],[29178,33906],[33906,38284],[38284,43476],[43476,46481],[46911,52126],[52126,55269]]},"600iexplorer":{"captain":[[0,2640],[3090,5350],[5900,8952],[8952,13805],[14235,17463],[17913,22963],[22963,27421],[27421,32481],[32481,37583],[37583,43798],[43798,49363],[49363,55018],[55448,58798]],"pilot":[[0,2404],[2854,5114],[5664,8716],[8716,13569],[13999,17227],[17677,22727],[22727,27185],[27185,32245],[32245,37347],[37347,43562],[43562,49127],[49127,54782],[55212,59163]]},"600itouring":{"captain":[[0,2640],[3090,5350],[5900,9210],[9640,14493],[14923,18151],[18601,23651],[23651,28109],[28539,33377],[33807,38704],[38704,44919],[44919,50484],[50484,56140],[56570,59920]],"pilot":[[0,2404],[2854,5114],[5664,8974],[9404,14257],[14687,17915],[18365,23415],[23415,27873],[28303,33141],[33571,38468],[38468,44683],[44683,50248],[50248,55904],[56334,60285]]},"hullc":{"captain":[[0,2205],[2655,4828],[5378,9103],[9103,13158],[13588,16596],[17046,22396],[22396,27276],[27276,32229],[32229,38786],[38786,43536],[43966,46999]],"pilot":[[0,2220],[2670,4843],[5393,9118],[9118,13173],[13603,16611],[17061,22411],[22411,27291],[27291,32244],[32244,38801],[38801,43551],[43981,47582]]},"constellationmkvcentaurus":{"captain":[[0,2205],[2655,4828],[5378,11033],[11033,15231],[15661,18669],[19119,23317],[23317,28457],[28457,33519],[33519,37184],[37184,41174],[41174,47104],[47104,50967],[51397,54430]],"pilot":[[0,2220],[2670,4843],[5393,11048],[11048,15246],[15676,18684],[19134,23332],[23332,28472],[28472,33534],[33534,37199],[37199,41189],[41189,47119],[47119,50981],[50981,54802]]},"asgard":{"captain":[[0,2170],[2620,5482],[6032,10180],[10180,15037],[15467,18707],[19157,24469],[24469,31209],[31209,35347],[35347,40114],[40114,46462],[46892,50797]],"pilot":[[0,1753],[2203,5065],[5615,9763],[9763,14620],[15050,18290],[18740,24052],[24052,30792],[30792,34930],[34930,39697],[39697,46045],[46045,50193]]},"400i":{"captain":[[0,2640],[3090,5350],[5900,10627],[10627,14593],[15023,18251],[18701,24221],[24221,26896],[26896,30889],[30889,35884],[35884,39914],[39914,45386],[45816,49166]],"pilot":[[0,2404],[2854,5114],[5664,10391],[10391,14357],[14787,18015],[18465,23985],[23985,26660],[26660,30653],[30653,35648],[35648,39678],[39678,45150],[45150,49321]]}}/*END_TOUR_RECORDINGS*/
 const recorded=new Map()
 function recording(ship,role='captain'){
  if(typeof ship!=='string'||!Object.hasOwn(routes,ship)||!Object.hasOwn(recordings,ship)||
     (role!=='captain'&&role!=='pilot'))return null
  const key=ship+'.'+role
  if(recorded.has(key))return recorded.get(key)
  const rows=recordings[ship]?.[role]
  if(!Array.isArray(rows)||rows.length!==routes[ship].length+3)return null
  const result=[]
  let last=0
  for(const row of rows){
   if(!Array.isArray(row)||row.length!==2)return null
   const [startMs,endMs]=row
   if(!Number.isSafeInteger(startMs)||!Number.isSafeInteger(endMs)||startMs<last||
      (!result.length&&startMs!==0)||endMs<=startMs)return null
   result.push(Object.freeze({startMs,endMs}))
   last=endMs
  }
  recorded.set(key,Object.freeze(result))
  return result
 }
 const api=Object.freeze({script,recording,ships:Object.freeze(Object.keys(routes))})
 if(typeof module==='object'&&module.exports)module.exports=api
 else root.CommandTourLines=api
})(globalThis)
