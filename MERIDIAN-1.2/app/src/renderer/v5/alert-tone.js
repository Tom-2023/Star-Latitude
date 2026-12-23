// Star Latitude. Original notification motifs, identical in the desktop console and web app.
'use strict';
const StarAlert=(()=>{
 const keys=['eject','missile','terrain','proximity','system'];
 const sizes=[1.39,1.02,.99,.63,1.05],gain=[.27,.195,.255,.205,.23];
 function audio(id,rate=44100){
  const n=keys.indexOf(id);if(n<0)return null;
  const a=new Float32Array(Math.ceil(rate*sizes[n])),tau=Math.PI*2;
  // Slightly softened pulse edges for small mobile speakers.
  function chirp(at,seconds,f,to,amp,edge=.009,grain=0){
   const base=Math.round(at*rate);
   for(let i=0;i<Math.min(a.length-base,Math.floor(seconds*rate));i++){
    const t=i/rate,x=t/seconds,p=tau*(f*t+.5*(to-f)*x*t);
    const env=Math.sin(Math.PI*.5*Math.min(1,t/edge,(seconds-t)/(edge*2.4)))**2;
    const v=Math.sin(p)+grain*(.31*Math.sin(2*p)+.18*Math.sin(3*p)+.07*Math.sin(5*p));
    a[base+i]+=amp*env*v
   }
  }
  if(id==='eject'){
   for(const t of [0,.435,.87]){
    chirp(t,.19,465,698,.8,.009,.85);chirp(t+.189,.19,930,694,.73,.009,.65);
    chirp(t,.366,232,232,.33,.031)
   }
  }else if(id==='missile'){
   for(let i=0;i<6;i++){
    const t=.15*i;chirp(t,.104,1064,996,.99,.006,.51);chirp(t+.003,.106,538,511,.39,.008,.7)
   }
  }else if(id==='terrain'){
   for(const t of [0,.485]){
    chirp(t,.374,297,807,.78,.025,.82);chirp(t,.36,198,396,.31,.036)
   }
  }else if(id==='proximity'){
   chirp(0,.109,880,819,.86);chirp(.145,.107,880,819,.76);chirp(.309,.184,659,612,.75,.014,.5)
  }else{
   for(const [t,f] of [[0,660],[.188,494],[.39,330]]){
    chirp(t,.17,f*1.016,f,.83,.009,.9);chirp(t,.155,f*1.5,f*1.5,.32)
   }
   chirp(.591,.291,248,224,.87,.016,.85)
  }
  const vol=gain[n];
  for(let i=0;i<a.length;i++)a[i]=vol*Math.tanh(a[i]);
  return a
 }
 function player(onBlock=()=>{}){
  let ctx,source,turn=0;
  const clips=new Map();
  function open(){
   const Audio=window.AudioContext||window.webkitAudioContext;
   if(!Audio)return null;
   if(!ctx||ctx.state==='closed'){ctx=new Audio();clips.clear()}
   return ctx
  }
  async function enable(){
   try{
    if(!open())return false;
    if(ctx.state!=='running')await ctx.resume();
    return ctx.state==='running'
   }catch{return false}
  }
  function stop(){
   turn++;if(source){try{source.stop()}catch{}source.disconnect();source=null}
  }
  async function play(key,volume,explicit=false){
   if(!keys.includes(key)||!Number.isFinite(volume)||volume<=0)return false;
   stop();
   const at=performance.now(),ticket=turn;
   try{
    if(!explicit&&ctx?.state!=='running'){onBlock();return false}
    if(!await enable()){onBlock();return false}
    if(turn!==ticket||performance.now()-at>500)return false;
    let b=clips.get(key);
    if(!b){
     const values=audio(key,44100);b=ctx.createBuffer(1,values.length,44100);
     b.copyToChannel(values,0);clips.set(key,b)
    }
    const s=ctx.createBufferSource(),amp=ctx.createGain();
    amp.gain.value=Math.max(0,Math.min(1,volume/100));s.buffer=b;
    s.connect(amp);amp.connect(ctx.destination);
    s.onended=()=>{s.disconnect();amp.disconnect();if(source===s)source=null};
    source=s;s.start();return true
   }catch{onBlock();return false}
  }
  return {enable,stop,play,ready:()=>ctx?.state==='running'}
 }
 return {keys,audio,player}
})();
if(typeof module!=='undefined')module.exports=StarAlert;
else if(typeof window!=='undefined')window.StarAlert=StarAlert;
