// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
// Patch in which access was first recorded, including limited rentals.
const SLRegister=(()=>{
 const patches={
  "4.6.0": "hermes moth",
  "4.7.0": "auroramkii auroramkise",
  "4.7.1": "hullb utv",
  "4.8.0": "ironclad ironcladassault commandmodule pitbull m80 starlite tiburon",
  "4.8.2": "railen tyilui",
  "4.9.0": "basher",
  "4.10.0": "s65stingray",
  "4.10.1": "sabreravenex atlsiktiakuma",
  "4.10.2": "constellationmkvcentaurus skylark",
  "4.10.3": "galaxy liberator marauder hyun",
  "5.0.0": "m60 raptor pelican hm6auxilia mfc"
};
 const dates=new Map(Object.entries(patches).flatMap(([ver,ids])=>ids.split(' ').map(id=>[id,ver])));
 const reviewed=['perseus','polaris','idrism','idrisp','galaxy','ironcladassault','ironclad','railen','hullc','hullb','liberator','hyun','guardianmx','apollotriage','apollomedivac','tyilui'];
 const byKind={plan:['甲板分区','Deck plans'],cabin:['舱段示意','Cabin zones'],seat:['座舱出入','Seat access'],surface:['地面载具','Ground vehicles']};
 const issues={
  galaxy:['医疗左右三床可校准。精炼为概念图。','Ward tiers adjustable. Refinery is a concept.'],
  idrism:['M 型后部保留导弹设施，区分 P 型。','Missile installation aft, distinct from P.'],
  idrisp:['舰艏升级套件不计入原厂武备。','Nose upgrades excluded from stock.'],
  ironcladassault:['车辆舱和维修区与货运版分开。','Garage and workshop shown separately.'],
  railen:['舱外货架只示意所在区域。','External racks shown by zone.'],
  hyun:['着陆时舰艏朝上，四个功能层。','Four levels. Nose points up when landed.'],
  liberator:['工程、车辆、飞行三层。','Engineering, garage and flight deck.'],
  tiburon:['仅标已知设备与通道位置。','Known components and access only.'],
  auroramkii:['左舷单门，尾段选配。','Single port access. Rear module optional.'],
  auroramkise:['两侧舱门，外挂货架。','Doors both sides and external rack.'],
  guardianmx:['MX 为设备通道，无铺位。','Service area, no bunk.'],
  mfc:['仅标制造位置，容积待核。','Fabrication zone. Capacity not verified.'],
  mpuv:['可单独检索 cargo 或 personnel。','Search Cargo or Personnel to see alternate pods.'],
  starlancertac:['双炮入口分开显示。','Separate marks for paired mounts.']
 };
 function entries(I,A){
  return I.listed.map(s=>{
   const m=I.profile(s,{module:'medical',medPort:2,medStar:3});
   const k=m.base,p=m.refPlan,a=A.resolve(m);
   const alias=p?.shared||s.base||'',kind=p?.kind||'plan',yr=dates.get(s.id)||'';
   const g=a?.places.flatMap(v=>v.guns)||[];
   const note=issues[k]||(alias?['与 '+I.byId.get(alias).name+' 共用结构。','Uses '+I.byId.get(alias).name+' layout.']:kind==='seat'?['不绘制步行路径。','Seat access only.']:kind==='cabin'?['按功能布置，非舱壁测绘。','Zones, not surveyed walls.']:kind==='surface'?['标注驾乘与操作位置。','Seat and equipment overview.']:['切换楼层或放大查看标记。','Select levels or zoom to inspect.']);
   return {id:s.id,name:s.name,cn:s.zh||s.name,aliases:s.aliases||[],code:s.code.toUpperCase(),alias,kind,yr,levels:m.decks.length,
   slots:g.length,empty:g.filter(g=>g.empty).length,fit:!a?'none':A.data.ships[s.id]?'rated':'base',unknown:g.filter(g=>!g.stock&&!g.empty).length,
   coord:a?.places.filter(t=>!t.pos).length||0,med:!!I.medical[k],core:reviewed.includes(s.id),note,
   src:k==='galaxy'?'galaxy':p&&!p.kind?'guide':s.kind==='surface'?'vehicle':'wiki',
   ref:p?.kind?'':p?.ref||'',wiki:p?.kind&&p?.ref?p.ref:s.name.replaceAll(' ','_')};
  })
 }
 return {entries,dates,byKind,reviewed}
})();
if(typeof module!=='undefined')module.exports=SLRegister;
