// SPDX-License-Identifier: LicenseRef-MITNC-1.0
'use strict'
// Receiver static content only. Dynamic handlers and the WebSocket gate live in
// MobileHost. Neither the manifest nor the offline cache ever receives a ticket.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
const {createHash}=require('node:crypto')
const dir=path.join(__dirname,'renderer')
const links=new Map([
 ['/receiver.webmanifest','pwa/receiver.webmanifest'],
 ['/receiver-sw.js','pwa/sw.js'],
 ['/pwa/receiver.js','pwa/receiver.js'],
 ['/pwa/mic.js','pwa/mic.js'],
 ['/pwa/mic-worklet.js','pwa/mic-worklet.js'],
 ['/pwa/receiver.css','pwa/receiver.css'],
 ['/pwa/help.html','pwa/help.html'],
 ['/pwa/help.js','pwa/help.js'],
 ['/pwa/icon-192.png','pwa/icon-192.png'],
 ['/pwa/icon-512.png','pwa/icon-512.png'],
 ['/pwa/mark.svg','pwa/mark.svg']
])
const shell=['/pwa/help.html','/pwa/help.js','/pwa/receiver.css','/pwa/mark.svg','/pwa/icon-192.png','/pwa/icon-512.png','/receiver.webmanifest','/fonts/Manrope_400Regular.ttf']
const tags=new Map()
let snapshot
function release(){
 if(snapshot)return snapshot
 const digest=createHash('sha256')
 for(const name of ['/receiver-sw.js',...shell]){
  const file=links.get(name)||name.slice(1)
  digest.update(name).update(fs.readFileSync(path.join(dir,file)))
 }
 const rev=digest.digest('hex').slice(0,20)
 return snapshot={rev,worker:Buffer.from('const RELEASE='+JSON.stringify(rev)+', SHELL='+JSON.stringify(shell)+';\n'+fs.readFileSync(path.join(dir,links.get('/receiver-sw.js')),'utf8'))}
}
const mime={'.webp':'image/webp','.png':'image/png','.css':'text/css','.html':'text/html; charset=utf-8','.js':'text/javascript','.ttf':'font/ttf','.svg':'image/svg+xml','.webmanifest':'application/manifest+json; charset=utf-8'}
function compressed(header){
 return typeof header==='string'&&header.split(',').some(entry=>{
  const [encoding,q]=entry.trim().toLowerCase().split(/\s*;\s*q=/)
  return encoding==='gzip'&&(q===undefined||Number(q)>0)
 })
}
function serveStatic(req,res,asset,origin,phone=false){
 const extension=path.extname(asset),secure=origin.startsWith('https://')
 const ws=origin.replace(/^http/,'ws'),worker=asset==='pwa/sw.js'
 const noStore=asset==='mobile.html'||asset==='v5/feed.js'
 const eligible=shell.includes(req.url)
 const headers={'Content-Type':mime[extension],'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin','X-Frame-Options':'DENY',
  'Permissions-Policy':'camera=(), microphone='+(secure&&phone&&asset==='mobile.html'?'(self)':'()')+', geolocation=()',
  'Cache-Control':noStore?'no-store':'private, no-cache, must-revalidate',
  'Content-Security-Policy':"default-src 'none'; img-src 'self'"+(phone&&asset==='mobile.html'?' blob:':'')+"; media-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; script-src 'self'; worker-src 'self'; manifest-src 'self'; style-src 'self'; font-src 'self'; connect-src 'self' "+ws}
 const missing=()=>{if(!res.headersSent)res.writeHead(404,{'Cache-Control':'no-store'});res.end()}
 let data
 try{
  if(eligible)headers['X-SL-Shell']=release().rev
  if(worker){
   data=release().worker
   headers['Service-Worker-Allowed']='/'
  }
 }catch{return missing()}
 const file=path.join(dir,asset)
 fs.stat(file,(err,st)=>{
  if(res.destroyed||res.writableEnded)return
  if(err||!st.isFile())return missing()
  const size=data?.length??st.size
  const zip=size>=1024&&['.html','.css','.js','.svg','.ttf','.webmanifest'].includes(extension)
  if(zip)headers.Vary='Accept-Encoding'
  const send=tag=>{
   if(res.destroyed||res.writableEnded)return
   if(tag){
    headers.ETag='W/"'+tag+'"'
    if(req.headers['if-none-match']===headers.ETag){res.writeHead(304,headers);res.end();return}
   }
   const gzip=zip&&compressed(req.headers['accept-encoding'])
   if(gzip)headers['Content-Encoding']='gzip'
   else headers['Content-Length']=size
   res.writeHead(200,headers)
   const body=gzip?zlib.createGzip({level:3}):res
   if(gzip){
    res.on('close',()=>body.destroy())
    body.on('error',()=>res.destroy());body.pipe(res)
   }
   if(data){body.end(data);return}
   const stream=fs.createReadStream(file)
   res.on('close',()=>stream.destroy())
   stream.on('error',()=>res.destroy());stream.pipe(body)
  }
  if(noStore)return send()
  if(worker||eligible)return send(release().rev)
  // Stat times can be synthetic inside an archive. A same-size edit must
  // still refresh after an upgrade or rollback. Keep only a content tag,
  // never an audio file, a dynamic response, or a peer-specific payload.
  const stamp=st.size+':'+st.mtimeMs+':'+st.ctimeMs
  const previous=tags.get(asset)
  if(previous?.stamp===stamp)return send(previous.tag)
  fs.readFile(file,(err,bytes)=>{
   if(err)return missing()
   const tag=createHash('sha256').update(bytes).digest('hex').slice(0,24)
   tags.set(asset,{stamp,tag})
   data=bytes
   send(tag)
  })
 })
}
module.exports={links,serveStatic}
