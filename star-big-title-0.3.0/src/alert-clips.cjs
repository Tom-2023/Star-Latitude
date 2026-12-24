'use strict'
// Only user-selected, decoded mono samples enter this store. Neither source
// paths nor imported samples are included in preferences, logs or diagnostics.
const fs=require('node:fs'),path=require('node:path')
const titleKeys=['original','cinematic','military','engineering']
const keys=new Set([...require('./alert-policy.cjs').order,...titleKeys])
const maxBytes=320000 // ten seconds at 16 kHz, signed 16-bit mono
const maxLength=4*Math.ceil(maxBytes/3)
const optional=k=>k==='proximity'||k==='system'||k.endsWith('Alarm')
function open(dir){
 const base=path.join(dir,'AlertClips'),data=new Map()
 const target=k=>path.join(base,k+'.json')
 const percent=n=>Number.isInteger(n)&&n>=0&&n<=100
 const valid=(k,s)=>{
  if(typeof s!=='string'||s.length>maxLength||s.length%4||!/^[A-Za-z0-9+/]+=*$/.test(s))return false
  const bytes=Buffer.from(s,'base64')
  return bytes.length>=1280&&!(bytes.length%2)&&bytes.length<=(k==='qtTicks'?28800:maxBytes)&&bytes.toString('base64')===s
 }
 function safeDir(){
  return fs.lstatSync(base).isDirectory()&&!fs.lstatSync(dir).isSymbolicLink()
 }
 if(fs.existsSync(base))for(const k of keys)try{
  if(!safeDir()||!fs.existsSync(target(k)))continue
  const st=fs.lstatSync(target(k))
  if(!st.isFile()||st.size>maxLength+512)continue
  const {level,pcm,on=true}=JSON.parse(fs.readFileSync(target(k),'utf8'))
  if(percent(level)&&typeof on==='boolean'&&(pcm===null||valid(k,pcm)))data.set(k,{level,pcm,on})
 }catch{}
 const level=k=>data.get(k)?.level??100
 const clip=k=>data.get(k)?.pcm||(k.endsWith('Alarm')?data.get('system')?.pcm:null)
 const enabled=k=>titleKeys.includes(k)?data.get(k)?.on!==false:!!clip(k)||!optional(k)
 function titleMix(){
  return Object.fromEntries(titleKeys.map(k=>[k,{on:enabled(k),level:level(k),pcm:clip(k)}]))
 }
 function list(){
  return Object.fromEntries([...keys].map(k=>[k,{level:level(k),custom:!!data.get(k)?.pcm,group:!data.get(k)?.pcm&&!!clip(k),enabled:enabled(k)}]))
 }
 function change(k,what,v){
  if(!keys.has(k))return false
  const entry={level:level(k),pcm:data.get(k)?.pcm||null,on:data.get(k)?.on!==false}
  if(what==='level'&&percent(v))entry.level=v
  else if(what==='on'&&titleKeys.includes(k)&&typeof v==='boolean')entry.on=v
  else if(what==='clip'&&(v===null||valid(k,v)))entry.pcm=v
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
 return {list,change,clip,adjust,active,titleMix}
}
module.exports={open,titleKeys}
