'use strict'
// Only trusted live transitions can schedule a locally enabled workshop story.
// Keep the actor state in memory, never publish it or attach it to panel messages.
const {validate}=require('./workshop-format.cjs')
const key=x=>typeof x==='string'&&x.length<=512?x.normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase():''
const fields=values=>[...new Set(values.map(key).filter(s=>s&&s!=='*'&&!/^[0-]*$/.test(s)))]
function placeKeys(place){
 if(!place)return []
 if(typeof place==='string')return fields([place])
 let row
 try{row=require('./site-rules.cjs').entry(place)}catch{}
 return fields([place.id,place.display_name,place.displayName,place.zh,place.en,place.name,row?.en,row?.zh])
}
function shipKeys(ship){
 return fields([ship?.className,ship?.nameEn,ship?.nameZh,ship?.name])
}
function trackedKeys(c){
 if(!c||c.accepted===false||c.tracked===false||c.active===false||c.completed===true||c.finished===true||
    c.total>0&&c.completed>=c.total||/^(?:cancelled|canceled|failed|abandoned|completed|offered|expired|untracked)$/i.test(c.status||''))return []
 return fields([c.id,c.title])
}
function forDisplay(value){
 try{
  if(value?.kind!=='story')return
  const {schema,id,title,author,kind,theme,scenes}=validate(value)
  return {schema,id,title,author,kind,theme,scenes}
 }catch{}
}
function create({enabled,clock=Date.now}={}){
 if(typeof enabled!=='function'||typeof clock!=='function')throw Error('workshop: missing local story source')
 const active=new Map(),seen=new Set(),titlesOnly=new Set()
 let pool,rules,tracking=null,away=null,armed=false,rising,wanted,baseline=false,last=-Infinity,blocked=0,lastSent=-Infinity
 const delays={arrival:2400,contract:900,boarding:1100}
 const priority={arrival:3,contract:1,boarding:2}
 function reset(){
  active.clear();seen.clear();titlesOnly.clear();tracking=null;away=null;armed=false;rising=null;baseline=false
  last=-Infinity;blocked=0;lastSent=-Infinity;wanted=null;pool=rules=undefined
 }
 function authorized(){
  let next
  try{next=enabled()}catch{}
  if(!Array.isArray(next))next=[]
  if(pool!==next){
   pool=next
   rules=new Map()
   for(const w of next){
    const k=key(w?.trigger?.match),event=w?.trigger?.event
    if(!k||!Object.hasOwn(delays,event)||w?.kind!=='story')continue
    const doc=forDisplay(w)
    if(doc)rules.set(doc.id,{doc,k,event})
   }
  }
  return rules
 }
 function select(event,values,t){
  if(!values.length||!baseline||t<blocked||t-last>3000||t-lastSent<3500)return false
  let pick
  for(const rule of authorized().values()){
   if(rule.event!==event||rule.k!=='*'&&!values.includes(rule.k))continue
   if(!pick||pick.k==='*'&&rule.k!=='*')pick=rule
  }
  if(!pick||wanted&&priority[wanted.event]>=priority[event])return false
  wanted={id:pick.doc.id,event,at:t,after:t+delays[event],values}
  return true
 }
 function arrival(place,reserved){
  if(!select('arrival',placeKeys(place),clock()))return false
  if(reserved===undefined)try{reserved=require('./mission-cards.cjs').arrivalFilm(place)}catch{}
  if(['nyx','hathor','onyx','orison','tsg'].includes(reserved))wanted.reserved=reserved
  return true
 }
 function stop(){
  wanted=null
  if(!active.size)return null
  active.clear()
  return {op:'stop'}
 }
 function priorityStop(){
  blocked=clock()+8000
  return stop()
 }
 function frame(m,{visible=true,danger=false}={}){
  const t=clock(),safe=m?.source==='live'&&m.context?.game==='IN_GAME'&&!m.flags?.dead
  if(!safe||t<last||t-last>3000){
   const abort=active.size>0
   reset()
   if(!safe||abort)return abort?{op:'stop'}:null
  }
  last=t
  const enabledNow=authorized()
  const ship=m.flags?.hasVehicle&&m.ship
  const seated=Boolean(ship&&m.context?.motion==='SEATED')
  const aliases=seated?shipKeys(ship):[],current=trackedKeys(m.contract)
  const blockedNow=!visible||danger||/^(MINOR|MAJOR)_(ON|FLASHING)$/.test(m.context?.lamps?.misl||'')||m.context?.menuOpen===true||Number.isFinite(m.defense?.hull)&&m.defense.hull<=10
  const moving=m.quantum?.state==='TRAVELING'
  const available=visible&&!blockedNow&&!moving&&ship
  // Establish a baseline at every connection, including a pre-existing tracked
  // contract. A changed objective or momentary empty field is not a new event.
  if(!baseline){
   baseline=true
   for(const id of current)seen.add(id)
   if(!key(m.contract?.id)&&current.length)titlesOnly.add(current[0])
   if(!seated)away=t
   return null
  }
  if(!seated){
   if(away===null)away=t
   if(t-away>=650&&(m.flags?.onFoot===true||!ship||['ON_FOOT','EVA','WALKING','STANDING'].includes(m.context?.motion)))armed=true
   rising=null
  }else{
   away=null
   if(armed&&aliases.length){
    if(!rising||!aliases.includes(rising.key))rising={key:aliases[0],at:t}
    else if(t-rising.at>=360){
     if(available)select('boarding',aliases,t)
     armed=false;rising=null
    }
   }
  }
  if(!current.length||seen.has(current[0])||current.length>1&&titlesOnly.has(current[1])){
   // Include the ID when the name arrived one packet earlier.
   if(current.length)current.forEach(id=>seen.add(id))
   if(current.length>1)titlesOnly.delete(current[1])
   tracking=null
  }else if(!tracking||tracking.key!==current[0])tracking={key:current[0],at:t}
  else if(t-tracking.at>=900){
   current.forEach(id=>seen.add(id))
   if(!key(m.contract?.id))titlesOnly.add(current[0])
   while(seen.size>1024)seen.delete(seen.values().next().value)
   if(available)select('contract',current,t)
   tracking=null
  }
  const revoked=[]
  for(const [id,until] of active){
   if(t>until)active.delete(id)
   else if(!enabledNow.has(id)){active.delete(id);revoked.push(id)}
  }
  if(blockedNow||!ship)return stop()||(revoked.length?{op:'stop'}:null)
  if(revoked.length)return {op:'disable',ids:revoked}
  if(moving){
   if(wanted?.event==='arrival'&&t-wanted.at<1150)return null
   return stop()
  }
  if(!wanted)return null
  const {id,event,at,after,values,reserved}=wanted
  const hit=enabledNow.get(id)
  if(!hit||hit.event!==event||hit.k!=='*'&&!values.includes(hit.k)||t-at>12000||
     event==='contract'&&current[0]!==values[0]||
     event==='boarding'&&(!seated||!aliases.some(v=>values.includes(v)))){
   wanted=null;return null
  }
  if(t<after)return null
  wanted=null
  // A paused film self-closes after 150 seconds. Keep cancellation available
  // for the full render window plus the longest allowed intro deferral.
  active.set(id,t+171000);lastSent=t
  return {op:'play',event,...(reserved?{reserved}:{}),work:hit.doc}
 }
 return {arrival,frame,priority:priorityStop,stop,reset}
}
module.exports={create,placeKeys,shipKeys,trackedKeys}
