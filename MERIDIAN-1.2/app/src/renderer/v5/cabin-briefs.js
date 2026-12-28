// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
// Independently drawn orientation diagrams. The integer coordinates are page
// positions, never in-game metres. A functional zone is not a surveyed wall.
// See SOURCES.md and docs/VEHICLES.md for per-model references and coverage.
const SLCabinBriefs=(()=>{
 const catalog=Object.create(null);
 const shell=Object.create(null);
 const shapes={
  ferry:[[0,54],[34,83],[73,118],[102,181],[144,213],[309,213],[353,201],[695,201],[745,217],[930,217],[958,206],[962,174],[994,165],[998,107],[960,87],[972,47],[1000,39]],
  dart:[[0,13],[104,33],[163,61],[387,83],[459,103],[549,101],[722,192],[783,202],[774,166],[709,108],[934,85],[969,56],[1000,51]],
  skiff:[[0,20],[72,42],[134,93],[308,109],[463,158],[717,157],[771,142],[858,142],[955,93],[977,69],[984,27],[1000,19]],
  patrol:[[0,14],[89,27],[277,69],[406,68],[470,106],[748,206],[802,206],[887,162],[972,152],[973,81],[945,59],[1000,32]],
  twin:[[0,62],[49,101],[254,118],[324,184],[439,201],[879,203],[962,152],[956,91],[742,77],[692,51],[986,31]],
  terrapin:[[0,31],[52,74],[225,102],[262,171],[382,190],[547,179],[593,163],[712,164],[814,184],[898,171],[901,134],[965,114],[1000,33]],
  pisces:[[0,17],[138,66],[281,93],[509,113],[624,167],[676,204],[889,180],[931,133],[863,103],[990,83],[1000,49]],
  aurora:[[0,32],[85,67],[216,83],[291,83],[327,110],[605,105],[717,123],[817,127],[837,95],[956,83],[988,61],[1000,15]],
  fighter:[[0,15],[106,42],[235,60],[354,100],[532,106],[685,181],[746,227],[813,226],[779,139],[887,127],[941,78],[1000,64]],
  hornet:[[0,19],[106,52],[244,75],[279,106],[407,120],[543,176],[580,214],[668,215],[722,168],[814,146],[871,115],[895,84],[957,68],[1000,41]],
  shield:[[0,15],[123,64],[174,98],[313,129],[396,165],[646,193],[789,219],[949,198],[979,159],[969,93],[910,61],[1000,29]],
  pod:[[0,19],[62,89],[223,134],[302,183],[469,179],[565,142],[738,174],[922,172],[1000,113],[972,62],[786,42]],
  car:[[0,65],[62,106],[107,135],[286,141],[330,121],[477,125],[629,113],[696,142],[912,130],[964,114],[1000,64]],
  rover:[[0,92],[75,151],[131,151],[174,186],[368,186],[411,160],[575,160],[613,196],[885,196],[928,171],[969,128],[1000,104]],
  bike:[[0,10],[187,49],[414,57],[564,71],[665,63],[738,95],[894,88],[905,51],[976,42],[1000,20]],
  walker:[[0,28],[135,84],[213,177],[318,204],[420,152],[504,124],[701,166],[842,176],[873,129],[895,82],[976,70],[1000,30]]
 };
 const A=(id,family,where,levels,note,first=0,kind='cabin')=>{
  for(const k of id.split(' ')){
   if(catalog[k])throw Error('Duplicate vehicle '+k);
   catalog[k]={ref:where,w:455,levels,kind,note,first};shell[k]=family
  }
 };
 const one=(id,family,where,spots,zh,en,kind='cabin')=>A(id,family,where,[[kind==='surface'?'车体导览/Vehicle':kind==='seat'?'座舱与出入/Seat access':'舱内导览/Cabin',spots]],[zh,en],0,kind);
 const corridor=(a,b,y=0,h=55)=>['pass',(a+b)/2,y,b-a,h];
 const pair=(kind,x,y,w,h)=>[1,-1].map(s=>[kind,x,y*s,...(w?[w,h]:[])]);
 // D01 is engineering. D02 port boarding, starboard freight.
 A('liberator','ferry','Liberator',[
  ['工程层/Engineering',[['eng',573,0,389,135],...pair('power',662,40),...pair('cool',460,40)]],
  ['车辆层/Garage',[corridor(90,913),['garage',515,0,691,161],['hold',519,-143,493,95],['ramp',97,0,115,130],['ramp',912,0,90,120],
   ['dock',460,190,96,37],['jump',257,132,150,78],['arms',393,132,107,75],['wc',478,115],['lift',633,150],['lift',832,-139]]],
  ['飞行层/Flight deck',[['upperPad',164,0,209,126],['upperPad',436,0,257,158],['upperPad',725,0,254,158],
   ['ready',466,152,224,80],['bridge',291,-147,157,88],['hab',443,-147,125,85],['turret',549,-151,56,56],['lift',633,150],['lift',832,-139]]]
 ],['D02 左舷对接，右舷货舱。前后坡道连通车辆舱。D03 左舷待命，右舷舰桥与炮塔。','D02 has port docking, starboard freight and two vehicle ramps. D03 has port ready room and starboard command.'],1);
 // Tilted artificial gravity. The flight axis and the landed vertical axis differ.
 A('hyun','shield','Hyun',[
  ['气闸层/Airlock',[['ramp',888,0,127,83],['lock',666,0,283,129],['locker',647,-99],['rack',589,99],['lift',440,0,71,77]]],
  ['工程层/Engineering',[['eng',572,0,388,164],['console',617,-114],['power',560,112],['lift',440,0,71,77]]],
  ['起居层/Habitation',[['hab',421,0,356,156],['bunk',491,-105,162,46],['mess',602,96,111,59],['wc',334,101,67,56],['lift',440,0,71,77]]],
  ['驾驶舱/Cockpit',[['pilot',202,0,165,69],['scan',337,-65],['lift',440,0,71,77]]]
 ],['升降梯连接气闸、工程、起居和驾驶舱。32 SCU 货架和四个独立矿袋在船外另一侧。','The lift runs from the airlock through engineering and habitation to the cockpit. A 32 SCU grid and four separate ore pods are outside, opposite the entrance.']);
 const origin=[corridor(180,756),['pilot',216,0,171,86],['ramp',394,97,85,64],['bunk',544,-65,171,53],['grid',699,0,124,104]];
 one('100i 125a','dart','100i',origin,'左侧坡道登舰，铺位与 2 SCU 货格位于驾驶席后方。','Board from the port ramp. Bunk and 2 SCU grid aft of the seat.');
 one('135c','dart','135c',[...origin,['hatch',903,0,79,77],['grid',805,0,73,105]],'后舱额外 4 SCU，连同舱内 2 SCU 共 6 SCU。','Rear 4 SCU hold plus the 2 SCU cabin grid.');
 for(const id of ['300i','315p','325a','350r']){
  const main=[corridor(183,713),['pilot',252,0,176,84],['boarding',403,95,76,55],['bunk',572,-65,181,62],['rack',675,68]];
  if(id!=='350r')main.push(['wc',751,0,82,99],['mess',541,76,116,53]);
  const fore=id==='300i'||id==='315p',tail=id!=='300i';
  const down=[];
  if(fore)down.push(['hold',413,0,271,130],['freight',413,0,122,96]);
  if(tail)down.push(['hold',668,0,187,117],['freight',668,0,97,85]);
  A(id,'patrol',id,[['主舱/Cabin',main],['腹部货舱/Lower hold',down]],[
   '左侧登舰梯进入主舱。腹部下放式货格'+(fore&&tail?'前 8、后 4':fore?'位于前部，8':'位于后部，4')+' SCU。',
   'Port boarding ladder. Drop-down storage '+(fore&&tail?'8 forward and 4 aft':fore?'8 forward':'4 aft')+' SCU.'])
 }
 const mk1=['auroramkicl','auroramkies','auroramkiln','auroramkilx','auroramkimr','auroramkise'];
 for(const k of mk1){
  const n=/cl|se/.test(k)?6:3;
  one(k,'aurora','Aurora_Mk_I_'+k.slice(-2).toUpperCase(),[
   corridor(146,567),['pilot',208,0,180,111],...pair('exit',394,85,78,42),['bunk',531,0,158,66],['external',769,0,218,98]],
   '左右舱门均可出入。休息铺在舱门后。外置货架 '+n+' SCU。','Access on both sides. Bunk behind the doors. External rack '+n+' SCU.')
 }
 A('auroramkii','aurora','Aurora_Mk_II',[
  ['驾驶与起居/Cabin',[corridor(236,683),['pilot',210,0,144,105],['exit',408,89,117,54],['console',362,-50],['locker',494,-67],['rack',622,-75],['bunk',591,26,177,62]]],
  ['腹部与尾段/Lower hull',[...pair('grid',506,48,186,78),['socket',812,0,187,101]]]
 ],['左舷单门，基础货格在腹部、左右各 1 SCU。尾段接口按实船选装。','Single port hatch. Two 1 SCU belly grids. Check the installed rear module separately.']);
 one('m80','patrol','M80',[['pilot',258,0,158,74],['ramp',519,0,258,73],['rack',368,-58],['locker',560,65],['bunk',606,-68,168,49],['freight',799,0,116,91]],
  '舱中地板向下展开成坡道，货梯另设在后方两台引擎之间，容量 2 SCU。','The floor opens as a boarding ramp. A separate 2 SCU cargo lift sits between the engines.');
 const terrapin=[corridor(225,817),['pilot',185,0,149,100],['ramp',394,122,113,88],['rack',422,-80]];
 one('terrapin','terrapin','Terrapin',[...terrapin,['scan',606,0,180,158],['eng',830,0,121,177]],'驾驶席后方为扫描位。医疗型在相应舱段安装医疗床。','Scanner behind the cockpit. The Medic replaces the scanning area with a ward.');
 one('terrapinmedic','terrapin','Terrapin_Medic',[...terrapin,['hospital2',601,0,221,106],['supply',759,-90,114,67],['locker',754,98]],'驾驶舱后部为单床医疗区。轻点 T2 医疗床查看再生覆盖。','One T2 bed aft of the cockpit. Tap the bed for regeneration coverage.');
 const pisces=[corridor(177,922),['pilot',196,0,136,91],['ramp',868,0,169,101]];
 one('c8pisces c8xpiscesexpedition','pisces','C8_Pisces',[...pisces,...pair('jump',379,76,74,53),...pair('grid',598,72,235,87)],
 '从机尾坡道进入，中间留出通道。左右货格各 2 SCU，折叠座位靠前。','Rear ramp. Two 2 SCU grids flank the aisle. Two jump seats forward.');
 one('c8rpisces','pisces','C8R_Pisces_Rescue',[...pisces,['hospital3',595,37,236,97],['supply',564,-80,151,57],['jump',369,-56,73,50],['locker',705,-72]],
 '尾坡道至医疗区，前方通驾驶舱。T3 床、补给与陪护座分开标注。','Rear ramp to treatment area. Cockpit forward. T3 bed, medical supply and attendant seat.');
 const guardian=[corridor(223,822),['pilot',318,0,169,106],['entry',219,0,67,89],['entry',794,0,112,99],['rack',699,72]];
 one('guardian guardianqi','twin','Guardian',[...guardian,['bunk',503,-63,145,62],['mess',472,65,102,49],['wc',596,65,75,66],['eng',673,-63,117,63]],
 '前升降装置直达座舱，后电梯通生活区。休息铺兼作逃生舱。','Forward access to the pilot seat. Aft lift to the cabin. The bunk doubles as an escape pod.');
 one('guardianmx','twin','Guardian_MX',[...guardian,['eng',575,-65,225,71],['console',521,74],['locker',622,74]],
 'MX 将生活区改成设备通道。后电梯进工程区，前方直达座舱。','MX has a component corridor in place of living quarters. Rear lift for service access, front for cockpit.');
 const utility=[corridor(205,745),['pilot',205,0,144,84],['bunk',514,-82,152,59],['wc',707,-72,82,66],['mess',638,81,147,55]];
 one('prospector','skiff','Prospector',[...utility,['boarding',351,79,67,75],['orePod',519,-150,155,47],['orePod',519,153,153,57]],
 '驾驶位后是起居区。两舷可拆矿袋单独标出，不计为普通货格。','Living area aft of flight controls. The side ore bags are not general freight grids.');
 one('herald','skiff','Herald',[...utility,['boarding',367,-91,93,66],['dataDesk',453,74,111,70],['eng',829,0,115,181]],
 '从登舰梯进入，数据席与驾驶位分列。只标识设备位置。','Board by ladder. Data station and pilot seat identified separately.');
 one('mantis','patrol','Mantis',[corridor(219,725),['pilot',232,0,177,96],['bunk',505,-60,179,48],['wc',501,66,99,54],['entry',611,0,100,85],['qed',789,0,141,179]],
 '从下方电梯登舰，往前经过起居区到驾驶舱。量子限制装置在后段。','Board from below. Go forward past the cabin to the cockpit. QED in the rear section.');
 one('meteor','patrol','Meteor',[...utility,['entry',361,0,84,88],['eng',815,0,118,172],['locker',478,65]],
 '电梯登舰，舱内可接触设备。后舱设休息铺、盥洗室与小厨房。','Lift access. Internal component access, bunk, head and kitchenette.');
 one('mustangbeta','fighter','Mustang_Beta',[...utility,['boarding',127,0,53,50],['pass',309,0,42,78]],
 '走前梯，在驾驶位选择进入后舱。后方为独立生活区。','Use the front ladder, then enter the rear living area from the pilot seat.');
 one('salvation','skiff','Salvation',[['pilot',201,0,188,92],['exit',345,0,82,102],['output',499,0,141,159],['grid',710,0,239,157],['hatch',873,0,68,136]],
 '打捞物在机尾出料。后部格位共 6 SCU，卸货从外侧操作。','Salvage feeds to the rear. Access the 6 SCU cargo bed externally.');
 one('golem','twin','Golem',[['pilot',279,0,163,115],['canopy',164,0],['mining',389,0],...pair('orePod',672,83,331,134)],
 '座舱后部两只可拆矿袋，各 16 SCU。无贯通货舱。','Two removable 16 SCU ore bags aft of the pilot. No pass-through hold.');
 one('golemox','twin','Golem_OX',[['pilot',236,0,145,106],['canopy',113,0],['tow',344,0],['external',656,0,422,218]],
 'OX 以 64 SCU 外部货格取代矿袋。牵引作业在座舱完成。','The OX carries a 64 SCU external grid instead of ore bags. Tractor controls in cockpit.');
 const reliant=[corridor(183,953),['pilot',186,0,136,141],['ramp',864,0,114,116]];
 one('reliantkore','twin','Reliant_Kore',[...reliant,...pair('grid',582,72,334,80),['tow',317,-69]],
 '水平停放时从尾坡道登舰，左右货格各 3 SCU。','Landed horizontal. Enter via the aft ramp between the two 3 SCU grids.');
 for(const label of ['Tana','Mako','Sen']){
  const extra=label==='Tana'?['grid','货格','grid']:label==='Mako'?['record','采访台','reporting desk']:['science','科研台','lab station'];
  one('reliant'+label.toLowerCase(),'twin','Reliant_'+label,[...reliant,['bunks',506,-73,205,91],[extra[0],545,73,191,88],['wc',696,-66,81,87]],
  '水平停放，从尾坡道进入。中段设上下铺和'+extra[1]+'。','Board from the rear when landed horizontal. Bunks and '+extra[2]+' amidships.')
 }
 const pod=[['seat',203,0,152,123],['canopy',100,0]];
 one('mpuv','skiff','MPUV',[...pod,['external',659,0,466,165],...pair('tow',440,118)],
 '牵引配置，座舱与 16 SCU 挂载区分离。载人与货舱配置可通过型号另选。','Tractor configuration. Separate pilot compartment and 16 SCU external grid. Select the other pod configurations by name.');
 one('mpuvcargo','skiff','MPUV',[...pod,['grid',640,0,354,139],...pair('hatch',649,92,145,40),['aft',846,0,48,105]],
 '货运模块，独立货箱、两侧与尾部舱门。','Cargo configuration. Separate freight pod, side and rear doors.');
 one('mpuvpersonnel','skiff','MPUV',[...pod,corridor(397,868),...pair('jump',571,85,293,74),['ramp',823,0,132,103]],
 '载人模块从尾坡道出入，座舱独立。','Passenger pod. Board via the aft ramp. Separate cockpit.');
 // Small craft. Unverified side of access is intentionally not given.
 const seat=(id,shape='fighter',door='canopy',seatX=370,extra=[],wiki='',desc)=>one(id,shape,wiki,
   [['seat',seatX,0,131,99],[door,seatX-128,0,66,62],...extra],
   ...(desc||['座舱和出入方式示意。点击武备可核对挂点。','Seat and boarding overview. Open Guns for mount positions.']),'seat');
 seat('pitbull','pod','canopy',406,[],'Pitbull');
 seat('marauder','patrol','boarding',372,[],'Marauder',['阶梯通向单座驾驶舱。','Stair access to single cockpit.']);
 seat('stinger','shield','ramp',334,[],'Stinger');
 catalog.stinger.levels[0][1][1]=['ramp',657,0,211,87];
 catalog.stinger.note=['从后部斜坡进入腹舱，向前抵达驾驶席。','Board from the rear ramp into the belly and continue forward to the pilot.'];
 seat('f7chornetmki f7chornetmkii','hornet','boarding',308,[['grid',551,0,138,102]],'F7C_Hornet_Mk_II',['中段只标原厂货箱。更换炮塔或任务模块后请以实装为准。','Centre box shown in cargo fit. Check the fitted turret or mission module.']);
 seat('f7ahornetmki f7chornetwildfiremki f7cshornetghostmki f7crhornettrackermki f7ahornetmkii f7crhornettrackermkii f7cshornetghostmkii','hornet','boarding',341);
 seat('f7cmsuperhornetheartseekermki','hornet','boarding',277,[['crewSeat',439,0,115,102]],'F7C-M_Hornet_Heartseeker_Mk_I',['后席为第二乘员。出厂背部装单门 M6A。','Second seat aft. One M6A in the factory dorsal mount.']);
 seat('f7cmsuperhornetmki f7cmsuperhornetmkii','hornet','boarding',277,[['station',439,0,115,102]],'F7C-M_Super_Hornet_Mk_II',['前驾驶席与后炮控席分列。','Pilot forward, second crew seat behind.']);
 seat('mustangalpha mustangalphavindicator','fighter','boarding',234,[['freight',632,0,249,144]],'Mustang_Alpha',['机腹下放式货箱。座舱、货箱分开出入。','Belly drop box. Cargo accessed separately from pilot seat.']);
 seat('hawk','fighter','canopy',293,[['cell',794,0,157,71]],'Hawk',['尾部拘留舱为设计位置。','Rear containment pod shown for orientation.']);
 seat('gladiator hurricane','hornet','boarding',268,[['turret',493,0,116,116]]);
 seat('scorpius','fighter','canopy',288,[['station',455,0,110,96]],'Scorpius');
 seat('scorpiusantares','fighter','canopy',288,[['electronic',455,0,110,96]],'Scorpius_Antares',['后席操作电子战设备，区别于标准型遥控炮位。','Rear seat for electronic warfare on this variant.']);
 one('85x','dart','85X',[...pair('seat',407,53,137,81),['canopy',277,0,73,71]],'并列双座，从舱盖进入。','Side-by-side seats. Canopy access.','seat');
 seat('m50 razor razorex razorlx p52merlin p72archimedes p72archimedesemerald','dart','boarding',433);
 seat('gladius gladiusvaliant gladiuspirateedition arrow l21wolf l22alphawolf skylark s65stingray','fighter','boarding',308);
 seat('sabre sabrecomet sabreraven sabrefirebird sabreperegrine sabreravenex eclipse','shield','boarding',275);
 seat('scythe glaive blade talon talonshrike','shield','canopy',381);
 seat('f8clightning f8clightningexecutiveedition m60','patrol','canopy',311);
 seat('fury furymx furylx khartual santokyai basher','pod','canopy',440);
 seat('aresinferno aresion mustanggamma mustangdelta mustangomega buccaneer','fighter','canopy',250);
 const vehicle=(id,kind,wiki,loc,z='车辆功能位置示意。',e='Vehicle stations and equipment.')=>one(id,kind,wiki,loc,z,e,'surface');
 const cabin=[['driveSeat',201,0,151,86]];
 const cab2=[...pair('driveSeat',201,64,136,92)];
 const later=[...pair('exit',389,139,112,41)];
 vehicle('hm6auxilia','rover','Anvil_Auxilia',[...cabin,...later,corridor(267,727),['craft',514,-86,156,78],['grid',475,78,152,78],['hospital2',775,-33,208,109],['jump',747,83,89,67]],
 '两侧车门通向制造与储物区，后部为 T2 床和陪护座。','Side doors, fabrication and storage amidships. T2 bed and attendant seat in the rear.');
 vehicle('ursamedivac','rover','Ursa_Medivac',[...cab2,corridor(342,902),['hospital3',630,34,241,102],['supply',589,-79,151,59],['ramp',885,0,101,133],['exit',367,149,78,48]],
 '后坡道进入单床救治区，前方为驾驶区。','Rear ramp, single T3 bed and forward driving positions.');
 vehicle('ursa ursafortuna','rover','Ursa',[...cab2,corridor(301,892),['grid',622,0,312,159],['ramp',884,0,104,132],['exit',367,149,78,48],...pair('jump',556,123,151,65)]);
 vehicle('lynx','rover','Lynx',[...cab2,corridor(301,885),['lounge',618,0,296,206],['ramp',880,0,107,135],['exit',375,148,83,44]]);
 vehicle('hm6spartan','rover','Spartan',[...cabin,...later,corridor(291,900),...pair('jump',632,79,352,78),['ramp',890,0,87,145]]);
 vehicle('hm6centurion','rover','Centurion',[...cabin,...later,['station',674,0,152,117]],'后席控制防空炮，驾驶位与炮位分开。','Rear gunner operates the AA turret separately from the driver.');
 vehicle('hm6ballista','rover','Ballista',[...cabin,...later,['station',582,0,111,121],['missile',791,0,221,197]]);
 vehicle('nova','rover','Nova',[...cabin,['turret',504,0,141,141],['rear',753,0,171,140],['ramp',910,0,96,116]]);
 vehicle('storm','car','Storm',[...cabin,['turret',637,0,159,159]]);
 vehicle('stormaa','car','Storm_AA',[...cabin,['missile',647,0,193,137]]);
 vehicle('mtc','car','MTC',[...cabin,['jump',452,60,126,72],['grid',751,0,185,120],['locker',547,-69]],'后方可放 4 个 0.125 SCU 小箱。','Rear stowage for four 0.125 SCU containers.');
 vehicle('mdc','car','MDC',[...cabin,['jump',441,53,123,69],['pdc',663,-48,95,95],['grid',808,41,122,84]],'尾部设点防御炮位与两个小箱位。','Rear point defence and two small box slots.');
 vehicle('mfc','car','MFC',[...cabin,['craft',642,0,245,128]],'后部为移动制造区。容量待核对。','Fabrication at the rear. Grid capacity pending confirmation.');
 vehicle('raptor','car','R.A.P.T.O.R.',[...cabin,['hopper',693,0,297,168]],'后部为回收箱，与鹈鹕的货格配置分开。','Rear collection bin shown separately from the PELICAN cargo fit.');
 vehicle('pelican','car','PELICAN',[...cabin,['grid',691,0,303,149]],'车尾 2 SCU 货台。','2 SCU cargo platform at the rear.');
 vehicle('utv','car','UTV',[...cab2,['grid',734,0,200,111]],'后货格可放 1 SCU 箱。','1 SCU grid at the rear.');
 vehicle('cyclone','car','Cyclone',[...cab2,['grid',682,0,231,166]]);
 vehicle('cycloneaa','car','Cyclone_AA',[...cab2,['missile',682,0,188,141]]);
 vehicle('cyclonern','car','Cyclone_RN',[...cab2,['scan',659,0,156,118]]);
 vehicle('cyclonetr','car','Cyclone_TR',[...cab2,['turret',642,0,157,142]]);
 vehicle('cyclonemt','car','Cyclone_MT',[...cab2,['turret',590,0,136,139],['missile',781,0,130,127]]);
 vehicle('cyclonerc','car','Cyclone_RC',[...cab2,['engineBay',745,0,173,121]]);
 vehicle('ptv','car','PTV',[...pair('driveSeat',441,69,164,98)]);
 vehicle('stv','car','STV',[...cab2,...pair('locker',740,69,113,90)]);
 vehicle('csvsm','car','CSV-SM',[...cabin,['grid',682,0,333,178]]);
 vehicle('mule','car','Mule',[['fork',112,0,132,93],['driveSeat',409,0,143,112],['hold',738,0,205,153]]);
 vehicle('roc','car','ROC',[...cabin,['mining',412,0,93,66],['orePod',719,0,173,133],['hatch',887,0,97,121]]);
 vehicle('rocds','rover','ROC-DS',[...cabin,['operator',539,-131,155,97],['orePod',729,0,161,136],['hatch',905,0,92,125]]);
 vehicle('atls','walker','ATLS',[['driveSeat',498,0,135,116],['tow',362,-149,140,76]]);
 vehicle('atlsgeo','walker','ATLS_GEO',[['driveSeat',498,0,135,116],['mining',362,-149,140,76]]);
 vehicle('atlsiktiakuma','walker','ATLS_IKTI_Akuma',[['driveSeat',498,0,135,116],...pair('weapon',380,135,143,67)]);
 vehicle('dragonflyblack dragonflyyellowjacket','bike','Dragonfly',[['driver',421,0,116,72],['pillion',636,0,113,81]]);
 vehicle('nox noxkue','bike','Nox',[['driver',471,0,157,76]]);
 vehicle('x1 x1force x1velocity','bike','X1',[['driver',536,0,153,87]]);
 vehicle('hoverquad','bike','HoverQuad',[['driver',481,0,181,83]]);
 vehicle('pulse pulselx','bike','Pulse',[['driver',494,0,157,81]]);
 const equivalents={argomolecarbonedition:'mole',argomoletalusedition:'mole',carrackwc8x:'carrack',carrackexpeditionwc8x:'carrackexpedition'};
 const moreTerms={
  jump:'折叠席/Jump seat/base/hab/57',boarding:'登舰梯/Boarding/exit/ladder/90',socket:'模块接口/Module dock/mech/engine/74',
  qed:'量子限制器/QED/mech/engine/77',output:'出料口/Output/bay/cargo/83',orePod:'矿袋/Ore bin/bay/cargo/85',mining:'矿臂/Mining arm/mech/engine/74',
  bunks:'上下铺/Bunks/bed/hab/81',dataDesk:'数据席/Data station/base/chamber/79',science:'科研台/Lab/base/chamber/78',
  record:'采访台/Media desk/base/chamber/79',electronic:'电子战席/EW seat/mech/control/80',cell:'拘留舱/Cell/arm/chamber/73',
  crewSeat:'后席/Aft seat/base/hab/90',driver:'驾驶位/Rider/helm/helm/98',pillion:'乘客位/Pillion/base/hab/81',driveSeat:'驾乘位/Cab/helm/helm/97',pdc:'点防御/PDC/amber/control/80',
  operator:'操作席/Operator/base/control/88',engineBay:'动力区/Engine/mech/engine/73',fork:'货叉/Forks/bay/cargo/76',hopper:'回收箱/Hopper/bay/cargo/85',weapon:'武器/Armament/amber/control/84'
 };
 return {catalog,shell,shapes,moreTerms,equivalents}
})();
if(typeof module!=='undefined')module.exports=SLCabinBriefs;
