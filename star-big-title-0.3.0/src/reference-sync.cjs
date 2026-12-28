'use strict'
// Each provider verifies a complete dataset and commits it atomically. Only
// cadence, options and timestamps live here. Nothing in this file is a preset.
const fs=require('node:fs'),path=require('node:path')
const minute=60000
const periods=Object.freeze({clocks:4320,sites:1440,arms:1440,fuel:1440,mining:480,prices:1440,contracts:5})
const intervals=Object.freeze([-1,0,30,60,360,1440,4320,10080])
const sourceKeys=Object.keys(periods)
const dataKeys=sourceKeys.filter(s=>s!=='contracts')
function validPolicy(p){
 return !!p&&typeof p==='object'&&!Array.isArray(p)&&intervals.includes(p.minutes)&&typeof p.sites==='boolean'
}
const DAY=86400000
async function localBuild(appData){
 // The launcher log locator returns the active Game.log path. Read only the
 // public build number from its adjacent manifest; never submit it to providers.
 try{
  const log=await require('./report-data.cjs').locate(appData)
  if(!log)return 0
  const file=path.join(path.dirname(log),'build_manifest.id')
  const st=await fs.promises.lstat(file)
  if(!st.isFile()||st.size>65536)return 0
  const value=JSON.parse((await fs.promises.readFile(file,'utf8')).replace(/^\uFEFF/,'')).Data
  const id=value?.RequestedP4ChangeNum
  return /^\d{6,10}$/.test(String(id))?Number(id):0
 }catch{return 0}
}
function create({dir,appData,clocks,sites,contracts,panel,fuel,enabled=()=>true,visible=()=>true,
 onChange=()=>{},now=Date.now,readBuild=()=>localBuild(appData),timers={setInterval,clearInterval,setTimeout,clearTimeout}}){
 const file=path.join(dir,'reference-sync-v1.json')
 let opts={minutes:-1,sites:false},attempts={},lastFailure={},saveFailed=false
 let online=false,closed=false,pending=null,current='',timer=null,startup=null,resources
 let buildReadAt=0,build=0,contractAt=0
 const validTime=n=>Number.isSafeInteger(n)&&n>0&&n<=now()+minute?n:0
 try{
  const info=fs.lstatSync(file)
  if(!info.isFile()||info.size>8192)throw Error()
  const e=JSON.parse(fs.readFileSync(file,'utf8'))
  if(e.format!==1||!validPolicy(e))throw Error()
  opts={minutes:e.minutes,sites:e.sites}
  for(const k of dataKeys){
   attempts[k]=validTime(e.attempts?.[k])
   lastFailure[k]=!!attempts[k]&&e.failed?.[k]===true
  }
 }catch(e){if(e.code!=='ENOENT')opts={minutes:0,sites:false}}
 function persist(){
  const tmp=file+'.'+process.pid+'.tmp'
  try{
   fs.mkdirSync(dir,{recursive:true})
   fs.writeFileSync(tmp,JSON.stringify({format:1,...opts,attempts,failed:lastFailure}),{mode:0o600})
   fs.renameSync(tmp,file)
   saveFailed=false;return true
  }catch{
   try{fs.unlinkSync(tmp)}catch{}
   saveFailed=true;return false
  }
 }
 const get=()=>resources||(resources=panel())
 const publish=()=>{if(!closed)try{onChange(describe())}catch{}}
 function timeFor(k){
  if(k==='contracts')return periods.contracts
  if(k==='sites'&&!opts.sites)return 0
  return opts.minutes<0?periods[k]:opts.minutes
 }
 function values(){
  const c=clocks.describe(),s=sites.describe(),q=contracts.summary?.()
  const result={
   fuel:fuel?.status()||{unavailable:true,at:0},
   clocks:{at:Math.min(c.verse.at||0,c.nyx.at||0),count:(c.verse.count||0)+(c.nyx.count||0),failed:[c.verse,c.nyx].some(x=>['failed','invalid'].includes(x.state))},
   sites:{at:s.at,count:s.labels||0,failed:['failed','unverified','invalid'].includes(s.state)},
   contracts:{at:q?contractAt:0,count:q?.linked||0,local:true,available:!!q}
  }
  try{
   const refs=get(),a=refs.arms.status(),p=refs.prices.status(),m=refs.mining.read()
   result.arms={at:a.updatedAt,count:a.gunCount||0,ships:a.shipCount||0,base:a.baseCount||0,
    build:a.build,gameBuild:a.gameBuild,comparison:a.comparison,failed:!!a.error}
   result.prices={at:p.updated,failed:p.failed,stale:p.stale}
   result.mining={at:m?.at||0,count:m?.heads?.length||0}
  }catch{for(const k of ['arms','prices','mining'])result[k]={at:0,unavailable:true}}
  return result
 }
 function describe(){
  const source=values()
  for(const k of sourceKeys){
   const row=source[k],every=timeFor(k)
   row.every=every;row.at=validTime(row.at);row.checkedAt=validTime(attempts[k])
   row.failed=!!row.failed||!!lastFailure[k]&&row.checkedAt>=row.at
   const span=every*minute
   const retry=row.failed?Math.min(3*3600000,span):span
   row.nextAt=!span||k==='contracts'?0:Math.max(row.at?row.at+span:0,row.checkedAt?row.checkedAt+retry:0)
   row.needsDisplay=opts.minutes<0&&k!=='clocks'&&k!=='fuel'&&k!=='contracts'
  }
  return {...opts,source,busy:!!pending,current,saveFailed,auto:online&&opts.minutes!==0}
 }
 async function version(force=false){
  if(!force&&buildReadAt&&now()-buildReadAt<DAY/24&&now()>=buildReadAt)return
  try{build=await readBuild();get().arms.setGameBuild?.(build);buildReadAt=now()}catch{}
 }
 async function fetchOne(k,manual){
  if(k==='fuel')return !!(await fuel?.sync(manual))
  if(k==='clocks'){
   const out=await clocks.sync()
   return [out.verse,out.nyx].every(i=>!['invalid','failed'].includes(i.state))
  }
  if(k==='sites')return ['synced','fresh','cached'].includes((await sites.sync()).state)
  if(k==='contracts'){
   const summary=await contracts.refresh();if(summary)contractAt=now()
   // A missing localization pack is optional, not a failed network sync.
   return true
  }
  const refs=get()
  if(k==='mining')return !!(await refs.mining.update())
  if(k==='prices')return !!(await refs.prices.refresh())
  if(k==='arms'){await version(true);return !(await refs.arms.refresh()).error}
  return false
 }
 function permitted(){return online&&!closed&&enabled()}
 function run(which='timer'){
  if(!permitted()||(!sourceKeys.includes(which)&&which!=='all'&&which!=='timer'))return Promise.resolve(describe())
  if(pending)return pending
  const auto=which==='timer',all=which==='all'
  const allowed=k=>k==='fuel'?!!fuel:k!=='sites'||opts.sites||which==='sites'
  if(auto&&!opts.minutes)return Promise.resolve(describe())
  const eligible=k=>{
   if(!allowed(k))return false
   if(!auto)return all||k===which
   // The local pack already has a five-minute on-demand stat check.
   if(!opts.minutes||k==='contracts')return false
   const r=describe().source[k]
   return r.every&&(!r.needsDisplay||visible())&&(!r.nextAt||now()>=r.nextAt)
  }
  const jobs=sourceKeys.filter(eligible)
  if(!jobs.length)return Promise.resolve(describe())
  pending=Promise.resolve().then(async()=>{
   // Serial by category: no competing writes and no six-source request burst.
   for(const k of jobs){
    if(!permitted()||!eligible(k))continue
    current=k;publish()
    let ok=false
    try{ok=await fetchOne(k,!auto)}catch{}
    if(closed)return
    attempts[k]=now()
    lastFailure[k]=!ok
    persist();publish()
   }
  }).finally(()=>{pending=null;current='';publish()}).then(describe)
  return pending
 }
 function start(){
  if(online||closed||!enabled())return
  online=true
  try{const refs=get();refs.prices.setCadence?.(timeFor('prices'));Promise.resolve(refs.prices.ready?.()).then(publish).catch(()=>{})}catch{}
  void version().then(publish)
  startup=timers.setTimeout(()=>{if(permitted())void run()},5200);startup.unref?.()
  timer=timers.setInterval(()=>{if(permitted())void run()},minute);timer.unref?.()
 }
 function change(p){
  if(!permitted()||!validPolicy(p))return describe()
  const next={minutes:p.minutes,sites:p.sites}
  const old=opts;opts=next
  if(!persist())opts=old
  try{get().prices.setCadence?.(timeFor('prices'))}catch{}
  publish()
  return describe()
 }
 function cleared(){
  if(!permitted())return
  delete attempts.sites;delete lastFailure.sites
  change({...opts,sites:false})
 }
 function handle(action,p){
  if(!permitted())return null
  if(action==='set')return change(p)
  if(action==='now'&&(p==='all'||sourceKeys.includes(p)))return run(p)
  return describe()
 }
 function close(){fuel?.close();closed=true;online=false;timers.clearInterval(timer);timers.clearTimeout(startup)}
 return {start,change,describe,check:()=>run(),handle,close,cleared}
}
module.exports={create,periods,intervals,validPolicy,localBuild}
