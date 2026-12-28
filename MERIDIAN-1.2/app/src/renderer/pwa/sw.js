// The host injects the content revision and an exact list of shell URLs.
// No dynamic route, navigation, session response, audio or user file is stored.
'use strict'
const prefix='sl-receiver-shell-'
const name=prefix+RELEASE
const origin=self.location.origin
const key=path=>new URL(path,origin).href
const shell=new Set(SHELL.map(key))
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(name)
 try{
  const rows=await Promise.all(SHELL.map(async path=>{
   const response=await fetch(key(path),{mode:'same-origin',credentials:'omit',redirect:'error',cache:'no-store'})
   if(response.status!==200||response.type!=='basic'||response.url!==key(path)||
      response.headers.get('X-SL-Shell')!==RELEASE)throw Error('Incomplete receiver update')
   return [key(path),response]
  }))
  await Promise.all(rows.map(([url,response])=>cache.put(url,response)))
  await self.skipWaiting()
 }catch(e){
  // An older active worker remains in charge after a failed installation.
  await caches.delete(name)
  throw e
 }
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const names=await caches.keys()
 await Promise.all(names.filter(n=>n.startsWith(prefix)&&n!==name).map(n=>caches.delete(n)))
 await self.clients.claim()
})()))
async function openApp(request){
 const ctrl=new AbortController()
 const timer=setTimeout(()=>ctrl.abort(),3600)
 try{
  const response=await fetch(request,{cache:'no-store',signal:ctrl.signal})
  if(response.status<500)return response
 }catch{}finally{clearTimeout(timer)}
 const help=await caches.match(key('/pwa/help.html'),{cacheName:name})
 return help||Response.error()
}
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||req.headers.has('authorization')||req.headers.has('range'))return
 const url=new URL(req.url)
 if(url.origin!==origin||url.search||url.username||url.password)return
 if(req.mode==='navigate'&&url.pathname==='/'){
  event.respondWith(openApp(req))
 }else if(shell.has(url.href)){
  // Cache entries were populated by anonymous install requests only.
  event.respondWith(caches.match(url.href,{cacheName:name}).then(cached=>cached||fetch(req)))
 }
})
