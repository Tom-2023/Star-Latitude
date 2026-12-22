// Star Latitude, Pilot 04b. Local reference subset for the public build. See SOURCES.md.
'use strict';
// 5.0 local place index. See SOURCES.md. Public names and approximate local references only.
// Rows: system, body, label, zh, kind, area, sources, occurrence, status, lat, lon, qt marker, named.
const SiteGuide5=(()=>{
 const bodies={"Nyx I":["nyx","","尼克斯 I","Nyx1"],"Nyx II":["nyx","","尼克斯 II","Nyx2"],"Nyx III":["nyx","","尼克斯 III","Nyx3"],"Pyro I":["pyro","","派罗 I","Pyro1"],"Monox":["pyro","","殁氧星","Pyro2"],"Bloom":["pyro","","盛放星","Pyro3"],"Pyro IV":["pyro","","派罗 IV","Pyro4"],"Pyro V":["pyro","","派罗 V","Pyro5"],"Ignis":["pyro","Pyro V","伊格尼斯","Pyro5a"],"Vatra":["pyro","Pyro V","瓦塔拉","Pyro5b"],"Adir":["pyro","Pyro V","阿迪尔","Pyro5c"],"Fairo":["pyro","Pyro V","法伊罗","Pyro5d"],"Fuego":["pyro","Pyro V","弗果","Pyro5e"],"Vuur":["pyro","Pyro V","伏尔","Pyro5f"],"Terminus":["pyro","","端点星","Pyro6"],"Hurston":["stanton","","赫斯顿","Stanton1"],"Arial":["stanton","Hurston","艾瑞尔","Stanton1a"],"Aberdeen":["stanton","Hurston","阿伯丁","Stanton1b"],"Magda":["stanton","Hurston","玛格达","Stanton1c"],"Ita":["stanton","Hurston","依塔","Stanton1d"],"Crusader":["stanton","","十字军","Stanton2"],"Cellin":["stanton","Crusader","赛琳","Stanton2a"],"Daymar":["stanton","Crusader","代码尔","Stanton2b"],"Yela":["stanton","Crusader","耶拉","Stanton2c"],"ArcCorp":["stanton","","弧光星","Stanton3"],"Lyria":["stanton","ArcCorp","莉瑞雅","Stanton3a"],"Wala":["stanton","ArcCorp","瓦菈","Stanton3b"],"microTech":["stanton","","微科星","Stanton4"],"Calliope":["stanton","microTech","卡利俄佩","Stanton4a"],"Clio":["stanton","microTech","克利俄","Stanton4b"],"Euterpe":["stanton","microTech","欧忒耳佩","Stanton4c"],"Delamar":["nyx","","德拉马","Delamar"]};
 const types={"Outpost":"前哨站","Security Outpost":"安保哨站","Mining Base":"矿区","Campsite":"营地","Cave":"洞穴","Unoccupied Territory":"未占领区域","Meteorite":"陨石","Probe":"探测器","Wreck":"残骸","AsteroidBase":"小行星基地","Underground Facility":"地下设施","Onyx Facility":"奥尼克斯设施","Survey Site":"勘察点","Outlaw Supply Cache":"补给藏点","Forward Operating Base":"前线基地","Colonial Bunker":"殖民地堡","River":"河流","Comm Array":"通信阵列","Misc":"其他","Mission Area":"任务区域","Drug Lab":"制毒点","Derelict Settlement":"废弃聚落","Distribution Center":"配送中心","Planetary Alignment Facility":"校准站","Scrapyard":"废料场","Animal Area":"动物分布区","Racetrack":"赛道","Racetrack (Community)":"社区赛道","Easteregg":"彩蛋","Landing Zone":"着陆区","Orbital Station":"轨道站","Orbital Laser Platform":"轨道激光平台","Spaceport":"空港","Prison":"监狱","Abandoned Outpost":"废弃前哨站","Ground Activation Platform":"地面激活平台","RestStop":"服务站","Unknown":"其他点位","Station":"空间站","Gateway":"星门空间站","Landmark":"地标","Location":"地点","Asteroid Field":"小行星区","Asteroid Belt":"小行星带","Asteroid":"小行星","Manmade":"人工设施","Manmade_VisibleOnInteraction":"交互设施","NavPoint":"航标","Event":"活动地点","Object Container":"区域标记","Platform":"平台","Multiple":"多用途地点","City":"城市"};
 const raw=[
["nyx","","People's Service Station Alpha","人民服务站 阿尔法","Station","orbital",7,1,"known",null,null,0,true],
["nyx","","People's Service Station Delta","人民服务站 德尔塔","Station","orbital",7,1,"known",null,null,0,true],
["nyx","","People's Service Station Lambda","人民服务站 拉姆达","Station","orbital",7,1,"known",null,null,0,true],
["nyx","","People's Service Station Theta","人民服务站 西塔","Station","orbital",7,1,"known",null,null,0,true],
["nyx","","Pyro Gateway","派罗星门空间站","Gateway","orbital",6,1,"reference",null,null,0,false],
["nyx","","Stanton Gateway","斯坦顿星门空间站","Gateway","orbital",7,1,"reference",null,null,0,false],
["nyx","Delamar","Levski","列夫斯基","Landing Zone","orbital",7,1,"known",null,null,1,true],
["pyro","","Checkmate","死局空间站","RestStop","orbital",7,1,"known",null,null,0,true],
["pyro","","Gaslight","煤气灯空间站","RestStop","orbital",7,1,"known",null,null,0,true],
["pyro","","Nyx Gateway","尼克斯星门空间站","Gateway","orbital",7,1,"reference",null,null,0,false],
["pyro","","Stanton Gateway","斯坦顿星门空间站","Gateway","orbital",7,1,"reference",null,null,0,false],
["pyro","Bloom","Orbituary","轨道讣闻站","Orbital Station","orbital",7,1,"known",null,null,1,true],
["pyro","Terminus","Ruin Station","废墟空间站","Orbital Station","orbital",7,1,"new",null,null,1,true],
["stanton","","ARC-L1 Wide Forest Station","弧-L1 广袤森林站","Station","orbital",6,1,"known",null,null,0,true],
["stanton","","Terra Gateway","泰拉星门空间站","Gateway","orbital",7,1,"known",null,null,0,true],
["stanton","","Nyx Gateway","尼克斯星门空间站","Gateway","orbital",6,1,"reference",null,null,0,false],
["stanton","","Pyro Gateway","派罗星门空间站","Gateway","orbital",7,1,"reference",null,null,0,false],
["stanton","ArcCorp","Area18","十八区","Landing Zone","surface",7,1,"known",null,null,1,true],
["stanton","ArcCorp","Baijini Point","拜基尼站","Orbital Station","orbital",7,1,"known",null,null,1,true],
["stanton","ArcCorp","Riker Memorial Spaceport","","Manmade","other",2,1,"reference",null,null,0,false],
["stanton","Crusader","Orison","奥里森","Landing Zone","surface",7,1,"known",null,null,1,true],
["stanton","Crusader","Seraphim Station","赤天使空间站","Orbital Station","orbital",7,1,"known",null,null,1,true],
["stanton","Daymar","Covalex Shipping Hub Gundo","科瓦莱克冈多货运中心","Orbital Station","orbital",5,1,"known",null,null,1,true],
["stanton","Daymar","Lamina OLP","拉米纳轨道激光平台","Orbital Laser Platform","orbital",5,1,"known",null,null,0,true],
["stanton","Daymar","Onyx Facility S2B1","玛瑙 设施 S2B1","Onyx Facility","surface",1,1,"known",null,null,0,true],
["stanton","Hurston","Everus Harbor","埃弗勒斯港","Station","orbital",6,1,"known",null,null,0,true],
["stanton","Hurston","Lorville","洛维尔","Landing Zone","surface",7,1,"known",null,null,1,true],
["stanton","Yela","Grim HEX","格里姆黑克斯","Landing Zone","orbital",7,1,"known",null,null,1,true],
["stanton","microTech","New Babbage","新巴贝奇","Landing Zone","surface",7,1,"known",null,null,1,true],
["stanton","microTech","Port Tressler","特雷斯勒港","Orbital Station","orbital",7,1,"known",null,null,1,true]];
 const norm=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'');
 const byBody=new Map(),byName=new Map();
 const systems={stanton:'斯坦顿',pyro:'派罗',nyx:'尼克斯'};
 const aliases={daymar:['戴玛尔','代码尔','戴玛','代马尔'],levski:['利物斯基','利夫斯基','列夫斯基'],area18:['18区','十八区'],orison:['奥利森','奥迪森'],seraphimstation:['赤天使','炽天使'],ruinstation:['废墟站'],rupturaolp:['Rupture OLP'],orbituary:['讣闻站','轨道讣告']};
 const bodiesByName=new Map();
 for(const [name,[sys,planet,zh,internal]] of Object.entries(bodies)){
  for(const value of [name,zh,internal,...aliases[norm(name)]||[]])bodiesByName.set(norm(value),name)
 }
 const bodyName=value=>bodiesByName.get(norm(value))||'';
 const rows=raw.map(([system,body,name,zh,type,area,src,count,status,lat,lon,qt,named],id)=>{
  const ref=bodies[body],planet=ref?.[1]||body;
  const row={id,system,body,name,zh,type,area,src,count,status,lat,lon,qt,named,planet};
  row.key=[name,zh,type,types[type],...(aliases[norm(name)]||[])].map(norm).join(' ');
  if(body){if(!byBody.has(body))byBody.set(body,[]);byBody.get(body).push(row)}
  if(named)for(const label of [name,zh,...aliases[norm(name)]||[]]){
   if(!label)continue;const key=system+'|'+norm(label);
   if(byName.has(key)&&byName.get(key)!==row)byName.set(key,null);else byName.set(key,row)
  }
  return row
 });
 const find=(sys,name)=>byName.get(String(sys||'').toLowerCase()+'|'+norm(name))||null;
 const search=(sys,body,q='',area='',named=false)=>{
  const k=norm(q),b=bodyName(body);
  if(body&&!b)return [];
  return ((b?byBody.get(b):rows)||[]).filter(x=>(!sys||sys===x.system)&&(!area||x.area===area)&&(!named||x.named)&&(!k||x.key.includes(k)))
 };
 return {bodies,systems,types,rows,find,search,bodyName,norm}
})();
if(typeof module!=='undefined')module.exports=SiteGuide5;
