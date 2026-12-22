// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict'
// Original, not-to-scale wayfinding diagrams. Node order and task dependencies
// come from the linked guides in FieldIndex. Coordinates are local to each
// sheet and encode relative directions only. No player location or game assets.
;(function(exports) {
 const plans={},labels={}
 function add(id, sheets) {
  const p=plans[id]={tour:true,sections:[],levels:[],rooms:[],pins:[],edges:[]}
  for(const [code,name,en,theme,brief,info,points,tracks] of sheets){
   const z=p.sections.length,base=p.rooms.length
   p.sections.push({code,name,en,theme,brief,info,base,count:points.length})
   p.levels.push([z,null])
   for(const [x,y,k,cn,us,detail,help] of points){
    const j=p.rooms.length
    p.rooms.push([z,us,x,-y,x-6,-y-5,x+6,-y+5,k,detail,help])
    p.pins.push([j,k,us,x,-y])
    if(labels[us]&&labels[us]!==cn)throw Error('Conflicting map label '+us)
    labels[us]=cn
   }
   for(const seq of tracks)for(let n=1;n<seq.length;n++)
    p.edges.push([base+seq[n-1],base+seq[n],'trail'])
  }
 }
 add('siege',[
  ['00','集结与换乘','Muster and transfer','city',
   '展厅电梯选 Inspiration Station。换乘到集结区，过实例门后沿楼梯下行，搭索兰基方向的穿梭机。',
   'Choose Inspiration Station at the showroom lift. Transfer to the hub, pass the instance gate and take the stairs down to the Solanki shuttle.',
   [[8,39,'in','云景中心','Cloudview'],[27,39,'lift','展厅电梯','Showroom lift'],[34,12,'tram','灵感站','Inspiration'],[59,12,'tram','集结区','Muster hub'],[71,40,'door','实例入口','Instance gate'],[93,40,'tram','往索兰基','To Solanki']],
   [[0,1,2,3,4,5]]],
  ['S1','索兰基 · 下层','Solanki · lower','twin',
   '以穿梭机下车后朝建筑的方向为准。两翼各有节点，完成两处后再到远端电梯。',
   'Face the buildings from the shuttle exit. Check both flanks, then go to the lift at the far end.',
   [[50,53,'tram','穿梭机落客点','Shuttle stop'],[50,33,'room','中央区域','Central plaza'],[17,17,'relay','左翼节点','Left node'],[83,17,'relay','右翼节点','Right node'],[50,5,'lift','上行至医疗区','Lift to clinic']],
   [[0,1,2,4],[1,3,4]]],
  ['S2','索兰基 · 医疗层','Solanki · clinic','court',
   '出医疗区向右找红色天线。第二处节点有两个入口。站在第二处面向第一处时，电梯在左手方向。',
   'Turn right out of medical for the red antenna. The second node has two entries. From there face the first node and look left for the lift.',
   [[9,43,'med','医疗检查点','Clinic checkpoint'],[43,43,'relay','围栏内节点','Fenced node'],[52,12,'relay','双入口节点','Twin-entry node'],[90,18,'lift','通往顶部','Upper lift']],
   [[0,1,2,3]]],
  ['S3','索兰基 · 顶层','Solanki · upper','platform',
   '确认目标持有的通行卡，用它关闭第一台 IFF 逆变器。到穿梭机站后核对 Hartmoore 方向。',
   'Check the marked carrier for the keycard. Disable IFF 1, then verify that the next shuttle serves Hartmoore.',
   [[8,34,'lift','顶层电梯','Upper arrival'],[36,12,'door','目标通行卡','Objective card'],[64,34,'terminal','一号逆变器','IFF 01'],[91,34,'tram','往哈特摩','To Hartmoore']],
   [[0,1,2,3]]],
  ['H1','哈特摩 · 铁甲','Hartmoore · Ironclad','ship',
   '下车后找电梯。这一段不用找节点。出电梯直行穿过铁甲，前往高尔夫球场一侧。',
   'Take the lift from the shuttle. No node is needed here. Continue straight through the Ironclad toward the golf course.',
   [[8,40,'tram','哈特摩站','Hartmoore'],[25,40,'lift','登舰电梯','Boarding lift'],[37,16,'in','铁甲入口','Ship entrance'],[66,16,'room','铁甲内部','Ironclad'],[91,30,'exit','球场侧出口','Golf exit']],
   [[0,1,2,3,4]]],
  ['H2','哈特摩 · 球场','Hartmoore · golf course','twin',
   '以铁甲舰艏为起点。左侧中段找矮楼天线，远端右侧找塔旁节点。两处完成后在最左侧乘梯。',
   'Start at the bow. Look midway along the left for a low rooftop antenna and far right beside the tower. Use the lift on the far left after both.',
   [[50,52,'in','铁甲舰艏','Ironclad bow'],[24,32,'relay','矮楼天线','Roof antenna'],[81,11,'relay','塔旁节点','Tower node'],[8,9,'lift','左侧上行梯','Far left lift']],
   [[0,1,3],[0,2,3]]],
  ['H3','哈特摩 · 上平台','Hartmoore · upper','platform',
   '经上平台转乘下一部电梯。取得任务卡后关闭第二台 IFF，搭穿梭机去行政中心。',
   'Cross the upper platform to the next lift. Use the mission card at IFF 2 and take the shuttle to the Admin Center.',
   [[8,34,'lift','上平台','Upper platform'],[34,34,'lift','换乘电梯','Transfer lift'],[53,11,'door','目标通行卡','Objective card'],[69,34,'terminal','二号逆变器','IFF 02'],[92,34,'tram','往行政中心','To Admin']],
   [[0,1,2,3,4]]],
  ['A1','行政中心 · 栈道','Admin · boardwalk','ship',
   '到站后留意身后的下行电梯。沿栈道登上驳船，继续找白色门。',
   'Check behind you for the descending lift. Follow the boardwalk to the barge, then look for the white door.',
   [[9,13,'tram','行政中心站','Admin stop'],[24,41,'lift','下行电梯','Lift down'],[49,41,'room','水上栈道','Boardwalk'],[69,16,'room','驳船','Barge'],[92,24,'door','白色门','White door']],
   [[0,1,2,3,4]]],
  ['A2','行政中心 · 终端','Admin · final terminal','ring',
   '以场地中央三座反应堆辨向。确认任务目标掉落的卡，关闭最后一台 IFF，再乘出口电梯。',
   'Orient by the three reactors in the centre. Recover the final card from the objective, shut down the last IFF and take the exit lift.',
   [[8,28,'door','白色门','White door'],[45,28,'core','反应堆组','Reactors'],[81,12,'door','终局卡','Final card'],[78,44,'terminal','三号逆变器','IFF 03'],[31,51,'exit','撤离电梯','Exit lift']],
   [[0,1,2,3,4]]]
 ])
 add('olp',[
  ['01','选择对准网络','Match the network','orbit',
   '戴玛尔选 Lamina 或 Attritus，阿伯丁选 Ruptura 或 Vivere。三座地表对准设施必须与同一个轨道平台同名。',
   'Daymar has Lamina and Attritus. Aberdeen has Ruptura and Vivere. All three alignment sites must match the same orbital platform.',
   [[13,11,'relay','地表站 I','PAF I'],[13,29,'relay','地表站 II','PAF II'],[13,47,'relay','地表站 III','PAF III'],[53,29,'core','同名激光平台','Matching OLP'],[86,11,'terminal','地面控制舱','Firing bunker'],[86,47,'exit','撞击矿洞','Impact cave']],
   [[0,3,4,5],[1,3],[2,3]]],
  ['02','地表对准设施','Ground alignment','dish',
   '先找红卡机。若卡机在蓝色维修门后，先找蓝卡。主楼取三块对准刀片，天线停稳后逐块插入，去楼前车库搬电池。',
   'Find the red printer. A blue maintenance card may be needed. Take three blades from the main building. Wait for the dish between inserts, then collect the battery out front.',
   [[9,35,'in','外围附楼','Outbuilding'],[27,14,'print','红卡机','Red printer'],[54,11,'door','主楼门禁','Dish building'],[54,31,'terminal','天线底座','Dish base'],[54,50,'room','前方车库','Front garage'],[90,37,'exit','运走电池','Battery pickup']],
   [[0,1,2,3,4,5]]],
  ['03','轨道平台 · 预热','Orbital platform · prime','dock',
   '在外侧停机位附近装入三块工业电池。进入主楼下层控制室，检查指示灯，预热后在旁边打印激活卡。此处只负责预热。',
   'Fit the three batteries by the exterior pads. Check the lights in the lower control room, prime the laser and collect the activation card beside it. Firing is on the ground.',
   [[9,29,'in','外部停机位','Exterior pads'],[31,29,'power','电池插座','Battery ports'],[52,43,'room','主楼下层','Lower level'],[73,28,'terminal','预热控制台','Prime console'],[90,9,'print','激活卡机','Activation card']],
   [[0,1,2,3,4]]],
  ['04','返回地表','Return to surface','orbit',
   '在平台下方找带红色信标的方形空地。地堡用激活卡开启控制台。避开光束，发射周期结束后再去落点。',
   'Look below the platform for a square clearing with a red beacon. Use the activation card in the bunker. Keep clear of the beam until the cycle ends.',
   [[9,10,'in','轨道平台','Orbital platform'],[31,42,'relay','红色信标','Red beacon'],[53,42,'door','地堡门禁','Bunker access'],[73,25,'terminal','发射控制台','Fire control'],[91,43,'exit','撞击矿洞','Impact cave']],
   [[0,1,2,3,4]]]
 ])
 add('exec',[
  ['E1','小行星入口','Asteroid access','airlock',
   '找 PYAM-EXHANG 的维修入口，进入失重管道间。先看五个指示灯，仍有红灯时先等待。以站内实际灯号为准。',
   'Use the PYAM-EXHANG service entrance to reach the zero-G pipe bay. Inspect the five lights. Wait if any remain red. Follow the live panel.',
   [[10,29,'in','维修入口','Service entry'],[34,29,'air','失重管道间','Zero-G pipes'],[57,11,'terminal','状态灯组','Status lamps'],[76,29,'door','主板插槽','Board slots'],[91,47,'exit','工程舱门','Engineering door']],
   [[0,1,2,3,4]]],
  ['E2','主板与机库','Boards and hangar','dock',
   '死局交 01–03，轨道讣闻交 04、07，废墟交 05、06。按编号依次入槽。工程门开放后去 ASOP，出库前留意关闭警报。',
   'Bring 01–03 from Checkmate, 04 and 07 from Orbituary, and 05–06 from Ruin. Match the slots. Go through Engineering to ASOP and watch for closing warnings.',
   [[11,9,'room','死局 01–03','CZ 01–03'],[11,29,'room','轨道 04 / 07','CZ 04 / 07'],[11,49,'room','废墟 05 / 06','CZ 05 / 06'],[42,29,'terminal','七个主板槽','Seven slots'],[61,29,'door','工程区','Engineering'],[79,12,'terminal','取船终端','ASOP'],[92,39,'exit','机库出口','Hangar exit']],
   [[0,3,4,5,6],[1,3],[2,3]]]
 ])
 add('qv',[
  ['Q1','外平台与动力核心','Pads and power core','airlock',
   '停在激光头下方服务平台。二号区内门关闭时，核对平台左侧的外气闸。沿矿道找电容器，带回动力核心上层。',
   'Use the service pads below the laser. If Sector 2 is locked inside, check the left exterior airlock. Collect capacitors in the tunnels and return to the upper core.',
   [[27,46,'in','服务平台','Service pads'],[8,23,'air','外气闸','Side airlock'],[32,12,'door','二号区','Sector 2'],[60,12,'room','采矿通道','Mine tunnels'],[60,42,'power','电容器 ×4','Capacitors ×4'],[90,27,'core','核心上层','Upper core']],
   [[0,1,2,3,4,5]]],
  ['Q2','环线与代码','Ring shuttle and codes','ring',
   '恢复供电后坐环线到操作区重启系统。查操作台、核心下桥和物流办公室的代码。按各屏实际字母记录。',
   'Take the ring shuttle to Operations and restart systems. Check the console, lower core bridge and logistics office. Record the letter shown by each display.',
   [[49,29,'tram','环线列车','Ring shuttle'],[13,30,'core','动力核心','Power core'],[29,8,'terminal','核心下桥','Lower bridge'],[53,8,'terminal','系统重启','Operations'],[51,50,'tram','采矿激光区','Laser stop'],[78,44,'room','仓库','Warehouse'],[90,17,'terminal','物流办公室','Logistics']],
   [[1,0,3],[1,2],[0,4,5,6]]],
  ['Q3','催化剂与透镜','Catalysts and lenses','dish',
   '仓库二层物流办公室释放催化剂。用单轨运回激光区，催化剂装侧面，透镜装前方环座。核对本局要求的数量。',
   'Release catalysts in the upstairs office. Use the monorail back to the laser. Catalysts go in the side ports and lenses on the front rings. Check the current count.',
   [[9,13,'in','物流办公室','Logistics'],[22,42,'room','仓库','Warehouse'],[45,42,'tram','单轨列车','Monorail'],[69,29,'core','激光组件','Laser assembly'],[68,9,'power','侧面插口','Side ports'],[91,29,'terminal','前端环座','Lens rings']],
   [[0,1,2,3,4],[3,5]]],
  ['Q4','折射器与开采','Refractors and mining','orbit',
   '乘环线到各折射器，按字母核对代码。返回控制室确认产率，等光束停止后再接近碎岩区。',
   'Visit the refractors on the ring shuttle and match codes by letter. Check yield in the control room. Approach the asteroid only after the beam stops.',
   [[12,29,'tram','环线列车','Ring shuttle'],[40,9,'terminal','折射器 A','Refractor A'],[40,29,'terminal','折射器 B','Refractor B'],[40,49,'terminal','折射器 C','Refractor C'],[72,29,'core','激光控制室','Laser control'],[92,29,'exit','碎岩区','Asteroid']],
   [[0,1,4,5],[0,2,4],[0,3,4]]]
 ])
 add('qvx',[
  ['QV','机库与货运甲板','Hangar and cargo decks','dock',
   '核对站名为 QV Extraction。先在机库找 A 区通行卡，卡片不保证出现。B 区另列。分支仅表示任务关系，沿站内标识确认实际入口。',
   'Verify QV Extraction. Look in the hangar for the Deck A keycard, which may be absent. Deck B is separate. Branches show objectives. Follow local signs for access.',
   [[8,29,'in','入口 / 停机坪','Access pad'],[33,29,'room','机库区域','Hangar'],[58,11,'door','A 区通行卡','Deck A keycard'],[89,11,'room','货运甲板 A','Cargo Deck A'],[80,46,'room','货运甲板 B','Cargo Deck B']],
   [[0,1,2,3],[1,4]]]
 ])
 add('tsg',[
  ['T1','接近与外围','Approach and perimeter','orbit',
   '先核对 Tranquility 的防御目标，再沿任务标记找空间站外围中继器。中继器数量和开启顺序看本局提示。',
   'Check the Tranquility objective before moving to the marked station relays. Follow the current contract for relay count and order.',
   [[11,30,'in','集结点','Rally point'],[33,30,'room','宁静号','Tranquility'],[55,30,'relay','外围中继器','Power relays'],[84,10,'door','管道 A 入口','Gate A'],[84,29,'door','管道 B 入口','Gate B'],[84,48,'door','管道 C 入口','Gate C']],
   [[0,1,2,3],[2,4],[2,5]]],
  ['T2','管道与核心','Tunnels and core','core',
   '从开放的入口进入。冷却装置高度不同，沿任务标记逐个确认。核心解除防护后再处理核心，随后看外部停机坪电梯标记。',
   'Enter an open gate. Cooling units sit at different heights. Follow objective markers and wait for the core to unlock. Look for the exterior pad lift afterwards.',
   [[11,10,'door','管道 A 入口','Gate A'],[11,30,'door','管道 B 入口','Gate B'],[11,50,'door','管道 C 入口','Gate C'],[43,30,'power','冷却装置','Cooling units'],[69,30,'core','中央核心','Central core'],[90,30,'exit','外部停机坪','Outer pad']],
   [[0,3,4,5],[1,3],[2,3]]],
  ['T3','登站与撤离','Board and escort','dock',
   '外部停机坪乘梯到安保区，按目标解锁机库。核对 Gabe 的飞船离站，转入护送。地面和座舰任务请按当前阶段分工。',
   'Take the pad lift to Security and follow the hangar override. Check Gabe’s departure before the escort. Coordinate ship and landing teams by the active phase.',
   [[9,29,'lift','停机坪电梯','Pad lift'],[33,13,'room','安保区','Security'],[54,31,'terminal','机库解锁','Override'],[77,31,'room','机库区域','Hangar'],[92,48,'exit','护送撤离','Escort out']],
   [[0,1,2,3,4]]]
 ])
 add('nyx1',[
  ['01','聚落与公会大厅','Settlement and guild hall','twin',
   '到达聚落后按标识找公会大厅。职业合约看阵营页签，居民委托看本地公告。接取后按当前目标离开。不同聚落的入口位置有差异。',
   'Follow local signs to the hall. Select a faction tab for career work or the notice board for local jobs. Follow the active contract marker. Entrances differ by settlement.',
   [[11,28,'in','聚落中心','Settlement hub'],[34,28,'room','公会大厅','Guild hall'],[61,11,'terminal','职业合约板','Career board'],[61,45,'terminal','居民公告板','Notice board'],[89,28,'exit','合约地点','Contract site']],
   [[0,1,2,4],[1,3,4]]]
 ])
 Object.assign(exports,{plans,labels})
})(typeof module==='object'&&module.exports?module.exports:window.FieldTours={})
