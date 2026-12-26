'use strict'
// Local-only by default. No connection is restored on startup. Only an explicit
// publish operation can send a saved document; browsing and preview never save it.
const fs=require('node:fs')
const path=require('node:path')
const http=require('node:http')
const https=require('node:https')
const {randomBytes}=require('node:crypto')
const {TextDecoder}=require('node:util')
const ID=/^[a-f0-9]{32}$/
const MAX_DOC=3*1024*1024,MAX_STORE=32*1024*1024,MAX_ITEMS=1000
class LocalError extends Error{}
const fail=code=>{throw new LocalError(code)}
const record=v=>!!v&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v))
const valid=(text,n)=>typeof text==='string'&&text.trim()&&text.length<=n&&!/[\x00-\x1f\x7f]/.test(text)
const idOf=x=>typeof x==='string'&&ID.test(x)?x:fail('id')
const number=n=>Number.isSafeInteger(n)&&n>=0?n:fail('format')
function clone(doc){return JSON.parse(JSON.stringify(doc))}
function freeze(doc){
 if(doc&&typeof doc==='object'&&!Object.isFrozen(doc)){
  for(const value of Object.values(doc))freeze(value)
  Object.freeze(doc)
 }
 return doc
}
function localFiles(dir,clean){
 // Never use an id, title, URL or imported filename as a filesystem path.
 // Keep flags and work data together. The last good snapshot survives failed writes.
 const home=path.resolve(dir),folder=path.join(home,'Workshop'),file=path.join(folder,'private-v1.json')
 const stat=name=>fs.lstatSync(name,{throwIfNoEntry:false})
 const same=(a,b)=>!a&&!b||a&&b&&a.dev===b.dev&&a.ino===b.ino&&a.size===b.size&&a.mtimeMs===b.mtimeMs
 let canonical,previous
 function inspect(create){
  for(const name of [home,folder]){
   let entry=stat(name)
   if(!entry){
    if(!create)return
    fs.mkdirSync(name,{recursive:name===home,mode:0o700})
    entry=stat(name)
   }
   if(!entry?.isDirectory()||entry.isSymbolicLink())fail('storage')
  }
  const resolved=fs.realpathSync.native(folder)
  canonical??=resolved
  if(canonical!==resolved)fail('storage')
  const entry=stat(file)
  if(entry&&(!entry.isFile()||entry.isSymbolicLink()||entry.nlink!==1||entry.size>MAX_STORE))fail('storage')
  return entry
 }
 function load(){
  previous=inspect(false)
  if(!previous)return {revision:0,items:new Map()}
  let text,fd
  try{
   fd=fs.openSync(file,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW||0))
   if(!same(previous,fs.fstatSync(fd)))fail('storage')
   text=new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(fd))
  }finally{if(fd!==undefined)fs.closeSync(fd)}
  const data=JSON.parse(text)
  if(!record(data)||data.version!==1||!Array.isArray(data.items)||data.items.length>MAX_ITEMS)fail('storage')
  const rows=new Map()
  for(const row of data.items){
   if(!record(row)||typeof row.enabled!=='boolean'||typeof row.favorite!=='boolean')fail('storage')
   const work=clean(row.work)
   if(rows.has(work.id))fail('storage')
   if(row.readOnly!==undefined&&typeof row.readOnly!=='boolean')fail('storage')
   rows.set(work.id,{work,enabled:work.kind==='story'&&row.enabled,favorite:row.favorite,updated:number(row.updated),readOnly:row.readOnly===true})
  }
  return {revision:number(data.revision),items:rows}
 }
 function commit({items,revision}){
  if(items.size>MAX_ITEMS||!Number.isSafeInteger(revision))fail('quota')
  const body=JSON.stringify({version:1,revision,items:Array.from(items.values())})
  if(Buffer.byteLength(body)>MAX_STORE)fail('quota')
  const tmp=path.join(folder,'.draft-'+randomBytes(16).toString('hex')+'.tmp')
  let fd,created=false
  try{
   if(!same(inspect(true),previous))fail('changed')
   fd=fs.openSync(tmp,'wx',0o600);created=true
   fs.writeFileSync(fd,body)
   fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined
   if(!same(inspect(false),previous))fail('changed')
   fs.renameSync(tmp,file);created=false
   previous=inspect(false)
  }catch(e){
   if(fd!==undefined)try{fs.closeSync(fd)}catch{}
   if(created)try{
    if(fs.realpathSync.native(folder)===canonical&&stat(tmp)?.isFile())fs.unlinkSync(tmp)
   }catch{}
   fail(e instanceof LocalError?e.message:'storage')
  }
 }
 return {load,commit}
}
function endpoint(raw,token){
 if(!valid(raw,520)||!/^https?:\/\/[^/?#\\\s]+\/?$/i.test(raw)||typeof token!=='string'||
    !/^[A-Za-z0-9._~+/-]{1,256}={0,2}$/.test(token))fail('connection')
 let url
 try{url=new URL(raw)}catch{fail('connection')}
 if(url.username||url.password||url.pathname!=='/'||url.search||url.hash||raw.includes('@'))fail('connection')
 if(url.protocol==='http:'){
  if(url.hostname==='localhost')url.hostname='127.0.0.1'
  if(!['127.0.0.1','[::1]'].includes(url.hostname))fail('https')
 }else if(url.protocol!=='https:')fail('https')
 return {url,token,pending:new Set()}
}
function send(connection,method,route,content){
 if(!connection)fail('offline')
 const {url,token,pending}=connection
 if(pending.size>=8)fail('busy')
 const payload=content===undefined?null:Buffer.from(JSON.stringify(content))
 if((payload?.length||0)>MAX_DOC)fail('size')
 const transport=url.protocol==='https:'?https:http
 const headers={Accept:'application/json',Authorization:'Bearer '+token,'Accept-Encoding':'identity'}
 if(payload){headers['Content-Type']='application/json';headers['Content-Length']=String(payload.length)}
 return new Promise((resolve,reject)=>{
  let req,done=false
  const finish=(code,result)=>{
   if(done)return
   done=true;clearTimeout(timeout);pending.delete(cancel)
   if(code){req?.destroy();reject(new LocalError(code))}
   else resolve(result)
  }
  const cancel=()=>finish('offline')
  const timeout=setTimeout(()=>finish('timeout'),10000)
  pending.add(cancel)
  try{
   // No proxy, credential forwarding, URL redirects, shared connections or
   // data URLs. Only fixed route segments and validated 32-hex ids go on the wire.
   req=transport.request(new URL('/v1/works'+route,url),{method,headers,agent:false,rejectUnauthorized:true,maxHeaderSize:8192},res=>{
    const {statusCode:status}=res
    if(status!==200&&!(status===201&&method==='POST'&&!route)){
     const code=({400:'format',401:'auth',403:'forbidden',404:'missing',409:'duplicate',413:'size',415:'format',
      422:'format',429:'rate',507:'quota'})[status]
     return finish(code||'network')
    }
    if(!/^application\/json(?:\s*;|$)/i.test(res.headers['content-type']||'')||
       (res.headers['content-encoding']&&res.headers['content-encoding']!=='identity'))return finish('format')
    const max=MAX_DOC+64
    if(Number(res.headers['content-length'])>max)return finish('size')
    const chunks=[];let size=0
    res.on('data',chunk=>{
     size+=chunk.length
     if(size>max)return finish('size')
     chunks.push(chunk)
    })
    res.on('aborted',()=>finish('network'))
    res.on('error',()=>finish('network'))
    res.on('end',()=>{
     if(done)return
     if(!res.complete)return finish('network')
     try{finish(null,JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks))))}
     catch{finish('format')}
    })
   })
   req.on('error',()=>finish('network'))
   req.end(payload)
  }catch{finish('network')}
 })
}
function listing(data){
 if(!record(data)||!Array.isArray(data.items)||data.items.length>100)fail('format')
 const ids=new Set()
 return {revision:number(data.revision),items:data.items.map(v=>{
  if(!record(v)||!valid(v.title,256)||!valid(v.author,128)||!['story','sound'].includes(v.kind)||
     typeof v.liked!=='boolean'||typeof v.mine!=='boolean'||ids.has(v.id))fail('format')
  ids.add(idOf(v.id))
  return {id:v.id,title:v.title,author:v.author,kind:v.kind,updated:number(v.updated),
   likes:number(v.likes),liked:v.liked,mine:v.mine}
 })}
}
function create({dir,validate}={}){
 if(!valid(dir,4096)||typeof validate!=='function')throw Error('config')
 function clean(candidate){
  let work
  try{
   if(!record(candidate))fail('format')
   work=validate(candidate)
  }catch{fail('format')}
  if(!record(work)||!valid(work.title,256)||!valid(work.author,128)||!['story','sound'].includes(work.kind))fail('format')
  idOf(work.id)
  const body=JSON.stringify(work)
  if(Buffer.byteLength(body)>MAX_DOC)fail('size')
  return freeze(JSON.parse(body))
 }
 const files=localFiles(dir,clean)
 let cache,active=Object.freeze([]),connection=null,connecting=null,unreadable=false
 function install(state){
  cache=state;unreadable=false
  active=Object.freeze([...cache.items.values()].filter(r=>r.enabled).map(r=>r.work))
 }
 function local(){
  if(!cache)try{install(files.load())}catch{fail('storage')}
  return cache
 }
 function enabled(){
  // This is read at telemetry cadence. A damaged or inaccessible file must
  // not cause repeated disk access on every frame. A user refresh can retry.
  if(!cache&&!unreadable)try{local()}catch{unreadable=true}
  return active
 }
 function lookup(id){
  const row=local().items.get(idOf(id))
  if(!row)fail('missing')
  return row
 }
 function commit(id,row){
  const state=local(),items=new Map(state.items)
  if(row)items.set(id,row)
  else items.delete(id)
  const next={revision:state.revision+1,items}
  files.commit(next)
  install(next)
 }
 function disconnect(){
  for(const conn of [connection,connecting])if(conn)for(const cancel of conn.pending)cancel()
  connection=connecting=null
  return {ok:true,connected:false}
 }
 async function exchange(method,route='',body){
  const peer=connection
  const result=await send(peer,method,route,body)
  if(!peer||peer!==connection)fail('offline')
  return result
 }
 async function run(op,args){
  if(!record(args))fail('format')
  if(op==='list'){
   const {items,revision}=local()
   return {revision,connected:!!connection,items:[...items.values()].map(({work,enabled,favorite,updated,readOnly})=>({
    id:work.id,title:work.title,author:work.author,kind:work.kind,enabled,favorite,updated,
    readOnly,allowRemix:work.allowRemix,trigger:clone(work.trigger||{event:'manual'}),theme:work.theme
   })).sort((a,b)=>b.updated-a.updated||a.id.localeCompare(b.id))}
  }
  if(op==='get')return {work:clone(lookup(args.id).work)}
  if(op==='save'){
   const copy=args.asCopy===true
   if(args.asCopy!==undefined&&typeof args.asCopy!=='boolean')fail('format')
   if(args.readOnly!==undefined&&typeof args.readOnly!=='boolean')fail('format')
   const input=clean(args.work),rows=local().items,known=rows.get(input.id)
   if(known?.readOnly&&!copy)fail('readonly')
   // A second save and a remix of a remix both keep the first attribution.
   const origin=known?.work.sourceId?known.work:input
   const source=origin.sourceId?{sourceId:origin.sourceId,sourceAuthor:origin.sourceAuthor}:null
   const current=copy?null:known
   const readOnly=copy&&(args.readOnly===true||!input.allowRemix||known?.readOnly===true)
   const work=copy?clean({...input,id:randomBytes(16).toString('hex'),
    ...(source||{sourceId:input.id,sourceAuthor:input.author}),...(readOnly?{allowRemix:false}:{})}):
    source?clean({...input,...source}):input
   if(!readOnly&&work.sourceId&&rows.get(work.sourceId)?.work.allowRemix===false)fail('readonly')
   const updated=Math.max(Date.now(),...[...rows.values()].map(v=>v.updated+1))
   if(!Number.isSafeInteger(updated))fail('storage')
   if(copy&&rows.has(work.id))fail('duplicate')
   commit(work.id,{work,enabled:false,favorite:current?.favorite||false,updated,readOnly})
   return {work:clone(work)}
  }
  if(op==='remove'){lookup(args.id);commit(args.id,null);return {ok:true}}
  if(op==='flag'){
   const row=lookup(args.id),next={...row}
   if(args.enabled===undefined&&args.favorite===undefined)fail('format')
   if(args.enabled===true&&row.work.kind!=='story')fail('manual')
   for(const field of ['enabled','favorite']){
    if(args[field]===undefined)continue
    if(typeof args[field]!=='boolean')fail('format')
    next[field]=args[field]
   }
   if(row.enabled!==next.enabled||row.favorite!==next.favorite)commit(args.id,next)
   return {ok:true,enabled:next.enabled,favorite:next.favorite}
  }
  if(op==='disconnect')return disconnect()
  if(op==='connect'){
   disconnect()
   const peer=endpoint(args.url,args.token)
   connecting=peer
   try{
    listing(await send(peer,'GET',''))
    if(connecting!==peer)fail('offline')
    connection=peer
    return {ok:true,connected:true}
   }finally{if(connecting===peer)connecting=null}
  }
  if(op==='browse')return listing(await exchange('GET'))
  if(op==='publish'||op==='fetch'){
   const id=idOf(args.id)
   if(op==='publish'&&lookup(id).readOnly)fail('readonly')
   const result=op==='publish'?await exchange('POST','',lookup(id).work):await exchange('GET','/'+id)
   const work=clean(result?.work)
   if(work.id!==id)fail('format')
   return {work:clone(work)}
  }
  if(op==='like'){
   if(typeof args.liked!=='boolean')fail('format')
   const result=await exchange('POST','/'+idOf(args.id)+'/like',{liked:args.liked})
   if(result?.liked!==args.liked)fail('format')
   return {liked:args.liked,likes:number(result.likes)}
  }
  if(op==='unpublish'){
   if((await exchange('DELETE','/'+idOf(args.id)))?.ok!==true)fail('format')
   return {ok:true}
  }
  fail('operation')
 }
 async function call(op,args={}){
  try{return await run(op,args)}catch(error){throw Error(error instanceof LocalError?error.message:'failed')}
 }
 return {call,enabled,close:disconnect}
}
module.exports={create}
