'use strict'
// All tests use a fake game, fake keyboard and fake local speech engine. No OS
// accelerators, device access, storage or game controls are used.
const assert=require('node:assert/strict')
const test=require('node:test')
const {watchVoiceKey}=require('../star-big-title-0.3.0/src/voice-shortcut.cjs')
const {valid}=require('../star-big-title-0.3.0/src/voice-keycodes.cjs')
const {config,create}=require('../star-big-title-0.3.0/src/voice-service.cjs')
const saved={manual:true,continuous:false,lang:'zh',remote:false,confirm:true}
function fixture(){
 let game=false,conflict=false,checks=new Set(),n=0,latest,stored={...saved,manual:false}
 const bindings=new Map([['Ctrl+Alt+F8',()=>{}]])
 const drops=[]
 const shortcuts={
  register(key,cb){if(conflict)return false;if(bindings.has(key))throw new Error('duplicate');bindings.set(key,cb);return true},
  isRegistered(key){return bindings.has(key)},
  unregister(key){drops.push(key);bindings.delete(key)}
 }
 const win={isDestroyed:()=>false,webContents:{send:(channel,state)=>{latest=state},isDestroyed:()=>false}}
 const service=create({win,watchKey:opts=>watchVoiceKey({...opts,shortcuts,foreground:()=>game,every:fn=>{checks.add(fn);return fn},cancel:fn=>checks.delete(fn)}),
  enabled:()=>true,receive:()=>{},store:{read:()=>stored,save:v=>{stored=v;return true}},
  engine:{probe:async()=>({zh:'zh-CN'}),listen:()=>{n++;return {close(){}}}},
  schedule:()=>0,unschedule:()=>{},panels:()=>({deck:{voiceSeat:()=>1}})})
 service.start()
 return {win,service,run:service.run,bindings,drops,focused:value=>{game=value},check:()=>checks.forEach(f=>f()),busy:v=>{conflict=v},opens:()=>n,latest:()=>latest,prefs:()=>stored}
}
test('only exact numpad or top-row plus or a validated custom shortcut',()=>{
 for(const k of ['numadd','Shift+=','Ctrl+1','Shift+F2','Ctrl+Alt+Z','Alt+Shift+numadd']){
  assert.ok(valid(k),k);assert.ok(config({...saved,shortcut:k}))
 }
 for(const k of ['12','A','Shift+B','Ctrl+Alt+F8','Alt+F4','Ctrl+Alt+Shift+V','Ctrl+Z+Q','Space','Ctrl+Q','Ctrl+num99','numadd\n','Shift+Plus',[],42,null]){
  assert.ok(!valid(k),String(k));assert.equal(config({...saved,shortcut:k}),null)
 }
 assert.equal(config({...saved,remote:true}).remote,false)
})
test('game foreground only, stale callbacks ignored, revocation/exit unregister only our key',async()=>{
 const f=fixture()
 assert.equal(f.bindings.size,1)
 assert.ok((await f.run('apply',saved)).ok)
 assert.equal(f.opens(),0)
 assert.equal(f.bindings.size,1)
 f.focused(true);f.check()
 assert.ok(f.bindings.has('Shift+='))
 const old=f.bindings.get('numadd')
 assert.equal(typeof old,'function')
 f.focused(false);old();f.check()
 assert.equal(f.opens(),0);assert.equal(f.bindings.size,1)
 f.focused(true)
 assert.ok((await f.run('apply',{...saved,shortcut:'Shift+='})).ok)
 assert.ok(f.bindings.has('Shift+='));old();assert.equal(f.opens(),0)
 assert.equal(f.service.wake('panel'),false);assert.equal(f.service.wake('phone',()=>true),false)
 f.bindings.get('Shift+=')()
 assert.equal(f.opens(),1)
 assert.ok((await f.run('restrict','manual')).ok)
 assert.equal(f.bindings.size,1)
 assert.deepEqual(f.drops,['numadd','Shift+=','Shift+='])
 assert.ok((await f.run('apply',{...saved,shortcut:'Ctrl+Shift+Z'})).ok)
 assert.equal(f.prefs().shortcut,'Ctrl+Shift+Z')
 assert.ok(f.bindings.has('Ctrl+Shift+Z'))
 f.service.suspend()
 assert.equal(f.bindings.size,1)
 assert.ok((await f.run('apply',saved)).ok)
 assert.equal(f.bindings.size,3)
 f.service.close();assert.equal(f.bindings.size,1);assert.ok(f.bindings.has('Ctrl+Alt+F8'))
})
test('registration collision never steals a shortcut and preserves direct hardware wake',async()=>{
 const f=fixture();f.focused(true);f.busy(true)
 const bad=await f.run('apply',{...saved,shortcut:'Ctrl+Alt+F8'})
 assert.equal(bad.reason,'shortcut');assert.equal(f.bindings.size,1)
 assert.ok((await f.run('apply',saved)).ok)
 assert.equal(f.service.summary().keyState,'conflict');assert.equal(f.bindings.size,1)
 assert.equal(f.win.slVoiceWake(),true);assert.equal(f.opens(),1)
 f.service.close();assert.deepEqual(f.drops,[])
})
