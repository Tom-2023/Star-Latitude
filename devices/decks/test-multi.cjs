'use strict'
// All vendor identifiers and events are synthetic. Only the existing ephemeral
// loopback test receiver is used. No HID, installed vendor files or live game.
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),{once}=require('node:events')
const {setTimeout:wait}=require('node:timers/promises')
const {desk,clientFor}=require('./test-desk.cjs')
const {hardware,Controller}=require('./adapter.cjs')
const {identify}=require('./devices.cjs')
const {defaultProfile}=require('../../star-big-title-0.3.0/src/deck-model.js')
const info=family=>family==='streamdock'
 ? {type:24,name:'N4 Pro',size:{rows:2,columns:5}}
 : {type:7,name:'Stream Deck +',size:{rows:2,columns:4}}
const file=d=>path.join(d.dir,'deck-layouts-v1.json')
function fixture(t){
 const d=desk()
 t.after(async()=>{
  await d.instance.close()
  for(const key of [file(d),file(d)+'.pending'])if(fs.existsSync(key))fs.unlinkSync(key)
  fs.rmdirSync(d.dir)
 })
 return d
}
async function host(d,cmd,id,params={},reason){
 const r=await d.instance.run(cmd,{id,...params})
 if(reason){assert.equal(r.reason,reason,cmd);return}
 assert.equal(r.ok,true,cmd+' '+r.reason)
 return cmd==='previewPreset'?r.profile:r.state.devices.find(row=>row.id===id)
}
const read=(d,id)=>host(d,'read',id)
async function pair(t,d,device){
 const res=await d.instance.run('pair')
 const c=clientFor(device,res.state.port)
 t.after(()=>c.reset())
 assert.equal(await c.pair(res.invite.code),true)
 return c
}
function row(device,key){
 const p=defaultProfile(device)
 p.pages=p.pages.slice(0,2)
 p.pages[0].keys[0]=key
 p.pages[1].keys[0]='audio.mute'
 return p
}
for(const family of ['streamdock','streamdeck']){
 test(family+' same-model boards, simultaneous paging, stale slots and plug order',async t=>{
  const d=fixture(t),meta=info(family),sent=[]
  const {state,invite}=await d.instance.run('pair')
  const control=new Controller({family,send:msg=>sent.push(msg),artwork:key=>'fixture:'+key,client:dev=>clientFor(dev,state.port)})
  t.after(()=>control.close())
  function board(raw){
   const ctx=control.register(raw,meta)
   const client=ctx.client
   const packet=(event,context=raw,slot=0)=>control.event({event,device:raw,context,
    action:hardware(family)+'.key',
    payload:{controller:'Keypad',coordinates:{row:family==='streamdock'?1-Math.floor(slot/5):Math.floor(slot/client.device.cols),column:slot%client.device.cols}}})
   const event=(event,deviceInfo=meta)=>control.event({event,device:raw,deviceInfo})
   return {client,id:client.device.id,ctx,packet,event}
  }
  const left=board('vendor-0001'),right=board('vendor-0002')
  assert.notEqual(left.id,right.id)
  await left.packet('willAppear');await right.packet('willAppear')
  assert.equal(await left.client.pair(invite.code),true)
  assert.equal(await right.client.pair(invite.code),false)
  assert.equal(await right.client.pair((await d.instance.run('pair')).invite.code),true)
  for(const [board,action] of [[left,'audio.up'],[right,'audio.down']]){
   const profile=row(board.client.device,action)
   await host(d,'savePreset',board.id,{name:'常用',profile})
   const result=await host(d,'loadPreset',board.id,{name:'常用'})
   assert.equal(result.activePreset,'常用')
   assert.deepEqual(result.profile,profile)
   assert.equal(await board.client.refresh(),true)
   assert.equal(board.client.state.keys[0].action,action)
  }
  // Neither a foreign raw ID nor a duplicate transient slot steals ownership.
  await right.packet('willAppear','vendor-0001')
  await right.packet('keyDown','vendor-0001')
  assert.deepEqual(d.log,[])
  await left.packet('keyDown')
  assert.deepEqual(d.log,[['alertVolume',66]])
  await left.event('deviceDidDisconnect')
  assert.equal(left.ctx.slots.size,0)
  assert.equal(left.client.ready,false)
  assert.equal(right.client.ready,true)
  await left.event('deviceDidChange')
  await left.packet('keyDown')
  await wait(83)
  await right.packet('keyDown');await right.packet('keyUp')
  assert.deepEqual(d.log,[['alertVolume',66],['alertVolume',61]])
  await left.event('deviceDidConnect')
  assert.equal(left.client.ready,false)
  const refreshed=once(left.client,'display',{signal:AbortSignal.timeout(2500)})
  await left.packet('willAppear','fresh')
  await refreshed
  assert.equal(left.client.ready,true)
  await left.packet('keyDown')
  assert.equal(d.log.length,2)
  await wait(83)
  await left.packet('keyDown','fresh');await left.packet('keyUp','fresh')
  assert.equal(d.log.at(-1)[1],66)
  await wait(84)
  const index=left.client.device.rows*left.client.device.cols-1
  await left.packet('willAppear','L-next',index);await right.packet('willAppear','R-next',index)
  await Promise.all([left.packet('keyDown','L-next',index),right.packet('keyDown','R-next',index)])
  assert.equal((await read(d,left.id)).page,1)
  assert.equal((await read(d,right.id)).page,1)
  await host(d,'page',right.id,{page:0})
  assert.equal((await read(d,left.id)).page,1)
  assert.equal((await read(d,right.id)).page,0)
  assert.equal(d.log.length,3)
  await left.event('deviceDidDisconnect')
  await left.event('deviceDidConnect',{...meta,size:{rows:3,columns:5}})
  assert.equal(left.client.paired,false)
  assert.equal(right.client.paired,true)
  await host(d,'revoke',left.id)
  assert.equal(await right.client.refresh(),true)
  assert(!JSON.stringify(d.events).includes('vendor-000'))
 })
}
test('matching vendor IDs across brands, migration, named snapshots, restart and reconnect in reverse',async t=>{
 const original=fixture(t)
 const raw='mock-equal-id'
 const a=identify('streamdock',raw,info('streamdock')).device
 const b=identify('streamdeck',raw,info('streamdeck')).device
 assert.notEqual(a.id,b.id)
 const p=row(a,'lights.toggle'),q=row(b,'gear.toggle')
 fs.writeFileSync(file(original),JSON.stringify({version:1,layouts:[{...a,profile:p}]}))
 await original.instance.close()
 const d=desk({dir:original.dir});t.after(()=>d.instance.close())
 const aC=await pair(t,d,a),bC=await pair(t,d,b)
 assert.equal(aC.state.keys[0].action,'lights.toggle')
 assert.deepEqual((await read(d,a.id)).profile,p)
 await host(d,'renameDevice',a.id,{name:'  左  手 '})
 await host(d,'renameDevice',b.id,{name:'Right'})
 await host(d,'savePreset',a.id,{name:'One',profile:p})
 await host(d,'savePreset',b.id,{name:'One',profile:q})
 await host(d,'savePreset',a.id,{name:' oNE ',profile:p},'duplicate')
 await host(d,'savePreset',a.id,{name:'X',profile:q},'layout')
 await host(d,'savePreset',a.id,{name:'X',profile:p,replace:true},'ended')
 await host(d,'savePreset',a.id,{name:'X',profile:{...p,modelId:'mini'}},'layout')
 await host(d,'savePreset',a.id,{name:'X',profile:row(a,'invalid.command')},'layout')
 await host(d,'savePreset',a.id,{name:'X',profile:row(a,'audio.up')})
 await host(d,'savePreset',a.id,{name:'X',profile:row(a,'audio.down'),replace:true})
 await host(d,'renamePreset',a.id,{name:'One',newName:'X'},'duplicate')
 await host(d,'renamePreset',a.id,{name:'One',newName:'Main'})
 assert.deepEqual(await host(d,'previewPreset',b.id,{name:'One'}),q)
 const older={modelId:'n4pro',items:[{name:'X',pages:p.pages},{name:'Legacy',pages:p.pages}]}
 await host(d,'importPresets',a.id,older)
 assert.deepEqual((await read(d,a.id)).presets,['Main','X','Legacy'])
 await host(d,'deletePreset',a.id,{name:'Legacy'})
 await host(d,'importPresets',a.id,older)
 assert.deepEqual((await read(d,a.id)).presets,['Main','X'])
 assert.equal((await read(d,a.id)).profile.pages[0].keys[0],'lights.toggle')
 await host(d,'loadPreset',b.id,{name:'One'})
 await host(d,'loadPreset',a.id,{name:'X'})
 await host(d,'renamePreset',a.id,{name:'X',newName:'Mines'})
 assert(!/mock-equal-id|bearer|pairCode|token|anonymous|vendor|secret|sessionId/i.test(fs.readFileSync(file(d),'utf8')))
 await d.instance.close()
 assert.equal(bC.paired,true)
 const e=desk({dir:d.dir});t.after(()=>e.instance.close())
 assert.deepEqual((await e.instance.run('read')).state.devices,[])
 const resB=await pair(t,e,b),resA=await pair(t,e,a)
 const first=await read(e,a.id),second=await read(e,b.id)
 assert.equal(first.alias,'左 手')
 assert.equal(second.alias,'Right')
 assert.equal(first.activePreset,'Mines')
 assert.deepEqual(first.importedModels,['n4pro'])
 assert.equal(second.activePreset,'One')
 assert.equal(resA.state.keys[0].action,'audio.down')
 assert.equal(resB.state.keys[0].action,'gear.toggle')
 await host(e,'deletePreset',a.id,{name:'Mines'})
 assert.equal((await read(e,a.id)).activePreset,'')
 assert.equal((await read(e,a.id)).profile.pages[0].keys[0],'audio.down')
 assert.deepEqual((await read(e,b.id)).presets,['One'])
 assert.deepEqual(e.log,[])
})
test('one-time imports isolate identical models, corrupted imports and quotas never overwrite existing layouts',async t=>{
 const d=fixture(t),family='streamdock'
 const a=identify(family,'left-9000',info(family)).device,b=identify(family,'right-9000',info(family)).device
 await pair(t,d,a);await pair(t,d,b)
 const p=row(a,'audio.mute'),legacy={modelId:'n4pro',items:[{name:'Shared',pages:p.pages}]}
 await host(d,'importPresets',a.id,legacy)
 assert.deepEqual((await read(d,b.id)).presets,[])
 await host(d,'importPresets',b.id,legacy)
 await host(d,'renamePreset',a.id,{name:'Shared',newName:'Local'})
 assert.deepEqual((await read(d,b.id)).presets,['Shared'])
 for(const name of ['\u2066Right','\x00name','X'.repeat(33)])await host(d,'renameDevice',a.id,{name},'layout')
 await host(d,'importPresets',a.id,{modelId:'n4',items:[{name:'First',pages:p.pages},{name:'Broken',pages:[]}]},'layout')
 assert.deepEqual((await read(d,a.id)).presets,['Local'])
 for(let i=1;i<24;i++)await host(d,'savePreset',a.id,{name:'P'+i,profile:p})
 const before=fs.readFileSync(file(d),'utf8')
 await host(d,'savePreset',a.id,{name:'24',profile:p},'limit')
 assert.equal(fs.readFileSync(file(d),'utf8'),before)
 assert.deepEqual((await read(d,b.id)).presets,['Shared'])
})
test('missing or placeholder identity never restores command permission',async t=>{
 const d=fixture(t),family='streamdeck',meta=info(family)
 const {state,invite}=await d.instance.run('pair')
 const control=new Controller({family,send(){},artwork:()=>'',client:dev=>clientFor(dev,state.port)})
 t.after(()=>control.close())
 assert.equal(control.register('',meta),undefined)
 const ctx=control.register('unknown',meta)
 const c=ctx.client
 assert.equal(await c.pair(invite.code),true)
 control.unplug('unknown')
 assert.equal(c.paired,false)
 assert.equal(control.register('unknown',meta).client.paired,false)
})
