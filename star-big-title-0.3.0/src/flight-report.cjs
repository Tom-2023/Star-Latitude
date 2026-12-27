'use strict'
// One observer on the main telemetry subscription. No extra stream or replay.
// Gaps, actor switches and transitions never form a distance or money sample.
const {randomUUID}=require('node:crypto')
const MAX_GAP=3500,GRACE=90000
const clean=(s,n=110)=>typeof s==='string'?Array.from(s.replace(/<[^>]{0,100}>/g,'').replace(/[\x00-\x1f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim()).slice(0,n).join(''):''
const value=x=>Number.isFinite(x)&&x>=0?x:null
const fuel=x=>value(x)!==null&&x<=1?x:null
const credit=x=>(typeof x==='string'&&/^-?\d{1,21}$/.test(x)||Number.isSafeInteger(x))?String(x):null
const isActive=r=>r?.game?.state==='GAME_STATE_IN_GAME'
const limit=(s,list,entry)=>{
 if(list.length>=20000){s.truncated=true;return null}
 list.push(entry);return entry
}
function flightRecorder({tankFor=require('./flight-report-fuel.cjs').initial,clock=Date.now,save=()=>{},before=null,packaged=false}={}){
 let trip,prev,person='',candidate,stable=null,lastSeq=null,priorShip='',task,dirty=false,lastWrite=-1
 const route=require('./flight-report-route.cjs').routeLog({current:()=>trip,packaged})
 const observations=require('./flight-report-events.cjs').eventLog(event,()=>trip)
 let trackRevision=null,settings={enabled:true},minGround=0
 const flush=()=>{if(trip&&dirty&&save(trip)!==false){dirty=false;lastWrite=trip.end}}
 function gap(){
  observations.reset();route.reset()
  prev=null;candidate=null;stable=null;trackRevision=null
  if(trip&&dirty)flush()
 }
 function close(){
  gap()
  if(!trip)return
  if(task)task.ongoing=false
  dirty=true;flush()
  trip=null;person='';task=null;priorShip='';lastSeq=null;lastWrite=-1;minGround=0
 }
 function begin(t){
  trip={id:randomUUID(),start:t,end:t,play:0,walk:0,walkSeen:false,fly:0,cruise:0,qtTime:0,air:0,quantum:0,speedSeen:false,qtSeen:false,
   visits:[],usage:[],aboard:[],vitals:{},opening:null,openingAt:null,latest:null,latestAt:null,offline:null,unobserved:'0',
   max:0,groundSeen:false,takeoffs:0,landings:0,deaths:0,changes:0,breaks:0,moneySeen:false,earned:'0',spent:'0',contracts:[],transactions:[],ships:[],events:[]}
  prev=null;candidate=null;stable=null;task=null;dirty=true
 }
 function event(t,name,label='',data){
  return limit(trip,trip.events,{at:t,kind:name,label,...data})
 }
 function updateContract(tc,dt,t){
  if(!tc){
   if(task){task.ongoing=false;task=null}
   trackRevision=null
   return
  }
  const details=tc.details,rev=tc.revision
  if(!details){
   if(task&&trackRevision===rev&&prev?.task===task){
    task.ms+=dt;task.last=t
   }
   if(trackRevision!==rev)trackRevision=null
   return
  }
  const title=clean(details.title),id=clean(details.contractId,80)||title
  if(!id)return
  const until=credit(details.endsAtUnixMs)
  if(!task||task.key!==id||task.until&&until&&task.until!==until){
   if(task)task.ongoing=false
   task=limit(trip,trip.contracts,{key:id,title,at:t,last:t,ms:0,until,completed:0,total:0,status:'unknown',ongoing:true})
   if(!task)return
  }
  if(title)task.title=title
  if(until)task.until=until
  if(prev?.task===task)task.ms+=dt
  task.last=t;trackRevision=rev
  if(Number.isSafeInteger(details.objectivesTotal)&&details.objectivesTotal>=0){
   task.total=details.objectivesTotal
   task.completed=Math.min(task.total,Math.max(0,Number(details.objectivesCompleted)||0))
  }
 }
 function updateMoney(cur,t){
  const balance=cur.balance
  if(balance===null)return
  if(!trip.moneySeen){
   trip.opening=balance;trip.openingAt=t
   // Compare this character's most recent observation, never the last
   // invoice on this computer. The gap stays outside regular earnings.
   if(person&&before)try{
    const prior=before(person,trip.start)
    if(prior&&prior.at<trip.start&&credit(prior.total)!==null)
     trip.offline=String(BigInt(balance)-BigInt(prior.total))
   }catch{}
  }else if(prev?.balance==null&&trip.latest!==null){
   trip.unobserved=String(BigInt(trip.unobserved)+BigInt(balance)-BigInt(trip.latest))
  }
  trip.moneySeen=true;trip.latest=balance;trip.latestAt=t
  if(prev?.balance==null||prev.balance===balance)return
  const delta=BigInt(balance)-BigInt(prev.balance)
  if(!delta)return
  const key=delta>0n?'earned':'spent'
  trip[key]=String(BigInt(trip[key])+delta)
  // Membership in a tracking interval is informational. Never infer a reward.
  limit(trip,trip.transactions,{at:t,delta:String(delta),during:task&&task===prev.task?trip.contracts.length-1:null,to:null})
 }
 function observe(raw,t=clock()){
  if(!settings.enabled)return
  if(!Number.isSafeInteger(t)||t<0)return
  if(!isActive(raw)){
   if(trip&&!isActive(raw)&&raw?.game?.state==='GAME_STATE_FRONT_END')close()
   else if(prev)gap()
   return
  }
  const actor=raw.actor?.state,owner=clean(actor?.playerName)
  const seq=credit(raw.header?.sequence)
  if(trip&&(t<trip.end||t-trip.end>GRACE||owner&&person&&owner!==person||seq!=null&&lastSeq!=null&&BigInt(seq)<BigInt(lastSeq)))close()
  if(trip&&seq!=null&&seq===lastSeq)return
  if(!trip&&!actor)return
  if(!trip)begin(t)
  if(seq!=null)lastSeq=seq
  if(owner)person=owner
  if(prev&&t-prev.at>MAX_GAP)gap()
  if(!prev&&trip.start!==t){trip.breaks++;event(t,'resume')}
  const dt=prev?t-prev.at:0
  trip.end=t;trip.play+=dt;dirty=true
  if(Array.isArray(raw.events?.events)&&raw.events.events.some(e=>e.type==='GAME_EVENT_TYPE_ACTOR_DEAD')){
   trip.deaths++;event(t,'dead')
  }
  const current={at:t,walk:actor?.locomotion==='ACTOR_LOCOMOTION_STATE_ON_FOOT',balance:credit(actor?.uecBalance)}
  if(actor?.locomotion&&actor.locomotion!=='ACTOR_LOCOMOTION_STATE_UNSPECIFIED')trip.walkSeen=true
  if(current.walk&&prev?.walk)trip.walk+=dt
  if(actor)updateContract(actor.trackedContract,dt,t)
  if(!actor&&task)trackRevision=null
  current.task=actor?task:null
  updateMoney(current,t)
  const v=raw.vehicle?.state
  const shipKey=v?.type==='VEHICLE_TYPE_SPACESHIP'&&(clean(v.className,80)||clean(v.name,80))
  route.observe(raw,t,shipKey)
  observations.observe(raw,t,shipKey,shipKey?(clean(v.name,80)||shipKey):'')
  if(shipKey){
   const label=clean(v.name,80)||shipKey
   let index=trip.ships.findIndex(row=>row.key===shipKey)
   if(index===-1&&trip.ships.length<1024){
    index=trip.ships.length;trip.ships.push({key:shipKey,label,tank:tankFor(shipKey),h:null,q:null,air:0,qt:0,ms:0})
   }
   const ship=trip.ships[index]
   if(!ship){trip.truncated=true;prev=null;return}
   if(priorShip&&priorShip!==shipKey){trip.changes++;event(t,'ship',label)}
   priorShip=current.ship=shipKey
   const flight=v.flight,inst=flight?.instruments,qt=v.quantumTravel
   const same=prev&&prev.ship===shipKey
   const ground=flight?.state?.isLanded
   current.h=fuel(inst?.hydrogenFuel);current.q=fuel(inst?.quantumFuel)
   for(const k of ['h','q']){
    if(current[k]===null)continue
    if(!same||prev[k]==null)continue
    if(ship[k]==null)ship[k]=0
    // Accumulate decreases only, across refills, ignoring the last bit of float jitter.
    const ref=k+'Ref',before=prev[ref]??prev[k]
    const drop=before-current[k]
    if(drop>=.00001)ship[k]+=drop
    current[ref]=Math.abs(drop)<.00001?before:current[k]
   }
   if(!same||typeof ground!=='boolean'){stable=null;candidate=null}
   if(typeof ground==='boolean'){
    trip.groundSeen=true
    if(stable===null)stable=ground
    if(ground===stable)candidate=null
    else if(candidate!==ground){candidate=ground;minGround=t}
    else if(t-minGround>=400){
     stable=ground;candidate=null
     if(ground)trip.landings++;else trip.takeoffs++
     if(!ground)route.takeoff(minGround,shipKey,label)
     event(minGround,ground?'land':'takeoff',label)
    }
   }
   current.airborne=ground===false
   current.qt=qt?.state==='QUANTUM_TRAVEL_STATE_TRAVELING'
   current.target=clean(qt?.destination?.id||qt?.destination?.displayName)
   current.remain=value(qt?.remainingDistanceM)
   current.mps=value(inst?.speed)
   if(same&&dt>0){
    ship.ms+=dt
    const span=trip.aboard.at(-1)
    if(span?.index===index&&span.end===prev.at)span.end=t
    else if(trip.aboard.length<20000)trip.aboard.push({index,at:prev.at,end:t})
    else trip.truncated=true
   }
   if(current.qt&&current.remain!==null)trip.qtSeen=true
   if(current.airborne&&!current.qt&&current.mps!==null){
    trip.speedSeen=true;trip.max=Math.max(trip.max,current.mps)
   }
   if(same&&current.airborne&&prev.airborne){
    trip.fly+=dt
    if(current.qt&&prev.qt){
     trip.qtTime+=dt
     if(current.remain!=null&&prev.remain!=null&&prev.target===current.target){
      const meters=prev.remain-current.remain
      if(meters>=0){trip.quantum+=meters;ship.qt+=meters}
     }
    }else if(!current.qt&&!prev.qt&&prev.mps!==null&&current.mps!==null){
     const meters=(prev.mps+current.mps)*dt/2000
     trip.cruise+=dt;trip.air+=meters;ship.air+=meters
    }
   }
  }
  prev=current
  if(lastWrite<0||t-lastWrite>=30000)flush()
 }
 return {observe,flush,close,gap,current:()=>trip,active:()=>!!prev,touch:()=>{dirty=true},configure:s=>{if(!s.enabled)close();settings=s},changed:()=>{dirty=true;flush()}}
}
module.exports={flightRecorder,MAX_GAP,GRACE}
