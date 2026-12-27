'use strict'
// Event edges from the same official game stream as the instruments. Never
// synthesize a target lock, kill, explosion, or a recovery from a missing lamp.
const lamps=['misl','hit','prox','pwr','thr','wpn','shld','qdrv','cool','radr']
const levels=new Map([['NOMINAL',0],['MINOR_FLASHING',1],['MINOR_ON',1],['MAJOR_FLASHING',2],['MAJOR_ON',2]])
const fraction=x=>Number.isFinite(x)&&x>=0&&x<=1?x:null
const ratio=g=>g&&Number.isFinite(g.current)&&Number.isFinite(g.max)&&g.max>0?fraction(g.current/g.max):null
const gear=v=>v==='VEHICLE_COMPONENT_DEPLOYMENT_STATE_DEPLOYED'?true:
 v==='VEHICLE_COMPONENT_DEPLOYMENT_STATE_RETRACTED'?false:undefined
function eventLog(emit,get){
 let vital={},low={}
 let hull,health={},lampsAt={},states={},faces=null,previous=null
 function reset(){
  vital={};low={};hull=null;health={};lampsAt={};states={};faces=null;previous=null
 }
 function track(t,id,n,label,power=''){
  if(n==null){delete health[id];return}
  const s=health[id]
  if(!s||s.power!==power){health[id]={n,power};return}
  if(s.n===n)return
  const old=Math.round(s.n*1000)/10,next=Math.round(n*1000)/10
  // Ignore floating-point shimmer. Compare cumulative drift to the last
  // accepted sample so that long gradual damage is still visible.
  if(old===next||Math.abs(n-s.n)<.005&&n!==0&&n!==1)return
  s.n=n
  const down=next<old
  if(s.row&&s.down===down&&t-s.row.end<=2500){
   s.row.to=next;s.row.end=t
  }else{
   s.down=down
   s.row=emit(t,id,label,{from:old,to:next,end:t,...(power?{power}:{})})
  }
 }
 function state(t,id,value,label){
  if(typeof value!=='boolean')return
  if(typeof states[id]==='boolean'&&states[id]!==value)emit(t,id,label,{value})
  states[id]=value
 }
 function vitals(raw,t){
  const active=get()
  const flags=Array.isArray(raw.events?.events)?raw.events.events:[]
  const actorEvent=type=>flags.some(x=>x?.type==='GAME_EVENT_TYPE_ACTOR_'+type)
  if(actorEvent('RESPAWN')||actorEvent('SPAWN')){
   delete health.pilot;vital={};low={}
   if(actorEvent('RESPAWN'))emit(t,'respawn')
  }
  if(actorEvent('DOWNED'))emit(t,'downed')
  const data=raw.actor?.vitals
  for(const key of ['health','hunger','thirst','oxygen']){
   const n=ratio(data?.[key])
   const last=vital[key]
   if(n===null){delete vital[key];delete low[key];continue}
   const entry=(active.vitals[key]??={sum:0,ms:0})
   const val=n*100
   if(last){
    const dt=t-last.t
    entry.sum+=(last.val+val)*.5*dt
    entry.ms+=dt
   }
   vital[key]={val,t}
   if(key!=='hunger'&&key!=='thirst')continue
   if(val<20){
    const v=low[key]??=emit(t,key,'',{end:t,min:val})
    if(v){v.end=t;v.min=Math.min(v.min,val)}
   }else if(low[key]){
    low[key].end=t;low[key].recovered=true;delete low[key]
   }
  }
  track(t,'pilot',ratio(data?.health),'')
  if(actorEvent('DEAD')){delete health.pilot;vital={};low={}}
 }
 function observe(raw,t,key,label){
  const v=raw.vehicle?.state
  if(raw.actor?.state&&(key||raw.actor.state.locomotion==='ACTOR_LOCOMOTION_STATE_ON_FOOT')){
   if(previous!==null&&!!previous!==!!key)emit(t,key?'board':'exit',key?label:previous)
   previous=key?label:''
  }
  vitals(raw,t)
  if(!key||key!==hull){
   hull=key||null;health={pilot:health.pilot};lampsAt={};states={};faces=null
  }
  if(!key)return
  const off=v.power?.powerplants===false
  const shieldOff=off||v.power?.shieldGenerators===false||v.power?.shieldEmitters===false
  const a=v.annunciators
  for(const id of lamps){
   const last=lampsAt[id],code=a?.[id]
   if(typeof code!=='string')continue
   const rawState=code.replace(/^ANNUNCIATOR_STATE_/,'')
   if(rawState==='OFF'||off&&(id==='radr'||id==='shld'||id==='wpn')||id==='shld'&&shieldOff||
    id==='radr'&&v.power?.sensors===false||id==='wpn'&&v.power?.weapons===false){delete lampsAt[id];continue}
   const level=levels.get(rawState)
   if(level===undefined||last===level)continue
   lampsAt[id]=level
   if(!last&&!level)continue
   emit(t,'signal',label,{signal:id,level,prior:last??null})
  }
  track(t,'hull',fraction(v.health),label)
  track(t,'shield',fraction(v.shields?.level),label,shieldOff?'off':'')
  const now=v.shields?.faces
  if(!shieldOff&&Array.isArray(now)&&now.length>0&&now.length<=8&&now.every(x=>fraction(x)!==null)){
   if(faces?.length===now.length&&v.shields.level!==0)
    now.forEach((n,i)=>{if(n===0&&faces[i]>0)emit(t,'face',label,{index:i+1})})
   faces=now.slice()
  }else faces=null
  state(t,'mainPower',v.power?.powerplants,label)
  state(t,'shieldsPower',typeof v.power?.shieldGenerators==='boolean'&&typeof v.power?.shieldEmitters==='boolean'?!shieldOff:null,label)
  state(t,'gear',gear(v.flight?.state?.gear),label)
  const qt=String(v.quantumTravel?.state||'').replace(/^QUANTUM_TRAVEL_STATE_/,'')
  if(qt&&qt!=='UNSPECIFIED'){
   const active=qt==='TRAVELING'
   if(states.jump!==active&&(states.jump!=null||active))
    emit(t,'jump',label,{value:active,initial:states.jump==null})
   states.jump=active
  }
 }
 return {observe,reset}
}
module.exports={eventLog}
