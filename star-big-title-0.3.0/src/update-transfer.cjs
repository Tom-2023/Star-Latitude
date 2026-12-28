'use strict'
// Only signed manifests reach this module from the update manager. A partial
// file can save bandwidth; it can never authorize an installation.
const fs=require('node:fs'),p=fs.promises,path=require('node:path'),crypto=require('node:crypto')
const fail=reason=>{throw Object.assign(Error(reason),{reason})}
const fingerprint=()=>crypto.createHash('sha256')
const allowed=['auto','GitHub','CNB']
const transient=new Set(['offline','slow','absent','rate'])
async function plainFile(file){
 try{
  const s=await p.lstat(file)
  if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1)fail('folder')
  return s
 }catch(e){if(e.code!=='ENOENT')throw e}
}
async function partialAt(folder,expected){
 await p.mkdir(folder,{recursive:true,mode:0o700})
 const s=await p.lstat(folder)
 if(!s.isDirectory()||s.isSymbolicLink())fail('folder')
 const file=path.join(folder,expected+'.part')
 const st=await plainFile(file)
 const handle=await p.open(file,st?'r+':'wx+',0o600)
 try{
  const check=await handle.stat()
  if(check.nlink!==1||!check.isFile()||(st&&(st.dev!==check.dev||st.ino!==check.ino)))fail('folder')
  return {file,handle,size:check.size}
 }catch(e){await handle.close();throw e}
}
async function written(handle,block,offset){
 for(let pos=0;pos<block.length;){
  const r=await handle.write(block,pos,block.length-pos,offset+pos)
  if(!r.bytesWritten)fail('folder')
  pos+=r.bytesWritten
 }
}
async function transfer({m,destination,progress,signal,choice,defaultRoute,canMirror,request,folder,control={},limits={}}){
 if(!allowed.includes(choice)||!/^[0-9a-f]{64}$/.test(m.sha256)||!Number.isSafeInteger(m.bytes)||m.bytes<=0)fail('invalid')
 if(signal.aborted)fail('cancelled')
 if(await plainFile(destination))throw Object.assign(Error('EEXIST'),{code:'EEXIST'})
 const idleMs=limits.idleMs||12000,windowMs=limits.windowMs||15000,minRate=limits.minRate||131072
 const clock=limits.clock||Date.now
 const cache=folder?await partialAt(folder,m.sha256):null
 let handle=cache?.handle,total=cache?.size||0,hash=fingerprint(),checkpoint=total,wasResumed=total>0,owned=false
 let aborted,swap,lastReport=-1,lastTime=0,start=0,startAt=0,channel,finished=false,stale=false
 function report(cause='',force=false){
  const now=clock(),percent=Math.min(99,Math.floor(total*100/m.bytes))
  if(!force&&percent===lastReport&&now-lastTime<700)return
  if(!force&&lastReport>=0&&now-lastTime<135)return
  lastReport=percent;lastTime=now
  const speed=Math.max(0,Math.round((total-start)*1000/Math.max(200,now-startAt)))
  progress(finished?100:percent,channel!=='GitHub',channel,{received:total,bytes:m.bytes,speed,choice,resumed:wasResumed,cause})
 }
 function order(){
  if(choice!=='auto')return [choice]
  if(!canMirror())return ['GitHub']
  const list=['GitHub','CNB','GH-Proxy']
  if(list.includes(defaultRoute))list.unshift(...list.splice(list.indexOf(defaultRoute),1))
  return list
 }
 const route=next=>{
  if(!allowed.includes(next)||finished||signal.aborted||next===choice&&!swap)return false
  swap=next
  aborted?.abort()
  return true
 }
 control.route=route
 async function reset(){
  if(handle)await handle.truncate(0)
  total=checkpoint=0;hash=fingerprint();wasResumed=false
 }
 async function prefix(){
  if(!total)return
  if(total>m.bytes)return reset()
  const buf=Buffer.allocUnsafe(256*1024)
  for(let at=0;at<total;){
   if(signal.aborted)fail('cancelled')
   const {bytesRead}=await handle.read(buf,0,Math.min(buf.length,total-at),at)
   if(!bytesRead)return reset()
   hash.update(buf.subarray(0,bytesRead));at+=bytesRead
  }
  if(total===m.bytes&&hash.copy().digest('hex')!==m.sha256)await reset()
 }
 async function attempt(maySwitch,reason){
  let timer,lastCheck=total,lastTick=clock(),slow=false
  aborted=new AbortController()
  const network=AbortSignal.any([signal,aborted.signal])
  const arm=()=>{
   clearTimeout(timer)
   timer=setTimeout(()=>aborted.abort(),idleMs)
   timer.unref?.()
  }
  start=total;startAt=clock()
  report(reason,true)
  arm()
  let response,writing=false
  try{
   if(network.aborted||swap)fail('cancelled')
   response=await request(channel,network,total)
   if(network.aborted||swap)fail('offline')
   const r=response
   if(total&&r.status===416){
    await reset();fail('range')
   }
   if(r.status!==200&&r.status!==206||!r.body)fail(r.status===404?'absent':r.status===403||r.status===429?'rate':r.status>=500||r.status===408?'offline':'invalid')
   if(r.status===206){
    const range=r.headers.get('content-range')||''
    if(!total||range!=='bytes '+total+'-'+(m.bytes-1)+'/'+m.bytes)fail('invalid')
   }else if(total){
    await reset();start=lastCheck=0;report('restart',true)
   }
   const length=r.headers.get('content-length')
   if(length!==null&&length!==undefined&&(!/^\d+$/.test(length)||Number(length)>m.bytes-total))fail('invalid')
   const encoding=r.headers.get('content-encoding')
   if(encoding&&encoding.toLowerCase()!=='identity')fail('invalid')
   if(!handle){handle=await p.open(destination,'wx',0o600);owned=true}
   arm()
   try{
    for await(const block of r.body){
     if(network.aborted||swap)fail('offline')
     if(!block.byteLength)continue
     if(block.length+total>m.bytes)fail('invalid')
     writing=true
     await written(handle,block,total)
     hash.update(block);total+=block.length
     if(cache&&total-checkpoint>=8*1024*1024){await handle.datasync();checkpoint=total}
     report()
     writing=false
     arm()
     const now=clock()
     if(maySwitch&&now-lastTick>=windowMs){
      if((total-lastCheck)*1000<minRate*(now-lastTick)&&m.bytes-total>minRate*3){slow=true;aborted.abort();fail('slow')}
      lastCheck=total;lastTick=now
     }
    }
   }catch(e){if(writing||e.reason)throw e;fail('offline')}
   if(signal.aborted||swap)fail('cancelled')
   if(total!==m.bytes)fail('offline')
  }catch(e){
   try{await response?.body?.cancel()}catch{}
   if(!writing&&aborted.signal.aborted&&!swap&&!e.reason)fail(slow?'slow':'offline')
   throw e
  }finally{clearTimeout(timer);aborted=null}
 }
 try{
  await prefix()
  let waiting=order(),reason=wasResumed?'resume':'',retried=false
  channel=waiting[0]
  while(total<m.bytes){
   if(signal.aborted)fail('cancelled')
   if(swap){
    choice=swap;swap=null;defaultRoute=null;waiting=order();reason='switch';retried=false
   }
   channel=waiting.shift()
   if(!channel)fail('offline')
   if(channel!=='GitHub'&&choice==='auto'&&!canMirror())fail('offline')
   try{
    if(total)wasResumed=true
    await attempt(waiting.length>0,reason)
   }catch(e){
    if(signal.aborted)fail('cancelled')
    if(e.reason==='invalid')throw e
    if(!transient.has(e.reason)&&e.reason!=='range'&&!(swap&&e.reason==='cancelled'))throw e
    if(swap)continue
    if(e.reason==='range'){
     if(retried)fail('invalid')
     retried=true;waiting.unshift(channel)
    }else if(!waiting.length)throw e
    if(!cache)await reset()
    reason=e.reason
   }
  }
  if(signal.aborted)fail('cancelled')
  control.route=null
  if(total!==m.bytes||hash.digest('hex')!==m.sha256)fail('invalid')
  await handle.sync()
  await handle.close();handle=null
  if(cache){
   if((await plainFile(cache.file))?.size!==m.bytes)fail('invalid')
   await p.copyFile(cache.file,destination,fs.constants.COPYFILE_EXCL)
   owned=true
   if(signal.aborted)fail('cancelled')
   await p.unlink(cache.file).catch(()=>{})
  }
  finished=true
  report('',true)
 }catch(e){
  stale=e.reason==='invalid'
  throw e
 }finally{
  control.route=null
  if(handle)await handle.close().catch(()=>{})
  if(owned&&!finished)await p.unlink(destination).catch(()=>{})
  if(cache&&stale)await p.unlink(cache.file).catch(()=>{})
 }
}
module.exports={transfer}
