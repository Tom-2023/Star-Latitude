'use strict'
const path=require('node:path')
const {bank,details,defaults}=require('./boarding-voices.cjs')
const {observedSwitches,speakerContext}=require('./alert-policy.cjs')
const {makers,actions,classes,compact,series}=require('./crew-lines.cjs')
const {freshMs}=require('./ship-radio-policy.cjs')
let ground
function identify(v,raw,presentation=defaults){
 const base=process.versions.electron&&require('electron').app?.isPackaged
   ?path.resolve(path.dirname(process.execPath),'Instruments/runtime/resources/app/src')
   :path.resolve(__dirname,'../../MERIDIAN-1.2/app/src')
 ground??=require(path.join(base,'renderer/v5/ground-roster.js'))
 if(/^(?:vncl|vand|vanduul)(?:_|$)/i.test(v.className)||v.makerKey==="vncl")return null
 const hull=details(v),vehicle=ground.lookup(hull)
 const rawKey=String(hull.makerKey||vehicle?.maker||String(v.className||'').split('_')[0]).toLowerCase()
 const maker=({aopo:'xnaa',tumb:'tmbl',krgr:'krig',mirai:'mrai',grcy:'grin'})[rawKey]||rawKey
 const seat=speakerContext(v,raw).seat
 const role=vehicle&&seat==='pilot'?vehicle.body==='mech'?'mech':'driver':seat
 if(!Object.hasOwn(makers,maker)||!classes.includes(role))return null
 const style=bank({...hull,makerKey:maker},presentation)
 const duty=style.touring?'passenger':style.military?'military':
   /freight|cargo|haul|transport|物流|货运|ironclad|caterpillar|_hull_|hercules.*c2/i.test([hull.role,v.className].join(' '))?'cargo':'civil'
 return {maker,role,duty,ground:!!vehicle,...style}
}
const timeKey=raw=>String(raw.header?.sequence??'')
function profile(raw){
 const a=raw?.actor?.state,v=raw?.vehicle?.state
 if(raw?.game?.state!=='GAME_STATE_IN_GAME'||raw.game.menuOpen||raw.replay||raw.isReplay||raw.game.isReplay||raw.game.replay||
 raw.header?.isReplay||raw.header?.replay||!/^\d{1,20}$/.test(timeKey(raw))||
 typeof raw.header.sequence==='number'&&!Number.isSafeInteger(raw.header.sequence)||
 a?.locomotion!=='ACTOR_LOCOMOTION_STATE_SEATED'||a.incapacitated||a.dead||raw.actor.vitals?.health===0||
 !v||!['VEHICLE_TYPE_SPACESHIP','VEHICLE_TYPE_GROUND','VEHICLE_TYPE_GRAVLEV'].includes(v.type)||(!v.className&&!v.name))return
 return [raw.game.debug?.shardId,raw.game.gameMode,a.playerName,v.type,v.className,v.name,a.crewRole,a.seatName,!!raw.turret,a.operatorMode==='ACTOR_OPERATOR_MODE_TURRET'].join('|')
}
const pct=x=>Number.isFinite(x)&&x>=0&&x<=1?x*100:null
function changes(v){
 const p=v.power||{}
 return {power:p.powerplants,engine:p.engines,weapon:p.weapons,coolers:p.coolers,
 shield:p.shieldGenerators===false||p.shieldEmitters===false?false:p.shieldGenerators===true&&p.shieldEmitters===true?true:undefined,
 lights:v.lightsEnabled,...observedSwitches(v)}
}
function detector(resolve=identify){
 let last,seq,session,until=0,greeted='',leftAt=0,head
 const pending=new Map()
 function clear(){
  session=seq=last=head=undefined;pending.clear();greeted='';leftAt=until=0
 }
 function ship(now){return session&&now>=last&&now-last<=freshMs?session.fields:null}
 function greeting(now,ms){
  until=now+Math.min(Math.max(0,ms),15000)+160
 }
 function control(id,now,cfg){
  const fields=ship(now)
  if(!fields||!cfg.fleetControls||typeof id!=='string')return
  const k=id.replace(/^tool\./,'').split('.')[0].replace(/^door(open|close)$/,'door')
  if(['atc','dock','cargo'].includes(k)){
   if(cfg.fleetKeys.includes(k)&&(!head||now-head.at>1500||k!==head.key)){
    head={at:now,key:k}
    return {...fields,key:k,weight:2}
   }
  }else if(['engine','gear','lights','shield','power','door','lock','vtol','coupled','weapon','coolers','ready'].includes(k)){
   pending.set(k,now+(k==='gear'?22000:8500))
  }
 }
 function resetStatus(key){
  if(session){session.status[key]=undefined;session.states={}}
  if(key==='safety'&&session)greeted=session.token
  pending.clear()
 }
 function tick(raw,cfg,now,presentation){
  const events=[]
  const token=profile(raw)
  if(!token){
   if(session)leftAt=now
   if(raw?.actor?.state?.locomotion&&raw.actor.state.locomotion!=='ACTOR_LOCOMOTION_STATE_SEATED'||raw?.game?.state!=='GAME_STATE_IN_GAME')greeted=''
   session=seq=last=undefined;pending.clear()
   return {stop:true,events}
  }
  const number=BigInt(timeKey(raw))
  const stop=!session||token!==session.token||now-last>freshMs||now<last
  if(!stop&&seq>=number)return null
  const v=raw.vehicle.state
  if(stop){
   if((leftAt&&now-leftAt>30000)||session&&session.token!==token)greeted=''
   session={token,fields:resolve(v,raw,presentation),states:{},status:{},powerAt:null,counts:0}
   head=undefined;pending.clear()
  }
  seq=number;last=now;leftAt=0
  const s=session,f=s.fields
  if(!f)return {stop,events}
  const p=changes(v),on=p.power===true
  const fire=(key,weight,extra)=>events.push({...f,key,weight,...extra})
  if(!on&&!f.ground)s.powerAt=null
  else s.powerAt??=now
  s.counts++
  const jumping=/_TRAVELING$/.test(v.quantumTravel?.state||'')
  const waiting=cfg.fleetSafety&&cfg.fleetSeats.includes(f.role)&&greeted!==token
  if(waiting&&s.powerAt!==null&&now-s.powerAt>=3200&&s.counts>=2){
   if(jumping||now-s.powerAt>21500||v.health===0)greeted=token
   else if(now>=until){
    greeted=token
    const fixed=makers[cfg.fleetMaker]
    fire('safety',1,{maker:fixed?cfg.fleetMaker:f.maker,voice:fixed?fixed[3]:f.voice,
     role:cfg.fleetWording==='pilot'?'pilot':f.role})
   }
  }
  for(const [k,t] of pending)if(t<now)pending.delete(k)
  for(const [key,value] of Object.entries(p)){
   if(typeof value!=='boolean'){
    // Moving landing gear and doors temporarily have neither endpoint.
    if(!['gear','door','vtol','lock'].includes(key))delete s.states[key]
    continue
   }
   const prev=s.states[key]??={}
   if(prev.next!==value){prev.next=value;continue}
   const before=prev.value;prev.value=value
   if(before===undefined||before===value||!cfg.fleetControls)continue
   const action=key+(value?'On':'Off')
   // Cooling has telemetry but no standalone SDK button. Report a confirmed
   // change with the reactor stable, never infer an action from a mouse press.
   const linked=pending.has(key)||['power','engine'].includes(key)&&pending.has('ready')
   if(!linked&&!(key==='coolers'&&on&&s.states.power?.value&&s.stablePower>=2))continue
   pending.delete(key)
   if(key!=='power'&&!on&&['engine','shield','coolers','weapon'].includes(key))continue
   if(cfg.fleetKeys.includes(action)&&Object.hasOwn(actions,action))fire(action,2)
  }
  s.stablePower=on?(s.stablePower||0)+1:0
  if(!f.ground){
   for(const [key,val,enabled] of [['hull',pct(v.health),cfg.fleetHull],['shields',!on||p.shield===false||v.health===0?null:pct(v.shields?.level),cfg.fleetDamage]]){
    if(!enabled||val===null){delete s.status[key];continue}
    const state=s.status[key]??={can:new Set(),last:-Infinity}
    const small=f.small
    const steps=(small?compact:series).filter(n=>cfg.fleetSteps.includes(n)&&(cfg.fleetFrequency==='all'||(cfg.fleetFrequency==='urgent'?n<=35:small||[70,50,35,15,5,0].includes(n))))
    const hit=[]
    for(const n of steps){
     if(n===100){
      if(val<98)state.can.add(n)
      else if(val>=99.9999&&state.can.delete(n))hit.push(n)
     }else if(val>n+.0001){
      if(state.previous==null||val>=n+2-.0001)state.can.add(n)
     }else if(state.can.delete(n))hit.push(n)
    }
    if(state.previous!=null&&val<35&&state.previous>=35&&cfg.fleetCaution)state.cautionUntil=now+4400
    if(val>=35||val===0||!cfg.fleetCaution)state.cautionUntil=0
    state.previous=val
    if(hit.length){
     const n=hit.at(-1)
     const gap=cfg.fleetFrequency==='all'?0:cfg.fleetFrequency==='balanced'?4200:8500
     if(n===0||n<=5||now-state.last>=gap){
      const weight=n===0?(key==='hull'?9:8):n<=15?7:n<=35?6:n===100?1:4
      fire(key,weight,{n})
      state.last=now
     }
     if(key==='hull'&&n===0)greeted=token
     state.settle=now
    }else if(state.cautionUntil>now&&now-(state.settle??0)>900){
     fire(key==='hull'?'weakHull':'weakShields',.5)
    }
   }
  }
  events.sort((a,b)=>b.weight-a.weight||Number(a.n??110)-Number(b.n??110))
  return {fields:f,stop,events,waiting:waiting&&s.powerAt!==null&&now-s.powerAt>2400&&greeted!==token}
 }
 function consumed(key){
  const state=session?.status[key==='weakHull'?'hull':key==='weakShields'?'shields':'']
  if(state)state.cautionUntil=0
 }
 return {tick,clear,ship,control,greeting,consumed,resetStatus}
}
module.exports={detector,profile,identify,changes}
