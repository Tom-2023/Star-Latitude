// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
const places5=require('../renderer/v5/sites-5.js');
const {info,names}=require('./chart-index.cjs');
const norm=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'');
const systems={stanton:['stanton','斯坦顿','史丹顿'],pyro:['pyro','派罗','佩罗'],nyx:['nyx','尼克斯']};
const lookup=new Map();
for(const [id,[en,zh]] of Object.entries(names)){
 for(const k of [id,en,zh])if(k)lookup.set(norm(k),[en,zh]);
}
for(const [k,en,zh] of [['十八区','Area18','18区'],['赤天使空间站','Seraphim Station','炽天使空间站'],['奥利森','Orison','奥里森'],['Riker Memorial Spaceport','Riker Memorial Spaceport','莱克纪念太空港'],['Stanton3_Area18_Central','Area18 Central','18区中心']])lookup.set(norm(k),[en,zh]);
const StationGuide=require('../renderer/v5/station-guide.js');
const points={};
for(const [sys,list] of Object.entries(info)){
 points[sys]=new Map(Object.values(list).filter(Boolean).map(r=>[norm(r.name),r]));
}
const systemName=(item={})=>Object.keys(systems).find(s=>systems[s].some(k=>[item.id,item.displayName,item.display_name].some(v=>norm(v).replace(/(?:solarsystem|system|star|星系)$/,'')===k)));
function placeOf(item,system){
 const id=item?.id,display=item?.displayName||item?.display_name||'';
 const [en,zh]=lookup.get(norm(id))||lookup.get(norm(display))||[display||id||'',''];
 const point=points[system]?.get(norm(en));
 const site=places5.find(system,en),world=places5.bodyName(en)
 const name=point?.name||site?.name||en;
 let body=point?.body||site?.planet||'';
 if(['Delamar','Levski'].includes(name))body='Delamar';
 if(/^Area ?18|Riker Memorial|Adira Falls|CityFlight/i.test(name))body='ArcCorp';
 return {name,zh:places5.bodies[world]?.[2]||site?.zh||zh||point?.zh||'',body,point,site};
}
// Resolve only gates that really exist in the active system. A bare system name is ambiguous.
function gateway(system,text){
 const k=norm(text);
 if(!k||!points[system])return '';
 for(const [key,zh] of [['Stanton','斯坦顿'],['Pyro','派罗'],['Nyx','尼克斯'],['Terra','泰拉']]){
  const name=key+' Gateway';
  if(!points[system].has(norm(name)))continue;
  if([name,key+' Jump Point',key+' Jump Gate',key+' Gateway Station',zh+'星门',zh+'星门站',zh+'星门空间站'].some(s=>norm(s)===k))return name;
 }
 return ''
}
function anchor(m){
 return gateway(m?.system,m?.gate)||gateway(m?.system,m?.site)||gateway(m?.system,m?.place)||m?.body||''
}
function starMap(hierarchy){
 if(!Array.isArray(hierarchy)||!hierarchy.length)return null;
 const system=systemName(hierarchy[0]);if(!system)return null;
 const places=hierarchy.slice(1).map(p=>placeOf(p,system)),last=places.at(-1);
 const body=places.slice().reverse().find(p=>p.body)?.body||'';
 const region=places.find(p=>p.name!==body&&p.point?.type==='Moon')?.name||((last?.site?.body&&last.site.body!==body)?last.site.body:'');
 const place=(last?.name||'').slice(0,120),zh=(last?.zh||'').slice(0,80);
 const area18=places.some(p=>/^(area ?18|riker memorial|adira falls|cityflight|arccorp plaza)/i.test(p.name));
 const city=system==='nyx'&&hierarchy.some(it=>/levski|列[夫弗]斯基|利[夫物]斯基/i.test([it?.id,it?.displayName,it?.display_name].join(' ')))?'Levski':'';
 const site=area18?'Area18':places.slice().reverse().find(p=>p.name!==body&&p.name!==region&&p.name)?.name;
 const level=site?'site':region?'moon':body?'body':'system';
 const station=StationGuide.detect(hierarchy.slice(1).flatMap(p=>[p?.id,p?.displayName,p?.display_name]),system);
 const gate=places.map(p=>gateway(system,p.name)).find(Boolean);
 return {system,body,place,zh,level,...(gate?{gate}:{}),...(station?{stationId:station.id}:{}),...(city?{city}:{}),region:region||'',site:String(site||'').slice(0,120)};
}
function trackRoute(){
 let leg=null,last=null,previous=null,entry=null;
 function reset(){leg=previous=last=entry=null}
 function update(m,raw,now=Date.now()){
  const ship=m.ship?.className||m.ship?.name;
  if(!ship||!m.flags?.hasVehicle){reset();return}
  if(last&&(last.ship!==ship||now-last.now>1700))reset();
  const map=m.location.map,qt=m.quantum,q=raw?.vehicle?.state?.quantumTravel;
  const active=qt?.state==='TRAVELING';
  const system=map?.system||last?.system;
  // Use a known, continuous system transition only to set the camera. This is
  // never a jump event, a tunnel timer or a claim about absolute coordinates.
  const arrival=anchor(map);
  if(last?.system&&map?.system&&last.system!==map.system){
   const gate=gateway(map.system,last.system+' Gateway');
   leg=previous=null;entry=gate?{gate,when:now}:null
  }
  if(arrival||(entry&&now-entry.when>90000))entry=null;
  if(map&&entry&&!active)map.entryGate=entry.gate;
  if(!active){
   leg=null;
   if(arrival||map?.entryGate)previous={...map,when:now};else if(previous&&now-previous.when>1500)previous=null;
  }else{
   const system=map?.system||leg?.system||previous?.system;
   const goal=placeOf(q?.destination||{displayName:qt?.dest},system),key=norm(goal.name);
   const rem=qt.remainingM;
   if(!key||!system||!Number.isFinite(rem)||rem<0||rem>1e14){leg=null;previous=null}
   else{
    if(!leg||leg.target!==key||leg.system!==system||rem>leg.start*1.01+1000){
     const from=!last?.traveling&&previous?.system===system&&now-previous.when<1800?anchor(previous)||previous.entryGate||'':'';
     entry=null;
     leg={system,origin:from,target:key,start:rem};previous=null;
    }
    const progress=leg.start>0?Math.max(0,Math.min(1,1-rem/leg.start)):null;
    if(!map)m.location.map={system,place:'',body:'',level:'system'};
    Object.assign(m.location.map,{origin:leg.origin,destination:gateway(system,goal.name)||goal.body,destName:goal.name.slice(0,120),destZh:goal.zh,progress});
   }
  }
  last={ship,now,system,traveling:active};
 }
 return {reset,update};
}
// Location hierarchy can confirm a different system, but cannot time a jump tunnel.
module.exports={starMap,trackRoute,placeOf,norm};