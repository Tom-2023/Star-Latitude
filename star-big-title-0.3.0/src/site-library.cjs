'use strict'
// Optional, user-initiated reference sync. Only fixed public GETs leave the
// application. Profiles, requests from the game and user input never enter them.
const fs=require('node:fs')
const path=require('node:path')
const crypto=require('node:crypto')
const {canonical,current,translated}=require('./site-names.cjs')
const builtIn=require('./data/locations.json')
const baseCount=Object.keys(builtIn).length
const local=require('./data/sites-5.json')
const dictionary='https://raw.githubusercontent.com/GrakePch/star-big-title/v0.3.0/src/data/locations.json'
const atlas='https://starmap.space/api/v4/pois/index.php'
const expected='5f2a51a47a7ac876de98e2cda05d37f9f3f91c8c6279f813d716f54bfbf150c0'
const sum=buf=>crypto.createHash('sha256').update(buf).digest('hex')
const key=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'')
const systems=['stanton','pyro','nyx']
const ground=new Set('Outpost|Security Outpost|Mining Base|Cave|Underground Facility|Onyx Facility|Survey Site|Outlaw Supply Cache|Forward Operating Base|Colonial Bunker|Drug Lab|Derelict Settlement|Distribution Center|Planetary Alignment Facility|Scrapyard|Prison|Abandoned Outpost|Landing Zone|Ground Activation Platform|Spaceport|City|Platform|Racetrack|Colonial Outpost|Derelict Outpost'.split('|'))
const orbital=new Set('Orbital Station|Orbital Laser Platform|Gateway|Station|RestStop|AsteroidBase'.split('|'))
const disputed=/^(?:Derelict Outpost (?:[126789]|10)$|Benson Mining Outpost$|JumpTown$|Kudre Ore$|MT DataCenter D79-ECG-R$|MT SecurityCenter (?:4HJ-LVE-A|9PL-Q42-K|9WB-HV7-P|BH5-KEH-6|D66-CRW-F|DRC-F2S-6|E6C-BRT-M|OEE-5RG-5|SLP-VC3-W|XGT-33W-7)$|NT-999-(?:XX|XXII)$|Private Property$|Sakura Sun (?:Goldenrod|Magnolia) Workcenter$|Shubin Mining Facility SMCa-[68]$)/i
const unreliable=/[_{}?<>\[\]#]|^[ .\d-]+$|^(?:Abandoned |Wreck |Camp ?Site|Unoccupied Territory|AsteroidArena|ObjectContainer|Supply Cache|Probe |location[- ]|jumppoint|Transit Point |Rock Cave |Sand Cave |Moraine Base #|Dust Devil|Crash Site|Scrapyard #|RAB-|Outpost |Base |Outpost$|Unknown|Cave |Distribution Center$|Forward Operating Base$|Settlement$|Drug Lab$)/i
const coordinate=(v,max)=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=max?Math.round(v*1e5)/1e5:null
const isSystem=s=>systems.includes(s)
const allowedBody=new Map([['delamar',['nyx','Delamar']]])
for(const [id,d] of Object.entries(builtIn)){
 const m=id.match(/^(Nyx|Stanton|Pyro)\d[a-f]?$/i)
 if(!m)continue
 for(const label of [id,d.en])allowedBody.set(key(label),[m[1].toLowerCase(),d.en])
}
function readDictionary(bytes){
 if(sum(bytes)!==expected)throw Error('unverified-title-file')
 return JSON.parse(bytes.toString('utf8'))
}
function point(s){
 if(!s||s.Lifecycle!=='active'||typeof s.System!=='string'||!current(s.PoiName))return
 const system=s.System.toLowerCase(),en=canonical(s.PoiName)
 if(!isSystem(system)||!en||disputed.test(en)||unreliable.test(en)||key(en).length<4||key(en)===system)return
 const ref=allowedBody.get(key(s.Planet))
 const body=ref?.[0]===system?ref[1]:''
 let type=s.Type
 if(type==='LandingZone')type='Landing Zone'
 if(type==='Druglab')type='Drug Lab'
 if(/\bGateway$/.test(en))type='Gateway'
 if(/^(?:[A-Z]{3}-L[1-5]\b|QV (?:Logistics|Breaker|Extraction) Station|People's Service Station|PYAM-)/.test(en))type='Station'
 if(/\bOLP$/.test(en))type='Orbital Laser Platform'
 if(/^(?:Solanki|Brushwood|Hartmoore|Admin(?:istration)?) Platform$/.test(en))type='Platform'
 if(/^(?:Levski|Grim HEX|Covalex Shipping Hub Gundo|Security Post Kareah)$/.test(en))type='Station'
 if(type==='Misc'&&!(body==='Nyx I'&&/(?:Moisture Farm|Commemorative Plaque Memorial)/i.test(en)))return
 const area=orbital.has(type)?'orbital':(ground.has(type)||type==='Misc')&&body?'surface':''
 if(!area)return
 const a=area==='surface'?coordinate(s.Latitude,90):null
 const b=area==='surface'?coordinate(s.Longitude,180):null
 return [en,system,body,type,a!=null&&b!=null?a:null,a!=null&&b!=null?b:null]
}
function extract(list){
 if(!Array.isArray(list)||list.length>25000)throw Error('format')
 const counts={stanton:0,pyro:0,nyx:0},items=new Map()
 for(const row of list){
  const p=point(row)
  if(!p)continue
  const k=key(p[0])
  counts[p[1]]++
  // Do not enable ambiguous site names or temporary instances.
  items.set(k,items.has(k)?null:p)
 }
 if(counts.nyx<50||counts.stanton<125||counts.pyro<35)throw Error('incomplete')
 return [...items.values()].filter(Boolean)
}
function prepare(compact,dict,stamp){
 if(!Array.isArray(compact)||compact.length<200||compact.length>8000||!Number.isSafeInteger(stamp)||stamp<=0)throw Error('invalid')
 const translation=new Map(),existing=new Set(local.names.map(x=>key(x[0])))
 for(const [id,d] of Object.entries({...dict,...builtIn})){
  const k=key(canonical(d.en)),zh=local.overrides[id]||d.zh||''
  if(!translation.has(k))translation.set(k,zh)
  else if(translation.get(k)!==zh)translation.set(k,'')
 }
 const rows=[],used=new Set()
 for(const input of compact){
  if(!Array.isArray(input)||input.length!==6)throw Error('invalid')
  const [en,system,body,type,lat,lon]=input
  const record=point({Lifecycle:'active',System:system,PoiName:en,Planet:body,Type:type,Latitude:lat,Longitude:lon})
  if(!record||!record.every((x,i)=>x===input[i])||used.has(key(en)))throw Error('invalid')
  used.add(key(en))
  if(existing.has(key(en)))continue
  const zh=translated(en,type,translation.get(key(en))||'')
  rows.push([en,zh,system,body,orbital.has(type)?'orbital':'surface',type,lat,lon])
 }
 rows.sort((a,b)=>a[0].localeCompare(b[0],'en'))
 if(Buffer.byteLength(JSON.stringify(rows))>400000)throw Error('oversize')
 return {rows,stamp:String(stamp)}
}
async function bytes(fetcher,url,limit){
 const request=new AbortController()
 const end=setTimeout(()=>request.abort(),30000)
 try{
  const res=await fetcher(url,{method:'GET',headers:{Accept:'application/json,text/plain','User-Agent':'Star-Latitude/0.4.3'},credentials:'omit',redirect:'manual',signal:request.signal})
  if(res.status!==200||!res.body||Number(res.headers?.get('content-length'))>limit){
   await res.body?.cancel?.()
   throw Error('unavailable')
  }
  let used=0
  const chunks=[]
  for await(const data of res.body){
   used+=data.length
   if(used>limit){request.abort();throw Error('oversize')}
   chunks.push(data)
  }
  return Buffer.concat(chunks)
 }finally{clearTimeout(end)}
}
function file(dir){
 return path.join(dir,'site-library.v1.json')
}
function store(dir,content){
 fs.mkdirSync(dir,{recursive:true})
 const dst=file(dir),tmp=dst+'.'+crypto.randomUUID()+'.tmp'
 try{
  fs.writeFileSync(tmp,content,{flag:'wx',mode:0o600,flush:true})
  fs.renameSync(tmp,dst)
 }finally{try{fs.unlinkSync(tmp)}catch{}}
}
function create({dir,fetcher,apply,clock=Date.now}){
 let currentCache={rows:[],stamp:'0'},at=0,pending,original,latestStatus='local',ids=baseCount
 function load(d,refs,time){
  const dict=readDictionary(d)
  const state=prepare(refs,dict,time)
  return ()=>{
   apply(dict,state.rows)
   currentCache=state
   original=d
   ids=Object.keys({...dict,...builtIn}).length
   at=time
  }
 }
 try{
  const name=file(dir),stat=fs.lstatSync(name)
  if(!stat.isFile()||stat.size>2000000)throw Error('broken')
  const data=JSON.parse(fs.readFileSync(name,'utf8'))
  if(data.schema!==1||data.at>clock()+3600000||data.check!==sum(JSON.stringify(data.rows)))throw Error('stale')
  load(Buffer.from(data.original,'utf8'),data.rows,data.at)()
  latestStatus='cached'
 }catch(e){if(e.code!=='ENOENT')latestStatus='invalid'}
 const describe=()=>({state:pending?'syncing':latestStatus,at,
  ids,labels:local.names.length+currentCache.rows.length,added:currentCache.rows.length})
 async function sync(){
  if(pending){await pending;return describe()}
  // Keep the operator's public endpoint light even on repeated clicks.
  if(at>0&&clock()>=at&&clock()-at<15*60000){latestStatus='fresh';return describe()}
  pending=(async()=>{
   try{
    const data=original||await bytes(fetcher,dictionary,500000)
    readDictionary(data)
    const reply=await bytes(fetcher,atlas,12500000)
    const rows=extract(JSON.parse(reply.toString('utf8')))
    const now=clock(),commit=load(data,rows,now)
    const result=JSON.stringify({schema:1,at:now,original:data.toString('utf8'),rows,check:sum(JSON.stringify(rows))})
    if(Buffer.byteLength(result)>2000000)throw Error('oversize')
    store(dir,result)
    commit()
    latestStatus='synced'
   }catch(e){
    latestStatus=e.message==='unverified-title-file'?'unverified':'failed'
   }
  })()
  try{await pending}finally{pending=null}
  return describe()
 }
 function clear(){
  if(pending)return describe()
  try{
   fs.rmSync(file(dir),{force:true})
   apply({},[])
   at=0;ids=baseCount;original=null;currentCache={stamp:'0',rows:[]}
   latestStatus='cleared'
  }catch{latestStatus='clear-failed'}
  return describe()
 }
 return {describe,sync,clear,snapshot:seen=>seen===currentCache.stamp?null:currentCache}
}
module.exports={create,readDictionary,extract,prepare}
