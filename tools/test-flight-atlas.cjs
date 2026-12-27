'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const {tmp,base,sample,safe}=require('./test-flight-reports.cjs')
const {store}=require('../star-big-title-0.3.0/src/flight-reports-store.cjs')
const {canonical}=require('../star-big-title-0.3.0/src/flight-report-usage.cjs')
const {locate}=require('../star-big-title-0.3.0/src/flight-report-route.cjs')
function testRig(){
 const dir=tmp()
 let now=base
 const setup=()=>store({dir,os:safe,clock:()=>now}),live=setup()
 function go(start,end,place='Orison',pilot=true){
  for(let n=start;n<=end;n++){
   const a=sample(n,{down:n<5||n>=12&&n<16,ship:n<=18?'RSI_Polaris':'DRAK_Ironclad',name:n<=18?'北极星':'铁甲'})
   a.actor.state.crewRole=pilot?'ACTOR_CREW_ROLE_PILOT':'ACTOR_CREW_ROLE_GUNNER'
   a.actor.state.location={hierarchy:['Stanton',place].map(displayName=>({displayName}))}
   now=base+n*1000;live.observe(a,now)
  }
 }
 return {go,setup,live}
}
test('Map separates Daymar, Delamar, landing zones, orbit and private hangars',()=>{
 const chart=require('../MERIDIAN-1.2/app/src/telemetry/star-map.cjs')
 for(const [system,site,expected,category]of [['Stanton','Daymar','戴玛尔','moon'],['Nyx','Delamar','德拉玛','planet'],['Nyx','Levski','列夫斯基','station'],['Stanton','Orison','奥里森','city'],['Stanton','Shubin Mining Facility SCD-1','舒宾采矿设施 SCD-1','outpost'],['Stanton','Grim HEX','六角湾','station']]){
  const p=locate(chart,[system,site,'Test.Person - personal hangar'].map(displayName=>({displayName})))
  assert.equal(p.zh,expected);assert.equal(p.category,category);assert.equal(p.xy.length,2)
  assert.ok(!JSON.stringify(p).includes('Test.Person'))
 }
})
test('Chart remembers return visits, no phantom gap, one pilot departure, no gunner departure. Retrieval is explicit.',async()=>{
 const {live,go,setup}=testRig()
 go(0,7);live.gap();go(10,12,'Area18');go(13,18,'Area18',false);go(19,25)
 const {rows:[r]}=await live.run('atlas')
 assert.deepEqual(r.visits.map(v=>[v.name,v.cut,v.departures.length]),[['Orison',true,1],['Area18',true,0],['Orison',false,0]])
 const v=r.visits[0],d=v.departures[0];assert.equal(d.confirmed,false)
 const req={type:'takeoff',id:r.id,index:0,value:{at:d.at,n:0,confirmed:true}}
 assert.equal((await live.run('amend',req)).ok,true)
 assert.equal((await live.run('amend',{...req,value:{...req.value,at:0}})).ok,false)
 const add=label=>live.run('amend',{type:'pickup',id:r.id,index:0,value:{at:v.at,label}})
 assert.equal((await add('<svg>')).ok,false);assert.equal((await add('400i')).ok,true)
 live.close()
 const next=setup()
 const reread=(await next.run('atlas')).rows[0]
 assert.equal(reread.visits[0].departures[0].confirmed,true)
 assert.equal(reread.visits[0].pickups[0].label,'400i')
 const clipped=await next.run('atlas',{range:'custom',start:base+6000,end:base+21500})
 const [part]=clipped.rows
 assert.equal(part.visits[0].at,base+6000)
 assert.equal(part.visits[0].pickups.length,0);assert.equal(part.visits[0].departures.length,0)
 assert.equal(part.visits.at(-1).end,base+21500);assert.equal(part.fleet[1].ms,2500)
 assert.equal((await next.run('atlas',{range:'custom',start:1,end:1})).ok,false)
})
test('No off-session controls. Successful voice ack amends one record. Only desktop categories persist.',async()=>{
 const {live,go,setup}=testRig()
 live.control({source:'desk',id:'desk.find',value:'audioEnabled'})
 live.control({source:'ask',id:'desk.find',value:'audioEnabled'})
 live.control({source:'desk',id:'desk.topic',value:'user private'})
 go(0,3)
 const done=live.control({source:'speech',id:'gear.up',state:'sent'})
 done();done()
 for(const source of ['phone','display','deck'])live.control({id:'door.open',source})
 for(const [source,id,state]of [['speech','gear.up','blocked'],['phone','unknown'],['deck','voice.wake'],['mic','gear.up']])live.control({source,id,state})
 live.control({source:'desk',id:'desk.switch',value:'audioEnabled/1'})
 live.control({source:'speech',id:'map.place',value:'private-query'})
 live.gap();live.control({source:'phone',id:'tool.ping'})
 live.close()
 const next=setup(),data=await next.run('read')
 assert.deepEqual(data.desktop,{count:2,launch:0,top:'desk.find:audioEnabled',times:2,memory:false})
 assert.ok(!JSON.stringify(data).includes('private-query'))
 assert.equal(data.rows[0].usage.length,6);assert.equal(data.rows[0].usage[0].state,'confirmed')
 assert.equal((await next.run('clearUsage')).ok,false);assert.equal((await next.run('clearUsage',{confirm:true})).ok,true)
 assert.equal((await next.run('read')).desktop.count,0)
 assert.equal(canonical('gear'),'gear.toggle');assert.equal(canonical('pin','map'),'map.show')
})
