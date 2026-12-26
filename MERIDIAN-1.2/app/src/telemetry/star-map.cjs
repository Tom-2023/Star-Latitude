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
// Keep the old local labels searchable without emitting them in the chart.
for(const [alias,id] of [['代码尔','Stanton2b'],['戴玛','Stanton2b'],['代马尔','Stanton2b'],['格里姆黑克斯','GrimHEX']])lookup.set(norm(alias),names[id]);
lookup.set(norm('德拉马'),['Delamar','德拉玛']);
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
// Per-vehicle odometer, based solely on valid consecutive samples. A missing
// destination may hide the chart leg but never the percentage or fuel delta.
// Values are observed percentages of the tank, not litres or a drive rating.
function quantumMeter(){
 let run=null,prior=null,receipt=null;
 const valid=x=>Number.isFinite(x)&&x>=0&&x<=1e14;
 function reset(){run=prior=receipt=null}
 function sample(q,fuel,now){
  if(!q){reset();return}
  const flying=q.state==='TRAVELING',target=norm(q.dest||''),reading=valid(fuel)&&fuel<=100?fuel:null;
  if(!flying){
   if(run?.seen&&now-run.at<=1400){
    const atGoal=run.length>0&&run.remaining===0;
    receipt={at:now,stats:{...run.stats,completed:atGoal}};
    if(reading!=null&&run.base!=null&&reading<=run.base)receipt.stats.spentPct=+(run.base-reading).toFixed(3)
   }
   run=null;prior={at:now,reading,target,distance:q.remainingM,aligned:q.state==='ALIGNING'};
   if(receipt&&now-receipt.at<=6500&&now>=receipt.at&&!prior.aligned)q.lastLeg=receipt.stats;
   else receipt=null;
   return
  }
  receipt=null;
  const distance=q.remainingM;
  if(run&&(now<run.at||now-run.at>1700||(target&&run.target&&run.target!==target)||
   (valid(distance)&&run.seen&&distance>run.remaining+Math.max(5000,run.length*.003)))){run=null;prior=null}
  if(!run){
   const fresh=prior&&now>=prior.at&&now-prior.at<=1300&&!(target&&prior.target&&target!==prior.target);
   const aligned=fresh&&prior.aligned&&valid(prior.distance)&&prior.distance>0&&valid(distance)&&prior.distance>=distance&&prior.distance<=distance*1.1+20000;
   run={target,at:now,start:now,length:aligned?prior.distance:null,seen:false,base:fresh&&prior.reading!=null?prior.reading:reading,partial:!fresh,remaining:null};
  }
  prior=null;
  if(!run.target&&target)run.target=target;
  if(!valid(distance)){
   if(run.seen&&now-run.at<=700){q.travelProgress=run.stats.progress;q.leg={...run.stats,held:true}}
   return
  }
  if(!run.seen){
   if(run.length==null&&distance<=0)return;
   if(run.length==null)run.length=distance;
   run.start=now;run.initial=distance;run.seen=true;
  }
  if(reading!=null&&run.base==null){run.base=reading;run.partial=true}
  if(reading!=null&&run.base!=null&&reading>run.base+.03)run.invalidFuel=true;
  run.at=now;run.remaining=Math.min(run.remaining??distance,distance);
  const progress=Math.min(1,Math.max(0,1-run.remaining/run.length)),seconds=(now-run.start)/1000;
  const used=reading!=null&&!run.invalidFuel&&run.base!=null?Math.max(0,run.base-reading):null;
  const covered=run.length-run.remaining,speed=seconds>=1&&run.initial>run.remaining?(run.initial-run.remaining)/(seconds*1000):null;
  const stats={progress,partial:run.partial,seconds:+seconds.toFixed(1),km:Math.round(covered/1000)};
  if(speed!=null)stats.kmps=+speed.toFixed(1);
  if(used!=null)stats.spentPct=+used.toFixed(3);
  // Extrapolate only once enough fuel and distance have actually been observed.
  if(used!=null&&used>=.05&&seconds>=2&&progress>=.15&&progress<1&&!run.partial){
   stats.projectedPct=+(used/progress).toFixed(2)
  }
  q.travelProgress=progress;q.leg=run.stats=stats
 }
 return {reset,sample}
}
function trackRoute(){
 const meter=quantumMeter();
 let leg=null,last=null,previous=null,entry=null;
 function reset(){meter.reset();leg=previous=last=entry=null}
 function update(m,raw,now=Date.now()){
  const ship=m.ship?.className||m.ship?.name;
  if(!ship||!m.flags?.hasVehicle){reset();return}
  if(last&&(last.ship!==ship||now<last.now||now-last.now>1700))reset();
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
  if(last?.system&&map?.system&&last.system!==map.system)meter.reset();
  meter.sample(qt,m.resources?.qf??qt?.fuel,now);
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
     leg={system,origin:from,originName:from?(previous.site||previous.place||from):'',originZh:from?(previous.zh||''):'',target:key,start:rem};previous=null;
    }
    const progress=qt.travelProgress??(leg.start>0?Math.max(0,Math.min(1,1-rem/leg.start)):null);
    if(!map)m.location.map={system,place:'',body:'',level:'system'};
    Object.assign(m.location.map,{origin:leg.origin,...(leg.originName?{originName:leg.originName,originZh:leg.originZh}:{}),destination:gateway(system,goal.name)||goal.body,destName:goal.name.slice(0,120),destZh:goal.zh,progress});
   }
  }
  last={ship,now,system,traveling:active};
 }
 return {reset,update};
}
// Location hierarchy can confirm a different system, but cannot time a jump tunnel.
module.exports={starMap,trackRoute,placeOf,norm,quantumMeter};