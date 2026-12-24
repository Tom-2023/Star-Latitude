'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {commandMap,commands}=require('../app/src/telemetry/commands.cjs')
const cms=require('../app/src/renderer/v5/countermeasures.js')
const listed=['v_weapon_countermeasure_decoy_launch','v_weapon_countermeasure_noise_launch']
const actions=new Set([...listed,'v_weapon_countermeasure_decoy_launch_panic'])
const frame=()=>({
 flags:{hasVehicle:true},ship:{className:'RSI_Polaris'},defense:{hull:94},quantum:{state:'IDLE'},
 context:{game:'IN_GAME',role:'PILOT',motion:'SEATED',menuOpen:false,lamps:{misl:'MINOR_FLASHING'}},
 weapons:{countermeasures:[{type:'DECOY',amount:3},{type:'DECOY',amount:4},{type:'NOISE',amount:1}]}
})
test('two independent counters, never launch-all, panic, unlisted or depleted actions',()=>{
 const m=frame()
 assert.equal(cms.remaining(m,'decoy'),7)
 assert.deepEqual(commandMap(m,actions),{decoy:listed[0],noise:listed[1]})
 assert.deepEqual(commandMap(m,new Set(['v_weapon_countermeasure_decoy_launch_panic'])),{})
 m.weapons.countermeasures[0].amount=null
 assert.deepEqual(commandMap(m,actions),{noise:listed[1]})
 m.weapons.countermeasures[2].amount=0
 assert.deepEqual(commandMap(m,actions),{})
 for(const mutate of [m=>m.flags.onFoot=true,m=>m.context.role='GUNNER',m=>m.context.menuOpen=true,m=>m.context.menuOpen=undefined,
   m=>m.context.lamps.misl='NOMINAL_ON',m=>m.defense.hull=9,m=>m.quantum.state='TRAVELING',m=>m.context.game='LOADING']){
  const x=frame();mutate(x);assert.deepEqual(commandMap(x,actions),{})
 }
})
test('countermeasure gestures are bound to a current warning and one current action token',async()=>{
 let ms=1000
 const calls=[],link={stream:true,actionMetadata:{},client:{
  listTriggerableActions(...args){args.at(-1)(null,{actions:[...actions].map(actionName=>({actionName}))})},
  triggerGameAction(body,...args){calls.push(body);args.at(-1)(null,{status:'TRIGGER_GAME_ACTION_STATUS_OK'})}
 }}
 const c=commands(()=>link,()=>ms)
 const m=frame();c.frame(m);await new Promise(r=>setImmediate(r));ms+=30;c.frame(m)
 const first=m.control.token
 assert.equal(await c.press('decoy',first),'OK')
 assert.equal(await c.press('noise',first),'RATE_LIMITED')
 ms+=500;m.context.lamps.misl='OFF';c.frame(m);assert.notEqual(await c.press('decoy',first),'OK')
 ms+=100;m.context.lamps.misl='MAJOR_ON';c.frame(m);assert.equal(await c.press('noise',first),'STALE')
 assert.equal(await c.press('noise',m.control.token),'OK')
 ms+=1800;assert.equal(await c.press('decoy',m.control.token),'STALE')
 assert.deepEqual(calls,listed.map(actionName=>({actionName})))
})
