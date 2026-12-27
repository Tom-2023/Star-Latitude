'use strict'
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const test=require('node:test'),assert=require('node:assert/strict')
const {initial,create,collect}=require('../star-big-title-0.3.0/src/flight-report-fuel.cjs')
const {report,lines}=require('../star-big-title-0.3.0/src/settings/flight-totals.js')
const {flightRecorder}=require('../star-big-title-0.3.0/src/flight-report.cjs')
const {sample,base}=require('./test-flight-reports.cjs')
const tanks=require('../star-big-title-0.3.0/src/flight-report-tanks.json')
test('A tank is pinned for the session. Refill, same model resized and unknown hull',()=>{
 let size=12
 const run=(key='RSI_Polaris')=>{
  const d=flightRecorder({tankFor:k=>k===key&&size?{build:'5.0-test',h:size*2,q:size}:null})
  for(const [i,q] of [.90,.25,1,.56].entries()){
   d.observe(sample(i,{q,h:q,ship:key}),base+1000*i)
   if(i===1)size*=2
  }
  return d.current()
 }
 const a=run(),b=run()
 assert.equal(a.ships[0].tank.q,12)
 assert.equal(b.ships[0].tank.q,24)
 size=0
 const c=run('FAKE_ship')
 const calc=(args)=>report(args,{},true).details.find(t=>t[0]==='累计量子油耗')[1]
 assert.equal(calc([a]),'≈ 13.08 SCU')
 assert.equal(calc([a,b]),'≈ 39.24 SCU')
 assert.equal(calc([a,c]),'≈ 13.08 SCU *')
 assert.equal(calc([c]),'见船型明细')
 assert.equal(report([c],{},true).vessels[0][4],'≈ 1.09 箱')
 const r=report([{...a,quantum:12345678900,qtSeen:true,cruise:1000,air:340.3}],{gm:true,mach:true,nickname:'Nova'},true)
 const txt=lines(r,true)
 assert.match(txt,/12.346 GM/);assert.match(txt,/≈ 1 Mach/);assert.match(txt,/飞行员　Nova/)
 assert.doesNotMatch(txt,/步行估算|109%/)
})
test('Daily lightweight probe, complete build replacement, corrections, no downgrade or partial overwrite',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sl-fuel-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 let when=tanks.at+60000,build=tanks.build,requests=0,fail='',q=31
 const next='5.0.0-LIVE.15000999'
 const read=async url=>{
  requests++
  if(url==='game-versions/default')return {data:{channel:'live',is_default:true,code:build}}
  const i=Number(new URL('https://example.org/'+url).searchParams.get('page[number]'))
  if(fail==='network'&&i===2)throw Error()
  const rows={...tanks.tanks,rsi_polaris:[88,q],fake_new:[12,9]}
  const n=Object.keys(rows).length
  const data=Object.entries(rows).slice((i-1)*50,i*50).map(([class_name,[capacity,quantum_fuel_capacity]])=>({version:build,class_name,fuel:{capacity},quantum:{quantum_fuel_capacity}}))
  if(fail==='mixed')data[0].version='x'
  if(fail==='duplicate')data[0]=data[1]
  if(fail==='bad')data[0].fuel.capacity='123'
  if(fail==='empty')data.length=0
  return {data,meta:{current_page:i,last_page:Math.ceil(n/50),total:n}}
 }
 const ref=create({dir,read,now:()=>when})
 assert.ok(await ref.sync());assert.equal(requests,1)
 assert.equal(ref.lookup('RSI_Polaris').q,initial('rsi_polaris').q)
 assert.equal(ref.lookup('RSI_Unknown'),null)
 build=next
 const a=ref.sync();assert.equal(ref.sync(),a);assert.ok(await a)
 assert.equal(ref.lookup('RSI_Polaris').q,31);assert.equal(ref.lookup('FAKE_New').q,9)
 q=35;when+=86400000
 assert.ok(await ref.sync());assert.equal(ref.lookup('rsi_polaris').q,31)
 when+=7*86400000
 assert.ok(await ref.sync());assert.equal(ref.lookup('rsi_polaris').q,35)
 q=39;assert.ok(await ref.sync(true));assert.equal(ref.lookup('rsi_polaris').q,39)
 q=66
 for(fail of ['duplicate','bad','empty','mixed','network'])assert.equal(await ref.sync(true),false)
 fail='';build=tanks.build;assert.equal(await ref.sync(true),false)
 assert.equal(create({dir,read,now:()=>when}).lookup('RSI_POLARIS').q,39)
})
