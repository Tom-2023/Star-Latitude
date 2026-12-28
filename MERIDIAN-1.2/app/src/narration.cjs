'use strict'
// Route only a bundled track key and clock sample. Receivers never nominate a file path.
const listed=new Set(['/v5/strike-voice.mp3','/v5/nyx-mira.mp3','/v5/orison-voice.mp3','/v5/hathor-voice.mp3']);
for(let i=1;i<=20;i++)listed.add('/v5/onyx-'+String(i).padStart(2,'0')+'.mp3');
// One reviewed 272 ms transceiver beep. It uses the same mute, destination,
// signed media list and pairing checks as station narration.
listed.add('/v5/arrival-signal-b.mp3')
// Recorded station broadcasts only. 46, 61, 71 and 80 have no verified site.
for(let i=1;i<=79;i++)if(![46,61,71].includes(i))listed.add('/v5/arrival-'+String(i).padStart(2,'0')+'.mp3');
for(const id of '400i 600iexplorer 600itouring 890jump a2hercules asgard c2hercules carrack carrackexpedition caterpillar constellationmkivandromeda constellationmkivaquila constellationmkivphoenix constellationmkivphoenixemerald constellationmkivtaurus constellationmkivtauruswikelowarspecial constellationmkvcentaurus galaxy hammerhead hullc idrism idrisp ironclad ironcladassault liberator m2hercules perseus polaris reclaimer starfarer starfarergemini starlancermax starlancertac tiburon'.split(' ')){
 for(const role of ['','-pilot'])listed.add('/v5/command-tour-'+id+role+'.mp3')
}
// Limit relay and HTTP to files shipped for a ready timeline. Some development
// packages contain an older MP3 under the same name while its new script is silent.
const fs=require('node:fs'),path=require('node:path')
// Full guides are opt-in per completed, compiled slot. Never infer a file
// from a directory scan or from a client-supplied route.
try{
 const guides=require('./renderer/v5/arrival-guide.js')
 for(const [name,sum] of Object.entries(guides)){
  const full=/^arrival-(?:stanton|pyro|nyx|(?!46|61|71)(?:0[1-9]|[1-7][0-9]))-full\.mp3$/.test(name)
  const radio16=/^arrival-(?:01|02|04|05|1[0-3]|2[2-9]|3[0-9]|4[0178])-radio16\.mp3$/.test(name)
  if((full||radio16)&&/^[a-f0-9]{64}$/.test(sum))listed.add('/v5/'+name)
 }
}catch{/* older packages ship only the fixed opening list */}
const declared=Object.freeze([...listed])
const media=new Set()
function indexRecordings(){
 let tours
 try{tours=require('./renderer/v5/command-tour-lines.js')}catch{/* leave incomplete tours silent */}
 for(const url of declared){
  const tour=/^\/v5\/command-tour-([a-z0-9]+)(-pilot)?\.mp3$/.exec(url)
  if(tour&&!tours?.recording(tour[1],tour[2]?'pilot':'captain'))continue
  try{
   const file=fs.lstatSync(path.join(__dirname,'renderer',url.slice(1)))
   if(file.isFile()&&file.size>0)media.add(url)
  }catch{/* missing or unreadable media must not be routed */}
 }
}
indexRecordings()
const kinds=['briefing','captain','pilot']
const route=(v,k)=>['phone','computer','off','follow'].includes(v)?v:k==='briefing'?'computer':'follow'
function preferences(settings){
 return Object.fromEntries(kinds.map(k=>[k+'Output',route(settings[k+'Output'],k)]))
}
function voiceKey(name){
 if(typeof name!=='string'||!media.has('/v5/'+name))return null
 return name.startsWith('command-tour-')?(name.endsWith('-pilot.mp3')?'pilot':'captain'):'briefing'
}
function makeRelay({deliver,prefs,clock=Date.now}){
 let active
 function close(){
  const old=active;active=null
  if(old)deliver(old.to,{op:'stop'})
 }
 function allowed(kind,cfg){
  return cfg.audioEnabled!==false&&(kind==='briefing'?cfg.briefingVoice!==false:cfg.tourVoice!==false&&cfg.tourVolume>0)
 }
 function refresh(){
  if(!active)return
  const cfg=prefs()
  if(cfg[active.kind+'Output']!==active.to||!allowed(active.kind,cfg))close()
 }
 function receive(sender,frame){
  if(!sender||!frame||!Number.isInteger(frame.id)||frame.id<=0||frame.id>0x7fffffff)return false
  if(frame.op==='stop'){
   if(sender!==active?.sender||frame.id!==active.id)return false
   close();return true
  }
  const {name,id,ms,gain}=frame
  if(frame.op!=='sync'||!Number.isInteger(ms)||ms<0||ms>900000||!Number.isInteger(gain)||gain<0||gain>100)return false
  const kind=voiceKey(name),cfg=prefs()
  if(!kind||!allowed(kind,cfg))return false
  const to=cfg[kind+'Output']
  if(!['computer','phone'].includes(to))return false
  const t=clock()
  // A duplicated display playing the same film must not restart, seek or stop the primary.
  if(active&&sender!==active.sender&&t-active.at<1750)return false
  if(active&&(sender!==active.sender||active.id!==id||active.to!==to||active.name!==name))close()
  const packet={op:'sync',name,ms,gain:Math.min(gain,kind==='briefing'?100:cfg.tourVolume)}
  const sent=deliver(to,packet)
  active=sent?{sender,kind,id,name,to,at:t}:null
  return !!active
 }
 return {receive,close,refresh,disconnect(sender){if(sender===active?.sender)close()}}
}
module.exports={media,declared,voiceKey,preferences,makeRelay}
