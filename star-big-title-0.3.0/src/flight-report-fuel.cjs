'use strict'
// Star Citizen Wiki game data. The only remote inputs are the public build and page number.
// Never couple past reports to a mutable reference file.
const fs=require('node:fs'),path=require('node:path')
const bundled=require('./flight-report-tanks.json')
const DAY=86400000
const BUILD=/^\d{1,3}\.\d{1,3}\.\d{1,3}[a-z]?-LIVE\.(\d{6,12})$/i
const SHIP=/^[a-z0-9]{2,12}_[a-z0-9_]{1,110}$/i
const buildId=s=>typeof s==='string'?Number(BUILD.exec(s)?.[1])||0:0
const amount=n=>n==null||n===0?null:Number.isFinite(n)&&n>0&&n<=100000?n:NaN
function validate(o,base=bundled){
 if(!o||!buildId(o.build)||buildId(o.build)<buildId(base.build)||!o.tanks||typeof o.tanks!=='object')throw Error('build')
 const keys=Object.keys(o.tanks)
 if(keys.length<Math.max(200,Math.ceil(.90*Object.keys(base.tanks).length))||keys.length>2400)throw Error('incomplete')
 let h=0,q=0
 for(const key of keys){
  const a=o.tanks[key]
  if(!SHIP.test(key)||key!==key.toLowerCase()||!Array.isArray(a)||a.length!==2||a.some(n=>amount(n)!==n)||!a.some(Boolean))throw Error('tank')
  if(a[0])h++
  if(a[1])q++
 }
 if(h<200||q<180||!o.tanks.rsi_polaris?.every(Boolean))throw Error('missing')
 return o
}
function lookup(cache,key){
 if(typeof key!=='string'||!SHIP.test(key))return null
 const a=cache.tanks[key.toLowerCase()]
 return a?{build:cache.build,h:a[0],q:a[1]}:null
}
const initial=key=>lookup(bundled,key)
async function get(api,signal){
 const cap=api.startsWith('game-versions/')?16384:12*1024*1024
 const r=await fetch('https://api.star-citizen.wiki/api/'+api,{redirect:'error',signal,headers:{accept:'application/json','user-agent':'Star-Latitude-Reference/1.0'}})
 if(!r.ok||!r.body||Number(r.headers.get('content-length'))>cap)throw Error('source')
 const pieces=[]
 let n=0
 for await(const part of r.body){
  if((n+=part.length)>cap)throw Error('large')
  pieces.push(part)
 }
 return JSON.parse(Buffer.concat(pieces).toString('utf8'))
}
async function collect(build,request){
 const tanks=Object.create(null),seen=new Set()
 let total=0,last=1
 for(let page=1;page<=last;page++){
  const {data,meta}=await request('vehicles?page%5Bsize%5D=50&page%5Bnumber%5D='+page+'&version='+encodeURIComponent(build))
  if(page===1){
   total=meta?.total
   if(!Number.isInteger(total)||total<200||total>2400)throw Error('total')
   last=Math.ceil(total/50)
  }
  if(meta?.current_page!==page||meta?.last_page!==last||meta?.total!==total||!Array.isArray(data)||data.length!==Math.min(50,total-(page-1)*50))throw Error('page')
  for(const row of data){
   if(row?.version!==build||typeof row.class_name!=='string'||!SHIP.test(row.class_name))throw Error('version')
   const key=row.class_name.toLowerCase()
   if(seen.has(key))throw Error('duplicate')
   seen.add(key)
   const h=amount(row.fuel?.capacity),q=amount(row.quantum?.quantum_fuel_capacity)
   if(Number.isNaN(h)||Number.isNaN(q))throw Error('capacity')
   if(h||q)tanks[key]=[h,q]
  }
 }
 return {build,tanks}
}
function create({dir,read=get,now=Date.now}){
 const file=path.join(dir,'reference-fuel-v1.json')
 let cache=bundled,at=0,busy=null,abort=null
 try{
  const st=fs.lstatSync(file)
  if(!st.isFile()||st.size>256*1024)throw Error()
  const o=validate(JSON.parse(fs.readFileSync(file,'utf8')))
  if(Number.isSafeInteger(o.at)&&o.at>0&&o.at<=now()+60000){cache=o;at=o.at}
 }catch{}
 const status=()=>({at,build:cache.build,count:Object.keys(cache.tanks).length})
 async function check(manual){
  abort=new AbortController()
  const request=api=>read(api,AbortSignal.any([abort.signal,AbortSignal.timeout(30000)]))
  const v=(await request('game-versions/default'))?.data
  if(v?.channel!=='live'||!v.is_default||!buildId(v.code)||buildId(v.code)<buildId(cache.build))throw Error('build')
  // A small version probe on normal days. Re-read the same build for corrected entries weekly.
  if(!manual&&v.code===cache.build&&now()-(at||bundled.at)<7*DAY)return true
  const next=validate(await collect(v.code,request),cache)
  if(abort.signal.aborted)return false
  next.at=now()
  const tmp=file+'.'+process.pid+'.tmp'
  try{
   fs.mkdirSync(dir,{recursive:true})
   fs.writeFileSync(tmp,JSON.stringify(next),{mode:0o600,flag:'wx'})
   fs.renameSync(tmp,file)
  }finally{try{fs.unlinkSync(tmp)}catch{}}
  at=next.at;cache=next
  return true
 }
 return {status,lookup:key=>lookup(cache,key),close(){abort?.abort()},
  sync(manual=false){return busy||=check(manual).catch(()=>false).finally(()=>{busy=null;abort=null})}}
}
module.exports={initial,create,collect,validate,buildId}
