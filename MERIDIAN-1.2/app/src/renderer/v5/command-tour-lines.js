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
  [assault?'ic.trucks':'ic.stores','cargo','aftbay'],['ic.bays','cargo','sideBays'],
  [assault?'ic.quad':'ic.guns','weapons','nose'],['ic.remotes','weapons','remote'],
  ...(assault?[['ic.assaultRemotes','weapons','ram']]:[]),['ic.racks','weapons','rack']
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
  'oj.pdc':["Seven point-defense cannons help intercept incoming missiles and torpedoes.","全舰七座自动近防炮  协助拦截来袭导弹和鱼雷",.47],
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
   ['oj.guns','weapons','upper'],['oj.pdc','weapons','pdc']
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
 // New recording keys are intentionally distinct. Never use an old captain
 // recording to fill a pilot slot. A missing recording stays subtitle-only.
 Object.assign(lines,{
  'ic.bays':["Two small garages sit side by side to port, between the ventral turret and the main lift.","从腹炮往主电梯走  左舷有两间并排的小车库",.42],
  'ic.racks':["Two launchers carry five size-five torpedoes each. A remote turret covers the hold.","两组发射井各装五枚 S5 鱼雷  货舱另有一座遥控炮塔",.46],
  'ic.remotes':["The two remote turrets up top each carry a pair of size-threes.","舰背两座遥控炮塔  各配双联 S3",.4],
  'ic.assaultRemotes':["The two remote turrets under the bow each carry four size-threes.","舰艏下方还有两座遥控炮塔  各配四联 S3",.46],
  'ic.quad':["Three crewed turrets. Two twin size-threes at the bow, and four size-fives on the ventral turret.","三座有人炮塔  舰艏两座双联 S3  舰腹一座四联 S5",.59],
  'ic.driverLook':["Take the main lift all the way up to the lookout.","沿主电梯升到顶  就是观景位",.4],
  'ic.driver':["On the crew deck, operations is forward. Your bunk is aft, on the starboard side.","生活层前面是指挥室  您的铺位在后方右舷的舰员宿舍",.41],
  'rc.driver':["On the habitation deck, your bunk is in the crew quarters to port.","到生活层往左舷走  您的铺位在舰员宿舍",.43],
  'ca.driver':["From the lower bridge, head aft. You'll find the crew quarters to starboard.","从下舰桥往后走  右舷就是舰员宿舍",.43],
  'cat.home':["You're aboard the Drake Caterpillar. The command module sits out on the port side.","这里是德雷克毛虫  左舷外侧是指挥舱",.4],
  'cat.dim':["She's just over a hundred and eleven meters long, with room for a crew of four.","全长约一百一十二米  可容纳四名舰员",.48],
  'cat.bridge':["From the cockpit, go aft and take the short passage back into the main hull.","从驾驶舱往后走  穿过横廊就回到主船体",.37],
  'cat.tow':["The tractor station across from you covers the starboard doors. The other beam is on the command module.","对面的牵引台照看右舷舱门  另一台牵引器在指挥舱",.46],
  'cat.walk':["Follow the upper catwalk forward. Each ladder takes you down into a separate cargo bay.","沿上层栈道往船头走  每段梯子都通往下方的独立货舱",.39],
  'cat.pods':["Four cargo modules run down the spine. Count the bow hold, and you've got five hundred and seventy-six S C U.","四段货舱沿船身排开  算上舰艏货舱  一共五百七十六 SCU",.48],
  'cat.crew':["Heading aft, the crew bunks are just past the last cargo module.","往船尾走  过了最后一段货舱就是舰员宿舍",.42],
  'cat.access':["The boarding lift is beside the stairs. Take those stairs back up to the command module.","登舰梯就在楼梯旁  沿楼梯上去可以回到指挥舱",.39],
  'cat.eng':["Engineering is at the stern, just beyond the lower turret access.","从腹炮入口继续往后走  就到船尾机房",.4],
  'cat.guns':["One crewed turret above, one below. Each mounts a pair of size-fours.","舰背和舰腹各一座有人炮塔  每座配双联 S4",.59]
 })
 routes.caterpillar=[
  ['cat.home','hull','bridge'],['cat.dim','hull','hull'],['common.tour','stack','stack'],
  ['cat.bridge','upper','bridge'],['cat.tow','upper','tow'],['cat.walk','upper','catwalk'],
  ['cat.pods','hold','bays'],['cat.crew','hold','quarters'],['cat.access','hold','access'],
  ['cat.eng','hold','eng'],['cat.guns','weapons','upperGun']
 ]
 // When the crew quarters already have a spoken stop, skip the separate
 // master's quarters on the pilot cut. This avoids a second redundant visit.
 const captainOnly=new Set(['pol.capt','id.capt','ic.cabin','oj.title','prs.capt','gal.capt','ox.owner'])
 const pilotCuts={
  'ic.look':['ic.driverLook','lookout','shaft',[]],
  'ic.living':['ic.driver','hab','hab',['ops']],
  'rc.capt':['rc.driver','hab','bunks',[]],
  'ca.bunks':['ca.driver','bridge','bunks',[]],
  'sfr.crew':['sfr.crew','main','bunks',['mess']],
  'oi.rec':['oi.rec','bridge','mess',['crew']],
  'oi.crew':['oi.crew','bridge','crew',['bridge']],
  'oj.crew':['oj.crew','hab','bunks',['med']]
 }
 function script(ship,role='captain'){
  if(!Object.hasOwn(routes,ship)||!['pilot','captain'].includes(role))return []
  const stops=role==='captain'?routes[ship]:routes[ship].filter(([id])=>!captainOnly.has(id)).map(row=>pilotCuts[row[0]]||row)
  return [['welcome.'+role,'hull','hull'],['common.eason','hull','hull'],...stops,[role==='pilot'?'common.end.pilot':'common.end','hull','hull']].map(([id,deck,target,context])=>{
   const [en,zh,pause]=lines[id]
   return {id,en,zh,pause,deck,target,...(context?{context}:{})}
  })
 }
 // Native-rate cue boundaries. The offline packer replaces only the JSON literal below.
 const recordings=/*TOUR_RECORDINGS*/{"polaris":{"captain":[[0,2405],[2855,4865],[4865,8210],[8210,12300],[12300,15120],[15120,19507],[19507,23890],[23890,27233],[27233,31450],[31450,34967],[34967,39913],[39913,45215],[45215,49853],[49853,53423],[53423,58297],[58297,62540],[62540,67430],[67430,72925],[72925,75461],[75461,78365]],"pilot":[[0,2043],[2493,4503],[4503,7848],[7848,11938],[11938,14758],[14758,19146],[19546,22784],[22784,27001],[27001,30518],[30518,35463],[35463,40766],[40766,45404],[45404,48974],[48974,53848],[53848,58091],[58091,62981],[62981,68476],[68476,71006],[71686,74804]]},"idrisp":{"captain":[[0,2405],[2855,4865],[5415,8077],[8077,12663],[13213,15948],[16398,20790],[20790,25983],[25983,30970],[30970,35161],[35161,39000],[39000,43368],[43368,47513],[47513,52160],[52160,55560],[55560,58413],[58413,62200],[62200,66626],[66626,70503],[70503,75615],[75615,81173],[81173,84380],[84380,87316],[87316,91803],[91803,94016],[94576,97395]],"pilot":[[0,2043],[2493,4503],[5053,7715],[7715,12301],[12851,15586],[16036,20428],[20428,25621],[25621,30608],[30608,34799],[34799,38639],[39059,43174],[43174,47822],[47822,51221],[51221,54074],[54074,57861],[57861,62287],[62287,66164],[66164,71276],[71276,76834],[76834,80041],[80041,82977],[82977,87464],[87464,89677],[90237,93355]]},"idrism":{"captain":[[0,2405],[2855,4865],[5415,8753],[9203,13718],[14268,17003],[17453,21845],[21845,27038],[27038,32026],[32486,34599],[34919,38639],[38639,43007],[43007,47152],[47152,51799],[51799,55199],[55199,58052],[58052,61839],[61839,66264],[66264,70142],[70142,75254],[75684,80459],[80879,84087],[84087,87022],[87482,94087],[94577,96765],[97325,100144]],"pilot":[[0,2043],[2493,4503],[5053,8391],[8841,13356],[13906,16641],[17091,21483],[21483,26676],[26676,31664],[32124,34237],[34557,38277],[38697,42812],[42812,47460],[47460,50859],[50859,53712],[53712,57499],[57499,61925],[61925,65802],[65802,70915],[71345,76120],[76540,79748],[79748,82683],[83143,89748],[90238,92426],[92986,96104]]},"890jump":{"captain":[[0,2640],[3090,5350],[5900,8213],[8213,12583],[13163,16391],[16841,20081],[20081,24321],[24321,27559],[27559,31856],[31856,35983],[35983,39196],[39196,45781],[45781,51671],[51671,56533],[56533,63731],[63731,70099],[70689,76127],[76597,79947]],"pilot":[[0,2404],[2854,5114],[5664,7977],[7977,12347],[12927,16155],[16605,19845],[20245,23367],[23367,27665],[27665,31793],[31793,35005],[35005,41590],[41590,47480],[47480,52342],[52342,59540],[59540,65908],[66498,71936],[72406,76357]]},"reclaimer":{"captain":[[0,1565],[2015,4000],[4550,7380],[7380,11677],[12197,14916],[15366,20011],[20011,22956],[22956,28231],[28231,31566],[31566,35721],[35721,39691],[39691,44036],[44036,49096],[49096,55896],[55896,61703],[62223,64955]],"pilot":[[0,1407],[1857,3842],[4392,7222],[7222,11519],[12039,14758],[15208,19853],[19853,22575],[22955,26248],[26678,29998],[29998,34153],[34153,38123],[38123,42468],[42468,47528],[47528,54328],[54328,60135],[60655,63042]]},"perseus":{"captain":[[0,2405],[2855,4865],[5415,8300],[8300,12053],[12483,15218],[15668,18170],[18170,21383],[21383,24943],[24943,27108],[27108,33059],[33489,37213],[37213,42225],[42225,46143],[46573,49392]],"pilot":[[0,2043],[2493,4503],[5053,7938],[7938,11691],[12121,14856],[15306,18483],[18483,22043],[22043,24208],[24208,30159],[30589,34313],[34313,39325],[39325,43243],[43673,46791]]},"hammerhead":{"captain":[[0,2405],[2855,4865],[5415,8818],[8818,12558],[12988,15723],[16173,20018],[20018,23618],[23618,28048],[28048,31368],[31368,34753],[34753,38988],[38988,45048],[45478,48297]],"pilot":[[0,2043],[2493,4503],[5053,8456],[8456,12196],[12626,15361],[15811,19656],[19656,23256],[23256,27686],[27686,31006],[31006,34391],[34391,38626],[38626,44686],[45116,48234]]},"tiburon":{"captain":[[0,2405],[2855,4865],[5415,8310],[8310,12530],[12960,15695],[16145,19842],[19842,24387],[24387,27622],[27622,30170],[30600,33910],[33910,38145],[38575,43230],[43230,47168],[47598,50417]],"pilot":[[0,2043],[2493,4503],[5053,7948],[7948,12168],[12598,15333],[15783,19480],[19480,24025],[24025,27260],[27260,29808],[30238,33548],[33548,37783],[38213,42868],[42868,46806],[47236,50354]]},"carrack":{"captain":[[0,2205],[2655,4828],[5378,8906],[8906,13436],[13866,16874],[17324,21909],[21909,24859],[24859,29684],[29684,34406],[34406,38962],[38962,42146],[42146,47666],[47666,52820],[52820,56832],[57262,60295]],"pilot":[[0,2220],[2670,4843],[5393,8921],[8921,13451],[13881,16889],[17339,22261],[22691,25531],[25531,30356],[30356,35078],[35078,39634],[39634,42818],[42818,48339],[48339,53492],[53492,57504],[57934,61535]]},"carrackexpedition":{"captain":[[0,2205],[2655,4828],[5378,9296],[9726,14206],[14636,17644],[18094,22679],[22679,25629],[25629,30454],[30454,35176],[35176,39732],[39732,42916],[42916,48436],[48436,53590],[53590,57602],[58032,61065]],"pilot":[[0,2220],[2670,4843],[5393,9311],[9741,14221],[14651,17659],[18109,23031],[23461,26301],[26301,31126],[31126,35848],[35848,40404],[40404,43588],[43588,49109],[49109,54262],[54262,58274],[58704,62305]]},"liberator":{"captain":[[0,2170],[2620,5482],[6032,9412],[9412,14312],[14742,17982],[18432,23272],[23272,27600],[27600,32774],[32774,40707],[40707,45659],[45659,50662],[50662,55895],[55895,62190],[62620,66525]],"pilot":[[0,1753],[2203,5065],[5615,8995],[8995,13895],[14325,17565],[18015,22855],[22855,27183],[27183,32357],[32357,40290],[40290,45242],[45242,50245],[50245,55478],[55478,61773],[62203,66131]]},"galaxy":{"captain":[[0,2205],[2655,4828],[5378,9380],[9380,14741],[15171,18179],[18629,23309],[23309,27259],[27259,31767],[31767,37801],[37801,42954],[42954,49059],[49059,54739],[55169,58202]],"pilot":[[0,2220],[2670,4843],[5393,9395],[9395,14756],[15186,18194],[18644,23324],[23324,27274],[27704,33559],[33559,38712],[38712,44817],[44817,50497],[50927,54528]]},"c2hercules":{"captain":[[0,2205],[2655,4828],[5378,9363],[9363,12866],[13296,16304],[16754,22354],[22354,26926],[26926,31212],[31212,36389],[36389,41946],[41946,44726],[44726,48854],[49284,52317]],"pilot":[[0,2220],[2670,4843],[5393,9378],[9378,12881],[13311,16319],[16769,22369],[22369,26941],[26941,31227],[31227,36404],[36404,41961],[41961,44741],[44741,48869],[49299,52900]]},"m2hercules":{"captain":[[0,2405],[2855,4865],[5415,9235],[9235,12943],[13373,16108],[16558,21815],[21815,26086],[26516,30116],[30546,35717],[36147,40957],[41387,43811],[44241,47961],[48391,51210]],"pilot":[[0,2043],[2493,4503],[5053,8873],[8873,12581],[13011,15746],[16196,21453],[21453,25724],[26154,29754],[30184,35355],[35785,40595],[41025,43449],[43879,47599],[48029,51147]]},"a2hercules":{"captain":[[0,2405],[2855,4865],[5415,8503],[8503,12135],[12565,15300],[15750,18980],[19410,24667],[24667,28938],[29368,32968],[33398,38569],[38999,46057],[46487,51555],[51985,54409],[54839,58934],[59364,62183]],"pilot":[[0,2043],[2493,4503],[5053,8141],[8141,11773],[12203,14938],[15388,18618],[19048,24305],[24305,28576],[29006,32606],[33036,38207],[38637,45695],[46125,51193],[51623,54047],[54477,58572],[59002,62120]]},"starlancertac":{"captain":[[0,2405],[2855,4865],[5415,9212],[9212,15203],[15633,18368],[18818,23275],[23275,27783],[27783,33283],[33283,38283],[38283,43893],[43893,49846],[49846,54006],[54006,57413],[57843,60662]],"pilot":[[0,2043],[2493,4503],[5053,8850],[8850,14841],[15271,18006],[18456,22913],[22913,27421],[27421,32921],[32921,37921],[37921,43531],[43531,49484],[49484,53644],[53644,57051],[57481,60599]]},"starlancermax":{"captain":[[0,2205],[2655,4828],[5378,8493],[8493,13238],[13668,16676],[17126,22376],[22806,26431],[26861,32301],[32301,37424],[37854,42904],[43334,49474],[49474,54557],[54987,58020]],"pilot":[[0,2220],[2670,4843],[5393,8508],[8508,13253],[13683,16691],[17141,22391],[22821,26446],[26876,32316],[32316,37439],[37869,42919],[43349,49489],[49489,54572],[55002,58603]]},"starfarer":{"captain":[[0,2205],[2655,4828],[5378,8596],[8596,14676],[14676,16901],[16901,21496],[21496,24326],[24756,27764],[28214,34082],[34082,38397],[38397,41840],[41840,46889],[46889,50929],[50929,53836],[53836,58974],[58974,64390],[64820,70465],[70465,73432],[73432,78478],[78908,81941]],"pilot":[[0,2220],[2670,4843],[5393,8611],[8611,14691],[14691,16916],[16916,21511],[21511,24341],[24771,27779],[28229,34097],[34097,38412],[38412,41855],[41855,46904],[46904,50944],[50944,53851],[53851,58989],[58989,64405],[64835,70480],[70480,73447],[73447,78493],[78923,82524]]},"starfarergemini":{"captain":[[0,2405],[2855,4865],[5415,9218],[9648,15283],[15283,17043],[17043,20908],[20908,23553],[23983,26718],[27168,32863],[32863,36063],[36063,39072],[39072,44019],[44019,47029],[47029,49644],[49644,54372],[54372,58750],[58750,63942],[63942,66947],[67377,72592],[73022,75841]],"pilot":[[0,2043],[2493,4503],[5053,8856],[9286,14921],[14921,16681],[16681,20546],[20546,23191],[23621,26356],[26806,32501],[32501,35701],[35701,38710],[38710,43657],[43657,46667],[46667,49282],[49282,54010],[54010,58388],[58388,63580],[63580,66585],[67015,72230],[72230,75373]]},"600iexplorer":{"captain":[[0,2640],[3090,5350],[5900,8952],[8952,13805],[14235,17463],[17913,22963],[22963,27421],[27421,32481],[32481,37583],[37583,43798],[43798,49363],[49363,55018],[55448,58798]],"pilot":[[0,2404],[2854,5114],[5664,8716],[8716,13569],[13999,17227],[17677,22727],[23157,28217],[28217,33319],[33319,39534],[39534,45099],[45099,50755],[51185,55136]]},"600itouring":{"captain":[[0,2640],[3090,5350],[5900,9210],[9640,14493],[14923,18151],[18601,23651],[23651,28109],[28539,33377],[33807,38704],[38704,44919],[44919,50484],[50484,56140],[56570,59920]],"pilot":[[0,2404],[2854,5114],[5664,8974],[9404,14257],[14687,17915],[18365,23415],[23845,28683],[29113,34010],[34010,40225],[40225,45790],[45790,51446],[51876,55827]]},"hullc":{"captain":[[0,2205],[2655,4828],[5378,9103],[9103,13158],[13588,16596],[17046,22396],[22396,27276],[27276,32229],[32229,38786],[38786,43536],[43966,46999]],"pilot":[[0,2220],[2670,4843],[5393,9118],[9118,13173],[13603,16611],[17061,22411],[22411,27291],[27291,32244],[32244,38801],[38801,43551],[43981,47582]]},"constellationmkvcentaurus":{"captain":[[0,2205],[2655,4828],[5378,11033],[11033,15231],[15661,18669],[19119,23317],[23317,28457],[28457,33519],[33519,37184],[37184,41174],[41174,47104],[47104,50967],[51397,54430]],"pilot":[[0,2220],[2670,4843],[5393,11048],[11048,15246],[15676,18684],[19134,23332],[23332,28472],[28472,33534],[33534,37199],[37199,41189],[41189,47119],[47119,50981],[50981,54802]]},"asgard":{"captain":[[0,2170],[2620,5482],[6032,10180],[10180,15037],[15467,18707],[19157,24469],[24469,31209],[31209,35347],[35347,40114],[40114,46462],[46892,50797]],"pilot":[[0,1753],[2203,5065],[5615,9763],[9763,14620],[15050,18290],[18740,24052],[24052,30792],[30792,34930],[34930,39697],[39697,46045],[46045,50193]]},"400i":{"captain":[[0,2640],[3090,5350],[5900,10627],[10627,14593],[15023,18251],[18701,24221],[24221,26896],[26896,30889],[30889,35884],[35884,39914],[39914,45386],[45816,49166]],"pilot":[[0,2404],[2854,5114],[5664,10391],[10391,14357],[14787,18015],[18465,23985],[23985,26660],[26660,30653],[30653,35648],[35648,39678],[39678,45150],[45150,49321]]},"ironclad":{"captain":[[0,2580],[3030,5120],[5670,8598],[8598,12933],[13433,15971],[16421,21256],[21256,26261],[26261,29611],[29611,35161],[35161,37919],[37919,42159],[42159,46376],[46376,50579],[50579,56189],[56189,62124],[62614,68049],[68469,73509],[74109,78052],[78452,84948],[85408,88586]],"pilot":[[0,1380],[1830,3920],[4470,7398],[7398,11733],[12233,14771],[15221,20056],[20526,23104],[23104,28134],[28544,31266],[31266,35506],[35506,39724],[39724,43926],[43926,49537],[49537,55472],[55962,61397],[61817,66857],[67457,71400],[71800,78296],[78756,82124]]},"ironcladassault":{"captain":[[0,2580],[3030,5120],[5670,9455],[9855,14190],[14690,17228],[17678,22513],[22513,27518],[27518,30868],[30868,36418],[36418,39176],[39176,43416],[43416,47633],[48043,51721],[52181,57601],[58061,63699],[64189,69624],[69624,75706],[75706,79699],[79699,84009],[84009,90630],[91090,94268]],"pilot":[[0,1380],[1830,3920],[4470,8255],[8655,12990],[13490,16028],[16478,21313],[21783,24361],[24361,29391],[29801,32523],[32523,36763],[36763,40981],[41391,45069],[45529,50949],[51409,57047],[57537,62972],[62972,69054],[69054,73047],[73047,77357],[77357,83978],[84438,87806]]},"constellationmkivphoenix":{"captain":[[0,2640],[3090,5350],[5900,9662],[9662,15637],[16067,19295],[19745,25032],[25032,30509],[30509,36682],[36682,41407],[41407,47740],[47740,51267],[51267,55932],[55932,61862],[61862,68092],[68092,73212],[73212,79530],[79530,85117],[85117,89367],[89367,93755],[94185,97535]],"pilot":[[0,2404],[2854,5114],[5664,9426],[9426,15401],[15831,19059],[19509,24796],[24796,30273],[30273,36446],[36446,41171],[41171,47504],[47504,51031],[51031,55696],[55696,61626],[61626,67856],[67856,72976],[72976,79294],[79294,84881],[84881,89131],[89131,93519],[93949,97900]]},"constellationmkivphoenixemerald":{"captain":[[0,2640],[3090,5350],[5900,11251],[11681,17597],[18027,21255],[21705,26992],[26992,32469],[32469,38642],[38642,43367],[43367,49700],[49700,53227],[53227,57892],[57892,63822],[63822,70052],[70052,75172],[75172,81490],[81490,87077],[87077,91327],[91327,95715],[96145,99495]],"pilot":[[0,2404],[2854,5114],[5664,11015],[11445,17361],[17791,21019],[21469,26756],[26756,32233],[32233,38406],[38406,43131],[43131,49464],[49464,52991],[52991,57656],[57656,63586],[63586,69816],[69816,74936],[74936,81254],[81254,86841],[86841,91091],[91091,95479],[95909,99860]]},"constellationmkivandromeda":{"captain":[[0,2205],[2655,4828],[5378,9399],[9399,14415],[14845,17853],[18303,23265],[23265,27748],[27748,32573],[32573,36448],[36448,41486],[41486,48508],[48508,52328],[52758,55791]],"pilot":[[0,2220],[2670,4843],[5393,9414],[9414,14430],[14860,17868],[18318,23280],[23280,27763],[27763,32588],[32588,36463],[36463,41501],[41501,48523],[48523,52343],[52773,56374]]},"constellationmkivaquila":{"captain":[[0,2205],[2655,4828],[5378,9213],[9643,14618],[15048,18056],[18506,23691],[24121,28579],[28579,33403],[33403,37279],[37709,42064],[42064,46306],[46306,50972],[51402,54435]],"pilot":[[0,2220],[2670,4843],[5393,9228],[9658,14633],[15063,18071],[18521,23706],[24136,28594],[28594,33418],[33418,37294],[37724,42079],[42079,46321],[46321,50987],[51417,55018]]},"constellationmkivtaurus":{"captain":[[0,2205],[2655,4828],[5378,8996],[8996,13886],[14316,17324],[17774,22736],[22736,27219],[27219,32044],[32474,37297],[37297,43599],[44029,48181],[48611,53419],[53849,56882]],"pilot":[[0,2220],[2670,4843],[5393,9011],[9011,13901],[14331,17339],[17789,22751],[22751,27234],[27234,32059],[32489,37312],[37312,43614],[44044,48196],[48626,53434],[53864,57465]]},"constellationmkivtauruswikelowarspecial":{"captain":[[0,2205],[2655,4828],[5378,11161],[11591,16326],[16756,19764],[20214,25176],[25176,29659],[29659,34484],[34914,39737],[39737,46039],[46469,50621],[51051,55859],[56289,59322]],"pilot":[[0,2220],[2670,4843],[5393,11176],[11606,16341],[16771,19779],[20229,25191],[25191,29674],[29674,34499],[34929,39752],[39752,46054],[46484,50636],[51066,55874],[56304,59905]]},"caterpillar":{"captain":[[0,2580],[3030,5120],[5670,10322],[10322,14879],[15359,17897],[18347,22819],[22819,28702],[28702,34099],[34099,42049],[42049,46367],[46367,51795],[51795,55949],[55949,61810],[62400,65578]],"pilot":[[0,1380],[1830,3920],[4470,9122],[9122,13679],[14159,16697],[17147,21619],[21619,27502],[27502,32899],[32899,40849],[40849,45167],[45167,50595],[50595,54749],[54749,60610],[61200,64568]]}}/*END_TOUR_RECORDINGS*/
 const recorded=new Map()
 function recording(ship,role='captain'){
  if(typeof ship!=='string'||!Object.hasOwn(routes,ship)||!Object.hasOwn(recordings,ship)||
     (role!=='captain'&&role!=='pilot'))return null
  const key=ship+'.'+role
  if(recorded.has(key))return recorded.get(key)
  const rows=recordings[ship]?.[role]
  if(!Array.isArray(rows)||rows.length!==script(ship,role).length)return null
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
