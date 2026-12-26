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
test('each fault has a cue and the approved double chime can cover all groups. Proximity never plays rejected recordings',t=>{
 const bank=open(fixture(t)),pcm=Buffer.alloc(6400).toString('base64')
 const f={powerAlarm:'phone',radarAlarm:'computer',traffic:'computer',proximity:'phone'}
 assert.deepEqual(bank.active(f),{...f,proximity:'off'})
 assert.ok(bank.playback('powerAlarm').length>9000);assert.notEqual(bank.playback('radarAlarm'),bank.playback('system'))
 assert.ok(bank.change('system','voice','warning'))
 assert.equal(bank.playback('radarAlarm'),bank.playback('system'))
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

test('sound choices persist without deleting personal recordings. Cabin files include bookends and fit the phone transport',t=>{
 const dir=fixture(t), clips=open(dir), sample=Buffer.alloc(8000).toString('base64')
 const voices=require('../src/boarding-voices.cjs')
 assert.equal(clips.list().eject.voice,'factory')
 for(const [className,variant] of [['RSI_Polaris','navy-b'],['ORIG_600i','evac-cabin'],['ORIG_890Jump','evac-cabin'],['DRAK_Ironclad_Assault','evac-general'],['','evac-general']]){
  const pcm=voices.sample(variant)
  assert.ok(pcm&&clips.playback('eject',{className})===pcm,className||'unknown class')
 }
 assert.ok(clips.change('eject','voice','evac'))
 assert.ok(open(dir).playback('eject').length>30000)
 assert.ok(clips.change('eject','clip',sample));assert.equal(open(dir).playback('eject'),sample)
 assert.ok(clips.change('eject','voice','original'));assert.equal(open(dir).playback('eject'),null)
 assert.ok(clips.change('eject','voice','custom'));assert.equal(open(dir).playback('eject'),sample)
 assert.equal(clips.change('eject','voice','invalid'),false)
 assert.ok(clips.change('cabinPA','clip',Buffer.alloc(177600).toString('base64')))
 assert.equal(clips.change('cabinPA','clip',Buffer.alloc(177602).toString('base64')),false)
 const raw=Buffer.from(open(dir).playback('cabinPA'),'base64')
 assert.ok(raw.length<=320000&&raw.length>270000)
 assert.deepEqual(raw.subarray(0,65600),raw.subarray(raw.length-65600))
})
