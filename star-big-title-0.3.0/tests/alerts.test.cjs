'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const policy=require('../src/alert-policy.cjs')
const all=Object.fromEntries(policy.order.map(k=>[k,k==='missile'?'phone':'computer']))
const on='ANNUNCIATOR_STATE_MAJOR_FLASHING'
function session(){
 const state={className:'DRAK_Test',type:'VEHICLE_TYPE_SPACESHIP',annunciators:{},flight:{state:{isLanded:false},instruments:{}}}
 const x={locomotion:'ACTOR_LOCOMOTION_STATE_SEATED'}
 const raw={vehicle:{state},actor:{state:x},game:{state:'GAME_STATE_IN_GAME'},header:{}}
 const policyState=policy.detector()
 let seq=9800000000000000001n
 const next=(ms,settings=all,n=seq++)=>{
  raw.header.sequence=n.toString()
  return policyState.tick(raw,settings,ms)
 }
 return {state,x,raw,next,policyState}
}
test('five routes default off, validate and reject unknown output',()=>{
 assert.deepEqual(Object.values(policy.blank()),Array(5).fill('off'))
 assert.ok(policy.valid(all))
 for(const v of [null,[],{}, {...all,system:'both'}, {...all,anything:'phone'}])assert.ok(!policy.valid(v))
 const safe=policy.sanitize({eject:'music',missile:'phone'})
 assert.equal(safe.eject,'off');assert.equal(safe.missile,'phone')
})
test('one transition, one device, no repeats on stalled, reordered or aliased frames',()=>{
 const {state,x,next}=session()
 state.annunciators.misl=on
 assert.deepEqual(next(10),{key:'missile',output:'phone'})
 for(let n=20;n<2998;n+=36)assert.equal(next(n),undefined)
 state.annunciators.misl='ANNUNCIATOR_STATE_OFF'
 assert.equal(next(8000,all,9800000000000000002n),undefined)
 x.seatName='remote B'
 state.annunciators.misl='ANNUNCIATOR_STATE_MINOR_ON'
 assert.equal(next(12000),undefined)
 state.annunciators.misl='ANNUNCIATOR_STATE_OFF';next(12061)
 state.annunciators.misl=on
 assert.deepEqual(next(12113),{key:'missile',output:'phone'})
})
test('output changes mid-alert cannot replay the alert, including the initial off state',()=>{
 for(const route of ['computer','phone','off']){
  const {state,next}=session()
  state.annunciators.misl=on
  assert.equal(next(0,{...all,missile:route})?.output,route==='off'?undefined:route)
  assert.equal(next(10,all),undefined)
  assert.equal(next(5000,{...all,missile:'computer'}),undefined)
 }
})
test('ejection wins a simultaneous alert, uses hysteresis and preempts a missile',()=>{
 const {state,next}=session()
 Object.assign(state.annunciators,{misl:on,wpn:on,prox:on});state.health=.09
 assert.deepEqual(next(10),{key:'eject',output:'computer'})
 for(const [i,v]of [.112,.10,.0999,.082,.03].entries()){state.health=v;assert.equal(next(1400*i+20),undefined)}
 state.health=.16;state.annunciators={};next(6300);
 state.annunciators.misl=on;assert.equal(next(6400).key,'missile')
 state.health=.04;assert.equal(next(6450).key,'eject')
})
test('terrain advisory requires continuous valid descent, airborne, positive height and altitude source',()=>{
 const {state,next}=session(),f=state.flight,i=f.instruments
 Object.assign(i,{radarAltitude:81,verticalSpeedIndicator:-15})
 next(0);assert.equal(next(450),undefined)
 i.altitude=123;f.state.isLanded=true;next(490);assert.equal(next(650),undefined)
 f.state.isLanded=false;i.radarAltitude=0;next(700);assert.equal(next(900),undefined)
 i.radarAltitude=40;i.verticalSpeedIndicator=-4;next(999);assert.equal(next(1250),undefined)
 i.verticalSpeedIndicator=-12;next(1300);assert.equal(next(1419),undefined)
 assert.equal(next(1420).key,'terrain')
 i.radarAltitude=146;next(1480);i.radarAltitude=25;assert.equal(next(1600),undefined)
})
test('proximity, serious faults only, no warning on foot or at the menu',()=>{
 const {state,next,x,raw}=session()
 state.annunciators.wpn='ANNUNCIATOR_STATE_MINOR_ON';assert.equal(next(0),undefined)
 state.annunciators.prox=on;assert.equal(next(300).key,'proximity')
 state.annunciators={cool:on};assert.equal(next(2000).key,'system')
 state.health=0;x.locomotion='ACTOR_LOCOMOTION_STATE_ON_FOOT';assert.equal(next(4000),undefined)
 x.locomotion='ACTOR_LOCOMOTION_STATE_SEATED';raw.game.menuOpen=true;assert.equal(next(6000),undefined)
 raw.game.menuOpen=false;raw.game.state='GAME_STATE_LOADING';assert.equal(next(7000),undefined)
})
test('title B and C waveform lengths keep pace with both entrance speeds',()=>{
 for(const stem of ['cinematic','tactical'])for(const speed of ['short','long']){
  const w=require('fs').readFileSync(require('path').join(__dirname,'../src',stem+'-03-'+speed+'.wav'))
  assert.equal(w.toString('ascii',0,4),'RIFF')
  assert.equal(w.readUInt32LE(24),48000);assert.equal(w.readUInt16LE(22),1)
  const offset=w.indexOf('data')+8
  assert.equal((w.length-offset)/96000,speed==='short'?1.84:3.34)
 }
})
