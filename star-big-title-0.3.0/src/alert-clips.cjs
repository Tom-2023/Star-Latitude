'use strict'
// Only user-selected, decoded mono samples enter this store. Neither source
// paths nor imported samples are included in preferences, logs or diagnostics.
const fs=require('node:fs'),path=require('node:path')
const samples=require('./flight-chimes.cjs')
const voiceLine=require('./boarding-voices.cjs')
const lampDefaults={powerAlarm:'navy-c',engineAlarm:'navy-a',shieldAlarm:'navy-a',coolAlarm:'navy-c',driveAlarm:'navy-d',weaponAlarm:'navy-e',radarAlarm:'navy-e'}
const alertTypes=['warning','navy-a','navy-c','navy-d','navy-e','custom']
const versions={eject:['factory','original','navy-b','evac-cabin','evac-general','evac','custom'],system:['modules',...alertTypes],traffic:['original','warning','custom']}
for(const key of Object.keys(lampDefaults))versions[key]=['group',...alertTypes]
const welcome=['welcomePilot','welcomeCaptain','welcomeGunner','welcomeEngineer','welcomeTorpedo']
const {importedOnly}=require('./alert-policy.cjs')
const builtIn=(k,id)=>versions[k]?.includes(id)?(voiceLine.sample(id)||samples[id]||null):null
const titleKeys=['original','cinematic','military','engineering']
const keys=new Set([...require('./alert-policy.cjs').order,...titleKeys])
const maxBytes=320000 // ten seconds at 16 kHz, signed 16-bit mono
const maxLength=4*Math.ceil(maxBytes/3)
const optional=k=>importedOnly(k)||k==='system'||k.endsWith('Alarm')
function open(dir){
 const base=path.join(dir,'AlertClips'),data=new Map()
 const target=k=>path.join(base,k+'.json')
 const percent=n=>Number.isInteger(n)&&n>=0&&n<=100
 const valid=(k,s)=>{
  if(typeof s!=='string'||s.length>maxLength||s.length%4||!/^[A-Za-z0-9+/]+=*$/.test(s))return false
  const bytes=Buffer.from(s,'base64')
  return bytes.length>=1280&&!(bytes.length%2)&&bytes.length<=(k==='qtTicks'?28800:k==='cabinPA'?177600:maxBytes)&&bytes.toString('base64')===s
 }
 function safeDir(){
  return fs.lstatSync(base).isDirectory()&&!fs.lstatSync(dir).isSymbolicLink()
 }
 if(fs.existsSync(base))for(const k of keys)try{
  if(!safeDir()||!fs.existsSync(target(k)))continue
  const st=fs.lstatSync(target(k))
  if(!st.isFile()||st.size>maxLength+512)continue
  const {level,pcm,on=true,voice,presentation}=JSON.parse(fs.readFileSync(target(k),'utf8'))
  if(percent(level)&&typeof on==='boolean'&&(pcm===null||valid(k,pcm)))data.set(k,{level,pcm,on,presentation:k==='welcomeCaptain'?voiceLine.options(presentation):undefined,voice:versions[k]?.includes(voice)?voice:undefined})
 }catch{}
 const level=k=>data.get(k)?.level??100
 const voice=k=>data.get(k)?.voice||(data.get(k)?.pcm?'custom':versions[k]?.[0])
 // A module can use the group choice, including its own named default, or
 // override that choice without erasing a previously imported recording.
 const resolve=k=>{
  const group=voice(k)==='group'
  const selected=voice(group?'system':k)
  return selected==='modules'?lampDefaults[k]||'warning':selected
 }
 const original=(k,hull)=>{
  let id=resolve(k)
  if(id==='factory'&&k==='eject'){
   const ship=String(hull?.className||hull?.nameEn||hull?.name||'').replace(/[^a-z0-9]/ig,'')
   id=voiceLine.bank(hull||{}).touring?'evac-cabin':/^(?:rsi)?polaris(?:standard|collectormilitary)?$/i.test(ship)?'navy-b':'evac-general'
  }
  if(id==='custom')return data.get(voice(k)==='group'?'system':k)?.pcm||null
  return builtIn(k,id)||null
 }
 // Clip access remains limited to explicitly imported user files.
 const clip=k=>data.get(k)?.pcm||(k.endsWith('Alarm')?data.get('system')?.pcm:null)
 const paSilence=Buffer.alloc(2200),bookend=Buffer.from(samples.chime,'base64')
 const presentation=()=>data.get('welcomeCaptain')?.presentation||voiceLine.defaults
 const announcement=(k,hull)=>(k==='easonAck'||k==='ejectVoice'||k==='cabinPA'||welcome.includes(k))&&!original(k)?voiceLine.make(k,hull,presentation()):null
 const playback=(k,hull)=>{
  const pcm=original(k,hull)
  if(!pcm)return announcement(k,hull)?.pcm||null
  if(k!=='cabinPA')return pcm
  return Buffer.concat([bookend,paSilence,Buffer.from(pcm,'base64'),paSilence,bookend]).toString('base64')
 }
 const enabled=k=>titleKeys.includes(k)?data.get(k)?.on!==false:!optional(k)||!!original(k)
 function titleMix(){
  return Object.fromEntries(titleKeys.map(k=>[k,{on:enabled(k),level:level(k),pcm:clip(k)}]))
 }
 function list(){
  return Object.fromEntries([...keys].map(k=>[k,{level:level(k),custom:!!data.get(k)?.pcm,group:voice(k)==='group',resolved:resolve(k),voice:voice(k),enabled:enabled(k),...(k==='welcomeCaptain'?{presentation:{...presentation()}}:{})}]))
 }
 function change(k,what,v){
  if(!keys.has(k))return false
  const entry={level:level(k),pcm:data.get(k)?.pcm||null,on:data.get(k)?.on!==false,voice:data.get(k)?.voice,presentation:data.get(k)?.presentation}
  if(what==='presentation'&&k==='welcomeCaptain'&&voiceLine.options(v))entry.presentation=voiceLine.options(v)
  else if(what==='level'&&percent(v))entry.level=v
  else if(what==='on'&&titleKeys.includes(k)&&typeof v==='boolean')entry.on=v
  else if(what==='clip'&&(v===null||valid(k,v))){entry.pcm=v;entry.voice=v&&versions[k]?'custom':undefined}
  else if(what==='voice'&&versions[k]?.includes(v)&&(v!=='custom'||entry.pcm))entry.voice=v
  else return false
  const file=target(k),temp=file+'.'+process.pid+'.'+Date.now()+'.tmp'
  let made=false
  try{
   if(!fs.existsSync(base))fs.mkdirSync(base,{mode:0o700})
   if(!safeDir()||(fs.existsSync(file)&&!fs.lstatSync(file).isFile()))return false
   fs.writeFileSync(temp,JSON.stringify(entry),{flag:'wx',mode:0o600})
   made=true;fs.renameSync(temp,file);made=false;data.set(k,entry)
   return list()
  }catch{return false}
  finally{if(made)try{fs.unlinkSync(temp)}catch{}}
 }
 function adjust(k,volume){
  if(!keys.has(k)||!enabled(k))return 0
  const size=k.endsWith('Alarm')?level('system'):100
  return level(k)*size*volume/10000
 }
 function active(settings){
  return Object.fromEntries(Object.entries(settings).map(([k,to])=>[k,adjust(k,100)>0?to:'off']))
 }
 // Only return the two selected, local sounds for a deliberate console audition.
 function evacPreview(ship,volume){
  const parts=['eject','ejectVoice'].map(key=>({key,pcm:playback(key,ship),volume:adjust(key,volume)}))
  return parts.every(p=>p.pcm&&p.volume>0)?parts:false
 }
 return {list,change,clip,playback,adjust,active,titleMix,presentation,announcement,evacPreview}
}
module.exports={open,titleKeys}
