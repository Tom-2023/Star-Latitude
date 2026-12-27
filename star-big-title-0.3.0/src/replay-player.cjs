'use strict'
// The player has a memory-only Electron partition. Its editor exposes only bounded selection export.
// Its entire HTTPS namespace is served from packaged files and an already-open .slrec.
// No playback window ever receives a live-game handle, passphrase, or command sender.
const path=require('node:path'),fs=require('node:fs'),{randomBytes}=require('node:crypto')
const base='https://star-latitude-replay.invalid'
const mime={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.json':'application/json; charset=utf-8','.ttf':'font/ttf','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'}
function templates(panelSrc){
 const root=path.join(panelSrc,'renderer')
 const desktop=fs.readFileSync(path.join(root,'index.html'),'utf8')
 const phone=fs.readFileSync(path.join(root,'mobile.html'),'utf8')
 const scripts=[...desktop.matchAll(/<script src="(v5\/[\w-]+\.js)"><\/script>/g)].map(row=>row[1]).filter(f=>f!=='v5/replay-probe.js')
 if(scripts.at(-1)!=='v5/player.js'||!scripts.includes('v5/locale.js'))throw Error('instrument template changed')
 const css=[...new Set([...desktop.matchAll(/<link rel="stylesheet" href="((?:v5\/)?[\w-]+\.css)">/g),...phone.matchAll(/<link rel="stylesheet" href="((?:v5\/)?[\w-]+\.css)">/g)].map(row=>row[1]))]
 const mobileScripts=[...scripts.slice(0,-1),'v5/mobile-view.js','v5/mobile-player.js']
 const allowed=new Set([...scripts,...mobileScripts,...css])
 const init='<script src="/replay-client.js"></script>'
 const stripped=desktop.replace(/<script src="v5\/replay-probe.js"><\/script>/g,'')
 const local=stripped.replace('<script src="v5/pixel-shift.js">',init+'<script src="v5/pixel-shift.js">')
 const mobile=phone.replace(/<link rel="(?:apple-touch-icon|icon)" href="[^"]*">/g,'')
  .replace('<body data-device="mobile">','<body data-device="mobile" data-mode="live">')
  .replace(/<div id="link"[\s\S]+?<main id="phone-dashboard"/,'<main id="phone-dashboard"')
  .replace(/<script src="v5\/pixel-shift.js">[\s\S]+?<\/body>/,init+mobileScripts.map(f=>'<script src="'+f+'"></script>').join('')+'</body>')
 if(!local.includes(init)||!mobile.includes(init)||mobile.includes('src="mobile.js"'))throw Error('review projection unavailable')
 return {local,mobile,allowed,root}
}
function serve({archive,panelSrc,zh}){
 const {local,mobile,allowed,root}=templates(panelSrc)
 const scan=require('./replay-events.cjs').pages(archive,zh)
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()'}
 const deliver=(name,body)=>({
  status:200,headers:{...headers,'Content-Type':mime[path.extname(name)],
   'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; media-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'; "+(name==='replay-shell.html'?"frame-src 'self'; connect-src 'self'":"frame-src 'none'; connect-src 'none'")},
  body
 })
 const missing=()=>({status:404,headers,body:''})
 return async p=>{
  if(p==='/archive.json')return deliver('index.json',JSON.stringify({...archive.info,zh:!!zh}))
  const eventPage=/^\/events\/(\d{1,5})\.json$/.exec(p)
  if(eventPage){
   try{return deliver('events.json',JSON.stringify(await scan(Number(eventPage[1]))))}
   catch{return missing()}
  }
  const n=/^\/chunk\/(\d{1,5})\.json$/.exec(p)
  if(n){
   try{return deliver('segment.json',JSON.stringify(await archive.get(+n[1])))}
   catch{return missing()}
  }
  if(p==='/instrument/desktop.html')return deliver('desktop.html',local)
  if(['/instrument/phone.html','/instrument/laptop.html'].includes(p))return deliver('mobile.html',mobile)
  if(p==='/')p='/replay-shell.html'
  try{
   if(/^\/replay-(?:shell\.(?:html|css|js)|client\.js|timeline\.(?:css|js))$/.test(p))return deliver(p.slice(1),await fs.promises.readFile(path.join(__dirname,p.slice(1))))
   if(p.startsWith('/instrument/')){
    const name=p.slice(12)
    if(allowed.has(name)||name==='idle-nyx.webp'||/^(?:logos\/logo-[\w-]+\.svg|fonts\/[\w-]+\.ttf|landmarks\/[\w-]+\.(?:png|webp))$/.test(name))return deliver(name,await fs.promises.readFile(path.join(root,name)))
   }
  }catch{}
  return missing()
 }
}
async function show({archive,panelSrc,folder,zh,win,hidden=false}){
 const {BrowserWindow,session}=require('electron')
 const respond=serve({archive,panelSrc,zh})
 const ses=session.fromPartition('sl-local-'+randomBytes(12).toString('hex'),{cache:false})
 ses.setPermissionRequestHandler((_wc,_perm,done)=>done(false))
 ses.setPermissionCheckHandler(()=>false)
 ses.on('will-download',e=>e.preventDefault())
 ses.webRequest.onBeforeRequest((e,cb)=>cb({cancel:!e.url.startsWith(base+'/')||e.method!=='GET'}))
 const intercept=async req=>{
  if(req.method!=='GET'||!req.url.startsWith(base+'/'))return new Response('',{status:403})
  const {status,headers,body}=await respond(req.url.slice(base.length))
  return new Response(body,{status,headers})
 }
 ses.protocol.handle('https',intercept)
 const options={width:1480,height:862,minWidth:640,minHeight:410,show:false,backgroundColor:'#07121c',
  title:zh?'星纬 · 仪表回放':'Star Latitude · Instrument review',autoHideMenuBar:true,
  webPreferences:{session:ses,preload:path.join(__dirname,'replay-export.cjs'),backgroundThrottling:!hidden,webSecurity:true,sandbox:true,contextIsolation:true,nodeIntegration:false,webviewTag:false,devTools:false}}
 const view=new BrowserWindow(options)
 let exporting=false,pending,serial=0
 const isOpen=()=>!view.isDestroyed()&&!view.webContents.isDestroyed()
 const focused=()=>isOpen()&&view.isFocused()
 const answer=data=>{
  const old=pending
  if(!old)return
  clearTimeout(old.timer);pending=null;old.resolve(data)
 }
 view.webContents.ipc.on('sl-replay-response',(e,n,data)=>{
  if(!pending||!isOpen()||e.senderFrame!==view.webContents.mainFrame||e.senderFrame?.url!==base+'/'||n!==pending.n)return
  const reason=['noevent','partial','order','bounds','busy'].includes(data?.reason)?data.reason:'blocked'
  answer(data?.ok===true&&Number.isSafeInteger(data.ms)&&data.ms>=0&&data.ms<=archive.info.length?{ok:true,ms:data.ms}:{reason})
 })
 function voice(id,value){
  if(!isOpen()||pending||exporting)return {reason:'busy'}
  if(!['desk.mark','desk.event','desk.seek'].includes(id)||typeof value!=='string'||value.length>36)return {reason:'blocked'}
  if(!hidden&&!view.isFocused()){if(view.isMinimized())view.restore();view.show()}
  return new Promise(resolve=>{
   const n=++serial
   pending={n,resolve,timer:setTimeout(()=>answer({reason:'busy'}),5500)}
   try{view.webContents.send('sl-replay-request',{id,value,serial:n,deadline:Date.now()+4950})}
   catch{answer({reason:'blocked'})}
  })
 }
 view.webContents.ipc.handle('sl-export-selection',async(e,ranges,mode)=>{
  if(!folder||exporting||view.isDestroyed()||e.senderFrame!==view.webContents.mainFrame||e.senderFrame?.url!==base+'/')return {ok:false,problem:'busy'}
  exporting=true
  try{return await require('./replay-edit.cjs').save({archive,folder,ranges,mode,alive:()=>!view.isDestroyed()})}
  finally{exporting=false}
 })
 view.removeMenu()
 view.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 view.webContents.on('will-navigate',e=>e.preventDefault())
 view.webContents.on('will-attach-webview',e=>e.preventDefault())
 view.webContents.setAudioMuted(true)
 const close=()=>{if(!view.isDestroyed())view.destroy()}
 win?.once('closed',close)
 view.once('closed',()=>{
  answer({reason:'closed'})
  win?.removeListener('closed',close)
  ses.protocol.unhandle('https')
  void ses.clearStorageData().catch(()=>{})
  void archive.close().catch(()=>{})
 })
 try{
  await view.loadURL(base+'/')
  if(!hidden&&!view.isDestroyed())view.show()
 }catch(err){close();throw err}
 return {close,isOpen,focused,voice,...(hidden?{view}:{})}
}
module.exports={show,serve,templates}
