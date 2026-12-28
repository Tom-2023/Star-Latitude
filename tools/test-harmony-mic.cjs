'use strict'
// Actual ArkTS receiver logic and Windows host with a loopback-only transport.
// Node substitutes @kit OS calls, volatile keys, and synthetic samples. No device,
// credentials, external addresses, game commands, or real microphone are needed.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {stripTypeScriptTypes}=require('node:module')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const {once}=require('node:events')
const crypto=require('node:crypto'),net=require('node:net'),tls=require('node:tls')
const root=join(__dirname,'..')
const dir=join(root,'receivers/harmony/entry/src/main/ets/receiver')
const app=join(root,'MERIDIAN-1.2/app')
const bytes=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function until(ok,description,limit=5000){
 const end=Date.now()+limit
 while(Date.now()<=end){if(ok())return;await wait(10)}
 assert.fail('Timed out waiting for '+description)
}
function load(name,kits={}){
 const src=readFileSync(join(dir,name+'.ets'),'utf8')
 const js=stripTypeScriptTypes(src.replace(/^import [^\r\n]+\r?$/gm,''))
 const names=[...js.matchAll(/^export (?:async )?(?:class|function) (\w+)/gm)].map(m=>m[1])
 return Function(...Object.keys(kits),"'use strict';\n"+js.replace(/^export /gm,'')+'\nreturn {'+names.join(',')+'}')( ...Object.values(kits))
}
const wire=load('Wire')
const {parseScan,privateOrigin}=load('Origin')
test('normal and legacy dashboard QR codes are local, single-ticket, and role-neutral',()=>{
 for(const addr of ['10.8.9.1','172.16.4.8','172.31.8.9','192.168.2.3']){
  for(let n=42880;n<=42885;n++){
   const origin='http://'+addr+':'+n,ticket=crypto.randomBytes(24).toString('base64url')
   for(const suffix of ['','&sl-device=phone','&sl-device=desktop']){
    const code=origin+'/#pair='+ticket+suffix
    assert.deepEqual(parseScan(code),{origin,ticket})
    assert.equal(privateOrigin(code),'')
    for(const malformed of [code+'#',code+'\n',code+'?',code+'%20',code.replace('#pair=','#mic='),code.replace(addr,'example.com')])assert.equal(parseScan(malformed),null)
   }
  }
 }
})
test('discovery is bounded, authenticated separately and never follows redirects or requests cookies',()=>{
 const req=wire.discoveryRequest('http://10.12.3.2:42880')
 assert.match(req,/^GET \/\.well-known\/star-latitude-mic-v2 HTTP\/1\.0\r\nHost: 10\.12\.3\.2:42880\r\nX-Star-Latitude-Mic: 2\r\n/)
 assert.doesNotMatch(req,/cookie|referer|origin|pair=|authorization/i)
 function response(body,status=200,extra=''){
  return Buffer.from('HTTP/1.1 '+status+' OK\r\nContent-Type: application/json\r\n'+extra+'Content-Length: '+body.length+'\r\n\r\n'+body)
 }
 const body={v:2,mac:'a'.repeat(43),pin:'b'.repeat(43),cert:'c'.repeat(700),port:49501}
 const good=response(JSON.stringify(body))
 for(let split=0;split<good.length;split++){
  const reader=new wire.DiscoveryReader()
  assert.equal(reader.push(good.subarray(0,split)),false)
  assert.equal(reader.push(good.subarray(split)),true)
  assert.deepEqual(reader.endpoint,body)
 }
 const denied=new wire.DiscoveryReader()
 assert.equal(denied.push(response('{}',409)),true);assert.equal(denied.endpoint,null)
 for(const malformed of [response('{}',301),response('{}',404),Buffer.alloc(16385),Buffer.concat([good,Buffer.from('{}')]),response('{}',409,'Location: http://example.org\r\n'),response('{}',409,'Transfer-Encoding: chunked\r\n'),response('{}',409,'Content-Length: 2\r\n')]){
  assert.throws(()=>new wire.DiscoveryReader().push(malformed))
 }
 for(const wrong of [{port:80},{port:'10000'},{port:65536},{v:1},{cert:undefined},{pin:''},{mac:'*.#'}]){
  assert.throws(()=>new wire.DiscoveryReader().push(response(JSON.stringify({...body,...wrong}))))
 }
})
test('narrow TLS handshake, fragmented commands, standby required before any sampling',()=>{
 const nonce='n'.repeat(32),line=Buffer.from('SLMIC2 '+nonce+'\n')
 for(let i=0;i<line.length;i++){
  const c=new wire.ChallengeReader()
  assert.equal(c.push(line.subarray(0,i)),'');assert.equal(c.push(line.subarray(i)),nonce)
 }
 assert.throws(()=>new wire.ChallengeReader().push(Buffer.from('SLMIC1 '+nonce+'\n')))
 assert.throws(()=>new wire.ChallengeReader().push(Buffer.concat([line,Buffer.alloc(1)])))
 for(const pair of [[1,1],[2,1],[0,2],[3,0],[0,0],[4,1]])assert.throws(()=>new wire.CommandReader().push(wire.frame(...pair),()=>{}))
 const sequence=[[0,1],[1,2],[3,2],[2,3],[0,4]],received=[]
 const reader=new wire.CommandReader()
 for(const byte of Buffer.concat(sequence.map(([k,s])=>wire.frame(k,s)))){
  reader.push(Uint8Array.of(byte),(kind,seq)=>received.push([kind,seq]))
 }
 assert.deepEqual(received,sequence)
 assert.throws(()=>reader.push(wire.frame(1,4),()=>{}))
})
test('meter produces only seven-byte peaks, PCM uses 40ms frames, partial data is wiped on stop',()=>{
 const raw=Buffer.alloc(3840*3);raw.writeInt16LE(-32768,640);raw.writeInt16LE(16384,3840+10);raw.writeInt16LE(-7,7680)
 for(const mode of [1,2]){
  const f=new wire.SampleFrames(mode,29),packets=[]
  for(let i=0;i<raw.length;i+=316)f.push(bytes(raw.subarray(i,i+316)),buf=>packets.push(Buffer.from(buf)))
  for(const packet of packets){
   assert.equal(packet.readUInt32BE(1),29);assert.equal(packet[0],mode===1?4:5);assert.equal(packet.length,mode===1?1285:7)
  }
  if(mode===1)assert.deepEqual(Buffer.concat(packets.map(p=>p.subarray(5))),raw)
  else {assert.equal(f.pcm,null);assert.deepEqual(packets.map(p=>p.readUInt16BE(5)),[32767,16384,7])}
  f.push(bytes(raw.subarray(0,900)),()=>assert.fail());f.clear()
  f.push(bytes(raw),()=>assert.fail());assert.ok(f.pcm===null||f.pcm.every(b=>b===0))
 }
})
function runtime(){
 const state={granted:true,opened:0,released:0,input:null,headers:[],sent:[],grants:new Set(),micPhases:[],faults:[],keys:new Map()}
 const util={TextEncoder:{create:()=>({encodeInto:s=>new TextEncoder().encode(s)})},Base64Helper:class{
  encodeToStringSync(b){return Buffer.from(b).toString('base64')}
  decodeSync(s){return Buffer.from(s,'base64')}
 }}
 const cryptoFramework={
  createMd(name){const h=crypto.createHash(name);return {updateSync:b=>h.update(b.data),digestSync:()=>({data:h.digest()})}},
  createSymKeyGenerator(name){assert.equal(name,'HMAC');return {convertKeySync:({data})=>({data,clearMem:()=>data.fill(0)})}},
  createMac(name){let mac;return {initSync:k=>mac=crypto.createHmac(name,k.data),updateSync:b=>mac.update(b.data),doFinalSync:()=>({data:mac.digest()})}}
 }
 const huks={HuksTag:{},HuksKeyAlg:{},HuksKeySize:{},HuksKeyPurpose:{},HuksKeyDigest:{},
  hasKeyItem:async alias=>state.keys.has(alias),
  generateKeyItem:async alias=>state.keys.set(alias,crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'})),
  exportKeyItem:async alias=>({outData:state.keys.get(alias).publicKey.export({format:'der',type:'spki'})}),
  initSession:async alias=>({handle:alias}),
  finishSession:async (alias,o)=>({outData:crypto.sign('sha256',o.inData,state.keys.get(alias).privateKey)}),
  abortSession:async ()=>{}
 }
 class WebResourceResponse{
  constructor(){this.done=new Promise(resolve=>this.ready=resolve)}
  setResponseIsReady(value){if(value)this.ready()}
  setResponseEncoding(){}
  setResponseMimeType(type){assert.equal(type,'application/json')}
  setResponseHeader(h){assert.deepEqual(h,[{headerKey:'Cache-Control',headerValue:'no-store'}])}
  setResponseCode(code){this.status=code}
  setReasonMessage(){}
  setResponseData(body){this.data=body}
 }
 const cert={EncodingFormat:{FORMAT_DER:0},GeneralNameType:{GENERAL_NAME_TYPE_IP_ADDRESS:7},
  createX509Cert:async data=>{
   const peer=new crypto.X509Certificate(data.data)
   return {getEncoded:async()=>({encodingFormat:0,data:peer.raw}),
    checkValidityWithDate:time=>{
     assert.match(time,/^\d{14}Z$/)
     assert.ok(Date.parse(peer.validFrom)<=Date.now()&&Date.parse(peer.validTo)>=Date.now())
    },
    match:({subjectAlternativeNames:[a]})=>{
     assert.equal(a.type,7);assert.deepEqual([...a.name.slice(0,2)],[135,4])
     return !!peer.checkIP(a.name.slice(2).join('.'))
    }}
  }}
 const abilityAccessCtrl={GrantStatus:{PERMISSION_GRANTED:0},PermissionStateChangeType:{PERMISSION_REVOKED_OPER:0},createAtManager:()=>({
  checkAccessTokenSync:()=>state.granted?0:-1,
  on:(type,perms,fn)=>state.grants.add(fn),off:(type,perms,fn)=>state.grants.delete(fn)
 })}
 const audio={AudioSamplingRate:{SAMPLE_RATE_16000:16000},AudioChannel:{CHANNEL_1:1},AudioSampleFormat:{SAMPLE_FORMAT_S16LE:1},AudioEncodingType:{ENCODING_TYPE_RAW:0},SourceType:{SOURCE_TYPE_MIC:0},
  createAudioCapturer:async options=>{
   state.opened++
   const input={
    getStreamInfo:async()=>options.streamInfo,
    on:(type,cb)=>{input[type]=cb},off:type=>{input[type]=null},
    start:async()=>{if(state.waitStart)await state.waitStart;input.recording=true},
    stop:async()=>{input.recording=false},
    release:async()=>{state.released++;if(state.input===input)state.input=null}
   }
   state.input=input;return input
  }}
 class LocalSocket{
  constructor(secure){this.secure=secure;this.callbacks={}}
  on(name,cb){
   if(this.secure)assert.equal(this.bound,true,'Network Kit TLS events require a completed bind')
   this.callbacks[name]=cb
  }
  async bind(options){
   assert.deepEqual(options,{address:'0.0.0.0',port:0,family:1})
   await Promise.resolve()
   this.bound=true
  }
  async connect({address:{address:host,port},secureOptions,skipRemoteValidation}){
   assert.equal(host,'127.0.0.1')
   if(this.secure){
    assert.equal(skipRemoteValidation,false)
    assert.deepEqual(secureOptions.protocols,['TLSv1.2','TLSv1.3'])
    this.conn=tls.connect({host,port,ca:secureOptions.ca,rejectUnauthorized:true,minVersion:'TLSv1.2'})
   }else this.conn=net.connect({host,port})
   this.conn.on('error',error=>{state.faults.push(error.code);this.callbacks.error(error)})
   this.conn.on('close',()=>this.callbacks.close())
   this.conn.on('data',chunk=>{
    const split=Math.min(3,chunk.length)
    this.callbacks.message({message:bytes(chunk.subarray(0,split))})
    if(chunk.length>split)this.callbacks.message({message:bytes(chunk.subarray(split))})
   })
   await once(this.conn,this.secure?'secureConnect':'connect')
  }
  async getProtocol(){return this.conn.getProtocol()}
  async getRemoteAddress(){return {address:this.conn.remoteAddress,port:this.conn.remotePort}}
  async getRemoteCertificate(){return {data:this.conn.getPeerCertificate().raw,encodingFormat:0}}
  async send(msg){
   const data=this.secure?msg:msg.data
   if(!this.secure)state.headers.push(data)
   if(this.secure&&typeof data!=='string')state.sent.push(Buffer.from(data).subarray(0,5).toString('hex'))
   return new Promise((ok,fail)=>this.conn.write(Buffer.from(data),e=>e?fail(e):ok()))
  }
  async close(){this.conn?.destroy()}
 }
 const socket={constructTCPSocketInstance:()=>new LocalSocket(false),constructTLSSocketInstance:()=>new LocalSocket(true),Protocol:{TLSv12:'TLSv1.2',TLSv13:'TLSv1.3'}}
 const security=load('Security',{cryptoFramework,util})
 const identity=load('Identity',{...security,huks,WebResourceResponse})
 const capture=load('Capture',{audio,abilityAccessCtrl,...wire})
 const peer=load('Peer',{cert,socket,util,...security})
 const link=load('PhoneMic',{...identity,...capture,...wire,...peer,abilityAccessCtrl,socket})
 return {state,...security,...identity,...peer,...link}
}
function request(origin,nonce,changes={}){
 return {getRequestUrl:()=>origin+'/.well-known/star-latitude-proof/'+nonce,getRequestMethod:()=>'GET',
  getRequestHeader:()=>[{headerKey:'X-Star-Latitude-Proof',headerValue:'1'}],isRedirect:()=>false,isMainFrame:()=>false,...changes}
}
test('native proof only signs a marked same-origin, non-redirected child challenge; closing invalidates pending signing',async()=>{
 const r=runtime(),origin='http://192.168.1.20:42880',nonce=crypto.randomBytes(24).toString('base64url')
 const device=new r.DeviceKey(origin)
 assert.equal(device.intercept(request(origin+'1',nonce)),null)
 for(const invalid of [{isMainFrame:()=>true},{isRedirect:()=>true},{getRequestHeader:()=>[]},{getRequestMethod:()=>'POST'}]){
  const response=device.intercept(request(origin,nonce,invalid));await response.done
  assert.equal(response.status,403)
 }
 assert.equal(device.intercept(request(origin,nonce+'a')).status,403)
 assert.equal(r.state.keys.size,0)
 const stale=device.intercept(request(origin,nonce))
 device.close();await stale.done;assert.equal(stale.status,403)
})
test('in-memory channel rejects mismatched discovery MAC, certificate and port without starting the microphone',async()=>{
 const r=runtime(),origin='http://10.2.3.4:42880',code=crypto.randomBytes(24).toString('base64url')
 const der=crypto.randomBytes(732),pin=crypto.createHash('sha256').update(der).digest('base64url'),port=51123
 const body=['STAR-LATITUDE-MIC-ENDPOINT-V2',origin,port,pin].join('\n')
 const mac=crypto.createHmac('sha256',code).update(body).digest('base64url')
 const data={port,cert:der.toString('base64url'),mac,pin,v:2}
 assert.match(r.serverCertificate(origin,code,data),/^-----BEGIN CERTIFICATE-----/)
 assert.throws(()=>r.serverCertificate(origin,r.dashboardTicket(code),data))
 for(const override of [{mac:'A'.repeat(43)},{port:42880},{port:51124},{pin:'C'.repeat(43)},{cert:'A'.repeat(data.cert.length)}])assert.throws(()=>r.serverCertificate(origin,code,{...data,...override}))
 const device=new r.DeviceKey(origin)
 const modes=[]
 const first=new r.PhoneMic(device,1,origin,code,s=>modes.push(s))
 first.start();r.Foreground.shown=true;r.state.granted=false;first.start()
 assert.deepEqual(modes,['suspended','permission']);assert.equal(r.state.opened,0);assert.deepEqual(r.state.headers,[])
})
test('real PC loopback: paired touch approval, test level, encrypted frames, pause/resume, background, re-authorize, OS revoke',
 {skip:process.platform!=='win32',timeout:35000},async t=>{
 const {MobileHost}=require(join(app,'src/mobile-host.cjs'))
 const {createPhoneMic}=require(join(app,'src/phone-mic.cjs'))
 const {WebSocket}=require(join(app,'node_modules/ws'))
 const r=runtime(),state=r.state
 let authorized=false
 const hostMic=createPhoneMic({read:()=>host,loopbackTest:true})
 const host=new MobileHost({phoneMic:hostMic,state:()=>({unit:'phone',demo:false}),permitted:()=>authorized})
 t.after(()=>{r.Foreground.hide();hostMic.close(true);host.stop()})
 await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
 const origin=host.origin,device=new r.DeviceKey(origin),ticket=host.invite().key
 t.after(()=>device.close())
 const ws=new WebSocket(origin.replace('http:','ws:')+'/display',{origin,headers:{'User-Agent':'StarLatitudeHarmony/1 StarLatitudeMic/2'}})
 ws.on('error',()=>{});t.after(()=>ws.terminate())
 await once(ws,'open')
 const event=once(ws,'message')
 const alias=r.dashboardTicket(ticket)
 assert.equal(alias.length,32);assert.notEqual(ticket,alias)
 ws.send(JSON.stringify({pair:alias,nativeTouch:true,expectedUnit:'phone'}))
 const [type,hello]=JSON.parse((await event)[0])
 assert.equal(type,'hello');assert.ok(!JSON.stringify(hello).includes(ticket))
 const response=device.intercept(request(origin,hello.deviceChallenge));await response.done
 assert.equal(response.status,200)
 ws.send('proof:'+response.data)
 await until(()=>host.session?.nativeProof,'dashboard touch')
 assert.equal(hostMic.status().reason,'touch')
 r.Foreground.shown=true
 const events=[],make=()=>new r.PhoneMic(device,1,origin,ticket,s=>events.push(s))
 const start=make();start.start()
 await until(()=>state.headers.length===1,'initial native discovery')
 assert.equal(state.opened,0)
 assert.equal(events.at(-1),'waiting')
 await wait(125);authorized=true
 async function expect(s){
  try{await until(()=>events.at(-1)===s,'native phase '+s,6500)}
  catch{assert.fail(JSON.stringify({expected:s,got:events,faults:state.faults,requests:state.headers.length,pc:hostMic.status().phase}))}
 }
 await expect('ready')
 await until(()=>hostMic.status().auto,'desktop standby')
 assert.equal(hostMic.status().native,'harmony')
 assert.equal(hostMic.listen(true),false)
 assert.equal(state.opened,0);assert.ok(state.headers.length>=2)
 assert.ok(!state.headers.join('').includes(ticket))
 assert.ok(!state.headers.join('').includes(alias))
 const frames=[]
 const bind=async()=>hostMic.open({authorized:()=>authorized,onPcm:frame=>frames.push(Buffer.from(frame))})
 await bind()
 assert.ok(hostMic.test(true));await expect('test')
 await until(()=>hostMic.status().phase==='test','meter ack')
 const peak=Buffer.alloc(3840);peak.writeInt16LE(-16384,84)
 state.input.readData(bytes(peak))
 await until(()=>hostMic.status().level>.49,'level')
 assert.deepEqual(frames,[]);assert.ok(!state.sent.some(h=>h.startsWith('04')))
 assert.ok(hostMic.test(false));await expect('ready')
 await until(()=>hostMic.status().phase==='ready','test ended')
 assert.equal(state.opened,state.released)
 assert.ok(hostMic.listen(true));await expect('streaming')
 await until(()=>hostMic.status().phase==='streaming','listen ack')
 const tone=Buffer.alloc(1280);tone.writeInt16LE(-1024,22)
 const old=state.input.readData
 old(bytes(tone));await until(()=>frames.length===1,'PCM frame');assert.deepEqual(frames[0],tone)
 old(bytes(tone.subarray(0,256)));start.rotated();old(bytes(tone))
 await expect('paused');await until(()=>hostMic.status().paused,'pause acknowledged')
 assert.equal(state.opened,state.released);assert.equal(hostMic.listen(true),false)
 start.toggle();await expect('ready');await until(()=>!hostMic.status().paused,'unpaused')
 assert.equal(frames.length,1);assert.equal(state.opened,state.released)
 assert.ok(hostMic.listen(true));await expect('streaming')
 await until(()=>hostMic.status().phase==='streaming','listen again')
 r.Foreground.hide();old(bytes(tone))
 await expect('suspended');await until(()=>state.released===state.opened&&hostMic.status().phase==='off','background release')
 const count=state.headers.length
 r.Foreground.shown=true
 await wait(100);assert.equal(frames.length,1);assert.equal(state.headers.length,count)
 assert.equal(state.grants.size,0)
 const next=make();next.start();await expect('ready');await until(()=>hostMic.status().auto,'standby with fresh cert')
 assert.equal(hostMic.status().bound,false)
 await bind()
 assert.ok(hostMic.listen(true));await expect('streaming')
 state.granted=false
 for(const event of [...state.grants])event({change:0})
 await expect('permission');await until(()=>state.released===state.opened&&hostMic.status().phase==='off','revocation')
 assert.equal(state.grants.size,0);assert.equal(frames.length,1)
 assert.ok(state.sent.some(s=>s.startsWith('06')));assert.ok(state.sent.some(s=>s.startsWith('07')))
 t.diagnostic(JSON.stringify({events,opened:state.opened,released:state.released,meters:state.sent.filter(h=>h.startsWith('05')).length,pcm:frames.length}))
})

// Exercise the actual page logic without fabricating an ArkUI render. The
// controller-independent paths below are checked separately from the HAP build.
function pageRuntime(view=new Map()){
 const runtimeState=runtime(),{Foreground}=runtimeState
 const s=readFileSync(join(dir,'../pages/Index.ets'),'utf8').replace(/\r/g,'')
 const code=(s.slice(s.indexOf('struct Index'),s.indexOf('  @Builder\n  brandBlock'))+
   s.slice(s.indexOf('  private chooseRole'),s.indexOf('  @Builder\n  roleButton'))+'}\n')
   .replace(/  @Builder\n  micHeader\(\) \{[\s\S]*?\n  private endSession\(/,'  private endSession(')
   .replace('struct Index','class Index').replaceAll('@State ','')
 const scope={allow:false,asked:0,scans:0,links:0,started:0,stopped:0,role:'phone'}
 const abilityAccessCtrl={createAtManager:()=>({requestPermissionsFromUser:async(_context,permissions)=>{
  assert.deepEqual(permissions,['ohos.permission.MICROPHONE']);scope.asked++;scope.granted=scope.allow
 }})}
 const scanCore={ScanType:{QR_CODE:11}}
 const scanBarcode={startScanForResult:async(ctx,opts)=>{
  scope.scans++;assert.deepEqual(opts,{scanTypes:[11],enableMultiMode:false,enableAlbum:false})
  return scope.pending||{scanType:11,originalValue:scope.code}
 }}
 const webview={WebviewController:class{}}
 class PhoneMic{
  constructor(key,id,origin,ticket,notify){scope.links++;this.notify=notify;assert.equal(ticket,scope.ticket);assert.equal(origin,scope.origin)}
  start(){scope.started++;this.notify('waiting')}
  toggle(){scope.pauses=(scope.pauses||0)+1;this.notify('paused')}
  stop(){scope.stopped++;this.notify('off')}
 }
 const preferences={getPreferencesSync:(_ctx,opts)=>{
  if(opts.name==='receiver_view_v1')return {
   getSync:(k,fallback)=>view.get(k)??fallback,putSync:(k,v)=>view.set(k,v),flush:async()=>{}
  }
  assert.deepEqual(opts,{name:'receiver_mic_v1'})
  return {getSync:(k,fallback)=>scope.remember??fallback,putSync:(k,v)=>{assert.equal(k,'foregroundChosen');assert.equal(typeof v,'boolean');scope.remember=v},flush:async()=>{}}
 }}
 class WebResourceResponse{
  setResponseCode(value){this.code=value} setReasonMessage(){} setResponseMimeType(){} setResponseHeader(){} setResponseData(){}
 }
 // Exercise the actual handoff scheduling. Only the platform base is stubbed.
 const frame=s.slice(s.indexOf('class PairFrame extends FrameCallback'),s.indexOf('@Entry'))
 const PairFrame=Function('FrameCallback',"'use strict';\n"+stripTypeScriptTypes(frame)+'\nreturn PairFrame')(class {})
 // In-memory only. Report tests never touch the system clipboard or package service.
 const bundleManager={BundleFlag:{GET_BUNDLE_INFO_DEFAULT:0},getBundleInfoForSelf:async flags=>{
  scope.versionRequests=(scope.versionRequests||0)+1
  assert.equal(flags,0)
  if(scope.bundleError)throw Error('Bundle service unavailable')
  return {versionName:scope.bundleVersion}
 }}
 const pasteboard={
  MIMETYPE_TEXT_PLAIN:'text/plain',ShareOption:{LOCALDEVICE:1},
  createData:(mime,text)=>({mime,text,getProperty:()=>({}),setProperty(options){this.options=options}}),
  getSystemPasteboard:()=>({setData:async data=>{scope.clipboard=data}})
 }
 const apis={PairFrame,WebResourceResponse,bundleManager,pasteboard,preferences,webview,scanCore,scanBarcode,abilityAccessCtrl,privateOrigin,parseScan,DeviceKey:runtimeState.DeviceKey,
  PhoneMic,Foreground,dashboardTicket:runtimeState.dashboardTicket,micPermission:()=>!!scope.granted}
 const Page=Function(...Object.keys(apis),"'use strict';\n"+stripTypeScriptTypes(code)+'\nreturn Index')(...Object.values(apis))
 const page=new Page()
 page.getUIContext=()=>({getHostContext:()=>({applicationInfo:{accessTokenId:100}}),
  postFrameCallback:cb=>{if(scope.holdFrame)scope.frame=cb;else cb.onIdle()}})
 scope.origin='http://192.168.5.2:42880';scope.ticket=crypto.randomBytes(24).toString('base64url')
 scope.code=scope.origin+'/#pair='+scope.ticket
 Foreground.shown=true
 return {scope,page,Foreground}
}
test('ArkUI logic: dashboard defaults, declined access, manual and older QR fallback, desktop never asks for microphone',async()=>{
 const {scope,page}=pageRuntime()
 page.aboutToAppear()
 assert.equal(page.asDisplay,false);assert.equal(page.micWanted,false)
 assert.equal(scope.asked,0)
 await page.allowMic(true)
 assert.equal(scope.asked,1);assert.equal(page.micWanted,false)
 await page.scanReceiver()
 assert.ok(page.url.endsWith('&sl-device=phone'));assert.ok(!page.url.includes(scope.ticket))
 assert.ok(page.device);assert.equal(page.micPhase,'off')
 assert.equal(scope.links,0);assert.equal(page.onBackPress(),true);assert.equal(page.url,'')
 page.chooseRole(true)
 await page.allowMic(true);assert.equal(scope.asked,1)
 await page.scanReceiver();assert.equal(page.url,scope.code+'&sl-device=desktop')
 assert.equal(page.device,undefined);assert.equal(scope.links,0)
 page.onBackPress();page.chooseRole(false);page.legacy=true
 await page.allowMic(true);await page.scanReceiver()
 assert.equal(page.url,scope.code+'&sl-device=phone');assert.equal(page.device,undefined);assert.equal(scope.asked,1)
 page.onBackPress();scope.allow=true
 await page.allowMic(true);assert.equal(page.micWanted,true)
 page.address='192.168.5.2'
 page.openReceiver()
 assert.equal(page.micWanted,false);assert.equal(page.device,undefined)
 assert.equal(page.url,scope.origin+'/#sl-device=phone');assert.equal(scope.links,0)
 assert.ok(!page.journal.join(' ').includes(scope.ticket));assert.ok(!page.journal.join(' ').includes(page.address))
})
test('ArkUI logic: one scanner entry, only after proof, no duplicate links, stop on exit and no resume on a late callback',async()=>{
 const {scope,page,Foreground}=pageRuntime()
 scope.allow=true;await page.allowMic(true)
 await page.scanReceiver()
 assert.equal(scope.asked,1);assert.equal(scope.scans,1);assert.equal(scope.links,0)
 assert.equal(page.micPhase,'authorization')
 const after=page.device.onTouch
 after();after();await page.scanReceiver()
 assert.equal(scope.links,1);assert.equal(scope.scans,1);assert.equal(scope.started,1)
 assert.equal(page.micPhase,'waiting');assert.ok(!page.url.includes(scope.ticket))
 page.onBackPress();after()
 assert.equal(scope.links,1);assert.equal(scope.stopped,1);assert.equal(page.nativeTicket,'')
 await page.allowMic(true);await page.scanReceiver()
 Foreground.hide();Foreground.shown=true
 page.device.onTouch();assert.equal(scope.links,1);assert.equal(page.micPhase,'suspended')
 await page.allowMic(true)
 assert.equal(scope.links,2);assert.equal(scope.asked,1);assert.equal(scope.scans,2)
 page.closeMic();page.device.onTouch()
 assert.equal(scope.links,2);assert.equal(page.nativeTicket,'');assert.equal(scope.stopped,2)
})
test('ArkUI logic: wrong scan type, duplicate tap, and a late scanner result cannot open the viewer',async()=>{
 const {scope,page}=pageRuntime()
 const original=scope.code
 scope.code='https://example.com/';await page.scanReceiver()
 assert.equal(page.url,'');assert.equal(page.scanning,false)
 let done
 scope.pending=new Promise(resolve=>{done=resolve})
 const a=page.scanReceiver();await page.scanReceiver()
 assert.equal(scope.scans,2);assert.equal(page.scanning,true)
 page.aboutToDisappear();done({scanType:11,originalValue:original});await a
 assert.equal(page.url,'');assert.equal(page.scanning,false)
 scope.pending=Promise.resolve({scanType:0,originalValue:original});await page.scanReceiver()
 assert.equal(page.url,'')
})
async function pendingScan(page,scope){
 const before=scope.scans
 let resolve,reject
 scope.pending=new Promise((ok,fail)=>{resolve=ok;reject=fail})
 const task=page.scanReceiver()
 await until(()=>scope.scans===before+1,'mock system scanner opened')
 scope.pending=undefined
 return {task,resolve,reject}
}
test('Harmony scanner cancellation and service failure unlock the same role for an explicit retry',async()=>{
 for(const [code,event,hint] of [[1000500002,'scan_cancel',/已取消扫码/],[1000500001,'scan_failed',/暂时无法扫码/]]){
  for(const desktop of [false,true]){
   const {page,scope,Foreground}=pageRuntime()
   page.chooseRole(desktop)
   const scan=await pendingScan(page,scope)
   Foreground.hide()
   await page.scanReceiver()
   page.chooseRole(!desktop)
   Foreground.shown=true
   scan.reject({code,message:scope.code})
   await scan.task
   assert.equal(page.url,'');assert.equal(page.device,undefined);assert.equal(page.nativeTicket,'')
   assert.equal(page.scanning,false);assert.equal(page.asDisplay,desktop);assert.equal(scope.scans,1)
   assert.match(page.hint,hint);assert.equal(page.journal.at(-1).split(' ').at(-1),event)
   assert.ok(![page.hint,...page.journal].join(' ').includes(scope.ticket))
   await page.scanReceiver()
   assert.equal(scope.scans,2);assert.equal(page.scanning,false)
   assert.ok(page.url.endsWith(desktop?'&sl-device=desktop':'&sl-device=phone'))
   assert.equal(scope.asked+scope.links+scope.started,0)
   page.aboutToDisappear()
  }
 }
})
test('Harmony system scanner can hand back one result after foreground restoration without starting audio',async()=>{
 const {page,scope,Foreground}=pageRuntime()
 scope.allow=true
 await page.allowMic(true)
 const scan=await pendingScan(page,scope)
 Foreground.hide()
 assert.equal(page.url,'');assert.equal(scope.links,0)
 Foreground.shown=true
 await page.scanReceiver()
 scan.resolve({scanType:11,originalValue:scope.code})
 await scan.task
 assert.equal(scope.scans,1);assert.equal(page.scanning,false)
 assert.ok(page.url.endsWith('&sl-device=phone'));assert.equal(page.micPhase,'authorization')
 assert.equal(scope.asked,1);assert.equal(scope.links+scope.started,0)
 assert.equal(page.onBackPress(),true);assert.equal(page.url,'');assert.equal(page.nativeTicket,'')
})
test('Harmony stale QR success, cancellation or failure cannot finish or alter a subsequent scan',async()=>{
 for(const code of [0,1000500002,1000500001]){
  const {page,scope}=pageRuntime()
  page.chooseRole(true)
  const old=await pendingScan(page,scope)
  page.aboutToDisappear()
  page.aboutToAppear()
  page.chooseRole(true)
  const current=await pendingScan(page,scope)
  const before={hint:page.hint,journal:[...page.journal]}
  if(code)old.reject({code})
  else old.resolve({scanType:11,originalValue:scope.code})
  await old.task
  assert.equal(page.scanning,true);assert.equal(page.url,'')
  assert.equal(page.hint,before.hint);assert.deepEqual(page.journal,before.journal)
  current.resolve({scanType:11,originalValue:scope.code})
  await current.task
  assert.equal(scope.scans,2);assert.equal(page.url,scope.code+'&sl-device=desktop')
  assert.equal(page.scanning,false);assert.equal(scope.asked+scope.links,0)
  page.aboutToDisappear()
 }
})
test('Harmony report asks for its own bundle version only on copy and stays local on lookup failure',async()=>{
 const {page,scope}=pageRuntime()
 page.aboutToAppear()
 await page.scanReceiver()
 page.onBackPress()
 assert.equal(scope.versionRequests,undefined)
 const app=JSON.parse(readFileSync(join(root,'receivers/harmony/AppScope/app.json5'),'utf8')).app
 for(const version of [app.versionName,'7.8.9',null]){
  scope.bundleVersion=version
  scope.bundleError=version===null
  scope.clipboard=undefined
  await page.copyReport()
  const {text,options,mime}=scope.clipboard
  assert.equal(text.split('\n')[0],'Star Latitude / HarmonyOS'+(version?' '+version:''))
  assert.equal(mime,'text/plain');assert.equal(options.shareOption,1)
  assert.ok(text.includes('scan_phone'));assert.ok(!text.includes(scope.ticket)&&!text.includes(scope.origin))
 }
 assert.equal(scope.versionRequests,3)
})
test('pending native capture invalidated by background shutdown never emits stale PCM or acknowledgement',async()=>{
 const r=runtime(),{state}=r,origin='http://10.1.2.3:42880'
 let release
 state.waitStart=new Promise(resolve=>{release=resolve})
 r.Foreground.shown=true
 const events=[]
 const mic=new r.PhoneMic(new r.DeviceKey(origin),1,origin,'x'.repeat(32),s=>events.push(s))
 mic.active=true;mic.armed=true;mic.commands.seq=2
 mic.tls={send:async()=>assert.fail('unexpected packet'),close:async()=>{}}
 r.Foreground.mic=mic
 mic.command(1,2)
 await until(()=>state.input?.readData,'mock input')
 const old=state.input.readData
 r.Foreground.hide()
 old(bytes(Buffer.alloc(1280)))
 release()
 await until(()=>state.released===1,'capture close')
 assert.deepEqual(events,['suspended']);assert.equal(mic.capture,undefined)
})

for(const agent of ['StarLatitudeHarmony/1 StarLatitudeMic/2','StarLatitudeAndroid/5 StarLatitudeDevice/6 StarLatitudeBuild/30 StarLatitudeMic/2']){
 test(agent.split('/')[0]+' derived QR pairs a demo dashboard without granting native microphone trust',async t=>{
  const {MobileHost}=require(join(app,'src/mobile-host.cjs'))
  const {createPhoneMic}=require(join(app,'src/phone-mic.cjs'))
  const {WebSocket}=require(join(app,'node_modules/ws'))
  let demo=true,discoveries=0
  const hostMic=createPhoneMic({read:()=>host,loopbackTest:true})
  const host=new MobileHost({phoneMic:{discover:async h=>{discoveries++;return hostMic.discover(h)}},
   state:()=>({unit:'phone',demo}),permitted:()=>true})
  t.after(()=>{hostMic.close(true);host.stop()})
  await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
  const origin=host.origin,r=runtime(),ticket=host.invite().key
  const ws=new WebSocket(origin.replace('http:','ws:')+'/display',{origin,headers:{'User-Agent':agent}})
  ws.on('error',()=>{});t.after(()=>ws.terminate())
  await once(ws,'open')
  const event=once(ws,'message')
  ws.send(JSON.stringify({pair:r.dashboardTicket(ticket),nativeTouch:true,expectedUnit:'phone'}))
  const [type,hello]=JSON.parse((await event)[0]);assert.equal(type,'hello')
  assert.equal(host.active,true);assert.ok(!hello.deviceChallenge);assert.equal(host.session.nativeProof,false)
  assert.ok(!JSON.stringify(hello).includes(ticket))
  const result=await fetch(origin+'/.well-known/star-latitude-mic-v2',{headers:{'X-Star-Latitude-Mic':'2'},redirect:'error'})
  assert.equal(result.status,409);assert.equal(discoveries,0)
  assert.equal(await hostMic.discover(host),null)
  assert.equal(hostMic.status().auto,false);assert.equal(hostMic.listen(true),false)
  demo=false
  assert.equal(await hostMic.discover(host),null)
  assert.equal(hostMic.status().bound,false)
  assert.equal(r.state.opened,0)
 })
}

test('Harmony three consent choices persist only intent, not permission or the microphone',async()=>{
 const {page,scope}=pageRuntime()
 page.aboutToAppear()
 assert.equal(page.micAlways,false)
 assert.equal(scope.asked,0)
 await page.allowMic(true,true)
 assert.equal(scope.remember,false);assert.equal(page.micWanted,false)
 scope.allow=true
 await page.allowMic(true,false)
 assert.equal(page.micWanted,true);assert.equal(scope.remember,false)
 await page.scanReceiver();page.device.onTouch();assert.equal(scope.started,1)
 page.onBackPress()
 assert.equal(page.micWanted,false);assert.equal(scope.stopped,1)
 await page.allowMic(true,true)
 assert.equal(page.micAlways,true);assert.equal(scope.remember,true)
 page.chooseRole(true)
 assert.equal(page.micWanted,false)
 await page.allowMic(true,true)
 assert.equal(page.micWanted,false)
 page.chooseRole(false)
 assert.equal(page.micWanted,true);assert.equal(scope.asked,2)
 assert.equal(scope.started,1)
 await page.scanReceiver();page.device.onTouch()
 assert.equal(scope.started,2)
 await page.allowMic(false)
 assert.equal(scope.stopped,2);assert.equal(scope.remember,false)
 assert.equal(page.micWanted,false);assert.equal(page.nativeTicket,'')
 page.onBackPress()
 scope.remember=true;scope.granted=false;page.aboutToAppear()
 assert.equal(page.micWanted,false)
 assert.equal(scope.remember,false);assert.equal(scope.asked,2)
 assert.equal(scope.started,2)
})

test('Harmony dashboard reserves no mic row. Back pauses active capture and opens explicit controls only',async()=>{
 const ui=readFileSync(join(dir,'../pages/Index.ets'),'utf8').replace(/\r/g,'')
 const body=ui.slice(ui.indexOf('  build() {'))
 assert.doesNotMatch(body,/micHeader|micPhase|micLabel|Button\(|Text\(/)
 assert.match(body,/if \(this\.managingMic\) \{ this\.microphoneOptions\(\) \}/)
 assert.match(body,/Web\(\{[\s\S]+\.layoutWeight\(1\)\.width\('100%'\)/)
 for(const phase of ['ready','streaming','test','paused','suspended','network']){
  const {scope,page}=pageRuntime()
  scope.allow=true
  await page.allowMic(true,false);await page.scanReceiver();page.device.onTouch()
  page.mic.notify(phase)
  assert.equal(page.managingMic,false)
  assert.equal(page.onBackPress(),true)
  assert.equal(page.managingMic,true)
  assert.ok(page.url)
  assert.equal(scope.pauses||0,['streaming','test'].includes(phase)?1:0)
  if(phase==='test'){
   await page.allowMic(false);assert.ok(page.url);assert.equal(page.micWanted,false)
  }
  assert.equal(page.onBackPress(),true)
  assert.equal(page.url,'');assert.equal(page.managingMic,false)
  assert.equal(scope.stopped,1)
 }
})

test('Receiver: Harmony remembers the successful view only, reconnects without scanning or activating audio',async()=>{
 for(const desktop of [false,true]){
  const view=new Map()
  const first=pageRuntime(view),base=first.scope.origin+'/'
  const req=(op,origin=base,marked=true)=>({
   getRequestUrl:()=>origin+'.well-known/star-latitude-receiver/'+op,getRequestMethod:()=>'GET',
   getRequestHeader:()=>marked?[{headerKey:'x-star-latitude-receiver',headerValue:'1'}]:[],
   isMainFrame:()=>false,isRedirect:()=>false
  })
  first.page.aboutToAppear()
  first.page.chooseRole(desktop)
  await first.page.scanReceiver()
  assert.equal(first.scope.scans,1)
  assert.ok(!view.get('origin'))
  assert.equal(first.page.receiverState(req('phone','http://10.1.2.3:42883/')),null)
  first.page.receiverState(req('phone',base,false))
  first.page.receiverState(req('other'))
  await wait(5)
  assert.ok(!view.get('origin'))
  const unit=desktop?'desktop':'phone'
  assert.equal(first.page.receiverState(req(unit)).code,200)
  await until(()=>view.get('origin')===base,'private origin saved')
  assert.deepEqual([...view.keys()].sort(),['display','origin','seen'])
  assert.equal(view.get('display'),desktop)
  first.page.aboutToDisappear()
  const second=pageRuntime(view)
  second.scope.remember=true;second.scope.granted=true
  second.page.aboutToAppear()
  assert.equal(second.page.url,base+'#sl-device='+unit+'&sl-resume=1')
  assert.equal(second.page.nativeTicket,'')
  assert.equal(second.page.asDisplay,desktop)
  assert.equal(second.scope.scans+second.scope.asked+second.scope.links,0)
  second.page.receiverState(req('clear'))
  await until(()=>!view.get('origin'),'reset')
  assert.ok(second.page.url) // user can confirm on the PC instead of scanning again
  assert.equal(second.scope.scans+second.scope.asked+second.scope.links,0)
  second.page.onBackPress()
  assert.equal(second.page.url,'')
  assert.equal(view.get('origin'),'')
  const third=pageRuntime(view)
  third.page.aboutToAppear()
  assert.equal(third.page.url,'')
  assert.equal(third.page.asDisplay,desktop)
 }
})
test('Receiver: Harmony rejects stale, malformed and secret-bearing addresses on app launch',()=>{
 for(const [origin,seen] of [['http://10.0.0.7:42880/',Date.now()-43200000],
  ['http://10.0.0.7:42880/',Date.now()+60000],['http://10.0.0.7:42880/#pair='+'a'.repeat(32),Date.now()],
  ['http://8.8.8.8:42880/',Date.now()],['http://10.0.0.7:8888/',Date.now()]]){
  const view=new Map([['origin',origin],['seen',seen],['display',true]])
  const {page,scope}=pageRuntime(view)
  page.aboutToAppear()
  assert.equal(page.url,'')
  assert.equal(page.asDisplay,true)
  assert.ok(!view.get('origin'))
  assert.equal(scope.asked+scope.scans,0)
 }
})

test('scan feedback precedes the system scanner and a destroyed or background page cannot launch it',async()=>{
 for(const stop of ['exit','hide','idle','watchdog']){
  const {scope,page,Foreground}=pageRuntime()
  scope.holdFrame=true
  const task=page.scanReceiver()
  assert.equal(scope.scans,0);assert.equal(page.scanning,true)
  await page.scanReceiver()
  if(stop==='exit')page.aboutToDisappear()
  if(stop==='hide')Foreground.shown=false
  if(stop!=='watchdog')scope.frame.onIdle()
  await task
  scope.frame.onIdle();await Promise.resolve()
  const opens=stop==='idle'||stop==='watchdog'
  assert.equal(scope.scans,opens?1:0)
  assert.equal(page.scanning,false);assert.equal(Boolean(page.url),opens)
  assert.equal(scope.asked,0);assert.equal(scope.links,0)
  assert.ok(!JSON.stringify(page.journal).includes(scope.ticket))
  Foreground.shown=true
 }
})

test('Harmony scan hands off after a busy frame without needing idle or watchdog',async t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 for(const stop of ['frame','hide','exit','idle']){
  const {page,scope,Foreground}=pageRuntime()
  scope.holdFrame=true
  const task=page.scanReceiver()
  assert.equal(page.scanning,true)
  assert.equal(scope.scans,0)
  t.mock.timers.tick(16)
  scope.frame.onFrame(16000000)
  scope.frame.onFrame(16000000)
  assert.equal(scope.scans,0)
  if(stop==='hide')Foreground.hide()
  if(stop==='exit')page.aboutToDisappear()
  if(stop==='idle')scope.frame.onIdle(3000000)
  t.mock.timers.tick(1)
  await Promise.resolve()
  const expected=Number(stop==='frame'||stop==='idle')
  assert.equal(scope.scans,expected,stop)
  t.mock.timers.tick(100)
  scope.frame.onIdle(3000000)
  await task
  assert.equal(scope.scans,expected)
  assert.equal(page.scanning,false)
  assert.equal(Boolean(page.url),Boolean(expected))
  assert.equal(scope.asked+scope.links+scope.started,0)
  Foreground.shown=true
 }
})
