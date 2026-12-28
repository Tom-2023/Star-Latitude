'use strict'
// Independent, opt-in PC output. The original alarm driver always runs first.
// Audio is dispatched only to the parent window's isolated preload, never to
// a view's state, the LAN, the flight report or the issue collection system.
const {pathToFileURL}=require('node:url')
const {detector,keys,freshMs}=require('./ship-radio-policy.cjs')
const {options}=require('./ship-radio-options.cjs')
const {speakers}=require('./ship-radio-speech.cjs')
const {inspect,extensions}=require('./quantum-music.cjs')
const {render:renderCall,bridge}=require('./crew-play.cjs')
const {makers}=require('./crew-lines.cjs')
const weight=k=>k==='hullFinal'?6:k==='hullLow'?5:k.startsWith('shield')&&/^shield\d+$/.test(k)?4:k==='eason'?3:k==='income'?1:2
const fileKeys=keys
function shipRadio({dir,packaged=false,pick,send,status=()=>{},allow=()=>true,settings=()=>({}),danger=()=>false,
 crew, onPlay=()=>{},speech=speakers({packaged}),clock=Date.now,schedule=setTimeout,cancel=clearTimeout}){
 const store=options(dir),gate=detector()
 const get=store.current
 const channels=new Map()
 let id=0,choosing=false,closed=false,lease,priorityUntil=0,duckTimer
 let pendingStart,boardingUntil=0,mambaUntil=0
 let previewSource='',enabled,queue=[],preview='',voices=[],lastFault='',lastFaultKey=''
 const currentFleet=()=>channels.get('call')?.fleet
 const fleet=crew&&bridge({
  get,clock,presentation:crew.presentation,hold:crew.hold,resolve:crew.resolve,
  launch:event=>{void start({key:'fleet',fleet:event})},
  halt:()=>{if(currentFleet())stop(channels.get('call'))},nowPlaying:currentFleet,
  busy:event=>muted()||danger()||clock()<priorityUntil||channels.has('call')&&!currentFleet()&&
   (channels.get('call').preview||weight(channels.get('call').key)>=event.weight)
 })
 const ready=()=>!closed&&allow()
 const master=()=>settings().audioEnabled===false?0:Math.max(0,Math.min(100,Number(settings().alertVolume)||0))
 const muted=()=>!ready()||!get().volume||!master()
 const later=(fn,ms)=>{const t=schedule(fn,ms);t?.unref?.();return t}
 function view(error=lastFault,key=lastFaultKey){
  if(!ready())return null
  return {...store.publicConfig(),voices,preview,previewSource:preview==='fleet'?previewSource:'',choosing,error,key}
 }
 function notify(){if(ready())status(view())}
 function problem(code='',key=''){
  lastFault=code;lastFaultKey=key
 }
 function refresh(){
  enabled=!!fleet||keys.some(k=>k!=='eason'&&get().rows[k].enabled)
 }
 refresh()
 // A silent call must still play out: subtitles and cue timing depend on it.
 function voiceGain(){
  const volume=settings().speechVolume
  return Number.isInteger(volume)&&volume>=0&&volume<=100?volume/100:1
 }
 function gain(entry){
  const music=entry.channel==='music'
  let n=master()*get().volume/10000
  const voice=voiceGain(),call=channels.get('call'),audibleCall=call&&(!call.speech||voice>0)
  if(entry.speech)n*=voice
  if(entry.channel==='tone'&&audibleCall)n*=.24
  if(music)n*=audibleCall?.22:.68
  if(clock()<priorityUntil||danger())n*=music?.15:.22
  return n
 }
 function levels(){
  for(const item of channels.values()){
   const current=gain(item)
   if(item.started&&item.gain!==current){
    item.gain=current;send({op:'level',id:item.id,gain:current})
   }
  }
 }
 function stop(entry){
  if(!entry||channels.get(entry.channel)!==entry)return
  channels.delete(entry.channel);cancel(entry.timer)
  if(entry.started)send({op:'stop',id:entry.id})
  if(entry.fleet&&!entry.preview){
   if(entry.started)crew.caption?.(null)
   fleet.done(entry.fleet.key)
  }
  if(entry.preview){preview='';notify()}
  levels()
 }
 function stopPreview(){for(const item of channels.values())if(item.preview)stop(item)}
 function stopAll(){
  queue=[]
  for(const item of channels.values())stop(item)
 }
 function reset(){
  cancel(lease);lease=null;gate.reset();fleet?.stop()
  pendingStart=undefined;boardingUntil=mambaUntil=0
  queue=[]
  // Losing telemetry must not cancel a manually started audition or a
  // desktop wake response. Suspend, mute and exit still stop everything.
  for(const item of channels.values())if(!item.preview&&item.key!=='eason')stop(item)
 }
 function sync(){
  if(muted()){reset();stopAll()}
  else levels()
 }
 function issue(err,key){
  const code=['missing','format','read','language','size','busy'].includes(err)?err:'helper'
  problem(code,key);notify();return code
 }
 function ended(serial,error){
  const entry=[...channels.values()].find(e=>e.id===serial)
  if(!entry)return false
  stop(entry)
  if(error)issue(error,entry.key)
  if(entry.channel==='call'&&!entry.preview)next()
  return true
 }
 function next(){
  if(channels.has('call')||muted())return
  while(queue.length){
   const cue=queue.shift()
   if(clock()-cue.queuedAt<5400&&get().rows[cue.key]?.enabled){
    dispatch(cue);return
   }
  }
 }
 function phrase(event){
  const row=get().rows[event.key]
  const speaker=row.voice||(event.key==='eason'?'auto':get().voice)
  const language=get().language
  const lang=language==='auto'?(settings().ui==='en'?'en':'zh'):language
  return {key:event.key,amount:event.amount,mode:row.mode,at:row.at,lang,
   voice:speaker.startsWith('sys:')?speaker.slice(4):'',rate:speaker==='warm'?.93:speaker==='clear'?1.06:1}
 }
 async function start(event,audition=false){
  const key=event.key,row=get().rows[key]
  if(muted())return 'muted'
  const channel=key==='hullMusic'?'music':key==='income'&&!audition&&row.mode==='ding'?'tone':'call'
  if((event.fleet?.weight??weight(key))>=3)stop(channels.get('tone'))
  stop(channels.get(channel))
  const entry={channel,key,speech:channel==='call'&&(event.fleet!=null||row?.mode!=='ding'),fleet:event.fleet,id:++id,preview:audition,started:false}
  channels.set(channel,entry)
  if(audition){preview=key;notify()}
  const packet={op:'start',id:entry.id,channel}
  try{
   let call
   if(event.fleet){
    call=await renderCall(event.fleet,get().fleetVoice,speech,crew.read,get())
    packet.parts=call.parts
   }else if(row.mode==='file'){
    const err=row.file?inspect(row.file):'missing'
    if(err)throw Error(err)
    packet.src=pathToFileURL(row.file).href
    packet.rate=row.slow?.78:1
    packet.loop=channel==='music'&&!audition
   }else{
    const input=phrase(event)
    packet.pcm=await speech.render(input)
    packet.rate=row.mode==='speech'?input.rate:1
    packet.radio=row.mode==='speech'&&get().effect==='radio'
   }
   if(channels.get(channel)!==entry)return ''
   if(muted()){stop(entry);return 'muted'}
   entry.gain=packet.gain=gain(entry)
   if(send(packet)===false)throw Error('read')
   entry.started=true
   if(call&&!audition){
    entry.overlay={cues:call.cues,header:call.header,started:Date.now()}
    if(get().fleetSubtitles)crew.caption?.(entry.overlay)
   }
   if(call&&audition){entry.recorded=call.saved;previewSource=call.saved?'recording':'system'}
   if(!audition&&packet.gain>0)onPlay(key)
   levels()
   // Bound auditions and short effects. Selected damage music alone loops.
   const span=audition?15000:channel==='music'?row.minutes*60000:45000
   if(span)entry.timer=later(()=>ended(entry.id,''),span)
   return ''
  }catch(error){
   if(channels.get(channel)!==entry)return ''
   stop(entry)
   const reason=issue(error.message,key)
   if(!audition)next()
   return reason
  }
 }
 function dispatch(event){
  if(muted()||!get().rows[event.key].enabled)return false
  if(event.key==='hullFinal'&&clock()<mambaUntil)return false
  if((danger()||clock()<priorityUntil)&&!event.key.startsWith('hull'))return false
  stopPreview()
  const current=channels.get('call')
  // One soft, non-verbal receipt can accompany a routine call. Never mix two voices.
  if(current&&event.key==='income'&&get().rows.income.mode==='ding'){
   if((current.fleet?.weight??weight(current.key))>=3)return false
   void start(event);return true
  }
  if(current&&event.key!=='hullMusic'){
   const score=weight(event.key)
   if(score<(current.fleet?.weight??weight(current.key))||score===2&&score===weight(current.key)){
    // Do not repeat a stale low-shield call or speak delayed receipts.
    if(score===2&&queue.length<4&&!queue.some(x=>x.key===event.key))queue.push({...event,queuedAt:clock()})
    return false
   }
   if(score>=4)queue=[]
  }
  void start(event)
  return true
 }
 function observe(raw){
  if(!enabled)return
  if(muted()){reset();return}
  fleet?.observe(raw)
  const result=gate.tick(raw,get().rows,clock())
  if(!result)return
  for(const entry of channels.values())if(!entry.preview&&!entry.fleet&&entry.key!=='eason'&&
    (entry.key==='income'?result.stopIncome:result.stop||entry.channel==='music'&&result.stopMusic))stop(entry)
  if(result.stop){queue=[];pendingStart=undefined;boardingUntil=mambaUntil=0}
  const now=clock()
  if(raw?.vehicle?.state?.power?.powerplants!==true)pendingStart=undefined
  const events=result.events.sort((a,b)=>weight(b.key)-weight(a.key))
  for(const event of events){
   if(event.key==='startup')pendingStart=now
   else dispatch(event)
  }
  // Leave the existing welcome announcement its first three-second slot.
  // Debounce on fresh live frames so an abandoned seat never speaks later.
  if(pendingStart!==undefined&&now-pendingStart>=3350&&now>=boardingUntil){
   if(now-pendingStart<=20000)dispatch({key:'startup'})
   pendingStart=undefined
  }
  const pending=fleet?.pending()||pendingStart!==undefined||[...channels.values()].some(x=>!x.preview&&x.key!=='eason')
  if(pending){
   if(lease?.refresh)lease.refresh()
   else{cancel(lease);lease=later(reset,freshMs)}
  }else if(lease){cancel(lease);lease=null}
  levels()
 }
 function onWarning(key,duration=0){
  if(!channels.size&&!enabled)return
  stopPreview()
  fleet?.warning(key,duration)
  if(key.startsWith('welcome'))boardingUntil=clock()+(duration||7500)+220
  if(key==='mamba')mambaUntil=clock()+(duration||4500)
  if(!['eject','ejectVoice','mamba','missile','pull','sink','terrain','gearCheck','qtDisconnect','qtTicks','traffic','radarAlarm','system','cabinPA'].includes(key))return
  stop(channels.get('tone'))
  priorityUntil=Math.max(priorityUntil,clock()+Math.min(12000,Math.max(duration,key==='eject'?550:1350)))
  queue=[]
  const call=channels.get('call')
  // Keep the location, routing, volume, siren and repetition count of the
  // main alarm untouched. Never layer two different Mamba recordings.
  if(call&&(!call.key.startsWith('hull')||key==='mamba'))stop(call)
  cancel(duckTimer);duckTimer=later(levels,Math.max(1,priorityUntil-clock()+1));levels()
 }
 function wake(){
  if(muted()||!get().rows.eason.enabled)return false
  return dispatch({key:'eason'})
 }
 async function action(op,value={}){
  if(!ready())return null
  if(op==='get')return view()
  if(op==='stop'){stopPreview();return view()}
  if(op==='voices'){
   try{voices=await speech.list();return view(voices.length?'':'language')}
   catch{return view('helper')}
  }
  if(choosing)return view('busy')
  const key=value?.key
  if(op==='audition'&&fleet){
   const id=value?.line,role=value?.role
   const maker=id==='safety'&&get().fleetMaker!=='auto'?get().fleetMaker:value?.maker
   const {classes,actions}=require('./crew-lines.cjs')
   if(!Object.hasOwn(makers,maker)||!classes.includes(role)||(!['safety','gate','weakHull','weakShields','shields','hull'].includes(id)&&!Object.hasOwn(actions,id)))return view('format')
   if(muted())return view('muted')
   if(danger()||[...channels.values()].some(x=>!x.preview))return view('busy')
   stopPreview();previewSource=''
   const e={maker,voice:makers[maker][3],effect:'pa',role:get().fleetWording==='pilot'?'pilot':role,key:id,weight:0,n:35,duty:'civil'}
   const err=await start({key:'fleet',fleet:e},true)
   return view(err,'fleet')
  }
  if(!keys.includes(key)&&!(op==='set'&&key==='general'))return view('format')
  problem()
  if(op==='preview'){
   if(muted())return view('muted',key)
   if(danger()||[...channels.values()].some(item=>!item.preview))return view('busy',key)
   stopPreview()
   const err=await start({key,amount:key==='income'?'2500':undefined},true)
   return view(err,key)
  }
  let error
  if(op==='pick'&&fileKeys.includes(key)){
   stopPreview();choosing=true;notify()
   let file
   try{file=await pick(extensions.slice())}catch{problem('read',key)}
   finally{choosing=false}
   if(!file||!ready()){notify();return view()}
   error=store.link(key,file)
  }else if(op==='remove')error=store.link(key,null)
  else if(op==='set')error=store.set(key,value.field,value.value)
  else return view('format',key)
  if(error)return view(error,key)
  // Visibility is independent of the playback lane and detector history.
  if(key==='general'&&value.field==='fleetSubtitles'){
   const overlay=channels.get('call')?.overlay
   if(overlay)crew.caption?.(get().fleetSubtitles?overlay:null)
   sync();notify();return view()
  }
  stopPreview();refresh()
  if(key==='general'&&value.field?.startsWith('fleet'))fleet?.change(value.field)
  if(key!=='general'){
   queue=queue.filter(event=>event.key!==key)
   for(const active of channels.values())if(active.key===key)stop(active)
   // Never count activity from before a row was enabled or a limit moved.
   if(['enabled','at'].includes(value.field))gate.forget(key)
   if(key==='startup')pendingStart=undefined
   if(!enabled)reset()
  }
  sync();notify()
  return view()
 }
 function suspend(){reset();stopAll();cancel(duckTimer);priorityUntil=0}
 function close(){closed=true;suspend();speech.close()}
 return {replyEffect:()=>get().fleetEffect,control:e=>fleet?.control(e),requestGate:()=>fleet?.requestGate(),leaveGate:()=>fleet?.leaveGate(),action,observe,onWarning,wake,reset,sync,ended,suspend,stopPreview,close}
}
module.exports={shipRadio}
