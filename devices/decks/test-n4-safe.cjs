'use strict'
// Only synthetic telemetry, a disposable loopback port and a fake gRPC client.
// Never connect to a running companion, invoke hardware or forward a keystroke.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {randomUUID}=require('node:crypto')
const {n4,desk}=require('./test-desk.cjs')
const model=require('../../star-big-title-0.3.0/src/deck-model.js')
const {createDeckControl}=require('../../MERIDIAN-1.2/app/src/deck-control.cjs')
const {commands,forDeck}=require('../../MERIDIAN-1.2/app/src/telemetry/commands.cjs')
const seatActions={
  portlock:'v_toggle_all_portlocks',exitseat:'v_emergency_exit',eject:'v_eject',
  turret1:'v_enter_remote_turret_1',fclight:'v_light_amplification_toggle',
  transform:'v_transform_cycle',fcgimbal:'v_weapon_gimbals_state_toggle',fcstagger:'v_weapon_staggered_fire_toggle'
}
const ordinary={
  'lock.toggle':'v_toggle_all_doorlocks','tool.dock':'v_toggle_docking_request','tool.cargo':'v_atc_loading_area_request',
  'vtol.toggle':'v_vtol_toggle','atc.request':'v_atc_request','tool.doortoggle':'v_toggle_all_doors',
  'coupled.toggle':'v_ifcs_vector_decoupling_toggle','tool.shield':'v_power_toggle_shields',
  'tool.engine':'v_power_toggle_thrusters','tool.weapon':'v_power_toggle_weapons','tool.ready':'v_flightready',
  'gear.toggle':'v_toggle_landing_system','tool.mode':'v_master_mode_cycle'
}
const available=Object.values({...seatActions,...ordinary})
async function rig(offered=available){
  const log=[]
  let clock=10000,current,status='OK'
  const link={stream:true,actionMetadata:{},client:{
    listTriggerableActions(req,md,opts,reply){
      reply(null,{actions:offered.map(x=>typeof x==='string'?{actionName:x}:x)})
    },
    triggerGameAction(req,md,opts,reply){
      log.push(req.actionName);reply(null,{status:'TRIGGER_GAME_ACTION_STATUS_'+status})
    }
  }}
  const api=commands(()=>link,()=>clock)
  function sample(modify,step=400){
    clock+=step
    current={
      timestamp:clock,source:'live',ship:{className:'DRAK_Ironclad',role:'Freight'},
      context:{game:'IN_GAME',menuOpen:false,role:'PILOT',motion:'SEATED',op:'FLIGHT',
        turret:false,seatName:'pilot',kind:'SPACESHIP',landedKnown:true,transformation:'RETRACTED',
        gear:'RETRACTED',vtol:'RETRACTED',door:'CLOSED',doorLock:'UNLOCKED',
        power:{main:true,engine:true,weapon:true,shield:true}},
      flags:{onFoot:false,hasVehicle:true,landed:false},flight:{masterMode:'SCM',ifcs:{coupled:true,canCouple:true}},
      quantum:{state:'IDLE'},defense:{hull:100},weapons:{available:true}
    }
    modify?.(current)
    api.frame(current)
    return current
  }
  const deck=createDeckControl({read:()=>current,now:()=>clock,manual:(id,token,source)=>{
    assert.equal(source,'deck')
    return api.press(id,token)
  }})
  sample()
  await new Promise(resolve=>setImmediate(resolve))
  sample()
  return {api,deck,log,sample,stale:()=>clock+=1051,reply:s=>status=s,get current(){return current}}
}

test('N4 optional two-page flight preset resolves the exact advertised actions, one request each',async()=>{
  const ids=model.n4FlightProfile(n4).pages.flatMap(row=>row.keys)
  const extra=Object.entries(seatActions).map(([id,name])=>['tool.'+id,name])
  const expected=Object.fromEntries([...extra,...Object.entries(ordinary)])
  assert.deepEqual([...ids,'tool.mode'].sort(),Object.keys(expected).sort())
  assert.equal(model.actions.some(k=>/destruct/i.test(k)),false)
  for(const id of [...ids,'tool.mode']){
    const r=await rig()
    const m=r.sample(id==='tool.ready'?x=>x.context.power={main:false,engine:false,shield:false,weapon:false}:undefined)
    const a=r.deck.availableExtras(),b=r.deck.state()
    assert.equal((a.enabled[id]||b.enabled[id]),true,id)
    assert.ok(!m.control.keys.some(k=>['eject','exitseat','portlock','transform','turret1'].includes(k)||k.startsWith('deck:')))
    const before=r.log.length
    if(['tool.exitseat','tool.eject'].includes(id)){
      assert.equal(await r.deck.pressExtra(id),false)
      assert.equal(await r.deck.pressExtra(id,{}),false)
      assert.equal(await r.api.press(id.slice(5),m.control.token),'UNAVAILABLE')
      assert.equal(await r.api.press('deck:'+id.slice(5),m.control.token),'UNAVAILABLE')
      assert.equal(r.log.length,before)
      continue
    }
    const call=id.startsWith('tool.')?'pressExtra':'press'
    assert.equal(await r.deck[call](id),true,id)
    assert.deepEqual(r.log.slice(before),[expected[id]],id)
  }
})
test('Engine toggles keep the power latch through the next frame until the simulator confirms the result',async()=>{
  const r=await rig()
  assert.equal(await r.deck.pressExtra('tool.engine'),true)
  assert.equal(r.sample().control.powerPending,'engine')
  assert.equal(await r.deck.pressExtra('tool.weapon'),false)
  assert.ok(!r.deck.availableExtras().holdContext)
  assert.equal(r.sample(m=>m.context.power.engine=false).control.powerPending,undefined)
  assert.equal(await r.deck.pressExtra('tool.weapon'),true)
  assert.deepEqual(r.log,['v_power_toggle_thrusters','v_power_toggle_weapons'])
})
test('No simulation, missing capabilities, bad categories, turret, stale data, travel or unknown flight state',async()=>{
  for(const names of [[],[{actionName:'v_eject',category:'wrong'},{actionName:'v_emergency_exit',category:'wrong'}]]){
    const r=await rig(names)
    for(const id of model.physicalOnly){
      assert.ok(!r.deck.availableExtras().enabled[id])
      assert.equal(await r.deck.pressExtra(id,{}),false)
    }
    assert.deepEqual(r.log,[])
  }
  for(const mutate of [
    m=>m.source='demo',m=>m.source='replay',m=>m.context.menuOpen=true,m=>m.context.role='GUNNER',
    m=>m.context.motion='ON_FOOT',m=>m.context.kind='GROUND_VEHICLE',m=>m.context.op='TURRET',
    m=>m.context.turret=true,m=>m.quantum.state='TRAVELING',m=>m.context.game='IN_MENU'
  ]){
    const r=await rig(),old=r.deck.availableExtras().holdContext
    r.sample(mutate)
    for(const id of model.physicalOnly){
      assert.ok(!r.deck.availableExtras().enabled[id],String(mutate))
      assert.equal(await r.deck.pressExtra(id,old),false)
    }
    assert.deepEqual(r.log,[])
  }
  const r=await rig()
  for(const mutate of [m=>m.context.landedKnown=false,m=>m.flags.landed=undefined,m=>m.quantum.state='ALIGNING',m=>m.quantum.state=undefined]){
    r.sample(mutate)
    assert.ok(!r.deck.availableExtras().holdContext,String(mutate))
  }
  r.sample(x=>x.flags.landed=true)
  assert.equal(r.deck.availableExtras().enabled['tool.exitseat'],true)
  assert.ok(!r.deck.availableExtras().enabled['tool.eject'])
  for(const key of ['locked','powerPending']){
    r.sample().control[key]=true
    assert.ok(!r.deck.availableExtras().holdContext)
    assert.equal(await r.deck.pressExtra('tool.portlock'),false)
  }
  r.sample()
  r.stale()
  assert.equal(await r.deck.pressExtra('tool.transform'),false)
  assert.deepEqual(r.log,[])
})
test('Physical tickets are private, specific, single use and invalid across stale frames',async()=>{
  const r=await rig()
  const valid=r.deck.availableExtras().holdContext
  assert.ok(valid)
  const ticket=forDeck(r.current,'eject',valid)
  assert.equal(await r.api.press('eject',JSON.parse(JSON.stringify(ticket))),'UNAVAILABLE')
  assert.equal(await r.api.press('exitseat',ticket),'UNAVAILABLE')
  assert.equal(await r.api.press('eject',ticket),'UNAVAILABLE')
  const before=forDeck(r.current,'eject',valid)
  r.sample(undefined,1051)
  assert.equal(await r.api.press('eject',before),'UNAVAILABLE')
  assert.equal(await r.deck.pressExtra('tool.eject',valid),false)
  assert.deepEqual(r.log,[])
  const denied=forDeck(r.current,'eject',r.deck.availableExtras().holdContext)
  r.reply('FILTERED')
  assert.equal(await r.api.press('eject',denied),'FILTERED')
  r.sample()
  assert.equal(await r.api.press('eject',denied),'UNAVAILABLE')
  assert.deepEqual(r.log,['v_eject'])
})
test('Shape changes require a stable position and an exact matching SDK direction',async()=>{
  const r=await rig(['v_transform_deploy','v_transform_retract'])
  assert.equal(await r.deck.pressExtra('tool.transform'),true)
  for(const state of [undefined,'DEPLOYING','RETRACTING','UNKNOWN']){
    r.sample(m=>m.context.transformation=state)
    assert.equal(await r.deck.pressExtra('tool.transform'),false)
  }
  r.sample(m=>m.context.transformation='DEPLOYED')
  assert.equal(await r.deck.pressExtra('tool.transform'),true)
  assert.deepEqual(r.log,['v_transform_deploy','v_transform_retract'])
})

async function pair(t,r){
  const {instance}=desk({extra:r.deck})
  t.after(()=>instance.close())
  const join=await instance.run('pair')
  assert.ok(join.ok&&join.state.port>0&&join.state.port!==42887)
  let auth='',seq=0
  const post=async(route,data,token=auth)=>{
    const res=await fetch('http://127.0.0.1:'+join.state.port+'/v1/decks/'+route,{
      method:'POST',headers:{'Content-Type':'application/json','X-SL-Deck':'1',...token?{Authorization:'Bearer '+token}:{}},
      body:JSON.stringify({v:1,device:n4,...data})
    })
    const body=await res.json()
    assert.doesNotMatch(JSON.stringify(body),/holdContext|seatName|DRAK_Ironclad|v_emergency_exit|v_eject/)
    return body
  }
  const paired=await post('pair',{code:join.invite.code})
  assert.equal(paired.code,'paired')
  auth=paired.token
  const save=async profile=>assert.ok((await instance.run('save',{id:n4.id,profile,page:0})).ok)
  await save(model.n4FlightProfile(n4))
  const event=(phase,key='eject',extra={})=>({control:'key',id:randomUUID(),seq:++seq,
    index:key==='eject'?4:2,action:'tool.'+key,phase,at:Date.now(),...extra})
  const send=(...args)=>post('input',event(...args))
  return {instance,event,post,send,save}
}

test('Host clock, current session, page and key verify a deliberate release before either seat action',async t=>{
  const r=await rig()
  const {send,event,post,instance,save}=await pair(t,r)
  let stamp=1000
  const advance=ms=>{
    for(let remaining=ms;remaining>0;remaining-=400)r.sample(undefined,Math.min(400,remaining))
    stamp+=ms
  }
  // Monotonic time only. Device-supplied timestamps are never hold evidence.
  t.mock.method(performance,'now',()=>stamp)
  assert.equal((await post('input',event('hold'),'bad')).code,'expired')
  assert.equal((await send('press')).code,'hold_required')
  assert.equal((await send('hold','eject',{control:'dial'})).code,'invalid')
  assert.equal((await send('hold','eject',{at:Date.now()-2200})).code,'holding')
  advance(1799)
  assert.equal((await send('press')).code,'hold_short')
  advance(1000)
  assert.equal((await send('press')).code,'hold_required')
  assert.equal((await send('hold')).code,'holding')
  advance(5001)
  assert.equal((await send('press')).code,'hold_expired')
  assert.equal((await send('hold')).code,'holding')
  assert.equal((await send('cancel')).code,'canceled')
  advance(2000)
  assert.equal((await send('press')).code,'hold_required')
  assert.equal((await send('hold')).code,'holding')
  advance(2000)
  assert.equal((await send('press','exitseat')).code,'hold_required')
  assert.equal((await send('hold')).code,'holding')
  assert.ok((await instance.run('page',{id:n4.id,page:1})).ok)
  assert.ok((await instance.run('page',{id:n4.id,page:0})).ok)
  advance(2000)
  assert.equal((await send('press')).code,'hold_required')
  assert.equal((await send('hold')).code,'holding')
  r.sample(m=>m.flags.landed=true)
  advance(2000)
  assert.equal((await send('press')).code,'hold_required')
  assert.equal((await send('hold')).code,'holding')
  r.sample(m=>m.context.menuOpen=true)
  advance(2000)
  assert.equal((await send('press')).code,'hold_required')
  assert.equal((await send('hold')).code,'holding')
  advance(2000)
  await save(model.n4FlightProfile(n4))
  assert.equal((await send('press')).code,'hold_required')
  assert.deepEqual(r.log,[])
  for(const key of ['eject','exitseat']){
    const start=await send('hold',key)
    assert.equal(start.code,'holding')
    assert.ok(start.state)
    advance(1800)
    const release=event('press',key)
    assert.equal((await post('input',release)).code,'ok')
    assert.equal((await post('input',release)).code,'duplicate')
    assert.equal((await send('press',key)).code,'hold_required')
    if(key==='eject')await new Promise(resolve=>setTimeout(resolve,85))
  }
  assert.deepEqual(r.log,['v_eject','v_emergency_exit'])
  assert.equal((await send('hold')).code,'holding')
  assert.ok((await instance.run('revoke',{id:n4.id})).ok)
  assert.deepEqual(r.log,['v_eject','v_emergency_exit'])
})
