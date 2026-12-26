// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
// Factual station names cross-checked against the client's location lexicon and UEX 5.0.
// This is a wayfinding graph. Neither the positions nor paths assert surveyed dimensions.
// Sources and limits are linked in FieldIndex and in the desktop attribution panel.
(function(out){
 const rows=[
  ["AsteroidClusterBase_Nyx_Social_Keeger_001","nyx","人民服务空间站 阿尔法","People's Service Station Alpha","ps"],
  ["AsteroidClusterBase_Nyx_Social_Keeger_002","nyx","人民服务空间站 德尔塔","People's Service Station Delta","ps"],
  ["AsteroidClusterBase_Nyx_Social_Keeger_003","nyx","人民服务空间站 西塔","People's Service Station Theta","ps"],
  ["AsteroidClusterBase_Nyx_Social_Keeger_004","nyx","人民服务空间站 拉姆达","People's Service Station Lambda","ps"],
  ["RR_ARC_L1","stanton","弧-L1 广袤森林站","ARC-L1 Wide Forest Station","rf"],
  ["RR_ARC_L2","stanton","弧-L2 活力小径站","ARC-L2 Lively Pathway Station",""],
  ["RR_ARC_L3","stanton","弧-L3 摩登快车站","ARC-L3 Modern Express Station","small"],
  ["RR_ARC_L4","stanton","弧-L4 黯淡幽谷站","ARC-L4 Faint Glen Station",""],
  ["RR_ARC_L5","stanton","弧-L5 黄色核心站","ARC-L5 Yellow Core Station",""],
  ["RR_ARC_LEO","stanton","拜基尼空间站","Baijini Point","cg"],
  ["RR_CRU_L1","stanton","十-L1 雄心伟梦站","CRU-L1 Ambitious Dream Station","rf"],
  ["RR_CRU_L4","stanton","十-L4 轻浅田野站","CRU-L4 Shallow Fields Station",""],
  ["RR_CRU_L5","stanton","十-L5 美丽峡谷站","CRU-L5 Beautiful Glen Station",""],
  ["RR_CRU_LEO","stanton","炽天使空间站","Seraphim Station","cg"],
  ["RR_HUR_L1","stanton","赫-L1 绿色林地站","HUR-L1 Green Glade Station","rf"],
  ["RR_HUR_L2","stanton","赫-L2 坚贞梦想站","HUR-L2 Faithful Dream Station","rf"],
  ["RR_HUR_L3","stanton","赫-L3 雷霆快车站","HUR-L3 Thundering Express Station",""],
  ["RR_HUR_L4","stanton","赫-L4 旋律领域站","HUR-L4 Melodic Fields Station",""],
  ["RR_HUR_L5","stanton","赫-L5 高速路线站","HUR-L5 High Course Station",""],
  ["RR_HUR_LEO","stanton","埃弗勒斯空间站","Everus Harbor","cg"],
  ["RR_JP_NyxCastra","nyx","斯坦顿星门空间站","Stanton Gateway","gt"],
  ["RR_JP_NyxPyro","nyx","派罗星门空间站","Pyro Gateway","gt"],
  ["RR_JP_PyroNyx","pyro","尼克斯星门空间站","Nyx Gateway","gt"],
  ["RR_JP_PyroStanton","pyro","斯坦顿星门空间站","Stanton Gateway","gt"],
  ["RR_JP_StantonMagnus","stanton","尼克斯星门空间站","Nyx Gateway","gt"],
  ["RR_JP_StantonPyro","stanton","派罗星门空间站","Pyro Gateway","gt"],
  ["RR_JP_StantonTerra","stanton","泰拉星门空间站","Terra Gateway","gt"],
  ["RR_MIC_L1","stanton","微-L1 浅边站","MIC-L1 Shallow Frontier Station","rf"],
  ["RR_MIC_L2","stanton","微-L2 长林站","MIC-L2 Long Forest Station",""],
  ["RR_MIC_L3","stanton","微-L3 无尽漫游站","MIC-L3 Endless Odyssey Station",""],
  ["RR_MIC_L4","stanton","微-L4 红色十字路口站","MIC-L4 Red Crossroads Station",""],
  ["RR_MIC_L5","stanton","微-L5 现代伊卡洛斯站","MIC-L5 Modern Icarus Station",""],
  ["RR_MIC_LEO","stanton","特雷斯勒空间站","Port Tressler","cg"],
  ["RR_P2_L4","pyro","死局空间站","Checkmate","check"],
  ["RR_P3_L1","pyro","星光服务站","Starlight Service Station",""],
  ["RR_P3_L3","pyro","补丁城","Patch City",""],
  ["RR_P3_LEO","pyro","轨道讣闻站","Orbituary","orbit"],
  ["RR_P5_L2","pyro","煤气灯空间站","Gaslight","cg"],
  ["RR_P5_L4","pyro","路德补给站","Rod's Fuel 'N Supplies",""],
  ["RR_P5_L5","pyro","鼠巢空间站","Rat's Nest",""],
  ["RR_P6_L3","pyro","终局空间站","Endgame",""],
  ["RR_P6_L4","pyro","达德利父女空间站","Dudley & Daughters",""],
  ["RR_P6_L5","pyro","恩惠加油站","Megumi Refueling","cg"],
  ["GrimHEX","stanton","六角湾","Grim HEX","gh"],
  ["RR_P6_LEO","pyro","废墟空间站","Ruin Station","ruin"],
  ["TheCollectorAsteroid_Stanton1","stanton","维克洛百货 达西站","Wikelo Emporium Dasi Station","wk"],
  ["TheCollectorAsteroid_Stanton2","stanton","维克洛百货 赛洛站","Wikelo Emporium Selo Station","wk"],
  ["TheCollectorAsteroid_Stanton4","stanton","维克洛百货 金加站","Wikelo Emporium Kinga Station","wk"]
 ];
 const fold=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'');
 const systemNames={nyx:['尼克斯','Nyx'],stanton:['斯坦顿','Stanton'],pyro:['派罗','Pyro']};
 const aliases={
  RR_CRU_LEO:['炽天使空间站','赤天使空间站','赤天使站','炽天使站'],
  GrimHEX:['格里姆黑克斯','六角湾','Green Imperial Housing Exchange','格里姆海克斯','格林黑克斯','GH空间站'],
  RR_P2_L4:['Checkmate Station','将死站','将死空间站'],RR_P3_LEO:['轨道讣闻','讣闻站','轨道墓园','轨道公墓'],RR_P6_LEO:['废墟站','Ruin Station']
 };
 const records=rows.map(([id,system,zh,en,tag])=>{
  const extra=[...(aliases[id]||[])],key='st_'+id;
  if(tag==='ps'){
   const suffix=en.split(' ').pop(),z=zh.split(' ').pop();
   extra.push('PSS '+suffix,'Peoples Station '+suffix,'人民站'+z,'人民空间站'+z,'人民服务站'+z);
  }
  if(tag==='gt')extra.push(en+' Station',en+' ('+systemNames[system][1]+')',zh.replace('空间站','站'));
  if(tag==='wk')extra.push(zh.split(' ').pop(),en.split(' ').slice(-2).join(' '));
  if(/^RR_(ARC|HUR|CRU|MIC)_L\d$/.test(id))extra.push(en.split(' ')[0]);
  const terms=[en,zh,...extra];
  return {key,id,system,zh,en,tag,terms,match:terms.map(fold),gated:tag==='gt'};
 });
 function detect(values,sys=''){
  const v=values.filter(Boolean).map(fold).filter(Boolean);
  if(!v.length)return null;
  const am=v.find(s=>/^((nyx|pyro|stanton)(solarsystem|system)?|斯坦顿|尼克斯|派罗)$/.test(s));
  const zone=Object.keys(systemNames).find(s=>[s,fold(systemNames[s][0])].some(k=>k===fold(sys)||k===(am||'').replace(/(solar)?system$/,'')));
  const options=zone?records.filter(s=>s.system===zone):records;
  // Prefer stable IDs. Never match a jump point using a gateway's destination alone.
  for(const s of options)if(v.some(k=>k===fold(s.id)||k===fold(s.key)))return s;
  for(const k of v){
   const hits=options.filter(s=>s.match.includes(k));
   if(hits.length===1)return hits[0];
  }
  for(const k of v){
   const hits=options.filter(s=>s.match.some(n=>n.length>=5&&k.length>n.length&&k.startsWith(n)&&/^(?:lobby|hangar|mainhall|habitation|clinic|elevator|asop|galleria|大厅|医疗|机库|诊所|电梯|交易)/.test(k.slice(n.length))));
   if(hits.length===1)return hits[0]
  }
  return null;
 }
 const names={
  hangar:['机库','Hangars','Hangar|个人机库|登机区|Landing Hangars'],
  lift:['机库电梯','Hangar lift','机库升降机|Hangar Elevators|Hangar Elevator|Hangar lifts'],
  hall:['主大厅','Main hall','大厅|主厅|Lobby|Main Lobby|Hangar Lobby|ASOP Lobby|Lobby Concourse|Arrivals|Concourse'],
  asop:['取船终端','ASOP','ASOP Terminal|存船|取船|取车|舰船终端|Fleet Manager'],
  hab:['居住区','Habs','太空舱|居住舱|Habitation|EZ Hab|Habitation Area|公寓|宿舍|住宅|居所'],
  clinic:['诊所','Clinic','医疗|医院|Medical|Hospital|Regeneration|再生点|复活点|Medical Clinic'],
  hub:['站内换乘','Transit','内部电梯|站内交通|Transit Elevator|Inner Station Transit|站内电梯'],
  admin:['行政与交易','Admin','贸易|卖货|交易|行政|Admin Office|交易终端|Commodity|交易中心'],
  shop:['商店与补给','Shops','购物|吃饭|补给|商店|Shopping|Shopping Area|Galleria|市场|商城|商场|商街|餐饮|买装备'],
  cargo:['货运中心','Cargo center','Cargo Deck|货运区|Cargo Centre|货物中心|货运甲板'],
  refine:['精炼甲板','Refinery','精炼厂|提炼|Refine|Refinery Deck|炼矿|精炼区'],
  cz:['争夺区入口','CZ access','Contested Zone|CZ|副本|争夺区|主板|打印机|卡机|争夺区电梯'],
  freight:['货梯终端','Freight lift','Freight Elevator|任务交付|交付|货梯|提交|Wikelo Favors'],
  trade:['任务交付点','Delivery','Mission hand-in|Barter|换物|兑换|以物易物|维克洛委托']
 };
 function add(network,nets){
  for(const rec of records){
   const {key,id,zh,en,tag,system}=rec;
   const isCZ=['orbit','check','ruin'].includes(tag),wk=tag==='wk',ps=tag==='ps',grim=tag==='gh';
   const pins=wk?['hangar','freight','trade']:['hangar','lift','hall','asop','hab',...(tag==='small'?[]:['clinic']),...(ps?['admin']:['hub']),'shop'];
   if(isCZ)pins.push('cz');
   if(grim)pins.push('admin');
   if(['cg','gt'].includes(tag)||isCZ)pins.push('cargo');
   if(['rf','gt'].includes(tag)||isCZ)pins.push('refine');
   const idx=type=>pins.indexOf(type);
   const joins=[];
   const link=(a,b,line='walk')=>{if(idx(a)>=0&&idx(b)>=0)joins.push([idx(a),idx(b),line,''])};
   if(wk){link('hangar','freight');link('freight','trade','route')}
   else if(grim){
    // Arrival lounge and the main atrium are separate destinations. Medical
    // is a sign lookup only, not an asserted position on either level.
    link('hangar','lift');link('lift','hall','lift');link('hall','asop');
    link('hall','hub','lift');link('hub','hab');link('hub','shop');link('hub','admin');
    link('hall','clinic','route')
   }
   else {
    link('hangar','lift');link('lift','hall','lift');link('hall','asop');
    link('hall','hab');link('hall','clinic');link('hall','admin');
    link('hall','hub');
    link(ps?'hall':'hub','shop',ps?'walk':'lift');link('hub','cargo','lift');link('hub','refine','lift');link('shop','cz','route')
   }
   const levels=systemNames[system];
   const hex=grim?{
    hall:['抵达大厅','Arrival lounge','Lobby|Main Hall|抵达层|大厅'],
    hub:['下层中庭','Main Concourse','Main Atrium|Main Concourse|Old 38|Old ’38|主中庭|中庭|站内换乘'],
    shop:['武器与护甲','Skutters','商店与补给|商店|补给|武器|护甲|Skutter'],
    clinic:['医疗指引','Medical','Green Imperial Medical|诊所|医院|再生点|Clinic|Hospital']
   }:null;
   network(key,zh,en,/(?!)/,pins.map(k=>hex?.[k]||names[k]),joins,idx(wk?'freight':'asop'),'station');
   const s=nets[key];s.ops=pins;s.station=rec;s.region=levels;s.mission=isCZ?tag:null;
   s.search=[...rec.terms,...levels,id,...(ps?['人民空间站','人民服务站','人民站']:[])];
  }
 }
 function direction(net,a,b){
  const n=net.nodes[b],op=net.ops[b],src=net.ops[a];
  if(net.station.tag==='gh'){
   const tip=op==='hub'&&src==='hall'?['搭中央电梯到下层中庭。出梯确认大屏和 Old ’38 招牌。','Take the central lift down to the concourse. Look for the large display and Old ’38.']:
    op==='hall'&&src==='hub'?['搭中庭电梯上行到抵达大厅，沿取船终端或机库导视走。','Take the central lift up to the arrival lounge. Follow ASOP or Hangars.']:
    op==='shop'?['在中庭大屏附近找 Skutters 的武器与护甲柜台。','Look for Skutters near the large display in the atrium.']:
    op==='clinic'||src==='clinic'?['找 Green Imperial Medical 和医疗十字。此处只提供招牌，诊所楼层及实际路线请核对现场。','Look for Green Imperial Medical and the medical cross. Verify the clinic level and route on site.']:
    op==='admin'?['在站内核对 Admin 交易终端的导视，别和取船终端混淆。','Follow the Admin trade terminal signs, not the ASOP markers.']:
    op==='hub'?['沿中庭大屏或 Old ’38 路牌返回中央电梯。','Follow the large display or Old ’38 signs back to the central lifts.']:null;
   if(tip)return [n.zh,n.en,...tip]
  }
  const t={
   hangar:['按自己的机库编号选层，先核对终端分配的机库。','Select the hangar number assigned to your ship.'],
   lift:src==='hangar'?['离开停机坪，沿 Lobby / Elevators 路牌进客梯。不要走货梯。','Leave the pad and follow Lobby / Elevators. Use the passenger lift.']:['跟随 Hangars 指示找机库客梯，确认取船编号。','Follow Hangars signs to the passenger lifts. Check the ASOP number.'],
   hall:src==='lift'?['客梯选择 Lobby 或 Main Hall，出梯后确认主大厅导视。','Select Lobby or Main Hall. Check the concourse signs after exiting.']:['沿 Lobby / Main Hall 标识回到大厅。','Follow Lobby or Main Hall signs back to the concourse.'],
   asop:['在大厅找 ASOP / Fleet Manager 终端，记下分配的机库编号。','Use the ASOP / Fleet Manager terminals. Note your assigned hangar.'],
   hab:['沿 Habs 或 Habitation 标识找居住舱，核对客梯面板。','Follow Habs or Habitation signs and check the lift directory.'],
   clinic:['寻找医疗十字或 Clinic 导视，登记再生点请用诊所终端。','Follow the medical cross or Clinic signs. Use the clinic terminal for regeneration.'],
   admin:['在公共区找 Admin 标识，在交易终端核对货物和价格。','Find the Admin signs in the public area. Check the trade terminal.'],
   hub:['看站内导视，找 Transit 电梯或公共通道，勿进入个人机库。','Check the station signs for transit lifts or public passages, away from private hangars.'],
   shop:['寻找 Shops / Galleria 商业区指示，按站内导视前往商铺。','Follow the Shops or Galleria signs in the public area.'],
   refine:['核对客梯面板上的 Refinery Deck，到达后找精炼终端。','Check for Refinery Deck at the transit lift, then find the refinery terminals.'],
   cargo:['在公共区找 Cargo Center 导视，货运中心与机库货梯分开。','Look for Cargo Center on the public directory, separate from hangar freight lifts.'],
   cz:['核对 Contested Zone 警告和门牌，进入前点「任务图」选入口。','Check the Contested Zone warning. Pick the entrance on the mission map before entering.'],
   freight:['核对合同指定站，把交付物移到机库货梯并在终端核对。','Check the contract station. Move the items to the freight lift and verify them at the terminal.'],
   trade:['在机库货梯终端按委托要求交付，检查合同进度。','Hand in at the hangar freight terminal. Check contract progress.']
  }[op];
  return [n.zh,n.en,t[0],t[1]]
 }
 Object.assign(out,{records,add,direction,detect,fold});
})(typeof module==='object'&&module.exports?module.exports:window.StationGuide={});