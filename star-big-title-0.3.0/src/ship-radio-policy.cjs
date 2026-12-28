'use strict'
// Only the live GameTelemetryService feeds this module. No action request,
// replay, stored ledger entry or guessed explosion can trigger an announcement.
const powerKeys=['powerplants','engines','weapons','coolers','lifeSupport','gravityGenerators','sensors','shieldGenerators','shieldEmitters']
const shutdown=[...powerKeys,'lightsEnabled']
const shieldSteps=[10,20,30,40,50]
const hullSteps=['hullFinal','hullLow','hullMusic']
const keys=['income','eason','startup',...shutdown,...shieldSteps.map(n=>'shield'+n),...hullSteps]
const thresholds={hullFinal:3,hullLow:10,hullMusic:20}
const defaults=()=>({
 language:'auto',voice:'',effect:'radio',volume:75,
 rows:Object.fromEntries(keys.map(key=>[key,{
  enabled:false,file:'',voice:'',mode:key==='income'?'ding':key==='hullMusic'||key==='hullFinal'?'file':'speech',
  ...(Object.hasOwn(thresholds,key)?{at:thresholds[key]}:{}),
  ...(key==='hullMusic'?{minutes:0}:key==='hullFinal'?{slow:false}:{})
 }]))
})
function balance(value){
 if(typeof value==='number'&&!Number.isSafeInteger(value))return null
 if(!['string','bigint','number'].includes(typeof value)||!/^\d{1,19}$/.test(String(value)))return null
 const n=BigInt(value)
 return n>=0n&&n<=9223372036854775807n?n:null
}
const ratio=x=>Number.isFinite(x)&&x>=0&&x<=1?x*100:null
const margin=.0001 // float32 around exact percentage points
const freshMs=1250
function detector(){
 let number,seenAt,world,account,ship
 function reset(){number=seenAt=world=account=ship=undefined}
 function forget(key){
  if(key==='income')account=undefined
  ship?.armed.delete(key)
  ship?.states.delete(key==='startup'?'powerplants':key)
 }
 function money(actor,enabled){
  const name=typeof actor?.playerName==='string'?actor.playerName.trim():''
  const n=balance(actor?.uecBalance)
  // The scalar proto3 field also reads 0 before the server sends a balance.
  // Never promote that placeholder to an opening balance.
  if(!enabled||!name||n===null||!n){account=undefined;return}
  if(account?.name!==name)account={name}
  if(account.pending!==n){account.pending=n;return}
  if(account.total===n)return
  const before=account.total
  account.total=n
  if(before!==undefined&&n>before)return {key:'income',amount:String(n-before)}
 }
 function tick(raw,rows,now){
  const events=[]
  const n=raw?.header?.sequence
  if(raw?.game?.state!=='GAME_STATE_IN_GAME'||!raw?.actor?.state||raw.game.menuOpen||
    raw.replay||raw.isReplay||raw.game.replay||raw.game.isReplay||raw.header?.replay||raw.header?.isReplay||
    !/^\d{1,20}$/.test(String(n))||typeof n==='number'&&!Number.isSafeInteger(n)){
   reset();return {events,stop:true,stopIncome:true}
  }
  const seq=BigInt(n)
  if(number!==undefined&&seq<=number)return null
  const a=raw.actor.state,v=raw.vehicle?.state
  const scene=JSON.stringify([raw.game.debug?.shardId,raw.game.gameMode,a.playerName])
  let stop=scene!==world||now-seenAt>freshMs||now<seenAt
  if(stop){ship=account=undefined}
  number=seq;seenAt=now;world=scene
  const credit=money(a,rows.income.enabled)
  if(credit)events.push(credit)
  const stopIncome=!account||stop
  if(!v||v.type!=='VEHICLE_TYPE_SPACESHIP'||(!v.className&&!v.name)||a.locomotion!=='ACTOR_LOCOMOTION_STATE_SEATED'||
     a.incapacitated||a.dead||raw.actor.vitals?.health===0||v.health===0){
   ship=undefined
   return {events,stop:true,stopIncome}
  }
  const token=JSON.stringify([v.className,v.name,a.crewRole,a.seatName,!!raw.turret])
  if(ship?.token!==token){
   stop=true
   ship={token,states:new Map(),armed:new Map()}
  }
  function crossing(key,value,at){
   if(value===null){ship.armed.delete(key);return false}
   const ready=ship.armed.get(key)
   if(value>at+margin){
    if(ready===undefined||value>=at+Math.min(2,(100-at)/2)-margin)ship.armed.set(key,true)
    return false
   }
   ship.armed.set(key,false)
   return ready===true&&rows[key].enabled
  }
  function change(key,value){
   if(typeof value!=='boolean'){ship.states.delete(key);return}
   const s=ship.states.get(key)
   if(!s){ship.states.set(key,{pending:value});return}
   if(s.pending!==value){s.pending=value;return}
   const before=s.confirmed
   s.confirmed=value
   if(before===undefined||before===value)return
   if(key==='powerplants'&&value&&rows.startup.enabled)return 'startup'
   if(!value&&rows[key].enabled)return key
  }
  // Confirm both sides of each edge on distinct frames. A main power cut is
  // one action, not simultaneous independent failures of every subsystem.
  const changed=shutdown.map(key=>change(key,key==='lightsEnabled'?v.lightsEnabled:v.power?.[key])).filter(Boolean)
  for(const key of changed)if(key==='powerplants'||key==='startup'||v.power?.powerplants===true)events.push({key})
  const h=ratio(v.health)
  const s=v.power?.powerplants===false||v.power?.shieldGenerators===false||v.power?.shieldEmitters===false?null:ratio(v.shields?.level)
  const hull=hullSteps.filter(k=>crossing(k,h,rows[k].at))
  const shields=shieldSteps.filter(n=>crossing('shield'+n,s,n))
  // Consume every crossed boundary but speak only the most urgent enabled one.
  if(hull.length)events.push({key:hull[0]})
  else if(shields.length)events.push({key:'shield'+shields[0]})
  const top=rows.hullMusic.at
  return {events,stop,stopIncome,stopMusic:h===null||h>=top+Math.min(2,(100-top)/2)-margin||
    rows.hullFinal.enabled&&h<=rows.hullFinal.at+margin}
 }
 return {tick,reset,forget}
}
module.exports={defaults,detector,keys,shutdown,shieldSteps,hullSteps,freshMs}
