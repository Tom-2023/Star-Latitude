'use strict'
// Isolated, ephemeral loopback tests. No actual mic, installed device, identity
// store, telemetry or user profile. No credentials or PCM are printed or saved.
const {test}=require('node:test'), assert=require('node:assert/strict')
const tls=require('node:tls'),crypto=require('node:crypto'),{EventEmitter,once}=require('node:events')
const app='../MERIDIAN-1.2/app/'
const {createPhoneMic}=require(app+'src/phone-mic.cjs')
const QRCode=require(app+'node_modules/qrcode-terminal/vendor/QRCode')
const wait=n=>new Promise(r=>setTimeout(r,n))
const until=async(test,label)=>{for(let i=0;i<160;i++){if(test())return;await wait(12)}throw Error(label||'timeout')}
const sha=x=>crypto.createHash('sha256').update(x).digest()
function identity(){
 const {publicKey,privateKey}=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'})
 const pub=publicKey.export({format:'der',type:'spki'})
 return {id:sha(pub).toString('hex'),key:pub.toString('base64url'),
  sign:x=>crypto.sign('sha256',Buffer.from(x,'ascii'),privateKey).toString('base64url')}
}
function fixture(){
 const key=identity()
 let offset=0,touch=true,allow=true,levels=[],frames=[],modes=[]
 const host={active:true,peer:new EventEmitter(),peerIp:'127.0.0.1',origin:'http://127.0.0.1:42880',
  local:ip=>ip==='127.0.0.1',port:42880,net:{address:'127.0.0.1'},session:{verified:key.id,androidCode:29,nativeProof:true},
  permitted:()=>touch}
 const mic=createPhoneMic({read:()=>host,clock:()=>Date.now()+offset,loopbackTest:true})
 const opts={authorized:()=>allow,onPcm:b=>frames.push(b),onState:s=>{modes.push(s.phase);if(s.phase==='test')levels.push(s.level)}}
 // Only this process's own test QR/certificate. Neither is written to disk.
 async function open(test=false){
  let qr,ca
  const add=QRCode.prototype.addData,srv=tls.createServer
  try{
   QRCode.prototype.addData=function(body){qr=body;return add.call(this,body)}
   tls.createServer=(...args)=>{
    const s=srv(...args)
    ca=new crypto.X509Certificate(s._sharedCreds.context.getCertificate()).toString()
    return s
   }
   const s=await mic.open({...opts,test})
   assert.equal(s.phase,'pairing',s.reason)
   assert.ok(Array.isArray(s.modules)&&s.modules.length>=33&&s.modules.every(r=>r.length===s.modules.length))
   assert.equal(s.testOnly,test)
   assert.ok(!JSON.stringify(s).includes(qr))
  }finally{QRCode.prototype.addData=add;tls.createServer=srv}
  const [version,ip,plain,port,kind,secret,pin]=qr.split('|')
  assert.equal(version,'SLMIC1');assert.equal(ip,'127.0.0.1');assert.equal(+plain,42880)
  assert.ok(+port>1023&&+port!==host.port&&secret.length===32&&pin.length===43)
  return {ca,ip,port:+port,kind,secret,pin,origin:host.origin}
 }
 return {key,host,mic,opts,open,levels,frames,modes,advance:ms=>offset+=ms,deny:()=>allow=false,block:()=>touch=false}
}
function packet(kind,seq,body){
 const b=Buffer.alloc(5);b[0]=kind;b.writeUInt32BE(seq,1)
 return body?Buffer.concat([b,body]):b
}
async function client(f,qr,err=''){
 const sock=tls.connect({host:qr.ip,port:qr.port,minVersion:'TLSv1.2',rejectUnauthorized:true,ca:qr.ca,
  checkServerIdentity:(h,cert)=>{
   if(tls.checkServerIdentity(h,cert)||sha(cert.raw).toString('base64url')!==qr.pin)return Error('pin')
  }})
 sock.on('error',()=>{})
 await once(sock,'secureConnect')
 assert.ok(sock.authorized)
 let pending=Buffer.alloc(0),seen=false,controls=[],sig='',reply=''
 sock.on('data',chunk=>{
  pending=Buffer.concat([pending,chunk])
  if(!seen){
   if(pending.length<40)return
   const text=pending.subarray(0,40).toString('ascii')
   assert.ok(/^SLMIC1 [\w-]{32}\n$/.test(text));seen=true;pending=pending.subarray(40)
   const key=err==='identity'?identity():f.key
   const secret=err==='token'?crypto.randomBytes(24).toString('base64url'):qr.secret
   const context=err==='wrong-purpose'?'STAR-LATITUDE-TOUCH-V1':'STAR-LATITUDE-MIC-V1'
   sig=key.sign([context,qr.origin,qr.port,qr.pin,secret,qr.kind,text.slice(7,39)].join('\n'))
   reply=[secret,key.key,sig].join(' ')+'\n'
   sock.write(reply.slice(0,11))
   setTimeout(()=>{if(!sock.destroyed)sock.write(reply.slice(11))},10)
  }
  while(pending.length>=5){
   const mode=pending[0],seq=pending.readUInt32BE(1)
   pending=pending.subarray(5)
   if(mode!==3)controls.push([mode,seq])
   if(err!=='no-ack')sock.write(packet(mode,seq))
  }
 })
 if(err&&err!=='no-ack')await until(()=>sock.destroyed,'invalid identity not closed')
 else await until(()=>controls.length>0,'no mode')
 return {sock,controls,close:()=>sock.destroy(),send:(...args)=>sock.write(packet(...args))}
}
const platform=process.platform==='win32'?{}:{skip:'Windows CertificateRequest required'}
test('unavailable without paired, authorized, native Android client',async()=>{
 const f=fixture()
 assert.equal(createPhoneMic({read:()=>f.host}).status().available,false)
 assert.equal((await f.mic.open({})).reason,'unauthorized')
 assert.equal(f.mic.listen(true),false)
 f.host.session.androidCode=28
 assert.equal((await f.mic.open(f.opts)).reason,'app-update')
 f.host.session.androidCode=29;f.host.session.nativeProof=false
 assert.equal(f.mic.status().reason,'identity')
 f.host.session.nativeProof=true;f.host.session.verified=''
 assert.equal(f.mic.status().reason,'identity')
 f.host.session.verified=f.key.id;f.block()
 assert.equal(f.mic.status().reason,'touch')
 f.host.active=false
 assert.equal(f.mic.status().reason,'no-device')
})
test('pinned TLS / native identity / no auto-listen / clean mode changes',platform,async t=>{
 const f=fixture();t.after(()=>f.mic.close())
 const q=await f.open()
 assert.equal(f.mic.listen(true),false)
 for(const err of ['identity','token','wrong-purpose']){
  await client(f,q,err);assert.equal(f.mic.status().phase,'pairing')
 }
 const c=await client(f,q);t.after(c.close)
 await until(()=>f.mic.status().phase==='ready')
 assert.equal(f.mic.status().modules,null);assert.equal(f.frames.length,0)
 assert.deepEqual(c.controls,[[0,1]])
 assert.equal(f.mic.listen(true),true)
 await until(()=>f.mic.status().phase==='streaming')
 assert.ok(f.mic.listen(true))
 const a=packet(4,2,Buffer.alloc(1280,11)),b=packet(4,2,Buffer.alloc(1280,46))
 c.sock.write(a.subarray(0,3));c.sock.write(a.subarray(3,651));c.sock.write(Buffer.concat([a.subarray(651),b]))
 await until(()=>f.frames.length===2)
 assert.ok(f.frames[0].equals(Buffer.alloc(1280,11))&&f.frames[1].equals(Buffer.alloc(1280,46)))
 assert.ok(f.mic.listen(false))
 c.sock.write(b)
 await until(()=>c.controls.length===3)
 assert.equal(f.frames.length,2)
 assert.ok(f.mic.test(true))
 await until(()=>f.mic.status().phase==='test')
 c.send(5,4,Buffer.from([64,0]))
 await until(()=>f.mic.status().level>.5)
 assert.ok(f.mic.status().level<.501)
 assert.equal(f.mic.listen(true),false)
 assert.ok(f.mic.test(false))
 await until(()=>c.controls.length===5&&f.mic.status().phase==='ready')
 assert.equal(f.mic.status().level,0);assert.equal(f.frames.length,2)
 assert.ok(f.mic.listen(true));await until(()=>f.mic.status().phase==='streaming')
 c.sock.write(b);c.send(4,6,Buffer.alloc(1280,87))
 await until(()=>f.frames.length===3)
 assert.ok(f.frames[2].equals(Buffer.alloc(1280,87)))
 assert.deepEqual(c.controls,[[0,1],[1,2],[0,3],[2,4],[0,5],[1,6]])
 f.deny();c.send(4,6,Buffer.alloc(1280))
 await until(()=>f.mic.status().phase==='off'&&c.sock.destroyed)
 assert.equal(f.frames.length,3);assert.equal(f.mic.status().reason,'unauthorized')
})
test('test-only invitation cannot carry PCM, even after explicit stop / resume',platform,async t=>{
 const f=fixture();t.after(()=>f.mic.close())
 const c=await client(f,await f.open(true));t.after(c.close)
 await until(()=>f.mic.status().phase==='test')
 c.send(5,1,Buffer.from([127,255]));await until(()=>f.mic.status().level===1)
 assert.equal(f.mic.listen(true),false)
 assert.equal(f.mic.test(false),true)
 await until(()=>c.controls.length>=2)
 assert.equal(f.mic.listen(true),false)
 assert.ok(f.mic.test(true))
 await until(()=>f.mic.status().phase==='test')
 c.send(4,3,Buffer.alloc(1280));await until(()=>f.mic.status().phase==='off')
 assert.equal(f.frames.length,0)
})
test('QR expiry and changes in paired identity, active device, foreground or access end the link',platform,async t=>{
 for(const scenario of ['expiry','identity','peer','disconnect','ip','close','touch','overdue','user-stop']){
  const f=fixture();t.after(()=>f.mic.close())
  const q=await f.open()
  if(scenario==='expiry'){
   f.advance(121000)
   await until(()=>f.mic.status().phase==='off');assert.equal(f.mic.status().reason,'expired')
   assert.equal(f.mic.status().modules,null);continue
  }
  const c=await client(f,q);t.after(c.close)
  await until(()=>f.mic.status().phase==='ready')
  assert.ok(f.mic.listen(true));await until(()=>f.mic.status().phase==='streaming')
  if(scenario==='identity')f.host.session.verified=identity().id
  if(scenario==='peer')f.host.peer=new EventEmitter()
  if(scenario==='ip')f.host.peerIp='192.168.0.200'
  if(scenario==='close')f.host.peer.emit('close')
  if(scenario==='disconnect')c.close()
  if(scenario==='touch')f.block()
  if(scenario==='overdue')f.advance(7201000)
  if(scenario==='user-stop')assert.equal(f.mic.close().phase,'off')
  if(!c.sock.destroyed)c.send(4,2,Buffer.alloc(1280))
  await until(()=>f.mic.status().phase==='off'&&c.sock.destroyed,scenario)
  assert.equal(f.frames.length,0);assert.equal(f.mic.listen(true),false);assert.equal(f.modes.at(-1),'off')
 }
})
test('closing during setup cannot resurrect a microphone invitation',platform,async()=>{
 const f=fixture(),pending=f.mic.open(f.opts)
 assert.equal(f.mic.status().phase,'starting')
 f.mic.close()
 assert.equal((await pending).phase,'off')
 assert.equal(f.mic.status().modules,null)
})

test('real dashboard handshake checks the current Android build and native proof on every reconnect',platform,async t=>{
 const {MobileHost}=require(app+'src/mobile-host.cjs'),{WebSocket}=require(app+'node_modules/ws')
 let granted=true,verified=0
 const h=new MobileHost({state:()=>({demo:false,unit:'phone'}),permitted:()=>granted,
  change(k){if(k==='verified')verified++}})
 const m=createPhoneMic({read:()=>h,loopbackTest:true})
 t.after(()=>{m.close();h.stop()})
 await h.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
 const {publicKey,privateKey}=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'})
 const native=publicKey.export({format:'der',type:'spki'}).toString('base64url')
 const jwk=publicKey.export({format:'jwk'})
 const web=Buffer.concat([Buffer.from([4]),Buffer.from(jwk.x,'base64url'),Buffer.from(jwk.y,'base64url')]).toString('base64url')
 let resume
 const open=async(build,scheme)=>{
  const ws=new WebSocket(h.origin.replace('http:','ws:')+'/display',{origin:h.origin,
    headers:{'User-Agent':'WebView StarLatitudeAndroid/5 StarLatitudeDevice/6 StarLatitudeBuild/'+build}})
  ws.on('error',()=>{});t.after(()=>ws.terminate())
  await once(ws,'open')
  const reply=once(ws,'message')
  const nativeTouch=scheme==='native',webTouch=scheme==='web'
  ws.send(JSON.stringify({...(resume?{resume}:{pair:h.invite().key}),nativeTouch,webTouch}))
  const [k,hello]=JSON.parse((await reply)[0].toString())
  assert.equal(k,'hello')
  assert.equal(hello.unit,'phone')
  assert.equal(m.status().available,false)
  assert.ok(!/SLMIC1|phoneMic|nativeProof|onPcm|"verified"|"modules"/.test(JSON.stringify(hello)))
  assert.ok(!resume||hello.key===resume)
  resume=hello.key
  if(scheme){
   const seq=verified,domain=nativeTouch?'TOUCH':'WEB'
   const msg=Buffer.from('STAR-LATITUDE-'+domain+'-V1\n'+h.origin+'\n'+hello.deviceChallenge,'ascii')
   const sig=crypto.sign('sha256',msg,{key:privateKey,dsaEncoding:nativeTouch?'der':'ieee-p1363'}).toString('base64url')
   ws.send('proof:'+JSON.stringify({key:nativeTouch?native:web,sig}))
   await until(()=>verified===seq+1,'dashboard proof')
  }
  return ws
 }
 await open(28,'native')
 assert.equal(m.status().reason,'app-update')
 await open(29,'web')
 assert.equal(m.status().reason,'identity')
 await open(29,'native')
 assert.equal(m.status().available,true)
 granted=false
 assert.equal(m.status().reason,'touch')
 granted=true
 const started=await m.open({test:true,authorized:()=>true})
 assert.equal(started.phase,'pairing')
 await open(29,null)
 await until(()=>m.status().phase==='off')
 assert.equal(m.status().available,false)
 assert.equal(m.status().modules,null)
 const ws=await open(29,'native')
 assert.equal(m.status().available,true)
 ws.close()
 await until(()=>m.status().reason==='no-device')
})
