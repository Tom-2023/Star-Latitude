'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {create,placeKeys}=require('../star-big-title-0.3.0/src/workshop-triggers.cjs')
const base=require('./community/example-story.json')
const story=(event,match='*',id='a')=>({...base,id:id.repeat(32),trigger:{event,match},sponsor:'https://space.bilibili.com/1',description:'keep local'})
function model(){
 return {source:'live',flags:{hasVehicle:true},context:{game:'IN_GAME',motion:'SEATED'},ship:{className:'RSI_Polaris',nameEn:'Polaris',nameZh:'北极星'},contract:null,defense:{hull:100},quantum:{state:'IDLE'}}
}
const here={id:'Stanton2_Orison',display_name:'Orison'}
function fixture(works){
 const active={items:works}
 let time=0
 const triggers=create({enabled:()=>active.items,clock:()=>time})
 const frame=(dt=0,m=model(),opts)=>{time+=dt;return triggers.frame(m,opts)}
 return {frame,active,triggers}
}
test('arrival: explicit approved local list, ID or bilingual exact match, no private fields',()=>{
 const keys=placeKeys(here)
 assert(keys.includes('orison'));assert(keys.includes('stanton2_orison'))
 const {frame,triggers}=fixture([story('arrival'),story('arrival',' ORISON ','b')])
 assert.equal(triggers.arrival(here),false)
 assert.equal(frame(),null)
 assert.equal(triggers.arrival(here),true)
 assert.equal(frame(1000),null)
 assert.equal(triggers.arrival(here),false)
 const event=frame(1400)
 assert.equal(event.work.id,'b'.repeat(32))
 assert.equal(event.reserved,'orison')
 assert.deepEqual(Object.keys(event.work).sort(),['schema','kind','id','title','author','theme','scenes'].sort())
 assert(!JSON.stringify(event).includes('keep local'))
 assert.equal(frame(500),null);assert.equal(triggers.arrival(here),false)
 for(const name of ['orison','Stanton2_Orison','奥里森']){
  const f=fixture([story('arrival',name)])
  f.frame();assert(f.triggers.arrival({...here,zh:'奥里森'},null));assert.equal(f.frame(2400).reserved,undefined)
 }
})
test('no initial seat, objective update, demo frame, partial match, unapproved or revoked work',()=>{
 for(const works of [[],[story('arrival','or')],[{...story('arrival'),kind:'sound'}],[{...story('arrival'),scenes:[{asset:'external'}]}]]){
  const f=fixture(works);f.frame();assert.equal(f.triggers.arrival(here),false)
 }
 const m=model();m.contract={id:'cache',title:'Loaded'}
 const f=fixture([story('contract'),story('boarding','*','c'),story('arrival','*','b')])
 for(let i=0;i<30;i++){m.contract.objective='Step '+i;assert.equal(f.frame(250,m),null)}
 assert(f.triggers.arrival(here))
 assert.equal(f.frame(1500,{...m,source:'demo'}),null)
 assert.equal(f.frame(1600,m),null)
 assert(f.triggers.arrival(here));f.active.items=[]
 assert.equal(f.frame(2500,m),null)
 f.active.items=[story('arrival')]
 assert.equal(f.frame(100,m),null)
 assert(f.triggers.arrival(here));assert.equal(f.frame(2400,m).op,'play')
 f.active.items=[]
 assert.deepEqual(f.frame(200,m),{op:'disable',ids:['a'.repeat(32)]})
})
test('boarding requires confirmed absence and stable seated state, changing roles cannot retrigger',()=>{
 const f=fixture([story('boarding','北极星')]),ship=model(),away={...model(),flags:{onFoot:true,hasVehicle:false},ship:null}
 f.frame(0,ship)
 f.frame(80,away);f.frame(100,ship);assert.equal(f.frame(1900,ship),null)
 f.frame(100,away);f.frame(1000,away);f.frame(80,ship);f.frame(400,ship)
 assert.equal(f.frame(1100,ship).event,'boarding')
 for(let i=0;i<12;i++){
  ship.context.role=i%2?'GUNNER':'PILOT';assert.equal(f.frame(610,ship),null)
 }
 assert.equal(f.frame(200,away).op,'stop')
})
test('distinct stable tracked contracts only, including different IDs with the same title',()=>{
 const f=fixture([story('contract')]),m=model()
 m.contract={title:'Supply'};f.frame(0,m);m.contract.id='first'
 for(let i=0;i<6;i++)assert.equal(f.frame(500,m),null)
 m.contract={id:'second',title:'Supply'}
 f.frame(200,m);f.frame(920,m)
 assert.equal(f.frame(900,m).event,'contract')
 m.contract={id:'first',title:'Supply'}
 for(let i=0;i<10;i++)assert.equal(f.frame(500,m),null)
 m.contract={id:'finished',title:'Completed',total:2,completed:2}
 for(let i=0;i<8;i++)assert.equal(f.frame(500,m),null)
})
test('interrupt, hidden display, loss of link and threats drop pending work instead of resuming',()=>{
 for(const which of ['menu','danger','hidden','stock','stale','missile','travel','hull','reset']){
  const f=fixture([story('arrival')]),m=model()
  f.frame(0,m);f.triggers.arrival(here)
  if(which==='reset')f.triggers.reset()
  if(which==='stock')f.triggers.priority()
  if(which==='menu')m.context.menuOpen=true
  if(which==='missile')m.context.lamps={misl:'MAJOR_FLASHING'}
  if(which==='travel')m.quantum.state='TRAVELING'
  if(which==='hull')m.defense.hull=8
  assert.equal(f.frame(which==='stale'?4000:2400,m,{visible:which!=='hidden',danger:which==='danger'}),null)
  assert.equal(f.frame(700),null)
 }
})

test('switching contracts during the pre-roll cannot launch a different ID with the same title',()=>{
 const f=fixture([story('contract','listed')]),m=model()
 f.frame(0,m)
 m.contract={id:'listed',title:'Hauling'}
 f.frame(100,m);f.frame(1000,m)
 m.contract={id:'unlisted',title:'Hauling'}
 for(let i=0;i<8;i++)assert.equal(f.frame(550,m),null)
})
test('specific arrival wins against simultaneous boarding and tracked contract and cancels on travel',()=>{
 const f=fixture([story('boarding'),story('contract','*','c'),story('arrival','*','d'),story('arrival','orison','e')])
 const m=model(),away={...model(),context:{game:'IN_GAME',motion:'ON_FOOT'},flags:{hasVehicle:true}}
 f.frame(0,away);f.frame(750,away)
 m.contract={id:'supply'}
 f.frame(100,m);f.frame(940,m)
 assert(f.triggers.arrival(here,null))
 assert.equal(f.frame(1100,m),null)
 assert.equal(f.frame(1300,m).work.id,'e'.repeat(32))
 m.quantum.state='TRAVELING';assert.deepEqual(f.frame(10,m),{op:'stop'})
})
