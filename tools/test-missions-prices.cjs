'use strict'
// Local fixtures. If saved public UEX responses are present use them too. No network.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {build,siteOk,validate,create}=require('../MERIDIAN-1.2/app/src/station-quotes.cjs')
const base=Date.UTC(2026,11,26)
const file=name=>path.join(__dirname,'../out/sources/mission-market',name+'.json')
function samples(){
 const raw=name=>fs.readFileSync(file(name),'utf8')
 if(fs.existsSync(file('terminals'))&&fs.existsSync(file('commodities_prices_all')))return {terminals:raw('terminals'),commodities_prices_all:raw('commodities_prices_all')}
 const sites=['Area 18','Green Imperial Housing Exchange','Levski','Seraphim Station','New Babbage','Checkmate Station','Nyx Gateway (Stanton)','Stanton Gateway (Nyx)','Port Tressler','Everus Harbor','Orison','Lorville']
 const rows=Array.from({length:72},(_,i)=>{
  const n=i%sites.length
  return {id:i+1,name:'Shop '+(i+1),city_name:n===0?sites[n]:'',space_station_name:n===0?'':sites[n],star_system_name:[2,7].includes(n)?'Nyx':n===5?'Pyro':'Stanton',is_available_live:1,is_visible:1,is_player_owned:0}
 })
 rows.push({...rows[0],id:200,name:'Player',is_player_owned:1},{...rows[0],id:201,name:'Outpost',outpost_name:'Outpost'})
 const data=rows.flatMap(r=>['Aluminum','Agricium'].map((commodity_name,i)=>({id_terminal:r.id,commodity_name,price_buy:i?1:3,price_sell:3,scu_buy:6,date_modified:base/1000-60*r.id})))
 const pack=data=>JSON.stringify({status:'ok',http_code:200,data})
 return {terminals:pack(rows),commodities_prices_all:pack(data)}
}
module.exports={samples}
async function test(){
 const dir=path.resolve(__dirname,'../out/isolated-test')
 fs.mkdirSync(dir,{recursive:true})
 const tmp=fs.mkdtempSync(path.join(dir,'uex-'))
 const path1=path.join(tmp,'prices.json')
 let now=Math.max(base,Date.now()),bad='',counts={terminals:0,commodities_prices_all:0}
 const raw=samples()
 const get=async n=>{
  assert.ok(Object.hasOwn(counts,n))
  counts[n]++
  if(bad==='offline')throw Error('No network')
  if(bad&&n==='commodities_prices_all')return bad
  return raw[n]
 }
 const service=create({file:path1,get,clock:()=>now})
 let events=0
 const stop=service.subscribe(()=>events++)
 assert.equal(await service.site('@bad',true),null)
 assert.equal(await service.site('@cargo/../../',true),null)
 assert.equal((await service.site('@cargo')).autoMinutes,1440)
 assert.equal(siteOk('nyx/Levski'),true)
 assert.equal(siteOk('nyx/../Levski'),false)
 assert.equal(await service.site('nyx/a\nb',true),null)
 assert.equal((await service.site('nyx/Levski')).updated,0)
 assert.equal(counts.terminals,0)
 const [hex,lev,ok,all]=await Promise.all([service.site('stanton/Grim HEX',true),service.site('nyx/Levski',true),service.refresh(),service.site('@cargo',true)])
 assert.equal(events,1)
 assert.equal(all.key,'@cargo')
 assert.deepEqual(all.sites['nyx/Levski'],lev.rows)
 for(const k of ['file','terminals','terminalTime','rows','path'])assert.ok(!Object.hasOwn(all,k))
 service.setCadence(0)
 assert.equal((await service.site('@cargo')).autoMinutes,0)
 service.setCadence(10081)
 assert.equal(events,2)
 service.setCadence(1440)
 stop()
 assert.equal(events,3)
 const clean=JSON.parse(raw.commodities_prices_all)
 for(const r of clean.data)r.scu_buy=0
 const data=create({file:null,get:n=>n==='terminals'?raw.terminals:JSON.stringify(clean),clock:()=>now})
 const offers=Object.values((await data.site('@cargo',true)).sites).flat().filter(r=>r[0]==='buy')
 assert.ok(offers.length&&offers.every(r=>r[5]===0))
 assert.equal(ok,true)
 assert.equal(counts.terminals,1);assert.equal(counts.commodities_prices_all,1)
 assert.ok(hex.rows.length&&lev.rows.length)
 assert.equal((await service.site('stanton/Levski')).rows.length,0)
 assert.equal((await service.site('nyx/Grim HEX')).rows.length,0)
 assert.ok((await service.site('stanton/Area18')).rows.every(r=>!['Outpost','Player'].includes(r[2])))
 assert.equal(await service.refresh(),true);assert.equal(counts.commodities_prices_all,1)
 const saved=fs.readFileSync(path1,'utf8')
 assert.equal(validate(JSON.parse(saved),now),true)
 const copy=JSON.parse(saved);copy.sites['nyx/Levski'][0][3]=-1
 assert.equal(validate(copy,now),false)
 const restored=create({file:path1,get,clock:()=>now})
 assert.deepEqual(await restored.site('nyx/Levski'),lev)
 now+=1800001;bad='offline'
 assert.equal(await service.refresh(),false)
 assert.equal(counts.terminals,1);assert.equal(counts.commodities_prices_all,2)
 assert.equal(service.status().stale,true);assert.equal(service.status().failed,true)
 assert.equal(events,3)
 const fallback=await service.site('@cargo')
 assert.equal(fallback.failed,true)
 assert.equal(fallback.updated,all.updated)
 assert.deepEqual(fallback.sites,all.sites)
 assert.equal(fs.readFileSync(path1,'utf8'),saved)
 assert.equal(await service.refresh(),false)
 assert.equal(counts.commodities_prices_all,2)
 for(const malformed of ['<html>',JSON.stringify({status:'ok',data:[]}),JSON.stringify({status:'ok',data:JSON.parse(raw.commodities_prices_all).data.slice(0,7)})]){
  now+=61000;bad=malformed
  assert.equal(await service.refresh(),false)
  const next=await service.site('stanton/Grim HEX')
  assert.equal(next.updated,hex.updated)
  assert.deepEqual(next.rows,hex.rows)
  assert.equal(fs.readFileSync(path1,'utf8'),saved)
 }
 now+=61000;bad=''
 assert.equal(await service.refresh(),true)
 assert.equal(counts.terminals,1);assert.equal(service.status().updated,now)
 assert.equal(service.status().failed,false)
 now+=12*3600000;assert.equal(await service.refresh(),true)
 assert.equal(counts.terminals,2)
 fs.writeFileSync(path1,'not JSON')
 const recover=create({file:path1,get,clock:()=>now})
 assert.deepEqual((await recover.site('nyx/Levski')).rows,[])
 assert.equal(await recover.refresh(),true)
 const doc=JSON.parse(saved)
 console.log('PASS',Object.keys(doc.terminals).length,'public terminals,',Object.keys(doc.sites).length,'sites,',Object.values(doc.sites).flat().length,'quotes. Cache, retry, stale, malformed and station ownership.')
}
if(require.main===module)test().catch(e=>{console.error(e);process.exitCode=1})
