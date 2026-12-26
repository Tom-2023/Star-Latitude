'use strict'
// Loopback and temporary keys only. No microphone, player data, external network or game commands.
const {test}=require('node:test'),assert=require('node:assert/strict')
const {once}=require('node:events'),crypto=require('node:crypto'),tls=require('node:tls')
const path=require('node:path'),fs=require('node:fs')
const app='../MERIDIAN-1.2/app/',{MobileHost}=require(app+'src/mobile-host.cjs')
const {createPhoneMic}=require(app+'src/phone-mic.cjs')
const {WebSocket}=require(app+'node_modules/ws')
const win=process.platform==='win32'?{}:{skip:'Windows CertificateRequest'}
const mac=(x,s)=>crypto.createHmac('sha256',x).update(s,'ascii').digest('base64url')
const sha=b=>crypto.createHash('sha256').update(b).digest()
const web=x=>sha('SL-DASHBOARD-V2\n'+x).subarray(0,24).toString('base64url')
function device(){
 const {publicKey,privateKey}=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'})
 return {pub:publicKey.export({format:'der',type:'spki'}).toString('base64url'),
   sig:s=>crypto.sign('sha256',Buffer.from(s,'ascii'),privateKey).toString('base64url')}
}
function frame(mode,generation,length=0){
 const b=Buffer.alloc(5+length);b[0]=mode;b.writeUInt32BE(generation,1);return b
}
async function until(fn){
 for(let i=0;i<300;i++){if(fn())return;await new Promise(r=>setTimeout(r,10))}
 throw Error('timed out')
}
const userAgent={
 android:'My UA StarLatitudeAndroid/5 StarLatitudeDevice/6 StarLatitudeBuild/30 StarLatitudeMic/2',
 harmony:'My UA StarLatitudeHarmony/1 StarLatitudeMic/2',old:'StarLatitudeAndroid/5 StarLatitudeBuild/29'}
async function setup(t,platform='android'){
 let touch=false,action=0,demo=false
 const mic=createPhoneMic({read:()=>!demo&&host,loopbackTest:true})
 const host=new MobileHost({phoneMic:mic,state:()=>({unit:'phone',demo}),permitted:()=>touch})
 t.after(()=>{mic.close(true);host.stop()})
 await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
 const deviceKey=device()
 const token=host.invite().key, alias=web(token)
 async function pair(code,ok=true,role=platform){
  const w=new WebSocket(host.origin.replace('http:','ws:')+'/display',{origin:host.origin,
   headers:{'user-agent':userAgent[role]}})
  w.on('error',()=>{})
  t.after(()=>w.terminate())
  await once(w,'open')
  const event=once(w,ok?'message':'close')
  w.send(JSON.stringify({pair:code,nativeTouch:true,expectedUnit:'phone'}))
  const val=(await event)[0]
  if(!ok){assert.equal(val,4003);return}
  const [name,info]=JSON.parse(val)
  assert.equal(name,'hello')
  assert.ok(!JSON.stringify(info).includes(token))
  const sig=deviceKey.sig('STAR-LATITUDE-TOUCH-V1\n'+host.origin+'\n'+info.deviceChallenge)
  w.send('proof:'+JSON.stringify({sig,key:deviceKey.pub}))
  await until(()=>host.session?.nativeProof)
  assert.ok(!JSON.stringify(host.session).includes(token))
  return w
 }
 async function discover(h={'X-Star-Latitude-Mic':'2'}){
  return fetch(host.origin+'/.well-known/star-latitude-mic-v2',{headers:h,redirect:'error'})
 }
 return {mic,host,deviceKey,token,alias,discover,pair,allow:v=>touch=v,block:()=>demo=true}
}
test('exact iOS icon aliases resolve to the same PNG, arbitrary paths stay disallowed',async t=>{
 const {host}=await setup(t)
 const png=fs.readFileSync(path.resolve(__dirname,app+'assets/icon.png'))
 for(const uri of ['apple-touch-icon.png','apple-touch-icon-precomposed.png','apple-touch-icon-180x180.png','apple-touch-icon-180x180-precomposed.png','favicon.ico']){
  const r=await fetch(host.origin+'/'+uri)
  assert.equal(r.status,200)
  assert.equal(r.headers.get('content-type'),'image/png')
  assert.equal(r.headers.get('x-content-type-options'),'nosniff')
  assert.ok(png.equals(Buffer.from(await r.arrayBuffer())))
 }
 for(const uri of ['apple-touch-icon-180x179.png','apple-touch-icon-1024x1024.png','favicon.png','favicon.ico?x=1','apple-touch-icon-180x180.png.json']){
  assert.equal((await fetch(host.origin+'/'+uri)).status,404)
 }
})
async function verify(f) {
 const r=await f.discover()
 assert.equal(r.status,200)
 assert.equal(r.headers.get('cache-control'),'no-store')
 const data=await r.json()
 assert.deepEqual(Object.keys(data).sort(),['cert','mac','pin','port','v'])
 const {port,pin,cert}=data
 assert.ok(port!==f.host.port&&port>=1024&&port<=65535)
 const challenge=['STAR-LATITUDE-MIC-ENDPOINT-V2',f.host.origin,port,pin].join('\n')
 assert.ok(data.mac===mac(f.token,challenge)&&data.mac!==mac(f.alias,challenge))
 assert.ok(sha(Buffer.from(cert,'base64url')).toString('base64url')===pin)
 assert.ok(!JSON.stringify(data).includes(f.token))
 return data
}
async function connect(t,f,endpoint,invalid){
 const {port,pin,cert}=endpoint
 const ca=new crypto.X509Certificate(Buffer.from(cert,'base64url')).toString()
 const client=tls.connect({host:'127.0.0.1',port,ca,rejectUnauthorized:true,minVersion:'TLSv1.2'})
 t.after(()=>client.destroy())
 client.on('error',()=>{})
 const first=once(client,'data')
 await once(client,'secureConnect')
 const nonce=(await first)[0].toString('ascii')
 assert.ok(/^SLMIC2 [\w-]{32}\n$/.test(nonce))
 const message=['STAR-LATITUDE-MIC-V2',f.host.origin,port,pin,nonce.slice(7,39)].join('\n')
 const key=invalid==='key'?device():f.deviceKey
 const text=mac(invalid==='mac'?f.alias:f.token,message)+' '+key.pub+' '+key.sig(message)+'\n'
 const transitions=[],send=(...a)=>client.write(frame(...a))
 let pending=Buffer.alloc(0)
 client.on('data',buf=>{
  pending=Buffer.concat([pending,buf])
  while(pending.length>=5){
   const kind=pending[0],seq=pending.readUInt32BE(1)
   if(kind!==3)transitions.push([kind,seq])
   send(kind,seq)
   pending=pending.subarray(5)
  }
 })
 client.write(text)
 if(invalid)await until(()=>client.destroyed)
 else await until(()=>f.mic.status().phase==='ready'&&transitions.length===1)
 return {client,transitions,send}
}
for(const platform of ['android','harmony'])test(platform+' - scanner trust, foreground, test level, pause, unbind and revoke',win,async t=>{
 const f=await setup(t,platform),{mic}=f
 const states=[],frames=[]
 const stop=mic.watch(s=>states.push([s.phase,s.auto,s.bound,s.paused]))
 t.after(stop)
 assert.equal((await f.discover({})).status,404)
 assert.equal((await f.discover()).status,409)
 await f.pair(f.alias,false,'old')
 await f.pair(f.alias)
 assert.equal(mic.status().reason,'touch')
 assert.equal((await f.discover()).status,409)
 f.allow(true)
 assert.equal((await mic.open({authorized:()=>true,onPcm:()=>{}})).reason,'await-phone')
 assert.equal(mic.status().native,platform)
 const endpoint=await verify(f)
 await connect(t,f,endpoint,'mac');await connect(t,f,endpoint,'key')
 assert.ok(!mic.status().auto)
 const {client,transitions,send}=await connect(t,f,endpoint)
 assert.ok(mic.status().auto&&!mic.status().bound)
 assert.equal(mic.listen(true),false)
 assert.equal((await f.discover()).status,409)
 await mic.open({authorized:()=>true,onPcm:buf=>frames.push(buf.length)})
 assert.ok(mic.status().bound)
 assert.deepEqual(transitions,[[0,1]])
 assert.ok(mic.test(true))
 await until(()=>mic.status().phase==='test')
 const level=frame(5,2,2)
 level.writeUInt16BE(16384,5);client.write(level)
 await until(()=>mic.status().level>.49)
 assert.ok(mic.test(false));await until(()=>transitions.length===3)
 assert.deepEqual(frames,[])
 assert.ok(mic.listen(true))
 await until(()=>mic.status().phase==='streaming')
 send(4,4,1280)
 await until(()=>frames.length===1)
 send(6,4)
 await until(()=>transitions.length===5&&mic.status().paused)
 assert.equal(mic.listen(true),false)
 send(4,4,1280)
 send(7,5)
 await until(()=>transitions.length===6&&!mic.status().paused)
 assert.deepEqual(frames,[1280])
 assert.ok(mic.listen(true));await until(()=>mic.status().phase==='streaming')
 mic.close()
 await until(()=>transitions.length===8)
 assert.ok(!mic.status().bound&&mic.status().auto&&mic.status().phase==='ready')
 assert.equal(mic.listen(true),false)
 assert.deepEqual(transitions,[[0,1],[2,2],[0,3],[1,4],[0,5],[0,6],[1,7],[0,8]])
 f.allow(false)
 await until(()=>mic.status().phase==='off'&&client.destroyed)
 assert.deepEqual(states.at(-1),['off',false,false,false])
})
test('an ordinary (non-scanner) pairing cannot enter automatic input even with a new UA',win,async t=>{
 const f=await setup(t)
 await f.pair(f.token)
 f.allow(true)
 assert.equal((await f.discover()).status,409)
 assert.equal(f.mic.status().auto,false)
})

// Use the real PC broker and local TLS hub. Only the speech engine and
// dashboard connection are simulated. The zero PCM below is never recorded.
const {create:voiceDesk}=require('../star-big-title-0.3.0/src/voice-service.cjs')
function desk(t,hub,stored={}){
 const notifications=[],listeners=[]
 let input,record={manual:false,continuous:false,remote:false,lang:'zh',...stored}
 const engine={
  probe:async()=>({zh:'zh-CN'}),selected:()=>true,devices:async()=>[],
  listen(opts){
   const receiver={...opts,stopped:false,count:0,close(){this.stopped=true},feed(chunk){
    assert.equal(this.input,'phone');assert.equal(chunk.length,1280);this.count++;return true
   }}
   listeners.push(receiver);return receiver
  },meter(){throw Error('Unexpected PC microphone')}
 }
 const service=voiceDesk({win:{isDestroyed:()=>false,webContents:{isDestroyed:()=>false,
    send:(_,s)=>notifications.push(s)}},engine,store:{read:()=>record,save:v=>{record=v;return true}},
   enabled:()=>true,receive:()=>{},panels:()=>input})
 service.start()
 t.after(()=>service.close())
 const bind=()=>{input={phoneMic:hub,deck:{voiceSeat:()=>'fake-seat'}};service.attachPhone();service.attachPhone()}
 return {service,bind,notifications,listeners,read:()=>record}
}
for(const platform of ['android','harmony'])test(platform+' PC broker: passive attach, isolated level-only test, manual wake, rotation and revoke',win,async t=>{
 const f=await setup(t,platform),{mic}=f
 const d=desk(t,mic),{service:{run},listeners}=d
 d.bind();await f.pair(f.alias);f.allow(true)
 const {client,transitions,send}=await connect(t,f,await verify(f))
 await until(()=>d.notifications.some(n=>n.phone.auto&&n.phone.phase==='ready'))
 assert.deepEqual(transitions,[[0,1]])
 assert.equal((await run('read')).state.phone.bound,false)
 assert.equal((await run('phoneLink')).reason,'busy')
 assert.equal((await run('apply',{input:'phone',manual:true,remote:false,continuous:false,lang:'zh',confirm:false})).reason,'confirm')
 assert.equal(mic.status().bound,false)
 assert.ok((await run('testMic','phone')).ok)
 await until(()=>mic.status().phase==='test')
 assert.ok(mic.status().testOnly)
 assert.equal(mic.listen(true),false)
 assert.equal(listeners.length,0)
 const level=frame(5,2,2);level.writeUInt16BE(11933,5);client.write(level)
 await until(()=>d.service.summary().meter?.level>50)
 assert.equal(d.read().manual,false)
 assert.ok((await run('stopTest')).ok)
 await until(()=>mic.status().phase==='ready'&&!mic.status().bound&&transitions.length===3)
 assert.deepEqual(transitions.map(e=>e[0]),[0,2,0])
 const req={input:'phone',lang:'zh',manual:true,remote:false,continuous:false,confirm:true}
 assert.ok((await run('apply',req)).ok)
 assert.equal(d.service.summary().phase,'ready')
 assert.equal(listeners.length,0)
 assert.ok(mic.status().bound)
 assert.ok(d.service.wake('key'))
 assert.equal(listeners.at(-1).input,'phone')
 assert.equal(transitions.length,3)
 listeners.at(-1).emit('ready')
 await until(()=>mic.status().phase==='streaming')
 send(4,4,1280);await until(()=>listeners[0].count===1)
 send(6,4);await until(()=>mic.status().paused&&listeners[0].stopped&&transitions.length===5)
 assert.equal(d.service.summary().phase,'checking')
 assert.equal(d.service.summary().reason,'paused')
 assert.equal(mic.status().auto,true)
 assert.equal(mic.status().bound,true)
 assert.equal(d.service.wake('key'),false)
 send(7,5);await until(()=>transitions.length===6&&d.service.summary().phase==='ready')
 assert.equal(listeners.length,1)
 assert.equal(mic.status().phase,'ready')
 assert.equal(mic.status().paused,false)
 assert.ok((await run('apply',{...req,input:'default'})).ok)
 assert.ok(mic.status().auto&&!mic.status().bound)
 assert.equal(listeners.length,1)
 assert.ok((await run('apply',req)).ok)
 assert.ok(d.service.wake('key'))
 listeners.at(-1).emit('ready')
 await until(()=>mic.status().phase==='streaming')
 f.allow(false)
 await until(()=>client.destroyed&&listeners[1].stopped)
 assert.equal(d.service.summary().phase,'error');assert.equal(d.service.wake('key'),false)
 assert.ok(listeners.every(x=>x.input==='phone'))
})
test('remembered continuous mode does not bind native input after app launch or a new device',win,async t=>{
 const f=await setup(t),{mic}=f
 const d=desk(t,mic,{manual:true,continuous:true,input:'phone'})
 await f.pair(f.alias);f.allow(true)
 const {client,transitions}=await connect(t,f,await verify(f))
 d.bind()
 assert.equal(d.service.summary().phone.auto,true)
 assert.equal(d.listeners.length,0)
 assert.equal(mic.status().bound,false)
 assert.ok((await d.service.run('testMic','phone')).ok)
 await until(()=>mic.status().phase==='test')
 await d.service.run('stopTest')
 await until(()=>mic.status().phase==='ready'&&!mic.status().bound&&transitions.length===3)
 assert.equal(d.listeners.length,0)
 assert.ok((await d.service.run('apply',{...d.read(),confirm:true})).ok)
 d.listeners.at(-1).emit('ready');await until(()=>mic.status().phase==='streaming')
 client.destroy()
 await until(()=>d.listeners.at(-1).stopped)
 const second=await connect(t,f,await verify(f))
 assert.deepEqual(second.transitions,[[0,1]])
 assert.equal(mic.status().bound,false)
 assert.equal(d.listeners.length,1)
 await d.service.run('phoneClose')
 await until(()=>second.client.destroyed)
 assert.equal(mic.status().phase,'off')
})
