'use strict'
// All locations resolve through the same public chart as the live instrument.
// Never persist unrecognised strings (e.g. player hangar names) or destinations.
const path=require('node:path')
const systems={stanton:'斯坦顿',pyro:'派罗',nyx:'尼克斯'}
const markerTypes=new Set(['city','station','outpost'])
function locate(chart,items){
 const map=chart.starMap(items)
 if(!map||!Object.hasOwn(systems,map.system))return null
 const system=map.system
 const choices=[map.city,map.gate,...items.slice(1).reverse(),map.site,map.region,map.body]
 for(const item of choices){
  if(!item)continue
  const p=chart.placeOf(typeof item==='string'?{displayName:item}:item,system)
  const delamar=system==='nyx'&&p?.name==='Delamar'&&p?.body==='Delamar'
  if(!p?.point&&!p?.site&&!delamar)continue
  const name=p.point?.name||p.site?.name||p.name
  if(!name||p.point?.type==='Star')continue
  const body=p.site?.body||p.body||name
  const xyz=p.point?.xyz||(delamar?chart.placeOf({displayName:'Levski'},system)?.point?.xyz:null)||chart.placeOf({displayName:body},system)?.point?.xyz
  const xy=Array.isArray(xyz)&&xyz.slice(0,2).every(Number.isFinite)?xyz.slice(0,2):null
  const type=p.point?.type
  const category=/ (Gateway|Jump Point)$/i.test(name)?'gate':
   (p.site?.area==='orbital'||name==='Levski'||name==='Grim HEX'||/Station$|RestStop/i.test(p.site?.type||''))?'station':
   type==='LandingZone'||p.site?.type==='Landing Zone'?'city':
   type==='Outpost'||p.site?.area==='surface'?'outpost':
   type==='Moon'?'moon':type==='Planet'||name==='Delamar'?'planet':'region'
  return {key:system+':'+name,system,name,zh:p.zh||name,category,body,xy}
 }
 const name=system.slice(0,1).toUpperCase()+system.slice(1)
 return {key:system+':*',system,name,zh:systems[system],category:'system',body:'',xy:[0,0]}
}
function routeLog({current,packaged=false}){
 let chart,mark,cache='',prior=null,candidate,cut=true,parked
 function reset(){
  cut=true;prior=candidate=parked=null;cache='';mark=null
 }
 function position(actor){
  const records=actor?.location?.hierarchy
  if(!Array.isArray(records)||!records.length||records.length>48)return
  const items=records.filter(Boolean).map(r=>typeof r==='string'?{displayName:r}:{id:r.id,displayName:r.displayName||r.display_name})
  const k=JSON.stringify(items)
  if(cache===k)return mark
  cache=k;mark=null
  try{
   if(!chart){
    const base=path.dirname(require('./latitude.cjs').panelEntry(packaged))
    chart=require(path.join(base,'telemetry','star-map.cjs'))
   }
   mark=locate(chart,items)
  }catch{current().chartUnavailable=true}
  return mark
 }
 function observe(raw,at,ship){
  const actor=raw.actor?.state,trip=current()
  const p=position(actor)
  if(!p){reset();return}
  if(!candidate||candidate.key!==p.key)candidate={key:p.key,at}
  // Stabilise quick hierarchy changes. Preserve first and last confirmed
  // samples, never add the missing interval while the user was disconnected.
  if(prior?.key===p.key&&prior.end===markSeen)prior.end=at
  else if(at-candidate.at>=900){
   if(trip.visits.length>=20000){trip.truncated=true;return}
   prior={...p,at:candidate.at,end:at,cut,departures:[],pickups:[]}
   cut=false;trip.visits.push(prior)
  }
  markSeen=at
  const pilot=actor?.crewRole==='ACTOR_CREW_ROLE_PILOT'&&actor.locomotion==='ACTOR_LOCOMOTION_STATE_SEATED'&&!raw.turret
  if(!ship||!pilot||parked&&parked.ship!==ship){parked=null;if(!pilot||!ship)return}
  const down=raw.vehicle?.state?.flight?.state?.isLanded
  if(down===true)parked=prior?.key===p.key&&prior.end===at&&markerTypes.has(prior.category)?{ship,at,visit:prior}:null
  else if(down!==false)parked=null
 }
 let markSeen
 function takeoff(at,key,label){
  if(parked?.ship===key&&at>=parked.at&&at-parked.at<=3500&&parked.visit.departures.length<1000)
   parked.visit.departures.push({key,label,at,confirmed:false})
  parked=null
 }
 return {observe,reset,takeoff}
}
function amendVisit(r,input){
 const visit=r.visits?.[input.index],info=input.value
 if(!visit||!markerTypes.has(visit.category)||!info)return false
 if(input.type==='takeoff'){
  if(!Number.isInteger(info.n)||typeof info.confirmed!=='boolean')return false
  const d=visit.departures?.[info.n]
  if(!d||info.at!==d.at)return false
  d.confirmed=info.confirmed
 }else if(input.type==='pickup'){
  const label=String(info.label||'').trim()
  if(!label||label.length>64||/[<>\x00-\x1f\u007f\u202a-\u202e\u2066-\u2069]/.test(label)||!Number.isSafeInteger(info.at)||info.at<visit.at||info.at>visit.end)return false
  visit.pickups??=[]
  if(visit.pickups.length>=100)return false
  visit.pickups.push({label,at:info.at})
 }else if(input.type==='forgetPickup'){
  const item=Number.isInteger(info.n)&&visit.pickups?.[info.n]
  if(!item||item.at!==info.at||item.label!==info.label)return false
  visit.pickups.splice(info.n,1)
 }else return false
 return true
}
function bounds(range,now){
 if(range==='last'||range==='one')return {start:0,end:now+1}
 if(range==='year')return {start:new Date(new Date(now).getFullYear(),0,1).getTime(),end:now+1}
 if(['1','3','7','30','365'].includes(range))return {start:now-Number(range)*86400000,end:now+1}
}
function clip(r,start,end){
 let first=true,spanIdx=0
 const aboard=r.aboard||[]
 const inRange=x=>x.at>=start&&x.at<end
 const extract=items=>(items||[]).flatMap((x,n)=>inRange(x)?[{...x,n}]:[])
 const visits=(r.visits||[]).flatMap((v,index)=>{
  const departures=extract(v.departures),pickups=extract(v.pickups)
  if((v.end<start||v.at>=end)&&!departures.length&&!pickups.length)return []
  const hit={...v,index,departures,pickups,at:Math.max(start,v.at),end:Math.max(start,Math.min(end,v.end)),cut:first||v.cut}
  // Match the hull across the actual change in hierarchy. Never fill a
  // gap from the previous launch, the next ship, or a selected destination.
  const from=r.visits[index-1]
  if(!hit.cut&&from&&from.end>=start&&v.at>=from.end&&v.at-from.end<=3500){
   while(spanIdx<aboard.length&&aboard[spanIdx].end<v.at)spanIdx++
   const span=aboard[spanIdx]
   const ship=span&&span.at<=from.end?r.ships[span.index]:null
   if(ship)hit.ship={key:ship.key,label:ship.label}
  }
  first=false
  return [hit]
 })
 const durations=new Map()
 for(const {index,at,end:until}of r.aboard||[]){
  const ms=Math.max(0,Math.min(until,end)-Math.max(at,start))
  durations.set(index,(durations.get(index)||0)+ms)
 }
 return {id:r.id,start:Math.max(start,r.start),end:Math.min(end,r.end),chartUnavailable:r.chartUnavailable||false,truncated:!!r.truncated,
  // Only include timestamps in the selected interval. A transaction is a reward
  // solely when the user assigned it to a contract. No balance interpolation.
  log:[
   ...(r.contracts||[]).filter(inRange).map(x=>({at:x.at,kind:'track',title:x.title})),
   ...(r.transactions||[]).filter(inRange).map(x=>({at:x.at,kind:'change',delta:x.delta,
    title:Number.isInteger(x.to)?r.contracts[x.to]?.title||'':''}))
  ].sort((a,b)=>a.at-b.at),
  balance:r.latest!=null&&r.latestAt>=start&&r.latestAt<end?{at:r.latestAt,value:r.latest}:null,
  visits,usage:(r.usage||[]).filter(inRange),fleet:r.ships.map(({key,label,ms},i)=>({key,label,ms:durations.get(i)||(!r.aboard&&r.start>=start&&r.end<end?ms:0)})),legacy:!Array.isArray(r.visits)}
}
module.exports={locate,routeLog,amendVisit,clip,bounds}
