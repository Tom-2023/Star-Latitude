// Star Latitude · Pilot 04d · modified for integrated testing, 2026-12-23. See NOTICE.
'use strict';
const http=require('node:http'),fs=require('node:fs'),net=require('node:net'),os=require('node:os'),path=require('node:path');
const {randomBytes,randomInt,timingSafeEqual}=require('node:crypto');
const {WebSocketServer,WebSocket}=require('ws');
const QRCode=require('qrcode-terminal/vendor/QRCode');
const {challenge}=require('./touch-consent.cjs');
const {openSecure,stopSecure}=require('./receiver-https.cjs');
const {nativeInvite,nativeBuild,rememberMicPair,makeReadableQr}=require('./phone-mic.cjs');
const {gauges,hardware}=require('./mobile-model.cjs');
const dir=path.join(__dirname,'renderer');
const allowed=new Map([['/','mobile.html'],['/mobile.js','mobile.js'],['/mobile.css','mobile.css'],['/emergency.css','emergency.css'],['/v5/mobile-view.js','v5/mobile-view.js']]);
allowed.set('/v5/browser-proof.js','v5/browser-proof.js');
allowed.set('/flight-status.css','flight-status.css');
allowed.set('/v5/contract-card.css','v5/contract-card.css');
allowed.set('/ship-atlas.css','ship-atlas.css');
allowed.set('/field-atlas.css','field-atlas.css');
allowed.set('/navigation-motion.css','navigation-motion.css');
allowed.set('/freight.css','freight.css');
allowed.set('/crew-console.css','crew-console.css');
allowed.set('/command-tour.css','command-tour.css');
allowed.set('/v5/mission-film.css','v5/mission-film.css');
allowed.set('/fire-control.css','fire-control.css');
for(const key of ['area18','orison'])allowed.set('/landmarks/'+key+'.png','landmarks/'+key+'.png');
allowed.set('/workbench.css','workbench.css');
allowed.set('/haul.css','haul.css');
allowed.set('/cargo-plan.css','cargo-plan.css');
allowed.set('/v5/cargo-market.css','v5/cargo-market.css');
const demoStyles=new Set(['v5/demo-titles.css','v5/demo-workbench.css']);
for(const f of demoStyles)allowed.set('/'+f,f);
allowed.set('/v5/report-inbox.js','v5/report-inbox.js');
allowed.set('/v5/report-inbox.css','v5/report-inbox.css');
allowed.set('/mobile-quantum.js','mobile-quantum.js');
allowed.set('/mobile-quantum.css','mobile-quantum.css');
allowed.set('/ground-cabin.css','ground-cabin.css');
allowed.set('/idle.css','idle.css');
allowed.set('/voice-hud.css','voice-hud.css');
allowed.set('/v5/voice-views.js','v5/voice-views.js');
allowed.set('/v5/voice-hud.js','v5/voice-hud.js');
allowed.set('/v5/voice-catalog.js','v5/voice-catalog.js');
allowed.set('/v5/voice-catalog.css','v5/voice-catalog.css');
allowed.set('/ship-presence.css','ship-presence.css');
allowed.set('/v5/ship-presence.js','v5/ship-presence.js');
allowed.set('/v5/idle.js','v5/idle.js');
allowed.set('/idle-nyx.webp','idle-nyx.webp');
for(const icon of ['/apple-touch-icon.png','/apple-touch-icon-precomposed.png','/apple-touch-icon-180x180.png',
 '/apple-touch-icon-180x180-precomposed.png','/favicon.ico'])allowed.set(icon,'../../assets/icon.png');
const scripts=mode=>[...fs.readFileSync(path.join(dir,mode+'.html'),'utf8').matchAll(/<script src="(v5\/[A-Za-z0-9_-]+\.js)"/g)].map(m=>m[1]);
const lists={live:scripts('index'),demo:scripts('demo')};
for(const f of lists.demo)if(f!=='v5/player.js')allowed.set('/'+f,f);
allowed.set("/v5/mobile-player.js","v5/mobile-player.js");
allowed.set('/v5/replay-probe.js','v5/replay-probe.js');
for(const f of fs.readdirSync(path.join(dir,'fonts')))if(/^[\w-]+\.ttf$/.test(f))allowed.set('/fonts/'+f,'fonts/'+f);
const logoDir=path.join(dir,'logos');if(fs.existsSync(logoDir))for(const f of fs.readdirSync(logoDir))if(/^logo-[\w-]+\.svg$/.test(f))allowed.set('/logos/'+f,'logos/'+f);
// Exact paths only. Unlike the shell, these tracks are available only to the paired peer.
const {media}=require('./narration.cjs');
const {links:webFiles,serveStatic}=require('./receiver-web.cjs');
for(const [url,file] of webFiles)allowed.set(url,file);

const private4=a=>net.isIPv4(a)&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a);
const num=a=>a.split('.').reduce((s,v)=>(s<<8)|Number(v),0);
function networks(get=os.networkInterfaces){
 const list=[];
 try{
  for(const [name,rows] of Object.entries(get()))for(const row of rows||[]){
   const {address,netmask,internal}=row;
   if(internal||!private4(address)||!net.isIPv4(netmask)||!num(netmask))continue;
   const score=/(vpn|vmware|hyper-v|vbox|virtual|tun|tailscale|vethernet|zerotier|wsl|虚拟)/i.test(name)?9:/wi.?fi|ethernet|wlan|以太网|无线/i.test(name)?0:1;
   list.push({name,address,netmask,score})
  }
 }catch{}
 return list.sort((a,b)=>a.score-b.score)
}
const token=()=>randomBytes(24).toString('base64url');
function match(a,b){
 return typeof a==='string'&&typeof b==='string'&&/^[\w-]{32}$/.test(a)&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
}
const PAIR_MS=120000,IDLE_MS=12*60*60*1000;
class MobileHost{
 constructor({receiverTrust=null,webProfile=null,idleMedia=null,phoneMic=null,press=null,pinView=null,silenceAlarm=null,voiceWake=null,voiceViewReceipt=null,narrate=null,replayState=null,mineLog=null,cargoPlan=null,walletHistory=null,siteCatalog=null,armsCatalog=null,stationQuotes=null,permitted=()=>false,change=()=>{},state=()=>({}),clock=Date.now}={}){
  this.receiverTrust=receiverTrust;this.phoneMic=phoneMic;this.idleMedia=idleMedia;
  this.music=require('./quantum-port.cjs').create(this);
  this.reports=require('./report-port.cjs').create(this);
  this.browserStream=require('./receiver-stream.cjs').create(this);
  this.webProfile=webProfile;this.secureOrigin='';this.secureProblem='';
  this.silenceAlarm=silenceAlarm;this.narrate=narrate;this.voiceWake=voiceWake;this.voiceViewReceipt=voiceViewReceipt;this.replayState=replayState;this.pinView=pinView;this.siteCatalog=siteCatalog;this.armsCatalog=armsCatalog;this.stationQuotes=stationQuotes;this.mineLog=mineLog;this.cargoPlan=cargoPlan;this.walletHistory=walletHistory;this.press=press;this.permitted=permitted;this.change=change;this.state=state;this.clock=clock;this.session=null;this.peer=null;this.port=0;this.idle=true;
  this.gauges=gauges();this.pending=new Set();this.clients=new Set();this.generation=0
 }
 get active(){return !!this.peer&&this.peer.readyState===WebSocket.OPEN}
 get listening(){return !!this.server?.listening}
 get origin(){return this.listening?'http://'+this.net.address+':'+this.port:''}
 ticket(){
  return this.pin&&this.pin.until>this.clock()?this.pin:null
 }
 invite(){
  if(!this.listening)return null;
  this.dismissRequest();
  const key=token(),url=this.origin+'/#pair='+key;
  const q=new QRCode(-1,0);q.addData(url);makeReadableQr(q);
  this.refreshSecure?.()
  this.pin={key,url,until:this.clock()+PAIR_MS,modules:q.modules};
  if(this.secureOrigin){
   // Separate one-use tickets. The HTTPS code can never be used on HTTP.
   const key=token(),secure=new QRCode(-1,0)
   secure.addData(this.secureOrigin+'/#pair='+key);makeReadableQr(secure)
   this.pin.secure={key,modules:secure.modules}
  }
  return this.pin
 }
 dismissRequest(){
  const p=this.approval;
  if(!p)return;
  this.approval=null;clearTimeout(p.timer);
  if(p.ws.readyState===WebSocket.OPEN)p.ws.close(4004);
 }
 decision(approve,code){
  const p=this.approval;
  if(!p||typeof code!=='string'||code!==p.code)return false;
  if(!approve||this.ticket()!==p.ticket||this.clock()>=p.until||p.ws.readyState!==WebSocket.OPEN){
   this.dismissRequest();this.change('dismissed');return false
  }
  clearTimeout(p.timer);this.approval=null;p.allow();return true
 }
 revoke(code=4003){
  this.dismissRequest();this.pin=null;this.session=null;
  this.kick(code);
 }
 kick(code){
  this.idleMedia?.revoke(this);
  this.music.revoke();this.reports.revoke();
  this.cancelDevice();
  const peer=this.peer;
  this.peer=null;this.idle=true;clearInterval(this.pulse);
  if(peer){peer.close(code);const task=setTimeout(()=>peer.terminate(),300);task.unref();peer.once('close',()=>clearTimeout(task))}
 }
 async open(row,port=42880,exact=false){
  this.stop();
  if(!row||!(private4(row.address)||row.address==='127.0.0.1')||!net.isIPv4(row.netmask)||!num(row.netmask))throw Error('NO_LAN');
  this.net=row;
  const seq=this.generation;
  const server=this.server=http.createServer({maxHeaderSize:8192,headersTimeout:6000,requestTimeout:8000,keepAliveTimeout:4000},(req,res)=>this.serve(req,res));
  // A named three-position fitting can exceed 512 bytes in UTF-8.
  const hub=this.hub=new WebSocketServer({noServer:true,clientTracking:true,perMessageDeflate:false,maxPayload:1024});
  const attach=listener=>{
  listener.maxConnections=40;
  listener.on('connection',socket=>{
   this.clients.add(socket);socket.once('close',()=>this.clients.delete(socket));
   if(!this.local(socket.remoteAddress))socket.destroy()
  });
  listener.on('upgrade',(req,socket,head)=>{
   const origin=this.requestOrigin(req)
   if(this.server!==server||!this.accept(req)||req.url!=='/display'||req.headers.origin!==origin||
      req.headers['sec-websocket-protocol']||this.pending.size>=6){socket.destroy();return}
   hub.handleUpgrade(req,socket,head,ws=>this.attach(ws,req.headers.cookie||'',socket.remoteAddress,androidBuild(req.headers['user-agent']),nativeBuild(req.headers['user-agent']),origin))
  });
  }
  attach(server)
  const bind=n=>new Promise((ok,bad)=>{
    const clear=()=>{server.off('error',fail);server.off('listening',done);server.off('close',stopped)};
    const stopped=()=>{clear();bad(Error('STOPPED'))};
    const done=()=>{clear();ok()};
    const fail=e=>{clear();bad(e)};
    server.once('close',stopped);server.once('error',fail);server.once('listening',done);
    server.listen({host:row.address,port:n,exclusive:true})
  });
  try{
   try{await bind(port)}catch(err){
    if(exact||seq!==this.generation||!port||!['EADDRINUSE','EACCES'].includes(err.code))throw err;
    if(port!==42880&&port!==42883)await bind(0)
    else{
     for(let i=1;i<=5;i++){
      if(seq!==this.generation)throw Error('STOPPED')
      try{await bind(42880+(port-42880+i)%6);break}catch(e){
       if(i===5||!['EADDRINUSE','EACCES'].includes(e.code))throw e
      }
     }
    }
   }
   if(this.server!==server||seq!==this.generation){server.close();return false}
   this.port=server.address().port;
   server.on('error',()=>{if(this.server===server){this.stop();this.change('error')}});
   this.secureProblem=''
   if(this.webProfile)await openSecure(this,this.webProfile,seq,attach)
   return this.server===server&&seq===this.generation&&this.listening
  }catch(err){
   if(seq!==this.generation){if(server.listening)server.close();return false}
   this.stop();throw err
  }
 }
 local(ip){
  const {address,netmask}=this.net;
  return !!ip&&net.isIPv4(ip)&&(private4(ip)||ip===address)&&((num(ip)^num(address))&num(netmask))===0
 }
 requestOrigin(req){return req.socket.encrypted?this.secureOrigin:this.origin}
 sessionRequest(req){
  return this.active&&req.socket.remoteAddress===this.peerIp&&this.session?.origin===this.requestOrigin(req)
 }
 accept(req,method='GET'){
  const origin=this.requestOrigin(req)
  return !!origin&&req.method===method&&req.headers.host===origin.split('://')[1]&&this.local(req.socket.remoteAddress)&&
   (!req.headers.origin||req.headers.origin===origin)
 }
 // The data URL is scoped to the current paired idle view. The host has to
 // verify its own peer and exact browser origin on each GET, HEAD and Range.
 // Touch control is a separate permission and must not gate passive display.
 wallpaper(){
  if(!this.idleMedia||!this.active||!this.idle||!this.listening||!this.session)return false
  this.send('idle-media',this.idleMedia.packet(true))
  return true
 }
 idleAsset(req,res){
  const reject=()=>{
   if(res.destroyed||res.writableEnded)return
   if(res.headersSent){res.destroy();return}
   res.writeHead(404,{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
    'Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer','Content-Length':0})
   res.end()
  }
  const origin=this.requestOrigin(req),site=req.headers['sec-fetch-site']
  let ref=''
  if(req.headers.referer){
   try{ref=new URL(req.headers.referer).origin}catch{return reject()}
   if(ref!==origin)return reject()
  }
  // Some WebKit media requests omit Referer. Only accept positive same-origin
  // evidence, never an IP address, Referer substring or token alone.
  if(!this.idleMedia||!this.active||!this.listening||!this.idle||!origin||
     req.method!=='GET'&&req.method!=='HEAD'||!this.accept(req,req.method)||!this.sessionRequest(req)||
     site&&site!=='same-origin'||site!=='same-origin'&&req.headers.origin!==origin&&ref!==origin)return reject()
  const selected=this.idleMedia.packet(true)
  if(!['image','video','folder'].includes(selected.kind)||!selected.urls.includes(req.url))return reject()
  this.idleMedia.serve(req,res,this).catch(reject)
 }
 serve(req,res){
  if(this.browserStream.serve(req,res))return;
  if(req.url==='/.well-known/star-latitude-mic-v2'){
   const reply=(code,body)=>{
    if(res.destroyed||res.writableEnded)return;
    const text=body?JSON.stringify(body):'{}';
    res.writeHead(code,{'Connection':'close','Cache-Control':'no-store','Content-Type':'application/json',
     'Content-Length':Buffer.byteLength(text),
     'X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'});
    res.end(text)
   };
   // Only the paired native process can verify this endpoint and prove possession
   // inside TLS. Never return the original scanner token, a websocket key or PCM.
   if(req.socket.encrypted||!this.phoneMic||!this.listening||!this.accept(req)||req.headers['x-star-latitude-mic']!=='2'||
      req.headers.origin||req.headers.cookie||req.headers.referer){reply(404);return}
   const peer=this.peer;
   if(!this.active||req.socket.remoteAddress!==this.peerIp||this.state().demo||this.state().unit==='desktop'){
    reply(409);return
   }
   Promise.resolve().then(()=>this.phoneMic.discover(this)).then(body=>{
    if(body&&this.active&&this.peer===peer&&this.permitted())reply(200,body);else reply(409)
   },()=>reply(409));return
  }
  if(req.url==='/mining-50.json'&&this.listening&&this.accept(req)){
   res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'});
   res.end(JSON.stringify(require('./mining-reference.cjs').read()));return
  }
  if(req.url.startsWith('/sl-idle/')){this.idleAsset(req,res);return}
  if(req.url.startsWith('/sl-report/')){this.reports.serve(req,res);return}
  if(req.url.startsWith('/sl-quantum/')){this.music.serve(req,res);return}
  if(media.has(req.url)&&this.listening&&this.accept(req)&&this.sessionRequest(req)){
   const bound=this.peer;
   const file=path.join(dir,req.url.slice(1)),range=req.headers.range;
   fs.stat(file,(error,st)=>{
    if(error||!st.isFile()||this.peer!==bound||!this.sessionRequest(req)){res.writeHead(404);res.end();return}
    const size=st.size,r=/^bytes=(\d*)-(\d*)$/.exec(range||'');
    const start=r?(r[1]?Number(r[1]):Math.max(0,size-Number(r[2]))):0;
    const end=r?.[1]&&r[2]?Math.min(size-1,Number(r[2])):size-1;
    if(range&&(!r||!Number.isSafeInteger(start)||start>end||end>=size)){
     res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return
    }
    const stream=fs.createReadStream(file,{start,end});
    res.on('close',()=>stream.destroy());stream.on('error',()=>res.destroy());
    res.writeHead(r?206:200,{'Content-Type':'audio/mpeg','Content-Length':end-start+1,'Accept-Ranges':'bytes',
     ...r?{'Content-Range':'bytes '+start+'-'+end+'/'+size}:{},'Cache-Control':'private, no-store',
     'Cross-Origin-Resource-Policy':'same-origin','X-Content-Type-Options':'nosniff'});
    stream.pipe(res)
   });return
  }
  if(req.url==='/.well-known/sl-receiver-online'&&this.listening&&this.accept(req)){
   res.writeHead(204,{'X-SL-Receiver':'1','Cache-Control':'no-store','Cross-Origin-Resource-Policy':'same-origin'});res.end();return
  }
  const asset=allowed.get(req.url);
  if(!asset||!this.listening||!this.accept(req)){res.writeHead(404,{Connection:'close'});res.end();return}
  if((asset==='v5/feed.js'||demoStyles.has(asset))&&!this.state().demo){res.writeHead(404);res.end();return}
  serveStatic(req,res,asset,this.requestOrigin(req),this.state().unit!=='desktop'&&!this.state().demo)

 }
 attach(ws,cookie,ip,androidCode=0,native=null,origin=this.origin){
  const webSecure=!!origin&&origin===this.secureOrigin;
  if(webSecure)native=null;
  const g=this.generation;
  this.pending.add(ws);const timeout=setTimeout(()=>ws.terminate(),4700);timeout.unref();
  const settled=()=>{clearTimeout(timeout);this.pending.delete(ws)};
  ws.on('error',()=>ws.terminate());
  ws.once('close',()=>{
   settled();
   if(this.peer===ws){this.idleMedia?.revoke(this);this.music.revoke();this.reports.revoke()}
   if(this.approval?.ws===ws){this.dismissRequest();this.change('dismissed')}
   if(this.peer===ws){this.peer=null;this.idle=true;clearInterval(this.pulse);if(this.session)this.session.until=this.clock()+IDLE_MS;this.change('idle')}
  });
  // Request approval works only while the PC has a current QR invitation.
  // The six digits identify one socket on the PC; they cannot authenticate it.
  ws.once('message',(data,binary)=>{
   settled();
   if(binary||this.generation!==g||ws.readyState!==WebSocket.OPEN){ws.terminate();return}
   let auth;try{auth=JSON.parse(data.toString())}catch{}
   if(ws.webOnly&&auth?.nativeTouch===true){ws.close(4003);return}
   // Match a receiver's selection before requesting approval or displacing an
   // existing session. A client may never assign itself a device role.
   if(auth?.expectedUnit!==undefined&&auth.expectedUnit!==(this.state().unit==='desktop'?'desktop':'phone')){
    ws.close(4006);return
   }
   if(auth?.requestInstall===true){
    const ticket=this.ticket(),now=this.clock();
    if(!ticket||webSecure&&!ticket.secure||this.approval||now<(this.nextApproval||0)){ws.close(4004);return}
    this.nextApproval=now+2000;
    const code=String(randomInt(100000,1000000)),until=Math.min(ticket.until,now+45000);
    const timer=setTimeout(()=>{if(this.approval?.ws===ws){this.dismissRequest();this.change('dismissed')}},until-now);
    timer.unref();
    this.approval={ws,ticket,origin,code,timer,until,allow:()=>login({canRemember:auth.canRemember===true,nativeTouch:auth.nativeTouch===true,webTouch:auth.webTouch===true,standalone:auth.standalone===true,appleInstall:auth.appleInstall===true},true)};
    ws.send(JSON.stringify(['compare',code]));this.change('compare');return
   }
   // Reopening a saved display never creates an invitation. The PC has to
   // recognize this freshly signed challenge before sending a single frame.
   if(auth?.rejoin===true&&!auth.pair&&auth.canRemember===true){
    const trust=this.receiverTrust,unit=this.state().unit==='desktop'?'desktop':'phone';
    if(this.state().demo||!trust?.available(origin)||auth.expectedUnit!==unit||
       !(auth.nativeTouch===true||auth.webTouch===true)){ws.close(4003);return}
    const proof=challenge(origin,this.clock,auth.nativeTouch!==true);
    const wait=setTimeout(()=>ws.terminate(),12000);wait.unref();
    this.pending.add(ws);ws.once('close',()=>clearTimeout(wait));
    ws.once('message',(msg,isBin)=>{
     clearTimeout(wait);this.pending.delete(ws);
     const value=!isBin&&msg.length<=512?msg.toString():'';
     const id=value.startsWith('proof:')&&proof.consume(value.slice(6));
     if(g!==this.generation||ws.readyState!==WebSocket.OPEN||this.state().demo||
        unit!==(this.state().unit==='desktop'?'desktop':'phone')||!trust.matches(origin,id)){
      ws.close(4003);return
     }
     login(auth,false,id)
    });
    ws.send(JSON.stringify(['rejoin-proof',proof.nonce]));return
   }
   login(auth)
  });
  const login=(auth,approved=false,returning='')=>{
   if(this.generation!==g||ws.readyState!==WebSocket.OPEN)return;
   const install=this.session?.origin===origin?this.session.install:null;
   const crumb=String(cookie).split(';').map(s=>s.trim()).find(s=>s.startsWith('sl_home_'+new URL(origin).port+'='))?.split('=')[1];
   const migrated=!!(auth?.standalone===true&&install&&this.session.until>this.clock()&&this.clock()<install.until&&install.ip===ip&&match(crumb,install.key));
   const scanned=webSecure?this.ticket()?.secure?.key:this.ticket()?.key;
   const secure=native&&auth?.nativeTouch===true&&this.state().unit!=='desktop'&&
      nativeInvite(auth?.pair,scanned);
   const fresh=!returning&&(approved||migrated||match(auth?.pair,scanned)||secure);
   if(fresh){
    if(this.receiverTrust&&!this.receiverTrust.forget()){
     ws.close(4003);this.change('trust-error');return
    }
    // Replacing a tab on the same station must not let its close callback
    // erase the new tab's local resume record. Revoke all previous keys.
    const tab=this.session?.browser&&this.session.origin===origin&&this.peerIp===ip&&auth?.webTouch===true
    this.revoke(tab?4001:4003);this.session={key:token(),origin,until:Infinity};
    if(secure&&!this.state().demo)rememberMicPair(this.session,scanned,native)
   }else if(this.session?.origin===origin&&this.session.until>this.clock()&&match(auth?.resume,this.session.key)){
    if(!this.ticket()?.replacement){this.dismissRequest();this.pin=null}
    this.kick(4001);this.session.until=Infinity
   }else if(returning){
    this.kick(4001);this.session={key:token(),origin,until:Infinity}
   }else{ws.close(4003);return}
   this.peer=ws;this.peerIp=ip;this.idle=true;this.clipSession=null;
   this.session.verified=returning;this.session.nativeProof=false;
   this.session.canRemember=auth?.canRemember===true;
   const hasNative=auth?.nativeTouch===true,web=!hasNative&&auth?.webTouch===true;
   this.session.browser=web
   if(returning)this.session.nativeProof=hasNative&&(androidCode>=29||!!native);
   let proof=!returning&&!this.state().demo&&(hasNative||web)?challenge(origin,this.clock,web):null;
   let lastCargoRead=-Infinity,lastCargoChange=-Infinity;
   let lastNarration=-Infinity,lastVoice=-Infinity,lastReplay=-Infinity,pong=true,stamp=0,lastNote=-Infinity,lastRead=-Infinity,lastHistory=-Infinity,lastSites=-Infinity,lastArms=-Infinity,lastQuoteRead=-Infinity,lastQuoteSync=-Infinity,lastPin=-Infinity;
   ws.on('pong',()=>{pong=true});
   ws.on('message',(msg,isBin)=>{
    if(this.peer!==ws)return;
    if(isBin){
     if(web&&webSecure)this.phoneMic?.browser?.(this,ws,msg)
     return
    }
    const value=msg.toString();
    if(web&&webSecure&&(value==='web-mic:start'||value==='web-mic:stop')){
     if(!ws.webOnly)this.phoneMic?.browser?.(this,ws,value);return
    }
    if(msg.length>512&&!value.startsWith('mine:')&&!value.startsWith('cargo-plan:')){ws.close(1009);return}
    if(value.startsWith('qt-music:')){this.music.receive(ws,value.slice(9));return}
    if(value.startsWith('narrate:')){
    const t=this.clock()
    if(!this.narrate||!this.active||this.state().demo||msg.length>256)return
    try{
     const cue=JSON.parse(value.slice(8))
     if(cue?.op==='stop'||(!this.idle&&t-lastNarration>=45)){
      if(cue?.op!=='stop')lastNarration=t
      this.narrate(cue)
     }
    }catch{}
    return
   }
   if(value.startsWith('replay:')){
     const t=this.clock()
     if(this.replayState&&t-lastReplay>=16){lastReplay=t;try{this.replayState(JSON.parse(value.slice(7)))}catch{}}
     return
    }
    if(value.startsWith('device:')){
     const pending=this.infoRequest;
     if(!pending||pending.ws!==ws)return;
     try{
      const {id,device}=JSON.parse(value.slice(7));
      if(pending.id!==id||this.state().demo)return;
      const item={};
      for(const k of ['model','os','chip']){
       const value=device?.[k];
       if(typeof value==='string'&&value.length<=80)item[k]=value;
      }
      pending.finish(Object.keys(item).length?item:null);
     }catch{}
     return;
    }
    if(value.startsWith('proof:')){
     if(!proof)return;
     const id=proof.consume(value.slice(6));proof=null;
     if(id&&this.peer===ws&&this.session){this.session.verified=id;this.session.nativeProof=hasNative&&(androidCode>=29||!!native);this.change('verified')}
     return;
    }
    if(value==='leave'){
     if(this.receiverTrust&&!this.receiverTrust.forget())this.change('trust-error');
     this.session=null;this.kick(4003);this.change('leave');return
    }
    // The server selects the display role. A paired client can set only its own layout.
    if(value.startsWith('evac:')){
     if(!/^evac:[1-9][0-9]{0,14}$/.test(value)||!this.active||this.idle||!this.permitted())return
     const id=Number(value.slice(5)),state=this.state()
     if(!state.demo&&state.evacuation===id)this.silenceAlarm?.(id)
     return
    }
    if(value.startsWith('vreceipt:')){
     const parts=/^vreceipt:([1-9][0-9]{0,12}):(opened|unchanged|unavailable|blocked)$/.exec(value)
     if(parts&&this.active&&this.peer===ws&&!this.idle&&!this.state().demo)this.voiceViewReceipt?.(Number(parts[1]),ws,parts[2])
     return
    }
    if(value==='voice:wake'){
     const now=this.clock()
     if(now-lastVoice<1200)return
     lastVoice=now
     const authorized=()=>this.peer===ws&&this.active&&!this.idle&&this.permitted()&&!this.state().demo
     const accepted=authorized()&&this.state().voice?.remote===true&&this.voiceWake?.(authorized)===true
     this.send('voice-input-reply',accepted===true)
     return
    }
    if(value.startsWith('view:')){
     const next=value.slice(5),now=this.clock();
     let ok=false
     if(this.pinView&&!this.state().demo&&now-lastPin>300&&['auto','cruise','quantum','combat','map','cargo','mining','salvage'].includes(next)){
      lastPin=now
      try{ok=this.pinView(next)===true}catch{}
     }
     this.send('view-saved',ok);return
    }
    if(value.startsWith('prices:')){
     const data=/^prices:(\d{1,9}):([01]):(@cargo|(?:stanton|pyro|nyx)\/[^/\x00-\x1f\x7f]{1,85})$/.exec(value)
     if(!data)return
     const [,id,flag,site]=data,now=this.clock(),update=flag==='1'
     const reply=quotes=>{if(this.peer===ws)this.send('prices',{id,quotes:quotes&&{...quotes,demo:!!this.state().demo}})}
     if(!this.stationQuotes||!this.active||this.idle||(update?now-lastQuoteSync<900:now-lastQuoteRead<120)){reply(null);return}
     if(update)lastQuoteSync=now
     else lastQuoteRead=now
     Promise.resolve().then(()=>this.stationQuotes(site,update&&!this.state().demo)).then(reply,()=>reply(null))
     return
    }
    if(value.startsWith('arms-index:')){
     const seen=value.slice(11)
     if(!/^\d{0,16}$/.test(seen)||!this.armsCatalog||!this.active||this.idle||this.clock()-lastArms<1000){this.send('armory',null);return}
     lastArms=this.clock()
     this.send('armory',this.armsCatalog(seen));return
    }
    if(value.startsWith('site-index:')){
     const seen=value.slice(11)
     if(!/^\d{0,16}$/.test(seen)||!this.siteCatalog||this.clock()-lastSites<1000){this.send('sites',null);return}
     lastSites=this.clock()
     this.send('sites',this.siteCatalog(seen));return
    }
    if(value==='ledger-history'){
     if(this.state().demo||!this.walletHistory||this.clock()-lastHistory<900){this.send('ledger',{state:'offline',sessions:[]});return}
     lastHistory=this.clock();
     this.send('ledger',this.walletHistory());return
    }
    if(value.startsWith('cargo-plan:')){
     let id
     try{
      const payload=JSON.parse(value.slice(11))
      if(!Number.isSafeInteger(payload?.id)||payload.id<1)return
      id=payload.id
      const reply=data=>this.send('cargo-plan',{id,data})
      if(!this.cargoPlan||!this.active||this.idle||this.state().demo){reply({error:'offline'});return}
      const edit=this.permitted()===true,write=payload.input?.type!=='read',now=this.clock()
      if(write&&!edit){reply({error:'readonly'});return}
      if(write?now-lastCargoChange<130:now-lastCargoRead<300){reply({error:'fast'});return}
      if(write)lastCargoChange=now;else lastCargoRead=now
      reply(this.cargoPlan(payload.input,edit))
     }catch{if(id)this.send('cargo-plan',{id,data:{error:'invalid'}})}
     return
    }
    if(value==='refresh-mine'&&!this.state().demo&&this.mineLog){
     const ref=require('./mining-reference.cjs');
     ref.update().then(fresh=>{if(this.peer===ws)this.send('mineref',{ok:!!fresh})});return
    }
    if(value.startsWith('mine:')&&this.mineLog&&!this.state().demo){
     try{
      const input=JSON.parse(value.slice(5));
      const now=this.clock();
      const planningRead=input&&typeof input.plan==='string'&&Object.keys(input).length===1;
      const write=!!input&&!planningRead;
      if(now-(write?lastNote:lastRead)<350){this.send('mine',{error:'fast'});return}
      if(write)lastNote=now;else lastRead=now;
      this.send('mine',this.mineLog(input))
     }catch{this.send('mine',{error:'invalid'})}
     return;
    }
    const key=/^press:([a-z]{2,10}):(\d{1,10}-\d{1,10}-\d{10,16}):(\d{1,8})$/.exec(value);
    if(key&&this.press){
     const once=this.permitted()&&!this.state().demo?this.press(key[1],key[2]):'DENIED';
     Promise.resolve(once).catch(()=>'UNAVAILABLE').then(status=>{if(this.peer===ws)this.send('result',{id:key[3],status})});return;
    }
    if(value!=='clock'&&value!=='flight'){ws.close(1008);return}
    if(this.idle!==(value==='clock')){
     this.idle=value==='clock';
     if(this.idle)this.wallpaper();else this.idleMedia?.revoke(this)
     this.change('scene')
    }
   });
   const pulse=this.pulse=setInterval(()=>{
    if(this.peer!==ws){clearInterval(pulse);return}
    if(!pong){ws.terminate();return}
    pong=false;ws.ping();this.send('beat',++stamp);
   },4000);pulse.unref();
   const {demo,steady,highlights,tour,kind,displayPrefs,unit,news,voice,evacuation}=this.state();
   const code=lists[demo?'demo':'live'].filter(f=>f!=='v5/locale.js');code.splice(-1,1,'v5/mobile-view.js','v5/mobile-player.js');
   // Reopening the Safari tab must not invalidate a cookie just copied by iOS.
   const saved=this.session.install;
   const grant=auth?.appleInstall===true&&!auth?.standalone?
     (saved?.ip===ip&&saved.until>this.clock()?saved.key:token()):undefined;
   this.session.install=grant?(saved?.key===grant?saved:{key:grant,ip,until:this.clock()+600000}):null;
   this.send('hello',{rememberView:!!returning,unit:unit==='desktop'?'desktop':'phone',key:this.session.key,deviceChallenge:proof?.nonce,install:grant,demo,steady,highlights,tour,kind,code,displayPrefs,news,voice,evacuation:this.permitted()&&!demo?evacuation||0:0});
   this.wallpaper();
   this.session.androidCode=androidCode;
   this.change(fresh?'paired':'resumed');
   if(returning)this.change('verified')
  }
 }
 requestDevice(){
  const ws=this.peer;
  if(!this.active||!ws||this.state().demo||this.infoRequest)return Promise.resolve(null);
  const id=token();
  return new Promise(resolve=>{
   let timer;
   const finish=result=>{
    if(this.infoRequest?.id!==id)return;
    this.infoRequest=null;clearTimeout(timer);ws.off('close',closed);resolve(result)
   };
   const closed=()=>finish(null);
   this.infoRequest={ws,id,finish};ws.once('close',closed);
   timer=setTimeout(()=>this.cancelDevice(),32000);timer.unref?.();
   this.send('device-request',{id});
  });
 }
 cancelDevice(){
  const item=this.infoRequest;
  if(!item)return;
  item.finish(null);
  if(this.peer===item.ws&&this.active)this.send('device-cancel',{id:item.id});
 }
 send(type,value){
  const p=this.peer;
  if(!p||p.readyState!==WebSocket.OPEN)return;
  // An on-demand history or map response can exceed the normal telemetry backlog.
  // Drop transient frames only while this one requested snapshot drains.
  if(p.bufferedAmount>65536){
   if(this.historyWrite===p&&p.bufferedAmount<1048576){
    if(type==='telemetry')return;
    if(type==='flight-alert'&&value?.live==='keep'&&value.id===this.clipSession)return;
    // Keep acknowledgements, revoke and stop messages in order while draining.
   }else{p.terminate();return}

  }
  // Send the full mono sample only on the first frame of a warning. Its
  // lease can be refreshed every 320 ms without retransmitting a recording.
  if(type==='flight-alert'){
   if(value?.live==='keep'&&value.pcm&&this.clipSession===value.id)value={...value,pcm:true};
   if(value?.key!=='ejectVoice')this.clipSession=value?.live==='keep'&&value.pcm?value.id:null
  }
  const payload=JSON.stringify([type,value]);
  if(type==='cargo-plan'||type==='ledger'||type==='sites'||type==='prices'||(type==='flight-alert'&&typeof value?.pcm==='string')){
   this.historyWrite=p;
   const write=this.lastSnapshot={};
   p.send(payload,()=>{if(this.historyWrite===p&&this.lastSnapshot===write)this.historyWrite=null});
  }else p.send(payload)
 }
 frame(m){
  if(!this.active||this.state().demo)return;
  const out=this.gauges(m);
  if(this.permitted()&&m.control)out.control={keys:m.control.keys,token:m.control.token,...(['ready','engine','power'].includes(m.control.powerPending)?{powerPending:m.control.powerPending}:{})};
  else out.control={keys:[],locked:true};
  this.send('telemetry',out);
 }
 sample(s){if(this.active&&this.idle)this.send('hardware',hardware(s))}
 stop(){
  this.generation++;
  const sleeping=this.receiverTrust?.available(this.session?.origin||this.origin);
  if(this.active)this.send(sleeping?'sleep':'disabled',true);
  this.revoke(sleeping?4010:4003);this.browserStream.stop();this.port=0;
  stopSecure(this)
  const server=this.server,hub=this.hub;this.server=null;this.hub=null;
  if(server){server.close();server.closeAllConnections?.()}
  if(hub){for(const ws of hub.clients)if(ws.readyState!==WebSocket.CLOSING)ws.terminate();hub.close()}
  for(const s of this.clients){
   if(s.writableLength>0){s.end();const task=setTimeout(()=>s.destroy(),300);task.unref();s.once('close',()=>clearTimeout(task))}
   else s.destroy()
  }
  this.clients.clear();this.pending.clear();
 }
}
// A cosmetic download hint only. A User-Agent cannot establish a device identity.
function androidBuild(value){
 if(typeof value!=='string'||!/\bStarLatitudeAndroid\/\d+\b/.test(value))return 0;
 const build=/\bStarLatitudeBuild\/([1-9]\d{0,8})\b/.exec(value);
 if(build)return Number(build[1]);
 if(/\bStarLatitudeDevice\/6\b/.test(value))return 26;
 return /\bStarLatitudeAndroid\/5\b/.test(value)?25:0
}
module.exports={MobileHost,networks,private4,androidBuild};
