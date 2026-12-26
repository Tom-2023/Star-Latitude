// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const data=require('../app/src/renderer/v5/station-guide.js')
const {nets,resolve,route,locate}=require('../app/src/renderer/v5/ground-data.js')
const {starMap}=require('../app/src/telemetry/star-map.cjs')
test('stations: old Daymar spelling and stable id resolve to the same moon',()=>{
 const system={id:'StantonSolarSystem'}
 const here=starMap([system,{id:'Stanton2b'}])
 assert.equal(here.place,'Daymar')
 assert.equal(here.level,'moon')
 assert.equal(here.zh,'戴玛尔')
 for(const display_name of ['戴玛尔','代码尔','Daymar','Stanton2b']){
  assert.deepEqual(starMap([system,{display_name}]),here)
 }
})
test('stations: every authored service is reachable, in both directions',()=>{
 assert.ok(data.records.length>=48)
 for(const row of data.records){
  const {system,id,zh,en,key}=row
  assert.equal(resolve([id],system)?.id,key,id)
  assert.equal(resolve([en],system)?.id,key,en)
  assert.equal(resolve([zh],system)?.id,key,zh)
  const n=nets[key]
  for(let a=0;a<n.nodes.length;a++)for(let b=0;b<n.nodes.length;b++){
   if(a===b)continue;
   const p=route(n,a,b)
   assert.ok(p.length>0,key+'/'+a+'-'+b)
   assert.equal(p.at(-1).b,b)
   for(const step of p)assert.equal(step.guide?.length,4)
  }
 }
})
test('people, gateway and CZ names are not interchangeable',()=>{
 assert.equal(resolve(["Stanton Gateway"])?.station,undefined)
 assert.equal(resolve(["Stanton Gateway"],"nyx").station.id,'RR_JP_NyxCastra')
 assert.equal(resolve(["Stanton Gateway"],"pyro").station.id,'RR_JP_PyroStanton')
 assert.equal(resolve(['Nyx Jump Point'],'pyro'),undefined)
 assert.equal(resolve(['Checkmate'],'pyro').station?.id,'RR_P2_L4')
 assert.equal(resolve(['Checkmate','Contested Zone'],'pyro').id,'check')
 assert.equal(resolve(['RR_P6_LEO','ContestedZone_RR_P6_LEO'],'pyro').id,'ruin')
 assert.equal(resolve(['People’s Service Station Delta','Hangar 17'],'nyx').station?.tag,'ps')
 assert.equal(resolve(['NyxSolarSystem','Delamar','Levski'],'nyx').id,'levski')
 assert.equal(resolve(['People’s Service Station Delta'],'nyx').ops.includes('refine'),false)
 assert.equal(resolve(['PSS Delta'],'nyx').ops[locate(resolve(["People's Service Station Delta"],'nyx'),'Hangar 17')],'hangar')
 assert.equal(resolve(['PSS Delta'],'nyx').ops[locate(resolve(['PSS Delta'],'nyx'),'Hangar Lobby')],'hall')
 assert.equal(resolve(['PSS Delta'],'nyx').ops[locate(resolve(['PSS Delta'],'nyx'),'Hangar Elevator')],'lift')
})
test('transit receives an allowlisted station key for deeply nested actor locations',()=>{
 for(const row of data.records){
  const root=row.system[0].toUpperCase()+row.system.slice(1)+'SolarSystem'
  const m=starMap([{id:root},{id:row.id,displayName:row.en},{id:'actor_private',displayName:'Lobby'}])
  assert.equal(m.stationId,row.id)
 }
 const m=starMap([{id:'StantonSolarSystem'},{id:'nonstandardContainer',displayName:'Unverified'}])
 assert.ok(!m.stationId)
})