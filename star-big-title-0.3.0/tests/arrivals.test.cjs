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
test('one Delta visit, five separate chances to announce, no cooldown re-announcement',()=>{
 const delta=at('AsteroidClusterBase_Nyx_Social_Keeger_002')
 const log=[],n=proximity((event,id)=>log.push([event,id])),d=new ArrivalDetector(60),g=groupArrival(),shown=[]
 const read=(path,t)=>{
  const f=sample(path,idle,{ship:null})
  const hit=n.read(f,g(f,d.next(f,t),t),t)
  if(hit)shown.push(hit.id)
 }
 // Reproduce the observed title intervals with a system-only trip in each lift.
 for(const seconds of [0,127,202,270,463]){
  const t=(seconds+20)*1000
  for(const off of [-7000,-6400])read([base],t+off)
  for(const off of [-600,0])read([base,delta],t+off)
 }
 assert.deepEqual(shown,[delta.id]);assert.equal(log.filter(z=>z[0]==='station-repeat').length,4)
 assert.equal(n.replay(base,[base],600000).id,delta.id)
 assert.equal(n.read(sample([base],idle,{ship:null}),{id:'level_Social',display_name:'People’s Service Station Delta'},600001),undefined)
 const alpha=at('AsteroidClusterBase_Nyx_Social_Keeger_001')
 assert.equal(n.read(sample([base,alpha]),alpha,600100).id,alpha.id)
 assert.equal(n.read(sample([base,delta]),delta,601000).id,delta.id)
})
test('visits release for an actual departure, a new session, death, or a different system',()=>{
 const site=at('AsteroidClusterBase_Nyx_Social_Keeger_002'),n=proximity()
 const home=sample([base,site]),visit=t=>n.read(home,site,t)
 assert.ok(visit(0));assert.equal(visit(65000),undefined)
 n.read(sample([base],idle,{speed_m_s:60}),null,70000)
 n.read(sample([base],idle,{speed_m_s:63}),null,90999)
 assert.ok(visit(92000))
 n.read(sample([base],travel),null,94000);assert.ok(visit(95700))
 n.read(sample([base],idle,{game_events:['GAME_EVENT_ACTOR_DEAD']}),null,96000)
 assert.ok(visit(97000))
 n.read(sample([st]),null,99000);assert.ok(visit(100000))
 n.clear();assert.ok(visit(105000))
})
test('station ID equivalence is limited to known corresponding places',()=>{
 const pyl=at('PyroSolarSystem');
 for(const [site,root,alias] of [['GrimHEX',st,'Green Imperial Housing Exchange'],['RR_CRU_LEO',st,'赤天使空间站'],['RR_P6_LEO',pyl,'Ruin Station'],['RR_P2_L4',pyl,'Checkmate Station']]){
  const n=proximity(),p=at(site),f=sample([root,p])
  assert.ok(n.read(f,p,0))
  assert.equal(n.read(f,{id:'local_area',display_name:alias},67000),undefined,site)
 }
})

test('Daymar uses one Chinese name for arrivals, previews and mission parent cards',()=>{
 const {previewLocation}=require('../src/title-preview.cjs')
 const {translated}=require('../src/site-names.cjs')
 assert.equal(translated('Daymar','','代码尔'),'戴玛尔')
 for(const p of [at('Stanton2b'),...['Daymar','戴玛尔','代码尔'].map(display_name=>expanded({display_name}))]){
  assert.equal(entry(p).id,'Stanton2b')
  assert.equal(titleText(p,'zh').title,'戴玛尔')
  assert.equal(titleText(p,'both').subtitle,'戴玛尔')
  assert.equal(titleText(p,'en').title,'DAYMAR')
  assert.equal(titleText(p,'en').subtitle,'')
 }
 for(const name of ['Lamina OLP','Attritus PAF-I','Onyx Facility S2B1']){
  const card=previewLocation([name,'','stanton','Daymar'],'both',Date.UTC(2026,11,26))
  assert.equal(card.title,'DAYMAR')
  assert.equal(card.subtitle,'戴玛尔')
  assert.deepEqual(card.nextCard.trail,[{en:'Daymar',zh:'戴玛尔'}])
 }
})
