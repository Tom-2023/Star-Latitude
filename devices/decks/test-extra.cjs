'use strict'
// End-to-end receiver test. Synthetic telemetry, actual commandMap and view
// dispatcher, a throwaway paired device and no game, hardware or microphone.
const {test}=require('node:test')
const assert=require('node:assert/strict'),vm=require('node:vm')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {setTimeout:wait}=require('node:timers/promises')
const {clientFor,press}=require('./test-desk.cjs')
const {identify}=require('./devices.cjs')
const m=require('../../star-big-title-0.3.0/src/deck-model.js')
const desk=require('../../star-big-title-0.3.0/src/deck-desk.cjs')
const {createDeckControl}=require('../../MERIDIAN-1.2/app/src/deck-control.cjs')
const {create:relay}=require('../../MERIDIAN-1.2/app/src/voice-view-relay.cjs')
const {commandMap,gestures}=require('../../MERIDIAN-1.2/app/src/telemetry/commands.cjs')
const {table}=require('../../MERIDIAN-1.2/app/src/voice-actions.cjs')
const v5=path.resolve(__dirname,'../../MERIDIAN-1.2/app/src/renderer/v5')
const dev=identify('streamdeck','fresh-test-serial',{type:2,name:'Stream Deck XL',size:{columns:8,rows:4}}).device
const tok='35-7-530'
const flags={fcstagger:'staggeredFire',fcgimbal:'gimbalsLocked',fclag:'useLagPips',fclight:'lightAmplification',fcline:'precisionLines',fcsingle:'useSinglePips',fcfade:'useFadingPips'}
const pages=new Map('map.open map.close view.back qt.toggle qt.time qt.distance ship.open cargo.open medical.open medical.range armory.open walk.open contract.open engineering.open deck.next deck.previous deck.up deck.down gunner.open'.split(' ').map(id=>[id,[id,undefined]]))
for(const key of ['recent','tsg','orison','nyx','onyx','hathor'])pages.set('film.play.'+key,['film.play',key])
for(let i=-20;i<=20;i++)pages.set('deck.level.'+(i<0?'b'+(-i):i),['deck.level',i])
for(let i=1;i<=4;i++)pages.set('drive.shop.s'+i,['drive.shop','s'+i])
pages.set('mineral.list',['mineral.list','all'])
const event=id=>id.startsWith('tool.')?id.slice(5):table[id]?.key
const bind=(frame,allow=true)=>{
 const actions=commandMap(frame,{has:key=>allow&&typeof key==='string'&&key.length>0})
 frame.control={keys:Object.keys(actions),token:tok}
 return frame
}
function model(id){
 const action=event(id)||'',t=table[id]?.target
 const turret=action.startsWith('fc'),isFoot=Object.hasOwn(gestures,action)
 const op=turret?'TURRET':action.startsWith('sal')&&action!=='salvmode'?'SALVAGE':action==='minetype'?'MINING':id==='mode.flight'?'SCANNING':id==='mode.exitqt'?'QUANTUM_NAVIGATION':'FLIGHT'
 const power={main:action==='power'?!t:action!=='ready',engine:action==='engine'?!t:action!=='ready',weapon:!t,shield:!t}
 const x={game:'IN_GAME',menuOpen:false,role:turret?'GUNNER':'PILOT',motion:'SEATED',op,turret,
  seatName:turret?'turret_1':'pilot',kind:'SHIP',power,hud:!t,landedKnown:true,lights:true,
  transformation:id==='wings.close'?'DEPLOYED':'RETRACTED',gear:'RETRACTED',vtol:'RETRACTED',door:'CLOSED',doorLock:'UNLOCKED',
  lamps:{misl:['decoy','noise'].includes(action)?'MAJOR_ON':'OFF'}}
 const r={timestamp:Date.now(),source:'live',ship:{className:'DRAK_Ironclad',role:'Freight'},context:x,
  flags:{onFoot:false,hasVehicle:true,landed:true},flight:{masterMode:id==='mode.nav'?'SCM':'NAV',ifcs:{coupled:true,canCouple:true,gSafe:!t,esp:!t,proximity:!t}},
  quantum:{state:'IDLE'},defense:{hull:100},weapons:{available:true,countermeasures:[{type:'NOISE',amount:1},{type:'DECOY',amount:1}]}}
 for(const f of Object.values(flags))r.weapons[f]=!t
 if(id==='mode.mining'||op==='MINING')r.ship={className:'MISC_Prospector',role:'Mining'}
 if(id==='mode.salvage'||op==='SALVAGE')r.ship={className:'DRAK_Vulture',role:'Salvage'}
 if(isFoot){r.flags={onFoot:true,hasVehicle:false};delete r.ship;x.motion='ON_FOOT';x.role='';x.op=''}
 return bind(r)
}
function env(){
 let live,allowed=true,reply='opened',manualResult='OK',hidden=false
 let display
 const calls=[],bus=relay()
 const open=(id,val)=>{calls.push(['view',id,val]);return reply}
 const client={
  monitor:{onVoiceView:fn=>display=fn},SLVoiceCatalog:{open},SLStories:{replayFilm:key=>open('film.play',key)},
  SLVoiceViews:{open,canPresent:()=>true}
 }
 vm.runInNewContext(fs.readFileSync(path.join(v5,'voice-views.js'),'utf8'),{window:client,document:{get hidden(){return hidden},querySelector:()=>null}})
 const deck=createDeckControl({
   read:()=>live,
   manual:(id,token,source)=>{calls.push(['command',id,token,source]);return manualResult},
   viewAction:(id,value,source)=>{
    assert.equal(source,deck.voiceSeat())
    if(!allowed)return 'blocked'
    return bus.deliver([{key:client,send:data=>bus.receipt(data.seq,client,display(data))}],id,value)
   }
 })
 return {deck,calls,set:x=>{calls.length=0;live=x},authorize:on=>allowed=on,result:x=>manualResult=x,returnView:x=>reply=x,hide:x=>hidden=x}
}
function expect(id,calls){
 if(pages.has(id))assert.deepEqual(calls,[['view',...pages.get(id)]],id)
 else assert.deepEqual(calls,[['command',event(id),tok,'deck']],id)
}
test('All physical extensions are wired through the actual command map or an acknowledged view',async()=>{
 const {deck,calls,set}=env()
 for(const id of m.extras){
  const frame=model(id);set(frame)
  assert.ok(pages.has(id)||frame.control.keys.includes(event(id)),id+' field not advertised')
  const state=deck.availableExtras()
  assert.equal(state.enabled[id],true,id+' disabled')
  assert.equal(await deck.pressExtra(id),true,id+' refused')
  expect(id,calls)
  if(!pages.has(id)){
    set(bind(frame,false))
    assert.equal(deck.availableExtras().enabled[id],undefined,id+' without advertised command')
    assert.equal(await deck.pressExtra(id),false,id+' without advertised command')
    assert.deepEqual(calls,[])
  }
 }
 assert.equal(pages.size,71)
})
test('Seat, menu, seat change, stale data, control lock, replay, pending power, combat and acknowledgement checks',async()=>{
 const {deck,calls,set,authorize,result,returnView,hide}=env()
 for(const mutate of [
   r=>r.control.locked=true,r=>r.timestamp-=1100,r=>r.timestamp+=1000,r=>r.context.menuOpen=true,r=>r.context.game='MENU',
   r=>r.source='replay',r=>r.source='demo']){
  const frame=model('mode.scm');mutate(frame);set(frame)
  assert.deepEqual(Object.keys(deck.availableExtras().enabled),[])
  for(const id of ['wings.open','tool.power','qt.distance','film.play.tsg','tool.salute'])assert.equal(await deck.pressExtra(id),false)
  assert.equal(await deck.press('gear.toggle'),false);assert.deepEqual(calls,[])
 }
 for(const mutate of [r=>r.control.powerPending=true,r=>r.quantum.state='TRAVELING',r=>r.control.token='invalid']){
  for(const id of ['wings.open','tool.power','tool.salute','tool.fclight','tool.noise']){
   const frame=model(id);mutate(frame);set(frame)
   assert.equal(!!deck.availableExtras().enabled[id],false,id)
   assert.equal(await deck.pressExtra(id),false,id);assert.deepEqual(calls,[])
  }
 }
 for(const id of ['wings.close','tool.decoy','tool.noise','tool.swing','tool.detonate','tool.eject','tool.selfdestruct','tool.fire','gunner.take','deck.level.b21','film.play.random','unknown','__proto__']){
  set(model('gear.toggle'))
  assert.equal(await deck.pressExtra(id),false,id);assert.deepEqual(calls,[])
 }
 set(model('tool.fcstagger'));assert.equal(await deck.pressExtra('tool.power'),false)
 set(model('tool.salute'));assert.equal(await deck.pressExtra('mode.nav'),false)
 set(model('tool.power'));assert.equal(await deck.pressExtra('tool.salute'),false)
 for(const id of ['tool.decoy','tool.noise']){
  const frame=model(id);frame.weapons.countermeasures=[];set(bind(frame))
  assert.equal(await deck.pressExtra(id),false)
 }
 set(model('wings.open'));result('STALE')
 assert.equal(await deck.pressExtra('wings.open'),false)
 assert.deepEqual(calls,[['command','wingout',tok,'deck']])
 set(model('ship.open'));hide(true);assert.equal(await deck.pressExtra('ship.open'),false)
 hide(false);authorize(false);assert.equal(await deck.pressExtra('ship.open'),false);assert.deepEqual(calls,[])
 authorize(true);returnView('blocked');assert.equal(await deck.pressExtra('ship.open'),false)
 returnView('unavailable');assert.equal(await deck.pressExtra('ship.open'),false)
 returnView('unchanged');assert.equal(await deck.pressExtra('ship.open'),true)
})

test('Paired Stream Deck XL saves each key through the editor bridge and delivers each fresh action once',async t=>{
 const {deck,calls,set}=env()
 const dir=fs.mkdtempSync(path.join(process.env.TEMP||os.tmpdir(),'sl-physical-qa-'))
 const panel={deck,read:()=>({right:true,units:['desktop'],link:'connected'})}
 let online=false,allowed=true
 const d=desk.create({dir,port:0,enabled:()=>allowed,
  win:{isDestroyed:()=>false,webContents:{send(){},isDestroyed:()=>false}},panels:()=>panel,
  read:()=>({ui:'zh',alertVolume:50,desktopPage:'auto'}),change:()=>false,receive:on=>online=on})
 t.after(()=>d.close())
 const join=await d.run('pair')
 assert.ok(join.ok)
 const c=clientFor(dev,join.state.port)
 t.after(()=>c.reset())
 assert.equal(await c.pair(join.invite.code),true);assert.ok(online)
 const first=m.defaultProfile(dev).pages[0].keys
 const queue=m.extras.filter(x=>!first.includes(x))
 const layout=m.defaultProfile(dev)
 // Synthetic custom pages include only the extra IDs. The real bottom corner
 // translations and all other pages are left intact.
 const order=[]
 while(queue.length){
   const p={keys:Array(32).fill('none'),knobs:[]}
   for(let i=0;i<32&&queue.length;i++){
    if(i===24||i===31)continue
    const id=p.keys[i]=queue.shift();order.push({id,index:i,page:layout.pages.length})
   }
   layout.pages.push(p)
 }
 first.forEach((id,index)=>{if(m.extras.includes(id))order.unshift({id,index,page:0})})
 assert.equal(order.length,m.extras.length)
 const save=await d.run('save',{id:dev.id,profile:layout})
 assert.equal(save.ok,true)
 let page=0
 for(const row of order){
   if(page!==row.page){page=row.page;assert.equal((await d.run('page',{id:dev.id,page})).ok,true)}
   set(model(row.id))
   await c.refresh()
   const value=c.state.keys[row.index]
   assert.equal(value.action,row.id)
   assert.equal(value.enabled,true,row.id)
   assert.equal(value.label,m.labels[row.id].zh)
   assert.equal(value.icon,row.id)
   assert.equal(await press(c,row.index),true,row.id)
   expect(row.id,calls)
   await wait(80)
 }
 const onDeck=await d.run('page',{id:dev.id,page:0})
 assert.equal(onDeck.ok,true)
 set(model('wings.open'));await c.refresh()
 assert.equal(c.state.keys[6].enabled,true)
 set(model('wings.close'))
 assert.equal(await press(c,6),false)
 assert.deepEqual(calls,[])
 set(model('wings.open'));await c.refresh()
 allowed=false
 assert.equal(await press(c,6),false)
 assert.deepEqual(calls,[])
 allowed=true
 assert.equal((await d.run('revoke',{id:dev.id})).ok,true)
 assert.equal(await press(c,6),false)
})
