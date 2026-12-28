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
 assert.equal(app.read().titleStyle,'cinematic')
 assert.deepEqual([app.read().titleX,app.read().titleY],[7,45])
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
test('either profile file is enough to preserve an existing A',t=>{
 for(const only of ['settings.json','latitude.json']){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sl-title-retain-'))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  fs.writeFileSync(path.join(dir,only),JSON.stringify(only==='settings.json'?{titleStyle:'original',titleX:21,titleY:39,mode:'zh'}:{first:1,titlesEnabled:false}))
  const prefs=preferences(dir,'zh-CN'),suite=settings(dir,'zh-CN',prefs)
  assert.equal(prefs.value.titleStyle,'original')
  if(only==='settings.json')assert.deepEqual([prefs.value.titleX,prefs.value.titleY,prefs.value.mode],[21,39,'zh'])
  else assert.equal(suite.read().titlesEnabled,false)
 }
})
test('switching styles restores the saved layout without forcing the overlay or changing sound',t=>{
 const run=open(t),app=run()
 for(const [k,v] of Object.entries({titleStyle:'original',mode:'zh',titleX:29,titleY:46,titleWidth:72,detailScale:120,quantumZoom:true,sound:false,titlesEnabled:false,motionC:'classic'}))assert(app.set(k,v))
 for(const style of ['cinematic','military','engineering','original']){
  assert(app.set('titleStyle',style))
  const p=run().read()
  assert.equal(p.titleStyle,style)
  assert.deepEqual([p.mode,p.quantumZoom,p.sound,p.titlesEnabled,p.motionC],['zh',true,false,false,'classic'])
 }
 const p=app.read()
 assert.deepEqual([p.titleX,p.titleY,p.titleWidth,p.detailScale],[29,46,72,120])
})
