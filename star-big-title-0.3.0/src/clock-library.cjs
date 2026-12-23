'use strict'
// Star Latitude reference clocks. Only numeric ephemerides and named locations
// are used. Never send a position, ship, account, telemetry or log to a provider.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const DAY=86400000,PERIOD=3*DAY,RETRY=3*3600000
const verse='https://raw.githubusercontent.com/dydrmr/VerseTime/main/data/'
const quantum='https://raw.githubusercontent.com/Sammmy1036/Quantum/main/game_bodies.json'
const textKey=n=>String(n||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]/g,'')
const check=ok=>{if(!ok)throw Error('invalid clock data')}
const finite=(n,limit=1e12)=>Number.isFinite(n)&&Math.abs(n)<=limit
const xyz=(v,n=3)=>Array.isArray(v)&&v.length===n&&v.every(a=>finite(a))
const named=n=>typeof n==='string'&&n.length<=150&&n.trim()&&!/[\0-\x1f<>\u202a-\u202e\ufffd]/u.test(n)
const uniqueKey=s=>{
 const k=textKey(s)
 check(k&&k!=='prototype'&&k!=='constructor'&&k.length<=150)
 return k
}
// CSV quoting, UTF-8 BOM, embedded commas and escaped double quotes. Ignore
// blank rows but reject a torn record or a provider error returned as HTML.
function csv(s){
 check(typeof s==='string'&&s.length<3500000)
 const rows=[],line=[]
 let token='',inside=false
 s=s.replace(/^\uFEFF/,'')+'\n'
 for(let i=0;i<s.length;i++){
  const a=s[i]
  if(a==='"'){
   if(inside&&s[i+1]==='"'){token+='"';i++}
   else inside=!inside
  }else if(!inside&&(a===','||a==='\n')){
   line.push(token.trim());token=''
   if(a==='\n'){
    if(line.some(Boolean))rows.push(line.splice(0))
    line.length=0
   }
  }else token+=a
  check(token.length<5000&&line.length<65&&rows.length<20000)
 }
 const fields=rows.shift()
 check(!inside&&fields?.length>=7&&new Set(fields).size===fields.length)
 return rows.map(v=>{
  check(v.length===fields.length)
  return Object.fromEntries(fields.map((k,i)=>[k,v[i]]))
 })
}
function validateBase(src){
 const bodies=Object.create(null),places=Object.create(null)
 const rows=Object.values(src.bodies)
 check(rows.length>=30&&rows.length<400)
 for(const b of rows){
  check(named(b.name)&&typeof b.star==='string'&&['pyro','stanton',''].includes(b.star))
  check(xyz(b.coordinates)&&xyz(b.quaternion,4)&&Math.abs(Math.hypot(...b.quaternion)-1)<.015)
  check(finite(b.radius,1e7)&&b.radius>0&&finite(b.rate,10000)&&(b.rate===0||Math.abs(b.rate)>.04)&&finite(b.correction,3600))
  const k=uniqueKey(b.name)
  check(!bodies[k]&&(b.star||k==='pyro'||k==='stanton'))
  bodies[k]={name:b.name,star:b.star,coordinates:b.coordinates,quaternion:b.quaternion,radius:b.radius,rate:b.rate,correction:b.correction}
 }
 const keys=Object.keys(require('./data/verse-time-data.json').bodies)
 for(const k of keys)check(bodies[k]&&(!require('./data/verse-time-data.json').bodies[k].rate||bodies[k].rate!==0))
 let count=0
 for(const group of Object.values(src.places)){
  check(Array.isArray(group)&&group.length<80)
  for(const p of group){
   check(++count<16000&&named(p.name)&&named(p.type)&&typeof p.body==='string'&&p.body===uniqueKey(p.body)&&xyz(p.coordinates))
   const key=uniqueKey(p.name)
   ;(places[key]??=[]).push({name:p.name,type:p.type,body:p.body,coordinates:p.coordinates})
  }
 }
 check(count>=490&&places.orison&&places.area18&&places.lorville&&places.newbabbage)
 return {bodies,places}
}
function parseBase(a,b){
 const bodies=Object.create(null),places=Object.create(null)
 const nums=(v,prop,axes)=>Array.from(axes,x=>v[prop+x]?.length?Number(v[prop+x]):NaN)
 for(const v of csv(a)){
  if(!['Star','Planet','Moon'].includes(v.type))continue
  if(!['Stanton','Pyro'].includes(v.parentStar||v.name))continue
  const key=uniqueKey(v.name)
  check(!bodies[key]&&v.rotationRate&&v.rotationCorrection)
  bodies[key]={name:v.name,star:textKey(v.parentStar),coordinates:nums(v,'coordinate','XYZ'),
   quaternion:nums(v,'quaternion','WXYZ'),radius:Number(v.bodyRadius),rate:Number(v.rotationRate),correction:Number(v.rotationCorrection)}
 }
 for(const v of csv(b)){
  if(!['Stanton','Pyro'].includes(v.parentStar)||!v.coordinateX||!v.coordinateY||!v.coordinateZ)continue
  const key=uniqueKey(v.name)
  ;(places[key]??=[]).push({name:v.name,type:v.type,body:textKey(v.parentBody),coordinates:nums(v,'coordinate','XYZ')})
 }
 return validateBase({bodies,places})
}
// Community numeric reference, LIVE only. No connection to the Quantum
// community server. Ignore non-geographic fields and any local file paths.
function compactNyx(doc){
 const b=doc.bodies?.['Nyx I'],g=doc.builds?.['Nyx I']
 check(doc.channel==='LIVE'&&g?.channel==='LIVE'&&b?.system==='Nyx'&&b.internal==='nyx1'&&b.kind==='planet')
 check(Array.isArray(doc.places)&&doc.places.length<30000)
 return {center:b.center,radius:b.radius_m,period:b.rotation_period_h,angle:b.rotation_offset_deg,
  build:g.Version,sites:doc.places.filter(p=>p.body==='Nyx I').map(p=>[p.name,p.local])}
}
function validateNyx(src, bundled=false){
 const {center,radius,period,angle,build,sites}=src
 check(xyz(center)&&Math.hypot(...center)>1e9&&Math.hypot(...center)<5e10&&center[0]>0&&center[1]<0)
 check(finite(radius,2e6)&&radius>5e5&&finite(period,200)&&period>.1&&finite(angle,360))
 check(typeof build==='string'&&/^\d+(?:\.\d+){2,4}$/.test(build)&&build.length<42)
 check(Array.isArray(sites)&&((bundled&&sites.length===0)||(sites.length>=960&&sites.length<16000)))
 const seen=new Set()
 for(const pair of sites){
  check(Array.isArray(pair)&&pair.length===2)
  const [n,p]=pair
  check(named(n)&&uniqueKey(n)&&!seen.has(n)&&xyz(p)&&Math.abs(Math.hypot(...p)/radius-1)<.12)
  seen.add(n)
 }
 return {center,radius,period,angle,build,sites}
}
function assemble(base,nyx){
 const bodies=Object.assign(Object.create(null),base.bodies),places=Object.assign(Object.create(null),base.places)
 // Source vectors are in metres in a +X,+Y local frame. VerseTime uses km
 // with a different longitude origin. Solar-time handles the two conventions.
 const km=p=>p.map(x=>x/1000)
 bodies.nyx={name:'Nyx',star:'',coordinates:[0,0,0],radius:696000,rate:0,correction:0,quaternion:[1,0,0,0]}
 bodies.nyxi={name:'Nyx I',star:'nyx',coordinates:km(nyx.center),radius:nyx.radius/1000,rate:nyx.period,
  correction:nyx.angle,quaternion:[1,0,0,0],frame:'bodyXYZ'}
 for(const [name,pos] of nyx.sites){
  const key=uniqueKey(name)
  places[key]=[...(places[key]||[]),{name,body:'nyxi',type:'Surface',coordinates:km(pos)}]
 }
 return {bodies,places}
}
const builtIn=()=>assemble(require('./data/verse-time-data.json'),validateNyx(require('./data/nyx-time.json'),true))
const table=builtIn()
async function readText(url,fetcher,signal,limit){
 const r=await fetcher(url,{signal,method:'GET',redirect:'manual',cache:'no-store',credentials:'omit',
  headers:{'user-agent':'Star-Latitude-Clock','accept':'text/plain,application/json,text/csv','cache-control':'no-cache'}})
 if(r.status!==200||!r.body||Number(r.headers.get('content-length'))>limit){await r.body?.cancel();throw Error('unavailable')}
 const list=[]
 let count=0
 for await(const chunk of r.body){
  count+=chunk.length;check(count<=limit);list.push(chunk)
 }
 return new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(list))
}
function create({dir,apply=()=>{},fetcher=globalThis.fetch,now=Date.now,onChange=()=>{}}){
 const sources=['verse','nyx'],records={},lastTry={},checks={verse:validateBase,nyx:validateNyx}
 const pathOf=k=>path.join(dir,'sky-'+k+'-v1.json')
 let active=null,timer,closed=false
 for(const k of sources){
  const item=records[k]={at:0,state:'builtin',data:k==='verse'?require('./data/verse-time-data.json'):require('./data/nyx-time.json')}
  try{
   const f=pathOf(k),s=fs.lstatSync(f)
   check(s.isFile()&&s.size<6*1024*1024)
   const raw=JSON.parse(fs.readFileSync(f,'utf8'))
   check(raw?.v===1&&raw.key===k&&Number.isSafeInteger(raw.at)&&raw.at>0&&raw.at<=now()+60000)
   const data=checks[k](raw.data)
   check(crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex')===raw.digest)
   Object.assign(item,{data,at:raw.at,state:'cached'})
  }catch(e){if(e.code!=='ENOENT')item.state='invalid'}
 }
 function publish(){
  Object.assign(table,assemble(records.verse.data,records.nyx.data))
  apply(table)
 }
 publish()
 function describe(){
  const view=k=>({at:records[k].at,state:records[k].state})
  return {busy:!!active,period:PERIOD,verse:{...view('verse'),count:Object.values(records.verse.data.places).flat().length},
   nyx:{...view('nyx'),count:records.nyx.data.sites.length,hours:records.nyx.data.period,build:records.nyx.data.build}}
 }
 async function refresh(k){
  lastTry[k]=now()
  const item=records[k],ctl=new AbortController(),signal=AbortSignal.any([ctl.signal,AbortSignal.timeout(24000)])
  try{
   const pull=url=>readText(url,fetcher,signal,3*1024*1024)
   const data=k==='verse'?parseBase(...await Promise.all([pull(verse+'bodies.csv'),pull(verse+'locations.csv')])):
    validateNyx(compactNyx(JSON.parse(await pull(quantum))))
   check(!closed)
   const at=now(),digest=crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex')
   const f=pathOf(k),tmp=f+'.'+crypto.randomBytes(6).toString('hex')+'.tmp'
   fs.mkdirSync(dir,{recursive:true})
   try{
    fs.writeFileSync(tmp,JSON.stringify({v:1,key:k,at,data,digest}),{flag:'wx',mode:0o600})
    fs.renameSync(tmp,f)
   }catch(e){try{fs.unlinkSync(tmp)}catch{}throw e}
   Object.assign(item,{data,at,state:'synced'})
  }catch{item.state='failed'}
  finally{ctl.abort()}
 }
 function run(force=false){
  if(active)return active
  const due=sources.filter(k=>force||((!records[k].at||now()-records[k].at>=PERIOD||now()<records[k].at)&&
   (!lastTry[k]||now()-lastTry[k]>=RETRY||now()<lastTry[k])))
  if(closed||!due.length)return Promise.resolve(describe())
  active=Promise.all(due.map(refresh)).then(()=>{
   if(!closed&&due.some(k=>records[k].state==='synced'))publish()
  }).finally(()=>{active=null;if(!closed)onChange(describe())}).then(describe)
  onChange(describe())
  return active
 }
 function start(){
  if(!timer&&!closed){
   timer=setInterval(()=>void run(),15*60000);timer.unref?.()
   void run()
  }
 }
 return {describe,start,check:()=>run(),sync:()=>run(true),close(){closed=true;clearInterval(timer)}}
}
module.exports={PERIOD,table,parseBase,compactNyx,validateNyx,validateBase,assemble,create}
