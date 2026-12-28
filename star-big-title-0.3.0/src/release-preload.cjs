const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('settings', {
  state: () => ipcRenderer.invoke('settings'),
  licenses: () => ipcRenderer.invoke('licenses'),
  change: (key, value) => ipcRenderer.invoke('preference',key,value),
  quantumMusic:(op,value)=>ipcRenderer.invoke('sl-quantum-music',op,value),
  onQuantumStatus:callback=>ipcRenderer.on('sl-cruise-status',(_,state)=>callback(state)),
  onNarration:callback=>ipcRenderer.on('sl-narration',(_,packet)=>callback(packet)),
  onAlert:callback=>ipcRenderer.on('flight-alert',(_,packet)=>callback(packet)),
  shipRadio:(op,value)=>ipcRenderer.invoke('sl-radio',op,value),
  onRadioStatus:callback=>ipcRenderer.on('sl-radio-status',(_,state)=>callback(state)),
  alertClips:()=>ipcRenderer.invoke('alert-clips'),
  setAlertClip:(key,field,value)=>ipcRenderer.invoke('alert-clip',key,field,value),
  tryAlert:(key,variant)=>ipcRenderer.invoke('try-alert',key,variant),
  previewSound: style => ipcRenderer.invoke('preview-sound',style),
  adjustVolume: volume => ipcRenderer.invoke('adjust-volume',volume),
  connect: secret => ipcRenderer.invoke('connect',secret),
  disconnect: () => ipcRenderer.invoke('disconnect'),
  forget: () => ipcRenderer.invoke('forget'),
  listen: callback => ipcRenderer.on('state', (_,state) => callback(state)),
})
contextBridge.exposeInMainWorld('latitude', {
  idleMedia:(op='get',value)=>ipcRenderer.invoke('sl-idle-media',op,value),
  replay:(action,value)=>ipcRenderer.invoke('replay-desk',action,value),
  voiceInput:(action,value)=>ipcRenderer.invoke('voice-input',action,value),
  onDeskResult:callback=>ipcRenderer.on('desk-result',(_,data)=>callback(data)),
  onVoiceInput:callback=>ipcRenderer.on('voice-changed',(_,state)=>callback(state)),
  deck:(action,value)=>ipcRenderer.invoke('deck-desk',action,value),
  onDeck:callback=>ipcRenderer.on('deck-changed',(_,state)=>callback(state)),
  lan: action=>ipcRenderer.invoke('lan-assistant',action),
  clockLibrary: (action='read')=>ipcRenderer.invoke('clock-library',action),
  referenceSync:(action='read',p)=>ipcRenderer.invoke('reference-sync',action,p),
  onReference:cb=>ipcRenderer.on('reference-changed',(_,info)=>cb(info)),
  onClocks: cb=>ipcRenderer.on('clocks-changed',(_,info)=>cb(info)),
  titlePreview: which=>ipcRenderer.invoke('title-preview',which),
  siteLibrary: (action='read')=>ipcRenderer.invoke('site-library',action),
  updateState: ()=>ipcRenderer.invoke('update-state'),
  updateCheck: ()=>ipcRenderer.invoke('update-check'),
  updatePolicy: allow=>ipcRenderer.invoke('update-policy',allow),
  updateSource: channel=>ipcRenderer.invoke('update-source',channel),
  updatePause: ()=>ipcRenderer.invoke('update-pause'),
  updateScan: ()=>ipcRenderer.invoke('update-scan'),
  updateRepair: ()=>ipcRenderer.invoke('update-repair'),
  updateInstall: (channel,tag)=>ipcRenderer.invoke('update-install',channel,tag),
  updateSeen: k=>ipcRenderer.invoke('update-seen',k),
  onUpdate: cb=>ipcRenderer.on('update-changed',(_,info)=>cb(info)),
  onUpdateReopen: cb=>ipcRenderer.on('update-reopen',()=>cb()),
  ready: ()=>ipcRenderer.invoke('settings-ready'),
  flightReports:(action,value)=>ipcRenderer.invoke('flight-reports',action,value),
  accountHistory: ()=>ipcRenderer.invoke('account-history'),
  clearAccountHistory: ()=>ipcRenderer.invoke('clear-account-history'),
  support: id=>ipcRenderer.invoke('support',id),
  reportPreview: (which,device)=>ipcRenderer.invoke('diagnostic-preview',which,device),
  readDevice: target=>ipcRenderer.invoke('diagnostic-device',target),
  cancelDevice: ()=>ipcRenderer.invoke('diagnostic-cancel-device'),
  composeIssue: (id,consent)=>ipcRenderer.invoke('diagnostic-issue',id,consent),
  discardReport: ()=>ipcRenderer.invoke('diagnostic-discard'),
  quit: ()=>ipcRenderer.invoke("decline"),
  companionUpdate: ()=>ipcRenderer.invoke('companion-update'),
  proceed: answer=>ipcRenderer.invoke('acknowledge',answer),
  external: name=>ipcRenderer.invoke('source',name),
  showConnect: cb=>ipcRenderer.on('show-connect',()=>cb()),
  download: (action,ip)=>ipcRenderer.invoke('companion-download',action,ip),
  outputs: ()=>ipcRenderer.invoke('panel-status'),
  panels: scope=>ipcRenderer.invoke('open-panels',scope),
  logs: ()=>ipcRenderer.invoke('show-logs'),
})
window.addEventListener('error',e=>ipcRenderer.invoke('ui-error',e.target===window?'script':'resource'),true)
window.addEventListener('unhandledrejection',()=>ipcRenderer.invoke('ui-error','rejection'))

// Keep local media URLs and voice samples entirely in the isolated world.
// Native media preserves the user's original recording. Synthesized speech
// goes through a band-limited announcement channel at the app's master level.
;(()=>{
 const channels=new Map()
 let context
 const clamp=x=>Number.isFinite(x)?Math.max(0,Math.min(1,x)):0
 function clear(item){
  if(!item||channels.get(item.channel)!==item)return false
  channels.delete(item.channel)
  const {element,source,nodes}=item
  if(element){
   element.onended=element.onerror=null
   element.pause();element.removeAttribute('src');element.load()
  }
  for(const s of item.sources||[]){s.onended=null;try{s.stop()}catch{}}
  if(source){source.onended=null;try{source.stop()}catch{}}
  for(const node of nodes)try{node.disconnect()}catch{}
  return true
 }
 function finish(item,error=''){
  if(clear(item))ipcRenderer.invoke('sl-radio-ended',item.id,error).catch(()=>{})
 }
 function level(item,value){
  item.gain=clamp(value)
  if(item.element)item.element.volume=item.gain
  if(item.output)item.output.gain.setTargetAtTime(item.gain,context.currentTime,.012)
 }
 async function play(p){
  if(!Number.isSafeInteger(p.id)||!['music','call','tone'].includes(p.channel))return
  clear(channels.get(p.channel))
  const item={channel:p.channel,id:p.id,gain:clamp(p.gain),nodes:[]}
  channels.set(item.channel,item)
  try{
   const rate=[.78,.93,1,1.06].includes(p.rate)?p.rate:1
   if(typeof p.src==='string'&&p.src.startsWith('file:///')){
    const el=item.element=new Audio()
    el.volume=item.gain;el.loop=p.loop===true;el.playbackRate=rate
    el.onerror=()=>finish(item,'format')
    el.onended=()=>finish(item)
    el.src=p.src
    await el.play()
    return
   }
   if(Array.isArray(p.parts)){
    if(!p.parts.length||p.parts.length>3||p.parts.some(s=>!Number.isFinite(s?.at)||s.at<0||s.at>41||
       typeof (s.opus||s.pcm)!=='string'||(s.opus||s.pcm).length>850000))return finish(item,'format')
    const ctx=context??=new AudioContext()
    if(ctx.state!=='running')await ctx.resume()
    const buffers=await Promise.all(p.parts.map(async part=>{
     const data=Uint8Array.from(atob(part.opus||part.pcm),x=>x.charCodeAt(0))
     if(part.opus)return ctx.decodeAudioData(data.buffer)
     const src=new Int16Array(data.buffer),b=ctx.createBuffer(1,src.length,16000)
     const out=b.getChannelData(0)
     for(let i=0;i<src.length;i++)out[i]=src[i]/32768
     return b
    }))
    if(channels.get(item.channel)!==item)return
    const out=item.output=ctx.createGain();out.gain.value=item.gain
    out.connect(ctx.destination);item.nodes.push(out)
    const start=ctx.currentTime+.015
    item.sources=[]
    buffers.forEach((b,i)=>{
     const s=ctx.createBufferSource();s.buffer=b
     item.nodes.push(s);item.sources.push(s);s.connect(out)
     if(i===buffers.length-1)s.onended=()=>finish(item)
     s.start(start+p.parts[i].at)
    })
    return
   }
   if(typeof p.pcm!=='string'||p.pcm.length>1800000)return finish(item,'format')
   const bytes=atob(p.pcm)
   if(bytes.length<2||bytes.length%2!==0)return finish(item,'format')
   const ctx=context??=new AudioContext()
   if(ctx.state!=='running')await ctx.resume()
   if(channels.get(item.channel)!==item)return
   const buffer=ctx.createBuffer(1,bytes.length/2,16000)
   const samples=buffer.getChannelData(0)
   for(let i=0;i<samples.length;i++){
    const d=bytes.charCodeAt(i*2)|(bytes.charCodeAt(i*2+1)<<8)
    samples[i]=(d>=32768?d-65536:d)/32768
   }
   const source=item.source=ctx.createBufferSource()
   source.buffer=buffer;source.playbackRate.value=rate
   source.onended=()=>finish(item)
   const chain=item.nodes;chain.push(source)
   if(p.radio||p.pa){
    const high=ctx.createBiquadFilter(),low=ctx.createBiquadFilter(),compress=ctx.createDynamicsCompressor()
    high.type='highpass';high.frequency.value=p.radio?275:110;high.Q.value=.62
    low.type='lowpass';low.frequency.value=p.radio?3800:6400;low.Q.value=.68
    compress.threshold.value=-15;compress.ratio.value=2.4
    compress.attack.value=.007;compress.release.value=.19
    chain.push(high,low,compress)
   }
   const out=item.output=ctx.createGain();out.gain.value=item.gain
   chain.push(out)
   for(let i=1;i<chain.length;i++)chain[i-1].connect(chain[i])
   out.connect(ctx.destination)
   source.start()
  }catch{finish(item,'read')}
 }
 ipcRenderer.on('sl-radio-audio',(_,p)=>{
  if(p?.op==='start'){void play(p);return}
  for(const item of channels.values())if(item.id===p?.id){
   if(p.op==='stop')clear(item)
   else if(p.op==='level')level(item,p.gain)
  }
 })
 window.addEventListener('pagehide',()=>{
  for(const x of channels.values())finish(x)
  context?.close().catch(()=>{});context=undefined
 })
})()

// Stream through the native media element, including when the window is
// hidden. A MediaElementAudioSource can decode a file: URL yet deliver only
// silence to Web Audio if the two files have different opaque origins.
;(()=>{
 let song
 function release(item){
  if(!item||song!==item)return
  song=null
  const e=item.element
  e.onended=e.onerror=e.ontimeupdate=e.onloadedmetadata=null
  e.pause();e.removeAttribute('src');e.load()
 }
 function finish(item,error=''){
  if(item!==song)return
  release(item)
  ipcRenderer.invoke('sl-music-ended',item.id,error).catch(()=>{})
 }
 const clamp=v=>Math.max(0,Math.min(1,v))
 const linear=(a,t)=>a.from+(a.to-a.from)*clamp((t-a.at)/a.ms)
 function duck(item,now){
  const d=item.duck
  if(!d)return 1
  return now<=d.at+2400?linear(d,now):.17+.83*clamp((now-d.at-2400)/700)
 }
 function outgoing(item,now){
  const d=item.exit
  return d?d.value*clamp((d.by-now)/d.length):1
 }
 // Request short clock bursts only for gain changes. The main process
 // clock avoids background-tab timer throttling without an always-on loop.
 function clock(item,ms){
  if(ms>0)ipcRenderer.invoke('sl-music-clock',item.id,Math.min(3600,Math.ceil(ms)+55)).catch(()=>{})
 }
 function apply(item){
  if(song!==item)return
  const e=item.element,now=Date.now(),t=e.currentTime
  const d=Number.isFinite(e.duration)?e.duration:Infinity
  const a=Math.min(d*.48,item.fadeIn),b=Math.min(d*.48,item.fadeOut)
  const enter=a>0?clamp((t-item.offset)/a):1,end=b>0?clamp((d-t)/b):1
  if(b>0&&!item.tail&&d-t<=b+.38){
   item.tail=true
   clock(item,(d-t)*1000)
  }
  const v=clamp(linear(item.level,now)*enter*Math.min(end,outgoing(item,now))*duck(item,now))
  if(Number.isFinite(v)&&e.volume!==v)e.volume=v
 }
 async function begin(p){
  if(typeof p.src!=='string'||!p.src.startsWith('file:///')||!Number.isSafeInteger(p.id))return
  release(song)
  const volume=p.volume/100,element=new Audio()
  const item=song={id:p.id,element,fadeIn:p.fadeIn,fadeOut:p.fadeOut,offset:0,
   level:{from:volume,to:volume,at:0,ms:1},exit:null,duck:null,tail:false}
  try{
   element.volume=p.fadeIn===0?volume:0
   element.onended=()=>finish(item)
   element.onerror=()=>finish(item,element.error?.code===2?'read':'format')
   element.onloadedmetadata=()=>{
    if(song===item&&p.resume&&p.offset>0&&p.offset<element.duration-.18){
     try{element.currentTime=p.offset;item.offset=p.offset}catch{}
    }
   }
   element.ontimeupdate=()=>{
    apply(item)
    if(song===item&&p.resume&&Number.isFinite(element.currentTime))
     ipcRenderer.invoke('sl-music-position',p.id,element.currentTime).catch(()=>{})
   }
   element.preload='auto'
   element.src=p.src
   await element.play()
   if(song!==item)return
   if(!Number.isFinite(element.duration)||element.duration<=0){finish(item,'format');return}
   apply(item)
   clock(item,1000*Math.min(element.duration*.48,p.fadeIn))
  }catch(e){
   if(song===item)finish(item,e.name==='NotSupportedError'?'format':'read')
  }
 }
 ipcRenderer.on('sl-cruise-pulse',(_,id)=>{if(song&&id===song.id)apply(song)})
 ipcRenderer.on('sl-cruise-audio',(_,p)=>{
  if(p?.op==='start'){void begin(p);return}
  if(!song||song.id!==p?.id)return
  if(p.op==='stop'){release(song);return}
  const now=Date.now()
  if(p.op==='fade'){
   const ms=Math.max(0,Math.min(p.ms,p.when-now))
   song.exit={value:outgoing(song,now),by:now+ms,length:Math.max(1,ms)}
   clock(song,ms)
  }else if(p.op==='volume'){
   song.level={from:linear(song.level,now),to:p.volume/100,at:now,ms:58}
   clock(song,58)
  }else if(p.op==='duck'){
   song.duck={from:duck(song,now),to:.17,at:now,ms:65}
   clock(song,3100)
  }
  apply(song)
 })
 window.addEventListener('pagehide',()=>{if(song)finish(song)})
})()
