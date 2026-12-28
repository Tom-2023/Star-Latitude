'use strict'
// Isolated vendor callbacks and the loopback-only fake desk. Never send game input.
const {test}=require('node:test'),assert=require('node:assert/strict')
const {EventEmitter}=require('node:events')
const fs=require('node:fs'),path=require('node:path')
const {identify}=require('./devices.cjs')
const {Controller}=require('./adapter.cjs')
const {desk,n4,clientFor}=require('./test-desk.cjs')
const m=require('../../star-big-title-0.3.0/src/deck-model.js')
const strip=require('./n4-strip.cjs')
const enabled=Object.fromEntries(m.actions.map(key=>[key,true]))
const flight={phase:'live',master:'NAV',place:'RR_CRU_LEO',region:'Stanton2',heading:89,altitude:2447,speed:135,vsi:2,
 radarAltitude:142,task:1,total:3,done:1,h2:71,qf:33,decoy:8,noise:3,scene:'flight'}
const panel={v:1,volume:22,boost:94,hull:73,shield:92,warning:null,flight}
const two=m.n4FlightProfile(n4),gauges=m.n4ParameterProfile(n4)
function reading(profile=two,page=0,other={}){
 return m.deckState(n4,profile,page,{maker:'rsi',lang:'zh',enabled,strip:panel,...other})
}
function board(t,rows=2,state=reading()){
 const events=[],commands=[],client=new EventEmitter()
 let tick=10000
 Object.assign(client,{state,ready:true,paired:true,status:'connected',refresh(){},reset(){},
  binding:(control,index,phase)=>control==='key'?client.state.keys[index].action:client.state.knobs[index][phase],
  input:data=>{commands.push(data);return true}})
 const controller=new Controller({family:'streamdock',client:()=>client,send:ev=>events.push(ev),artwork:key=>'draw-'+key,now:()=>tick})
 t.after(()=>controller.close())
 const device='n4-control-fixture'
 controller.register(device,{name:'MiraBox N4 Pro',type:24,size:{rows,columns:typeof rows==='number'?5:'5'}})
 const emit=(kind,row,column,event='willAppear',extra={})=>controller.event({device,event,
  context:[kind,row,column].join('_'),action:'com.starlatitude.streamdock.'+kind,
  payload:{coordinates:{row,column},...extra}})
 const key=(row,col,...args)=>emit('key',row,col,...args)
 const dial=(col,...args)=>emit('dial',0,col,...args)
 return {events,commands,controller,client,device,key,dial,step:n=>{tick+=n}}
}
test('N4 Pro preset has 20 keys, page turn on dial 4 and no emergency shortcuts on a dial',()=>{
 assert.equal(new Set(two.pages.flatMap(p=>p.keys)).size,20)
 for(const [idx,profile] of [two,gauges].entries())for(const [page,p] of profile.pages.entries()){
  const state=reading(profile,page)
  assert.equal(state.keys.length,10)
  assert.deepEqual(state.keys.map(k=>k.action),p.keys)
  assert.equal(state.knobs[3].turn,'page.turn')
  assert.equal(state.strip.mode,p.stripMode)
  assert.deepEqual(state.knobs.map((_,j)=>strip.cell(state,j).panel),idx?['scene','heading','light','display']:
    page?['place','flight','master','status']:['master','flight','place','task'])
 }
 for(const k of ['tool.eject','tool.exitseat','read.speed']){
  const copy=structuredClone(two);copy.pages[0].knobs[1].press=k
  assert.equal(m.normalizeProfile(n4,copy).pages[0].knobs[1].press,'none')
 }
})
test('2-row and 3-row N4 Pro use identical coordinates for the displayed icon, key press and persisted override',async t=>{
 for(const rows of [2,3,'2','3'])for(const nativeRows of [false,true]){
  const state=reading(two,1,{nativeRows})
  const b=board(t,rows,state),offset=Number(rows)-2
  if(offset){await b.key(0,4);await b.key(0,4,'keyDown');assert.equal(b.commands.length,0)}
  for(let x=0;x<10;x++){
   const row=offset+Math.floor(x/5),col=x%5,y=nativeRows?x:(x+5)%10
   await b.key(row,col)
   const image=b.events.findLast(ev=>ev.event==='setImage'&&ev.context===['key',row,col].join('_'))
   assert.equal(image?.payload.image,'draw-'+state.keys[y].icon,[rows,x,nativeRows].join(' / '))
   await b.key(row,col,'keyDown');await b.key(row,col,'keyUp')
   assert.deepEqual(b.commands.at(-1),{control:'key',index:y,phase:'press'})
   b.step(130)
  }
  assert.equal(b.commands.length,10)
 }
})
test('release gate cancels rapid, late, different-key, page-change and unplugged holds',async t=>{
 for(const col of [2,4])for(const action of ['rapid','late','wrong','valid','changed','unplug','early']){
  const b=board(t),index=col
  let resolve
  if(action==='early')b.client.input=data=>{b.commands.push(data);return data.phase==='hold'?new Promise(r=>{resolve=r}):true}
  await b.key(1,col)
  const press=b.key(1,col,'keyDown')
  if(action!=='early')await press
  b.step(action==='rapid'?899:action==='late'?4900:2050)
  if(action==='changed'){b.client.state=reading(two,1);b.client.emit('display')}
  if(action==='unplug')b.controller.unplug(b.device)
  await b.key(1,col,'keyUp',action==='wrong'?{coordinates:{row:0,column:col}}:{})
  if(action==='early'){resolve(true);await press}
  await b.key(1,col,'keyUp')
  assert.equal(b.commands[0].phase,'hold')
  assert.equal(b.commands[0].index,index)
  assert.equal(b.commands.filter(d=>d.phase==='press').length,action==='valid'?1:0,action)
 }
})
test('rotary 4 tabs stay local, turn flips the page; missing/square rotary dimensions produce 176 × 112',async t=>{
 const b=board(t,2,reading(two,1))
 await b.dial(3)
 const current=()=>decodeURIComponent(b.events.findLast(ev=>ev.event==='setImage')?.payload.image||'')
 assert.match(current(),/width="176" height="112"/)
 assert.match(current(),/>总览</)
 for(const name of ['防御','燃料','反制弹','总览']){
  b.step(200);await b.dial(3,'dialDown');await b.dial(3,'dialUp')
  assert.equal(b.commands.length,0)
  assert.ok(current().includes('>'+name+'<'),name)
 }
 b.step(100);await b.dial(3,'dialRotate',{ticks:1})
 assert.deepEqual(b.commands,[{control:'dial',index:3,phase:'turn',step:1}])
})
test('nine readouts are opt-in, read-only, bounded and missing is not zero',async t=>{
 const all=new Set()
 for(const page of [0,1]){
  const state=reading(gauges,page)
  const b=board(t,2,state)
  for(let i=0;i<5;i++){
   const key=state.keys[i].action
   all.add(key);assert.ok(m.isMeter(key))
   assert.ok(Number.isFinite(state.meters[key.slice(5)]))
   await b.key(1,i);await b.key(1,i,'keyDown');await b.key(1,i,'keyUp')
  }
  assert.deepEqual(b.commands,[])
 }
 assert.equal(all.size,9)
 for(const phase of ['unseated','waiting'])assert.deepEqual(reading(gauges,0,{strip:{...panel,flight:{phase}}}).meters,{phase})
 const state=reading(gauges,0,{strip:{...panel,flight:{...flight,speed:0,altitude:null}}})
 assert.equal(state.meters.speed,0)
 assert.equal(state.meters.altitude,null)
 assert.ok(!reading().meters)
})
test('two same-model boards keep row calibration outside presets and restore it on restart',async t=>{
 const initial=desk(),file=path.join(initial.dir,'deck-layouts-v1.json')
 let active=initial
 const clients=[]
 t.after(async()=>{
  for(const c of clients)c.reset()
  await active.instance.close()
  for(const f of [file,file+'.pending'])if(fs.existsSync(f))fs.unlinkSync(f)
  fs.rmdirSync(initial.dir)
 })
 const spare=identify('streamdock','n4-alt-vendor-fixture',{name:'N4 Pro',type:24,size:{rows:2,columns:5}}).device
 async function attach(device){
  const {invite,state}=await active.instance.run('pair')
  const c=clientFor(device,state.port)
  clients.push(c)
  assert.equal(await c.pair(invite.code),true)
  await c.refresh()
  return c
 }
 async function run(id,cmd,data){
  const result=await active.instance.run(cmd,{id,...data})
  assert.equal(result.ok,true,cmd+' '+result.reason)
  return result
 }
 const a=await attach(n4),b=await attach(spare)
 const profile={modelId:'auto',...two}
 await run(n4.id,'savePreset',{name:'Dual',profile})
 await run(spare.id,'savePreset',{name:'Dual',profile:{modelId:'auto',...gauges}})
 await run(n4.id,'n4Rows',{nativeRows:true})
 for(const c of [a,b]){
  await run(c.device.id,'loadPreset',{name:'Dual'});await c.refresh()
 }
 assert.equal(a.state.nativeRows,true);assert.ok(!b.state.nativeRows)
 assert.equal(a.state.keys[0].action,'tool.portlock');assert.equal(b.state.keys[0].action,'read.speed')
 assert.deepEqual((await run(n4.id,'previewPreset',{name:'Dual'})).profile,profile)
 a.reset();b.reset()
 await initial.instance.close()
 active=desk({dir:initial.dir})
 const y=await attach(spare),x=await attach(n4)
 assert.equal(x.state.nativeRows,true);assert.ok(!y.state.nativeRows)
 assert.equal(x.state.keys[0].action,'tool.portlock');assert.equal(y.state.keys[0].action,'read.speed')
 assert.equal(initial.log.length+active.log.length,0)
})
