'use strict'
// Pure JS lifecycle regression. The injected fake engine never opens a microphone.
// Simulated time exercises timers and session lifetimes, not OS speech engine cost.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {device,active,method,off}=require('./test-voice-input.cjs')
async function main(){
 const samples={}
 for(const [name,prefs] of Object.entries({off,manual:method,continuous:active})){
  const d=device()
  if(name!=='off')assert.equal((await d.service.run('apply',prefs)).ok,true)
  if(name==='continuous')await d.indicate('ready')
  let maxScheduled=0
  for(let i=0;i<60;i++){
   d.advance(60*1000)
   maxScheduled=Math.max(maxScheduled,d.jobs.size)
  }
  samples[name]={minutes:60,helperStarts:d.listeners.length,
   open:d.listeners.filter(x=>!x.closed).length,maxScheduled,phase:d.service.summary().phase}
  assert.equal(samples[name].helperStarts,Number(name==='continuous'))
  assert.equal(samples[name].open,Number(name==='continuous'))
  assert.equal(maxScheduled,Number(name!=='off'))
  assert.equal(d.logs.length,0)
  d.service.close()
  assert.equal(d.jobs.size,0)
  assert.ok(d.listeners.every(x=>x.closed))
 }
 const d=device()
 for(let i=0;i<1000;i++){
  d.advance(1000) // Intentional 980 ms refractory period after a result.
  assert.ok((await d.service.run('apply',i%2?method:active)).ok)
  if(i%2)assert.ok(d.service.wake('key'))
  await d.indicate('ready')
  if(i%2)d.advance(6000)
  else await d.indicate('伊森')
  assert.ok((await d.service.run('restrict',i%2?'manual':'continuous')).ok)
  assert.ok(d.listeners.at(-1).closed)
  // Late results from a cancelled session must not trigger a command.
  d.listeners.at(-1).emit('match',{id:'gear.up'})
  assert.ok((await d.service.run('off')).ok)
  assert.equal(d.jobs.size,0)
 }
 d.service.close()
 samples.cycles={iterations:1000,open:d.listeners.filter(j=>!j.closed).length,
  actions:d.logs.length,scheduled:d.jobs.size}
 assert.deepEqual(samples.cycles,{iterations:1000,open:0,actions:0,scheduled:0})
 if(process.env.SL_QA_CAPTURE){
  const folder=path.resolve(process.env.SL_QA_CAPTURE)
  fs.mkdirSync(folder,{recursive:true})
  fs.writeFileSync(path.join(folder,'voice-idle-simulated.json'),JSON.stringify(samples,null,2)+'\n')
 }
 console.log(JSON.stringify(samples))
}
main().catch(e=>{console.error(e);process.exitCode=1})
