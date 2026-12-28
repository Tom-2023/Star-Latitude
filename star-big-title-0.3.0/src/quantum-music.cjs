'use strict'
// Local playback is the default. A paired phone needs fresh approval at both
// ends. Never put paths, grants or media in telemetry, reports or layout exports.
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {randomUUID}=require('node:crypto')
const extensions=['mp3','wav','ogg','flac','m4a','aac']
const defaults={enabled:false,volume:28,fadeIn:1,fadeOut:2,file:''}
const limit=16
const label=file=>path.basename(file).replace(/[\u202a-\u202e\u2066-\u2069]/g,'')
function local(file){
 if(typeof file!=='string'||!file||file.length>32767||!path.isAbsolute(file)||/[\u0000-\u001f]/.test(file))return false
 if(/^[\\/]{2}/.test(file)||file.slice(2).includes(':'))return false
 return extensions.includes(path.extname(file).slice(1).toLowerCase())
}
function value(key,v){
 return ['enabled','resume','loop'].includes(key)?typeof v==='boolean':Number.isInteger(v)&&v>=0&&v<=
  (key==='volume'?100:key==='fadeIn'||key==='fadeOut'?3:-1)
}
function load(file){
 const q={...defaults}
 try{
  if(fs.lstatSync(file).size>65536)return q
  const item=JSON.parse(fs.readFileSync(file,'utf8'))
  if(item.file!==''&&!local(item.file))return q
  q.file=item.file
  if(q.file&&Array.isArray(item.additional)&&item.additional.length<limit&&item.additional.every(local))
   q.additional=item.additional
  for(const key of ['volume','fadeIn','fadeOut','enabled','resume','loop'])if(value(key,item[key]))q[key]=item[key]
 }catch{}
 return q
}
// Verify a bounded header before handing a local file to the media engine.
// Chromium performs the actual container and codec check.
function inspect(file){
 if(!local(file))return 'format'
 let fd
 try{
  const st=fs.lstatSync(file)
  if(!st.isFile()||!local(fs.realpathSync.native(file)))return 'format'
  if(st.size>256*1024*1024)return 'size'
  if(st.size<16)return 'format'
  fd=fs.openSync(file,'r')
  const b=Buffer.alloc(16)
  if(fs.readSync(fd,b,0,16,0)!==16)return 'read'
  const magic=b.toString('latin1')
  if(!(magic.startsWith('ID3')||magic.startsWith('fLaC')||magic.startsWith('OggS')||
    /^(RIFF|RF64)/.test(magic)&&magic.slice(8,12)==='WAVE'||magic.slice(4,8)==='ftyp'||
    (b[0]===255&&(b[1]&224)===224)))return 'format'
  return ''
 }catch(e){return e.code==='ENOENT'?'missing':'read'}
 finally{if(fd!==undefined)try{fs.closeSync(fd)}catch{}}
}
function music({dir,pick,send,phone=null,status=()=>{},allow=()=>true,settings=()=>({}),danger=()=>false,clock=Date.now,schedule=setTimeout,cancel=clearTimeout}){
 const file=path.join(dir,'quantum-music.json')
 let prefs=load(file),fault='',available=!!prefs.file
 let id=0,playing=null,choosing=false,seq=null,lastShip='',lastFrame=0,settle=0,travel=false,handled=false
 let watchdog=null,exiting=null,review=null,clearAfter=null,interruptedShip='',lastEta=null
 let index=0,initial=0,position=0,link=null
 const tracks=()=>prefs.file?[prefs.file,...(prefs.additional||[])]:[]
 const current=()=>index===0?prefs.file:prefs.additional[index-1]
 const rewind=(start=initial)=>{index=start;position=0}
 const state=(error=fault)=>({enabled:prefs.enabled,volume:prefs.volume,fadeIn:prefs.fadeIn,fadeOut:prefs.fadeOut,
  name:label(current()),
  ...(phone?{tracks:tracks().map(label),index,position:Math.floor(position),resume:!!prefs.resume,loop:!!prefs.loop,
   output:link?(link.accepted?'phone':'pending'):'computer'}:{}),
  available,previewing:playing?.type==='preview',busy:travel||choosing,...(error?{error}:{})})
 const notify=()=>status(state())
 const later=(fn,ms)=>{const t=schedule(fn,Math.max(0,ms));t?.unref?.();return t}
 function save(next){
  const temp=file+'.'+randomUUID()+'.tmp'
  try{
   const text=JSON.stringify(next)
   if(Buffer.byteLength(text)>65536)return false
   fs.writeFileSync(temp,text,{encoding:'utf8',mode:0o600,flag:'wx'})
   fs.renameSync(temp,file)
   prefs=next
   return true
  }catch{try{fs.unlinkSync(temp)}catch{};return false}
 }
 function output(packet,owner=playing){
  if(!owner?.remote)return send(packet)
  return owner.remote.send(packet,owner.file)
 }
 function stop(){
  cancel(review);review=null;cancel(clearAfter);clearAfter=null
  if(!playing)return
  const old=playing;playing=null
  output({op:'stop',id:old.id},old)
  if(old.type==='preview')notify()
 }
 function stopPreview(){if(playing?.type==='preview')stop()}
 function leave(interrupted=false){
  if(travel)interruptedShip=interrupted?lastShip:''
  else if(!interrupted)interruptedShip=''
  lastEta=null
  cancel(watchdog);watchdog=null;cancel(exiting);exiting=null
  if(playing?.type==='travel')stop()
  const changed=travel
  travel=false;handled=false;settle=0;lastShip='';lastFrame=0
  if(changed)notify()
 }
 function revoke(){
  const prev=link
  if(!prev)return
  link=null
  if(playing?.remote)stop()
  prev.target.revoke()
  notify()
 }
 function reset(){leave();seq=null;revoke()}
 function stale(){leave(true)}
 function quiet(){return !allow()||settings()?.audioEnabled===false||!prefs.volume||danger()}
 function fade(ms){
  if(!playing)return
  if(!ms||ms<=12){stop();return}
  const when=clock()+ms
  if(playing.by&&playing.by<=when+30)return
  cancel(clearAfter)
  playing.by=when
  output({op:'fade',id:playing.id,ms,when})
  clearAfter=later(stop,ms+12)
 }
 function play(type){
  if(quiet())return 'muted'
  if(!prefs.file)return 'missing'
  if(link&&!link.accepted)return 'pending'
  if(link&&(!link.target.valid()||link.target!==phone?.())){revoke();return 'offline'}
  const selected=current(),error=inspect(selected)
  if(error){fault=error;available=false;notify();return error}
  stop()
  fault='';available=true
  const now=clock()
  const remote=link?.target,resume=type==='travel'&&!!prefs.resume
  playing={id:++id,type,remote,file:selected,at:now}
  if(output({op:'start',id,...(remote?{}:{src:pathToFileURL(selected).href}),
   ...(resume?{offset:position,resume:true}:{}),volume:prefs.volume,fadeIn:prefs.fadeIn,fadeOut:prefs.fadeOut,at:now})===false){
   playing=null;fault='read';notify();return fault
  }
  if(type==='preview'){
   review=later(()=>fade(prefs.fadeOut*1000),12000-prefs.fadeOut*1000)
   notify()
  }
  return ''
 }
 function progress(which,seconds,source=null){
  if(!playing||which!==playing.id||(playing.remote||null)!==source||!prefs.resume||playing.type!=='travel'||
   !Number.isFinite(seconds)||seconds<0||seconds>86400)return false
  position=seconds;return true
 }
 function finished(which,error,source=null){
  if(!playing||which!==playing.id||(playing.remote||null)!==source)return false
  const prior=playing
  stop()
  if(error==='format'||error==='read'){fault=error;available=false}
  else if(prior.type==='travel'&&!prior.by&&!exiting&&travel){
   const next=index+1,more=next<tracks().length
   rewind(more?next:0)
   if((more||prefs.loop)&&!quiet()&&prefs.enabled&&clock()-lastFrame<1250&&
     (lastEta==null||lastEta-(clock()-lastFrame)/1000>exitLead()+prefs.fadeOut+.35)){
    if(clock()-prior.at<180){fault='format';available=false}
    else play('travel')
   }
  }
  notify();return true
 }
 function authorize(){
  if(link||travel||playing)return 'busy'
  if(quiet()||!prefs.enabled)return 'muted'
  if(!prefs.file||tracks().some(file=>inspect(file)))return 'missing'
  const target=phone?.()
  if(!target)return 'offline'
  fault=''
  const pending=link={target,accepted:false}
  const sent=target.request({
   state(status){
    if(link!==pending)return
    if(status==='accepted'){link.accepted=true}
    else{
     link=null
     if(playing?.remote===target)stop()
     fault=['declined','timeout'].includes(status)?status:'offline'
    }
    notify()
   },
   position:(id,seconds)=>progress(id,seconds,target),
   ended:(id,error)=>finished(id,error,target)
  },tracks())
  if(!sent){link=null;return 'offline'}
  return ''
 }
 function stopAudio(){if(travel)handled=true;stop()}
 function sync(){if(quiet())stopAudio();if(!allow()||settings()?.audioEnabled===false)revoke()}
 function onWarning(key){
  if(!playing)return
  if(key==='qtDisconnect'||key==='qtTicks'||key==='eject'||key==='mamba'||key==='ejectVoice'||key==='evacMix')stopAudio()
  else if(['pull','missile','sink','terrain','radarAlarm','cabinPA','briefing','tour','traffic','proximity','gearCheck','fire','system','easonAck'].includes(key))output({op:'duck',id:playing.id})
 }
 function exitLead(){
  const s=settings(),active=k=>s?.alertVolume>0&&['computer','phone'].includes(s?.alerts?.[k])
  return active('qtDisconnect')?7.05:active('qtTicks')?3.32:.32
 }
 function observe(raw){
  if(!allow()){reset();stopPreview();return}
  if(link&&(link.target!==phone?.()||link.accepted&&!link.target.valid()))revoke()
  const v=raw?.vehicle?.state,a=raw?.actor?.state,q=v?.quantumTravel
  const live=raw?.game?.state==='GAME_STATE_IN_GAME'&&v?.type==='VEHICLE_TYPE_SPACESHIP'&&
   a?.locomotion==='ACTOR_LOCOMOTION_STATE_SEATED'&&!a.dead&&!a.incapacitated&&
   raw?.actor?.vitals?.health!==0&&v.health!==0
  const n=raw?.header?.sequence
  if(n!=null){
   const key=String(n)
   if(!/^\d{1,20}$/.test(key)||seq!=null&&BigInt(key)<=seq)return
   seq=BigInt(key)
  }
  if(!live){leave();return}
  const now=clock()
  if(q?.state!=='QUANTUM_TRAVEL_STATE_TRAVELING'){
   settle=0
   if(!q){if(travel&&now-lastFrame>=400)stale();return}
   if(travel&&now-lastFrame<600){
    if(!exiting)exiting=later(leave,430)
    if(playing?.type==='travel')stopAudio()
    return
   }
   leave()
   return
  }
  const key=[v.className,v.name].join('/')
  if(lastShip&&lastShip!==key)leave()
  lastShip=key;lastFrame=now
  cancel(exiting);exiting=null
  if(watchdog?.refresh)watchdog.refresh()
  else{cancel(watchdog);watchdog=later(stale,1250)}
  if(!travel){
   travel=true;handled=interruptedShip===key;interruptedShip='';stopPreview();notify()
  }
  if(raw.game.menuOpen||quiet()||!prefs.enabled||!prefs.file){
   stopAudio()
   return
  }
  const eta=Number.isFinite(q.etaSeconds)&&q.etaSeconds>0?q.etaSeconds:null
  const tail=exitLead(),seconds=eta===null?Infinity:eta-tail
  if(eta!==null)lastEta=eta
  else if(q.etaSeconds===0&&lastEta!==null&&lastEta<=tail+prefs.fadeOut+1){stopAudio();return}
  // Commit to a single end point per jump. A noisy ETA never restarts it.
  if(seconds<=0){stopAudio();return}
  if(!handled){
   if(++settle<2)return
   handled=true
   if(seconds<=prefs.fadeOut+.35)return
   if(!prefs.resume)rewind()
   if(play('travel'))return
  }
  if(playing?.type==='travel'&&seconds<=prefs.fadeOut)fade(seconds*1000)
 }
 async function action(op,change){
  if(!allow())return {...state(),...(phone?{tracks:[]}:{}),name:'',available:false,enabled:false}
  if(op==='get'){
   if(prefs.file&&!playing&&!choosing){fault=inspect(current());available=!fault}
   return state()
  }
  if(op==='stop'){stopPreview();return state()}
  if(op==='computer'){revoke();return state()}
  if(choosing)return state('busy')
  if(op==='authorize'){
   const reason=authorize()
   if(reason)return state(reason)
   notify();return state()
  }
  if(op==='choose'){
   if(travel||playing)return state('busy')
   if(!Number.isInteger(change)||change<0||change>=tracks().length)return state('format')
   initial=change;rewind();fault=inspect(current());available=!fault;notify();return state()
  }
  if(op==='preview'){
   if(travel)return state('busy')
   const fail=play('preview')
   return state(fail)
  }
  if(op==='pick'){
   if(travel)return state('busy')
   stopPreview();choosing=true;notify()
   let selected
   try{selected=await pick(extensions.slice())}catch{fault='read'}
   finally{choosing=false}
   if(!selected||!allow()){notify();return state()}
   if(travel){notify();return state('busy')}
   const list=Array.isArray(selected)?selected:[selected]
   if(list.length<1||list.length>limit){notify();return state('limit')}
   const reason=list.map(inspect).find(Boolean)
   if(reason){notify();return state(reason)}
   if(!save({...prefs,enabled:true,file:list[0],additional:list.slice(1)})){notify();return state('save')}
   initial=0;rewind();revoke()
   fault='';available=true
  }else if(op==='set'){
   if(!change||typeof change!=='object'||Array.isArray(change)||!Object.keys(change).length||
    !Object.entries(change).every(([key,val])=>value(key,val)))return state('format')
   if(change.enabled===true&&(!prefs.file||inspect(current())))return state('missing')
   if((change.resume!=null||change.loop!=null)&&(travel||playing))return state('busy')
   if(!save({...prefs,...change}))return state('save')
   if(change.resume===false)rewind()
   if(change.enabled===false||prefs.volume===0){stopAudio();revoke()}
   else if(playing&&change.volume!==undefined)output({op:'volume',id:playing.id,volume:prefs.volume})
  }else if(op==='remove'){
   if(!save({...prefs,file:'',additional:[],enabled:false}))return state('save')
   initial=0;rewind();stopAudio();revoke();available=false;fault=''
  }else return state('format')
  notify()
  return state()
 }
 return {action,observe,finished,progress,reset,stopPreview,stopAudio,sync,onWarning,state,close(){reset();stop()}}
}
module.exports={music,inspect,extensions}
