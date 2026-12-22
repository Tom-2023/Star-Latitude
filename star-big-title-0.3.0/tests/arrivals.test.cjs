'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {ArrivalDetector,titleText}=require('../src/titles.cjs')
const {expanded,entry,signature,kind,ruleFor,proximity}=require('../src/site-rules.cjs')
const {groupArrival}=require('../src/arrival-group.cjs')
const {missionCards}=require('../src/mission-cards.cjs')
const {project}=require('../src/telemetry.cjs')
const {QuantumZoom}=require('../src/quantum-zoom.cjs')
const at=id=>expanded({id}),lev=at('Nyx_Levski'),base=at('NyxSolarSystem'),st=at('StantonSolarSystem')
const idle='QUANTUM_TRAVEL_STATE_IDLE',travel='QUANTUM_TRAVEL_STATE_TRAVELING'
const sample=(h=[base],q=idle,options={})=>({game:'GAME_STATE_IN_GAME',ship:{className:'RSI_Galaxy'},menu:false,availability:'KNOWN',hierarchy:h,quantum:q,...options})
function leg(root=base,target=lev,eta=.1){
 const log=[],n=proximity((event,id)=>log.push([event,id])),d=new ArrivalDetector(),g=groupArrival()
 const read=(f,t)=>n.read(f,g(f,d.next(f,t),t),t)
 read(sample([root]),0)
 read(sample([root],travel,{destination:target,eta_s:eta}),900)
 return {n,d,log,read,exit:(t=1000,options={})=>read(sample([root],idle,options),t)}
}
test('normal exit, system-only for 59 s, station update, on-foot replay without a vehicle',()=>{
 const {n,d,read,exit}=leg()
 assert.equal(exit(),undefined)
 assert.equal(exit(1350).id,lev.id)
 assert.equal(n.replay(base,[base],2450).id,lev.id)
 const f=sample([base,lev])
 assert.equal(read(f,60000),undefined)
 assert.equal(read(f,60550),undefined)
 const foot=project({game:{state:'GAME_STATE_IN_GAME'},actor:{state:{location:{hierarchy:[{id:base.id},{id:lev.id,displayName:''}]}}}})
 assert.equal(foot.ship,null)
 assert.equal(read(foot,225000),undefined)
 assert.equal(d.replayPlace(foot.hierarchy).display_name,'Levski')
 assert.equal(titleText(d.replayPlace(foot.hierarchy),'both').subtitle,'列夫斯基')
 assert.equal(n.replay(st,[st],226000),st)
})
test('station already stable in transit produces exactly one title at exit',()=>{
 const {read}=leg()
 const onRoute=sample([base,lev],travel,{destination:lev,eta_s:.6})
 read(onRoute,1000);read({...onRoute,eta_s:.05},1550)
 const f=sample([base,lev]);assert.equal(read(f,1600).id,lev.id)
 assert.equal(read(f,2100),undefined)
})
test('cancel or system switch cannot turn a planned exit into an arrival',()=>{
 const c=leg(base,lev,7);assert.equal(c.exit(),undefined);assert.equal(c.exit(1700),undefined)
 const x=leg();x.exit();assert.equal(x.read(sample([st]),1500),undefined);assert.equal(x.n.replay(st,[st],2100),st)
 const y=leg();y.exit();y.exit(1300,{game_events:['GAME_EVENT_TYPE_ACTOR_DEAD']});assert.equal(y.exit(1700),undefined)
})
test('configured cutoffs are inclusive and never consume distance to the QT drop-out',()=>{
 const ground=at('Stanton2b_ASD_Delve_Facility_001')
 for(const [root,target,limit] of [[base,lev,70000],[st,ground,20000]]){
  const r=leg(root,target)
  assert.equal(ruleFor(kind(target,root.id)),limit)
  const range=metres=>({siteRange:{id:target.id,metres},remaining_distance_m:0})
  assert.equal(r.exit(1000,range(limit+1)),undefined);assert.equal(r.exit(1500,range(limit+1)),undefined)
  assert.equal(r.exit(1650,range(limit)).id,target.id)
  assert.equal(r.exit(1750,range(limit-50)),undefined)
 }
 const r=leg(st,ground);r.exit();assert.equal(r.exit(1700,{remaining_distance_m:1}),undefined)
 const f=sample([st,ground]);r.read(f,65000);assert.equal(r.read(f,65500).id,ground.id)
 let started=0
 const zoom=new QuantumZoom({startZoom:()=>++started}),d=new ArrivalDetector()
 d.next(sample([st]),0);zoom.update(sample([st],travel,{destination:ground,eta_s:.34,game_time_unix_ms:1700000000000}),null,d,{quantumZoom:true},5)
 assert.equal(started,0)
})
test('55 km independent range for Levski, plus Nyx service stations and QV',()=>{
 const r=leg();assert.equal(r.exit(1000,{siteRange:{id:lev.id,metres:55000}}).id,lev.id)
 for(const id of ['AsteroidClusterBase_Nyx_Social_Keeger_001','AsteroidClusterBase_Nyx_Social_Keeger_004','Nyx_TSG_QVExtractionStation_008','RR_JP_NyxPyro','RR_JP_NyxCastra','AsteroidClusterBase_Nyx_Rockcracker_001'])assert.equal(kind(at(id),base.id),'nyx')
 assert.notEqual(kind(at('RR_JP_NyxCastra'),st.id),'nyx')
 assert.equal(kind(at('RR_ARC_L1'),st.id),'station')
 assert.equal(kind(at('RR_P5_L2'),'PyroSolarSystem'),'station')
})
test('distinguish unknown ID, name-only and a confirmed ID with no localized label',()=>{
 assert.equal(entry({id:'other',displayName:'Magda'}),undefined)
 assert.equal(expanded({displayName:'利夫斯基'}).id,lev.id)
 assert.equal(expanded({displayName:'Daymar'}).id,'Stanton2b')
 assert.equal(expanded({id:'Stanton2b'}).display_name,'Daymar')
 assert.equal(signature(lev),signature(expanded({displayName:'Levski'})))
 assert.equal(expanded({displayName:'Sample station'}).id,'label_samplestation')
 assert.notEqual(signature(at('Nyx_TSG_QVExtractionStation_001')),signature(at('Nyx_TSG_QVExtractionStation_002')))
})
test('mission cards show body then site, never attribute an unrelated contract or company',()=>{
 for(const id of ['Outpost_OLP_Stanton2b_Lamina','Stanton2b_ASD_Delve_Facility_001','Nyx_TSG_QVExtractionStation_001']){
  const loc=at(id),data=missionCards(loc,{contract:{title:'Shipment'}},'both',titleText(loc))
  if(id.startsWith('Nyx')){
   assert.equal(data.missionStep,'site');assert.deepEqual(data.trail,[]);assert.equal(data.nextCard,undefined)
   assert.equal(data.timeBasis,'deviceUTC');assert.equal(data.mission.title,'');continue
  }
  assert.equal(data.missionStep,'body');assert.equal(data.nextCard.missionStep,'site')
  assert.equal(data.nextCard.mission.title,'');assert.equal(data.nextCard.owner,'')
  assert.equal(data.nextCard.title,titleText(loc).title);assert.ok(data.nextCard.time)

  assert.equal(data.title,'DAYMAR')
 }
 const title='Hathor · Lamina OLP'
 const data=missionCards(at('Outpost_OLP_Stanton2b_Lamina'),{contract:{title}},'both',{})
 assert.equal(data.nextCard.mission.title,title)
 assert.equal(missionCards(lev,{},'both',{}),null)
})