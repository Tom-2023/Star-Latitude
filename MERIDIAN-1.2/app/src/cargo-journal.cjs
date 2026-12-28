// Host-only manifest. No account names, paths or source contract IDs on the wire.
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const {randomBytes,createHash}=require('node:crypto')
const C=require('./renderer/v5/cargo-core.js')
const D=require('./renderer/v5/ship-layouts.js')
const {check,text}=C
const uid=()=>randomBytes(8).toString('hex')
const hash=v=>createHash('sha256').update(v).digest('hex')
const empty=()=>({format:1,trips:[],inbox:[],settings:{enabled:true,land:true,request:true}})
function shipFor(m){
 const item=D.identify(m?.ship)
 const ship=item?.id||'',kit=D.configuration(m?.ship)?.module||''
 return {ship,kit,grid:C.F.profile(ship)?ship:C.F.profile(item?.base)?item.base:ship}
}
function create(folder,{clock=Date.now}={}){
 const dir=path.join(folder,'cargo-manifests')
 const countdown=C.arrivals()
 let actor='',db=null,filename='',dirty=false,queued=null,fault='',scope='',v=0,chosen='',hull=null,hullCode='',shipKey='',current='',last=0,signature='',received='',inGame=false
 const operations=new Map()
 function flush(){
  if(queued)clearTimeout(queued)
  queued=null
  if(!filename||!db||!dirty)return
  try{
   fs.mkdirSync(dir,{recursive:true})
   const data=JSON.stringify(db)
   check(Buffer.byteLength(data)<=16*1024*1024,'limit')
   fs.writeFileSync(filename+'.next',data,{encoding:'utf8',mode:0o600})
   fs.renameSync(filename+'.next',filename)
   dirty=false;fault=''
  }catch(e){fault=e.message==='limit'?'limit':'storage';throw new Error(fault)}
 }
 function soon(){
  if(filename&&!queued){
   dirty=true
   queued=setTimeout(()=>{try{flush()}catch{}},1200)
   queued.unref?.()
  }
 }
 function session(){
  scope=uid();chosen='';v=1;countdown.reset();operations.clear()
 }
 function disconnect(){
  try{flush()}catch{}
  last=0;inGame=false;hull=undefined;hullCode=shipKey=signature=received=current='';session()
  if(!actor)db=null
 }
 function openActor(name){
  if(actor===name&&db)return
  flush()
  actor=name;db=empty();fault='';dirty=false
  filename=name?path.join(dir,hash('SL-Cargo-v1/'+name)+'.json'):''
  if(filename&&fs.existsSync(filename)){
   try{
    check(fs.statSync(filename).size<=16*1024*1024)
    const existing=JSON.parse(fs.readFileSync(filename,'utf8'))
    check(existing?.format===1&&Array.isArray(existing.trips)&&Array.isArray(existing.inbox)&&existing.settings)
    for(const item of existing.trips)check(item.data&&Array.isArray(item.data.lines)&&Array.isArray(item.data.orders)&&Array.isArray(item.data.stops))
    db=existing
   }catch{fault='damaged'} // Never silently replace a damaged copy.
  }
  hull=undefined;hullCode=shipKey=signature=received=current='';session()
 }
 function active(){return db?.trips.find(item=>item.id===chosen)}
 function collect(c){
  if(!c||(!c.title&&!c.objective)||c.active===false||c.tracked===false||c.finished===true||c.accepted===false||!C.cargoLike(c)){
   received=current='';return
  }
  const title=text(c.title,90),giver=text(c.giver,60),objective=text(c.objective,450)
  const key=[text(c.id,128),title,giver,Number.isSafeInteger(c.endsAt)?c.endsAt:'',objective].join('\n')
  if(key===received)return
  const source=hash(key),prior=db.inbox.find(row=>row.source===source)
  received=key
  if(prior){current=prior.id;return}
  // A missing objective can arrive one or more frames after the label.
  // Only fill the current unclaimed stub; never mutate a confirmed order.
  const older=db.inbox.find(row=>row.id===current)
  if(older?.title===title&&older.giver===giver&&!older.objective&&objective&&!db.trips.some(item=>item.data.lines.some(l=>l.source===older.id))){
   Object.assign(older,{objective,source,seen:clock()})
  }else{
   if(db.inbox.length>=240){current='';return}
   current=uid()
   db.inbox.unshift({id:current,source,title,giver,objective,seen:clock()})
  }
  soon()
 }
 function detect(m,name){
  const now=clock()
  if(m?.context?.game!=='IN_GAME'||m.demo||m.replay){if(inGame)disconnect();return}
  if(inGame&&now-last>3000)disconnect()
  openActor(text(name,120))
  inGame=true;last=now
  if(fault==='damaged')return
  const code=m?.flags?.hasVehicle?[m.ship?.className,m.ship?.name,m.ship?.deckKit].join('|'):''
  if(code!==hullCode){
   const newHull=code&&shipFor(m)
   const next=code?(newHull.ship||code)+'|'+newHull.kit:''
   if(next&&next!==shipKey){session();shipKey=next}
   if(!next&&shipKey){session();shipKey=''}
   hullCode=code;hull=newHull||null
  }
  const c=m.contract
  const sig=c&&[c.id,c.title,c.giver,c.objective,c.endsAt,c.tracked,c.active,c.accepted,c.finished].join('|')
  if(sig!==signature){signature=sig;collect(c)}
  const item=active(),running=!!item&&C.active(item.data)&&!!hull&&item.type===hull.ship&&item.data.kit===hull.kit
  const due=countdown.tick(m,running?scope+'/'+chosen:'',db.settings,now)
  return {scope,v,current,active:running,...(due||{})}
 }
 function observe(m,name){
  // A storage error must never interrupt the underlying flight instruments.
  try{return detect(m,name)}catch{return undefined}
 }
 function snapshot(edit,extra={}){
  const item=active()
  return {scope,v,current,edit:!!edit&&fault!=='damaged',transient:!filename,error:fault,
   detected:hull?{ship:hull.ship,kit:hull.kit}:null,settings:db.settings,due:countdown.read(),
   trip:item?.data||null,chosen,undo:!!item?.previous,full:db.inbox.length>=240,
   trips:db.trips.map(t=>({id:t.id,ship:t.type,kit:t.data.kit,manualThree:t.data.manualThree,at:t.at,count:t.data.orders.length,onboard:C.sqm(C.loaded(t.data))})),
   inbox:db.inbox.map(({id,title,giver,objective,seen})=>({id,title,giver,objective,seen})),...extra}
 }
 function write(msg){
  const item=active(),at=clock()
  switch(msg.type){
   case 'new':{
    check(db.trips.length<40,'limit')
    const type=text(msg.ship,80)
    check(!type||D.byId.has(type)||C.F.profile(type),'profile')
    const grid=C.F.profile(type)?type:D.byId.get(type)?.base||type
    const kit=['medical','cargo'].includes(msg.kit)&&type==='galaxy'?msg.kit:''
    const data=C.blank(grid,kit,type==='galaxy'&&kit==='cargo'&&msg.manualThree===true)
    chosen=uid()
    db.trips=[{id:chosen,type,data,at},...db.trips]
    countdown.reset()
    return
   }
   case 'resume':{
    check(db.trips.some(t=>t.id===msg.id),'changed')
    chosen=msg.id;countdown.reset();return
   }
   case 'removeTrip':{
    const target=db.trips.find(t=>t.id===msg.id)
    check(target&&msg.confirm===true&&!C.loaded(target.data).length,'occupied')
    db.trips=db.trips.filter(t=>t!==target)
    if(target.id===chosen){chosen='';countdown.reset()}
    return
   }
   case 'settings':
    db.settings={enabled:msg.enabled===true,land:msg.land===true,request:msg.request===true}
    if(!db.settings.enabled)countdown.reset()
    return
   case 'timer':{
    check(item&&C.active(item.data),'empty')
    countdown.manual(at);return
   }
   case 'dismiss':{
    check(db.inbox.some(i=>i.id===msg.candidate),'changed')
    db.inbox=db.inbox.filter(i=>i.id!==msg.candidate)
    if(current===msg.candidate)current=''
    return
   }
  }
  check(item,'choose')
  if(msg.candidate)check(db.inbox.some(i=>i.id===msg.candidate),'changed')
  const result=msg.type==='undo'?{next:item.previous}:C.tripAfter(item.data,msg)
  check(result.next,'empty')
  const replacement={...item,at,data:result.next,previous:msg.type==='undo'?undefined:item.data}
  db.trips=[replacement,...db.trips.filter(t=>t.id!==chosen)]
  return result.focus
 }
 function request(msg,edit=false){
  if(!inGame||clock()-last>2600||!db)return {error:'offline'}
  if(!msg||typeof msg!=='object'||Array.isArray(msg))return {error:'invalid'}
  if(msg.type==='read')return snapshot(edit)
  if(!edit)return {error:'readonly'}
  if(fault==='damaged')return {error:'damaged'}
  if(msg.scope!==scope)return snapshot(edit,{error:'changed'})
  if(typeof msg.op!=='string'||!/^[a-zA-Z0-9_-]{8,64}$/.test(msg.op))return {error:'invalid'}
  if(operations.has(msg.op))return snapshot(edit,{duplicate:true})
  if(msg.v!==v)return snapshot(edit,{error:'conflict'})
  const previous={...db},before=chosen,oldCurrent=current,pending=dirty
  try{
   const focus=write(msg)
   dirty=!!filename;flush()
   operations.set(msg.op,true)
   if(operations.size>100)operations.delete(operations.keys().next().value)
   v++
   return snapshot(edit,{focus})
  }catch(e){
   db=previous;chosen=before;current=oldCurrent;dirty=pending
   const error=/^[a-zA-Z]{2,32}$/.test(e.message)?e.message:'invalid'
   return {error}
  }
 }
 return {observe,request,disconnect,flush}
}
module.exports={create,shipFor}
