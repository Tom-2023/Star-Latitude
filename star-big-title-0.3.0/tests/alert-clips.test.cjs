'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {open,titleKeys}=require('../src/alert-clips.cjs')
const {order}=require('../src/alert-policy.cjs')
const fixture=t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'star-latitude-test-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 return dir
}
test('fresh and upgrading users keep original sound, four separate title switches and file overrides survive reopen',t=>{
 const dir=fixture(t),data=open(dir),silence=Buffer.alloc(3200).toString('base64')
 assert.equal(Object.keys(data.list()).length,order.length+4)
 for(const k of titleKeys)assert.equal(data.adjust(k,42),42)
 assert.ok(data.change('military','level',50))
 assert.ok(data.change('military','clip',silence))
 assert.ok(data.change('cinematic','on',false))
 const next=open(dir)
 assert.deepEqual(titleKeys.map(k=>next.adjust(k,42)),[42,0,21,42])
 assert.equal(next.titleMix().military.pcm,silence)
 assert.ok(!JSON.stringify(next.list()).includes(silence))
 assert.equal(next.change('military','clip',null).military.level,50)
 assert.equal(open(dir).clip('military'),null)
})
test('declined alarms have no automatic fallback to rejected recordings',t=>{
 const bank=open(fixture(t)),pcm=Buffer.alloc(6400).toString('base64')
 const f={powerAlarm:'phone',radarAlarm:'computer',traffic:'computer',proximity:'phone'}
 assert.deepEqual(bank.active(f),{powerAlarm:'off',radarAlarm:'off',traffic:'computer',proximity:'off'})
 assert.ok(bank.change('system','clip',pcm));assert.ok(bank.list().powerAlarm.group)
 assert.ok(bank.change('system','level',80));assert.ok(bank.change('powerAlarm','level',50))
 assert.equal(bank.adjust('powerAlarm',40),16)
 assert.ok(bank.change('radarAlarm','level',0))
 assert.deepEqual(bank.active(f),{...f,radarAlarm:'off',proximity:'off'})
 assert.ok(bank.change('powerAlarm','clip',pcm))
 assert.ok(bank.change('system','clip',null))
 assert.equal(bank.clip('powerAlarm'),pcm);assert.equal(bank.clip('radarAlarm'),null)
})
test('disallow unexpected fields, traversal, invalid lengths and oversized files; a single corrupt file is isolated',t=>{
 const dir=fixture(t),data=open(dir)
 for(const [k,f,v] of [['../../outside','level',1],['fire','on',false],['fire','level',101],['fire','level','10'],['system','clip',Buffer.alloc(3199).toString('base64')],['qtTicks','clip',Buffer.alloc(28802).toString('base64')],['gearDown','clip',Buffer.alloc(320002).toString('base64')],['gearDown','clip','?'.repeat(2000)]]){
  assert.equal(data.change(k,f,v),false)
 }
 assert.ok(data.change('engineering','level',30))
 assert.ok(data.change('gearUp','clip',Buffer.alloc(320000).toString('base64')))
 fs.writeFileSync(path.join(dir,'AlertClips','gearUp.json'),'bad')
 assert.equal(open(dir).adjust('engineering',90),27)
 assert.equal(open(dir).clip('gearUp'),null)
})
