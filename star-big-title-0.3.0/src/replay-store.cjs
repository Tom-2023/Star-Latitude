'use strict'
// Append-only journal. One 10 Hz timeline for both instruments, separate presentation tracks.
// Cut at a completed newline after an unclean shutdown. A seek reads just one checkpoint span.
const fs=require('node:fs'),path=require('node:path'),{randomBytes}=require('node:crypto')
const codec=require('./replay-codec.cjs')
const maxTime=24*60*60*1000, maxSize=512*1024*1024, span=10000, maxLine=32768
const sampleMs=100,header='StarLatitude.Instruments',version=1
const maskOf=mode=>mode==='both'?3:mode==='phone'?1:mode==='desktop'?2:0
const stamp=d=>[d.getFullYear(),d.getMonth()+1,d.getDate(),'-',d.getHours(),d.getMinutes(),d.getSeconds()].map(n=>n==='-'?n:String(n).padStart(2,'0')).join('')
const track=i=>i===0||i===1
const invalid=()=>{throw Error('invalid flight journal')}
// Lamp and seat transitions can occur between ordinary 100 ms gauge samples. Keep those frames.
const phase=x=>Number.isFinite(x)?(x>=1?2:x>0?1:0):null
function edge(m){
 const c=m?.context||{},l=c.lamps||{},q=m?.quantum||{},f=m?.flags||{},p=m?.location?.map||{},d=m?.defense||{}
 return [f.hasVehicle,c.motion,c.role,c.turret,c.missileKnown,c.specialist,c.game,
  l.misl,l.prox,l.hit,l.pwr,l.thr,l.shld,l.cool,l.qdrv,l.wpn,l.radr,
  d.shield===0,d.hull===0,f.shieldPowered,q.state,q.dest,phase(q.spool),phase(q.calibration),
  p.system,p.body,p.region,p.place,p.site,p.gate,m.location?.walkingArea].join('|')
}
function recorder({folder,panelSrc,change=()=>{},clock=()=>performance.now()}){
 let encode,live=null,last=null,issue='',latestFinish=Promise.resolve()
 function elapsed(){return Math.max(0,Math.round(clock()-live.start))}
 function started(){return Boolean(live)}
 function wants(device){return !!(live?.requested&maskOf(device))}
 function read(){
  const q=live||last
  return {active:!!live,mode:q?.mode||'both',length:live?elapsed():q?.length||0,kb:Math.round((q?.bytes||0)/1024),frames:q?.frames||0,seen:q?.seen||0,current:q?.mask||0,available:q?.available||0,present:q?.link?.[0]||0,last:last&&path.basename(last.file),issue}
 }
 function flush(state){
  if(!state.queue)return
  if(state.writer.writableLength>524288){state.queue='';if(live===state)stop('slow');return}
  state.writer.write(state.queue);state.queue=''
 }
 function line(row){
  const serialized=JSON.stringify(row)+'\n',n=Buffer.byteLength(serialized)
  if(n>maxLine||live.bytes+n>maxSize){stop('limit');return false}
  live.queue+=serialized;live.bytes+=n
  if(live.queue.length>32768)flush(live)
  return true
 }
 function anchor(ms){
  const q=live
  q.anchor=ms
  if(line([ms,'k',q.mask,...q.views,...q.frame])&&q.link&&live)line([ms,'s',...q.link])
 }
 function tick(){
  if(!live)return
  const ms=elapsed()
  if(ms>=maxTime||live.bytes>=maxSize-2*maxLine){stop('limit');return}
  if(live.mask&&ms-live.lastFrame>1700){
   live.mask=0;live.frame=[];live.prev=[];line([ms,'z'])
  }
  if(live&&ms-live.anchor>=span)anchor(ms)
  if(live&&ms-live.written>=800){live.written=ms;flush(live)}
 }
 function start(mode){
  if(live||!codec.modes.includes(mode))return false
  let writer
  try{
   encode??=codec.build(panelSrc)
   fs.mkdirSync(folder,{recursive:true})
   if(!fs.lstatSync(folder).isDirectory())throw Error()
   const file=path.join(folder,'SL-'+stamp(new Date())+'-'+randomBytes(3).toString('hex')+'.slrec')
   const fd=fs.openSync(file,'wx',0o600)
   writer=fs.createWriteStream(file,{fd,autoClose:true})
   const q=live={file,mode,requested:maskOf(mode),start:clock(),writer,written:0,bytes:0,queue:'',anchor:0,lastFrame:-Infinity,prev:[],frame:[],mask:0,seen:0,available:0,link:null,frames:0,views:[null,null],lastView:[-Infinity,-Infinity],lastPulse:[-Infinity,-Infinity]}
   issue=''
   writer.once('error',()=>{if(q===live)stop('disk');else if(q===last)issue='disk'})
   line([header,version,mode,sampleMs]);anchor(0);flush(q)
   q.timer=setInterval(tick,350);q.timer.unref()
   change();return true
  }catch{writer?.destroy();live=null;issue='disk';return false}
 }
 function stop(reason=''){
  if(!live)return latestFinish
  const q=live
  q.length=Math.min(maxTime,elapsed())
  clearInterval(q.timer)
  live=null;last=q;issue=reason
  if(!q.writer.destroyed){
   if(!['slow','disk'].includes(reason))q.queue+=JSON.stringify([q.length,'x'])+'\n'
   latestFinish=new Promise(resolve=>{
    q.writer.once('close',resolve)
    q.writer.end(q.queue)
   })
  }
  q.queue='';q.prev=[];q.frame=[];q.views=[]
  change()
  return latestFinish
 }
 // 's' only identifies active outputs and a finite link status. Never persist device IDs, hardware or the wall clock.
 function signal(mask,state){
  if(!live)return
  const q=live,status=codec.link(state),present=q.requested&mask
  if(!status||q.link&&q.link[0]===present&&q.link[1].kind===status.kind&&q.link[1].paired===status.paired)return
  const ms=elapsed()
  if(ms>=maxTime)return
  q.available|=present
  q.link=[present,status]
  const fresh=status.kind==='connected'?(q.mask&present):0
  if(fresh!==q.mask){
   q.mask=fresh
   if(!fresh){q.frame=[];q.prev=[]}
   if(!line(fresh?[ms,'d',fresh]:[ms,'z'])||!live)return
  }
  line([ms,'s',...q.link])
 }
 function frame(m,mask){
  if(!live)return
  const q=live,ms=elapsed(),present=q.requested&mask
  if(!present||ms>=maxTime||m?.source!=='live')return
  try{
   const fast=edge(m)
   if(ms-q.lastFrame<sampleMs-1&&q.mask===present&&q.edge===fast)return
   const data=encode.capture(m)
   q.edge=fast
   if(!data)return
   const row=[ms,'d',present]
   for(let i=0;i<data.length;i++){
    const s=JSON.stringify(data[i])
    if(q.prev[i]!==s){row.push(i,data[i]);q.prev[i]=s}
   }
   const keepalive=ms-q.lastDelta>=750
   q.frames++;q.lastFrame=ms;q.frame=data;q.seen|=present;q.available|=present
   if(q.mask!==present||row.length>3||keepalive){
    q.mask=present;q.lastDelta=ms
    if(ms-q.anchor>=span)anchor(ms)
    else line(row)
   }
  }catch{stop('input')}
 }
 function event(device,packet){
  if(!wants(device)||!packet||typeof packet!=='object')return
  const i=codec.tracks.indexOf(device)
  if(!track(i))return
  const q=live,ms=elapsed()
  if(ms>=maxTime)return
  if(packet.action){
   if(ms-q.lastPulse[i]<45)return
   const x=codec.pulse(packet.action)
   if(x){q.lastPulse[i]=ms;line([ms,'p',i,x])}
   return
  }
  if(ms-q.lastView[i]<20)return
  const v=codec.view(packet)
  if(!v||JSON.stringify(v)===JSON.stringify(q.views[i]))return
  q.lastView[i]=ms;q.views[i]=v
  line([ms,'v',i,v])
 }
 return {start,stop,read,started,wants,frame,event,signal,tick,latest:async()=>{await latestFinish;return last?.file}}
}
function openFile(p){
 if(typeof p!=='string'||!path.isAbsolute(p)||/^[/\\]{2}/.test(p)||!p.toLowerCase().endsWith('.slrec'))invalid()
 const st=fs.lstatSync(p)
 if(!st.isFile()||st.size<20||st.size>maxSize+maxLine)invalid()
 return fs.promises.open(p,'r')
}
async function open(file,panelSrc){
 const fd=await openFile(file)
 try{
  const st=await fd.stat()
  if(!st.isFile()||st.size>maxSize+maxLine)invalid()
  const schema=codec.build(panelSrc)
  let first=null,end=false,length=0,bytes=0,lineNo=0,mode='',allowed=0,seen=0,available=0
  const blocks=[],markers=[],initial=[null,null],chunk=Buffer.alloc(65536)
  let rest=Buffer.alloc(0),consumed=0
  while(bytes<st.size){
   const {bytesRead}=await fd.read(chunk,0,Math.min(chunk.length,st.size-bytes),bytes)
   if(!bytesRead)invalid()
   const scanned=Buffer.concat([rest,chunk.subarray(0,bytesRead)])
   let last=0,n
   while((n=scanned.indexOf(10,last))>=0){
    if(end||n-last>=maxLine||++lineNo>3000000)invalid()
    const src=scanned.toString('utf8',last,n)
    if(!first){
     first=JSON.parse(src)
     if(!Array.isArray(first)||first[0]!==header||first[1]!==version||!codec.modes.includes(first[2])||first[3]!==sampleMs)invalid()
     mode=first[2];allowed=maskOf(mode)
    }else{
     // Index without parsing the aircraft payload. Decode only the requested seek window.
     const m=/^\[(\d{1,8}),"([ksdvpjzx])"(?:,([0-3])(?:,.*)?|)\]$/.exec(src)
     if(!m||+m[1]<length||+m[1]>maxTime||lineNo===2&&(m[2]!=='k'||m[1]!=='0'))invalid()
     const [time,kind,who]=[+m[1],m[2],+m[3]]
     length=time
     if(kind==='k'){
      if(blocks.length>=9500)invalid()
      blocks.push({time,offset:consumed})
     }
     if(!blocks.length||consumed-blocks.at(-1).offset>4194304)invalid()
     if(kind==='x')end=true
     if(kind==='k'||kind==='d'||kind==='s'){
      if(!Number.isInteger(who)||(who&allowed)!==who)invalid()
      if(kind!=='s')seen|=who
      available|=who
     }
     if((kind==='v'||kind==='p')&&(!track(who)||!(allowed&(1<<who))))invalid()
     if(kind==='v'&&!initial[who])initial[who]=codec.view(JSON.parse(src)[3])||null
     if(kind==='p'&&markers.length<350&&(markers.length===0||time-markers.at(-1)>2000))markers.push(time)
    }
    consumed+=n-last+1;last=n+1
   }
   rest=Buffer.from(scanned.subarray(last))
   if(rest.length>=maxLine)invalid()
   bytes+=bytesRead
  }
  if(!blocks.length||end&&rest.length)invalid()
  const info={mode,length,seen,available,initial,complete:end,sampleMs,starts:blocks.map(b=>b.time),markers,keys:schema.keys}
  async function get(i){
   if(!Number.isInteger(i)||i<0||i>=blocks.length)invalid()
   const start=blocks[i].offset,size=(blocks[i+1]?.offset??consumed)-start
   if(size<1||size>4194304+maxLine)invalid()
   const b=Buffer.alloc(size)
   if((await fd.read(b,0,size,start)).bytesRead!==size)invalid()
   const list=[],lines=b.toString('utf8').split('\n')
   for(const str of lines){
    if(!str)continue
    const r=JSON.parse(str)
    if(!Array.isArray(r)||!Number.isInteger(r[0])||r[0]<blocks[i].time||r[0]>length)invalid()
    const [t,k,n]=r
    if(['k','s','d'].includes(k)&&(!Number.isInteger(n)||n<0||n>3||(n&allowed)!==n))invalid()
    if(k==='k'){
     if(list.length||r.length!==5&&r.length!==schema.keys.length+5||(n&&!r[5]&&r.length===5))invalid()
     list.push([t,k,n,...[0,1].map(j=>allowed&(1<<j)?codec.view(r[j+3])||null:null),...r.slice(5).map((v,index)=>schema.decode(index,v))])
    }else if(k==='s'){
     const status=codec.link(r[3])
     if(!status)invalid()
     list.push([t,k,n,status])
    }else if(k==='d'){
     if((r.length-3)%2||r.length>schema.keys.length*2+3)invalid()
     const delta=[t,k,n]
     for(let j=3;j<r.length;j+=2){
      const id=r[j]
      if(!Number.isInteger(id)||id<0||id>=schema.keys.length)invalid()
      delta.push(id,schema.decode(id,r[j+1]))
     }
     list.push(delta)
    }else if(k==='z'||k==='x'||k==='j')list.push([t,k])
    else if(k==='v'||k==='p'){
     if(!track(n)||!(allowed&(1<<n)))invalid()
     const x=k==='v'?codec.view(r[3]):codec.pulse(r[3])
     if(x)list.push([t,k,n,x])
    }else invalid()
   }
   if(!list.length||list[0][1]!=='k')invalid()
   return list
  }
  return {info,get,close:()=>fd.close()}
 }catch(err){await fd.close();throw err}
}
module.exports={recorder,open,maskOf,maxSize,maxTime,maxLine,header,version,sampleMs}
