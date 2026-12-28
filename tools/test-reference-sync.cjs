'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {create,intervals,validPolicy}=require('../star-big-title-0.3.0/src/reference-sync.cjs')
const base=path.resolve('out/isolated-test')
fs.mkdirSync(base,{recursive:true})
function provider({dir=fs.mkdtempSync(path.join(base,'ref-')),onChange,fuel}={}){
 const system={dir,time:1788000000000,access:true,visible:true,log:[],bad:new Set(),cache:{},steps:{},build:13486822}
 const track=async k=>{
  system.log.push(k)
  if(system.steps[k])await system.steps[k]()
  if(system.bad.has(k))throw Error(k)
  system.cache[k]=system.time
 }
 const at=k=>system.cache[k]||0
 const make=()=>create({fuel,
  dir,now:()=>system.time,enabled:()=>system.access,visible:()=>system.visible,onChange,
  readBuild:async()=>13486822,
  clocks:{
   describe:()=>({verse:{count:467,at:at('clocks')},nyx:{count:38,at:at('clocks')}}),
   sync:async()=>{await track('clocks');return {verse:{state:'synced'},nyx:{state:'synced'}}}
  },
  sites:{describe:()=>({at:at('sites'),labels:521}),sync:async()=>{await track('sites');return {state:'synced'}}},
  contracts:{summary:()=>at('contracts')?{linked:361}:null,refresh:async()=>{await track('contracts');return {linked:361}}},
  panel:()=>({
   mining:{read:()=>at('mining')?{at:at('mining'),heads:Array(14)}:null,update:async()=>{await track('mining');return {at:at('mining')}}},
   prices:{status:()=>({updated:at('prices')}),refresh:async()=>{await track('prices');return true}},
   arms:{status:()=>({updatedAt:at('arms'),gunCount:138,shipCount:191,baseCount:65,build:'5.0.0-LIVE.13468618',gameBuild:system.build,comparison:'older'}),
    setGameBuild:v=>system.build=v,refresh:async()=>{await track('arms');return {}}}
  }),
  timers:{setTimeout:()=>({}),setInterval:()=>({}),clearInterval:()=>{},clearTimeout:()=>{}}
 })
 return Object.assign(system,{make,added:n=>system.time+=n*60000})
}
async function main(){
 const daily=provider(),clock=daily.make()
 clock.start()
 await clock.check()
 const priceChecks=()=>daily.log.filter(k=>k==='prices').length
 assert.equal(priceChecks(),1)
 daily.added(1439);await clock.check();assert.equal(priceChecks(),1)
 daily.added(1);await clock.check();assert.equal(priceChecks(),2)
 clock.change({minutes:0,sites:false})
 daily.added(1441);await clock.check();assert.equal(priceChecks(),2)
 await clock.handle('now','prices');assert.equal(priceChecks(),3)
 const p=provider(),d=p.make()
 assert.equal(d.handle('read'),null)
 p.access=false;d.start();await d.check();assert.deepEqual(p.log,[])
 p.access=true;p.visible=false;d.start();d.start()
 await d.check()
 assert.deepEqual(p.log,['clocks'])
 p.visible=true;await d.check()
 assert.deepEqual(p.log,['clocks','arms','mining','prices'])
 p.added(29);await d.check();assert.equal(p.log.length,4)
 p.added(1);await d.check();assert.equal(p.log.length,4)
 assert.equal(d.describe().source.prices.every,1440)
 p.added(450);await d.check();assert.deepEqual(p.log.slice(-2),['prices','mining'])
 assert.equal(p.log.filter(k=>k==='prices').length,1)
 assert.equal(p.log.filter(k=>k==='arms').length,1)
 p.added(960);await d.check();assert.deepEqual(p.log.slice(-3),['arms','mining','prices'])
 for(const minutes of intervals)assert.ok(validPolicy({sites:false,minutes}))
 for(const minutes of [true,'60',Math.PI,29,null,{},NaN,-4])assert.ok(!validPolicy({sites:false,minutes}))
 d.change({minutes:0,sites:false});const seen=p.log.length
 p.added(10080);await d.check();assert.equal(p.log.length,seen)
 for(const k of ['__proto__','timer','constructor',true])await d.handle('now',k)
 assert.equal(p.log.length,seen)
 await d.handle('now','all')
 assert.equal(p.log.length,seen+5);assert.ok(!p.log.includes('sites'))
 assert.equal(d.describe().source.contracts.count,361)
 await d.handle('now','sites');assert.equal(p.log.at(-1),'sites')
 d.change({minutes:60,sites:true});p.visible=false
 p.added(59);await d.check();const before=p.log.length
 p.added(1);await d.check();assert.equal(p.log.length-before,5)
 const last=d.describe().source.mining.at
 p.added(61);p.bad.add('mining');await d.check()
 assert.equal(d.describe().source.mining.at,last);assert.ok(d.describe().source.mining.failed)
 d.close()
 const e=p.make();e.start();assert.equal(e.describe().minutes,60);assert.ok(e.describe().sites)
 assert.ok(e.describe().source.mining.failed);const length=p.log.length
 await e.check();assert.equal(p.log.length,length)
 p.bad.clear();p.added(61)
 let unblock
 p.steps.clocks=()=>new Promise(r=>unblock=r)
 const queue=e.check()
 await new Promise(setImmediate)
 assert.equal(queue,e.handle('now','all'))
 assert.equal(e.describe().busy,true)
 e.change({minutes:0,sites:true});unblock();await queue
 assert.deepEqual(p.log.slice(length),['clocks'])
 e.cleared();assert.equal(e.describe().sites,false)
 delete p.steps.clocks;await e.handle('now','mining')
 assert.equal(e.describe().source.mining.failed,false)
 e.close();assert.equal(e.handle('now','all'),null)
 const file=path.join(p.dir,'reference-sync-v1.json')
 assert.ok(!fs.readFileSync(file,'utf8').includes('13486822'))
 fs.writeFileSync(file,'{}')
 const f=p.make();f.start()
 assert.equal(f.describe().minutes,0);assert.equal(f.describe().sites,false);f.close()
 const g=provider(),h=g.make();h.start();g.steps.arms=()=>{h.close()}
 await h.handle('now','all');assert.deepEqual(g.log,['clocks','arms'])
 console.log('PASS startup gate, intervals, opt-in, no panel, on-demand, manual only, persistence, invalid settings, concurrency, interrupted run, old data, next retry and shutdown')
}
module.exports={provider}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
