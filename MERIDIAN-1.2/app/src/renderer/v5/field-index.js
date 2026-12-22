// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
// These URLs are documentation, never executable renderer resources.
(function(exports){
 const root='https://oldmensclub.de/citizen-hub/maps/',hub='https://robertsspaceindustries.com/community-hub/post/';
 const zones=['斯坦顿','派罗','尼克斯'],names=['Stanton','Pyro','Nyx'];
 const links={
  asdrooms:['SC Wiki · ASD','https://starcitizen.tools/Onyx_Facility_%28ASD%29'],
  waycheck:['Citadel · Checkmate','https://www.citadelsc.com/en/contested-zones/checkmate'],
  wayorbit:['Citadel · Orbituary','https://www.citadelsc.com/en/contested-zones/orbituary'],
  wayruin:['Citadel · Ruin','https://www.citadelsc.com/en/contested-zones/ruin'],
  waysuper:['Citadel · SUPVISR','https://www.citadelsc.com/en/contested-zones/supervisor'],
  farwiki:["Wiki · 废弃站","https://starcitizen.tools/Pyro#Abandoned_stations","Wiki · abandoned stations"],
  jerwiki:["Wiki · 杰里科","https://starcitizen.tools/INS_Jericho","Wiki · Jericho"],
  jeruee:["活动档案 · 2024","https://star-citizen.wiki/Comm-Link%3A19854/en","Event archive · 2024"],
  jerop:["Join the Verse · 补给流程","https://www.jointheverse.com/xeno-threat-guide/","Join the Verse · supplies"],
  oscan:['SCANZ · 围攻奥里森','https://scanz.space/news/guides/guide-to-siege-of-orison','SCANZ · Siege of Orison'],
  oslim:['LimitLoot · 平台图','https://limitloot.de/star-citizen/guides/siege-of-orison','LimitLoot · platforms'],
  oqrg:['SC Quick Guides · Hathor','https://scquickguides.com/guides/activities/hathor/'],
  qscan:['SCANZ · 破碎站','https://scanz.space/news/guides/complete-guide-to-rock-breaker-cracker','SCANZ · Rock Breaker'],
  qqrg:['SC Quick Guides · 破碎站','https://scquickguides.com/guides/activities/rock-breaker/','SC Quick Guides · Rock Breaker'],
  exwiki:['执行机库资料','https://starcitizen.tools/Guide%3AExecutive_Hangars','Executive hangar guide'],
  tsgroom:['Mike · TSG 4.10.2','https://rmtv.uk/tsg'],
  tsgwiki:['Wiki · TSG','https://starcitizen.tools/Tactical_Strike_Groups'],
  nboards:['公会合约板','https://starcitizenreferralcodes.com/star-citizen-5-0-guild-halls-contract-boards/','Guild boards'],
  ps:['人民站 · 设施清单','https://scwiki.hu/People%27s_service_stations','People’s station facilities'],
  stuex:['UEX · 站点数据','https://uexcorp.space/api/documentation/id/get_space_stations','UEX · stations'],
  rrs:['星际公民百科 · 休息站','https://starcitizen.tools/Truck_Stop','Star Citizen Wiki · rest stops'],
  gates:['星门站导视','https://starcitizen.tools/Nyx_Gateway_%28Pyro%29','Gateway guide'],
  wkl:['维克洛 · 站点资料','https://starcitizen.tools/Wikelo','Wikelo · stations'],
  grim:['格里姆黑克斯 · 站点','https://starcitizen.tools/Green_Imperial_Housing_Exchange','Grim HEX · station'],
  kitsune:['KitsuneTvT · 中文图集','https://www.kitsuneint.com/guides','KitsuneTvT · map gallery'],
  orison:[ 'KitsuneTvT · 原图',''+hub+'siege-of-orison-map-guide-english-version-Jh2Bi6ni3Omy2','KitsuneTvT · original maps'],
  out:['Outfliers · 4.10','https://www.outflierssc.com/mission-guides/4-10-siege-of-orison'],
  siege:['CCU Ladder · 4.10.3','https://cculadder.com/guides/siege-of-orison/'],
  laser:['MrKraken · OLP / PAF',hub+'hathor-laser-one-page-guide-V4mCVfAgVSXbc'],
  hathor:['Citadel · Hathor','https://www.citadelsc.com/en/guides/hathor'],
  asd:['Citadel · Onyx','https://www.citadelsc.com/en/guides/onyx'],
  cz:['RSI Community Hub · Pyro',hub+'accurate-pyro-contested-zone-maps-c-zs-7l8Ih9mXyPDpu'],
  executive:['OMC · EXHANG',root+'karte.pyam-exhang-0-1.en.html'],
  ladder:['CCU Ladder · 4.10.3','https://cculadder.com/guides/contested-zones-executive-hangar/'],
  rbmap:['MrKraken · 4.7 RC',hub+'rock-breaker-companion-guide-4-7-rc-YmVz8SnzJ7rOe'],
  rb:['CMDR Quattro · Rock Breaker','https://citizen-starter-guide.com/rock-breaker-interactive-guide/'],
  qvb:['Citadel · Breaker','https://www.citadelsc.com/en/guides/rock-breaker'],
  tsg:['CMDR Quattro · TSG','https://citizen-starter-guide.com/tactical-strike-groups-guide/'],
  pipe:['MrKraken × 星际报 · 管道图','https://www.bilibili.com/opus/1197102488905318408','MrKraken × KitsuneINT · pipe raid'],
  strike:['CCU Ladder · 4.10.3','https://cculadder.com/guides/tactical-strike-group/'],
  qvx:['Star Citizen Wiki · QV','https://starcitizen.tools/QV_Extraction_stations'],
  nyx:['Citadel · Alpha 5.0','https://www.citadelsc.com/en/guides/alpha-5'],
  pts:['Star Citizen Wiki · 5.0','https://starcitizen.tools/Update%3AStar_Citizen_Alpha_5.0.0'],
  scmaps:['Ship Deck Maps · Citizen Starter Guide','https://citizen-starter-guide.com/star-citizen-ship-interiors/'],
  shipgal:['Ship Deck Maps · Galaxy','https://sc-loadout-builder.pages.dev/deck-maps/?ship=rsi_galaxy']
 };
 const areas=[];
 function add(id,sys,zh,en,ver,slug,extra,caption,desc,marks){
  let keys=extra.split(' ');
  if(slug){
   links[id]=['OMC NEXUS · '+ver,root+'spieldaten/'+slug+'.en.html'];keys.unshift(id);
  }
  areas.push({id,sys,zh,en,ver,slug,keys,caption,desc,marks});
 }
 add('onyx',0,'玛瑙设施','ASD · Onyx','4.10.2','asd-onyx-facility','kitsune asd asdrooms','戴玛尔等卫星。分区代号便于查找。来源图的高度切片可能与电梯编号不同。','Daymar and other moons. Section codes and source height slices can differ from lift labels.','Lobby|Research Wing|Engineering Wing|Power Core|Site-B');
 add('siege',0,'围攻奥里森','Siege of Orison','4.10',null,'orison kitsune out siege oscan oslim','平台分图收录在原作者图集。对照合约确认当前目标和撤离条件。','Compare platform maps with your active objective and evacuation rules.','Solanki|Hartmoore|Admin Center');
 add('olp',0,'轨道激光平台','Hathor · Align & Mine','PAF / OLP',null,'kitsune laser hathor oqrg','戴玛尔的 Lamina 和 Attritus，阿伯丁的 Ruptura 和 Vivere。地表对准设施按平台名分组。','Lamina and Attritus at Daymar. Ruptura and Vivere at Aberdeen. Match the ground facility to its platform.','PAF|OLP|Extraction');
 add('check',1,'死局争夺区','Checkmate','4.10.2','contested-zone-checkmate','kitsune cz ladder waycheck','核对入口、制卡机与撤离点。主板目标 01、02、03。','Check access, printers and exfil. Objectives 01, 02 and 03.','Access|Blue card|01  02  03');
 add('orbit',1,'轨道讣闻争夺区','Orbituary','4.10.2','contested-zone-orbituary','kitsune cz ladder wayorbit','入口分散，核对门禁颜色。主板目标 04、07。','Identify your entrance and access-card colour. Objectives 04 and 07.','A  B  C|Access|04  07');
 add('ruin',1,'废墟争夺区','Ruin · Ghost Arena','4.10.2','contested-zone-ruin-station','kitsune cz ladder wayruin','核对密室、荒原、最后避难所的卡机。主板目标 05、06。','Match Crypt, Wasteland and Last Resort keycard printers. Objectives 05 and 06.','Crypt|Wasteland|Last Resort|05  06');
 add('super',1,'主管站 · 红卡','PYAM-SUPVISR','4.10.2','pyam-supvisr','kitsune ladder waysuper','派罗 III 的 L4 与 L5，3-4 和 3-5 共用布局。先确认所在站。','Check 3-4 or 3-5 near Pyro III. They share a layout.','3-4|3-5|Supervisor keycard');
 add('exec',1,'执行机库','Executive Hangar','EXHANG',null,'executive ladder exwiki','核对 EVA、维修入口与机库门。来源为区域示意图。','Check EVA access, service entrances and the hangar gate in the schematic.','PYAM-EXHANG|EVA|Hangar');
 add('qv',2,'QV 破碎站','Rock Breaker','4.7 RC +',null,'kitsune rbmap rb qvb qscan qqrg','按任务阶段查电容器、透镜和激光控制区。不要与 QV 提取站混用。','Check capacitors, lenses and laser controls by phase. Distinct from QV Extraction.','Power Core|Operations|Laser Control');
 add('qvx',2,'QV 提取站','QV Extraction','QV',null,'kitsune qvx','在中文图集选「QV空间站全图教程」，先对照站名和入口。','Open the QV station map in the gallery and confirm the station and entrance.','QV Extraction|Station');
 add('tsg',2,'战术打击群','Tactical Strike Group','4.8 – 4.10',null,'pipe kitsune tsg strike tsgroom tsgwiki','分外围、管道和登站三段查看。各资料的阶段编号不同，以合约为准。','Compare perimeter, tunnel and boarding objectives. Phase numbering differs by guide.','Fleet|Breach|Pipes');
 add('nyx1',2,'尼克斯一号','Nyx I · Guilds','5.0',null,'nyx pts nboards','公会大厅和任务板已见于 5.0 资料，尚无逐座聚落的室内图。','The 5.0 overview covers guild halls and contract boards. Individual settlement floor plans are unverified.','Guild halls|Contract boards');
 // Stable IDs matter here. FARSTAT-3-5 and SUPVISR-3-5 are different sites.
 // These records never create walkable nodes, fuel stops or active contracts.
 function brief(id,sys,zh,en,ver,extra,caption,desc,aliases,rows){
  add(id,sys,zh,en,ver,null,extra,caption,desc,aliases.join('|'));
  Object.assign(areas.at(-1),{aliases,brief:rows});
 }
 brief('jericho',0,'杰里科','INS Jericho','MIC L1','jerwiki stuex jeruee jerop',
  '在微科 L1 附近。曾在异种威胁活动中接收补给。先确认本局合约是否指向杰里科。',
  'Near MIC L1. Jericho took supplies during XenoThreat. Confirm your current contract names Jericho.',
  ['INS Jericho','杰里科','Stanton4_L1_NavyStation','S4_L1_SecurityDockStation','JumpPoint_Stanton_Pyro_SecurityDock'],
  [['定位','Location','微科 L1 一带，核对海军站名','Near MIC L1 · Look for the naval station'],
   ['旧活动','Past event','异种威胁 · 停机坪旁的物资终端','XenoThreat · Supply terminals near the pads'],
   ['服务','Services','未确认日常维修或加油','Routine repair and refuelling unconfirmed']]);
 for(const k of ['1-2','1-3','1-5','2-0','2-3','3-5','5-1','5-3','6-2']){
  const [b,l]=k.split('-'),id='RR_P'+b+(l==='0'?'_LEO':'_L'+l);
  const orbit=l==='0'?'MONOX · LEO':'PYR'+b+' L'+l;
  const abandoned=['1-3','3-5','5-1','5-3','6-2'].includes(k);
  const term='PYAM-FARSTAT-'+k;
  const caution=k==='3-5'?['同号站','Same code','这里是远程站。红卡区请选主管站 3-5。','For the red keycard choose SUPVISR-3-5.']:
   k==='2-0'?['资料','Record','地点词典有名称，UEX 站表未列出','Name in dictionary only · Absent from UEX list']:
   ['2-3','5-3'].includes(k)?['着陆','Landing','UEX 标为不可着陆','Not marked landable by UEX']:
   ['着陆','Landing','先看本局着陆提示','Check in-game landing clearance'];
  brief('far-'+k,1,'焰联远程站 '+k,term,orbit,'farwiki stuex',
    abandoned?'社区资料列为废弃站。请另选有服务的补给站。':'未确认该站正常营业。请先核对站号和本局信标。',
    abandoned?'Listed as abandoned by the community. Plan another supply stop.':'Service status unconfirmed. Verify station code and in-game marker.',
    [term,'远程站'+k,id],
    [['位置','Marker',orbit,orbit],caution,['服务','Services','未确认维修、加油或交易','Repair, fuel and trade unconfirmed']]);
 }
 function siteBrief(input){
  const f=s=>String(s||'').toLowerCase().replace(/[\s_.\-·]+/g,'');
  for(const term of Array.isArray(input)?input:[input]){
   const value=f(term);if(!value)continue;
   const matches=areas.filter(a=>a.aliases?.some(n=>value.includes(f(n))));
   if(matches.length===1)return matches[0].id
  }
  return '';
 }
 Object.assign(exports,{areas,links,zones,names,siteBrief});
})(typeof module==='object'&&module.exports?module.exports:window.FieldIndex={});
