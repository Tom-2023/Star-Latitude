// Star Latitude · recorded audio only. Identical decoder on PC and paired phone.
'use strict';
const StarAlert=(()=>{
 const bank=typeof module!=='undefined'?{...require('./warning-audio.js'),...require('./cabin-audio.js'),...require('./flight-audio.js')}:{...FlightRecordings,...CabinRecordings,...FlightCues};
 const faults=['powerAlarm','weaponAlarm','engineAlarm','shieldAlarm','coolAlarm','driveAlarm','radarAlarm'];
 const keys=['mamba','eject','ejectVoice','pull','missile','terrain','sink','traffic','proximity','gearCheck',...faults,'system','qtTicks','qtDisconnect','gearUp','gearDown','doorOpen','doorShut','lock','unlock','coupled','vtol','fire','atcCall','cabinPA','welcomePilot','welcomeCaptain','welcomeGunner','welcomeEngineer','welcomeTorpedo','easonAck'];
 function sample(key,variant){
  if(!keys.includes(key))return '';
  if(key==='atcCall')return key+'-'+(['triple','double'].includes(variant)?variant:'short');
  const base=faults.includes(key)?'system':key;
  return variant==='civil'&&bank[base+'-civil']?base+'-civil':base
 }
 function audio(key,variant){
  const data=bank[sample(key,variant)];if(!data)return null;
  return decode(data)
 }
 function decode(data){
  const pcm=atob(data),buf=new Float32Array(pcm.length/2);
  for(let i=0;i<buf.length;i++){
   const n=pcm.charCodeAt(2*i)|(pcm.charCodeAt(2*i+1)<<8);
   buf[i]=(n>=32768?n-65536:n)/32768
  }
  return buf
 }
 const available=(key,variant)=>!!bank[sample(key,variant)];
 // Fade each alert as a whole. Repeated missile pulses must not restart
 // the entry on each loop. Neither approve nor delay a warning here.
 const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
 const voiced=new Set(['terrain','pull','traffic','sink','eject']);
 const rise=(t,length,key)=>Math.min(1,smooth(t/.012))*
  ((voiced.has(key) ? .27 : 0)+(voiced.has(key) ? .73 : 1)*smooth(t/Math.min(key==='pull'?.08:.5,length*.48)));
 function shaped(key,data){
  const pcm=data.slice(),duration=data.length/16000;
  for(let i=0;i<pcm.length;i++){
   const t=i/16000,rest=(pcm.length-1-i)/16000;
   // The three independent clock strikes retain the pre-approved cadence.
   if(key==='qtTicks'){
    const p=t%1;
    pcm[i]*=smooth(p/.016)*smooth((.254-p)/.055);
   }else{
    const tail=voiced.has(key)?Math.min(.10,duration*.16):Math.min(.5,duration*.38);
    pcm[i]*=rise(t,duration,key)*smooth(rest/tail)
   }
  }
  // A short indicator can peak inside the attack. Keep the four single
  // bells within a 3 dB window without lifting any above its original peak.
  if(['gearUp','gearDown','lock','unlock'].includes(key)){
   let raw=0,wet=0;
   for(let i=0;i<pcm.length;i++){raw=Math.max(raw,Math.abs(data[i]));wet=Math.max(wet,Math.abs(pcm[i]))}
   const target=key==='unlock'||key==='lock' ? .049 : .059;
   const gain=wet>0?Math.min(raw,target)/wet:1;
   for(let i=0;i<pcm.length;i++)pcm[i]*=gain
  }
  return pcm
 }
 // A key may have a spoken line or a bell selected on the PC. Honour the
 // explicit classification first. Old senders have a small spoken-only set.
 const spokenKeys=new Set(['ejectVoice','easonAck','cabinPA','traffic','terrain','sink','pull','gearCheck',
  'welcomeCaptain','welcomePilot','welcomeEngineer','welcomeGunner','welcomeTorpedo'])
 function player(onBlock=()=>{}){
  let ctx,active,voice,duckUntil=0,voiceSerial=0,leased=0,serial=0,flightId=0,endTimer=null;
  const clips=new Map();let retained=null;
  let speech=1,bus
  function setSpeechVolume(value){
   const next=Number.isInteger(value)&&value>=0&&value<=100?value/100:1
   if(next===speech)return
   const toggle=(speech===0)!==(next===0)
   speech=next
   if(bus&&ctx.state!=='closed'){
    const t=ctx.currentTime,param=bus.gain
    param.cancelScheduledValues(t)
    param.setValueAtTime(param.value,t)
    param.linearRampToValueAtTime(speech,t+.012)
   }
   // A silent evacuation call must not attenuate the separate bell. Changing
   // this slider never renews a warning or reschedules its source stop.
   if(toggle&&active?.key==='eject'&&active.leased&&active.until>ctx.currentTime){
    const t=ctx.currentTime,amp=active.amp.gain
    amp.cancelScheduledValues(t)
    blendWarning(active,t)
   }
  }
  function spokenOutput(){
   if(!bus){
    bus=ctx.createGain()
    bus.gain.value=speech
    bus.connect(ctx.destination)
   }
   return bus
  }
  function open(){
   const Audio=window.AudioContext||window.webkitAudioContext;
   if(!Audio)return null;
   if(!ctx||ctx.state==='closed'){ctx=new Audio();bus=null;clips.clear()}
   return ctx
  }
  async function enable(){
   try{
    if(!open())return false;
    if(ctx.state!=='running')await ctx.resume();
    return ctx.state==='running'
   }catch{return false}
  }
  function hush(){
   voiceSerial++
   const item=voice;voice=null;duckUntil=0
   if(item)try{const t=ctx.currentTime;item.gain.gain.setTargetAtTime(0,t,.01);item.src.stop(t+.08)}catch{}
  }
  // Same AudioContext on both routes. Speech has its own gain stage so the
  // warning can continue below it, with no gap or timer-driven retriggers.
  async function abandon(packet,explicit){
   if(packet.live==='stop'){hush();restoreWarning();return}
   if(typeof packet.pcm!=='string'||packet.pcm.length>426668||!(packet.volume>0))return false
   if(!explicit&&ctx?.state!=='running'){onBlock();return false}
   hush();const seq=voiceSerial
   if(!await enable()||seq!==voiceSerial)return false
   const data=decode(packet.pcm),buf=ctx.createBuffer(1,data.length,16000)
   buf.copyToChannel(data,0)
   const src=ctx.createBufferSource(),gain=ctx.createGain()
   src.buffer=buf;src.connect(gain);gain.connect(spokenOutput())
   gain.gain.value=level(packet.volume)
   const t=ctx.currentTime
   duckUntil=t+buf.duration+.16
   voice={src,gain}
   if(active?.key==='eject')refresh(flightId,active.volume)
   src.onended=()=>{src.disconnect();gain.disconnect();if(voice?.src===src){voice=null;duckUntil=0;if(active?.key==='eject')restoreWarning()}}
   src.start(t+(active?.key==='eject'?.2:0));return true
  }
  function restoreWarning(){
   // A voice ending cannot renew telemetry or extend the alarm's lease.
   const t=ctx.currentTime
   if(active?.key==='eject'&&active.until>t+.10)active.amp.gain.setTargetAtTime(level(active.volume),t,.15)
  }
  function stop(all=true){
   if(all)hush()
   clearTimeout(endTimer);serial++;flightId=0;
   const prior=active;active=null;if(!prior)return;
   try{
    const t=ctx.currentTime;
    prior.amp.gain.cancelScheduledValues(t);
    prior.amp.gain.setTargetAtTime(0,t,.012);
    prior.amp.gain.setValueAtTime(0,t+.10);
    prior.source.stop(t+.108)
   }catch{prior.source.disconnect();prior.amp.disconnect()}
  }
  const level=v=>Math.min(v/100,1);
  // A timer alone can be throttled on mobile. Schedule an audio-thread stop
  // and extend it only on a fresh heartbeat, never on a stale game frame.
  // Match the original mix at the centre. Change only overlapping sound
  // so independent clip levels, the call and the continuing alarm stay intact.
  function voiceBed(balance){
   if(!Number.isFinite(balance))return .33
   const offset=Math.max(-1,Math.min(1,(balance-50)/50))
   return .33+offset*(offset<0?.25:.39)
  }
  function blendWarning(item,t){
   const end=Math.max(duckUntil,item.remoteUntil||0)
   const duck=item.key==='eject'&&speech>0&&t<end
   const vol=level(item.volume)
   item.amp.gain.setTargetAtTime(vol*(duck?voiceBed(item.balance):1),t,duck?.025:.068)
   if(duck&&end<item.until)item.amp.gain.setTargetAtTime(vol,end,.068)
   item.amp.gain.setTargetAtTime(0,item.until,.015)
  }
  function refresh(id,volume,balance,remoteVoiceMs){
   const item=active;if(!id||!item||!item.leased||flightId!==id)return;
   const t=ctx.currentTime;
   item.amp.gain.cancelScheduledValues(t);
   item.volume=volume;item.until=t+.94
   if(balance!==undefined)item.balance=balance
   // The other endpoint has a different audio clock. Use a bounded duration,
   // never a wall-clock timestamp, a second voice or a second gain multiplier.
   const remote=item.key==='eject'&&Number.isFinite(remoteVoiceMs)&&remoteVoiceMs>0&&remoteVoiceMs<=10000?remoteVoiceMs/1000:0
   item.remoteUntil=t+remote
   blendWarning(item,t)
   item.source.stop(t+1.03);
   clearTimeout(endTimer);endTimer=setTimeout(()=>{if(item===active)stop(false)},1080)
  }
  async function play(key,volume,explicit=false,variant,id=0,step,custom,balance,remoteVoiceMs,speechLine){
   if(!keys.includes(key)||!custom&&!available(key,variant)||!Number.isFinite(volume)||volume<=0)return false;
   if(id&&id===flightId&&active?.leased){refresh(id,volume,balance,remoteVoiceMs);return true}
   // If this player's lease ran out during a brief interruption, a fresh
   // packet can restart a persistent alarm. A one-shot countdown stays spent.
   if(id&&id===leased&&!active&&key!=='eject')return true;
   stop(key!=='eject');
   const at=performance.now(),ticket=serial;
   try{
    if(!explicit&&ctx?.state!=='running'){onBlock();return false}
    flightId=id;if(id)leased=id;
    if(!await enable()){if(ticket===serial)flightId=0;onBlock();return false}
    if(serial!==ticket)return false;
    if(performance.now()-at>500){flightId=0;return false}
    const repeat=!!id&&(key==='missile'||key==='eject');
    const name=sample(key,variant)+(repeat?':loop':'');let buf=custom?null:clips.get(name);
    if(!buf){
     const data=custom?decode(custom):audio(key,variant);
     buf=ctx.createBuffer(1,data.length,16000);buf.copyToChannel(custom||repeat?data:shaped(key,data),0);
     if(!custom)clips.set(name,buf)
    }
    const source=ctx.createBufferSource(),amp=ctx.createGain();
    source.buffer=buf;source.loop=repeat;
    amp.gain.value=level(volume);
    const attack=repeat?ctx.createGain():null;
    if(attack){
     const envelope=Float32Array.from({length:129},(_,i)=>smooth(i/128));
     attack.gain.setValueCurveAtTime(envelope,ctx.currentTime,custom&&key==='missile'&&variant==='fighter-zh'?.016:.5);
     source.connect(attack);attack.connect(amp)
    }else source.connect(amp);
    const spoken=typeof speechLine==='boolean'?speechLine:spokenKeys.has(key)||variant==='fighter-zh'
    amp.connect(spoken?spokenOutput():ctx.destination);
    const item={source,amp,key,volume,balance,leased:!!id};
    source.onended=()=>{source.disconnect();attack?.disconnect();amp.disconnect();if(active===item){active=null;flightId=0;clearTimeout(endTimer)}};
    active=item;
    if(!custom&&key==='qtTicks'&&[0,1,2].includes(step))source.start(0,step,.255);
    else source.start();
    refresh(id,volume,balance,remoteVoiceMs);return true
   }catch{if(ticket===serial)stop();onBlock();return false}
  }
  function hear(packet,explicit=false){
   if(!packet){leased=0;retained=null;return stop()}
   if(packet.key==='easonAck'&&(active||voice||flightId))return false;
   if(packet.key==='ejectVoice')return abandon(packet,explicit)
   if(packet.live==='stop'){if(packet.id===retained?.id)retained=null;if(packet.id===flightId&&(flightId||active?.key===packet.key))stop(false);if(packet.id===leased)leased=0;return}
   const id=packet.live==='keep'&&['missile','qtDisconnect','eject'].includes(packet.key)&&Number.isSafeInteger(packet.id)&&packet.id>0?packet.id:0;
   if(flightId&&!id&&!['mamba','eject','pull'].includes(packet.key))return;
   let custom=packet.pcm;
   if(custom===true){
    if(!id||retained?.id!==id||retained.key!==packet.key)return;
    custom=retained.pcm
   }
   if(custom&& (typeof custom!=='string'||custom.length>426668))return;
   if(id)retained=custom?{id,key:packet.key,pcm:custom}:null;
   return play(packet.key,packet.volume,explicit,packet.variant,id,packet.step,custom,packet.evacBalance,packet.remoteVoiceMs,packet.speech)
  }
  return {enable,stop,play,hear,setSpeechVolume,ready:()=>ctx?.state==='running'}
 }
 return {keys,audio,player,available,shaped}
})();
if(typeof module!=='undefined')module.exports=StarAlert;
else if(typeof window!=='undefined')window.StarAlert=StarAlert;
