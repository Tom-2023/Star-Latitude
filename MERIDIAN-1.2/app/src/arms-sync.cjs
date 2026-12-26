// Public live equipment figures only. Never load executable scripts, raw item
// names, mount locations, equipment choices or user presets from the network.
'use strict'
const path=require('node:path')
const fs=require('node:fs')
const {Worker,isMainThread,workerData,parentPort}=require('node:worker_threads')
const data=require('./renderer/v5/arms-data.js')
const VERSION=1,URL='https://sc-loadout-builder.pages.dev/',MAX_BYTES=8*1024*1024
const PROVIDER='CSG · Loadout Builder'
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)
const bad=code=>{const e=new Error(code);e.code=code;throw e}
function buildNumber(s){
 const q=typeof s==='string'&&/^(\d{1,2})\.(\d{1,2})\.(\d{1,3})-LIVE\.([1-9]\d{6,9})$/i.exec(s)
 return q?Number(q[4]):0
}
const norm=s=>typeof s==='string'?s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,''):''
const finite=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max
const record=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)
// The public page uses compact data literals. Parse the *data* grammar,
// never a JS engine. Non-literals, stray tokens and duplicate keys fail closed.
// Bound input size, token count, nesting depth and property/string lengths.
function literal(s,at){
 let i=at,n=0
 const bare=/[A-Za-z_$][\w$]*/y,number=/-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/y
 function skip(){while(i<s.length&&s.charCodeAt(i)<=32)i++}
 function str(){
  const start=i,quote=s[i++]
  while(i<s.length&&i-start<8192){
   const c=s[i++]
   if(c===quote){
    if(quote==="'"){
     const raw=s.slice(start+1,i-1)
     if(/[\\\x00-\x1f]/.test(raw))bad('format')
     return raw
    }
    try{return JSON.parse(s.slice(start,i))}catch{bad('format')}
   }
   if(c==='\\')i++
  }
  bad('format')
 }
 function read(depth){
  skip()
  if(depth>28||++n>420000||i>=s.length)bad('limit')
  const c=s[i]
  if(c==='"'||c==="'")return str()
  if(c==='{'||c==='['){
   const obj=c==='{',end=obj?'}':']',out=obj?Object.create(null):[]
   i++;skip()
   if(s[i]===end){i++;return out}
   while(i<s.length){
    if(obj){
     skip();let key
     if(s[i]==='"'||s[i]==="'")key=str()
     else{bare.lastIndex=i;const m=bare.exec(s);if(!m)bad('format');key=m[0];i=bare.lastIndex}
     if(key.length>224||own(out,key)||key==='__proto__'||key==='prototype'||key==='constructor')bad('field')
     skip();if(s[i++]!==':')bad('format')
     out[key]=read(depth+1)
    }else out.push(read(depth+1))
    skip();const next=s[i++]
    if(next===end)return out
    if(next!==',')bad('format')
   }
   bad('format')
  }
  if(s.startsWith('true',i)){i+=4;return true}
  if(s.startsWith('false',i)){i+=5;return false}
  if(s.startsWith('null',i)){i+=4;return null}
  number.lastIndex=i
  const m=number.exec(s)
  if(!m||!Number.isFinite(+m[0]))bad('format')
  i=number.lastIndex
  return +m[0]
 }
 const value=read(0);skip()
 return {value,end:i}
}
function tables(s){
 if(typeof s!=='string'||Buffer.byteLength(s)>MAX_BYTES)bad('limit')
 function lookup(tag){
  const i=s.indexOf(tag)
  if(i<0||s.indexOf(tag,i+1)!==-1)bad('format')
  const {value,end}=literal(s,i+tag.length)
  if(s[end]!==';')bad('format')
  return value
 }
 const version=lookup('const DATASETS=')?.live
 const build=String(version?.version||'').toUpperCase()
 if(version?.label!=='Live'||version.url!==null||!buildNumber(build))bad('build')
 const ships=lookup('const ALL_SHIPS_BASELINE='),guns=lookup('const COMPONENTS=')?.weapon
 if(!Array.isArray(ships)||!Array.isArray(guns)||ships.length>1200||guns.length>1200)bad('schema')
 return {build,ships,guns}
}
const rows=require('./renderer/v5/ship-layouts.js').rows.filter(q=>q.kind==='ship')
const makers=Object.freeze({
 robertsspaceindustries:'rsi',originjumpworks:'orig',anvilaerospace:'anvl',musashiindustrialandstarflightconcern:'misc',
 musashiindustrialstarflightconcern:'misc',drakeinterplanetary:'drak',aegisdynamics:'aegs',vanduul:'vncl',krugerintergalactic:'krig',
 consolidatedoutland:'cnou',aopoa:'xnaa',esperia:'espr',argoastronautics:'argo',mirai:'mrai',banu:'banu',crusaderindustries:'crus',
 gatacmanufacture:'gama',gatac:'gama',greysmarket:'grey'
})
// Curated name variants only. Never infer ship identity from a substring or
// a similar hull. In particular Mk IV and legacy Constellation figures diverge.
const aliases=Object.freeze({
 '600i':'600iexplorer','85xlimited':'85x',m50interceptor:'m50',miscfreelancermis:'freelancermis',
 aresstarfighterion:'aresion',aresstarfighterinferno:'aresinferno',gladiuspirate:'gladiuspirateedition',
 c8rpiscesrescue:'c8rpisces',f7cmhornetheartseekermki:'f7cmsuperhornetheartseekermki',
 mpuvtractor:'mpuv',a2herculesstarlifter:'a2hercules',m2herculesstarlifter:'m2hercules',c2herculesstarlifter:'c2hercules',
 mercurystarrunner:'mercury',caterpillarpirate:'caterpillarpirateedition',anvilvalkyrieliberator:'valkyrieliberatoredition',
 greysbasher:'basher',krugers65stingray:'s65stingray',gatachyun:'hyun'
})
const defs=new Map(rows.map(r=>[r.id,r]))
function shipKey(row){
 const manufacturer=norm(row.manufacturer)
 if(!own(makers,manufacturer))return ''
 const name=norm(row.name),key=own(aliases,name)?aliases[name]:
   name.replace(/^(?:rsi(?=constellationmk|skylark|galaxy)|aegis(?=gladiusdunlevy|sabreravenex)|drake(?=marauder)|origin(?=m60)|anvil(?=liberator))/,'')
 return defs.get(key)?.code===makers[manufacturer]?key:''
}
function gunKey(row){
 const k=norm(row?.class_name)
 if(!own(data.guns,k))return ''
 const local=data.guns[k]
 if(row.size!==local.size||row.damage_type!==local.damage)bad('caliber')
 return k
}
function shipValues(q){
 return [q.threshold_physical,q.threshold_energy,q.armor_hp,q.critical_hull_hp,q.hull_hp,q.shield_hp,
  q.damage_multiplier_physical,q.damage_multiplier_energy]
}
// alpha_damage changed units without a build bump in 126/138 models. It is
// deliberately outside this allow-list, including for TTK calculations.
function gunValues(q){
 return [q.dps,q.rate_of_fire_rpm??null,q.velocity_m_s??null,q.sustained_dps??null,q.power_draw??null]
}
function normalize(raw){
 const {build}=raw
 const guns=Object.create(null),armor=Object.create(null),unconfirmed=new Set()
 for(const q of raw.ships){
  if(!record(q))bad('schema')
  const key=shipKey(q)
  if(!key)continue
  if(own(armor,key))bad('duplicate')
  armor[key]=shipValues(q)
 }
 for(const q of raw.guns){
  if(!record(q))bad('schema')
  const key=gunKey(q)
  if(!key)continue
  const now=gunValues(q),prev=guns[key]
  // Some manufacturers publish both a short and a long English name with
  // one class tag. Merge absent optional figures, never conflicting figures.
  if(prev)for(let i=0;i<now.length;i++){
   if(now[i]==null)now[i]=prev[i]
   if(prev[i]!=null&&prev[i]!==now[i]){
    if(i<3)bad('duplicate')
    unconfirmed.add(key+'/'+i)
   }
   if(unconfirmed.has(key+'/'+i))now[i]=null
  }
  guns[key]=now
 }
 return {v:VERSION,build,guns,armor}
}
const builtin={
 v:VERSION,build:data.build,armor:data.armor,
 guns:Object.fromEntries(Object.entries(data.guns).map(([key,q])=>[key,[q.dps,q.rpm,q.speed,...data.ballistics[key]]]))
}
const totalGuns=Object.keys(builtin.guns).length
function validArm(a){
 return Array.isArray(a)&&a.length===8&&finite(a[0],0,100000)&&finite(a[1],0,100000)&&
  a.slice(2,6).every(n=>finite(n,0,100000000))&&a[3]<=a[4]&&a[4]>0&&
  a.slice(6).every(n=>finite(n,0,10))
}
function validGun(g){
 return Array.isArray(g)&&g.length===5&&finite(g[0],.01,2e6)&&
  (g[1]===null||finite(g[1],0,5e4))&&(g[2]===null||finite(g[2],0,2e5))&&
  (g[3]===null||finite(g[3],0,g[0]))&&
  (g[4]===null||finite(g[4],0,1e3))
}
function validate(parsed,previous=builtin){
 if(!record(parsed)||parsed.v!==VERSION||!record(parsed.guns)||!record(parsed.armor))bad('schema')
 const build=buildNumber(parsed.build),prev=buildNumber(previous.build)
 if(!build||build<prev||build<buildNumber(builtin.build))bad('stale')
 if(build===prev&&parsed.build!==previous.build)bad('build')
 const guns=Object.create(null),armor=Object.create(null)
 for(const [dst,src,past,accept,valid] of [
  [guns,parsed.guns,previous.guns,k=>own(builtin.guns,k),validGun],
  [armor,parsed.armor,previous.armor,k=>defs.has(k),validArm]
 ]){
  // No disappearance of a known ship, weapon or populated numeric field.
  if(Object.keys(past).some(k=>!own(src,k)))bad('partial')
  for(const [k,a] of Object.entries(src)){
   if(!accept(k)||!valid(a))bad('range')
   const row=past[k]
   if(row)for(let i=0;i<a.length;i++){
    if(row[i]===null)continue
    if(a[i]===null)bad('partial')
    if(build===prev&&a[i]!==row[i])bad('drift')
    // Large unit changes require a manual rule review.
    if(row[i]>0&&a[i]>0&&(row[i]*8<a[i]||row[i]>a[i]*8))bad('outlier')
   }
   dst[k]=a.slice()
  }
 }
 return {v:VERSION,build:parsed.build,guns,armor}
}
function extract(s){return validate(normalize(tables(s)))}
const failures=new Set(['http','network','timeout','media','source','limit','format','field','schema','duplicate','caliber',
 'build','stale','range','partial','drift','outlier','parse','cache','store','profile'])
const reason=e=>failures.has(e?.code)?e.code:e?.name==='TimeoutError'?'timeout':'network'
function inWorker(html){
 return new Promise((resolve,reject)=>{
  const worker=new Worker(__filename,{workerData:{purpose:'SL-arms-static-data',html}})
  let closed=false
  const finish=(obj,error)=>{
   if(closed)return
   closed=true;clearTimeout(timer)
   if(error)reject(Object.assign(new Error(error),{code:error}))
   else resolve(obj)
  }
  const timer=setTimeout(()=>{finish(null,'timeout');worker.terminate().catch(()=>{})},12000)
  worker.on('message',result=>finish(result.value,result.error))
  worker.on('error',()=>finish(null,'parse'))
  worker.on('exit',()=>finish(null,'parse'))
 })
}
async function download(fetcher){
 const response=await fetcher(URL,{method:'GET',credentials:'omit',redirect:'error',cache:'no-store',
  signal:AbortSignal.timeout(18000),headers:{Accept:'text/html','User-Agent':'StarLatitude/0.5.0 (https://github.com/Tom-2023/Star-Latitude)'}})
 if(response.status!==200||!response.body)bad('http')
 if(response.url&&response.url!==URL)bad('source')
 if(!/^text\/html\b/i.test(response.headers.get('content-type')||''))bad('media')
 if(Number(response.headers.get('content-length'))>MAX_BYTES)bad('limit')
 let count=0;const buffers=[]
 for await(const chunk of response.body){
  count+=chunk.byteLength;if(count>MAX_BYTES)bad('limit')
  buffers.push(chunk)
 }
 return Buffer.concat(buffers,count).toString('utf8')
}
function gameNumber(value){
 const str=String(value??'').trim()
 return buildNumber(str)||(/^[1-9]\d{6,9}$/.test(str)?Number(str):0)
}
function variants(armor){
 return rows.filter(q=>!own(armor,q.id)&&own(armor,q.base||data.referenceBase[q.id])).length
}
function create({clock=Date.now,fetcher=(...args)=>globalThis.fetch(...args),parse=inWorker}={}){
 let file='',active=builtin,checkedAt=0,updatedAt=0,error='',busy=null,gameBuild=0,stamp=0
 let baseCount=variants(active.armor)
 function changed(){stamp=Math.max(clock(),stamp+1)}
 function init(directory){
  if(typeof directory!=='string'||!directory||file)return
  file=path.join(directory,'arms-reference-v1.json')
  try{
   if(fs.statSync(file).size>200000)bad('cache')
   const record=JSON.parse(fs.readFileSync(file,'utf8'))
   if(!Number.isSafeInteger(record.updatedAt)||record.updatedAt<1||record.updatedAt>clock()+300000)bad('cache')
   const picked=validate(record)
   active=picked;updatedAt=checkedAt=record.updatedAt;baseCount=variants(active.armor)
  }catch(e){if(e.code!=='ENOENT')error='cache'}
  changed()
 }
 function setGameBuild(value){
  const id=gameNumber(value);if(id===gameBuild)return
  gameBuild=id;changed()
 }
 function status(){
  const n=buildNumber(active.build),shipCount=Object.keys(active.armor).length,gunCount=Object.keys(active.guns).length
  return {source:PROVIDER,url:URL,build:active.build,gameBuild:gameBuild||null,stamp:String(stamp),
   checkedAt,updatedAt,gunCount,gunTotal:totalGuns,shipCount,shipTotal:rows.length,baseCount,
   cached:active!==builtin,busy:!!busy,error,
   comparison:gameBuild?(n===gameBuild?'match':n<gameBuild?'older':'ahead'):'unknown'}
 }
 function read(previous=''){
  if(typeof previous!=='string'||!/^\d{0,16}$/.test(previous))return null
  if(!stamp)changed()
  if(previous===String(stamp))return null
  // Only a fixed provider label and numerical series leave the host.
  return {...status(),...structuredClone({guns:active.guns,armor:active.armor})}
 }
 async function run(){
  try{
   if(!file)bad('profile')
   const html=await download(fetcher)
   const value=validate(await parse(html),active)
   const time=clock(),saved=JSON.stringify({...value,updatedAt:time})
   if(Buffer.byteLength(saved)>200000)bad('limit')
   const tmp=file+'.'+process.pid+'.tmp'
   try{
    await fs.promises.writeFile(tmp,saved,{encoding:'utf8',mode:0o600})
    await fs.promises.rename(tmp,file)
   }catch{
    await fs.promises.unlink(tmp).catch(()=>{})
    bad('store')
   }
   active=value;updatedAt=time;baseCount=variants(active.armor);error=''
  }catch(e){error=reason(e)}
  finally{checkedAt=clock();changed()}
 }
 function refresh(){
  if(!busy)busy=run().then(()=>{busy=null;return status()})
  return busy
 }
 return Object.freeze({init,setGameBuild,refresh,status,read})
}
if(!isMainThread&&workerData?.purpose==='SL-arms-static-data'){
 try{parentPort.postMessage({value:extract(workerData.html)})}
 catch(e){parentPort.postMessage({error:reason(e)})}
}else module.exports={create,singleton:create(),tables,normalize,validate,extract,download,gameNumber}
