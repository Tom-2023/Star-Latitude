'use strict'
// Standalone content + failure tests. No network, app data or game installation.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const src=path.resolve(__dirname,'../MERIDIAN-1.2/app/src')
const ref=require(path.join(src,'arms-sync.cjs')),v=name=>require(path.join(src,'renderer/v5',name))
const D=v('ship-layouts'),A=v('arms-core'),raw=v('arms-data'),FC=v('fire-control')
const baseline=ref.singleton.read()
const builds={same:baseline.build,old:'5.0.0-LIVE.13468617',new:'5.0.0-LIVE.13486822',future:'5.0.1-LIVE.13486823'}
const maker={rsi:'Roberts Space Industries',orig:'Origin Jumpworks',anvl:'Anvil Aerospace',misc:'Musashi Industrial and Starflight Concern',
 drak:'Drake Interplanetary',aegs:'Aegis Dynamics',vncl:'Vanduul',krig:'Kruger Intergalactic',cnou:'Consolidated Outland',
 xnaa:'Aopoa',espr:'Esperia',argo:'Argo Astronautics',mrai:'Mirai',banu:'Banu',crus:'Crusader Industries',
 gama:'Gatac Manufacture',grey:'Greys Market'}
const shipRows=D.rows.filter(x=>x.kind==='ship')
function fixture(build=builds.same,edit=()=>{}){
 const ships=Object.entries(baseline.armor).map(([name,[threshold_physical,threshold_energy,armor_hp,critical_hull_hp,hull_hp,shield_hp,damage_multiplier_physical,damage_multiplier_energy]])=>{
  const manufacturer=maker[shipRows.find(r=>r.id===name).code]
  return {name,manufacturer,threshold_physical,threshold_energy,armor_hp,critical_hull_hp,hull_hp,shield_hp,damage_multiplier_physical,damage_multiplier_energy}
 })
 const guns=Object.entries(baseline.guns).map(([class_name,[dps,rate_of_fire_rpm,velocity_m_s,sustained_dps,power_draw]])=>{
  const local=raw.guns[class_name]
  return {class_name,size:local.size,damage_type:local.damage,dps,rate_of_fire_rpm,velocity_m_s,sustained_dps,power_draw}
 })
 edit({ships,guns})
 return 'const ALL_SHIPS_BASELINE='+JSON.stringify(ships)+';const COMPONENTS={weapon:'+JSON.stringify(guns)+'};const DATASETS={live:{label:"Live",url:null,version:"'+build+'"}};'
}
function response(doc,opts={}){
 return new Response(doc,{headers:{'Content-Type':'text/html'},...opts})
}
function directory(){
 const root=path.resolve(__dirname,'../out/qa1226/tour-arms-tests')
 fs.mkdirSync(root,{recursive:true})
 return fs.mkdtempSync(path.join(root,'fixture-'))
}
async function main(){
 let checks=0
 const ok=(val,label)=>{assert(val,label);checks++}
 const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++}
 const json=n=>JSON.stringify(n)
 const tmp=directory(),file=path.join(tmp,'arms-reference-v1.json')
 const s=ref.create({fetcher:async (url,opt)=>{
  ok(url==='https://sc-loadout-builder.pages.dev/'&&opt.method==='GET'&&opt.credentials==='omit'&&opt.redirect==='error')
  calls++
  if(offline)throw new Error('deliberately offline')
  return response(payload)
 }})
 let calls=0,offline=false,payload=fixture()
 const parsed=ref.extract(payload)
 eq({...parsed.guns},{...baseline.guns})
 eq({...parsed.armor},{...baseline.armor})
 eq(ref.gameNumber('5.0.0-LIVE.13486822'),13486822)
 eq(ref.gameNumber('5.0.0-PTU.13486822'),0)
 eq(s.status().comparison,'unknown')
 s.init(tmp);s.setGameBuild(13486822)
 ok(!s.status().cached&&s.status().comparison==='older')
 const snap=s.read(),n=Object.keys(raw.guns)[0],value=raw.guns[n].dps
 snap.guns[n][0]=-55;eq(s.read().guns[n][0],value)
 eq(s.read(snap.stamp),null);eq(s.read('X'),null)
 const a=s.refresh();ok(s.status().busy);eq(a,s.refresh())
 const report=await a
 ok(report.cached&&!report.error&&!report.busy)
 eq(calls,1)
 eq(report.shipCount+report.baseCount,shipRows.length)
 eq(report.gunCount,Object.keys(raw.guns).length)
 ok(s.read(snap.stamp))
 const first=fs.readFileSync(file,'utf8')
 const badDoc=(input,code)=>{assert.throws(()=>ref.extract(input),e=>e.code===code,code);checks++}
 const reject=(edit,code)=>badDoc(fixture(builds.same,edit),code)
 reject(({guns})=>guns.pop(),'partial')
 reject(({ships})=>ships.pop(),'partial')
 reject(({ships})=>ships.push(ships[0]),'duplicate')
 reject(({guns})=>guns.push({...guns[0],dps:guns[0].dps*2}),'duplicate')
 reject(({guns})=>guns[0].size++,'caliber')
 reject(({guns})=>guns[0].damage_type='bad','caliber')
 reject(({guns})=>guns[0].dps=-1,'range')
 reject(({guns})=>guns[0].dps++,'drift')
 reject(({ships})=>ships[0].threshold_energy++,'drift')
 reject(({guns})=>guns.find(g=>g.velocity_m_s).velocity_m_s=null,'partial')
 reject(({ships})=>ships[0].manufacturer='Unknown','partial')
 reject(({ships})=>ships[0].name+='-similar','partial')
 badDoc(fixture(builds.old),'stale')
 badDoc(fixture('5.0.0-PTU.13486822'),'build')
 badDoc(fixture(builds.new,({guns})=>guns[0].dps*=9),'outlier')
 badDoc(payload.replace('url:null','url:"https://example.com"'),'build')
 badDoc(payload + payload,'format')
 badDoc(payload.replace('weapon:','__proto__:0,weapon:'),'field')
 badDoc(payload.replace('url:null','url:(globalThis.__noEval=true)'),'format')
 ok(!globalThis.__noEval)
 badDoc(payload.replace('weapon:', 'weapon:0,weapon:'),'field')
 badDoc(payload.replace('weapon:', 'weapon:'+ '['.repeat(50)),'limit')
 badDoc('A'.repeat(8*1024*1024+1),'limit')
 for(const [fetcher,code] of [
  [async()=>response('error',{status:429}),'http'],
  [async()=>response('bad',{headers:{'Content-Type':'application/json'}}),'media'],
  [async()=>response('bad',{headers:{'Content-Type':'text/html','Content-Length':'9000000'}}),'limit'],
  [async()=>response('A'.repeat(8*1024*1024+1)),'limit'],
  [async()=>({url:'https://example.com/',status:200,body:'1'}),'source']
 ]){await assert.rejects(ref.download(fetcher),e=>e.code===code);checks++}
 for(const [bad,code] of [['','network'],[fixture(builds.old),'stale'],[fixture(builds.new,({ships})=>ships.pop()),'partial'],['<html>denied</html>','format']]){
  offline=!bad;payload=bad
  eq((await s.refresh()).error,code)
  eq(s.status().build,builds.same)
  eq(fs.readFileSync(file,'utf8'),first)
 }
 const priorPreset=new Map()
 const storage={getItem:k=>priorPreset.get(k),setItem:(k,v)=>priorPreset.set(k,v)}
 let saved=0
 for(const row of shipRows){
  const data=A.open(row,storage)
  if(!data)continue
  ok(data.write('Keep '+row.id,true))
  for(const place of data.ref.places){
   const slot=place.guns[0],option=A.list(slot).find(k=>k!==slot.stock)
   if(option){ok(data.update(place,0,option));saved++;break}
  }
 }
 const players=json([...priorPreset]),mounts=json(raw.ships),before=json(raw.guns)
 const upgraded=fixture(builds.new,({guns,ships})=>{
  guns[0].dps += 11
  ships.find(q=>q.name==='polaris').threshold_energy++
 })
 offline=false;payload=upgraded
 eq((await s.refresh()).error,'')
 eq(s.status().comparison,'match')
 const fresh=s.read()
 ok(A.apply(fresh));eq(A.guns[n].dps,value+11)
 eq(A.armor({id:'polaris'}).energy,baseline.armor.polaris[1]+1)
 eq(A.stats(n).dps,value+11)
 ok(A.reference().includes('游戏版号相符'))
 for(const row of shipRows){
  const val=A.armor(row)
  ok(val,'armour '+row.id)
  eq(val.base,!Object.hasOwn(fresh.armor,row.id))
  const data=A.open(row,storage)
  if(data)ok(data.current().name.startsWith('Keep ')&&!data.skipped)
 }
 eq(json([...priorPreset]),players);eq(json(raw.ships),mounts);eq(json(raw.guns),before)
 const find=FC.lookup(A.guns),w={name:n,preset:true}
 eq(FC.damageSummary([w,w],find,10000).time,10000/((value+11)*2))
 eq(FC.damageSummary([w,{name:'???',preset:true}],find,10000).time,null)
 eq(FC.damageSummary([{name:n,preset:false}],find,10000).time,null)
 const restored=ref.create();restored.init(tmp);eq(restored.status().build,builds.new)
 ok(restored.status().cached)
 payload=fixture();eq((await s.refresh()).error,'stale')
 eq(s.read().guns[n][0],value+11)
 s.setGameBuild(builds.future);ok(A.apply(s.read()))
 eq(A.status.comparison,'older');eq(A.guns[n].dps,value);eq(A.stats(n).dps,value+11)
 ok(A.reference().includes('刷新失败')&&A.reference().includes('网页早于游戏'))
 ok(!A.apply(fresh));eq(A.guns[n].dps,value)
 s.setGameBuild(builds.old);ok(A.apply(s.read()))
 eq(A.status.comparison,'ahead');eq(A.guns[n].dps,value)
 s.setGameBuild('');ok(A.apply(s.read()))
 eq(A.status.comparison,'unknown')
 eq(A.guns[n].dps,value+11)
 const bad=s.read();bad.guns[n][0]=null
 ok(!A.apply(bad))
 fs.writeFileSync(file,'{','utf8')
 const broken=ref.create();broken.init(tmp)
 eq(broken.status().error,'cache');eq(broken.status().build,builds.same)
 const unwritable=ref.create({fetcher:async()=>response(fixture())})
 unwritable.init(path.join(tmp,'missing'))
 eq((await unwritable.refresh()).error,'store');ok(!unwritable.status().cached)
 const timed=ref.create({fetcher:async()=>{throw new DOMException('test','TimeoutError')}})
 timed.init(tmp);eq((await timed.refresh()).error,'timeout')
 const result={checks,shipCount:report.shipCount,baseCount:report.baseCount,guns:report.gunCount,
  savedPresets:priorPreset.size,changedPresets:saved,pass:true}
 fs.writeFileSync(path.join(tmp,'..','summary.json'),JSON.stringify(result,null,2))
 console.log(result)
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
else module.exports={fixture,response,directory}
