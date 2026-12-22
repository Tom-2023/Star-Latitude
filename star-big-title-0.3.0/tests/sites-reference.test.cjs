'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),os=require('node:os')
const lib=require('../src/site-library.cjs')
const rules=require('../src/site-rules.cjs')
const text=require('../src/site-names.cjs')
function places(){
 const refs=[]
 for(const [system,body] of [['Stanton','Daymar'],['Nyx','Nyx I'],['Pyro','Pyro1']]){
  for(let i=0;i<140;i++)refs.push({Lifecycle:'active',System:system,Planet:body,PoiName:system+' Survey Site '+i,Type:'Survey Site',Latitude:-14,Longitude:98})
 }
 return refs
}
test('local catalogue checks active, single names and retains known systems only',()=>{
 const input=places()
 input.push({...input[2],PoiName:'Old bunk (closed)'},{...input[6],PoiName:'<video>'},{...input[1],Lifecycle:'disabled'},input[0])
 const rows=lib.extract(input)
 assert.equal(rows.length,419)
 const merged=lib.prepare(rows,{},1)
 assert.equal(merged.rows.length,419)
 assert.ok(merged.rows.every(p=>/[\u3400-\u9fff]/.test(p[1])))
 assert.ok(merged.rows.some(p=>p[3]==='Pyro I'))
 assert.equal(merged.rows.find(p=>p[0]==='Stanton Survey Site 2')[6],-14)
 assert.throws(()=>lib.extract(input.slice(0,120)))
 assert.throws(()=>lib.prepare([...rows,rows[0]],{},1))
 assert.throws(()=>lib.prepare([...rows,['<img>','nyx','Nyx I','Survey Site',0,0]],{},11))
})
test('optional names can be added and removed, and never become invented game IDs',()=>{
 const ref={display_name:'Nyx Survey Site 2'}
 const dict={TestLocalOnly:{en:'Synthetic outpost 17',zh:'测试哨站 17'}}
 try{
  rules.index(dict,lib.prepare(lib.extract(places()),dict,2).rows)
  assert.equal(rules.entry(ref).system,'nyx')
  assert.ok(!rules.entry(ref).id)
  assert.equal(rules.kind(ref,'Nyx'),'surface')
  assert.equal(rules.kind(ref,'Pyro'),'')
  assert.equal(rules.entry({id:'TestLocalOnly'}).zh,'测试哨站 17')
  assert.equal(rules.entry({id:'Stanton3_Area18'}).zh,'十八区')
 }finally{rules.index()}
 assert.equal(rules.entry(ref),undefined)
 assert.equal(rules.entry({id:'TestLocalOnly'}),undefined)
})
test('site nicknames, QV families, and station suffixes remain distinct',()=>{
 assert.equal(text.canonical('HUR-L1-A Green Glade Station'),'HUR-L1 Green Glade Station')
 assert.equal(text.canonical('Nyx Gateway (Magnus)'),'Nyx Gateway')
 assert.equal(text.canonical('Gateway Station Pyro'),'Pyro Gateway')
 assert.notEqual(text.translated('Shubin Depot'),text.translated('Shubin Storage'))
 for(const [id,zh] of [['Nyx_Kaboos_136','QV 物流站'],['Nyx_TSG_QVExtractionStation_037','QV 提取站'],['AsteroidClusterBase_Nyx_Rockcracker_007','QV 破碎站']]){
  assert.equal(rules.kind({id},'Nyx'),'nyx')
  assert.equal(rules.entry({id}).zh,zh)
  assert.equal(rules.entry({id}).id,id)
 }
})
test('sync rejects changed dictionaries, preserves local references and sends no game data',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sl-sites-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const calls=[]
 const store=lib.create({dir,apply:()=>assert.fail('invalid update was applied'),fetcher:async(url,opts)=>{
  calls.push(url);assert.equal(opts.method,'GET');assert.equal(opts.credentials,'omit')
  assert.equal(opts.redirect,'manual');assert.equal(opts.body,undefined)
  return new Response(JSON.stringify({fake:true}))
 }})
 assert.equal(store.describe().state,'local')
 assert.equal(calls.length,0)
 assert.equal((await store.sync()).state,'unverified')
 assert.deepEqual(calls,['https://raw.githubusercontent.com/GrakePch/star-big-title/v0.3.0/src/data/locations.json'])
 assert.deepEqual(store.snapshot('0'),null)
 assert.deepEqual(fs.readdirSync(dir),[])
})
