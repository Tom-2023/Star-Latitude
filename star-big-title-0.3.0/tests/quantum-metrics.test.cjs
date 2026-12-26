'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {trackRoute,quantumMeter}=require('../../MERIDIAN-1.2/app/src/telemetry/star-map.cjs')
const {gauges}=require('../../MERIDIAN-1.2/app/src/mobile-model.cjs')
function frame(time=0,remainingM=5e9,qf=67,dest='',state='TRAVELING',ship='MISC_Hull_C'){
 return {timestamp:time,ship:{className:ship},flags:{hasVehicle:true},location:{},resources:{qf},quantum:{dest,state,remainingM}}
}
function track(...args){const tracker=trackRoute();return args.map(x=>{const m=frame(...x);tracker.update(m,{},m.timestamp);return m.quantum})}
test('Unnamed jumps and unknown systems keep progress and real tank delta, without a drive guess',()=>{
 const data=track([0,5e9,67,'','ALIGNING'],[100,5e9],[1100,4e9,66],[2100,2e9,64],[3100,0,62],[3300,null,62,'','COOLDOWN'],[4500,null,62,'','IDLE'])
 assert.equal(data[2].leg.kmps,1e6)
 assert.equal(data[3].leg.spentPct,3)
 assert.equal(data[3].leg.projectedPct,5)
 assert.equal(data[4].travelProgress,1)
 assert.equal(data[5].lastLeg.completed,true)
 assert.equal(data[6].lastLeg.spentPct,5)
 assert.equal(data[6].lastLeg.drive,undefined)
})
test('Abort, mid-journey join, refuel and missing packets never claim a full leg',()=>{
 const data=track([0,1e9],[200,5e8,66],[400,null],[700,0,66,'','COOLDOWN'])
 assert.equal(data[2].leg.held,true)
 assert.equal(data[2].leg.partial,true)
 assert.equal(data[2].leg.projectedPct,undefined)
 assert.equal(data[3].lastLeg.progress,.5)
 assert.equal(data[3].lastLeg.completed,false)
 const reset=track([0,1e9],[200,5e8,66],[550,4e8,87])
 assert.equal(reset[2].leg.spentPct,undefined)
})
test('Destination, time and ship changes invalidate earlier samples',()=>{
 for(const args of [[2100,2e6,13,'B'],[550,2e6,13,'B'],[550,2e6,13,'A','TRAVELING','RSI_Polaris'], [400,1.1e9,13,'A'],[-300,4e6,13,'A']]){
  const data=track([0,1e9,15,'A'],[200,5e8,14,'A'],args)
  assert.equal(data[2].travelProgress,0)
  assert.equal(data[2].leg.spentPct,0)
 }
})
test('All percentages through 96–100% and the whitelisted phone projection agree',()=>{
 const meter=quantumMeter(),phone=gauges()
 for(let step=0;step<=1000;step++){
  const m=frame(100*step,5e9*(1-step/1000),50-step/500)
  meter.sample(m.quantum,m.resources.qf,m.timestamp);m.quantum.leg.unrelated='private'
  const q=phone(m).quantum
  assert.ok(Math.abs(q.travelProgress-step/1000)<1e-6)
  assert.equal(q.leg.unrelated,undefined)
  assert.equal(q.leg.progress,q.travelProgress)
 }
})
test('Missing fuel is unknown and stale receipts expire',()=>{
 const meter=quantumMeter(),q={state:'TRAVELING',remainingM:50000}
 meter.sample(q,null,0);assert.equal(q.leg.spentPct,undefined)
 meter.sample({state:'COOLDOWN'},null,100);const idle={state:'IDLE'}
 meter.sample(idle,50,7500);assert.equal(idle.lastLeg,undefined)
})
