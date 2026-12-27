'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const {AutoDirector}=require('../MERIDIAN-1.2/app/src/renderer/v5/director.js')
const {fixture}=require('./test-replay-platform.cjs')
const deck=(job='pilot',ship='RSI_Polaris')=>{
 const a=new AutoDirector()
 let seq=0
 const send=(t,x={},hull=ship)=>{
   const m=fixture();m.frameSeq=++seq;m.ship={className:hull,name:hull}
   m.context={...m.context,role:'CREW',op:'',...x}
   a.ingest(m,t)
   return a.home
 }
 const role=job==='gunner'?{role:'GUNNER',op:'TURRET'}:{role:'PILOT',op:'FLIGHT'}
 send(0,role);send(180,role);assert.equal(send(360,role),job)
 return send
}
for(const from of ['pilot','gunner']){
 for(const station of [{specialist:'captain'},{seatName:'Captain Chair'},{seatName:'Engine Room Console'},{specialist:'engineer'},{seatName:'Torpedo Operator'}]){
  test(from+' → '+JSON.stringify(station),()=>{
    const send=deck(from)
    assert.equal(send(400,station),from)
    assert.equal(send(699,station),from)
    assert.equal(send(700,station),'crew')
    assert.equal(send(750,{motion:'ON_FOOT'}),'crew')
    assert.equal(send(1050,{motion:'ON_FOOT'}),'foot')
  })
 }
 test(from+' → ambiguous reports keep 1.32s hold',()=>{
  for(const station of [{},{seatName:'Passenger One'},{seatName:'Crew Seat'},{seatName:'Torpedo Operator'}]){
   const send=deck(from,'GAMA_Railen')
   for(const t of [400,700,1010,1370,1719])assert.equal(send(t,station),from)
   assert.equal(send(1720,station),'crew')
  }
 })
 test(from+' → transient seat, different job, different ship',()=>{
   const send=deck(from)
   const x={seatName:'Captain Chair'}
   assert.equal(send(400,x),from)
   assert.equal(send(699,{}),from)
   assert.equal(send(760,x),from)
   assert.equal(send(1030,{specialist:'engineer'}),from)
   assert.equal(send(1180,x,'GAMA_Railen'),from)
   assert.equal(send(1300,x,'RSI_Polaris'),from)
   assert.equal(send(1599,x,'RSI_Polaris'),from)
   assert.equal(send(1600,x,'RSI_Polaris'),'crew')
 })
}
