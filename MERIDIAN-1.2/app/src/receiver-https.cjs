// SPDX-License-Identifier: LicenseRef-MITNC-1.0
'use strict'
// The owner supplies a certificate already trusted on the receiver, its chain
// and its local private key. No certificate creation, trust-store edits, remote
// DNS query, tunnel, public listener or bypass for an untrusted browser.
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),https=require('node:https')
const {X509Certificate,createHash}=require('node:crypto')
const hostname=value=>typeof value==='string'&&value.length<=120&&value===value.toLowerCase()&&
 /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(value)
const portFor=port=>Number.isInteger(port)&&port>0&&port<=65525?port+10:0
function secureName(origin,address,port){
 try{
  const u=new URL(origin)
  if(u.origin!==origin||u.protocol!=='https:'||Number(u.port)!==portFor(port))return ''
  return u.hostname===address||hostname(u.hostname)?u.hostname:''
 }catch{return ''}
}
function material(profile,address){
 const root=path.join(profile,'receiver-https')
 const read=(base,limit)=>{
  const p=path.join(root,base),st=fs.lstatSync(p)
  if(!st.isFile()||st.size<1||st.size>limit)throw Error('receiver-https')
  return fs.readFileSync(p)
 }
 const config=JSON.parse(read('server.json',2048).toString('utf8').replace(/^\ufeff/,''))
 const name=config?.host
 if(config?.version!==1||!(name===address||hostname(name)))throw Error('host')
 const cert=read('fullchain.pem',262144)
 const leaf=new X509Certificate(cert)
 if(leaf.ca||Date.parse(leaf.validFrom)>Date.now()||Date.parse(leaf.validTo)<=Date.now())throw Error('validity')
 if(!(net.isIPv4(name)?leaf.checkIP(name):leaf.checkHost(name,{subject:'never',partialWildcards:false})))throw Error('name')
 return {name,cert,key:read('privkey.pem',65536),stamp:createHash('sha256').update(cert).digest('hex'),expires:Date.parse(leaf.validTo)}
}
async function openSecure(host,profile,generation,attach){
 if(!profile||!fs.existsSync(path.join(profile,'receiver-https','server.json')))return
 const port=portFor(host.port),address=host.net.address
 let file,server
 try{
  file=material(profile,address)
  if(!port)throw Error('port')
  server=https.createServer({key:file.key,cert:file.cert,minVersion:'TLSv1.2',handshakeTimeout:6000,
   maxHeaderSize:8192,headersTimeout:6000,requestTimeout:8000,keepAliveTimeout:4000},(req,res)=>host.serve(req,res))
 }catch{host.secureProblem='certificate';return}
 finally{file?.key?.fill(0)}
 host.secureServer=server
 const close=reason=>{
  if(host.secureServer!==server)return
  host.secureProblem=reason
  if(host.session?.origin===host.secureOrigin)host.kick(4010)
  if(host.approval?.origin===host.secureOrigin)host.dismissRequest()
  if(host.pin)delete host.pin.secure
  stopSecure(host)
  host.change('https-error')
 }
 const sockets=host.secureSockets=new Set()
 server.on('connection',s=>{sockets.add(s);s.once('close',()=>sockets.delete(s))})
 server.on('tlsClientError',(_,s)=>s?.destroy())
 attach(server)
 try{
  await new Promise((ok,fail)=>{
   const onError=()=>{clear();fail(Error('listen'))}
   const onReady=()=>{clear();ok()}
   function clear(){server.off('error',onError);server.off('listening',onReady);server.off('close',onError)}
   server.once('error',onError);server.once('close',onError);server.once('listening',onReady)
   server.listen({host:address,port,exclusive:true})
  })
 }catch{if(host.secureServer===server){stopSecure(host);host.secureProblem='port'};return}
 if(host.secureServer!==server||host.generation!==generation){server.close();return}
 host.secureOrigin='https://'+file.name+':'+port
 server.on('error',()=>close('port'))
 // A renewed chain may replace its key. Revalidate the name and the pair
 // before swapping the TLS context. A change of authority requires re-pairing.
 host.refreshSecure=()=>{
  if(host.secureServer!==server)return
  let next
  try{
   next=material(profile,address)
   if(next.name!==file.name)return close('certificate')
   if(next.stamp!==file.stamp){
    server.setSecureContext({key:next.key,cert:next.cert,minVersion:'TLSv1.2'})
    file=next
   }
  }catch{close('certificate')}
  finally{next?.key?.fill(0)}
 }
 host.certTimer=setInterval(host.refreshSecure,60000)
 host.certTimer.unref()
}
function stopSecure(host){
 clearInterval(host.certTimer)
 host.refreshSecure=null
 const server=host.secureServer
 host.secureServer=null;host.secureOrigin=''
 if(server){server.close();server.closeAllConnections?.()}
 for(const sock of host.secureSockets||[])sock.destroy()
 host.secureSockets?.clear()
}
module.exports={openSecure,stopSecure,secureName,portFor}
