// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
// Star Latitude — wayfinding index. Labels are destinations, not traced game geometry.
// Columns denote fore / midships / aft only on decks explicitly marked axial.
// Other diagrams group by function. See SOURCES.md for sources and version limits.
const DeckIndex=(()=>{
 const rows=typeof FlightRoster!=='undefined'?FlightRoster:require('./flight-roster.js');
 const clean=s=>String(s||'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'');
 const byId=new Map(rows.map(s=>[s.id,s])),lookup=new Map(),classes=new Map();
 function index(n,s){const key=clean(n);if(key)lookup.set(key,lookup.has(key)&&lookup.get(key)!==s?null:s)}
 for(const s of rows){
  for(const n of [s.id,s.name,s.zh,...(s.aliases||[])]){index(n,s);index(s.code+n,s)}
  for(const n of s.classes||[])classes.set(clean(n),s)
 }
 function identify(x){
  if(!x)return null;
  if(typeof x==='string')return byId.get(x)||classes.get(clean(x))||lookup.get(clean(x))||null;
  for(const n of [x.className,x.class_name,x.nameEn,x.name,x.nameZh]){
   const k=clean(n);if(!k)continue;
   const hit=classes.get(k)||lookup.get(k)||lookup.get(clean(x.makerKey)+k);if(hit)return hit
  }
  return null
 }
 // These classes share one saved loadout and layout, but carry different in-game labels.
 function classLabel(x,row){
  const alt=row?.classLabel
  if(!alt||!x)return null
  const cls=clean(x.className||x.class_name)
  if(cls)return cls===clean(alt.cls)?alt:null
  const fields=typeof x==='string'?[x]:[x.nameEn,x.name,x.nameZh]
  return fields.some(n=>n&&(clean(n)===clean(alt.name)||clean(n)===clean(alt.zh)||clean(n)===clean(alt.cls)))?alt:null
 }
 const keys={
  aftGrid:['机库货格','Hangar grid','cargo'],bridge:['舰桥','Bridge','helm'],pilot:['驾驶舱','Cockpit','helm'],seat:['驾驶席','Pilot seat','helm'],crew2:['副驾驶','Co-pilot','helm'],cabin:['客舱','Cabin','hab'],captain:['船长室','Captain’s cabin','captain'],crew:['船员舱','Crew quarters','bunk'],bunk:['卧铺','Bunk','bunk'],mess:['食堂','Mess hall','mess'],galley:['厨房','Galley','mess'],lounge:['休息区','Lounge','hab'],guest:['客房','Guest suites','bunk'],brief:['简报室','Briefing','hab'],engineering:['工程舱','Engineering','engine'],power:['动力室','Power plant','engine'],module:['可换模块','Module bay','module'],craft:['制造台','Fabrication','tool'],component:['组件舱','Components','engine'],workshop:['维修工坊','Workshop','tool'],medical:['医疗区','Med bay','med'],pods:['逃生舱','Escape pods','escape'],lockers:['装备柜','Lockers','hab'],armory:['军械库','Armory','arm'],jump:['空降座椅','Jump seats','seat'],control:['炮控席','Turret control','control'],turret:['有人炮塔','Manned turret','gun'],gunner:['炮手席','Gunner seat','gun'],remote:['遥控炮塔','Remote turret','remote'],guns:['炮塔区','Turret bay','gun'],torp:['鱼雷舱','Torpedoes','arm'],bomb:['炸弹舱','Bomb bay','arm'],brig:['拘留舱','Holding cells','arm'],grid:['货舱','Cargo hold','cargo'],cargo:['货格','Cargo grid','cargo'],box:['货箱','Cargo pod','cargo'],outside:['外挂货架','External cargo','cargo'],loading:['装卸口','Cargo access','loading'],loadlift:['货梯','Freight lift','loading'],roof:['顶部货舱门','Cargo roof','loading'],garage:['车库','Garage','garage'],vehicle:['载具舱','Vehicle bay','garage'],repair:['车辆维修区','Vehicle service','tool'],hangar:['机库','Hangar','hangar'],pad:['飞行甲板','Flight deck','hangar'],baydoor:['机库门','Hangar door','loading'],snub:['子机泊位','Snub berth','hangar'],craftpad:['小型机库','Snub hangar','hangar'],lift:['内部电梯','Internal lift','lift'],stairs:['楼梯','Stairs','lift'],ladder:['内梯','Ladder','lift'],hatch:['登舰口','Boarding','hatch'],canopy:['座舱盖','Canopy','hatch'],entry:['舱门','Entry door','hatch'],airlock:['气闸','Airlock','airlock'],ramp:['坡道','Ramp','ramp'],rear:['后坡道','Aft ramp','ramp'],front:['前坡道','Bow ramp','ramp'],dock:['对接口','Docking port','dock'],outer:['外部电梯','Entry lift','outer'],ladderOut:['登舰梯','Entry ladder','hatch'],sides:['侧舱门','Side doors','hatch'],lab:['实验室','Lab','tool'],scan:['扫描席','Scanner','tool'],mining:['采矿席','Mining','tool'],salvage:['打捞席','Salvage','tool'],processing:['处理区','Processing','tool'],drones:['无人机区','Drones','tool'],tow:['牵引位','Tractor','tool'],command:['指挥舱','Command pod','helm'],op:['操作室','Operations','helm'],hab:['生活区','Habitation','hab'],map:['制图室','Cartography','tool'],trucks:['车辆舱','Vehicle hold','garage'],doors:['货舱门','Cargo doors','loading'],exit:['车门','Cab door','hatch'],bay:['任务舱','Mission bay','module'],pilotLift:['驾驶舱电梯','Pilot lift','outer'],nose:['前部舱门','Bow door','hatch'],airSide:['侧气闸','Side airlock','airlock'],gunTop:['背部炮塔','Dorsal turret','gun'],gunLower:['腹部炮塔','Ventral turret','gun'],seatTop:['上炮塔席','Dorsal gunner','gun'],gunSide:['侧炮塔','Side turret','gun'],gRear:['尾炮塔','Aft turret','gun'],sRamp:['侧坡道','Side ramp','ramp'],rearLift:['后电梯','Aft lift','outer'],midLift:['中部电梯','Main lift','lift']
 };
 const exits=new Set(['dock','ramp','outer','hatch','airlock','escape']);
 const plans={}, medical={};
 const slot=(title,parts,kind='group')=>{
  const [zh,en]=title.split('/');return {zh,en,kind,columns:parts.split('|').map(c=>c.split(' ').filter(Boolean))};
 };
 const axis=(title,parts)=>slot(title,parts,'axis');
 const help=(title,parts)=>slot(title,parts,'group');
 const guide=(ids,decks,wiki,options={})=>{
  for(const id of ids.split(' ')){
   if(plans[id]||!byId.has(id))throw Error('Check layout for '+id);
   plans[id]={decks,wiki,...options};
  }
 };
 const add=(k,z,e,t)=>{keys[k]=[z,e,t]};
 add('medPort','左医疗舱','Port bay','med');add('medStar','右医疗舱','Starboard bay','med');
 add('m1','一级医疗区','Critical care','med');add('m2','二级医疗区','Surgical care','med');add('m3','三级医疗区','Treatment','med');
 add('tender','小艇舱','MPUV bay','hangar');add('cross','连廊','Crossway','lift');
 add('leftDock','左舷对接口','Port dock','dock');add('rightDock','右舷对接口','Starboard dock','dock');
 add('frontDoor','前机库门','Bow hangar','loading');add('aftDoor','后机库门','Aft hangar','loading');
 add('vehicleDoor','车库门','Garage door','loading');add('snubHatch','子机接口','Snub port','dock');
 add('bike','摩托车舱','Bike bay','garage');add('bridgeLift','舰桥电梯','Bridge lift','lift');
 add('salvageHead','打捞臂','Salvage arm','tool');add('miningHead','矿臂','Mining arm','tool');
 add('bridgeLower','下舰桥','Lower bridge','helm');add('bridgeUpper','上舰桥','Upper bridge','helm');
 add('medLift','医疗升降台','Medical lift','loading');add('operation','操作舰桥','Ops bridge','helm');
 add('airRear','后气闸','Aft airlock','airlock');add('dockRear','后对接口','Aft dock','dock');
 const medicalPlan=(ids,beds)=>ids.split(' ').forEach(k=>medical[k]=beds);
 medicalPlan('galaxy',[[1,2],[2,3],[3,3]]);
 medicalPlan('apollotriage apollomedivac','modular');
 medicalPlan('idrism idrisp',[[2,1],[3,4]]);
 medicalPlan('polaris',[[2,4]]);
 medicalPlan('890jump carrack carrackwc8x carrackexpeditionwc8x carrackexpedition terrapinmedic hm6auxilia',[[2,1]]);
 medicalPlan('starlancertac cutlassred',[[3,2]]);
 medicalPlan('clipper c8rpisces ursamedivac',[[3,1]]);
 // Only exact equipped class variants can select a kit automatically. A plain hull never implies a module.
 guide('galaxy',[
  axis('上层甲板/Upper deck','bridge outer dock|crew captain galley|lift'),
  axis('下层甲板/Lower deck','component engineering control|module|hangar grid baydoor')
 ],'RSI_Galaxy',{module:'galaxy',wide:true,paths:[['module','hangar']],note:['中央模块与尾部机库相通。左、右舷整备室位于机库两边。','A door connects the central module to the aft hangar. Ready rooms flank the hangar.']});
 guide('apollotriage apollomedivac',[
  axis('医疗甲板/Medical deck','pilot hab outer|medPort medStar|airRear dockRear rear')
 ],'Apollo_Triage',{module:'apollo',paths:[['airRear','rear'],['airRear','dockRear'],['hab','outer']],note:['后气闸兼作伸缩对接口。前电梯通向驾驶与生活区。','The aft airlock doubles as a docking collar. The forward lift serves the cockpit and habs.']});
 for(const id of ['idrisp','idrism'])guide(id,[
  help('舰桥/Bridge','bridge|control|airlock'),
  help('炮位与军官舱/Stations & quarters','turret|captain|gunner'),
  axis('主甲板/Main deck','medical pods|leftDock rightDock crew mess|grid loadlift'),
  help('工程层/Engineering','engineering|power|control'),
  axis('飞行甲板/Flight deck','frontDoor|hangar loadlift|aftDoor'),
  help('下层小艇舱/Lower tender bay','tender|snubHatch|gunLower')
 ],id==='idrisp'?'Idris-P':'Idris-M',{wide:true,open:2,paths:[['hangar','frontDoor'],['hangar','aftDoor'],['grid','loadlift']],note:[(id==='idrisp'?'P 型主甲板两处货舱。':'M 型主甲板尾部设货舱。')+'医疗区在主甲板前部。两侧对接口供太空出入。',(id==='idrisp'?'Two main-deck holds. ':'One aft main-deck hold. ')+'Med bay forward. Docking ports on both sides.']});
 guide('polaris',[
  axis('舰桥层/Bridge deck','bridge|crew mess captain|medical'),
  help('机库层/Hangar deck','hangar baydoor|loadlift|lift'),
  help('货运与鱼雷/Cargo & torpedoes','torp|grid sRamp|loadlift'),
  help('出入与炮位/Access & weapons','outer dock|gunLower gunSide|gunTop remote')
 ],'Polaris',{wide:true,paths:[['grid','sRamp'],['grid','loadlift']],note:['货舱有两部通往机库的货梯。请区分有人炮塔、遥控位和自动近防。','Two freight lifts link the hold to the hangar. Turret mounts and control seats are listed separately.']});
 guide('890jump',[help('舰桥与上层/Bridge & upper decks','bridge|lounge|guest'),help('主甲板/Main deck','hangar|lounge guest|lift'),help('下层甲板/Orlop deck','medical|crew mess|lift'),help('出入与服务/Access & service','garage loadlift|dock outer|engineering')],'890_Jump',{wide:true,open:2});
 guide('carrack carrackwc8x carrackexpedition carrackexpeditionwc8x',[
  help('制图层/Cartography','map|lift|airlock'),
  axis('技术层/Technical','bridgeUpper|hangar workshop|drones'),
  axis('居住层/Habitation','bridgeLower|medical crew|mess captain'),
  axis('下层甲板/Sub deck','front garage|box|engineering')
 ],'Carrack',{wide:true,open:2,paths:[['garage','front']]});
 guide('terrapinmedic',[axis('医疗舱/Medical cabin','pilot|medical|sRamp')],'Terrapin_Medic');
 guide('starlancertac',[help('上层甲板/Upper deck','pilot|craftpad|crew mess'),help('下层甲板/Lower deck','medical|jump gunSide|vehicle rear')],'Starlancer_TAC',{open:1,paths:[['vehicle','rear']]});
 guide('cutlassred',[axis('主舱/Main cabin','pilot bunk|medical airSide|grid rear')],'Cutlass_Red',{paths:[['medical','airSide'],['grid','rear']]});
 guide('clipper',[help('驾驶与生活/Flight & habs','pilot|bunk|galley'),help('医疗与制造/Medical & workshop','medical|craft|lift'),help('装卸区/Loading','grid|loadlift|rear')],'Clipper',{open:1});
 guide('c8rpisces',[axis('医疗舱/Medical cabin','pilot|medical|rear')],'C8R_Pisces_Rescue',{paths:[['medical','rear']]});
 guide('hm6auxilia',[help('医疗车/Medical vehicle','pilot|medical|remote')],'HM6_Auxilia');
 guide('ursamedivac',[axis('医疗车舱/Medical rover','pilot|medical|rear')],'Ursa_Medivac',{paths:[['medical','rear']]});
 guide('ironcladassault',[
  help('指挥与作战/Command & combat','command|operation control|turret'),
  help('上层通道/Upper access','armory jump|crew mess|dock'),
  axis('车辆甲板/Vehicle deck','front|vehicle|garage repair')
 ],'Ironclad_Assault',{wide:true,open:2,paths:[['vehicle','front']],note:['从舰艏重型坡道上下车。车库与维修区在载具舱后部，军械库跨在前坡道上方。','Vehicles use the heavy bow ramp. Garage and service area aft. Armory over the ramp.']});
 guide('ironclad',[help('操作与乘员/Operations & crew','command|operation control|crew mess'),help('货运甲板/Cargo deck','ramp|grid roof|tow')],'Ironclad',{wide:true,open:1,paths:[['grid','ramp'],['grid','roof']]});
 // Named floors where published; otherwise grouped destinations. A side elevation is not implied.
 guide('auroramkies auroramkilx auroramkimr auroramkicl auroramkiln auroramkise',[axis('驾驶与卧铺/Flight & bunk','pilot|sides|bunk'),help('外部货架/External cargo','outside')],'Aurora_ES');
 guide('auroramkii',[help('主舱/Main cabin','pilot|bunk|hatch')],'Aurora_Mk_II');
 guide('constellationmkivandromeda constellationmkivaquila',[axis('主甲板/Main deck','bridge outer|crew lift|grid snubHatch'),help('作业与出入/Operations','gunTop|loadlift|dock')],'Constellation_Andromeda',{paths:[['grid','lift']]});
 guide('constellationmkivtaurus',[axis('货运主甲板/Cargo deck','bridge outer|crew|grid loadlift'),help('炮位与装卸/Hardpoints','gunTop|tow|dock')],'Constellation_Taurus',{paths:[['grid','loadlift']]});
 guide('constellationmkivphoenix',[axis('主甲板/Main deck','bridge outer|lounge guest|snubHatch'),help('货舱/Hold','grid|loadlift')],'Constellation_Phoenix',{paths:[['grid','loadlift']]});
 guide('constellationmkvcentaurus',[help('驾驶与生活/Flight & habitation','bridge|crew|mess'),help('作业与出入/Work & access','grid|loading|hatch')],'Constellation_Centaurus');
 guide('mantis',[help('主舱/Main cabin','pilot|bunk|outer')],'Mantis');
 guide('perseus',[help('主甲板/Main deck','bridge|crew mess|engineering'),help('炮甲板/Gun deck','gunTop|gunLower|control'),help('载具与出入/Vehicle & access','vehicle|loadlift|outer')],'Perseus');
 guide('zeusmkiies zeusmkiicl',[axis('主甲板/Main deck','pilot ladderOut|crew galley|grid rear airlock')],'Zeus_Mk_II_ES',{paths:[['grid','rear']]});
 guide('meteor',[help('主舱/Main cabin','pilot|bunk|hatch')],'Meteor');
 guide('salvation',[help('打捞作业/Salvage','pilot|salvage|hatch')],'Salvation');
 guide('hermes',[axis('主甲板/Main deck','pilot|crew galley|grid loadlift')],'Hermes',{paths:[['grid','loadlift']]});
 guide('100i 125a 135c',[help('主舱/Main cabin','pilot|bunk|entry')],'100i');
 guide('300i 315p 325a 350r',[help('主舱/Main cabin','pilot|bunk|ladderOut'),help('机腹货运/Ventral cargo','grid|loadlift')],'300i');
 guide('400i',[axis('上层甲板/Upper deck','bridge|crew captain|lounge'),axis('下层甲板/Lower deck','bike|stairs ramp|grid loadlift')],'400i',{paths:[['grid','loadlift']]});
 for(const [key,exp] of [['600iexplorer',true],['600itouring',false]])
  guide(key,[help('上层甲板/Upper deck','bridge|captain|lounge'),help('中央区/Central area',exp?'map|vehicle|loadlift':'guest|lounge|lift'),help('下层与出入/Lower & access','crew|engineering|outer')],exp?'600i_Explorer':'600i_Touring');
 guide('m80',[help('主舱/Main cabin','pilot|bunk|ramp')],'M80');
 guide('terrapin',[help('主舱/Main cabin','pilot|scan|sRamp')],'Terrapin');
 guide('valkyrie valkyrieliberatoredition',[help('上层甲板/Upper deck','pilot|crew|gunner'),help('空降与车辆/Drop & vehicles','jump|vehicle sides|rear')],'Valkyrie',{paths:[['vehicle','rear'],['jump','sides']]});
 guide('c8pisces c8xpiscesexpedition',[axis('主舱/Main cabin','pilot|jump cargo|rear')],'C8_Pisces',{paths:[['cargo','rear']]});
 guide('liberator',[help('飞行甲板/Flight deck','pad|snub'),help('02 甲板/Deck 02','leftDock|vehicle hangar|rear'),help('生活与操作/Operations & crew','bridge|crew|grid')],'Liberator',{wide:true,paths:[['vehicle','rear']]});
 guide('paladin',[help('火力与操控/Weapons & flight','pilot|gunner|control'),help('生活与出入/Habs & access','crew|hab|hatch')],'Paladin');
 guide('asgard',[help('操作与乘员/Operations & crew','pilot|gunner|crew'),help('车辆甲板/Vehicle deck','jump|vehicle grid|rear')],'Asgard',{paths:[['vehicle','rear']]});
 guide('freelancer freelancerdur freelancermax freelancermis',[axis('主甲板/Main deck','pilot crew ladderOut|airlock|grid turret rear')],'Freelancer',{paths:[['grid','rear']]});
 guide('starfarer starfarergemini',[help('操控层/Bridge & crew','bridge|crew mess|captain'),help('工程通道/Engineering','engineering|cross|airlock'),help('货运层/Cargo deck','grid|lift|rear')],'Starfarer',{paths:[['grid','rear']]});
 guide('hulla hullb hullc',[help('乘员舱/Crew section','pilot|hab|hatch'),help('货运机构/Cargo spindle','outside|loading')],'Hull_A');
 guide('reliantkore',[axis('主舱/Main cabin','pilot|grid|rear')],'Reliant_Kore',{paths:[['grid','rear']]});
 guide('reliantmako reliantsen relianttana',[axis('主舱/Main cabin','pilot|bay bunk|rear')],'Reliant_Tana');
 guide('prospector',[help('主舱/Main cabin','pilot|bunk|ladderOut'),help('采矿作业/Mining','mining|box')],'Prospector');
 guide('starlancermax',[help('上层甲板/Upper deck','bridge|crew mess|engineering'),axis('货运与车辆/Cargo & vehicles','lift|grid loadlift|vehicle rear')],'Starlancer_MAX',{paths:[['grid','loadlift'],['vehicle','rear']]});
 guide('fortune',[help('驾驶与打捞/Salvage','pilot|bunk|ladderOut'),help('外部货运/External cargo','salvage|outside')],'Fortune');
 guide('starlite',[help('主舱/Main cabin','pilot|bunk|hatch')],'Starlite');
 guide('cutlassblack',[axis('主舱/Main cabin','pilot crew|gunner|grid sides rear')],'Cutlass_Black',{paths:[['grid','rear'],['grid','sides']]});
 guide('cutlassblue',[axis('主舱/Main cabin','pilot crew|brig airSide|grid rear')],'Cutlass_Blue',{paths:[['grid','rear']]});
 guide('cutlasssteel',[axis('主舱/Main cabin','pilot crew|jump sides|rear')],'Cutlass_Steel',{paths:[['jump','sides'],['jump','rear']]});
 guide('caterpillar',[help('驾驶与作业/Command & work','command|crew|tow'),help('货舱通道/Cargo spine','front|grid sides|engineering outer')],'Caterpillar',{paths:[['grid','sides']]});
 guide('herald',[help('主舱/Main cabin','pilot|op bunk|ladderOut')],'Herald');
 guide('vulture',[help('上层甲板/Upper deck','pilot ladderOut|bunk|engineering'),help('下层甲板/Lower deck','processing|grid|rear')],'Vulture',{paths:[['grid','rear']]});
 guide('corsair',[axis('主甲板/Main deck','bridge captain|crew mess outer|engineering grid rear'),help('顶部通道/Upper access','lift|airlock|control')],'Corsair',{paths:[['grid','rear']]});
 guide('cutter cutterscout cutterrambler',[axis('主舱/Main cabin','pilot|hab bunk|grid rear')],'Cutter',{paths:[['grid','rear']]});
 guide('golem golemox',[help('采矿作业/Mining','pilot|box|hatch')],'Golem');
 guide('pitbull marauder',[help('登舰与驾驶/Access & flight','seat|hatch')],'',{summary:true});
 guide('commandmodule',[help('独立指挥舱/Command module','pilot|hab|hatch')],'Command_Module');
 guide('avengertitan avengertitanrenegade',[axis('主舱/Main cabin','pilot ladderOut|bunk|grid rear')],'Avenger_Titan',{paths:[['grid','rear']]});
 guide('avengerstalker',[axis('主舱/Main cabin','pilot|bunk|brig rear')],'Avenger_Stalker');
 guide('avengerwarlock',[axis('主舱/Main cabin','pilot|bunk|module rear')],'Avenger_Warlock');
 guide('retaliator',[axis('主甲板/Main deck','pilot|module lift|module'),help('乘员与出入/Crew & access','crew|gunner|outer')],'Retaliator');
 guide('redeemer',[help('上层甲板/Upper deck','pilot|gunner|control'),help('下层甲板/Lower deck','crew|jump|rear')],'Redeemer');
 guide('reclaimer',[help('驾驶与生活/Flight & habitation','bridge|crew mess|outer'),help('工程舱/Engineering','engineering|lift'),help('处理甲板/Processing','salvage|processing|lift'),help('打捞货舱/Salvage hold','grid|loadlift|doors')],'Reclaimer',{wide:true});
 guide('vanguardwarden vanguardharbinger vanguardsentinel',[axis('主舱/Main cabin','pilot|bunk gunner|rear')],'Vanguard_Warden');
 guide('vanguardhoplite',[axis('主舱/Main cabin','pilot|jump gunner|rear')],'Vanguard_Hoplite');
 guide('hammerhead',[help('主甲板/Main deck','bridge|crew mess|turret'),help('货运与出入/Cargo & access','grid|loadlift|outer dock')],'Hammerhead');
 guide('tiburon',[help('生活与操控/Flight & habs','pilot|bunk|hatch')],'Tiburon');
 guide('mustangbeta',[help('主舱/Main cabin','pilot|hab bunk|ladderOut')],'Mustang_Beta');
 guide('nomad',[help('生活舱/Habitation','pilot|bunk galley|ladderOut'),help('外部货运/External cargo','outside|loadlift')],'Nomad');
 guide('prowler',[help('驾驶与空降/Flight & drop','pilot|jump|sides rear')],'Prowler');
 guide('prowlerutility',[help('驾驶与装卸/Flight & cargo','pilot|tow|outside')],'Prowler_Utility');
 guide('mpuv mpuvcargo mpuvpersonnel',[help('驾驶与任务舱/Flight & module','pilot|module|hatch')],'MPUV_Tractor');
 guide('srv',[help('操控与生活/Flight & habs','pilot|hab tow|outer')],'SRV');
 guide('mole argomolecarbonedition argomoletalusedition',[help('驾驶与生活/Flight & habs','bridge|crew mess|ladder'),help('采矿与出入/Mining & access','mining|box|outer')],'MOLE');
 guide('raft',[help('操作与乘员/Operations & crew','pilot|crew|outer'),help('货运甲板/Cargo deck','tow|outside|loading')],'RAFT');
 guide('moth',[help('主舱/Main cabin','pilot|bunk|hatch')],'MOTH');
 guide('guardian guardianqi guardianmx',[axis('主舱/Main cabin','pilot pilotLift|hab|rearLift')],'Guardian',{paths:[['pilot','pilotLift'],['hab','rearLift']]});
 guide('defender',[help('主舱/Main cabin','pilot crew2|bunk|front')],'Defender');
 guide('c2hercules m2hercules a2hercules',[help('上层甲板/Upper deck','bridge|crew mess|engineering'),axis('运输甲板/Transport deck','front|vehicle grid outer|rear')],'C2_Hercules_Starlifter',{paths:[['vehicle','front'],['vehicle','rear']]});
 guide('mercury',[axis('主甲板/Main deck','pilot|crew scan|grid rear'),help('维护通道/Maintenance','engineering|cross|lift')],'Mercury_Star_Runner',{paths:[['grid','rear']]});
 guide('c1spirit',[axis('主甲板/Main deck','pilot crew|grid|rear')],'C1_Spirit',{paths:[['grid','rear']]});
 guide('a1spirit',[axis('主甲板/Main deck','pilot crew|bomb|rear')],'A1_Spirit');
 guide('intrepid',[help('主舱/Main cabin','pilot|hab|hatch'),help('下置货格/Cargo','grid|loadlift')],'Intrepid',{paths:[['grid','loadlift']]});
 guide('railen tyilui',[help('上层甲板/Upper deck','bridge|crew2|lift'),help('中层甲板/Middle deck','mess|crew|dock'),help('下层甲板/Lower deck','outer|engineering|lift')],'Railen');
 guide('syulen',[help('上层甲板/Upper deck','pilot|lift'),help('中层甲板/Middle deck','hab|bunk|lift'),help('底层入口/Lower access','entry|lift|outside')],'Syulen');
 guide('hyun shiv',[help('主舱/Main cabin','pilot|bunk|hatch')],'',{summary:true});
 // No unverified walkable areas are added to cockpit-only entries.
 const oneSeat='f7chornetmki f7chornetwildfiremki f7ahornetmki f7cshornetghostmki f7crhornettrackermki f7ahornetmkii f7chornetmkii f7crhornettrackermkii f7cshornetghostmkii f8clightning f8clightningexecutiveedition arrow hawk gladius gladiusvaliant gladiuspirateedition sabre sabrecomet sabreraven sabrefirebird sabreperegrine sabreravenex eclipse m50 m60 skylark scythe p52merlin p72archimedes p72archimedesemerald l21wolf l22alphawolf s65stingray mustangalpha mustanggamma mustangdelta mustangomega mustangalphavindicator khartual santokyai glaive blade talon talonshrike stinger razor razorex razorlx fury furymx furylx aresinferno aresion buccaneer basher';
 const pairs='f7cmsuperhornetmki f7cmsuperhornetheartseekermki f7cmsuperhornetmkii gladiator hurricane scorpius scorpiusantares 85x';
 guide(oneSeat,[help('驾驶与出入/Cockpit access','seat|hatch')],'',{cockpit:true});
 guide(pairs,[help('乘员与出入/Crew access','seat|crew2|hatch')],'',{cockpit:true});
 plans.tyilui={...plans.tyilui,wiki:'Tyilui',decks:[...plans.tyilui.decks.slice(0,2),help('下层机库/Lower hangar','lift|hangar|baydoor')]};
 plans.apollomedivac={...plans.apollomedivac,wiki:'Apollo_Medivac'};
 plans.guardianmx={...plans.guardianmx,wiki:'Guardian_MX'};
 plans.a2hercules={...plans.a2hercules,wiki:'A2_Hercules_Starlifter',decks:[plans.a2hercules.decks[0],axis('炸弹与运输/Bombs & vehicle bay','front|bomb vehicle|rear')]};
 plans.m2hercules={...plans.m2hercules,wiki:'M2_Hercules_Starlifter',decks:[help('上层甲板/Upper deck','bridge|crew jump|engineering'),plans.m2hercules.decks[1]]};
 plans.zeusmkiicl={...plans.zeusmkiicl,wiki:'Zeus_Mk_II_CL',decks:[axis('主甲板/Main deck','pilot ladderOut|crew galley|grid rear tow')]};
 plans.mpuvpersonnel={...plans.mpuvpersonnel,wiki:'MPUV_Personnel',decks:[help('载人舱/Passenger pod','pilot|jump|hatch')]};
 plans.mpuvcargo={...plans.mpuvcargo,wiki:'MPUV_Cargo',decks:[help('货运舱/Cargo pod','pilot|box|hatch')]};
 // Include each base rover once. A piece of rolling stock has no walkable
 // deck unless an authored cabin is available. Editions reuse their hull.
 for(const row of rows){
  if(row.kind==='surface'&&!row.base&&!plans[row.id])
   guide(row.id,[help('驾乘位/Cab','seat')],'',{vehicle:true});
 }
 // 5.0 editions share a shell unless a replacement module or changed interior is documented.
 const codeName=scheme=>scheme?.map(b=>b.map(x=>x))||[];
 function configuration(ship){
  const code=clean(ship?.className||ship?.class_name);
  if(!code){
   const variant=identify(ship),key=ship?.deckKit;
   if(variant?.id==='galaxy'&&['cargo','medical'].includes(key))return {module:key};
   if(['apollotriage','apollomedivac'].includes(variant?.id)&&/^tier[123]$/.test(key))
    return {medPort:+key[4],medStar:+key[4]};
   return {}
  }
  if(/^rsigalaxytemp(medical|cargo)$/.test(code))return {module:code.endsWith('medical')?'medical':'cargo'};
  const tier=code.match(/^rsiapollo(triage|medivac)tier([123])$/)?.[2];
  return tier?{medPort:Number(tier),medStar:Number(tier)}:{}
 }
 function profile(v,settings={}){
  settings={...configuration(v),...settings};
  const selected=typeof v==='object'&&v?.id&&byId.get(v.id)||identify(v);
  const ship=selected?.base?.startsWith('constellationmkiv')&&selected.capacity==null?
   {...selected,capacity:byId.get(selected.base)?.capacity}:selected;
  if(!ship)return null;
  const base=ship.base||ship.id,p=plans[base];
  if(!p)return null;
  const decks=p.decks.map(d=>({...d,columns:d.columns.map(col=>col.slice())}));
  let groups=medical[base],kit;
  let paths=p.paths||[];
  const beds={},areas=[],addGroup=(k,list)=>{beds[k]=list;for(const [tier,count] of list)areas.push({tier,count,key:k})};
  if(base==='galaxy'){
   const installed=kit=['medical','cargo','refinery','empty'].includes(settings.module)?settings.module:'unknown';
   if(installed==='medical'){
    decks[1].columns[1]=['m1','m2','m3'];
    paths=['m1','m2','m3'].map(b=>[b,'hangar']);
    for(const [t,n] of groups)addGroup('m'+t,[[t,n]]);
   }else if(installed==='cargo'){
    decks[1].columns[1]=['grid','loadlift','tow'];
    decks[1].columns[2]=['hangar','aftGrid','baydoor'];
    paths=[['grid','hangar'],['grid','loadlift'],['aftGrid','baydoor']];
   }
  }else if(groups==='modular'){
   const special=ship.id==='apollotriagewikelosneakspecial';
   for(const [pos,k] of ['medPort','medStar'].entries()){
    const t=Number(settings[k]??(special?2:0));
    if([1,2,3].includes(t))addGroup(k,[[t,t]]);
   }
  }else if(groups)addGroup('medical',codeName(groups));
  const m={...p,kit,portTier:base==='galaxy'&&kit==='medical'?(+settings.portTier===2?2:3):0,paths,decks,beds,areas,ship,base,medical:base==='galaxy'?kit==='medical':!!groups};
  return typeof SLDeckPlans==='undefined'?m:SLDeckPlans.adapt(m)
 }
 const listed=rows.filter(s=>plans[s.base||s.id]);
 const missing=rows.filter(s=>s.kind==='ship'&&!plans[s.base||s.id]);
 return {rows,listed,missing,plans,medical,keys,exits,clean,byId,identify,classLabel,configuration,profile};
})();
if(typeof module!=='undefined')module.exports=DeckIndex;
