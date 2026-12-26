'use strict'
// Optional, read-only, localhost-only browser source. Never joins a game or LAN session.
const http=require('node:http'), fs=require('node:fs'), path=require('node:path')
const {randomBytes,timingSafeEqual}=require('node:crypto')
const loopback='127.0.0.1',port=42901
const routes=['local','obs','both']
const text=(v,n=152)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,n):''
const file=(name,body)=>({name,body})
const mime={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.html':'text/html; charset=utf-8'}
const font=path.resolve(__dirname,'../node_modules/@fontsource-variable/google-sans')
function asset(p){
 if(p==='/'){
  const html=fs.readFileSync(path.join(__dirname,'overlay.html'),'utf8')
   .replace('../node_modules/@fontsource-variable/google-sans/full.css','/fonts/full.css')
   .replace('src="arrival.wav" preload="auto"','preload="none"')
   .replace('<script src="title-grains.js" defer></script>','<link rel="stylesheet" href="/obs-client.css"><script src="/obs-client.js" defer></script>')
   .replace('</body>','<section id="obs-sub" hidden><p><b>伊森</b><span></span></p><p><b>Eason</b><span></span></p></section></body>')
  return file('overlay.html',Buffer.from(html))
 }
 if(p==='/fonts/full.css'||/^\/fonts\/files\/google-sans-[a-z-]+\.woff2$/.test(p))return file(path.join(font,p.slice(7)))
 if(/^\/(?:overlay\.css|title-themes\.css|obs-client\.(?:css|js)|(?:title-(?:face|motion)|layout|overlay)\.js|data\/logo-[a-z0-9-]+\.svg)$/.test(p))return file(path.join(__dirname,p.slice(1)))
}
function card(v,first=true){
 const c={}
 for(const k of ['title','subtitle','time','timeLabel','timeBasis','timeZone','system','body','owner','faction','maker','slogan','ownerSlogan','missionStep','gateStep'])if(typeof v?.[k]==='string')c[k]=text(v[k])
 for(const k of ['zoomMs','zoomDurationMs','zoomFadeMs','id'])if(Number.isFinite(v?.[k]))c[k]=v[k]
 c.trail=Array.isArray(v?.trail)?v.trail.slice(0,4).map(row=>({zh:text(row?.zh),en:text(row?.en)})):[]
 for(const k of ['brands','dealers'])c[k]=Array.isArray(v?.[k])?v[k].slice(0,6).map(a=>text(a,72)):[]
 // A private contract can have a player's name in its objective. Use the generic mission.
 if(v?.mission)c.mission={kind:text(v.mission.kind),zh:text(v.mission.zh),en:text(v.mission.en)}
 if(first&&v?.nextCard)c.nextCard=card(v.nextCard,false)
 return c
}
function look(v){
 const ret={}
 for(const k of ['hold_original','hold_cinematic','hold_military','hold_engineering','titleWidth','detailScale','titleX','titleY'])if(Number.isFinite(v?.[k]))ret[k]=v[k]
 for(const k of ['titleStyle','titleTiming','motionB','motionC','titleSide','mode'])if(typeof v?.[k]==='string')ret[k]=text(v[k],18)
 ret.customPlacement=v?.customPlacement===true
 return ret
}
function captionPacket(c){
 if(!Array.isArray(c?.cues)||!Number.isFinite(c.started))return null
 const cues=c.cues.slice(0,128).filter(q=>Number.isFinite(q?.at)&&q.at>=0&&Number.isFinite(q.until)&&q.until>q.at&&q.until<=1800000)
   .map(q=>({at:q.at,until:q.until,zh:text(q.zh,160),en:text(q.en,200)}))
 return cues.length?{started:c.started,cues}:null
}
function create({dir,portNumber=port}){
 const target=path.join(dir,'BroadcastOverlay.json')
 let setting='local',key='',httpd=null,checking=null,beat=null,visible=null,caption=null,appearance=null,origin='',failure='',testTimer=null
 const clients=new Set()
 try{
  if(fs.lstatSync(target).isFile()&&fs.statSync(target).size<320){
   const v=JSON.parse(fs.readFileSync(target,'utf8'))
   if(typeof v.key==='string'&&/^[a-f0-9]{48}$/.test(v.key)&&routes.includes(v.mode)){key=v.key;setting=v.mode}
  }
 }catch{}
 const persist=(mode,token)=>{
  const temp=target+'.'+randomBytes(8).toString('hex')+'.tmp'
  try{fs.writeFileSync(temp,JSON.stringify({mode,key:token}),{flag:'wx',mode:0o600});fs.renameSync(temp,target)}
  catch{try{fs.unlinkSync(temp)}catch{};return false}
  setting=mode;key=token;return true
 }
 function write(r,line){
  if(!r.destroyed&&r.writable&&r.writableLength<98304){r.write(line);return true}
  r.destroy();clients.delete(r);return false
 }
 function send(event,payload){
  if(!clients.size)return
  const line=JSON.stringify([event,payload])+'\n'
  for(const r of clients)write(r,line)
 }
 function router(req,res){
  const deny=(code=404)=>{res.writeHead(code,{'Connection':'close','Cache-Control':'no-store'});res.end()}
  const h=req.headers
  if(req.method!=='GET'||req.socket.remoteAddress!==loopback||h.host!==origin.slice(7)||(h.origin&&h.origin!==origin)||!['same-origin','none',undefined].includes(h['sec-fetch-site'])||!key||setting==='local')return deny()
  const headers={'Cache-Control':'no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin','X-Content-Type-Options':'nosniff','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'self'; object-src 'none'; frame-ancestors 'none'; connect-src 'self'; base-uri 'none'; form-action 'none'"}
  if(req.url==='/events'){
   const got=Buffer.from(h.authorization||''),expected=Buffer.from('Bearer '+key)
   if(got.length!==expected.length||!timingSafeEqual(got,expected))return deny(403)
   if(clients.size>=6)return deny(429)
   res.writeHead(200,{...headers,'Content-Type':'application/x-ndjson; charset=utf-8'})
   res.socket?.setNoDelay(true);res.on('error',()=>clients.delete(res));res.on('close',()=>clients.delete(res))
   clients.add(res)
   write(res,JSON.stringify(['ready',appearance])+'\n')
   if(visible&&Date.now()-visible.at<550)write(res,JSON.stringify(['title',visible.value])+'\n')
   if(caption&&caption.cues.some(c=>c.until>Date.now()-caption.started))write(res,JSON.stringify(['caption',caption])+'\n')
   return
  }
  let found
  try{found=asset(req.url)}catch{}
  if(!found)return deny()
  function finish(data){if(!res.destroyed){res.writeHead(200,{...headers,'Content-Type':mime[path.extname(found.name)]});res.end(data)}}
  if(found.body)return finish(found.body)
  fs.readFile(found.name,(err,data)=>err?deny():finish(data))
 }
 function stop(){
  clearInterval(beat);beat=null;clearTimeout(testTimer);testTimer=null;send('reset',null)
  for(const r of clients)r.end()
  clients.clear();httpd?.close();httpd?.closeAllConnections?.()
  httpd=null;origin='';caption=visible=null
 }
 function start(){
  if(httpd?.listening)return Promise.resolve(true)
  if(checking)return checking
  const server=http.createServer({requestTimeout:5000,headersTimeout:4000},router)
  server.maxConnections=28;server.unref()
  httpd=server
  checking=new Promise(resolve=>{
   server.on('error',()=>{if(httpd===server){failure='port';stop()}resolve(false)})
   server.listen(portNumber,loopback,()=>{
    if(server!==httpd){server.close();resolve(false);return}
    origin='http://'+loopback+':'+server.address().port
    beat=setInterval(()=>{for(const r of clients)write(r,'\n')},3000);beat.unref()
    failure='';resolve(true)
   })
  }).finally(()=>{checking=null})
  return checking
 }
 const running=()=>setting!=='local'&&!!origin&&!!httpd?.listening
 async function route(mode,rotate=false){
  if(!routes.includes(mode))return false
  if(mode!=='local'&&!await start())return false
  if(!persist(mode,!key||rotate?randomBytes(24).toString('hex'):key)){
   if(setting==='local')stop()
   failure='disk';return false
  }
  failure=''
  if(mode==='local')stop()
  else if(rotate){send('reset',null);for(const c of clients)c.end();clients.clear()}
  return true
 }
 function publish(event,value){
  if(event==='appearance'){appearance=look(value);send('appearance',appearance);return}
  if(!running())return
  if(event==='title'){
   clearTimeout(testTimer)
   visible={at:Date.now(),value:card(value)}
   send('title',visible.value)
  }else if(event==='clear-title'){
   visible=null;send('clear',null)
  }else if(event==='zoom-time'&&visible&&value?.[0]===visible.value.id&&Number.isFinite(value[1])){
   visible.value.zoomMs=value[1]
   send('zoom',value)
  }
 }
 function speech(value){if(running()){caption=captionPacket(value);send('caption',caption)}}
 function test(){
  if(!running()||!clients.size||visible||caption?.cues.some(c=>c.until>Date.now()-caption.started))return false
  publish('title',{title:'ORISON',subtitle:'奥里森',time:'17:42',timeBasis:'reference',maker:'RSI',owner:'Crusader Industries',trail:[{zh:'十字军',en:'Crusader'}],id:-1})
  speech({started:Date.now(),cues:[{at:160,until:3150,en:'Welcome aboard, Captain.',zh:'欢迎登舰 舰长'}]})
  testTimer=setTimeout(()=>{if(visible?.value.id===-1)publish('clear-title')},3650)
  testTimer.unref();return true
 }
 return {resume:async()=>setting==='local'||await start(),route,stop,publish,caption:speech,test,rotate:()=>setting!=='local'&&route(setting,true),
  local:()=>setting!=='obs'||!running(),url:()=>running()?origin+'/#'+key:'',
  read:()=>({mode:setting,clients:clients.size,ready:running(),failure})}
}
module.exports={create,asset,card,look,captionPacket}
