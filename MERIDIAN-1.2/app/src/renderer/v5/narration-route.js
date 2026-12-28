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
 // Keep the original mix separate from the output trim. The relay always carries
 // the dry gain, so a phone receiving a tour never applies the slider twice.
 const percent=v=>Number.isInteger(v)&&v>=0&&v<=100?v/100:1
 const localLevels=new WeakMap(),playing=new Set(),graphs=new WeakMap(),mutedByTrim=new WeakSet()
 let master=percent(root.latitudePrefs?.speechVolume),context,resuming=false
 function wake(){
  if(!context||context.state==='closed'||context.state==='running'){
   root.removeEventListener?.('pointerup',wake,true)
   return
  }
  if(resuming)return
  root.addEventListener?.('pointerup',wake,true)
  resuming=true
  try{
   Promise.resolve(context.resume()).then(()=>{
    if(context.state==='running')root.removeEventListener?.('pointerup',wake,true)
   }).catch(()=>{}).finally(()=>{resuming=false})
  }catch{resuming=false}
 }
 function release(node){
  const graph=graphs.get(node)
  if(!graph)return
  graph.input.disconnect()
  graph.gain.disconnect()
  graphs.delete(node)
 }
 function output(node,target){
  let graph=graphs.get(node)
  if(!graph){
   // Some receivers expose a read-only element volume. Keep their mute
   // state if another part of the program was already muting this element.
   if(target>0&&mutedByTrim.delete(node))node.muted=false
   try{
    if(Math.abs(node.volume-target)<.00001)return
    node.volume=target
    if(Math.abs(node.volume-target)<.00001)return
   }catch{}
   try{
    const Ctx=root.AudioContext||root.webkitAudioContext
    if(!context||context.state==='closed')context=new Ctx()
    const gain=context.createGain()
    gain.gain.value=target
    const input=context.createMediaElementSource(node)
    try{node.volume=1}catch{}
    input.connect(gain)
    gain.connect(context.destination)
    graph={input,gain}
    graphs.set(node,graph)
   }catch{
    if(target===0&&!node.muted){node.muted=true;mutedByTrim.add(node)}
    return
   }
  }
  graph.gain.gain.value=target
  if(context.state!=='running')wake()
 }
 function setSpeechVolume(value){
  const next=percent(value)
  if(next===master)return
  master=next
  for(const node of playing)output(node,localLevels.get(node)*master)
 }
 function setGain(node,level){
  if(!localLevels.has(node)){node.volume=level;return}
  localLevels.set(node,level)
  output(node,level*master)
 }
 function gain(node){return localLevels.get(node)??node.volume}
 function follow(){
  const node=new root.Audio()
  localLevels.set(node,1)
  const start=()=>{playing.add(node);output(node,gain(node)*master)}
  const stop=()=>playing.delete(node)
  node.addEventListener('play',start)
  for(const event of ['pause','ended','emptied','error'])node.addEventListener(event,stop)
  output(node,master)
  return node
 }
 function track(kind){
  const output=route(kind),node=output==='follow'?follow():new Cue()
  node.slOutput=output
  return node
 }
 function sink({resolve,unlock=()=>{},audio=()=>new root.Audio()}){
  let player,last,blocked=false,timer,serial=0,starting=false
  let trim=percent(root.latitudePrefs?.speechVolume)
  function setSpeechVolume(value){
   trim=percent(value)
   if(last&&player)output(player,last.gain*trim)
  }
  function stop(){
   clearTimeout(timer);last=null;blocked=false;serial++;starting=false
   if(!player)return
   player.onloadedmetadata=null;player.pause();release(player);player.removeAttribute('src');player.load()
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
   last={name:packet.name,src,ms:packet.ms,at:performance.now(),gain:packet.gain/100}
   output(player,last.gain*trim)
   position()
   if(!blocked&&!starting&&player.paused&&!player.ended)void resume()
  }
  return {receive,resume,stop,setSpeechVolume,get blocked(){return blocked}}
 }
 root.SLNarration={track,route,sink,setSpeechVolume,gain,setGain}
})(typeof window!=='undefined'?window:null)
