'use strict';
const fs=require('node:fs'),path=require('node:path');
const load=n=>require('../local-inputs/uex-'+n+'.json').data;
const dir=path.join(__dirname,'../MERIDIAN-1.2/app/src/');
const map=require('../local-inputs/map-points.json'),raw=require('../star-big-title-0.3.0/src/data/locations.json');
const ships=require(dir+'telemetry/ship-catalog.cjs');
const minerals=require('../local-inputs/minerals.json');
const dictionary=Object.fromEntries(Object.values(raw).filter(x=>x.zh).map(x=>[x.en,x.zh]));
const names={...dictionary,'Area18':'十八区',Levski:'列夫斯基',Crusader:'十字军',microTech:'微科星',ArcCorp:'弧光星',Hurston:'赫斯顿',Orison:'奥里森',Lorville:'洛维尔','New Babbage':'新巴贝奇',Orbituary:'轨道讣闻站','Ruin Station':'废墟空间站',Checkmate:'死局空间站','Checkmate Station':'死局空间站',Delamar:'德拉玛','Seraphim Station':'炽天使空间站'};
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const normPort=s=>norm(s).replace(/^(checkmate)station$/,'$1').replace(/(gateway)(stanton|pyro|nyx)$/,'$1');
const zones={'Orison':['奥古斯特·邓洛太空港','August Dunlow Spaceport'],'Area18':['莱克纪念太空港','Riker Memorial Spaceport'],'Lorville':['提萨太空港','Teasa Spaceport'],'New Babbage':['新巴贝奇星际太空港','New Babbage Interstellar Spaceport']};
const points=map.filter(([s,n,t])=>['LandingZone','Planet','Moon'].includes(t)||n==='Levski'||/Gateway$|Station$|Harbor$|Station (?:Alpha|Theta|Lambda|Delta|BRK-.+)$|Orbituary|Baijini Point|Port Tressler|Checkmate$|Grim HEX|GrimHEX/i.test(n)).filter(z=>z[2]!=='unknown'&&!/Wikelo/.test(z[1])).map(([system,name,type,body,x,y,z])=>({system,name,zh:names[name]||'',type,body,xyz:[x,y,z],port:zones[name]}));
const stations=require(dir+'telemetry/service-catalog.cjs').stations;
const terminals=load('terminals').filter(t=>t.is_available_live===1&&['Stanton','Pyro','Nyx'].includes(t.star_system_name));
const buys=load('vehicles_purchases_prices_all'),vehicles=load('vehicles'),market=load('commodities_prices_all');
const places={},terminalMap=new Map();
for(const t of terminals){
 const site=t.space_station_name||t.city_name;
 if(!site||t.outpost_name)continue;
 const key=norm(t.star_system_name)+'/'+normPort(site);
 const g=places[key]??={name:site,planet:t.planet_name,shops:[],ships:[],sell:[],buy:[]};
 terminalMap.set(t.id,{g,t});
}
for(const x of buys){
 const t=terminalMap.get(x.id_terminal);
 if(!t||!(x.price_buy>0))continue;
 const m=vehicles.find(y=>y.id===x.id_vehicle),a=ships.find(y=>norm(y.name)===norm(x.vehicle_name));
 t.g.ships.push([x.vehicle_name,a?.nameZh||'',x.price_buy,m?.company_name||a?.manufacturer||'',x.terminal_name,x.date_modified]);
}
for(const x of market){
 const t=terminalMap.get(x.id_terminal);
 if(!t)continue;
 for(const mode of ['sell','buy']){
  const price=x['price_'+mode];if(!(price>0))continue;
  t.g[mode].push([x.commodity_name,price,x.terminal_name,x.date_modified]);
 }
}
for(const [key,g] of Object.entries(places)){
 for(const a of ['ships','sell','buy'])g[a].sort((a,b)=>a[0].localeCompare(b[0]));
 if(!g.ships.length&&!g.sell.length&&!g.buy.length)delete places[key];
}
for(const p of points){
 const k=p.system+'/'+normPort(p.name);
 const market=places[k];if(market)p.shop=k;
 const loc=stations.find(s=>norm(s.system)===p.system&&normPort(s.name)===normPort(p.name));
 if(loc){p.repair=true;p.dock=loc.docking;p.refuel=loc.refuel}
 if(!p.body&&market?.planet)p.body=market.planet;
}
const language={Hydrogen:'氢',Methane:'甲烷',Chlorine:'氯',Titanium:'钛',Silicon:'硅',Quartz:'石英',Aluminium:'铝',Aluminum:'铝',Corundum:'刚玉',Tungsten:'钨',Astatine:'砹',Iodine:'碘',Helium:'氦',Fluorine:'氟',Gold:'黄金',Silver:'白银',Copper:'铜',Iron:'铁',Tin:'锡',Ice:'冰',Carbon:'碳',Argon:'氩',Cobalt:'钴',Nitrogen:'氮',Mercury:'汞',Diamond:'钻石',Beryl:'绿柱石',Steel:'钢材',Waste:'废料',Scrap:'废金属',Stims:'兴奋剂','Medical Supplies':'医疗物资','Recycled Material Composite':'回收复合材料','Construction Materials':'建筑材料','Distilled Spirits':'蒸馏酒','Agricultural Supplies':'农用物资','Pressurized Ice':'加压冰','Hydrogen Fuel':'氢燃料','Quantum Fuel':'量子燃料','Fresh Food':'生鲜食品','Processed Food':'加工食品',Organics:'有机物',Ammonia:'氨',Potassium:'钾',Tritium:'氚',Quantainium:'量子矿',Agricium:'农神矿',Hadanite:'哈达奈特',Laranite:'拉蓝石',Bexalite:'贝克斯石',Taranite:'塔拉石',Borase:'硼矿'};
Object.assign(language,{"Beryl":"绿柱石","Titanium":"钛","Copper":"铜","Silicon":"硅","Agricium":"艾格瑞金属","Corundum":"刚玉","Hephaestanite":"火神石","Feynmaline":"熵瞬晶","Glacosite":"冰碛棉","Beradom":"冰蓝珀","Aphorite":"紫钠水晶","Dolivine":"暗橄榄石","Hadanite":"哈丹水晶","Riccite":"钰石","Stileron":"稀钛铁","Laranite":"砬兰石","Taranite":"塔兰导电石","Tungsten":"钨","Gold":"金","Quartz":"石英","Janalite":"加纳石","Bexalite":"贝沙电气石","Borase":"波射石","Carinite":"科力晶","Jaclium":"杰金","Saldynium":"烁迪银","Torite":"托莱特","Sadaryx":"萨达瑞克斯","Ouratite":"欧拉石","Aslarite":"阿斯拉石","Lindinium":"林迪金属","Savrilium":"萨弗里金属","Quantainium":"量子矿"});
const output={points,places,language,...minerals};
fs.writeFileSync(dir+'renderer/v5/atlas-data.js','// Local reference only. UEX public terminal quotes, SCMINER 5.0 presence, Citadel signatures. See sources.md.\nconst AtlasData='+JSON.stringify(output)+';\n');
console.log('atlas',points.length,'places',Object.keys(places).length,'vessels',Object.values(places).reduce((s,a)=>s+a.ships.length,0),'mineral sites',Object.keys(minerals.locations).length);
console.log('dealers',Object.keys(places).filter(k=>places[k].ships.length).map(k=>[k,places[k].ships.length,points.find(p=>p.shop===k)?.name]));
console.log('Crusader',points.filter(a=>a.body==='Crusader').map(z=>z.name), 'moons',points.filter(z=>z.type==='Moon').length);
