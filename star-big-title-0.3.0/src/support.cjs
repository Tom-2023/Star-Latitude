// Star Latitude. One local session. Only a user-reviewed summary can open an issue draft.
'use strict'
const fs=require('node:fs'),path=require('node:path'),{crc32,deflateRawSync}=require('node:zlib')
const stamp=n=>new Date(n).toISOString()
function zip(files,now){
 const out=[],index=[];let offset=0
 const t=new Date(now),time=(t.getHours()<<11)|(t.getMinutes()<<5)|(t.getSeconds()>>1),date=((t.getFullYear()-1980)<<9)|((t.getMonth()+1)<<5)|t.getDate()
 for(const [name,body] of Object.entries(files)){
  const n=Buffer.from(name),v=Buffer.from(body),z=deflateRawSync(v),entry=Buffer.alloc(30)
  entry.writeUInt32LE(0x04034b50);entry.writeUInt16LE(20,4);entry.writeUInt16LE(0x800,6);entry.writeUInt16LE(8,8);entry.writeUInt16LE(time,10);entry.writeUInt16LE(date,12)
  entry.writeUInt32LE(crc32(v),14);entry.writeUInt32LE(z.length,18);entry.writeUInt32LE(v.length,22);entry.writeUInt16LE(n.length,26)
  const idx=Buffer.alloc(46);idx.writeUInt32LE(0x02014b50);idx.writeUInt16LE(20,4);entry.copy(idx,6,4);idx.writeUInt32LE(offset,42)
  out.push(entry,n,z);index.push(idx,n);offset+=entry.length+n.length+z.length
 }
 const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(index.length/2,8);end.writeUInt16LE(index.length/2,10)
 end.writeUInt32LE(index.reduce((n,b)=>n+b.length,0),12);end.writeUInt32LE(offset,16)
 return Buffer.concat([...out,...index,end])
}
const word=/^[A-Za-z0-9_.-]{1,80}$/
const events=new Set(['link','state','heartbeat','action','power-check','performance','door-check','phone','supported','mapping-error','failure'])
const signals=new Set('kind role mode locomotion game maker system level quantum gear door lock vtol qdrive missile from key reply type before'.split(' '))
const flags=new Set('debug menu vehicle coupled position wallet tracked local'.split(' '))
const arrays=new Set('buttons fields relevant'.split(' '))
function clean(row){
 if(!row||!events.has(row.event)||!Number.isFinite(Date.parse(row.utc)))return null
 const out={utc:stamp(Date.parse(row.utc)),event:row.event}
 for(const [k,v] of Object.entries(row)){
  if(flags.has(k)&&typeof v==='boolean'||signals.has(k)&&typeof v==='string'&&word.test(v))out[k]=v
  if(['hz','listed','seq','elapsedMs','clientFps','frameMs','mainMs','renderMs','gpuMs','pingMs','lossPct', 'serverFps','serverMaxMs','serverHitches','gapMs','panelLagMs','intervalMs','samples'].includes(k)&&Number.isFinite(v))out[k]=v
  if(arrays.has(k)&&Array.isArray(v))out[k]=v.filter(x=>typeof x==='string'&&word.test(x)).slice(0,160)
  if(k==='power'&&v&&typeof v==='object')out.power=Object.fromEntries(Object.entries(v).filter(([n,a])=>/^(main|engine|shield|weapon|life|cooling|gravity|sensors|shieldGen|emitters)$/.test(n)&&typeof a==='boolean'))
 }
 return out
}
const {isMainThread,Worker,workerData,parentPort}=require('node:worker_threads')
const diagnostics=require('./report-data.cjs')
const hardware=require('./device-profile.cjs')
function collect({folder,version,display,now,start,activity,omitted,game,zh,device}){
  const logs=[];let skipped=0
  for(const f of ['flight-check.jsonl.previous','flight-check.jsonl']){
   try{
    const full=path.join(folder,f),st=fs.lstatSync(full)
    if(!st.isFile()||st.size>6*1024*1024){skipped++;continue}
    for(const line of fs.readFileSync(full,'utf8').split(/\r?\n/)){
     if(!line)continue
     try{
      const row=clean(JSON.parse(line))
      if(row&&Date.parse(row.utc)>=start&&Date.parse(row.utc)<=now)logs.push(row)
     }catch{skipped++}
    }
   }catch(e){if(e.code!=='ENOENT')skipped++}
  }
  const lines=a=>a.map(v=>JSON.stringify(v)).join('\n')+'\n'
  const report={product:'Star Latitude',version:version,fromUTC:stamp(start),untilUTC:stamp(now),platform:process.platform,arch:process.arch,electron:process.versions.electron,display:{width:display.w,height:display.h,scale:display.dpr},consoleEvents:activity.length,panelEvents:logs.length,skipped,limited:omitted||skipped>0}
  const draft=diagnostics.summary({report,logs,activity},game,zh)
  const files={'report.json':JSON.stringify(report,null,2),'console.jsonl':lines(activity),'instruments.jsonl':lines(logs),
    'game-events.json':JSON.stringify(game||{state:'excluded'},null,2),'local-only.txt':diagnostics.summary({report,logs,activity},game,zh,true).body,
    'github-preview.txt':draft.title+'\r\n'+draft.body,
    'READ-ME.txt':'Star Latitude / local diagnostics only\r\nUTC times. App events cover this run and available display records. Game.log is a separate optional source, possibly from an earlier game session. Times there are relative to its first available event. No raw game lines, chat, player names, network addresses or balance records. Only github-preview.txt is available to the issue composer. Keep this ZIP local. Share only the reviewed, public preview.\r\n'}
  // User-edited, optional details belong in the local archive only.
  const devices=hardware.sanitize(device)
  if(Object.keys(devices).length)files['device-info.json']=JSON.stringify({source:'optional / user-editable',fields:devices},null,2)
  return {draft,zip:zip(files,now),origin:game?{channel:game.channel||'',manual:!!game.manual,modifiedUTC:game.modifiedUTC||''}:null,game:game?.state||'excluded',prior:!!game?.endUTC&&Date.parse(game.endUTC)<start,truncated:!!game?.truncated,events:logs.length,entries:activity.length}
}
async function prepare(job){
 const game=job.withGame?await diagnostics.gameLog(job.appData,job.manual):null
 return collect({...job,game})
}
if(!isMainThread&&workerData?.sl==='report'){
 prepare(workerData).then(result=>parentPort.postMessage(result),()=>parentPort.postMessage(null))
}
function offThread(job){
 return new Promise((resolve,reject)=>{
  const thread=new Worker(__filename,{workerData:{...job,sl:'report'}})
  const timeout=setTimeout(()=>{thread.terminate();reject(Error('timeout'))},22000)
  thread.once('message',msg=>{clearTimeout(timeout);if(msg)resolve(msg);else reject(Error('report'))})
  thread.once('error',e=>{clearTimeout(timeout);reject(e)})
  thread.once('exit',()=>{clearTimeout(timeout);reject(Error('exit'))})
 })
}
function session(start=Date.now()){
 let activity=[],omitted=false
 function mark(kind,detail=''){
  const code=word.test(detail)?detail:''
  if(!word.test(kind))return
  activity.push({utc:stamp(Date.now()),event:kind,code})
  if(activity.length>50000){omitted=true;activity=activity.slice(-49000)}
 }
 let generation=0,body=null,manual=null
 const discard=()=>{generation++;body=null;manual=null}
 function pack(folder,app,display,now=Date.now()){
  return collect({folder,version:app.getVersion(),display,now,start,activity,omitted,game:null,zh:true}).zip
 }
 async function preview(win,lang,display,action,device){
  if(!['auto','choose','off','rescan'].includes(action))return null
  if(action==='rescan')manual=null
  const {app,dialog}=require('electron')
  const zh=lang==='zh',id=++generation
  body=null
  if(action==='choose'){
   const answer=await dialog.showOpenDialog(win,{title:zh?'选择星际公民 Game.log':'Choose Star Citizen Game.log',properties:['openFile'],filters:[{name:'Game.log',extensions:['log']}]})
   if(id!==generation)return null
   if(!answer.canceled&&answer.filePaths[0])manual=answer.filePaths[0]
  }
  const appData=app.getPath('appData')
  const job={appData,folder:path.join(appData,'Star Latitude Instruments'),display,now:Date.now(),version:app.getVersion(),start,activity:[...activity],omitted,zh,withGame:action!=='off',manual,device:hardware.sanitize(device)}
  try{
   // Parsing long logs and deflating the ZIP must not stall live display frames.
   const result=await offThread(job)
   if(id!==generation)return null
   const {draft,game,prior,truncated,events,entries}=result
   body={id,draft,zip:Buffer.from(result.zip),until:Date.now()+15*60*1000}
   return {id,...draft,origin:result.origin,game,prior,truncated,events,entries}
  }catch{return null}
 }
 const valid=id=>!!body&&Number.isSafeInteger(id)&&body.id===id&&Date.now()<body.until
 async function issue(id,consent){
  if(!valid(id)||consent!==true)return false
  try{await require('electron').shell.openExternal(diagnostics.issue(body.draft));return true}catch{return false}
 }
 async function save(win,lang,display,id){
  if(id!==undefined&&!valid(id))return 'expired'
  const snapshot=id===undefined?null:body.zip
  const {app,dialog,shell}=require('electron')
  const selected=await dialog.showSaveDialog(win,{title:lang==='zh'?'保存本次运行诊断包':'Save diagnostics for this run',defaultPath:path.join(app.getPath('downloads'),'Star-Latitude-'+stamp(Date.now()).slice(0,19).replaceAll(':','-')+'.zip'),filters:[{name:'ZIP',extensions:['zip']}],properties:['showOverwriteConfirmation']})
  if(selected.canceled||!selected.filePath)return 'cancel'
  if(path.extname(selected.filePath).toLowerCase()!=='.zip')return 'error'
  try{
   const data=snapshot||pack(path.join(app.getPath('appData'),'Star Latitude Instruments'),app,display)
   await fs.promises.writeFile(selected.filePath,data,{mode:0o600})
   shell.showItemInFolder(selected.filePath);return 'saved'
  }catch{return 'error'}
 }
 return {mark,pack,save,preview,issue,discard}
}
module.exports={session,clean,offThread,collect,zip};
