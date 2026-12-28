'use strict'
// Isolated desktop receiver and real plugin controller. Only simulated vendor
// events reach a loopback port. No installed profiles, USB access or game.
const test=require('node:test')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const {setTimeout:wait}=require('node:timers/promises')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {Controller,hardware}=require('./adapter.cjs')
const {desk,clientFor}=require('./test-desk.cjs')
const {defaultProfile}=require('../../star-big-title-0.3.0/src/deck-model.js')
const fixture=async (t,{strip=false,plain=false}={})=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sl-pages-sandbox-'))
 const d=desk({dir}),pair=await d.instance.run('pair'),sent=[]
 const name=plain?'MiraBox 293S':'MiraBox N4 Pro',family='streamdock',device='sim-vendor-test'
 const info={name,type:24,size:{columns:5,rows:strip||plain?3:2}}
 const control=new Controller({family,send:e=>sent.push(e),artwork:(id)=>'mock:'+id,client:dev=>clientFor(dev,pair.state.port)})
 t.after(async()=>{control.close();await d.instance.close();fs.rmSync(dir,{recursive:true,force:true})})
 const session=control.register(device,info)
 const client=session.client,id=client.device.id
 const packet=(kind,n,event,group='a',extra={})=>({
  event,device,context:group+'-'+kind+'-'+n,action:hardware(family)+'.'+kind,
  payload:{controller:kind==='key'?'Keypad':'Knob',width:176,height:112,
   coordinates:{column:kind==='key'?n%5:n,row:kind==='key'?
     (plain?Math.floor(n/5):1-Math.floor(n/5)+Number(strip)):0},...extra}
 })
 const presence=async(group,event)=>{
  for(const kind of ['key','dial'])for(let i=0;i<(kind==='key'?client.device.rows*5:client.device.dials);++i)
   await control.event(packet(kind,i,event,group))
 }
 const refresh=async()=>{
  const done=once(client,'display',{signal:AbortSignal.timeout(1800)})
  control.refresh()
  await done
  assert.equal(client.status,'connected')
 }
 const key=async(index,group='a')=>{
  await wait(92)
  await control.event(packet('key',index,'keyDown',group))
  await control.event(packet('key',index,'keyUp',group))
 }
 const turn=async(index,ticks)=>{await wait(92);await control.event(packet('dial',index,'dialRotate','a',{ticks}))}
 const host=async(cmd,data={})=>{
  const reply=await d.instance.run(cmd,{id,...data})
  assert.equal(reply.ok,true,cmd+': '+reply.reason)
  return reply.state.devices.find(row=>row.id===id)
 }
 const image=context=>sent.findLast(e=>e.context===context&&e.event==='setImage')?.payload.image
 await presence('a','willAppear')
 assert.equal(await client.pair(pair.invite.code),true)
 const profile=defaultProfile(client.device)
 profile.pages=profile.pages.slice(0,3)
 const actions=['panel.cruise','panel.combat','panel.quantum']
 for(const [i,row] of profile.pages.entries()){
  row.keys[0]=actions[i]
  row.keys[1]='none'
  if(!plain)row.knobs[3].press='panel.cargo'
 }
 await host('save',{profile})
 await refresh()
 const stored=()=>fs.readFileSync(path.join(dir,'deck-layouts-v1.json'),'utf8')
 const before=stored()
 assert.deepEqual(JSON.parse(before).layouts[0].profile,profile)
 const check=async(page,group='a')=>{
  const row=await host('read')
  assert.equal(row.page,page)
  assert.equal(client.state.page,page)
  assert.equal(client.state.keys[0].action,actions[page])
  assert.equal(client.state.keys[1].action,'none')
  assert.equal(image(group+'-key-0'),'mock:'+actions[page])
  assert.equal(stored(),before)
  assert.deepEqual(row.profile,profile)
  if(!plain){
   assert.equal(client.state.strip.group,-1)
   assert.equal(client.state.knobs[3].press,'panel.cargo')
   await wait(145)
   assert.ok(decodeURIComponent(image(group+'-dial-3')).includes('0'+(page+1)+' / 03'))
  }
 }
 return {d,client,control,host,profile,key,turn,packet,presence,refresh,check,image}
}

for(const setup of [{},{strip:true},{plain:true}]){
 test('custom pages: desktop selection, bottom keys and right dial '+(setup.plain?'293S':setup.strip?'N4 Pro + touch row':'N4 Pro'),async t=>{
  const {d,host,refresh,key,turn,check}=await fixture(t,setup)
  await check(0)
  await host('page',{page:2})
  await refresh()
  await check(2)
  await key(setup.plain?14:9);await check(0)
  await key(setup.plain?10:5);await check(2)
  if(!setup.plain){
   await turn(3,-1);await check(1)
   await turn(3,1);await check(2)
  }
  assert.deepEqual(d.log,[])
  await key(0)
  assert.deepEqual(d.log,[['desktopPage','quantum']])
  d.setDisplay({right:false,units:['phone'],link:'connected'})
  await key(0)
  assert.deepEqual(d.log.at(-1),['phonePage','quantum'])
  if(!setup.plain){
   await turn(1,1)
   assert.deepEqual(d.log.at(-1),['phonePage','combat'])
  }
  await check(2)
 })
}

test('reopening a vendor page refreshes its slots while the hidden page cannot dispatch',async t=>{
 const {d,host,client,key,presence,check}=await fixture(t)
 await presence('a','willDisappear')
 await host('page',{page:1})
 await key(0)
 assert.deepEqual(d.log,[])
 const done=once(client,'display',{signal:AbortSignal.timeout(1800)})
 await presence('b','willAppear')
 await done
 await check(1,'b')
 await key(0)
 assert.deepEqual(d.log,[])
 await key(0,'b')
 assert.deepEqual(d.log,[['desktopPage','combat']])
})

test('desktop changes between plugin polls reject inputs for stale bindings',async t=>{
 const {d,host,client,key,refresh,check}=await fixture(t)
 await host('page',{page:1})
 assert.equal(client.state.page,0)
 await key(0)
 assert.deepEqual(d.log,[])
 // Stream Dock rejected the old key. Only the new snapshot may arrive,
 // and the new assignment still requires a separate physical press.
 assert.equal(client.ready,true)
 await check(1)
 await key(0)
 assert.deepEqual(d.log,[['desktopPage','combat']])
})

test('pin changes on either panel repaint the selected indicator and leave manual layouts alone',async t=>{
 const {d,client,check,refresh}=await fixture(t)
 const cases=[
  [true,['phone'],'cruise','combat',true],
  [false,['desktop','phone'],'combat','cruise',false],
  [false,['phone'],'combat','cruise',true],
  [true,[],'auto','cruise',false]
 ]
 for(const [right,units,desktopPage,phonePage,active] of cases){
  d.setDisplay({right,units,link:'connected'})
  Object.assign(d.state,{desktopPage,phonePage})
  await refresh()
  await check(0)
  assert.equal(client.state.keys[0].active,active)
  assert.equal(client.state.strip.view,right||units.includes('desktop')?desktopPage:phonePage)
 }
 assert.deepEqual(d.log,[])
})

test('new vendor page with persistent dial slots gets fresh controls after polling',async t=>{
 const {control,host,client,packet,refresh,image,d}=await fixture(t)
 await host('page',{page:2})
 // Some vendor pages keep the strip or global buttons. There is no host page
 // number in these events; only the visible contexts belong to the plugin.
 for(let n=0;n<10;n++)await control.event(packet('key',n,'willDisappear'))
 for(let n=0;n<10;n++)await control.event(packet('key',n,'willAppear','b'))
 await refresh()
 assert.equal(client.state.page,2)
 assert.equal(image('b-key-0'),'mock:panel.quantum')
 assert.deepEqual(d.log,[])
})

const {createDeckControl}=require('../../MERIDIAN-1.2/app/src/deck-control.cjs')
const {normalizeProfile,migrateProfile,deckModel,locked,followModes}=require('../../star-big-title-0.3.0/src/deck-model.js')
const {sample,n4}=require('./test-desk.cjs')
const telemetry=(op='FLIGHT',ctx={},flags={})=>{
 const m=sample()
 return {...m,source:'live',context:{...m.context,op,...ctx},flags:{...m.flags,...flags}}
}
const state=m=>createDeckControl({read:()=>m,manual:()=>assert.fail('unexpected control')}).state()

test('only confirmed live positions and operator modes can select pages',()=>{
 const seen=new Set()
 for(const [row,target] of [
  [telemetry('MINING',{role:'CREW'}),'mining'],[telemetry('SALVAGE'),'salvage'],[telemetry('SCANNING'),'scan'],
  [telemetry('QUANTUM_NAVIGATION'),'quantum'],[{...telemetry(),quantum:{state:'TRAVELING'}},'quantum'],
  [telemetry('MISSILE'),'combat'],[telemetry('COMBAT'),'combat'],
  [telemetry('FLIGHT',{landedKnown:true},{landed:true}),'landing'],[telemetry('FLIGHT'),'flight'],
  [telemetry('TURRET',{role:'GUNNER'}),'crew'],[telemetry('FLIGHT',{role:'CREW'}),'crew'],
  [telemetry('INACTIVE',{motion:'EVA'},{hasVehicle:false}),'foot'],
  [telemetry('INACTIVE',{motion:'ON_FOOT'},{hasVehicle:false}),'foot'],
  [telemetry('INACTIVE',{game:'FRONT_END',motion:'UNSPECIFIED'},{hasVehicle:false}),'idle']
 ]){assert.equal(state(row).follow,target);seen.add(target)}
 assert.deepEqual([...seen].sort(),[...followModes].sort())
 const modes=state({...telemetry('SCANNING'),weapons:{available:true,staggeredFire:false,gimbalsLocked:true}})
 assert.equal(modes.status['tool.fcstagger'],'off')
 assert.equal(modes.status['tool.fcgimbal'],'on')
 assert.equal(modes.status['tool.scan'],'on')
 for(const m of [null,telemetry('UNSPECIFIED'),telemetry('INACTIVE',{game:'LOADING'}),
  telemetry('FLIGHT',{menuOpen:true}),telemetry('FLIGHT',{role:'UNSPECIFIED'}),
  telemetry('FLIGHT',{kind:'GROUND'}),{...telemetry(),source:'demo'},{...telemetry(),source:'replay'},
  {...telemetry(),timestamp:Date.now()-2000}])assert.equal(state(m).follow,undefined)
})

test('automatic page entry is opt-in, once per state, manual changes win, no automatic input',async t=>{
 const {d,host,profile,refresh,client,key,turn}=await fixture(t)
 profile.pages[0].follow='foot';profile.pages[1].follow='flight';profile.pages[2].follow='combat'
 d.update(telemetry())
 assert.equal((await host('save',{profile})).page,1)
 await refresh()
 assert.equal(client.state.page,1)
 assert.deepEqual(d.log,[])
 const file=path.join(d.dir,'deck-layouts-v1.json')
 const before=fs.readFileSync(file,'utf8')
 assert.deepEqual(JSON.parse(before).layouts[0].profile,profile)
 await turn(3,-1)
 await refresh();assert.equal(client.state.page,0)
 d.update(null);await refresh();d.update(telemetry());await refresh()
 assert.equal(client.state.page,0)
 d.setDisplay({right:true,units:[],link:'offline'});d.update(telemetry('COMBAT'));await refresh()
 assert.equal(client.state.page,0)
 d.setDisplay({right:true,units:[],link:'connected'});d.update(telemetry('COMBAT'))
 await key(0) // Still showing cruise on the plugin. Do not run the new key.
 assert.deepEqual(d.log,[])
 await refresh();assert.equal(client.state.page,2)
 await host('page',{page:1});await refresh()
 assert.equal(client.state.page,1)
 d.update(telemetry('SCANNING'));await refresh()
 assert.equal(client.state.page,1)
 d.update(telemetry('COMBAT'));await refresh()
 assert.equal(client.state.page,2)
 d.update(telemetry('INACTIVE',{motion:'ON_FOOT'},{hasVehicle:false}));await refresh()
 assert.equal(client.state.page,0)
 assert.deepEqual(d.log,[])
 assert.equal(fs.readFileSync(file,'utf8'),before)
 d.update(telemetry('COMBAT'))
 const saved=await host('save',{profile,page:1})
 assert.equal(saved.page,1)
 await refresh()
 assert.equal(client.state.page,1)
})

test('N4 optional dial-only pages preserve both lower corner bindings after migration, edits and reads',async t=>{
 const {d,host,profile,refresh,client,key,turn}=await fixture(t)
 profile.dialOnly=true
 for(const row of profile.pages){row.keys[5]='panel.cruise';row.keys[9]='panel.quantum'}
 profile.pages[0].follow='mining';profile.pages[1].follow='mining';profile.pages[2].follow='bad'
 const cleaned=normalizeProfile(n4,profile)
 assert.equal(cleaned.pages[1].follow,undefined)
 assert.equal(cleaned.pages[2].follow,undefined)
 assert.equal(cleaned.pages[0].follow,'mining')
 assert.equal(locked(deckModel(n4,'auto',true),'key',5),'')
 assert.equal(locked(deckModel(n4,'auto',true),'dial',3,'turn'),'page.turn')
 assert.equal(normalizeProfile({...n4,family:'streamdeck'},profile).dialOnly,undefined)
 assert.deepEqual(migrateProfile(n4,cleaned),cleaned)
 const saved=await host('save',{profile})
 assert.deepEqual(saved.profile,cleaned)
 await refresh()
 await key(5);await key(9);await turn(3,1)
 assert.equal(client.state.page,1)
 assert.deepEqual(d.log,[['desktopPage','cruise'],['desktopPage','quantum']])
 const copy=JSON.parse(fs.readFileSync(path.join(d.dir,'deck-layouts-v1.json'),'utf8')).layouts[0]
 assert.deepEqual(migrateProfile(copy,copy.profile),cleaned)
})

test('status is measured, not guessed from commands, including true intermediate states',async t=>{
 const {d,client,host,profile,refresh}=await fixture(t)
 const row=profile.pages[0]
 const keys=['gear.toggle','engine.on','power.off','shield.on','weapon.on','page.prev','tool.gear','tool.power','tool.engine','page.next']
 row.keys=keys
 row.knobs[3].press='engine.off'
 await host('save',{profile})
 const m=telemetry('FLIGHT',{gear:'RETRACTING',power:{engine:false,main:true,shield:true,weapon:false}})
 d.update(m);await refresh()
 assert.deepEqual(client.state.keys.map(k=>k.status),['pending','off','on','on','off','unknown','pending','on','off','unknown'])
 assert.equal(client.state.knobs[3].status,'off')
 m.context.gear='RETRACTED';m.control.powerPending='ready'
 d.update(m);await refresh()
 assert.deepEqual(client.state.keys.slice(0,3).map(k=>k.status),['off','pending','pending'])
 assert.equal(client.state.keys[1].enabled,false)
 d.update(null);await refresh()
 assert.ok(client.state.keys.every(k=>k.status==='unknown'))
 assert.deepEqual(d.log,[])
})

test('same process unplug and reconnect keeps only identical session; fresh state required; revoked grant refused',async t=>{
 const {d,client,control,presence,host,key}=await fixture(t)
 const ctx=Array.from(control.devices.values())[0],device=ctx.raw,deviceInfo=ctx.info
 const unplug=()=>control.event({event:'deviceDidDisconnect',device})
 const plug=()=>control.event({event:'deviceDidConnect',device,deviceInfo})
 await unplug()
 assert.equal(control.slots.size,0)
 assert.equal(client.ready,false)
 await host('page',{page:1})
 await key(0);assert.deepEqual(d.log,[])
 await plug()
 assert.equal(client.ready,false)
 const ok=once(client,'display',{signal:AbortSignal.timeout(1800)})
 await presence('b','willAppear');await ok
 assert.equal(client.ready,true);assert.equal(client.state.page,1)
 assert.deepEqual(d.log,[])
 await unplug()
 await host('revoke')
 await plug()
 const rejected=once(client,'display',{signal:AbortSignal.timeout(1800)})
 await presence('c','willAppear');await rejected
 assert.equal(client.ready,false)
 assert.deepEqual(d.log,[])
})

test('different device, different geometry and plugin shutdown never recover the old grant',async t=>{
 const {client,control}=await fixture(t)
 const ctx=Array.from(control.devices.values())[0],device=ctx.raw,deviceInfo=ctx.info
 await control.event({event:'deviceDidDisconnect',device})
 await control.event({event:'deviceDidConnect',device:'not-the-same',deviceInfo})
 assert.equal(control.devices.get('not-the-same').client.paired,false)
 await control.event({event:'deviceDidConnect',device,deviceInfo:{...deviceInfo,name:'MiraBox 293S',size:{rows:3,columns:5}}})
 assert.equal(control.devices.get(device).client.paired,false)
 assert.equal(client.paired,false)
 control.close()
 assert.equal(control.devices.size,0)
})

test('a saved 10-key profile and automatic routes survive a desktop restart without a credential',async t=>{
 const {d,host,profile}=await fixture(t)
 profile.dialOnly=true
 profile.pages[0].follow='landing'
 profile.pages[1].follow='combat'
 profile.pages[2].follow='scan'
 for(const page of profile.pages){page.keys[5]='tool.shield';page.keys[9]='gear.toggle'}
 await host('save',{profile,page:0})
 const file=path.join(d.dir,'deck-layouts-v1.json')
 const before=fs.readFileSync(file,'utf8')
 await d.instance.close()
 const other=desk({dir:d.dir})
 try{
  assert.equal((await other.instance.run('read')).state.devices.length,0)
  other.update(telemetry('SCANNING'))
  const join=await other.instance.run('pair')
  const client=clientFor(require('./devices.cjs').identify('streamdock','sim-vendor-test',{name:'MiraBox N4 Pro',type:24,size:{columns:5,rows:2}}).device,join.state.port)
  try{
   assert.equal(await client.pair(join.invite.code),true)
   await client.refresh()
   assert.equal(client.state.page,2)
   assert.equal(client.state.keys[5].action,'tool.shield')
   assert.equal(client.state.keys[9].action,'gear.toggle')
   const row=(await other.instance.run('read')).state.devices[0]
   assert.deepEqual(row.profile,profile)
   assert.equal(fs.readFileSync(file,'utf8'),before)
   assert.deepEqual(other.log,[])
  }finally{client.reset()}
 }finally{await other.instance.close()}
})
