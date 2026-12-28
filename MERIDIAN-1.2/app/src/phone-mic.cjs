// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Optional native Android input. The ordinary mobile HTTP/WebSocket connection
// never carries the invitation, microphone data, certificate or PCM callbacks.
'use strict'
const tls=require('node:tls'),net=require('node:net'),crypto=require('node:crypto')
const {spawn}=require('node:child_process'),path=require('node:path')
const QRCode=require('qrcode-terminal/vendor/QRCode')
const CODE=29, QR_TTL=120000, SESSION_TTL=7200000, PCM_BYTES=1280
const MODE={ready:0,streaming:1,test:2},PHASE=['ready','streaming','test']
const rand=()=>crypto.randomBytes(24).toString('base64url')
const safe=(fn,...args)=>{try{return fn?.(...args)}catch{return undefined}}
const decode=s=>{const v=Buffer.from(s,'base64url');if(v.toString('base64url')!==s)throw Error('encoding');return v}
const digest=b=>crypto.createHash('sha256').update(b).digest()
const local=ip=>net.isIPv4(ip)&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)
// Windows PowerShell / .NET Framework. The RSA key is unnamed, in memory
// only. Do not create a trust entry, change execution policy or write files.
// Password and certificate use anonymous pipes, never command-line arguments.
const createPfx=String.raw`
$ErrorActionPreference='Stop'
$pass=[Console]::ReadLine()
$hostIp=[Net.IPAddress]::Parse([Console]::ReadLine())
$rsa=[Security.Cryptography.RSACng]::new(2048)
try{
 if(-not $rsa.Key.IsEphemeral){throw 'key'}
 $req=[Security.Cryptography.X509Certificates.CertificateRequest]::new(
    'CN=Star Latitude temporary phone microphone',$rsa,[Security.Cryptography.HashAlgorithmName]::SHA256,[Security.Cryptography.RSASignaturePadding]::Pkcs1)
 $san=[Security.Cryptography.X509Certificates.SubjectAlternativeNameBuilder]::new()
 $san.AddIpAddress($hostIp)
 $req.CertificateExtensions.Add($san.Build())
 $usage=[Security.Cryptography.OidCollection]::new()
 [void]$usage.Add([Security.Cryptography.Oid]::new('1.3.6.1.5.5.7.3.1'))
 $req.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509EnhancedKeyUsageExtension]::new($usage,$true))
 $now=[DateTimeOffset]::UtcNow
 $cert=$req.CreateSelfSigned($now.AddMinutes(-5),$now.AddMinutes(130))
 try{
  $der=$cert.RawData
  $length=[BitConverter]::GetBytes([int]$der.Length)
  $pfx=$cert.Export([Security.Cryptography.X509Certificates.X509ContentType]::Pfx,$pass)
  $outStream=[Console]::OpenStandardOutput()
  $outStream.Write($length,0,4)
  $outStream.Write($der,0,$der.Length)
  $outStream.Write($pfx,0,$pfx.Length)
  $outStream.Flush()
  [Array]::Clear($pfx,0,$pfx.Length)
 }finally{$cert.Dispose()}
}finally{$rsa.Dispose()}
`
function temporaryCertificate(ip){
 return new Promise((resolve,reject)=>{
  if(process.platform!=='win32'||!process.env.SystemRoot||!net.isIPv4(ip)){reject(Error('certificate'));return}
  const passphrase=rand()
  const exe=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
  const p=spawn(exe,['-NoLogo','-NoProfile','-NonInteractive','-Command',createPfx],
   {windowsHide:true,stdio:['pipe','pipe','ignore'],timeout:12000})
  const parts=[]
  let bytes=0,overflow=false
  p.stdout.on('data',buf=>{
   if((bytes+=buf.length)>16384){overflow=true;buf.fill(0);p.kill();return}
   parts.push(buf)
  })
  p.stdin.on('error',()=>{})
  p.on('error',()=>reject(Error('certificate')))
  p.on('close',code=>{
   const file=Buffer.concat(parts)
   for(const b of parts)b.fill(0)
   if(code||overflow||bytes<512){file.fill(0);reject(Error('certificate'));return}
   const end=file.readUInt32LE(0)+4
   if(end<256||end>bytes-512){file.fill(0);reject(Error('certificate'));return}
   const der=file.subarray(4,end)
   resolve({pfx:file.subarray(end),passphrase,pin:digest(der).toString('base64url'),cert:der.toString('base64url')})
  })
  p.stdin.end(passphrase+'\n'+ip+'\n','ascii')
 })
}
// Only the native scanner and the PC know the original pairing secret. The
// dashboard gets a different 24-byte one-time value. Do not put the secret
// on the session object, in an HTTP query, in an event or in persistent state.
const pairs=new WeakMap()
function nativeBuild(ua){
 if(typeof ua!=='string'||!/\bStarLatitudeMic\/2\b/.test(ua))return null
 if(/\bStarLatitudeHarmony\/1\b/.test(ua))return 'harmony'
 return /\bStarLatitudeAndroid\/5\b/.test(ua)&&Number(/\bStarLatitudeBuild\/(\d{1,8})\b/.exec(ua)?.[1])>=30?'android':null
}
function nativeInvite(alias,key){
 if(typeof key!=='string'||typeof alias!=='string'||!/^[\w-]{32}$/.test(key)||!/^[\w-]{32}$/.test(alias))return false
 return crypto.timingSafeEqual(digest(Buffer.from('SL-DASHBOARD-V2\n'+key,'ascii')).subarray(0,24),Buffer.from(alias,'base64url'))
}
function rememberMicPair(session,key,platform){
 if(session&&['android','harmony'].includes(platform)&&/^[\w-]{32}$/.test(key))
  pairs.set(session,{key,platform})
}
const signMac=(key,text)=>crypto.createHmac('sha256',Buffer.from(key,'ascii')).update(text,'ascii').digest()
const body=(s,domain,nonce)=>[domain,s.origin,String(s.port),s.pin,...(nonce?[nonce]:[])].join('\n')
// Some valid QR masks resemble an extra corner to ZXing. Prefer the
// encoder's default, then standard masks at the same error-correction
// level. No edits to the module pixels or the scanned credential.
function nearFinder(grid, x, y, dx, dy) {
 const dark=i=>grid[y+i*dy]?.[x+i*dx]
 let l=1,r=1
 while(dark(-l)&&l<=7)l++
 while(dark(r)&&r<=7)r++
 if(Math.abs(l-r)>1||l+r<3||l+r>9)return false
 const w1=dark(-l-1)?1:2
 const w2=dark(r+1)?1:2
 if(!dark(-l-w1)||!dark(r+w2))return false
 const b1=dark(-l-w1-1)?2:1
 const b2=dark(r+w2+1)?2:1
 if(dark(-l-w1-b1)||dark(r+w2+b2))return false
 const sum=w1+w2+b1+b2+l+r-1
 return sum<15&&(sum>=10||Math.max(b1,b2,w1,w2)===1)
}
function finderConflicts(qr){
 const a=qr.modules,n=a.length
 let penalties=0
 for(let y=2;y<n-2;y++)for(let x=2;x<n-2;x++){
  if(!a[y][x]||Math.min(x,n-1-x)<=6&&y<=6||x<=6&&y>=n-7)continue
  if(nearFinder(a,x,y,1,0)&&nearFinder(a,x,y,0,1))penalties++
 }
 return penalties
}
function makeReadableQr(qr){
 for(let i=0;i<4;i++){
  qr.make()
  if(!finderConflicts(qr)||typeof qr.makeImpl!=='function')return
  const chosen=qr.modules
  for(let j=0;j<8;j++){
   qr.makeImpl(false,j)
   if(!finderConflicts(qr))return
  }
  if(i<3){
   qr.typeNumber++
   qr.dataCache=null
  }else qr.modules=chosen
 }
}

function proof(raw,session,nonce){
 try{
  if(!/^(?:[\w-]{32}|[\w-]{43}) [\w-]{110,150} [\w-]{80,104}$/.test(raw))return false
  const [secret,pub,signature]=raw.split(' ')
  const auto=session.kind==='N'
  if(!auto&&(secret.length!==32||!crypto.timingSafeEqual(Buffer.from(secret),Buffer.from(session.secret))))return false
  const key=crypto.createPublicKey({key:decode(pub),format:'der',type:'spki'})
  if(key.asymmetricKeyType!=='ec'||key.asymmetricKeyDetails?.namedCurve!=='prime256v1')return false
  const fingerprint=digest(key.export({format:'der',type:'spki'})).toString('hex')
  if(fingerprint!==session.verified)return false
  // Deliberately a separate signing context from the WebView touch proof.
  const message=auto?body(session,'STAR-LATITUDE-MIC-V2',nonce):
    ['STAR-LATITUDE-MIC-V1',session.origin,String(session.port),session.pin,secret,session.kind,nonce].join('\n')
  if(auto&&(secret.length!==43||!crypto.timingSafeEqual(decode(secret),signMac(session.secret,message))))return false
  return crypto.verify('sha256',Buffer.from(message,'ascii'),key,decode(signature))
 }catch{return false}
}
function send(s,kind){
 const packet=Buffer.alloc(5)
 packet[0]=kind;packet.writeUInt32BE(s.seq,1)
 s.socket.write(packet)
}
function createPhoneMic({read,clock=Date.now,loopbackTest=false}={}){
 let live=null,last=''
 const observers=new Set()
 const ipAllowed=ip=>local(ip)||(loopbackTest&&ip==='127.0.0.1')
 function candidate(){
  const h=safe(read)
  if(!h?.active||!h.peer||!h.session||!ipAllowed(h.net?.address)||!ipAllowed(h.peerIp)||
    h.origin!=='http://'+h.net.address+':'+h.port||!h.local(h.peerIp))return {reason:'no-device'}
  if(!pairs.has(h.session)&&(!Number.isSafeInteger(h.session.androidCode)||h.session.androidCode<CODE))return {reason:'app-update'}
  if(h.session.nativeProof!==true||!/^[0-9a-f]{64}$/.test(h.session.verified))return {reason:'identity'}
  if(h.permitted()!==true)return {reason:'touch'}
  return {h}
 }
 const eligibility=()=>safe(candidate)||{reason:'no-device'}
 function status(){
  const s=live,{h,reason}=eligibility()
  const paired=pairs.get(h?.session)
  return {available:!!h,phase:s?.phase||'off',reason:reason||last,until:s?.until||0,
   modules:s?.phase==='pairing'?s.modules:null,level:s?.phase==='test'?s.level:0,testOnly:!!s&&(s.kind==='T'||s.testOnly===true),
   auto:!!(s?.kind==='N'&&s.connected&&s.phase!=='starting'),bound:!!s?.bound,paused:!!s?.paused,
   native:paired?.platform||''}
 }
 function watch(fn){
  if(typeof fn!=='function')return ()=>{}
  observers.add(fn)
  return ()=>observers.delete(fn)
 }
 function publish(cb){
  const state=status()
  safe(cb,state)
  for(const fn of observers)safe(fn,state)
 }
 function notify(s){if(live===s)publish(s.onState)}
 function stop(s,reason=''){
  if(!s||live!==s)return
  live=null;last=reason
  clearInterval(s.timer)
  clearTimeout(s.deadline)
  s.secret='';s.modules=null
  s.onPcm=null;s.authorized=null
  if(s.peer&&s.leave)s.peer.off('close',s.leave)
  s.socket?.destroy()
  for(const sock of s.clients)sock.destroy()
  s.clients.clear()
  if(s.server?.listening)s.server.close()
  publish(s.onState);s.onState=null
 }
 function close(disconnect=false){
  const s=live
  if(s?.kind==='N'&&s.connected&&disconnect!==true){
   s.bound=false;s.testOnly=false;s.onPcm=s.authorized=s.onState=null
   if(!select(s,MODE.ready))stop(s)
   else notify(s)
  }else stop(s)
  return status()
 }
 function valid(s){
  if(!s||s!==live)return false
  const {h}=eligibility()
  if(!h||h!==s.host||h.peer!==s.peer||h.peerIp!==s.ip||s.origin!==h.origin||h.session!==s.session||
     h.session.verified!==s.verified||(s.bound&&safe(s.authorized)!==true)){
   stop(s,'unauthorized');return false
  }
  const now=clock()
  if(now>=s.until||now<s.since-2000){stop(s,'expired');return false}
  return true
 }
 function select(s,mode,force=false){
  if(!valid(s)||!s.socket||s.socket.destroyed||!s.connected||mode===MODE.streaming&&s.kind==='T')return false
  if(mode!==MODE.ready&&(!s.bound||s.paused||s.testOnly&&mode===MODE.streaming))return false
  if(!force&&s.mode===mode&&s.seq)return true
  s.seq=(s.seq+1)>>>0
  if(!s.seq){stop(s,'expired');return false}
  s.mode=mode;s.confirmed=false;s.level=0
  s.ackUntil=clock()+4500
  // Do not signal readiness until the phone has actually stopped its recorder.
  if(s.phase!=='pairing')s.phase='ready'
  if(!valid(s))return false
  try{send(s,mode);return true}catch{stop(s,'network');return false}
 }
 function listen(on){
  const s=live
  if(!s||typeof on!=='boolean'||s.kind==='T'||s.mode===MODE.test)return false
  return select(s,on?MODE.streaming:MODE.ready)
 }
 function test(on){
  if(!live||typeof on!=='boolean')return false
  if(!on&&live.mode!==MODE.test)return valid(live)&&!!live.connected
  return select(live,on?MODE.test:MODE.ready)
 }
 function got(s,kind,seq,data){
  if(!valid(s))return false
  if((kind===6||kind===7)&&s.kind==='N'&&seq>0&&seq<=s.seq){
   if(kind===7&&(!s.paused||seq!==s.seq))return true
   s.paused=kind===6
   if(!select(s,MODE.ready,true))return false
   notify(s);return true
  }
  if(seq!==s.seq)return seq<s.seq // Stale frames from a stopped take are discarded.
  const now=clock()
  if(kind===3){s.pong=now;return true}
  if(kind===s.mode&&!s.confirmed){
   s.confirmed=true;s.ackUntil=0;s.phase=PHASE[kind];s.frameAt=now;s.lastLevel=0
   s.credit=6;s.lastCredit=now
   notify(s);return true
  }
  if(!s.confirmed||!(kind===4&&s.mode===MODE.streaming||kind===5&&s.mode===MODE.test))return false
  // A brief TCP burst is fine. We never queue a backlog or replay old speech.
  s.credit=Math.min(9,s.credit+Math.max(0,now-s.lastCredit)/39)
  if(s.credit<1||now-s.frameAt>1800)return false
  s.credit--;s.lastCredit=s.frameAt=now
  if(kind===5){
   if(now-s.lastLevel>=90){
    s.lastLevel=now;s.level=Math.min(1,data.readUInt16BE(0)/32767);notify(s)
   }
  }else{
   try{s.onPcm(Buffer.from(data))}catch{stop(s,'consumer');return false}
  }
  return true
 }
 function connect(s,sock){
  if(!valid(s)||s.socket||sock.remoteAddress!==s.ip||!sock.getProtocol()?.startsWith('TLSv1.')){
   sock.destroy();return
  }
  const nonce=rand()
  let pending=Buffer.alloc(0),logged=false
  sock.setTimeout(5500,()=>sock.destroy())
  sock.setNoDelay(true)
  sock.on('error',()=>sock.destroy())
  sock.on('close',()=>{
   pending.fill(0)
   if(s.socket===sock)stop(s,'disconnected')
  })
  sock.write((s.kind==='N'?'SLMIC2 ':'SLMIC1 ')+nonce+'\n','ascii')
  sock.on('data',chunk=>{
   try{
    if(!valid(s)||sock.destroyed){sock.destroy();return}
    if(!logged){
     if(s.socket||pending.length+chunk.length>324){sock.destroy();return}
     pending=Buffer.concat([pending,chunk])
     const end=pending.indexOf(10)
     if(end<0)return
     if(s.socket||end+1!==pending.length||!proof(pending.toString('latin1',0,end),s,nonce)){sock.destroy();return}
     pending.fill(0);pending=Buffer.alloc(0)
     logged=true;s.socket=sock;s.connected=true
     sock.setTimeout(0)
     s.modules=null;s.secret=''
     s.until=clock()+SESSION_TTL;s.pong=s.lastPing=clock()
     if(s.server.listening)s.server.close() // No second connection on this invitation.
     select(s,s.kind==='T'?MODE.test:MODE.ready)
     return
    }
    if(s.socket!==sock||chunk.length>16384){sock.destroy();return}
    const buf=pending.length?Buffer.concat([pending,chunk]):chunk
    let i=0
    while(i+5<=buf.length){
     const kind=buf[i],seq=buf.readUInt32BE(i+1)
     const len=kind===4?PCM_BYTES:kind===5?2:0
     if(kind>(s.kind==='N'?7:5)){sock.destroy();return}
     if(i+5+len>buf.length)break
     const value=buf.subarray(i+5,i+5+len)
     if(!got(s,kind,seq,value)){sock.destroy();return}
     i+=5+len
    }
    pending=Buffer.from(buf.subarray(i))
    buf.fill(0)
   }catch{sock.destroy()}
  })
 }
 function pulse(s){
  if(!valid(s)||!s.connected)return
  const now=clock()
  if(now-s.pong>6200||s.ackUntil&&now>=s.ackUntil||s.confirmed&&s.mode!==MODE.ready&&now-s.frameAt>1800){
   stop(s,'timeout');return
  }
  if(now-s.lastPing>=1800){
   s.lastPing=now
   try{send(s,3)}catch{stop(s,'network')}
  }
 }
 async function open(opts={}){
  if(live&&live.kind==='N'){
   const s=live
   if(!valid(s)||!s.connected||s.phase==='starting'||s.paused)return status()
   const {authorized,onState,onPcm}=opts||{}
   if(safe(authorized)!==true||opts?.test!==true&&typeof onPcm!=='function')return {...status(),reason:'unauthorized'}
   if(s.bound)return status()
   s.authorized=authorized;s.onState=onState;s.onPcm=onPcm;s.bound=true;s.testOnly=opts?.test===true
   if(s.testOnly)select(s,MODE.test)
   notify(s)
   return status()
  }
  if(live)return status()
  const {h}=eligibility()
  if(h&&pairs.has(h.session)&&!opts?.legacy)return {...status(),reason:'await-phone'}
  return start(opts)
 }
 async function discover(host){
  if(!host||eligibility().h!==host)return null
  const pair=pairs.get(host.session)
  if(!pair)return null
  const old=live
  if(old&&!valid(old)&&eligibility().h!==host)return null
  if(!live)await start(null,pair)
  const s=live
  if(!s||s.kind!=='N'||s.host!==host||!valid(s)||s.connected||!s.port)return null
  return {v:2,port:s.port,pin:s.pin,cert:s.cert,mac:signMac(pair.key,body(s,'STAR-LATITUDE-MIC-ENDPOINT-V2')).toString('base64url')}
 }
 async function start(opts,pair){
  last=''
  const {h}=eligibility()
  if(!h)return status()
  const {authorized,onState,onPcm}=opts||{}
  const kind=pair?'N':opts?.test===true?'T':'A'
  if(!pair&&(safe(authorized)!==true||kind==='A'&&typeof onPcm!=='function')){last='unauthorized';return status()}
  const s=live={host:h,session:h.session,peer:h.peer,verified:h.session.verified,ip:h.peerIp,origin:h.origin,
   authorized,onState,onPcm:kind==='A'?onPcm:null,kind,since:clock(),until:clock()+QR_TTL,
   phase:'starting',level:0,clients:new Set(),secret:pair?.key||rand(),seq:0,mode:MODE.ready,bound:!pair}
  s.leave=()=>stop(s,'disconnected')
  s.peer.once('close',s.leave)
  s.timer=setInterval(()=>pulse(s),200)
  s.timer.unref?.()
  notify(s)
  let material
  try{
   material=await temporaryCertificate(h.net.address)
   if(!valid(s))return status()
   s.pin=material.pin;s.cert=material.cert
   const server=s.server=tls.createServer({
    pfx:material.pfx,passphrase:material.passphrase,minVersion:'TLSv1.2',secureOptions:crypto.constants.SSL_OP_NO_TICKET,
    handshakeTimeout:5000,requestCert:false
   },sock=>connect(s,sock))
   server.maxConnections=3
   server.on('connection',sock=>{
    if(live!==s||s.socket||sock.remoteAddress!==s.ip){sock.destroy();return}
    s.clients.add(sock);sock.once('close',()=>s.clients.delete(sock))
   })
   server.on('tlsClientError',(_,sock)=>sock?.destroy())
   server.on('error',()=>stop(s,'network'))
   await new Promise((yes,no)=>{
    const onError=()=>no(Error('bind'))
    server.once('error',onError)
    server.listen({host:loopbackTest?'127.0.0.1':h.net.address,port:0,exclusive:true},()=>{server.off('error',onError);yes()})
   })
   if(!valid(s)){if(server.listening)server.close();return status()}
   s.port=server.address().port
   if(pair){s.until=clock()+QR_TTL;return status()}
   const qr=new QRCode(-1,0)
   qr.addData(['SLMIC1',h.net.address,h.port,s.port,s.kind,s.secret,s.pin].join('|'))
   makeReadableQr(qr)
   s.phase='pairing';s.until=clock()+QR_TTL
   s.modules=Object.freeze(qr.modules.map(row=>Object.freeze(row.map(Boolean))))
   notify(s)
  }catch{stop(s,material?'network':'certificate')}
  finally{material?.pfx?.fill(0)}
  return status()
 }
 return require('./browser-mic.cjs')({open,close,status,listen,test,discover,watch},read,clock)
}
module.exports={createPhoneMic,nativeBuild,nativeInvite,rememberMicPair,makeReadableQr}
