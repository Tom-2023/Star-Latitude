'use strict'
// This is the file side only. The host authenticates every remote request,
// including HEAD and subsequent byte ranges, before calling serve().
const fs=require('node:fs')
const io=fs.promises
const path=require('node:path')
const {promisify}=require('node:util')
const {createHash,randomBytes}=require('node:crypto')
const {Readable}=require('node:stream')
const nativePath=promisify(fs.realpath.native)
const win=process.platform==='win32'
const nonce=()=>randomBytes(24).toString('base64url')
const intervals=new Set([5,10,15,30,60,120,300])
const builtin=new Set(['nyx','dawn','veil'])
const custom=kind=>['image','video','folder'].includes(kind)
const types={'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.mp4':'video/mp4','.webm':'video/webm'}
const type=file=>types[path.extname(file).toLowerCase()]
const allowed=(kind,file)=>type(file)?.startsWith(kind==='video'?'video/':'image/')
const byName=new Intl.Collator('en',{numeric:true,sensitivity:'base'})
const order=(a,b)=>byName.compare(a,b)||(a<b?-1:a>b?1:0)
const perAlbum=250,maxPhoto=32*1024*1024,chunk=65536
const headers={'Cache-Control':'private, no-store, max-age=0',Pragma:'no-cache','X-Content-Type-Options':'nosniff',
 'Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer','Accept-Ranges':'bytes'}
const localUrl=/^sl-idle:\/\/asset\/([a-zA-Z0-9_-]{32})\/(0|[1-9]\d{0,2})$/
const remoteUrl=/^\/sl-idle\/([a-zA-Z0-9_-]{32})\/(0|[1-9]\d{0,2})$/
const digest=s=>createHash('sha256').update(s).digest('hex')
const stamp=st=>digest([st.dev,st.ino,st.birthtimeNs,st.size,st.mtimeNs,st.ctimeNs].join('/'))
const localName=n=>typeof n==='string'&&n.length>0&&n.length<=255&&!/[<>:"/\\|?*\u0000-\u001f]|[. ]$/.test(n)&&
 !/^(?:aux|con|prn|nul|clock\$|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(n)
const equal=(a,b)=>win?a.toLowerCase()===b.toLowerCase():a===b
function full(input){
 if(typeof input!=='string'||input.length>32767||/^[\\/]{2}/.test(input)||!path.isAbsolute(input))return
 if(win&&!/^[a-z]:[\\/]/i.test(input))return
 const root=path.parse(input).root,rel=input.slice(root.length)
 if(!rel||!rel.split(/[\\/]/).every(localName)||(!win&&rel.includes('\\')))return
 return path.normalize(input)
}
// Reject a symlink/junction anywhere in the path, not just the selected leaf.
// Native resolution also catches redirects Windows normalizes behind our back.
async function checked(input,folder=false){
 const file=full(input)
 if(!file)return
 const root=path.parse(file).root
 let p=root,st
 for(const part of file.slice(root.length).split(path.sep)){
  p=path.join(p,part)
  st=await io.lstat(p,{bigint:true})
  if(st.isSymbolicLink()||(p!==file&&!st.isDirectory()))return
 }
 if(!st||st.ino===0n||!(folder?st.isDirectory():st.isFile()&&st.nlink===1n))return
 const resolved=await nativePath(file)
 if(!full(resolved)||!equal(path.normalize(resolved),file))return
 return st
}
function magic(m,b,n){
 if(m==='image/jpeg')return b.length>=4&&b[0]===255&&b[1]===216&&b[2]===255&&b[3]!==0
 if(m==='image/png')return b.length>=33&&b.subarray(0,16).equals(Buffer.from('89504e470d0a1a0a0000000d49484452','hex'))&&
  b.readUInt32BE(16)>0&&b.readUInt32BE(20)>0
 if(m==='image/webp')return b.length>=20&&b.toString('latin1',0,4)==='RIFF'&&b.readUInt32LE(4)+8<=n&&
  b.toString('latin1',8,12)==='WEBP'&&['VP8 ','VP8L','VP8X'].includes(b.toString('latin1',12,16))&&
  b.readUInt32LE(16)>0&&b.readUInt32LE(16)+20<=n
 if(m==='video/mp4'){
  if(b.length<16||b.toString('latin1',4,8)!=='ftyp')return false
  const atom=b.readUInt32BE(0)
  if(atom<16||atom>n||atom>b.length||atom%4)return false
  // Exclude still-image containers such as AVIF and HEIC despite "ftyp".
  const brands=[]
  for(let i=8;i<atom;i+=4)if(i!==12)brands.push(b.toString('latin1',i,i+4))
  return !brands.some(x=>/^(avif|avis|heic|heix|mif1|msf1|qt  )$/.test(x))&&
   brands.some(x=>/^(?:isom|iso[0-9]|mp4[12]|avc1|av01|hvc1|M4V |dash|MSNV|cmfc)$/.test(x))
 }
 if(m==='video/webm'){
  if(b.length<12||b.readUInt32BE(0)!==0x1a45dfa3)return false
  // Parse EBML header fields, accepting only an explicit WebM DocType.
  let p=4
  const vint=id=>{
   const v=b[p++]
   if(!v)return -1
   let mask=128,x=v
   while(!(mask&v))mask>>=1
   if(!id)x-=mask
   for(;mask<128;mask<<=1)x=x*256+b[p++]
   return Number.isSafeInteger(x)?x:-1
  }
  const len=vint(false),end=p+len
  if(len<7||end>b.length)return false
  while(p<end){
   const id=vint(true),size=vint(false)
   if(id<0||size<0||size>end-p)return false
   if(id===0x4282)return size===4&&b.toString('latin1',p,p+4)==='webm'
   p+=size
  }
 }
 return false
}
// Probe and stream from a single pinned descriptor. Do not reopen a pathname
// after identifying a file. Long videos have bounded buffers, not a 2 GiB cap.
async function asset(file,kind,expected){
 if(!allowed(kind,file))return
 const st=await checked(file)
 if(!st||st.size<4n||st.size>BigInt(Number.MAX_SAFE_INTEGER)||kind!=='video'&&Number(st.size)>maxPhoto)return
 const id=stamp(st),size=Number(st.size),mime=type(file)
 if(expected&&expected!==id)return
 const fd=await io.open(file,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW||0)|(fs.constants.O_NONBLOCK||0))
 let keep=false
 try{
  if(stamp(await fd.stat({bigint:true}))!==id)return
  const head=Buffer.alloc(Math.min(kind==='video'?chunk:48,size))
  const {bytesRead}=await fd.read(head,0,head.length,0)
  if(!magic(mime,head.subarray(0,bytesRead),size)||stamp(await fd.stat({bigint:true}))!==id)return
  keep=true
  return {fd,id,size,mime}
 }finally{if(!keep)await fd.close().catch(()=>{})}
}
async function probe(file,kind){
 const opened=await asset(file,kind)
 if(!opened)return
 await opened.fd.close()
 return {name:path.basename(file),id:opened.id}
}
async function album(folder){
 const dir=await checked(folder,true)
 if(!dir)return
 const items=[]
 // Keep at most 250 names, ignoring invalid early entries. Only the direct
 // children of the chosen folder can be included. New children need a rescan.
 for await(const d of await io.opendir(folder)){
  if(!d.isFile()||!localName(d.name)||!allowed('folder',d.name))continue
  if(items.length===perAlbum&&order(items.at(-1).name,d.name)<=0)continue
  const item=await probe(path.join(folder,d.name),'folder').catch(()=>null)
  if(!item)continue
  let i=items.length
  while(i>0&&order(item.name,items[i-1].name)<0)i--
  items.splice(i,0,item)
  if(items.length>perAlbum)items.pop()
 }
 const after=await checked(folder,true)
 if(!after||dir.ino!==after.ino||dir.dev!==after.dev||dir.birthtimeNs!==after.birthtimeNs)return
 return items
}
function span(range,size){
 if(range==null)return [0,size-1]
 if(typeof range!=='string'||range.length>41)return
 const match=/^bytes=(\d{0,16})-(\d{0,16})$/i.exec(range)
 if(!match||(!match[1]&&!match[2]))return
 const a=Number(match[1]),b=Number(match[2])
 if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b))return
 const start=match[1]?a:Math.max(0,size-b)
 const end=match[1]&&match[2]?Math.min(size-1,b):size-1
 if(start<=end&&start<size)return [start,end]
}
function standard(key='theme',seconds=30){
 return {kind:builtin.has(key)?'builtin':'theme',key,seconds,shared:false,source:'',items:[]}
}
function restore(file){
 try{
  const stat=fs.lstatSync(file)
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||stat.size>1024*1024)return standard()
  const {v,kind,key,source,items,seconds,shared}=JSON.parse(fs.readFileSync(file,'utf8'))
  if(v!==1||!intervals.has(seconds))return standard()
  if(!custom(kind))return standard(builtin.has(key)?key:'theme',seconds)
  if(!full(source)||!Array.isArray(items)||!items.length||items.length>(kind==='folder'?perAlbum:1))return standard('theme',seconds)
  const safe=[]
  for(const {name,id} of items){
   if(!localName(name)||!allowed(kind,name)||typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id)||
      (kind!=='folder'&&name!==path.basename(source))||
      (safe.length&&order(safe.at(-1).name,name)>=0))return standard('theme',seconds)
   safe.push({name,id})
  }
  return {kind,key:'',source,items:safe,seconds,shared:shared===true}
 }catch{return standard()}
}
function open(dir){
 const file=path.join(dir,'standby.json')
 let settings=restore(file),busy=false,localKey=nonce(),networkKey=nonce()
 const listeners=new Set(),active=new Set()
 function status(error=''){
  const {kind,key,seconds,items,shared}=settings
  return {kind,key,seconds,count:items.length,shared,ok:!error,error}
 }
 function packet(remote=false){
  const {kind,key,seconds,items,shared}=settings
  if(remote&&custom(kind)&&!shared)return {kind:'theme',key:'theme',seconds,urls:[]}
  const prefix=remote?'/sl-idle/'+networkKey+'/':'sl-idle://asset/'+localKey+'/'
  return {kind,key,seconds,urls:items.map((_,i)=>prefix+i)}
 }
 function subscribe(cb){
  if(typeof cb!=='function')throw TypeError('Expected media listener')
  listeners.add(cb)
  return ()=>listeners.delete(cb)
 }
 function notify(){
  for(const cb of [...listeners])try{cb()}catch{}
 }
 function cut(test){
  for(const item of [...active])if(test(item))item.abort()
 }
 // Only stop the given peer. Local presentation and other paired sessions stay up.
 function revoke(owner){
  if(owner)cut(item=>item.owner===owner)
 }
 function install(next,replace){
  const revoked=next.shared!==settings.shared
  settings=next
  if(replace)localKey=nonce()
  if(replace||revoked)networkKey=nonce()
  if(replace||revoked)cut(item=>replace||!!item.owner)
  notify()
 }
 async function write(next,replace=false){
  const temp=file+'.'+nonce()+'.tmp'
  let created=false
  try{
   await io.mkdir(dir,{recursive:true})
   const old=await io.lstat(file).catch(err=>{if(err.code!=='ENOENT')throw err})
   if(old&&(!old.isFile()||old.isSymbolicLink()||old.nlink!==1))throw Error('Save')
   const dest=await io.open(temp,'wx',0o600)
   created=true
   try{
    await dest.writeFile(JSON.stringify({v:1,...next}),'utf8')
    await dest.sync()
   }finally{await dest.close()}
   await io.rename(temp,file)
  }catch{
   if(created)await io.unlink(temp).catch(()=>{})
   // A failed write must not leave an ongoing remote transfer enabled.
   if(settings.shared&&!next.shared)install({...settings,shared:false},false)
   return status('save')
  }
  install(next,replace)
  return status()
 }
 async function act(op,value,pick){
  if(op==='get')return status()
  if(busy)return status('busy')
  busy=true
  try{
   if(op==='seconds'){
    if(!intervals.has(value))return status('invalid')
    if(value===settings.seconds)return status()
    return await write({...settings,seconds:value})
   }
   if(op==='choose'){
    if(value!=='theme'&&!builtin.has(value))return status('invalid')
    return await write(standard(value,settings.seconds),true)
   }
   if(op==='share'){
    if(typeof value!=='boolean'||!custom(settings.kind))return status('invalid')
    if(value===settings.shared)return status()
    return await write({...settings,shared:value})
   }
   const rescan=op==='rescan'
   if(rescan?settings.kind!=='folder':op!=='pick'||!custom(value))return status('invalid')
   if(!rescan&&typeof pick!=='function')return status('unavailable')
   const kind=rescan?'folder':value
   const selected=rescan?settings.source:await pick(kind)
   if(!rescan&&selected==='')return status('cancelled')
   // Revoke the previous selection before a potentially long directory scan.
   // This also closes in-progress remote ranges if the new selection is bad.
   if(settings.shared){
    const off=await write({...settings,shared:false})
    if(!off.ok)return off
   }
   const source=full(selected)
   if(!source)return status('bad-file')
   const items=kind==='folder'?await album(source):[await probe(source,kind)]
   if(!items||items.length&&!items[0])return status('bad-file')
   if(!items.length)return status('empty')
   return await write({kind,key:'',source,items,seconds:settings.seconds,shared:false},true)
  }catch{return status('unavailable')}
  finally{busy=false}
 }
 const fail=(code,extra)=>({code,fields:{...headers,'Content-Length':0,...extra}})
 async function access(route,method,range,owner,signal,reply){
  const remote=!!owner
  if(!['GET','HEAD'].includes(method))return fail(405,{Allow:'GET, HEAD'})
  const match=(remote?remoteUrl:localUrl).exec(route)
  const current=remote?networkKey:localKey
  const {source,kind,items,shared}=settings
  if(!match||match[1]!==current||remote&&!shared||!custom(kind))return fail(404)
  const item=items[Number(match[2])]
  if(!item||signal?.aborted||reply?.destroyed)return fail(404)
  if(active.size>=16||[...active].filter(x=>x.owner===owner).length>=(remote?5:8))return fail(429,{'Retry-After':'1'})
  let closed=false,stream,fd
  const pending={owner,abort}
  function done(){
   active.delete(pending)
   signal?.removeEventListener('abort',abort)
   reply?.off('close',abort)
  }
  function abort(){
   if(closed)return
   closed=true
   if(stream&&!stream.destroyed)stream.destroy()
   if(reply&&!reply.destroyed&&!reply.writableEnded)reply.destroy()
   done()
  }
  active.add(pending)
  signal?.addEventListener('abort',abort,{once:true})
  reply?.once('close',abort)
  try{
   const filename=kind==='folder'?path.join(source,item.name):source
   const media=await asset(filename,kind,item.id)
   if(!media)return fail(404)
   fd=media.fd
   if(closed||signal?.aborted||current!==(remote?networkKey:localKey)||remote&&!settings.shared)return fail(404)
   const part=span(range,media.size)
   if(!part)return fail(416,{'Content-Range':'bytes */'+media.size})
   const [start,end]=part,code=range==null?200:206
   const fields={...headers,'Content-Type':media.mime,'Content-Length':end-start+1}
   if(code===206)fields['Content-Range']='bytes '+start+'-'+end+'/'+media.size
   if(method==='HEAD')return {code,fields}
   stream=fd.createReadStream({start,end,highWaterMark:chunk,autoClose:true})
   fd=null
   stream.once('close',done)
   stream.once('error',abort)
   return {code,fields,stream}
  }catch{return fail(404)}
  finally{
   if(fd)await fd.close().catch(()=>{})
   if(!stream)done()
  }
 }
 async function serve(req,res,owner){
  const site=req.headers?.['sec-fetch-site']
  const granted=owner&&typeof owner==='object'&&(!site||site==='same-origin')
  const {code,fields,stream}=granted?
   await access(req.url,req.method,req.headers?.range,owner,undefined,res):fail(404)
  if(res.destroyed||res.writableEnded||stream?.destroyed){stream?.destroy();return}
  res.writeHead(code,fields)
  if(stream)stream.pipe(res)
  else res.end()
 }
 async function local(request){
  const {code,fields,stream}=await access(request.url,request.method,request.headers?.get?.('range')??request.headers?.range,
   null,request.signal)
  // Explicit byte-based high water mark. The default Web Streams queuing
  // strategy would count chunks, potentially buffering an entire long film.
  return new Response(stream?Readable.toWeb(stream,{strategy:{highWaterMark:chunk*2,size:b=>b.byteLength}}):null,
   {status:code,headers:fields})
 }
 return {act,packet,subscribe,serve,local,revoke}
}
module.exports={open}
