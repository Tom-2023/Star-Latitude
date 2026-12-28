'use strict'
// Loopback only. Real MobileHost + one-time in-memory pairing; no game,
// microphone, user account, keyboard/mouse control or installed client.
const assert=require('node:assert/strict')
const {createRequire}=require('node:module')
const {createHash}=require('node:crypto')
const http=require('node:http')
const fs=require('node:fs'),path=require('node:path')
const {once}=require('node:events')
const root=path.resolve(__dirname,'../MERIDIAN-1.2/app/src')
const moduleFile=path.join(root,'mobile-host.cjs')
const {MobileHost}=require(moduleFile)
const {WebSocket}=createRequire(moduleFile)('ws')
const {version,files}=require('./mission-media.cjs').approved(process.argv.includes('--candidate-060')?'0.6.0':undefined)
const list=Object.keys(files).sort()
const digest=b=>createHash('sha256').update(b).digest('hex')
const agent=new http.Agent({keepAlive:true,maxSockets:3})
const host=new MobileHost({permitted:()=>false,state:()=>({unit:'phone',demo:false,kind:'offline',displayPrefs:{}})})
const result={files:list.length,bytes:0,range206:0,unpaired404:0,revoked404:0,invalid416:0}
async function request(name,range,extra={}){
 const headers={...extra}
 if(range)headers.Range='bytes='+range
 return new Promise((resolve,reject)=>{
  const req=http.get({host:'127.0.0.1',port:host.port,path:'/v5/'+name,headers,agent,timeout:4500},res=>{
   const chunks=[]
   res.on('error',reject)
   res.on('data',b=>chunks.push(b))
   res.on('end',()=>resolve({code:res.statusCode,h:res.headers,body:Buffer.concat(chunks)}))
  })
  req.on('error',reject)
  req.on('timeout',()=>req.destroy(Error('local media timed out')))
 })
}
async function guarded(name,range,headers){
 const r=await request(name,range,headers)
 assert.equal(r.code,404,name+' must not be available')
 assert.equal(r.body.length,0,name)
}
function verify(r,name,length){
 assert.equal(r.h['content-type'],'audio/mpeg',name)
 assert.equal(r.h['content-length'],String(length),name)
 assert.equal(r.h['accept-ranges'],'bytes',name)
 assert.equal(r.h['cache-control'],'private, no-store',name)
 assert.equal(r.h['cross-origin-resource-policy'],'same-origin',name)
 assert.equal(r.h['x-content-type-options'],'nosniff',name)
 assert.equal(r.body.length,length,name)
}
async function get(name){
 const approved=files[name]
 const raw=fs.readFileSync(path.join(root,'renderer','v5',name))
 assert.equal(raw.length,approved.bytes,name)
 assert.equal(digest(raw),approved.sha256,name)
 const all=await request(name)
 assert.equal(all.code,200,name)
 verify(all,name,raw.length)
 assert.equal(digest(all.body),approved.sha256,name+' full response')
 result.bytes+=all.body.length
 const n=raw.length
 for(const [range,start,end] of [['0-1023',0,1023],['-768',n-768,n-1],[String(n-256)+'-',n-256,n-1]]){
  const r=await request(name,range)
  assert.equal(r.code,206,name+' '+range)
  verify(r,name,end-start+1)
  assert.equal(r.h['content-range'],'bytes '+start+'-'+end+'/'+n,name)
  assert.ok(raw.subarray(start,end+1).equals(r.body),name+' byte range mismatch')
  result.range206++
 }
 const eof=await request(name,n+'-')
 assert.equal(eof.code,416,name+' past EOF')
 assert.equal(eof.h['content-range'],'bytes */'+n)
 assert.equal(eof.body.length,0)
 result.invalid416++
}
async function main(){
 const uses060Catalog=['0.6.0','0.6.1','0.6.2'].includes(version)
 assert.equal(list.length,{'0.5.1':78,'0.5.2':92,'0.6.0':240,'0.6.1':240,'0.6.2':240}[version])
 if(uses060Catalog)assert.equal(list.length,169+Object.keys(require('./mission-media.cjs').supplements()).length)
 if(version==='0.5.2'||uses060Catalog){
  const {declared,media}=require(path.join(root,'narration.cjs'))
  const expected=list.map(n=>'/v5/'+n)
  assert.deepEqual(declared.slice().sort(),expected)
  assert.deepEqual([...media].sort(),expected)
 }
 const actual=fs.readdirSync(path.join(root,'renderer','v5')).filter(name=>name.endsWith('.mp3')).sort()
 assert.deepEqual(actual,list)
 let socket
 try{
  await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
  assert.equal(host.server.address().address,'127.0.0.1')
  assert(host.port>0&&!host.active)
  for(const name of list){await guarded(name,'0-19');result.unpaired404++}
  const invitation=host.invite()
  socket=new WebSocket(host.origin.replace(/^http:/,'ws:')+'/display',{origin:host.origin,handshakeTimeout:3000})
  await once(socket,'open',{signal:AbortSignal.timeout(4500)})
  await guarded(list[0],'0-20')
  const welcome=once(socket,'message',{signal:AbortSignal.timeout(4500)})
  socket.send(JSON.stringify({pair:invitation.key,expectedUnit:'phone'}))
  const [msg]=await welcome
  assert.equal(JSON.parse(String(msg))[0],'hello')
  assert(host.active&&!host.ticket())
  for(const name of ['onyx-00.mp3','onyx-21.mp3','command-tour-missing.mp3','orison-voice.mp3.bak','missing.mp3',
     'arrival-00.mp3','arrival-46.mp3','arrival-61.mp3','arrival-71.mp3','arrival-80.mp3','arrival-01.mp3.bak','arrival-stanton.mp3','arrival-46-full.mp3','arrival-14-full.mp3','arrival-00-full.mp3','arrival-05-full.mp3.bak','arrival-nyx-full.mp3.tmp','arrival-01-full.mp3','arrival-05-full.mp3','arrival-03-radio16.mp3','arrival-42-radio16.mp3','arrival-nyx-radio16.mp3','arrival-05-radio16.mp3.tmp'])await guarded(name)
  await guarded(list[0],'0-15',{Origin:'https://invalid.example'})
  for(const name of list)await get(name)
  const closed=once(socket,'close',{signal:AbortSignal.timeout(4500)})
  host.revoke()
  await closed
  assert(!host.active)
  for(const name of list){await guarded(name);result.revoked404++}
  console.log(JSON.stringify(result))
 }finally{
  socket?.terminate()
  host.stop()
  agent.destroy()
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
