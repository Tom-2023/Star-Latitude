'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {settings}=require('../src/latitude.cjs')
const {preferences}=require('../src/preferences.cjs')
function open(t,old){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sl-entrance-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 if(old){
  fs.writeFileSync(path.join(dir,'latitude.json'),JSON.stringify({first:1,language:'zh'}))
  fs.writeFileSync(path.join(dir,'settings.json'),JSON.stringify(old))
 }
 return ()=>{
  const p=preferences(dir,'zh-CN'),c=settings(dir,'zh-CN',p)
  return {read:()=>({...p.value,...c.read()}),set:c.change}
 }
}
test('new profile selects new animation per style, preserves independent choices and overlay opt-out',t=>{
 const run=open(t),app=run()
 assert.equal(app.read().offerEntrances,false)
 assert.equal(app.read().motionB,'new');assert.equal(app.read().motionC,'new')
 assert(app.set('motionB','classic'));assert(app.set('titlesEnabled',false))
 assert(!app.set('titlesEnabled','true'))
 const saved=run()
 assert.equal(saved.read().motionB,'classic');assert.equal(saved.read().motionC,'new')
 assert.equal(saved.read().titlesEnabled,false);assert(saved.set('titlesEnabled',true))
 assert.equal(run().read().titlesEnabled,true)
})
test('an upgrade keeps existing choices, offers once and only opts in on explicit confirmation',t=>{
 const run=open(t,{titleStyle:'military',mode:'both',volume:15})
 const app=run();assert(app.read().offerEntrances);assert.equal(app.read().motionC,'classic')
 assert(app.set('entranceChoice','seen'))
 assert.equal(run().read().offerEntrances,false)
 assert.equal(app.read().motionB,'classic')
 assert(app.set('entranceChoice','both'));const p=run().read()
 assert.equal(p.titleStyle,'military');assert.equal(p.volume,15)
 assert.equal(p.motionB,'new');assert.equal(p.motionC,'new')
})
test('updating from a profile with one explicit choice never discards it',t=>{
 const run=open(t,{titleStyle:'cinematic',motionC:'new',titleX:13,titleY:55})
 const app=run();assert(app.set('entranceChoice','keep'))
 const p=run().read();assert.equal(p.motionB,'classic');assert.equal(p.motionC,'new')
 assert.equal(p.titleX,13);assert.equal(p.titleY,55)
})
