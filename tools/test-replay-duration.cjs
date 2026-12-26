'use strict'
// Simulated wall clock. Disk writes, random-access reads and exports use
// the actual file format. Keep all temporary files inside the isolated QA root.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {test}=require('node:test'),{setTimeout:delay}=require('node:timers/promises')
const {fixture,panelSrc}=require('./test-replay-platform.cjs')
const store=require('../star-big-title-0.3.0/src/replay-store.cjs')
const edit=require('../star-big-title-0.3.0/src/replay-edit.cjs')
const root=path.resolve(__dirname,'../out/isolated-test')

function journal(t){
 fs.mkdirSync(root,{recursive:true})
 const folder=fs.mkdtempSync(path.join(root,'slrec-duration-'))
 let time=0
 const rec=store.recorder({folder,panelSrc,clock:()=>time})
 const arm=()=>{
  assert.equal(rec.start('both'),true)
  rec.signal(3,{kind:'connected',paired:true})
  const card={form:'phone',page:'home',w:926,h:428,pin:'auto',edition:'plus',lang:'zh',boot:0}
  rec.event('phone',card)
  rec.event('desktop',{...card,form:'desktop',w:1366,h:768})
 }
 t.after(async()=>{
  await rec.stop()
  const full=fs.realpathSync(folder)
  assert.equal(path.dirname(full),fs.realpathSync(root))
  assert.match(path.basename(full),/^slrec-duration-[a-zA-Z0-9]+$/)
  assert.equal(fs.lstatSync(folder).isDirectory(),true)
  fs.rmSync(folder,{force:true,recursive:true,maxRetries:3})
 })
 return {folder,arm,rec,at:ms=>{time=ms}}
}

test('24 hours of telemetry at one frame per second, then read, seek and trim 64 ranges',async t=>{
 const {rec,folder,at,arm}=journal(t)
 const m=fixture()
 arm()
 const start=performance.now(),cpu=process.cpuUsage()
 for(let i=0;i<86400;i++){
  at(1000*i)
  m.flight.heading=i%360
  m.flight.speedMps=144+i%192
  m.timestamp+=1000
  rec.frame(m,3)
  rec.tick()
  if(i%1800===0){
   rec.event('phone',{action:{key:'panel',x:560,y:68}})
   rec.event('desktop',{action:{key:'panel',x:640,y:84}})
  }
  if(i%240===239){
   assert.ok(rec.started(),rec.read().issue)
   await delay(1)
  }
 }
 at(store.maxTime)
 rec.tick()
 assert.equal(rec.started(),false)
 await rec.stop()
 const file=await rec.latest(),info=rec.read(),use=process.cpuUsage(cpu)
 t.diagnostic(JSON.stringify({total:info.length,frames:info.frames,kb:info.kb,simulated:true,wallSeconds:+((performance.now()-start)/1000).toFixed(2),cpuSeconds:+((use.user+use.system)/1e6).toFixed(2)}))
 assert.equal(info.issue,'limit')
 assert.equal(info.frames,86400)
 const full=fs.readFileSync(file)
 const archive=await store.open(file,panelSrc)
 try{
  assert.equal(archive.info.length,store.maxTime)
  assert.equal(archive.info.seen,3)
  assert.equal(archive.info.complete,true)
  assert.equal(archive.info.starts.length,8640)
  for(const i of [0,1,1200,4892,8639]){
   const rows=await archive.get(i)
   assert.equal(rows[0][0],i*10000)
   assert.equal(rows[0][1],'k')
  }
  const ranges=Array.from({length:64},(_,i)=>[i*1350000+1348075,(i+1)*1350000]).reverse()
  const dest=path.join(folder,'exports')
  for(const mode of ['join','split']){
   const result=await edit.save({archive,folder:dest,mode,ranges})
   assert.ok(result.ok,result.problem)
   assert.equal(result.saved.length,mode==='join'?1:64)
   for(const row of result.saved){
    const clip=await store.open(path.join(dest,row.name),panelSrc)
    try{
     assert.equal(clip.info.complete,true)
     assert.equal(clip.info.length,1925*(mode==='join'?64:1))
     assert.equal(clip.info.seen,3)
     for(let i=0;i<clip.info.starts.length;i++)assert.ok((await clip.get(i)).length>0)
    }finally{await clip.close()}
   }
  }
  const extra=await edit.save({archive,folder:dest,mode:'join',ranges:[...ranges,[0,100]]})
  assert.equal(extra.problem,'select')
  assert.equal(fs.readdirSync(dest).length,65)
  assert.ok(fs.readFileSync(file).equals(full))
 }finally{await archive.close()}
})

test('interrupted writer keeps the last full line, stops on I/O failure, then accepts a new session',async t=>{
 const {rec,at,arm}=journal(t)
 const original=fs.createWriteStream
 let writer
 const mock=t.mock.method(fs,'createWriteStream',(...args)=>(writer=original(...args)))
 arm()
 mock.mock.restore()
 const m=fixture()
 for(let i=0;i<148;i++){
  at(i*100)
  m.flight.speedMps=i+1
  rec.frame(m,3);rec.tick()
 }
 await new Promise(resolve=>writer.write('',resolve))
 const stopped=new Promise(resolve=>writer.once('close',resolve))
 writer.destroy(Object.assign(Error('simulated-out-of-space'),{code:'ENOSPC'}))
 await stopped
 assert.equal(rec.read().issue,'disk')
 assert.equal(rec.started(),false)
 const file=await rec.latest()
 fs.appendFileSync(file,'[14700,"d",3,0,"truncated')
 const originalSize=fs.statSync(file).size
 const archive=await store.open(file,panelSrc)
 try{
  assert.equal(archive.info.complete,false)
  assert.ok(archive.info.length>=13500&&archive.info.length<=14700)
  assert.equal(archive.info.seen,3)
  const last=await archive.get(archive.info.starts.length-1)
  assert.equal(last.at(-1)[0],archive.info.length)
  assert.equal(fs.statSync(file).size,originalSize)
  t.diagnostic('Last playable timestamp '+archive.info.length+' ms')
 }finally{await archive.close()}
 arm()
 assert.equal(rec.read().issue,'')
 at(15100)
 rec.frame(m,3)
 await rec.stop()
 const next=await rec.latest()
 assert.notEqual(next,file)
 const other=await store.open(next,panelSrc)
 try{assert.equal(other.info.complete,true)}finally{await other.close()}
})
