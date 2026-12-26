// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const base='../app/src/'
const {serviceNavigation:find}=require(base+'telemetry/service-navigation.cjs')
const {shipProfile}=require(base+'telemetry/ship-profile.cjs')
const {starMap}=require(base+'telemetry/star-map.cjs')
const {records,fold}=require(base+'renderer/v5/station-guide.js')
const {stations}=require(base+'telemetry/service-catalog.cjs')
const roster=require(base+'renderer/v5/flight-roster.js')
const small=shipProfile({name:'Aurora Mk II'}),large=shipProfile({name:'Polaris'})
const qt=(dest,remainingM=55000)=>({state:'TRAVELING',dest,remainingM})
test('Every registered ship keeps its manufacturer, model and pad or size after catalogue reduction',()=>{
 const ships=roster.filter(s=>s.kind==='ship')
 assert(ships.length>=256)
 for(const h of ships){
  const alt=h.classLabel
  if(alt){
   const other=shipProfile({name:h.name,className:alt.cls})
   assert.equal(other.nameEn,alt.name)
   assert.equal(other.nameZh,alt.zh)
   assert.equal(other.makerKey,h.code)
   assert(other.padType||other.size,alt.cls)
  }
  const primary=h.classes?.find(cls=>!alt||cls.toLowerCase()!==alt.cls.toLowerCase())
  const row=shipProfile({name:h.name,className:primary})
  assert.equal(row.nameEn,h.name)
  assert.equal(row.makerKey,h.code)
  assert(row.manufacturer,h.id)
  assert(row.padType||row.size,h.id)
 }
 assert.equal(large.padType,'XL')
 assert.equal(shipProfile({name:'Command Module'}).padType,'XS')
 assert.equal(shipProfile({name:'M60'}).padType,'Tiny')
 assert.equal(shipProfile({className:'RSI_Galaxy_Medical',name:'Galaxy'}).makerKey,'rsi')
})
test('Repair lookup preserves all 52 port records, including station IDs behind child rooms',()=>{
 assert.equal(stations.length,52)
 for(const r of stations){
  const sys=fold(r.system)
  const map={system:sys,place:r.name}
  const ship=r.docking?large:small
  const nav=find(ship,map,qt(r.name))
  assert.equal(nav?.name,r.name,r.name)
  assert.equal(nav.nameZh.length>0,true,r.name)
  assert.equal(nav.distanceM,55000)
  assert.equal(nav.quality,'quantum')
  assert.equal(find(ship,map,qt(r.name,-1)).distanceM,null)
 }
 let checks=0
 for(const rec of records){
  const sys=rec.system
  // No confirmed repair record for one Pyro gateway. Do not attach another system's service.
  const map=starMap([{displayName:sys},{id:rec.id},{displayName:'Hangar Lobby'}])
  const nav=find(small,map),known=stations.find(x=>fold(x.system)===sys&&rec.match.includes(fold(x.name)))
  if(!known)continue
  assert.equal(nav?.name,known.name,rec.id)
  assert.equal(nav.nameZh,rec.zh,rec.id)
  assert.equal(nav.quality,'onsite')
  assert.equal(find(small,map,qt(rec.zh))?.name,known.name,rec.id)
  checks++
 }
 assert.equal(checks,47)
})
test('Repair search respects docking ability, size uncertainty and the active leg',()=>{
 const arc={system:'stanton',body:'ArcCorp',place:'Area18'}
 const ps={system:'nyx',place:'PSS Delta'}
 const map={system:'pyro',place:'Orbituary',body:'Bloom'}
 assert.equal(find(small,ps).checkPad,true)
 assert.equal(find(large,ps).berth,'dock')
 assert.equal(find(large,{system:'nyx'},qt('Stanton Gateway')).name,'Stanton Gateway (Nyx)')
 assert.equal(find(large,map,qt('Stanton Gateway')).name,'Stanton Gateway (Pyro)')
 assert.equal(find(small,map,qt('Checkmate')).name,'Checkmate Station')
 assert.equal(find(small,arc,qt('赤天使空间站')).name,'Seraphim Station')
 assert.equal(find(large,arc,qt('赤天使空间站')).berth,'dock')
 assert.equal(find(large,arc,qt('Pyro Gateway')).name,'Pyro Gateway (Stanton)')
 assert.equal(find(large,arc,qt('Grim HEX')).berth,'XL')
 assert.equal(find(large,arc,qt('Area18')).berth,'XL')
 const reclaim=shipProfile({name:'Reclaimer'})
 assert.notEqual(find(reclaim,ps)?.berth,'dock')
 assert.notEqual(find(reclaim,arc,qt('Baijini Point'))?.berth,'dock')
 assert.equal(find(small,arc,qt('??')),null)
 assert.equal(find(small,arc,qt('')),null)
 assert.equal(find(large,{system:'nyx',body:'',place:'Hangar'}),null)
 assert.equal(find({},ps),null)
 assert.equal(find(small,null),null)
})
