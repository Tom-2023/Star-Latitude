// Star Latitude · community reports, aUEC per SCU. The report time is not live stock.
// Source and API use terms (free/open or closed projects) https://uexcorp.space/api/documentation/
// Fixed public endpoints only. No account, route, telemetry, search, or station leaves this host.
// UEX TTL https://uexcorp.space/api/documentation/id/get_terminals (12 h)
// https://uexcorp.space/api/documentation/id/get_commodities_prices_all (30 min)
'use strict'
const fs=require('node:fs/promises'),path=require('node:path')
const {Worker,isMainThread,workerData,parentPort}=require('node:worker_threads')
const ORIGIN='https://api.uexcorp.uk/2.0/',REPORTS='commodities_prices_all',TERMINALS='terminals'
const PRICES_TTL=30*60000,TERMINALS_TTL=12*3600000,RETRY=60000,CAP=8*1024*1024
const siteOk=k=>typeof k==='string'&&/^(?:stanton|pyro|nyx)\/[^/\x00-\x1F\x7F]{1,85}$/.test(k)
const validName=s=>typeof s==='string'&&s.length>0&&s.length<=125&&!/[\x00-\x1F\x7F]/.test(s)
const clean=s=>typeof s==='string'?s.replace(/&amp;/g,'&').replace(/&#0?39;/g,"'").replace(/\s+/g,' ').trim():''
const number=n=>Number.isFinite(n)&&n>0&&n<1e11
const quantity=n=>Number.isFinite(n)&&n>=0&&n<1e8
const time=(n,now)=>Number.isSafeInteger(n)&&n>0&&n<=now+300000
const pairOk=([k,label])=>siteOk(k)&&validName(label)
const rowOk=([mode,item,shop,cost,when,qty],now)=>['buy','sell'].includes(mode)&&validName(item)&&validName(shop)&&number(cost)&&Number.isInteger(when)&&time(when*1000,now)&&(qty===null||quantity(qty))
function validate(record,now){
 if(!record||record.v!==1||!time(record.updated,now)||!time(record.terminalTime,now)||record.terminalTime>record.updated||!record.sites||!record.terminals)return false
 const keys=Object.keys(record.sites),entries=Object.entries(record.terminals)
 return keys.length>=10&&keys.length<=1000&&entries.length>=40&&entries.length<=5000&&
   entries.every(([k,v])=>/^\d{1,10}$/.test(k)&&Array.isArray(v)&&v.length===2&&pairOk(v))&&
   keys.every(k=>siteOk(k)&&Array.isArray(record.sites[k])&&record.sites[k].length>0&&record.sites[k].length<=800&&record.sites[k].every(r=>Array.isArray(r)&&r.length===6&&rowOk(r,now)))
}
function unpack(raw){
 const data=JSON.parse(raw)
 if(data?.status!=='ok'||(data.http_code&&data.http_code!==200)||!Array.isArray(data.data)||data.data.length>50000)throw Error('Invalid UEX response')
 return data.data
}
function terminalIndex(raw){
 const table=Object.create(null)
 for(const t of unpack(raw)){
  if(t?.is_available_live!==1||t.is_visible!==1||t.is_player_owned!==0||t.outpost_name||!Number.isSafeInteger(t.id)||t.id<=0)continue
  let site=clean(t.space_station_name||t.city_name).replace(/ Gateway \((?:Nyx|Stanton|Pyro)\)$/,' Gateway')
  if(site==='Green Imperial Housing Exchange')site='Grim HEX'
  if(site==='Checkmate Station')site='Checkmate'
  if(site==='Area 18')site='Area18'
  const pair=[clean(t.star_system_name).toLowerCase()+'/'+site,clean(t.name)]
  if(!pairOk(pair))continue
  if(Object.hasOwn(table,t.id))throw Error('Ambiguous UEX terminal')
  table[t.id]=pair
 }
 return table
}
// All-or-nothing. Never pair prices by a partial terminal name, or treat an outpost as its parent city.
function build({terminals,terminalTime,prices,now}){
 const table=typeof terminals==='string'?terminalIndex(terminals):terminals
 const sites=Object.create(null),keys=new Set()
 let good=0,matched=0
 for(const q of unpack(prices)){
  if(!Number.isSafeInteger(q?.id_terminal)||!Object.hasOwn(table,q.id_terminal))continue
  const [key,shop]=table[q.id_terminal],item=clean(q.commodity_name)
  matched++
  if(!validName(item)||!Number.isInteger(q.date_modified)||!time(q.date_modified*1000,now))continue
  let used=false
  for(const mode of ['buy','sell']){
   const price=q['price_'+mode]
   if(!number(price))continue
   const group=key+'|'+shop+'|'+mode+'|'+item
   if(keys.has(group))throw Error('Ambiguous UEX product')
   keys.add(group)
   const row=[mode,item,shop,price,q.date_modified,mode==='buy'&&quantity(q.scu_buy)?q.scu_buy:null]
   ;(sites[key]??=[]).push(row)
   used=true
  }
  if(used)good++
 }
 const result={v:1,updated:now,terminalTime,sites,terminals:table}
 if(good<100||good<matched*.72||!validate(result,now))throw Error('Incomplete UEX prices')
 return result
}
function parse(data){
 if(workerData?.purpose==='SL-UEX')return build(data)
 return new Promise((resolve,reject)=>{
  const worker=new Worker(__filename,{workerData:{purpose:'SL-UEX',data}})
  const timer=setTimeout(()=>{worker.terminate();reject(Error('UEX decode timeout'))},12000)
  worker.once('error',reject)
  worker.once('message',resolve)
  worker.once('exit',code=>{clearTimeout(timer);reject(Error('UEX decode ended '+code))})
 })
}
async function request(method){
 if(![TERMINALS,REPORTS].includes(method))throw Error('Unlisted UEX endpoint')
 // Chromium honours the system proxy and PAC. Do not send session credentials,
 // referrers or user queries to the two public endpoints.
 const opts={credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(12000),headers:{Accept:'application/json'}}
 const response=process.versions.electron&&process.type==='browser'?
  await require('electron').net.fetch(ORIGIN+method,{...opts,bypassCustomProtocolHandlers:true}):
  await fetch(ORIGIN+method,opts)
 if(!response.ok||!response.body||Number(response.headers.get('content-length'))>CAP){
  await response.body?.cancel()
  throw Error('UEX unavailable')
 }
 const chunks=[]
 let bytes=0
 for await(const part of response.body){
  bytes+=part.byteLength
  if(bytes>CAP)throw Error('UEX response too large')
  chunks.push(part)
 }
 return Buffer.concat(chunks).toString('utf8')
}
function defaultFile(){
 try{
  const root=process.versions.electron&&require('electron').app?.getPath('appData')
  return root?path.join(root,'Star Latitude Instruments','uex-public-v1.json'):null
 }catch{return null}
}
async function write(file,record){
 const tmp=file+'.'+process.pid+'.tmp'
 await fs.mkdir(path.dirname(file),{recursive:true})
 try{
  await fs.writeFile(tmp,JSON.stringify(record),'utf8')
  await fs.rename(tmp,file)
 }catch(err){await fs.unlink(tmp).catch(()=>{});throw err}
}
function create({file=defaultFile(),clock=Date.now,get=request,decode=parse}={}){
 let cache=null,loading=null,updating=null,failed=0,autoMinutes=1440
 const listeners=new Set()
 function subscribe(fn){
  listeners.add(fn)
  return ()=>listeners.delete(fn)
 }
 function broadcast(){
  for(const fn of listeners)try{fn()}catch{}
 }
 function setCadence(minutes){
  if(!Number.isInteger(minutes)||minutes<0||minutes>10080||minutes===autoMinutes)return
  autoMinutes=minutes
  broadcast()
 }
 function ready(){
  if(!loading)loading=(async()=>{
   if(file)try{
    const size=(await fs.stat(file)).size
    if(size>0&&size<=CAP){
     const x=JSON.parse(await fs.readFile(file,'utf8'))
     if(validate(x,clock()))cache=x
    }
   }catch{}
  })()
  return loading
 }
 // Unix milliseconds. updated is the last fully validated/saved response, never a request time.
 // validUntil / stale track API freshness, distinct from each item's original date_modified.
 // The app's sync cadence is authoritative. No background poll or network on a normal view.
 function status(){
  const updated=cache?.updated||0,validUntil=updated?updated+PRICES_TTL:0
  return {source:'UEX Corp',updated,validUntil,stale:!updated||clock()>=validUntil,interval:PRICES_TTL,failed:failed>0,retryAt:failed?failed+RETRY:0}
 }
 async function renew(){
  await ready()
  if(!status().stale)return true
  if(failed&&clock()<failed+RETRY)return false
  try{
   const known=cache&&clock()<cache.terminalTime+TERMINALS_TTL
   const [terminals,prices]=await Promise.all([known?cache.terminals:get(TERMINALS),get(REPORTS)])
   const now=clock()
   const result=await decode({terminals,prices,now,terminalTime:known?cache.terminalTime:now})
   if(cache){
    // Bulk endpoint regressions must never erase a known-good map or roll back all reports.
    const count=x=>Object.values(x.sites).reduce((n,rows)=>n+rows.length,0)
    const newest=x=>Object.values(x.sites).reduce((m,rows)=>rows.reduce((n,r)=>Math.max(n,r[4]),m),0)
    if(count(result)<count(cache)*.65||newest(result)<newest(cache))throw Error('UEX snapshot regressed')
   }
   if(file)await write(file,result)
   cache=result
   failed=0
   broadcast()
   return true
  }catch{failed=clock();broadcast();return false}
 }
 function refresh(){
  if(!updating)updating=renew().finally(()=>{updating=null})
  return updating
 }
 async function site(key,force=false){
  if(key!=='@cargo'&&!siteOk(key))return null
  if(force===true)await refresh()
  else await ready()
  // Send only validated public quotes on explicit panel requests. Neither the
  // raw terminal index nor the cache file path belongs on the wire.
  if(key==='@cargo')return {key,...status(),autoMinutes,sites:cache?.sites||{}}
  return {key,...status(),rows:cache?.sites[key]||[]}
 }
 return {site,status,refresh,ready,setCadence,subscribe}
}
if(!isMainThread&&workerData?.purpose==='SL-UEX'){
 parentPort.postMessage(build(workerData.data))
}else{
 module.exports={create,singleton:create(),siteOk,build,validate}
}
