'use strict'
// One active, explicitly approved dashboard connection. There is no filesystem
// lookup by URL, no selectable request path and no permission saved with a pair.
const fs=require('node:fs'),path=require('node:path')
const {randomBytes}=require('node:crypto')
const nonce=()=>randomBytes(24).toString('base64url')
const mime={mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav',flac:'audio/flac',ogg:'audio/ogg',aac:'audio/aac'}
const headers={'Cache-Control':'private, no-store, max-age=0','Pragma':'no-cache','X-Content-Type-Options':'nosniff',
 'Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer','Accept-Ranges':'bytes'}
const route='/sl-quantum/'
const sameFile=(a,b)=>!!a&&!!b&&['ino','dev','size','mtimeMs','ctimeMs'].every(k=>a[k]===b[k])
function identity(file){
 if(typeof file!=='string'||!path.isAbsolute(file)||/^[\\/]{2}/.test(file)||file.slice(2).includes(':'))return
 if(!Object.hasOwn(mime,path.extname(file).slice(1).toLowerCase()))return
 try{
  const st=fs.lstatSync(file)
  if(st.isFile()&&st.size>=16&&st.size<=256*1024*1024&&!/^[\\/]{2}/.test(fs.realpathSync.native(file)))return st
 }catch{}
}
function span(range,size){
 if(!range)return [0,size-1]
 const m=/^bytes=(\d{0,12})-(\d{0,12})$/.exec(range)
 if(!m||!m[1]&&!m[2])return null
 const a=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]))
 const b=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1
 return a<=b&&a<size?[a,b]:null
}
function create(host){
 let grant,playing,timeout
 const streams=new Set()
 function bound(){
  if(!grant||!host.active||!host.listening||host.peer!==grant.peer||host.session!==grant.session||
   host.session?.origin!==grant.origin||host.peerIp!==grant.ip)return false
  const mode=host.state()
  return mode.unit==='phone'&&!mode.demo&&mode.displayPrefs?.audioEnabled!==false
 }
 function valid(){return !!grant?.accepted&&bound()}
 function emit(message){if(grant&&host.active&&host.peer===grant.peer)host.send('qt-music',message)}
 function clear(){
  playing=undefined
  for(const s of streams)s.destroy()
  streams.clear()
 }
 function revoke(reason='closed'){
  if(!grant)return
  clearTimeout(timeout);clear()
  const old=grant
  emit({op:'revoke'})
  grant=undefined
  old.events.state(reason)
 }
 function request(events,files){
  if(!host.active||!host.session?.origin||!Array.isArray(files)||!files.length||files.length>16)return false
  // Bind consent to the exact files selected. Even replacing a song at the
  // same path requires a fresh request before the next jump can play it.
  const selected=new Map()
  for(const file of files){
   const st=identity(file)
   if(!st)return false
   selected.set(file,st)
  }
  revoke()
  grant={events,selected,peer:host.peer,session:host.session,ip:host.peerIp,origin:host.session.origin,key:nonce(),accepted:false}
  if(!bound()){grant=undefined;return false}
  timeout=setTimeout(()=>revoke('timeout'),45000);timeout.unref?.()
  emit({op:'request',key:grant.key})
  return true
 }
 function receive(ws,raw){
  if(!grant||grant.peer!==ws||!bound())return
  let p
  try{p=JSON.parse(raw)}catch{return}
  if(!p||p.key!==grant.key)return
  if(p.op==='deny'||p.op==='close'){revoke(p.op==='deny'?'declined':'closed');return}
  if(!grant.accepted&&p.op==='allow'){
   clearTimeout(timeout);grant.accepted=true;grant.events.state('accepted');return
  }
  if(!valid()||!playing||p.id!==playing.id)return
  if(p.op==='position'){
   const now=host.clock()
   if(Number.isFinite(p.seconds)&&p.seconds>=0&&p.seconds<=86400&&now-playing.last>=200){
    playing.last=now;grant.events.position(p.id,p.seconds)
   }
  }else if(p.op==='ended'&&(p.error===''||p.error==='read'||p.error==='format')){
   // Never let a malformed client spin a playlist faster than playback.
   const err=p.error||(host.clock()-playing.at<180?'format':'')
   clear();grant.events.ended(p.id,err)
  }
 }
 function send(p,file){
  if(!valid()){revoke();return false}
  if(p.op==='start'){
   clear()
   const st=grant.selected.get(file)
   if(!st||!sameFile(st,identity(file))){revoke();return false}
   const ext=path.extname(file).slice(1).toLowerCase()
   playing={file,id:p.id,at:host.clock(),last:-Infinity,url:route+nonce(),st,mime:mime[ext]}
   const {id,fadeIn,fadeOut,volume,offset,resume}=p
   emit({op:'start',id,fadeIn,fadeOut,volume,offset,resume,url:playing.url})
   return true
  }
  if(!playing||p.id!==playing.id)return false
  if(p.op==='stop')clear()
  else if(!['volume','duck','fade'].includes(p.op))return false
  emit({op:p.op,id:p.id,volume:p.volume,ms:p.ms})
  return true
 }
 function serve(req,res){
  const fail=(code=404,more={})=>{res.writeHead(code,{...headers,...more,Connection:'close'});res.end()}
  if(!host.listening||!host.accept(req)||!host.sessionRequest(req)||!valid()||!playing||req.url!==playing.url||
   (req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')||streams.size>=5){fail();return}
  const {file,st,mime}=playing
  const limits=span(req.headers.range,st.size)
  if(!limits){fail(416,{'Content-Range':'bytes */'+st.size});return}
  const [start,end]=limits
  let fd
  try{
   if(!fs.lstatSync(file).isFile())throw Error()
   fd=fs.openSync(file,'r')
   const now=fs.fstatSync(fd)
   if(!now.isFile()||!sameFile(st,now))throw Error()
   const stream=fs.createReadStream(file,{fd,start,end,autoClose:true})
   fd=undefined;streams.add(stream)
   stream.once('close',()=>{streams.delete(stream);if(!res.writableEnded)res.destroy()})
   stream.once('error',()=>res.destroy())
   res.once('close',()=>stream.destroy())
   const range=req.headers.range
   res.writeHead(range?206:200,{...headers,'Content-Type':mime,'Content-Length':end-start+1,
    ...(range?{'Content-Range':'bytes '+start+'-'+end+'/'+st.size}:{})})
   stream.pipe(res)
  }catch{
   if(fd!==undefined)try{fs.closeSync(fd)}catch{}
   if(!res.headersSent)fail()
   else res.destroy()
  }
 }
 return {request,receive,revoke,valid,send,serve}
}
module.exports={create,route}
