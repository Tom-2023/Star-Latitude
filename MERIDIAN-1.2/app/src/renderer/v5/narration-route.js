// Flight narrator. Native Audio remains the clock when following the picture.
// A specified output receives a media-clock sample instead of streamed or duplicated audio.
;(function(root){
 'use strict'
 if(!root||root.SLNarration)return
 let seq=0
 const route=kind=>{
  const v=root.latitudePrefs?.[kind+'Output']
  if(v==='off')return 'off'
  if(root.mobileMode?.demo||/\/demo\.html$/.test(root.location?.pathname||''))return 'follow'
  return v==='computer'||v==='phone'?v:'follow'
 }
 const send=packet=>{
  try{(root.sendNarration||root.monitor?.narrate)?.(packet)}catch{}
 }
 class Cue extends EventTarget{
  constructor(){
   super()
   this.id=seq=seq>=0x7ffffffe?1:seq+1
   this.paused=true;this.readyState=4;this.volume=1;this.muted=false
   this.offset=0;this.start=0
  }
  get currentTime(){return this.offset+(this.paused?0:(performance.now()-this.start)/1000)}
  set currentTime(t){if(!Number.isFinite(t))return;this.offset=Math.max(0,t);this.start=performance.now();this.emit()}
  emit(){
   if(!this.paused&&this.src)send({op:'sync',id:this.id,name:this.src.split('/').pop(),
     gain:this.muted?0:Math.round(100*this.volume),ms:Math.max(0,Math.round(this.currentTime*1000))})
  }
  play(){
   if(this.paused){
    this.paused=false;this.start=performance.now()
    this.timer=root.setInterval(()=>this.emit(),530)
   }
   // Command tours unmute immediately after confirming the requested seek.
   return Promise.resolve().then(()=>this.emit())
  }
  pause(){
   if(this.paused)return
   this.offset=this.currentTime;this.paused=true;root.clearInterval(this.timer)
   send({op:'stop',id:this.id})
  }
  load(){}
  removeAttribute(k){if(k==='src'){this.pause();this.src=''}}
 }
 function track(kind){
  const output=route(kind),node=output==='follow'?new root.Audio():new Cue()
  node.slOutput=output
  return node
 }
 function sink({resolve,unlock=()=>{},audio=()=>new root.Audio()}){
  let player,last,blocked=false,timer,serial=0,starting=false
  function stop(){
   clearTimeout(timer);last=null;blocked=false;serial++;starting=false
   if(!player)return
   player.onloadedmetadata=null;player.pause();player.removeAttribute('src');player.load()
   player=null
  }
  function position(){
   if(!last||!player||player.readyState<1)return
   const now=(last.ms+Math.max(0,performance.now()-last.at))/1000
   if(Math.abs(player.currentTime-now)>.16&&!player.seeking)try{player.currentTime=now}catch{}
  }
  async function resume(){
   if(!last||!player||starting)return false
   blocked=false;position()
   const token=++serial
   starting=true
   try{
    await player.play()
    if(serial!==token)return false
    position();return true
   }catch(e){
    if(serial!==token)return false
    if(e.name==='NotAllowedError'){blocked=true;unlock()}
    return false
   }finally{if(serial===token)starting=false}
  }
  function receive(packet){
   if(!packet||packet.op==='stop'){stop();return}
   if(packet.op!=='sync'||typeof packet.name!=='string'||!/^[-a-z0-9]+\.mp3$/.test(packet.name)||
    !Number.isInteger(packet.ms)||packet.ms<0||packet.ms>900000||!Number.isInteger(packet.gain)||packet.gain<0||packet.gain>100)return
   const src=resolve(packet)
   if(!src)return
   if(!player||last.name!==packet.name||last.src!==src){
    stop();player=audio();player.preload='auto';player.onloadedmetadata=position;player.src=src
   }
   clearTimeout(timer);timer=setTimeout(stop,2850)
   last={name:packet.name,src,ms:packet.ms,at:performance.now()}
   player.volume=packet.gain/100
   position()
   if(!blocked&&!starting&&player.paused&&!player.ended)void resume()
  }
  return {receive,resume,stop,get blocked(){return blocked}}
 }
 root.SLNarration={track,route,sink}
})(typeof window!=='undefined'?window:null)
