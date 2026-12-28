// SPDX-License-Identifier: LicenseRef-MITNC-1.0
'use strict'
// A text transport for browsers whose network accepts HTTP but not WebSocket
// upgrades. The stream ID is a temporary write channel, never a pairing grant.
// All peer authentication, role checks, consent and heartbeat deadlines stay
// in MobileHost.attach, just as they do for an upgraded connection.
const {EventEmitter}=require('node:events')
const {randomBytes}=require('node:crypto')
const {TextDecoder}=require('node:util')
const OPEN=1,CLOSING=2,CLOSED=3
const FRAMES=16,MAX=1024
// JSON string escapes may use six bytes for a single control character.
const MAX_BODY=FRAMES*(6*MAX+3)+2
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'}
function finish(res,status){
 if(res.destroyed||res.writableEnded)return
 res.writeHead(status,headers);res.end()
}
class TextStream extends EventEmitter{
 constructor(res,origin,ip,remove){
  super()
  this.webOnly=true
  this.readyState=OPEN;this.res=res;this.origin=origin;this.ip=ip;this.count=0;this.waiting=''
  const done=()=>{
   if(this.readyState===CLOSED)return
   this.readyState=CLOSED;remove();this.emit('close')
  }
  res.once('close',done);res.once('finish',done);res.once('error',done)
 }
 get bufferedAmount(){return this.res.writableLength}
 send(value,cb){
  if(this.readyState!==OPEN)return
  if(typeof value!=='string'||this.res.destroyed){this.terminate();return}
  this.res.write(value+'\n',cb)
 }
 ping(){
  this.waiting='$pong:'+(++this.count)
  this.send(JSON.stringify(['$ping',this.count]))
 }
 receive(text){
  if(this.readyState!==OPEN)return
  if(text==='$close'){this.close();return}
  if(text.startsWith('$pong:')){
   if(text===this.waiting){this.waiting='';this.emit('pong')}
   return
  }
  this.emit('message',Buffer.from(text,'utf8'),false)
 }
 close(code=1000){
  if(this.readyState!==OPEN)return
  this.readyState=CLOSING
  this.res.end(JSON.stringify(['$close',code])+'\n')
 }
 terminate(){
  if(this.readyState===CLOSED)return
  this.readyState=CLOSING;this.res.destroy()
 }
}
function create(host){
 const live=new Map()
 function serve(req,res){
  const stream=req.url==='/display-stream'
  if(!stream&&req.url!=='/display-input')return false
  const origin=host.requestOrigin(req),ip=req.socket.remoteAddress,epoch=host.generation
  const h=req.headers,session=h['x-sl-session'],bound=live.get(session)
  const valid=()=>host.generation===epoch&&host.listening&&host.requestOrigin(req)===origin&&
   host.accept(req,'POST')&&h.origin===origin&&h['x-sl-link']==='1'&&
   /^application\/json(?:\s*;\s*charset\s*=\s*"?utf-8"?)?$/i.test(h['content-type']||'')&&!h['content-encoding']&&
   (stream?session===undefined:!!bound&&live.get(session)===bound&&bound.readyState===OPEN&&bound.origin===origin&&bound.ip===ip)
  const limit=stream?64:MAX_BODY
  const full=()=>stream&&(host.pending.size>=6||live.size>=8)
  const reject=status=>{req.resume();finish(res,status);return true}
  if(!valid())return reject(404)
  if(full())return reject(429)
  if(Number(h['content-length'])>limit)return reject(413)
  let bytes=0
  const chunks=[]
  req.on('error',()=>{if(!res.writableEnded)res.destroy()})
  req.on('data',chunk=>{
   bytes+=chunk.length
   if(bytes>limit){finish(res,413);return}
   chunks.push(chunk)
  })
  req.once('end',()=>{
   if(bytes>limit||res.destroyed||res.writableEnded)return
   // A client can disconnect, be replaced, or lose its invitation while a
   // POST is in flight. Never resolve an old ID against the current peer.
   if(!valid()){finish(res,404);return}
   if(full()){finish(res,429);return}
   let body
   try{body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)))}catch{finish(res,400);return}
   if(!stream){
    if(!Array.isArray(body)||body.length<1||body.length>FRAMES||body.some(value=>typeof value!=='string')){
     finish(res,400);return
    }
    if(body.some(value=>Buffer.byteLength(value)>MAX)){finish(res,413);return}
    for(const text of body){
     if(bound.readyState!==OPEN)break
     bound.receive(text)
    }
    finish(res,204);return
   }
   if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length){finish(res,400);return}
   const id=randomBytes(24).toString('base64url')
   const peer=new TextStream(res,origin,ip,()=>live.delete(id))
   live.set(id,peer)
   res.writeHead(200,{...headers,'Content-Type':'application/x-ndjson; charset=utf-8','X-Accel-Buffering':'no','X-SL-Session':id})
   res.flushHeaders()
   res.write('\n')
   host.attach(peer,h.cookie||'',ip,0,null,origin)
  })
  return true
 }
 function stop(){
  for(const peer of live.values())if(peer.readyState===OPEN)peer.terminate()
  live.clear()
 }
 return {serve,stop}
}
module.exports={create}
