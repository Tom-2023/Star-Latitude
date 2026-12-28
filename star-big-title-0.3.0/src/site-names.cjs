'use strict'
// Local, descriptive translations. Keep proper nouns and identifier suffixes when
// the reference has no established Chinese name. Never invent a location ID.
const aliases={
 'Green Imperial Housing Exchange':'Grim HEX','Checkmate Station':'Checkmate','Gateway Station Pyro':'Pyro Gateway',
 'Nyx Gateway (Magnus)':'Nyx Gateway','Area 18':'Area18','Seraphim':'Seraphim Station',
 'Port Tressler Station':'Port Tressler'
}
function canonical(value){
 if(typeof value!=='string')return ''
 const s=value.trim().replace(/\s+/g,' ').replace(/’/g,"'")
   .replace(/^Rupture(?= (?:OLP|PAF))/,'Ruptura')
   .replace(/ PAF[- ]+([IV]+)$/,' PAF-$1')
   .replace(/^(ARC|CRU|HUR|MIC)(-L[1-5])-A (?=.*Station$)/,'$1$2 ')
   .replace(/ Gateway \((?:Nyx|Pyro|Stanton)\)$/,' Gateway')
   .replace(/^Orison ?- ?(Solanki|Brushwood|Hartmoore|Admin(?:istration)?) Platform$/,'$1 Platform')
 return Object.hasOwn(aliases,s)?aliases[s]:s
}
const avoid=/[<>{}\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]|(?:^|[\s(])(?:maybe|missing|closed|formerly|removed|outdated|old(?: location)?|NA)\)|\(maybe\b|^Rastar[- ]?Location|Hidden Tent under|^Adair's Retreal$|^Test Facility/i
const current=name=>typeof name==='string'&&name.length>1&&name.length<=90&&!avoid.test(name)
const exact={
 'Nyx1 Commemorative Plaque Memorial':'尼克斯一号纪念碑','August Dunlow Spaceport':'奥古斯特·顿洛空港',
 'Orison - Admin Center Platform':'奥里森行政中心平台','Solanki Platform':'索兰奇平台','Hartmoore Platform':'哈特莫尔平台',
 'Brushwood Platform':'布拉什伍德平台','Admin Platform':'行政平台','Administration Platform':'行政平台',
 'Grim HEX':'六角湾','Area18':'十八区','Seraphim Station':'炽天使空间站','Levski':'列夫斯基',
 'Stanton Gateway':'斯坦顿星门空间站','Nyx Gateway':'尼克斯星门空间站','Terra Gateway':'泰拉星门空间站',
 'Pyro Gateway':'派罗星门空间站','Magnus Gateway':'马格努斯星门空间站','Castra Gateway':'卡斯特拉星门空间站',
 'Dudley & Daughters':'达德利父女空间站','Checkmate':'死局空间站','Ruin Station':'废墟空间站','Orbituary':'轨道讣闻站',
 'QV Extraction Station':'QV 提取站','QV Logistics Station':'QV 物流站','QV Breaker Station':'QV 破碎站','Daymar':'戴玛尔','Delamar':'德拉玛','Onyx Facility':'玛瑙设施',
 'XGR - Snake Pit':'XGR 蛇坑','Caplan Circuit':'卡普兰赛道','Prospect Point':'展望角',
 'CP Betty DR2026':'贝蒂检查点 DR2026','Hospice':'临终关怀院','Wailing Rock':'哀嚎岩',
 'Whistlers Crypt':'吹哨人墓穴','Yadar Valley':'雅达尔谷','Echo Isle':'回声岛','Lorville':'罗威尔','Lorville Outskirts':'罗威尔郊区',
 'Ludlow (GarageTown)':'勒德洛（车库镇）','Zephyr (Windmill)':'和风（风车）','Shady Glen':'荫蔽幽谷',
 'BloodShot Ridge':'血眸岭','INS Jericho':'杰里科号','Moreland Hills':'莫兰丘陵',"Razor's Edge":'刀锋',
 'River Rapids Run Finish':'激流赛道终点','Lamina GAP':'拉米纳地面激活平台',"Cutter's Rig (Ocean Forge)":'卡特钻井台（海洋熔炉）',
 "Finn's Folly (Hydrona Farm)":'芬恩的愚行（水培农场）','Klescher Rehabilitation Facility':'克莱舍康复设施'
}
const companies={'Covalex':'科瓦莱克','Shubin':'舒宾','Rayari':'莱亚里','ArcCorp':'弧光工业','Moraine':'莫雷恩','Onyx':'玛瑙','Hurston':'赫斯顿','Liberated':'解放者','Klescher':'克莱舍','Lamina':'拉米纳','Ruptura':'鲁普图拉','Vivere':'维韦雷','Attritus':'阿特里图斯'}
const terms={
 'Survey Site':'勘测站','Outlaw Supply Cache':'非法物资藏点','Underground Facility':'地下设施','Supply Cache':'物资藏点',
 'Aid Shelter':'救助避难所','Emergency Shelter':'紧急避难所','Outpost':'前哨站','Derelict Outpost':'废弃哨站','Colonial Outpost':'殖民前哨站','Main Site':'主基地',
 'Borehole':'钻孔','Advanced Research':'高级研究所','Research Facility':'研究设施','Research Station':'研究站','Research Outpost':'研究前哨',
 'Research':'研究所','Research Center':'研究中心','Mining Station':'采矿站','Mining Outpost':'采矿站','Mining Base':'采矿基地',
 'Mining Center':'采矿中心','Mining Centre':'采矿中心','Mining Facility':'采矿设施','Mining Area':'采矿区','Distribution Center':'配送中心',
 'Extraction Facility':'开采设施','Extraction Center':'开采中心','Processing Facility':'处理设施','Construction Site':'工地',
 'Farm':'农场','Moisture Farm':'水汽农场','Dig Site':'挖掘点','Site':'站点','Homestead':'农庄','Steading':'农庄','Farmland':'农田','Pasture':'牧场',
 'Shipping':'运输站','Habs':'居住区','Operations':'作业区','Quarters':'驻地','Stash':'藏点','Security Outpost':'安保哨站','Security Post':'安保站','Security Depot':'安保仓库',
 'Stronghold':'要塞','Security':'安保站','Depot':'补给库','Development':'开发区','Orchard':'果园','Villa':'别墅','Services':'服务站',
 'Community':'社区','Capital':'首府','Admin':'行政区','Town':'镇','Central':'中心','Estate':'庄园','Bunk':'宿舍','FOB':'前线基地',
 'Center':'中心','Centre':'中心','Base':'基地','Station':'站','Facility':'设施','Hub':'枢纽','Processing Center':'加工中心','OpCenter':'作业中心',
 'DataCenter':'数据中心','SecurityCenter':'安保中心','Lab':'实验室','Laboratory':'实验室','Growlab':'培植室','Fort':'堡垒','Colony':'殖民地',
 'Camp':'营地','Mine':'矿井','Mill':'加工厂','Rig':'钻井平台','Settlement':'定居点','Complex':'综合设施','Quarry':'采石场',
 'Greens':'绿地','Commune':'公社','Square':'广场','Ranch':'牧场','Grove':'树林','Range':'山岭','Storage':'仓库',
 'Sand Cave':'沙洞','Rock Cave':'岩洞','Cave':'洞穴','Abandoned':'废弃','Occupied':'有人','Size':'规格','Labor Camp':'劳工营'
}
const tokens={...companies,...terms}
const phrases=new RegExp('\\b('+Object.keys(tokens).sort((a,b)=>b.length-a.length).join('|')+')\\b','g')
function translated(name,kind='',fallback=''){
 const en=canonical(name)
 if(Object.hasOwn(exact,en))return exact[en]
 if(/[\u3400-\u9fff]/.test(fallback))return fallback.replace(/玛瑙 设施/g,'玛瑙设施')
 if(/^RMB-/.test(en)&&kind==='AsteroidBase')return '小行星基地 '+en
 if(/^QV Breaker Station\b/.test(en))return en.replace(/^QV Breaker Station/,'QV 破碎站')
 if(/^NT-\d+|^SPMC-/.test(en))return (kind==='Racetrack'?'赛道 ':'站点 ')+en
 const zh=en.replace(phrases,p=>tokens[p]).replace(/([\u3400-\u9fff]) +(?=[\u3400-\u9fff])/g,'$1')
 return zh===en?'':zh
}
module.exports={current,canonical,translated}
