'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {execFile}=require('node:child_process')
const {shieldSteps}=require('./ship-radio-policy.cjs')

// Only named phrases and a verified positive whole-number delta can reach SAPI.
// No user name, balance, free-form text, transcript or file path is spoken.
function words(key,at,amount){
 if(key==='income'){
  if(typeof amount!=='string'||!/^[1-9]\d{0,18}$/.test(amount))return
  return ['到账 '+amount+' a U E C。',amount+' a U E C received.']
 }
 const ratio=Number.isInteger(at)&&at>0&&at<100
 if((key==='hullLow'||key==='hullFinal'||key==='hullMusic')&&ratio)
  return ['船体完整度已降至百分之'+at+'以下。','Hull integrity at or below '+at+' percent.']
 const shield=shieldSteps.find(n=>key==='shield'+n)
 if(shield)return ['总护盾已降至百分之'+shield+'以下。','Shields at or below '+shield+' percent.']
 return ({
  eason:['我在听。',"I'm listening."],
  startup:['UEE 联合政府提醒您，开船不规范，亲人两行泪。','A reminder from the U E E. Fly responsibly. Your family wants you home.'],
  powerplants:['主电源已关闭。','Main power off.'],
  engines:['引擎已关闭。','Engines off.'],
  weapons:['武器电源已关闭。','Weapons powered down.'],
  coolers:['冷却系统已关闭。','Cooling systems off.'],
  lifeSupport:['生命维持系统已关闭。','Life support off.'],
  gravityGenerators:['重力发生器已关闭。','Gravity generators off.'],
  sensors:['雷达与传感器已关闭。','Radar and sensors off.'],
  shieldGenerators:['护盾发生器已关闭。','Shield generators off.'],
  shieldEmitters:['护盾发射器已关闭。','Shield emitters off.'],
  lightsEnabled:['外灯已关闭。','Exterior lights off.']
 })[key]
}
function copper(){
 // One struck bell. Inharmonic partials decay at different rates.
 const count=13600,sample=Buffer.alloc(count*2)
 for(let i=0;i<count;i++){
  const t=i/16000
  const tone=Math.sin(t*2*Math.PI*1124)*Math.exp(-6*t)
   +.34*Math.sin(t*2*Math.PI*1997)*Math.exp(-11*t)
   +.13*Math.sin(t*2*Math.PI*3128)*Math.exp(-19*t)
  const envelope=Math.min(1,t*460,(count-1-i)/580)
  sample.writeInt16LE(Math.round(12500*tone*envelope),i*2)
 }
 return sample.toString('base64')
}
const encode=s=>Buffer.from(s,'utf8').toString('base64')
function speakers({packaged=false,folder}={}){
 const executable=path.join(packaged?process.resourcesPath:folder||path.resolve(__dirname,'../build/generated'),'StarLatitude.Voice.exe')
 const cache=new Map(),running=new Set()
 let bell,closed=false
 function invoke(op,input=''){
  return new Promise((resolve,reject)=>{
   if(closed||running.size>=3)return reject(Error('busy'))
   if(packaged){
    const hash=crypto.createHash('sha256').update(fs.readFileSync(executable)).digest('hex')
    if(hash!==require('../build/generated/runner.json').voiceSha256)return reject(Error('helper'))
   }
   const child=execFile(executable,[op],{encoding:'utf8',windowsHide:true,timeout:6000,maxBuffer:2*1024*1024},(err,data)=>{
    running.delete(child)
    if(err||closed)return reject(Error(data?.includes('ERROR language')?'language':'helper'))
    resolve(data.trim().split(/\r?\n/))
   })
   running.add(child)
   child.stdin.on('error',()=>{})
   child.stdin.end(input)
  })
 }
 async function list(){
  const rows=await invoke('--radio-voices')
  return rows.flatMap(line=>{
   const m=/^SPEAKER ((?:zh|en)-[a-zA-Z-]{2,15}) ([a-zA-Z0-9+/=]{1,512})$/.exec(line)
   if(!m)return []
   const name=Buffer.from(m[2],'base64').toString()
   return name&&name.length<=120&&!/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/.test(name)?[{name,locale:m[1]}]:[]
  }).slice(0,64)
 }
 async function render({key,at,amount,voice='',lang,mode,event,part}){
  if(mode==='ding'&&key==='income')return bell??=copper()
  const clip=key==='fleet'&&Number.isInteger(part)?require('./crew-lines.cjs').lines(event)[part]:null
  const pair=clip?[clip.zh,clip.en]:words(key,at,amount)
  if(!Array.isArray(pair)||!['zh','en','both'].includes(lang))throw Error('format')
  const input=['zh','en'].flatMap((tag,i)=>lang===tag||lang==='both'?[tag+'\t'+encode(voice)+'\t'+encode(pair[i])+'\n']:[]).join('')
  if(cache.has(input))return cache.get(input)
  const rows=await invoke('--radio-render',input)
  if(rows.length!==(lang==='both'?2:1))throw Error('helper')
  const parts=[]
  for(const row of rows){
   if(!/^SAMPLE [a-zA-Z0-9+/=]+$/.test(row))throw Error('helper')
   const pcm=Buffer.from(row.slice(7),'base64')
   if(pcm.length<320||pcm.length%2||pcm.length>640000)throw Error('helper')
   if(parts.length)parts.push(Buffer.alloc(6400))
   parts.push(pcm)
  }
  const result=Buffer.concat(parts).toString('base64')
  // Dynamic amounts never enter the reusable phrase cache.
  if(key!=='income'&&result.length<=300000){
   if(cache.size>=24)cache.delete(cache.keys().next().value)
   cache.set(input,result)
  }
  return result
 }
 return {list,render,close(){closed=true;cache.clear();for(const child of running)child.kill()}}
}
module.exports={speakers,words,copper}
