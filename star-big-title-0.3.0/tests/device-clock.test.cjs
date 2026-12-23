'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {previewLocation,createPreview}=require('../src/title-preview.cjs')
const {locationContext}=require('../src/location-context.cjs')
const catalog=require('../src/data/sites-5.json').names
const at=new Date(2026,11,23,17,42,0).getTime()
const show=label=>{
 const row=label==='Offline clock test'? [label,'','nyx','Nyx I','surface','Outpost'] :
  catalog.find(row=>row[0]===label)
 assert.ok(row,label)
 return previewLocation(row,'both',at)
}
test('location titles use an explicitly labelled computer clock when the station has no solar data',()=>{
 const data=show('CRU-L5 Beautiful Glen Station')
 assert.equal(data.timeBasis,'deviceLocal')
 assert.equal(data.timeLabel,'本机时间')
 assert.equal(data.time,'17:42')
 const early=locationContext({id:'NoClockLocation'},null,new Date(2026,11,23,3,4).getTime())
 assert.equal(early.time,'03:04')
 assert.equal(early.timeBasis,'deviceLocal')
})
test('local solar, reference solar, gate and mission timestamps retain their own basis',()=>{
 for(const [label,basis] of [['Orison','local'],['Offline clock test','reference'],['QV Breaker Station','deviceUTC']]){
  const data=show(label)
  assert.equal(data.timeBasis,basis,label)
  assert.match(data.time,/^\d\d:\d\d$/)
 }
 const g=createPreview(()=>null,()=>.13,()=>at)('gate','both')
 assert.equal(g.timeBasis,'deviceUTC')
})
