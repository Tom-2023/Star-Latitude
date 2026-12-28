'use strict'
// Main process only. No PowerShell, user-supplied URLs, archive paths or destinations.
// The legacy import only reads the six known files and never starts a download.
const fs = require('node:fs/promises')
const path = require('node:path').win32
const {modelRoot,plain,systemDirectory}=require('./voice-wake-path.cjs')
const {createHash} = require('node:crypto')
const {spawn} = require('node:child_process')
const {setTimeout: wait} = require('node:timers/promises')
const bundle = 'sherpa-onnx-kws-zipformer-zh-en-3M-2025-12-20'
// Names below are in the verified input's byte order, not lexicographic order.
// Standard output is split using fixed lengths. Unexpected data fails verification.
const model = {
 url:'https://github.com/k2-fsa/sherpa-onnx/releases/download/kws-models/'+bundle+'.tar.bz2',
 prefix:bundle+'/', bytes:32885699, sha:'68447F4FBC67E70EEE3A93961F36E81E98F47AEF73CE7E7CA00885C6CD3616A6',
 entries:[
  ['decoder-epoch-13-avg-2-chunk-8-left-64.onnx',759829,'63A22DD60F40FFF082AC3E09AFA507F6787DA36DF76DED2FBE145FA233E22C21'],
  ['encoder-epoch-13-avg-2-chunk-8-left-64.int8.onnx',4600657,'2CA84D6BFE73E1EA3C9C49F600F7CAD1C9DDD423C53C906B8BFE802444DD78D5'],
  ['joiner-epoch-13-avg-2-chunk-8-left-64.int8.onnx',86629,'190D4067B4CC20B72A42A1916E69D92052000FB7051A427EBB1BC72A69207DC1'],
  ['tokens.txt',1928,'2D3F32311F9B692B964DA3C90E830258D3E78E013CB0C992DBFB15CD5A1A71B0']
 ]
}
const runtime = {
 url:'https://files.pythonhosted.org/packages/17/1c/c257f40d17c228c627961f7d65fbb2aa4397c7393cb6779b99eeb32f9947/sherpa_onnx_core-2.0.4-py3-none-win_amd64.whl',
 prefix:'sherpa_onnx/lib/', bytes:18346926, sha:'C4AE7A06BEDC35B52F1278C2DBDDD5D33758AE0573A11357BCF87577C8502574',
 entries:[
  ['onnxruntime.dll',17799168,'7F66F939A881BAF4F46A2216496798EDF4A1429878B646D12674AA62F27D8A25'],
  ['sherpa-onnx-c-api.dll',5864960,'ED3560D8ABD22766F97C873C00E51701FA92BE2A2B9A20646E21A8CDE681FB6A']
 ]
}
const entries = model.entries.concat(runtime.entries)
const wakeFileSizes=Object.freeze(Object.fromEntries(entries.map(([name,size])=>[name,size])))
const digest = buf => createHash('sha256').update(buf).digest('hex').toUpperCase()
function requireThat(ok,reason='integrity'){if(!ok)throw new Error(reason)}
function cleanPath(p){
 requireThat(typeof p==='string'&&/^[a-z]:\\/i.test(p)&&p.length<248&&p===path.normalize(p),'path')
 for(const name of p.slice(3).split('\\')){
  requireThat(name&&!/[<>:"/\\|?*\x00-\x1F]|[ .]$/.test(name)&&!/^(?:CON|NUL|AUX|PRN|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(name),'path')
 }
}
async function checkedDirectory(dir){
 cleanPath(dir)
 plain(dir)
 const s=await fs.lstat(dir)
 requireThat(s.isDirectory()&&!s.isSymbolicLink()&&(await fs.realpath(dir)).toLowerCase()===dir.toLowerCase(),'path')
}
async function rootDirectory(dir){
 cleanPath(dir)
 let parent=dir.slice(0,3)
 for(const part of dir.slice(3).split('\\')){
  parent=path.join(parent,part)
  await checkedDirectory(parent)
 }
}
async function modelFiles(dir,keep=false){
 await rootDirectory(dir)
 const listing=await fs.readdir(dir)
 requireThat(listing.length===entries.length)
 const files=[]
 for(const [name,size,hash] of entries){
  requireThat(listing.includes(name))
  const file=path.join(dir,name)
  cleanPath(file)
  plain(file)
  const s=await fs.lstat(file,{bigint:true})
  requireThat(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1n&&s.size===BigInt(size))
  const handle=await fs.open(file,'r')
  try{
   const opened=await handle.stat({bigint:true})
   requireThat(opened.isFile()&&opened.dev===s.dev&&opened.ino===s.ino&&opened.nlink===1n&&opened.size===s.size)
   // Use a bounded read. Never reopen a path between verification and import.
   const content=Buffer.allocUnsafe(size)
   let pos=0
   while(pos<size){
    const {bytesRead}=await handle.read(content,pos,size-pos,pos)
    requireThat(bytesRead>0)
    pos+=bytesRead
   }
   requireThat(digest(content)===hash)
   if(keep)files.push([name,content])
  }finally{await handle.close()}
 }
 return files
}
async function verifyFolder(dir){await modelFiles(dir)}
async function absent(dir){
 try{await fs.lstat(dir);return false}catch(e){if(e.code==='ENOENT')return true;throw e}
}
// Follow the same Windows proxy settings as the updater. The dedicated
// non-persistent session never uses the user's login or sends microphone data.
function transport(attempt){
 if(process.type!=='browser'||!process.versions?.electron||attempt>0)return fetch
 const {net,session}=require('electron')
 return require('./update-feed.cjs').systemFetch(net,session.fromPartition('sl-wake-model'))
}
async function request(archive,signal,attempt){
 const receive=transport(attempt)
 const options={method:'GET',redirect:'manual',credentials:'omit',referrerPolicy:'no-referrer',
  cache:'no-store',signal,headers:{'accept-encoding':'identity','accept':'application/octet-stream'}}
 let res=await receive(archive.url,options)
 try{
  if(archive===model&&[301,302,303,307,308].includes(res.status)){
   const u=new URL(res.headers.get('location'))
   requireThat(u.origin==='https://release-assets.githubusercontent.com'&&!u.username&&!u.password&&!u.hash&&
    /^\/github-production-release-asset\/\d+\/[a-zA-Z0-9_-]+$/.test(u.pathname),'redirect')
   await res.body?.cancel()
   res=await receive(u.href,options)
  }
  requireThat(res.status===200&&!res.redirected&&res.body,'http-'+res.status)
  const n=res.headers.get('content-length')
  if(n!==null)requireThat(n===String(archive.bytes))
  const data=Buffer.alloc(archive.bytes)
  let used=0
  for await(const part of res.body){
   signal.throwIfAborted()
   requireThat(used+part.length<=data.length)
   data.set(part,used)
   used+=part.length
  }
  requireThat(used===data.length&&digest(data)===archive.sha)
  return data
 }finally{if(res?.body&&!res.body.locked)try{await res.body.cancel()}catch{}}
}
async function verifiedArchive(archive,signal){
 for(let index=0;index<2;index++){
  signal.throwIfAborted()
  const attempt=AbortSignal.any([signal,AbortSignal.timeout(75000)])
  try{return await request(archive,attempt,index)}catch(e){
   signal.throwIfAborted()
   const transient=attempt.aborted||/^net::ERR_(?:CONNECTION_|TIMED_OUT|NAME_NOT_RESOLVED|NETWORK_CHANGED|INTERNET_DISCONNECTED|PROXY_CONNECTION_FAILED)/.test(e.message)||/^http-(?:408|429|500|502|503|504)$/.test(e.message)||
    ['ETIMEDOUT','ECONNRESET','EAI_AGAIN','UND_ERR_SOCKET','UND_ERR_CONNECT_TIMEOUT'].includes(e.cause?.code||e.code)
   if(index||!transient)throw e
   await wait(450,undefined,{signal})
  }
 }
}
// The pinned wheel is a ZIP with fixed local headers (no ZIP64, data descriptors or encryption).
// Windows libarchive can skip the first DLL when a ZIP is read from a non-seekable pipe.
// zlib reads only these two exact members; no path is taken from the archive for disk writes.
async function unpackRuntime(bytes,signal){
 const inflate=require('node:util').promisify(require('node:zlib').inflateRaw)
 const members=[]
 let pos=0
 while(pos+30<=bytes.length&&bytes.readUInt32LE(pos)===0x04034b50){
  signal.throwIfAborted()
  const nameLen=bytes.readUInt16LE(pos+26),extraLen=bytes.readUInt16LE(pos+28)
  const packed=bytes.readUInt32LE(pos+18),start=pos+30+nameLen+extraLen,end=start+packed
  requireThat(bytes.readUInt16LE(pos+6)===0&&end<=bytes.length&&packed>0)
  const key=bytes.toString('utf8',pos+30,pos+30+nameLen)
  const entry=runtime.entries.find(([name])=>runtime.prefix+name===key)
  if(entry){
   const [name,size,sha]=entry
   requireThat(!members.some(([found])=>found===name)&&bytes.readUInt16LE(pos+8)===8&&bytes.readUInt32LE(pos+22)===size)
   const data=await inflate(bytes.subarray(start,end),{maxOutputLength:size})
   requireThat(data.length===size&&digest(data)===sha)
   members.push([name,data])
  }
  pos=end
 }
 requireThat(members.length===runtime.entries.length)
 return members
}
async function decode(tar,archive,bytes,signal){
 // Do not extract to disk. No archive-provided path or link can be created.
 requireThat(digest(bytes)===archive.sha)
 signal.throwIfAborted()
 if(archive===runtime)return unpackRuntime(bytes,signal)
 const args=['-xOf','-','--',...archive.entries.map(([name])=>archive.prefix+name)]
 const out=Buffer.alloc(archive.entries.reduce((sum,e)=>sum+e[1],0))
 const task=spawn(tar,args,{windowsHide:true,shell:false,cwd:path.dirname(tar),stdio:['pipe','pipe','ignore'],
  env:{SystemRoot:path.dirname(path.dirname(tar)),PATH:path.dirname(tar)},signal,timeout:30000})
 let offset=0,failed=false
 const ended=new Promise(resolve=>{
  task.on('error',()=>{failed=true})
  task.stdin.on('error',()=>{failed=true})
  task.stdout.on('error',()=>{failed=true})
  task.stdout.on('data',part=>{
   if(part.length+offset>out.length){failed=true;task.kill();return}
   out.set(part,offset);offset+=part.length
  })
  task.once('close',code=>resolve(code))
 })
 task.stdin.end(bytes)
 const code=await ended
 signal.throwIfAborted()
 requireThat(!failed&&code===0&&offset===out.length,'extract')
 offset=0
 return archive.entries.map(([name,size,sha])=>{
  const part=out.subarray(offset,offset+size)
  requireThat(digest(part)===sha)
  offset+=size
  return [name,part]
 })
}
async function prepare(root){
 cleanPath(path.join(root,'.wake-stage-123456',model.entries[1][0]))
 // Only create our three fixed subdirectories, one at a time. Never create
 // or traverse a missing or redirected Windows profile directory.
 const base=path.dirname(path.dirname(path.dirname(root)))
 await rootDirectory(base)
 for(const child of [path.dirname(path.dirname(root)),path.dirname(root),root]){
  if(await absent(child))try{await fs.mkdir(child,{mode:0o700})}catch(e){if(e.code!=='EEXIST')throw e}
  await checkedDirectory(child)
 }
}
async function* download(signal){
 const bin=systemDirectory()
 await rootDirectory(bin)
 const tar=path.join(bin,'tar.exe'),st=await fs.lstat(tar)
 plain(tar)
 requireThat(st.isFile()&&!st.isSymbolicLink(),'extract')
 for(const archive of [model,runtime]){
  const data=await verifiedArchive(archive,signal)
  yield* await decode(tar,archive,data,signal)
 }
}
async function install(signal,legacy){
 const root=modelRoot(),target=path.join(root,'wake-kws')
 let src
 if(legacy!==undefined){
  cleanPath(legacy)
  requireThat(/\\resources\\wake-kws$/i.test(legacy)&&legacy.toLowerCase()!==target.toLowerCase(),'path')
  src=await modelFiles(legacy,true)
 }
 signal.throwIfAborted()
 await prepare(root)
 if(!await absent(target)){await verifyFolder(target);return true}
 const stage=await fs.mkdtemp(path.join(root,'.wake-stage-')),written=[]
 try{
  await checkedDirectory(stage)
  for await(const [name,content] of src||download(signal)){
    signal.throwIfAborted()
    await rootDirectory(stage)
    const file=path.join(stage,name)
    const handle=await fs.open(file,'wx',0o600)
    written.push(file)
    try{await handle.writeFile(content)}finally{await handle.close()}
  }
  await rootDirectory(root)
  await verifyFolder(stage)
  requireThat(await absent(target),'occupied')
  signal.throwIfAborted()
  await fs.rename(stage,target)
  return true
 }catch(e){
  // Never recurse through a redirected staging directory. Never touch the destination.
  try{
   await rootDirectory(stage)
   for(const f of written)await fs.unlink(f).catch(()=>{})
   await fs.rmdir(stage)
  }catch{}
  throw e
 }
}
let running=false
async function installWakeModel({confirmed,signal}={}){
 if(confirmed!==true||running||process.platform!=='win32'||process.arch!=='x64'||!process.resourcesPath||signal?.aborted)return false
 running=true
 try{
  const limit=AbortSignal.timeout(375000)
  return await install(signal?AbortSignal.any([signal,limit]):limit)
 }catch{return false}
 finally{running=false}
}
async function migrateWakeModel(legacyDir){
 // A missing argument must never fall through into the download path.
 if(typeof legacyDir!=='string'||!legacyDir||running||process.platform!=='win32'||process.arch!=='x64'||!process.resourcesPath)return false
 running=true
 try{return await install(AbortSignal.timeout(30000),legacyDir)}
 catch{return false}
 finally{running=false}
}
module.exports={installWakeModel,verifyFolder,migrateWakeModel,wakeFileSizes}
