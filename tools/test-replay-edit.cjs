'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {fixture,panelSrc,out,folder}=require('./test-replay-platform.cjs')
const store=require('../star-big-title-0.3.0/src/replay-store.cjs')
const events=require('../star-big-title-0.3.0/src/replay-events.cjs')
const edit=require('../star-big-title-0.3.0/src/replay-edit.cjs')

async function scenario(){
 let t=0
 const live=store.recorder({folder,panelSrc,clock:()=>t})
 assert.ok(live.start('both'))
 const a={w:926,h:428,form:'phone',lang:'zh',pin:'auto',edition:'plus',page:'home',boot:0}
 const b={...a,w:1366,h:768,form:'desktop'}
 const model=fixture(),c=model.context,f=model.flags,s=model.defense,l=model.location,q=model.quantum
 c.missileKnown=true
 c.lamps={misl:'NOMINAL',pwr:'NOMINAL',wpn:'NOMINAL',shld:'NOMINAL',hit:'NOMINAL',radr:'NOMINAL',qdrv:'NOMINAL',cool:'NOMINAL',thr:'NOMINAL'}
 live.signal(3,{kind:'connected',paired:true})
 for(t=0;t<32000;t+=20){
  const seated=t>=1000&&t<29200
  c.motion=seated?'SEATED':'ON_FOOT'
  f.hasVehicle=t>=1000&&t<29200
  f.onFoot=!seated
  a.idle=b.idle=false
  if(t>=30400)l.walkingArea='public'
  c.power.weapon=t<2000||t>=2500
  c.gear=t<2620?'DEPLOYED':t<3100?'RETRACTING':'RETRACTED'
  model.flight.heading=Math.round(60+t/170)
  model.flight.speedMps=seated?Math.max(8,195+Math.round(80*Math.sin(t/880))):0
  if(t>=3500&&t<15400)q.dest='Area18'
  else delete q.dest
  q.state=t<3500?'IDLE':t<6200?'ALIGNING':t<14100?'TRAVELING':t<15400?'COOLDOWN':'IDLE'
  q.spool=Math.min(1,Math.max(0,(t-3500)/1300))
  q.calibration=Math.min(1,Math.max(0,(t-3900)/1700))
  if(t>=6200&&t<14100){
   q.travelProgress=Math.min(1,(t-6200)/7800)
   q.remainingM=(1-q.travelProgress)*15904000000
   q.etaSeconds=(14100-t)/1000
  }else{delete q.travelProgress;delete q.remainingM;delete q.etaSeconds}
  if(t>=14100)l.map={system:'stanton',body:'ArcCorp',place:'Area18',zh:'18区',level:'city'}
  if(t===15700)a.page='combat'
  if(t===16000)b.page='combat'
  if(t===16600)live.event('phone',{action:{key:'gear',x:155,y:822}})
  if(t===22500)live.event('desktop',{action:{key:'weapon',x:510,y:138}})
  c.lamps.misl=t>=17960&&t<21800?'MAJOR_FLASHING':'NOMINAL'
  c.lamps.hit=t>=18800&&t<19120?'MINOR_FLASHING':'NOMINAL'
  s.shield=t<18800?88:t<19800?66:t<20800?40:t<23100?0:Math.min(100,(t-23100)/51)
  s.faces=[s.shield,Math.min(100,s.shield+8),72,64]
  c.lamps.cool=t>=19940&&t<19980?'MAJOR_ON':'NOMINAL' // 40 ms pulse inside one 100 ms gauge bin
  c.lamps.radr=t>=20400&&t<21300?'MINOR_ON':'NOMINAL'
  c.lamps.thr=t>=22100&&t<24600?'MAJOR_FLASHING':'NOMINAL'
  c.lamps.shld=t>=22000&&t<24000?'MINOR_ON':'NOMINAL'
  if(t>=25100){a.page='cargo';b.page='home'}
  live.event('phone',a);live.event('desktop',b)
  model.timestamp+=20
  live.frame(model,3)
  if(t%100===0)live.tick()
  if(t%500===0)await new Promise(resolve=>setImmediate(resolve))
 }
 await live.stop()
 return live.latest()
}
async function markers(reader,zh=true){
 const scan=events.pages(reader,zh)
 let i=0,result=[]
 while(i!==null){
  const r=await scan(i)
  assert.ok(!r.truncated);result.push(...r.rows)
  i=r.next
 }
 return result
}
module.exports={markers,scenario}
if(require.main===module){
test('timeline tags instrument signals, does not invent a lock from MISL or a fault from a power switch',async()=>{
 const file=await scenario(),reader=await store.open(file,panelSrc)
 try{
  const rows=await markers(reader)
  fs.writeFileSync(path.join(out,'replay-timecodes.json'),JSON.stringify(rows,null,2))
  const at=(t,tag,name,via)=>rows.find(x=>x[0]===t&&x[1]===tag&&x[2].includes(name)&&(!via||x[4]===via))
  assert.ok(at(1000,'seat','入座'))
  assert.ok(at(29200,'seat','离座'))
  assert.ok(at(30400,'seat','离舰','calc'))
  assert.ok(at(3500,'qt','目标')&&at(6200,'qt','进入量子')&&at(14100,'qt','退出量子'))
  assert.ok(rows.some(x=>x[1]==='qt'&&x[2].includes('校准完成')))
  assert.ok(rows.some(x=>x[1]==='nav'&&x[0]===14100&&x[3].includes('18')))
  assert.ok(at(17960,'missile','亮起')&&at(21800,'missile','解除'))
  assert.ok(at(18800,'shield','疑似','calc')&&at(20800,'shield','归零'))
  assert.ok(at(19940,'fault','冷却告警亮起')&&at(19980,'fault','冷却告警解除'))
  assert.ok(!rows.some(x=>x[1]==='fault'&&x[2].includes('武器')))
  assert.ok(!rows.some(x=>x[2].includes('锁定')))
  assert.equal(rows.filter(x=>x[1]==='touch').length,2)
  const en=await markers(reader,false)
  assert.equal(rows.length,en.length)
  console.log('markers',rows.length,new Set(rows.map(e=>e[1])))
 }finally{await reader.close()}
})
test('no departure on standing up inside hangar; missing lamps never report a false clear',()=>{
 const m=fixture(),log=[],watch=events.detector(true,e=>log.push(e))
 m.context.lamps.misl='MAJOR_FLASHING'
 watch.observe(0,m)
 watch.observe(200,{...m,context:{...m.context,missileKnown:false,lamps:{misl:'NOMINAL'}}})
 watch.observe(330,{...m,context:{...m.context,lamps:{}}})
 watch.observe(500,{...m,flags:{hasVehicle:false},context:{motion:'ON_FOOT'},location:{walkingArea:'hangar'}})
 assert.equal(log.filter(x=>x[1]==='missile').length,1)
 assert.ok(!log.some(x=>x[2].includes('离舰')))
})
test('range validation and original file preservation, seam snapshots, partial recoverability and split outputs',async()=>{
 const file=await scenario(),original=fs.readFileSync(file),reader=await store.open(file,panelSrc)
 try{
  for(const bad of [[],[[1,1]],[[20000,999999]],[[50,120],[100,180]],[[101.2,900]],[['1',5]],[[1,3,4]],Array(65).fill([0,4])]){
   const result=await edit.save({archive:reader,ranges:bad,folder,mode:'join'})
   assert.equal(result.ok,false)
  }
  const ranges=[[16600,24400],[2900,11540]]
  const result=await edit.save({archive:reader,ranges,folder,mode:'join'})
  assert.ok(result.ok&&result.saved.length===1)
  const output=path.join(folder,result.saved[0].name)
  const clipped=await store.open(output,panelSrc)
  try{
   assert.equal(clipped.info.length,16440);assert.equal(clipped.info.complete,true)
   assert.deepEqual(clipped.info.starts,[0,7100,8640,12040])
   const headers=await clipped.get(2)
   assert.equal(headers[0][0],8640)
   assert.equal(headers[0][3].page,'combat')
   assert.equal(headers[0][5+clipped.info.keys.indexOf('location')].map.place,'Area18')
   assert.equal(headers[0][5+clipped.info.keys.indexOf('defense')].shield,88)
   assert.ok(headers.some(x=>x[0]===8640&&x[1]==='p'))
   const log=await markers(clipped)
   assert.ok(log.some(x=>x[1]==='clip'&&x[0]===8640))
   assert.ok(!log.some(x=>x[1]==='qt'&&x[2].includes('退出')))
   assert.ok(log.some(x=>x[1]==='missile'&&x[0]===10000))
  }finally{await clipped.close()}
  const split=await edit.save({archive:reader,ranges,folder,mode:'split'})
  assert.ok(split.ok&&split.saved.length===2)
  for(const i of [0,1]){
   const piece=await store.open(path.join(folder,split.saved[i].name),panelSrc)
   assert.equal(piece.info.length,i===0?8640:7800)
   await piece.close()
  }
  assert.ok(fs.readFileSync(file).equals(original))
 }finally{await reader.close()}
})
}
