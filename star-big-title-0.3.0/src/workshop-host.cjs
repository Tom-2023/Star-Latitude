'use strict'
// Native boundary for Workshop. Files always come from a user-facing dialog;
// the renderer never supplies a filesystem path, account, or raw alert to install.
const fs=require('node:fs/promises')
const {constants}=require('node:fs')
const path=require('node:path')
const https=require('node:https')
const {randomBytes}=require('node:crypto')
const {TextDecoder}=require('node:util')
const {validate,scenes,sponsor}=require('./workshop-format.cjs')
const {create:library}=require('./workshop-library.cjs')
const MAX_FILE=3*1024*1024
const MAX_REPLY=128*1024
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x))
const same=(a,b)=>a===b||Boolean(a&&b&&a.dev===b.dev&&a.ino===b.ino&&a.size===b.size&&a.mtimeMs===b.mtimeMs)
const failure=code=>({error:code})
const cancelled=()=>({ok:false,canceled:true})
const readable=()=>new TextDecoder('utf-8',{fatal:true})
const allowed=new Set(['list','get','save','remove','flag','connect','disconnect','browse','fetch','publish','unpublish','like'])
const messages=new Set(['storage','auth','offline','id','format','https','connection','duplicate','forbidden','missing','rate','busy','size','timeout','network','quota','readonly','manual','changed','operation'])
function workOf(v){
 try{return validate(v)}catch{return null}
}
function pathAllowed(file,read){
 if(typeof file!=='string'||!path.isAbsolute(file)||/^[\\/]{2}|[\u0000-\u001f]/.test(file))return false
 if(process.platform==='win32'&&(!/^[a-z]:[\\/]/i.test(file)||file.slice(2).includes(':')))return false
 return (read?['.slwork','.json']:['.slwork']).includes(path.extname(file).toLowerCase())
}
async function safeFile(file,mayNotExist=false){
 const parent=path.dirname(file),folder=await fs.lstat(parent)
 if(!folder.isDirectory()||folder.isSymbolicLink())throw Error('folder')
 let entry
 try{entry=await fs.lstat(file)}
 catch(e){if(e.code==='ENOENT'&&mayNotExist)return null;throw e}
 if(!entry.isFile()||entry.isSymbolicLink()||entry.nlink!==1||entry.size>MAX_FILE)throw Error('file')
 return entry
}
async function openWork(file){
 if(!pathAllowed(file,true))return failure('file')
 const original=await safeFile(file)
 let handle
 try{
  handle=await fs.open(file,constants.O_RDONLY|(constants.O_NOFOLLOW||0))
  if(!same(original,await handle.stat()))return failure('file')
  const buf=Buffer.alloc(original.size+1)
  let size=0
  while(size<buf.length){
   const result=await handle.read(buf,size,buf.length-size,size)
   if(!result.bytesRead)break
   size+=result.bytesRead
  }
  if(size!==original.size||!same(original,await handle.stat()))return failure('file')
  try{
   const work=workOf(JSON.parse(readable().decode(buf.subarray(0,size))))
   return work?{work}:failure('format')
  }catch{return failure('format')}
 }finally{await handle?.close()}
}
async function saveWork(file,work,isClosed){
 if(!pathAllowed(file,false))return failure('file')
 const previous=await safeFile(file,true)
 const folder=path.dirname(file),home=await fs.realpath(folder)
 const temp=path.join(folder,'.star-work-'+randomBytes(16).toString('hex')+'.tmp')
 const data=JSON.stringify(work,null,2)+'\n'
 if(Buffer.byteLength(data)>MAX_FILE)return failure('size')
 let handle,created=false
 try{
  handle=await fs.open(temp,'wx',0o600);created=true
  await handle.writeFile(data);await handle.sync()
  const prepared=await handle.stat();await handle.close();handle=null
  if(!same(prepared,await safeFile(temp))||!same(previous,await safeFile(file,true))||await fs.realpath(folder)!==home)return failure('changed')
  if(isClosed())return cancelled()
  await fs.rename(temp,file);created=false
  return {ok:true}
 }finally{
  if(handle)await handle.close().catch(()=>{})
  if(created&&await fs.realpath(folder).catch(()=>null)===home)await fs.unlink(temp).catch(()=>{})
 }
}
function makeQR(QRCode,value){
 try{
  const normalized=sponsor(value),code=new QRCode(-1,0)
  code.addData(normalized);code.make()
  const m=code.modules
  if(!Array.isArray(m)||m.length<21||m.length>177||m.some(row=>!Array.isArray(row)||row.length!==m.length))return failure('sponsor')
  // 4-module quiet zone and an integer number of display pixels per module.
  const width=m.length+8,side=width*6
  let pathData=''
  for(let y=0;y<m.length;y++)for(let x=0;x<m.length;x++){
   if(!m[y][x])continue
   const start=x
   while(x+1<m.length&&m[y][x+1])x++
   const n=x+1-start
   pathData+='M'+(4+start)+' '+(4+y)+'h'+n+'v1h-'+n+'Z'
  }
  const image='<svg xmlns="http://www.w3.org/2000/svg" width="'+side+'" height="'+side+'" viewBox="0 0 '+width+' '+width+'" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="'+pathData+'"/></svg>'
  return {svg:'data:image/svg+xml;base64,'+Buffer.from(image).toString('base64')}
 }catch{return failure('sponsor')}
}
// The only AI input from the project is this fixed, public scene vocabulary.
// Never append a draft, account, telemetry, local files, filenames or saved settings.
const instructions=[
 'Write a short original bilingual spaceflight briefing. Return only a JSON object with one key, "scenes".',
 'Use 1 to 16 objects. Every object must have exactly asset, seconds, zh and en. No markup, control characters or angle brackets.',
 'asset must be one of system (planet and course), arrival (landing coordinates), squad (team), target (contact), station (mission area), return (extraction).',
 'seconds must be a number between 2 and 15. Total must not exceed 120 seconds.',
 'zh is a single conversational Chinese caption of at most 42 characters. en is its English equivalent of at most 110 characters.'
].join(' ')
function aiRequest(input,pool){
 const {url,token,model,prompt}=input
 if(input.confirmed!==true)return failure('confirm')
 if(typeof url!=='string'||url.length>500||!/^https:\/\/[^?#\\\s]+\/chat\/completions\/?$/i.test(url)||
    typeof token!=='string'||!/^[!-~]{1,4096}$/.test(token)||typeof model!=='string'||!/^[a-zA-Z0-9_.:@/+-]{1,128}$/.test(model)||
    typeof prompt!=='string'||!prompt.trim()||prompt.length>1200||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(prompt))return failure('ai')
 let dest
 try{dest=new URL(url)}catch{return failure('ai')}
 if(dest.protocol!=='https:'||dest.username||dest.password||!dest.hostname||dest.search||dest.hash||!dest.pathname.endsWith('/chat/completions')&&!dest.pathname.endsWith('/chat/completions/'))return failure('ai')
 if(pool.size)return failure('busy')
 const payload=Buffer.from(JSON.stringify({model,messages:[{role:'system',content:instructions},{role:'user',content:prompt}]}))
 return new Promise(resolve=>{
  let req,done=false
  function complete(result){
   if(done)return
   done=true;pool.delete(cancel);clearTimeout(timeout)
   if(result.error||result.canceled)req?.destroy()
   resolve(result)
  }
  const cancel=()=>complete(cancelled()),timeout=setTimeout(()=>complete(failure('timeout')),30000)
  pool.add(cancel)
  try{
   req=https.request(dest,{method:'POST',agent:false,rejectUnauthorized:true,maxHeaderSize:16384,headers:{
    Authorization:'Bearer '+token,Accept:'application/json','Accept-Encoding':'identity','Content-Type':'application/json','Content-Length':String(payload.length)
   }},res=>{
    const code=res.statusCode
    if(code!==200)return complete(failure(code===429?'rate':code===401||code===403?'aiAuth':'aiReply'))
    if(!/^application\/json(?:\s*;|$)/i.test(res.headers['content-type']||'')||
       res.headers['content-encoding']&&res.headers['content-encoding']!=='identity')return complete(failure('aiReply'))
    if(Number(res.headers['content-length']||0)>MAX_REPLY)return complete(failure('size'))
    const chunks=[];let size=0
    res.on('data',chunk=>{
     if(done)return
     size+=chunk.length
     if(size>MAX_REPLY)return complete(failure('size'))
     chunks.push(chunk)
    })
    res.on('aborted',()=>complete(failure('network')))
    res.on('error',()=>complete(failure('network')))
    res.on('end',()=>{
     if(done)return
     if(!res.complete)return complete(failure('network'))
     try{
      const reply=JSON.parse(readable().decode(Buffer.concat(chunks))).choices?.[0]?.message?.content
      if(typeof reply!=='string')return complete(failure('aiReply'))
      const fenced=reply.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
      const result=JSON.parse(fenced?fenced[1]:reply)
      if(!Array.isArray(result)&&(!object(result)||Object.keys(result).length!==1))return complete(failure('aiReply'))
      complete({scenes:scenes(Array.isArray(result)?result:result.scenes)})
     }catch{complete(failure('aiReply'))}
    })
   })
   req.on('error',()=>complete(failure('network')))
   req.end(payload)
  }catch{complete(failure('network'))}
 })
}
function create({dir,win,dialog,QRCode,applySound}={}){
 const store=library({dir,validate}),pending=new Set()
 let closed=false,choosing=false,installing=false
 async function choose(op,args){
  if(choosing)return failure('busy')
  const target=typeof win==='function'?win():win
  if(!target||target.isDestroyed?.())return failure('window')
  choosing=true
  try{
   if(op==='import'){
    const result=await dialog.showOpenDialog(target,{
     title:'导入星纬作品  /  Import a workshop file',
     properties:['openFile','dontAddToRecent'],filters:[{name:'Star Latitude',extensions:['slwork','json']}]
    })
    if(closed||target.isDestroyed?.()||result?.canceled)return cancelled()
    if(result?.filePaths?.length!==1)return failure('file')
    const opened=await openWork(result.filePaths[0])
    return closed?cancelled():opened
   }
   const work=workOf(args.work)
   if(!work)return failure('format')
   const title=Array.from(work.title.replace(/[\/\\"|:*?]/g,'-')).slice(0,50).join('')
   const result=await dialog.showSaveDialog(target,{
    title:'导出星纬作品  /  Export a workshop file',
    properties:['showOverwriteConfirmation','dontAddToRecent'],filters:[{name:'Star Latitude',extensions:['slwork']}],
    defaultPath:'StarLatitude-'+title+'.slwork'
   })
   if(closed||target.isDestroyed?.()||result?.canceled)return cancelled()
   if(!result?.filePath)return failure('file')
   return await saveWork(result.filePath,work,()=>closed||target.isDestroyed?.())
  }catch{return failure('file')}
  finally{choosing=false}
 }
 async function install(args){
  if(installing)return failure('busy')
  if(typeof applySound!=='function'||Object.keys(args).length!==1||typeof args.id!=='string')return failure('audio')
  installing=true
  try{
   const {work}=await store.call('get',{id:args.id})
   const saved=workOf(work)
   if(!saved||saved.kind!=='sound'||saved.audio?.pcm==null)return failure('audio')
   if(closed)return cancelled()
   return await applySound(saved.audio.alert,saved.audio.pcm)===true?{ok:true}:failure('apply')
  }catch{return failure('apply')}
  finally{installing=false}
 }
 async function call(op,args={}){
  if(closed||typeof op!=='string'||!object(args))return failure('operation')
  try{
   if(op==='import'||op==='export')return await choose(op,args)
   if(op==='qr')return makeQR(QRCode,args.url)
   if(op==='applySound')return await install(args)
   if(op==='ai')return await aiRequest(args,pending)
   if(allowed.has(op)){
    try{return await store.call(op,args)}
    catch(e){return failure(messages.has(e?.message)?e.message:'operation')}
   }
   return failure('operation')
  }catch{return failure('operation')}
 }
 return {call,enabled:()=>closed?Object.freeze([]):store.enabled(),close(){
  closed=true;for(const cancel of pending)cancel()
  store.close()
 }}
}
module.exports={create}
