// SPDX-License-Identifier: LicenseRef-MITNC-1.0
'use strict'
// A browser microphone belongs exclusively to one verified, foreground WSS
// dashboard. No secondary port, QR secret, raw media URL or persistence.
const safe=(fn,...args)=>{try{return fn?.(...args)}catch{}}
module.exports=function browserMicrophone(native,read,clock){
 let stream=null
 const watchers=new Set()
 function candidate(){
  const h=safe(read)
  if(!h?.active||!h.peer||!h.secureOrigin||!h.session?.browser||
    h.session.origin!==h.secureOrigin||h.state().demo||h.state().unit!=='phone'||!h.local(h.peerIp))return {}
  if(!/^[0-9a-f]{64}$/.test(h.session.verified))return {h,reason:'identity'}
  if(h.permitted()!==true)return {h,reason:'touch'}
  return {h}
 }
 function status(){
  const {h,reason}=candidate()
  if(!h&&!stream)return native.status()
  const s=h&&stream?.host===h&&h.peer===stream.peer&&h.session===stream.session?stream:null
  return {native:'web',available:!!h&&!reason,phase:s?.phase||'off',auto:!!s,bound:!!s?.bound,
    level:s?.level||0,testOnly:!!s?.testOnly,reason:reason||(s?'':'await-phone'),until:s?.expires||0,
    modules:null,paused:false}
 }
 const publish=cb=>{
  const value=status()
  safe(cb,value)
  for(const fn of watchers)safe(fn,value)
 }
 function watch(fn){
  if(typeof fn!=='function')return ()=>{}
  const cancel=native.watch(fn)
  watchers.add(fn)
  return ()=>{cancel();watchers.delete(fn)}
 }
 function stop(s){
  if(!s||s!==stream)return
  stream=null
  clearInterval(s.timer)
  s.peer.off('close',s.leave)
  if(s.host.peer===s.peer&&s.host.active)s.host.send('web-mic',{mode:'stop'})
  s.half=null;s.onPcm=s.authorized=null
  publish(s.onState)
  s.onState=null
 }
 function valid(s){
  if(!s||stream!==s)return false
  const {h,reason}=candidate(),now=clock()
  if(!h||h!==s.host||h.session!==s.session||h.peer!==s.peer||s.verified!==h.session.verified||
     reason||s.bound&&safe(s.authorized)!==true||now>=s.expires||now<s.since-2000||
     s.ack&&now>s.ack||!s.ack&&s.phase!=='ready'&&now-s.last>2000){
   stop(s);return false
  }
  return true
 }
 function offer(host){
  if(stream?.host===host)valid(stream)
  const {h,reason}=candidate()
  if(!h||h!==host)return
  h.send('web-mic',{mode:'offer',allowed:!reason});publish()
 }
 function select(s,mode){
  if(!valid(s)||mode!=='ready'&&(!s.bound||mode==='streaming'&&s.testOnly))return false
  if(s.mode===mode)return true
  s.seq++;s.ack=clock()+4500;s.mode=mode;s.half=null;s.phase='ready';s.level=0
  s.host.send('web-mic',{mode,seq:s.seq})
  return true
 }
 function browser(h,peer,frame){
  const s=stream
  if(typeof frame==='string'&&frame==='web-mic:start'){
   const allowed=candidate()
   if(h!==allowed.h||allowed.reason||h.peer!==peer||s||native.status().phase!=='off'){
    if(h.peer===peer)h.send('web-mic',{mode:'stop'})
    return
   }
   const now=clock()
   const unit=stream={host:h,peer,session:h.session,verified:h.session.verified,since:now,
    expires:now+7200000,seq:0,phase:'starting',bound:false}
   unit.leave=()=>stop(unit)
   peer.once('close',unit.leave)
   unit.timer=setInterval(()=>valid(unit),350);unit.timer.unref()
   select(unit,'ready')
   unit.phase='starting';publish()
   return
  }
  if(s?.host!==h||s.peer!==peer||!valid(s))return
  if(frame==='web-mic:stop')return stop(s)
  if(!Buffer.isBuffer(frame)||frame.length<5||frame.readUInt32BE(1)!==s.seq)return
  const kind=frame[0],now=clock()
  if(s.ack){
   if(kind!==0||frame.length!==5)return
   s.ack=0;s.last=s.creditTime=now;s.phase=s.mode;s.credit=8
   publish(s.onState);return
  }
  // 20 ms mono buffers, joined to the existing recognizer's 40 ms input.
  // Test mode accepts a level only. Neither branch retains or queues speech.
  if(!s.bound||s.phase==='ready')return
  const pcm=s.phase==='streaming'&&!s.testOnly
  if(pcm?kind!==1||frame.length!==645:kind!==2||frame.length!==7)return stop(s)
  s.credit=Math.min(10,s.credit+Math.max(0,now-s.creditTime)/(pcm?19:90))
  if(s.credit<1)return stop(s)
  s.credit--;s.creditTime=s.last=now
  if(!pcm){s.level=Math.min(1,frame.readUInt16BE(5)/32767);publish(s.onState);return}
  if(!s.half){s.half=Buffer.from(frame.subarray(5));return}
  const chunk=Buffer.concat([s.half,frame.subarray(5)])
  s.half=null
  try{s.onPcm(chunk)}catch{stop(s)}
 }
 function open(opts){
  if(!candidate().h&&!stream)return native.open(opts)
  const s=stream
  if(opts?.legacy||!valid(s)||s.phase!=='ready'||s.ack||s.bound||
    safe(opts?.authorized)!==true||(!opts.test&&typeof opts.onPcm!=='function'))return {...status(),reason:'unauthorized'}
  s.bound=true;s.testOnly=opts.test===true
  s.authorized=opts.authorized;s.onState=opts.onState;s.onPcm=s.testOnly?null:opts.onPcm
  publish()
  return status()
 }
 function close(hard=false){
  const s=stream
  if(!s)return native.close(hard)
  if(hard===true)stop(s)
  else{
   s.onPcm=s.authorized=s.onState=null;s.bound=s.testOnly=false
   if(select(s,'ready'))publish()
  }
  return status()
 }
 function listen(on){
  const s=stream
  return !s?native.listen(on):!!(typeof on==='boolean'&&!s.testOnly&&s.mode!=='test'&&select(s,on?'streaming':'ready'))
 }
 function test(on){
  const s=stream
  return !s?native.test(on):!!(typeof on==='boolean'&&s.mode!=='streaming'&&select(s,on?'test':'ready'))
 }
 return Object.freeze({...native,offer,browser,status,watch,listen,open,close,test})
}
