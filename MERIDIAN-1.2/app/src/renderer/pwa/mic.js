// SPDX-License-Identifier: LicenseRef-MITNC-1.0
'use strict'
;(()=>{
 const enabled=location.protocol==='https:'&&isSecureContext&&window===window.top&&
   typeof AudioWorkletNode==='function'&&typeof AudioContext==='function'&&!!navigator.mediaDevices?.getUserMedia
 if(!enabled)return
 function create({active,socket,paint}){
  let allowed=false,unit=null,note=''
  const valid=s=>s&&unit===s&&allowed&&!document.hidden&&active()&&
    socket()===s.sock&&s.sock.readyState===1&&window.latitudeUnit==='phone'
  const send=(s,value)=>{
   if(!valid(s)||s.sock.bufferedAmount>16384)return false
   try{s.sock.send(value);return true}catch{return false}
  }
  function stop(remote=false,message=''){
   const s=unit
   unit=null;note=message
   if(s){
    clearTimeout(s.timer)
    if(s.mic){s.mic.onended=s.mic.onmute=null;s.mic.enabled=false}
    s.input?.getTracks().forEach(t=>t.stop())
    if(s.node){s.node.port.onmessage=null;s.node.disconnect();s.node.port.close()}
    s.source?.disconnect();s.ctx.onstatechange=null
    s.ctx.close().catch(()=>{})
    if(!remote&&s.announced&&s.sock.readyState===1)try{s.sock.send('web-mic:stop')}catch{}
   }
   paint()
  }
  async function toggle(event){
   if(!event?.isTrusted)return
   if(unit)return stop()
   if(!active()||window.latitudeUnit!=='phone'||document.hidden||!allowed)return
   let ctx
   try{ctx=new AudioContext({latencyHint:'interactive'})}
   catch{note='unsupported';paint();return}
   const s=unit={ctx,sock:socket(),mode:'request',seq:0}
   note='';paint()
   const quit=()=>{if(unit===s)stop(false,'ended')}
   try{
    const ready=ctx.resume()
    // Call getUserMedia synchronously from the approved on-screen button.
    const stream=navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false})
     .then(input=>{
      if(!valid(s)){input.getTracks().forEach(t=>t.stop());throw Error('closed')}
      s.input=input;s.mic=input.getAudioTracks()[0];s.mic.enabled=false
      s.mic.onended=quit
     })
    await Promise.all([ready,stream,ctx.audioWorklet.addModule('/pwa/mic-worklet.js')])
    if(!valid(s)||ctx.state!=='running')return quit()
    s.source=ctx.createMediaStreamSource(s.input)
    // A silent output keeps the graph live without monitoring the microphone.
    s.node=new AudioWorkletNode(ctx,'sl-receiver-mic',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]})
    s.node.onprocessorerror=quit
    s.node.port.onmessage=({data})=>{
     if(!valid(s))return quit()
     if(!s.mic.enabled||!(data instanceof ArrayBuffer)||data.byteLength<5)return
     if(new DataView(data).getUint32(1)!==s.seq)return
     if(!send(s,data))quit()
    }
    s.source.connect(s.node);s.node.connect(ctx.destination)
    ctx.onstatechange=()=>{if(ctx.state!=='running')quit()}
    s.mic.onmute=()=>{if(s.mic?.enabled)quit()}
    if(!send(s,'web-mic:start'))return quit()
    s.announced=true;s.timer=setTimeout(quit,5000)
   }catch(e){
    if(s===unit)stop(false,e.name==='NotAllowedError'?'denied':'unsupported')
   }
  }
  function command(msg){
   if(msg?.mode==='offer'){
    allowed=msg.allowed===true
    if(!allowed&&unit)stop(true)
    else paint()
    return
   }
   if(msg?.mode==='stop')return stop(true,'ended')
   const s=unit
   if(!valid(s)||!s.announced||!['ready','streaming','test'].includes(msg?.mode)||
    !Number.isSafeInteger(msg.seq)||msg.seq!==s.seq+1||msg.seq>0xffffffff)return
   clearTimeout(s.timer)
   s.mode=msg.mode;s.seq=msg.seq
   s.mic.enabled=s.mode!=='ready'
   s.node.port.postMessage({mode:s.mode,seq:s.seq})
   const ack=new ArrayBuffer(5)
   new DataView(ack).setUint32(1,s.seq)
   if(!send(s,ack))return stop(false,'ended')
   paint()
  }
  function state(){
   if(!active()||window.latitudeUnit!=='phone')return
   const l=window.latitudePrefs?.language
   const t=(zh,en)=>l==='en'?en:['both','bi','dual','bilingual'].includes(l)?zh+' · '+en:zh
   const warning=!allowed?t('请先在电脑允许触控。','Allow touch controls on your PC first.'):
    note==='denied'?t('未授权。可在浏览器的网站设置里改用允许，或继续用电脑麦。','Mic access denied. Check site permissions or keep using the PC mic.'):
    note==='unsupported'?t('此浏览器暂时无法收音，请用电脑麦。','This browser could not start audio. Use your PC mic.'):
    note==='ended'?t('收音已停止。需再次手动开启。','Mic stopped. Tap to start a new session.'):
    t('仅本次前台使用。电脑选用并开始收音时，语音才会通过加密连接发给配对电脑。','For this foreground session only. Audio goes to your paired PC over an encrypted link only when the PC starts listening.')
   const detail=unit?.mode==='streaming'?t('正在向电脑传送语音。切到后台即停。','Sending audio to the PC. Leaving this app stops the mic.'):
    unit?.mode==='test'?t('试麦中，仅发送音量。','Mic test in progress. Sending levels only.'):
    unit?.mode==='ready'?t('已连接，未传音。在电脑选择手机麦克风。','Mic linked. No audio sent. Choose the phone mic on your PC.'):
    unit?t('请在系统提示中确认。','Check your browser’s permission prompt.'):warning
   return {available:true,disabled:!allowed,detail,live:!!unit,
    action:unit?t('关闭麦克风','Stop microphone'):t('启用手机麦克风','Enable phone mic')}
  }
  function reset(){allowed=false;stop()}
  return {state,command,toggle,stop:reset}
 }
 window.StarReceiverMic=Object.freeze({create})
})()
