'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os'),{test}=require('node:test')
const store=require('../star-big-title-0.3.0/src/replay-store.cjs')
const schema=require('../star-big-title-0.3.0/src/replay-codec.cjs')
const panelSrc=path.resolve('MERIDIAN-1.2/app/src')
const secret='private-secret-73f9'
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'flight-'))
const sample=()=>({source:'live',session:secret,raw:secret,username:secret,host:secret,auth:secret,frameSeq:18342,timestamp:1793745034267,bootAt:1793745025462,
 ship:{name:secret,className:'RSI_Polaris',makerKey:'rsi',shipId:secret,manufacturer:secret},
 flags:{hasVehicle:true,landed:false},flight:{speedMps:244,heading:75,radarAltitude:189,altitude:316,masterMode:'NAV',ignored:secret},
 resources:{h2:51,qf:87},wallet:{total:'72838383',rows:[[0,'72838383','8878832234']]},
 context:{motion:'SEATED',seatName:secret,role:'PILOT',power:{engine:true},gear:'DEPLOYED',lamps:{misl:'NOMINAL'},playerName:secret},
 defense:{faces:[42,63,66,87],hull:98,shield:48},location:{map:{system:'stanton',body:'Crusader',place:'Orison',site:secret},port:{name:secret},localService:true},
 reports:[{t:secret}],contract:{title:secret,giver:secret,id:secret,objective:secret},
 weapons:{list:[{name:'PyroBurst Scattergun',ready:true},{name:secret}],countermeasures:[{type:'NOISE',amount:4}]},
 quantum:{state:'IDLE',dest:secret},telemetry:{serverFps:17.87,ping:84}})
const event={page:'combat',form:'phone',w:864,h:393,pin:'combat',lang:'zh',crew:secret,unrelated:secret}
function start(mode){
 let now=0
 const r=store.recorder({folder,panelSrc,clock:()=>now})
 assert.ok(r.start(mode))
 return {r,to:t=>{now=t}}
}
test('positive selection from actual instrument schema, no arbitrary strings or original callsigns',()=>{
 const c=schema.build(panelSrc),packet=c.capture(sample())
 const flat=JSON.stringify(packet)
 assert.doesNotMatch(flat,/private-secret-73f9|72838383|17937450|callSign|session|wallet|contract|player|address|credential|auth/i)
 assert.match(flat,/PyroBurst/);assert.match(flat,/Polaris/);assert.match(flat,/Orison/)
 assert.equal(schema.view({form:'desktop',w:-2,h:1080}),undefined)
 assert.equal(schema.pulse({key:'malicious',x:100,y:106}),undefined)
 assert.ok(!JSON.stringify(schema.view(event)).includes(secret))
})
for(const mode of ['desktop','phone','both'])test(mode+' selection, timing, safety and recovery',async()=>{
 const {r,to}=start(mode),mask=store.maskOf(mode)
 assert.ok(!r.start('both'))
 r.event('phone',event)
 r.event('desktop',{...event,w:1920,h:1080,form:'desktop',pin:'mining'})
 const m=sample()
 for(let i=0;i<1200;i++){
  to(i*20);m.flight.speedMps=i;m.timestamp+=20
  r.frame(m,3);r.tick()
  if(i===130)for(const v of schema.tracks)r.event(v,{action:{key:'gear',x:154,y:846,leaked:secret}})
 }
 await r.stop()
 assert.equal(r.read().frames,240)
 assert.ok(!r.started())
 assert.equal(r.read().seen,mask)
 const path=await r.latest(),raw=fs.readFileSync(path,'utf-8')
 assert.ok(!raw.includes(secret))
 assert.ok(!raw.includes('72838383'))
 assert.equal(raw.includes('"form":"phone"'),mode!=='desktop')
 assert.equal(raw.includes('"form":"desktop"'),mode!=='phone')
 const reader=await store.open(path,panelSrc)
 assert.equal(reader.info.mode,mode);assert.equal(reader.info.length,23980);assert.equal(reader.info.complete,true)
 assert.deepEqual(reader.info.starts,[0,10000,20000])
 let seen=[false,false]
 for(let i=0;i<3;i++){
  const rows=await reader.get(i)
  assert.equal(rows[0][1],'k')
  if(i>0){
   const flight=rows[0][5+reader.info.keys.indexOf('flight')]
   assert.equal(flight.speedMps,i*500)
  }
  for(const row of rows)if(row[1]==='p')seen[row[2]]=true
 }
 assert.deepEqual(seen,[mode!=='desktop',mode!=='phone'])
 await assert.rejects(reader.get(77));await reader.close()
 const interrupted=path.replace('.slrec','-partial.slrec')
 fs.writeFileSync(interrupted,raw.split('\n').slice(0,-2).join('\n')+'\n[24000,"d",1,')
 const bad=await store.open(interrupted,panelSrc)
 assert.equal(bad.info.complete,false)
 assert.ok((await bad.get(2)).length>0)
 await bad.close()
})
test('disconnected displays record a gap; unrelated track cannot create frames',async()=>{
 const {r,to}=start('phone'),m=sample()
 r.frame(m,2);assert.equal(r.read().seen,0);r.frame(m,1)
 to(2100);r.tick()
 to(2600);r.frame(m,2)
 await r.stop()
 const file=await r.latest()
 const text=fs.readFileSync(file,'utf8')
 assert.match(text,/\[2100,"z"\]/)
 assert.equal(r.read().frames,1)
})
test('invalid files, prototype keys and remote paths',async()=>{
 for(const [i,s] of ['<svg onload=alert()>','["StarLatitude.Instruments",2,"both",100]\n','["StarLatitude.Instruments",1,"phone",100]\n[0,"k",0,null,null]\n[1,"v",1,{}]\n','["StarLatitude.Instruments",1,"both",100]\n[100,"k",0,null,null]\n','["StarLatitude.Instruments",1,"both",100]\n[0,"k",0,null,null]\n[2,"v",0,{}]\n[1,"x"]\n'].entries()){
  const file=path.join(folder,'invalid'+i+'.slrec')
  fs.writeFileSync(file,s)
  await assert.rejects(store.open(file,panelSrc))
 }
 await assert.rejects(store.open('\\\\host\\unsafe.slrec',panelSrc))
 const attack=JSON.parse('{"__proto__":{"polluted":true},"w":1000,"h":500,"form":"phone","page":"alert(1)"}')
 assert.deepEqual(schema.view(attack),{w:1000,h:500,form:'phone'})
 assert.equal({}.polluted,undefined)
})
test('five-minute 50 Hz input simulation, 16 weapon slots and two independent panel tracks',async()=>{
 const {r,to}=start('both'),m=sample()
 m.weapons.list=Array.from({length:16},()=>({name:'PyroBurst Scattergun',powered:true,ready:true}))
 const cpu=process.cpuUsage(),startTime=performance.now()
 for(let i=0;i<15000;i++){
  to(i*20);m.timestamp+=20
  m.flight.speedMps=220+Math.sin(i/8)*170;m.flight.heading=i%359;m.flight.radarAltitude=622+Math.cos(i/9)*700
  m.telemetry.serverFps=10+Math.cos(i/30)*4;m.telemetry.ping=30+i%24
  if(i%500===0){
   r.event('phone',event);r.event('desktop',{form:'desktop',w:1920,h:1080,pin:'cruise'})
  }
  r.frame(m,3)
  if(i%17===0){r.tick();await new Promise(resolve=>setImmediate(resolve))}
 }
 await r.stop()
 const elapsed=performance.now()-startTime,cost=process.cpuUsage(cpu),info=r.read()
 assert.equal(info.issue,'');assert.equal(info.frames,3000)
 const result={simulatedSeconds:300,inputHz:50,processed:info.frames,kb:info.kb,cpuMs:(cost.user+cost.system)/1000,wallMs:Math.round(elapsed)}
 console.log('Simulated data, not a game benchmark',result)
 const file=await r.latest()
 const now=performance.now(),reader=await store.open(file,panelSrc)
 const last=await reader.get(reader.info.starts.length-1)
 assert.ok(last.length>=2)
 console.log('Scan + final seek ms',Math.round(performance.now()-now))
 await reader.close()
})
test('standby checkpoints survive seeks, drop private status messages and respect the selected outputs',async()=>{
 const {r,to}=start('desktop'),m=sample()
 const link={kind:'waiting_game',paired:true,device:secret,addr:secret}
 r.signal(3,link)
 r.signal(3,link)
 r.signal(3,{kind:secret,paired:true})
 assert.equal(r.read().available,2)
 assert.equal(r.read().present,2)
 assert.equal(r.read().current,0)
 to(10000);r.tick()
 to(10100);r.signal(3,{kind:'connected',paired:true});r.frame(m,3)
 assert.equal(r.read().current,2)
 to(10200);r.signal(1,{kind:'connected',paired:true});r.frame(m,1)
 assert.equal(r.read().current,0)
 to(10600);r.signal(2,{kind:'connected',paired:false});r.frame(m,2)
 to(10700);r.signal(2,link)
 assert.equal(r.read().current,0)
 to(10900);await r.stop()
 const file=await r.latest()
 const raw=fs.readFileSync(file,'utf8')
 assert.ok(!raw.includes(secret))
 const reader=await store.open(file,panelSrc)
 try{
  assert.equal(reader.info.available,2)
  assert.deepEqual((await reader.get(0)).filter(x=>x[1]==='s'),[[0,'s',2,{kind:'waiting_game',paired:true}]])
  const rows=await reader.get(1)
  assert.deepEqual(rows[1],[10000,'s',2,{kind:'waiting_game',paired:true}])
  assert.deepEqual(rows.filter(x=>x[1]==='z'),[[10200,'z'],[10700,'z']])
 }finally{await reader.close()}
})
