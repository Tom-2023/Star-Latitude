'use strict'
const path=require('node:path'),fs=require('node:fs')
const {lines,makers}=require('./crew-lines.cjs')
const {detector}=require('./crew-events.cjs')
const {chime}=require('./flight-chimes.cjs')
// One pre-encoded Opus file per utterance. Only keep offsets in memory.
const indexes=new Map()
function take(id){
 const m=/^(anchor|precision|horizon|nourish|professor|robot)-(en|zh)-[a-z0-9-]{1,80}$/.exec(id)
 if(!m)return
 const bank=(m[1]==='robot'?'anchor':m[1])+'-'+m[2]
 const file=path.join(__dirname,'voices','fleet',bank+'.slv')
 let fd
 try{
  fd=fs.openSync(file,'r')
  const read=(pos,len)=>{
   const b=Buffer.alloc(len)
   if(fs.readSync(fd,b,0,len,pos)!==len)throw Error('format')
   return b
  }
  let ix=indexes.get(bank)
  if(!ix){
   const header=read(0,8),len=header.readUInt32LE(4)
   if(header.toString('ascii',0,4)!=='SLV1'||!len||len>160000)return
   ix={records:JSON.parse(read(8,len).toString('ascii')),offset:8+len}
   indexes.set(bank,ix)
  }
  const row=ix.records[id]
  if(!Array.isArray(row)||row.length!==3||!row.every(Number.isSafeInteger))return
  const [offset,len,samples]=row
  if(offset<0||len<50||len>524288||samples<160||samples>640000)return
  const opus=read(ix.offset+offset,len)
  if(opus.toString('ascii',0,4)!=='OggS'||opus.indexOf('OpusHead')!==28)return
  return {opus,samples}
 }catch{return}
 finally{if(fd!==undefined)fs.closeSync(fd)}
}
async function render(event,lang,_speech,read=take,config={}){
 const texts=lines(event)
 if(!texts.length||!['zh','en'].includes(lang))throw Error('format')
 const fx=['pa','radio','dry'].includes(config.fleetEffect)?config.fleetEffect:event.effect||'pa'
 const tempo=lang==='en'?100:[100,115,130,145].includes(config.fleetTempo)?config.fleetTempo:115
 const parts=[],cues=[]
 let samples=0
 function add(data){
  const raw=Buffer.isBuffer(data)
  if(!raw&&!data?.opus)throw Error('missing')
  const count=raw?data.length/2:data.samples
  if(!Number.isSafeInteger(count)||count<1)throw Error('format')
  parts.push({at:samples/16000,...(raw?{pcm:data.toString('base64')}:{opus:data.opus.toString('base64')})})
  samples+=count
 }
 if(event.key==='gate'){add(Buffer.from(chime,'base64'));samples+=1600}
 for(const [i,p] of texts.entries()){
  const at=samples/16
  add(read([event.voice,lang,p.id.toLowerCase(),fx,tempo].join('-')))
  if(i<texts.length-1)samples+=1600
  cues.push({zh:p.zh,en:p.en,at:Math.floor(at),until:Math.ceil(samples/16)})
 }
 if(samples>650000)throw Error('size')
 const [nameZh,nameEn,color]=makers[event.maker]
 return {parts,saved:true,cues,header:{nameZh,nameEn,color},ms:Math.ceil(samples/16)}
}
function bridge({get,clock,launch,halt,nowPlaying,busy,hold=()=>{},presentation,resolve}){
 const sensor=detector(resolve)
 let held=false,at=0,fresh=false,silence=0,hasSeat=false,gate=null
 function delay(ms){
  if(!held&&!ms)return
  if(ms&&held&&clock()-at<1200)return
  held=!!ms;at=clock()
  hold(Math.min(15000,Math.max(0,ms)))
 }
 function stop(){
  gate=null;fresh=hasSeat=false;sensor.clear();halt();delay(0);silence=0
 }
 function done(key){
  if(key==='safety')delay(0)
 }
 function start(e){
  const active=nowPlaying()
  if(busy(e)||e.weight<3&&(active||clock()<silence))return false
  if(active&&(active.weight>e.weight||active.weight===e.weight&&active.n!=null&&active.n<=e.n))return false
  if(e.key==='safety')delay(14000)
  if(e.key.startsWith('weak'))sensor.consumed(e.key)
  launch(e);return true
 }
 function control({id,source}={}){
  if(!['display','phone','deck','ask','speech'].includes(source)||!fresh)return
  const e=sensor.control(id,clock(),get())
  if(e)start(e)
 }
 function warning(key,ms){
  if(/^welcome/.test(key)){
   sensor.greeting(clock(),ms)
   silence=clock()+ms+160
   if(nowPlaying()?.key!=='safety')halt()
  }
 }
 function observe(raw){
  const cfg=get()
  const out=sensor.tick(raw,cfg,clock(),presentation?.())
  if(!out)return
  if(out.stop){halt();delay(0);gate=null}
  fresh=!!out.fields
  hasSeat=fresh
  if(!fresh)return
  if(out.waiting||nowPlaying()?.key==='safety')delay(14000)
  const event=out.events[0]
  if(event)start(event)
  if(!out.waiting&&nowPlaying()?.key!=='safety')delay(0)
  if(gate&&clock()>gate)gate=null
  if(gate&&!out.waiting&&!event&&cfg.fleetGate&&start({...out.fields,key:'gate',weight:2}))gate=null
 }
 function requestGate(){
  if(!get().fleetGate||!sensor.ship(clock())||sensor.ship(clock()).ground)return false
  gate=clock()+18000;return true
 }
 function leaveGate(){gate=null;if(nowPlaying()?.key==='gate')halt()}
 function change(field){
  if(field==='fleetSubtitles')return
  if(field==='fleetVoice'||field==='fleetWording'||field==='fleetMaker'||field==='fleetSeats'||field==='fleetSafety'){
   if(nowPlaying()?.key==='safety')sensor.resetStatus('safety')
  }
  if(['fleetFrequency','fleetSteps','fleetHull','fleetDamage','fleetCaution'].includes(field)){
   sensor.resetStatus('hull');sensor.resetStatus('shields')
  }
  if(field==='fleetGate')gate=null
  halt();delay(0)
 }
 return {stop,done,control,warning,observe,change,requestGate,leaveGate,
  pending:()=>!!(hasSeat&&(held||gate||nowPlaying())),live:()=>sensor.ship(clock())}
}
module.exports={render,bridge}
