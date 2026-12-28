'use strict'
const path=require('node:path'),fs=require('node:fs')
const {flightRecorder}=require('./flight-report.cjs')
const idRE=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
const fileRE=/^(\d{13})_([a-f0-9-]{36})\.slflight$/
const valid=o=>o&&typeof o.enabled==='boolean'&&Number.isInteger(o.months)&&(o.months===18||o.months>=12&&o.months<=1200&&o.months%12===0)&&
 (o.walkSpeed===null||Number.isFinite(o.walkSpeed)&&o.walkSpeed>=.1&&o.walkSpeed<=50)
function cutoff(now,months){
 const d=new Date(now),day=d.getDate()
 d.setDate(1);d.setMonth(d.getMonth()-months)
 const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate()
 d.setDate(Math.min(last,day))
 return d.getTime()
}
const routes=require('./flight-report-route.cjs')
function store({dir,os,tankFor,clock=Date.now,before=null,packaged=false}){
 const root=path.join(dir,'FlightReports'),file=path.join(root,'options.json')
 let options={enabled:true,months:18,walkSpeed:null},issue='',memory=new Map(),sweep=-1,ready=false
 const can=()=>os?.isEncryptionAvailable?.()===true
 const name=r=>String(r.start).padStart(13,'0')+'_'+r.id+'.slflight'
 const disk=filename=>path.join(root,filename)
 const atomic=(path,data)=>{
  const tmp=path+'.tmp'
  fs.writeFileSync(tmp,data,{mode:0o600})
  fs.renameSync(tmp,path)
 }
 try{
  fs.mkdirSync(root,{recursive:true})
  if(!fs.lstatSync(root).isDirectory())throw Error('folder')
  ready=true
  if(fs.existsSync(file)){
   const entry=JSON.parse(fs.readFileSync(file,'utf8'))
   if(!valid(entry))throw Error('invalid settings')
   options={enabled:entry.enabled,months:entry.months,walkSpeed:entry.walkSpeed}
  }
 }catch{issue='preferences';options.enabled=false}
 function list(){
  if(!ready)return []
  try{return fs.readdirSync(root,{withFileTypes:true}).filter(v=>v.isFile()&&fileRE.test(v.name)&&idRE.test(v.name.slice(14,50))).map(v=>v.name).sort().reverse()}
  catch{issue='read';return []}
 }
 function save(r){
  if(!idRE.test(r.id))return false
  if(!ready||!can()){
   memory.set(r.id,r);issue='memory';return true
  }
  try{
   const body=os.encryptString(JSON.stringify(r))
   if(body.length>24*1024*1024)throw Error('too large')
   atomic(disk(name(r)),body)
   memory.delete(r.id)
   if(!memory.size&&['write','memory'].includes(issue))issue=''
   return true
  }catch{issue='write';memory.set(r.id,r);return false}
 }
 function read(f){
  if(!can()){issue='memory';return null}
  try{
   const p=disk(f),st=fs.lstatSync(p)
   if(!st.isFile()||st.size>24*1024*1024)throw Error('type')
   const r=JSON.parse(os.decryptString(fs.readFileSync(p)))
   if(!r||name(r)!==f||!Number.isSafeInteger(r.end)||r.end<r.start||!['ships','events','transactions','contracts'].every(k=>Array.isArray(r[k])))throw Error('report')
   return r
  }catch{issue='read';return null}
 }
 const recorder=flightRecorder({tankFor,clock,save,before,packaged})
 recorder.configure(options)
 const usage=require('./flight-report-usage.cjs').usageStore({disk,can,atomic,os,clock,enabled:()=>options.enabled,recorder})
 function prune(now,force=false){
  if(!force&&now-sweep<86400000&&sweep>=0)return
  sweep=now
  if(issue==='preferences')return
  const oldest=cutoff(now,options.months)
  for(const [id,r]of memory)if(r.end<oldest)memory.delete(id)
  for(const f of list()){
   if(Number(f.slice(0,13))>=oldest||f===name(recorder.current()||{}))continue
   // Never delete unreadable/foreign files or a flight crossing the cutoff.
   const r=read(f)
   if(r&&r.end<oldest)try{fs.unlinkSync(disk(f))}catch{issue='write'}
  }
 }
 prune(clock())
 const find=id=>recorder.current()?.id===id?recorder.current():memory.get(id)||list().filter(f=>f.endsWith('_'+id+'.slflight')).map(read)[0]
 function amend(input){
  if(!idRE.test(input?.id)||!Number.isInteger(input.index)||input.index<0)return false
  const row=find(input.id)
  if(!row)return false
  if(input.type==='status'){
   if(!row.contracts[input.index]||!['completed','failed','unknown'].includes(input.value))return false
   row.contracts[input.index].status=input.value
  }else if(input.type==='payment'){
   const tx=row.transactions[input.index],to=input.value
   if(!tx||BigInt(tx.delta)<=0n||to!==null&&(!Number.isInteger(to)||to<0||!row.contracts[to]))return false
   tx.to=to
  }else if(!routes.amendVisit(row,input))return false
  return save(row)
 }
 async function query({range='last',id,start,end}={},atlas=false){
  let bounds
  if(atlas){
   bounds=range==='custom'?{start,end}:routes.bounds(range,clock())
   if(!bounds||![bounds.start,bounds.end].every(Number.isSafeInteger)||bounds.start<0||bounds.end<=bounds.start||range==='one'&&!idRE.test(id))return {ok:false}
  }
  const now=clock()
  prune(now)
  const minutes=Number(range)
  if(!atlas&&!['last','one','list','lastShip','1','3','7','30','90'].includes(range)||range==='one'&&!idRE.test(id))return {ok:false}
  const rows=[],pending=new Map(memory),active=recorder.current()
  if(active)pending.set(active.id,active)
  const files=new Set([...list(),...[...pending.values()].map(name)])
  const since=minutes>0?now-minutes*86400000:0
  let partial=false,scanned=0
  for(const f of [...files].sort().reverse()){
   const fid=f.slice(14,50),start=Number(f.slice(0,13))
   if(range==='one'&&fid!==id)continue
   if(atlas&&start>=bounds.end)continue
   if(!atlas&&start<since)break
   if(range==='list'){rows.push({id:fid,start});continue}
   // Historical lookup is user-initiated. Yield even when many records contain only walking.
   if(!atlas&&range==='lastShip'&&++scanned%6===0)await new Promise(r=>setImmediate(r))
   const r=pending.get(fid)||read(f)
   if(!r){partial=true;continue}
   if(!atlas&&range==='lastShip'&&!r.ships.length)continue
   // No player name, handles, raw frames or credentials in the UI.
   if(atlas&&r.end<bounds.start)break
   rows.push(structuredClone(atlas?routes.clip(r,bounds.start,bounds.end):{...r,live:r===active&&recorder.active()}))
   if(range==='one'||range==='last'||range==='lastShip')break
   if(rows.length%8===0)await new Promise(r=>setImmediate(r))
  }
  return {ok:true,desktop:usage.summary(),options:{...options},rows,partial,issue:issue||(!can()?'memory':''),now}
 }
 function configure(next){
  if(!valid(next)||!ready)return false
  const updated={enabled:next.enabled,months:next.months,walkSpeed:next.walkSpeed}
  if(updated.months<options.months&&next.shorten!==true)return false
  try{atomic(file,JSON.stringify(updated))}catch{issue='preferences';return false}
  if(issue==='preferences')issue=''
  recorder.configure(updated);options=updated;prune(clock(),true)
  return true
 }
 function erase(id){
  if(!idRE.test(id)||recorder.current()?.id===id)return false
  const f=list().find(f=>f.endsWith('_'+id+'.slflight'))
  if(!f&&!memory.has(id))return false
  try{if(f)fs.unlinkSync(disk(f));memory.delete(id);return true}catch{return false}
 }
 function observe(raw,now=clock()){
  if(!options.enabled)return
  try{prune(now);recorder.observe(raw,now)}catch{issue='sample';recorder.gap()}
 }
 async function run(action,args){
  try{
   if(action==='read')return await query(args)
   if(action==='clearUsage')return {ok:args?.confirm===true&&usage.reset()}
   if(action==='atlas')return await query(args,true)
   if(action==='configure')return {ok:configure(args)}
   if(action==='amend')return {ok:amend(args)}
   if(action==='erase')return {ok:erase(args?.id)}
  }catch{}
  return {ok:false}
 }
 return {observe,run,control:usage.record,gap:recorder.gap,close:recorder.close,flush:recorder.flush}
}
// No path, handle, recipient or URL is accepted from the page. Only request
// the registered client, after the user explicitly chose its share button.
async function shareToClient(app,shell,target){
 const uri=target==='qq'?'tencent://':target==='wechat'?'weixin://':null
 if(!uri)return false
 try{
  const {path:exe}=await app.getApplicationInfoForProtocol(uri)
  const allow=target==='qq'?['qq.exe','qqnt.exe']:['wechat.exe','weixin.exe']
  if(!allow.includes(path.win32.basename(exe).toLowerCase()))return false
  await shell.openExternal(uri)
  return true
 }catch{return false}
}
const sharePages=Object.freeze({
 xhs:'https://creator.xiaohongshu.com/publish/publish',
 x:'https://x.com/compose/post',
 bilibili:'https://t.bilibili.com/',
 douyin:'https://creator.douyin.com/creator-micro/content/upload',
 facebook:'https://www.facebook.com/',
 reddit:'https://www.reddit.com/submit',
 youtube:'https://studio.youtube.com/',
 tiktok:'https://www.tiktok.com/tiktokstudio'
})
async function writeExport({app,win,dialog,shell,imageTools},arg){
 let ext,body
 try{
  const site=typeof arg?.shareTo==='string'&&Object.hasOwn(sharePages,arg.shareTo)?sharePages[arg.shareTo]:null
  if(arg?.shareTo==='youtube'||arg?.shareTo==='tiktok'){
   await shell.openExternal(site)
   return {ok:true}
  }
  if(arg?.copyImage!==undefined||arg?.shareTo!==undefined){
   if(!site&&arg.shareTo!==undefined&&!['qq','wechat'].includes(arg.shareTo))return {ok:false}
   if(!(arg.copyImage instanceof Uint8Array)||arg.copyImage.byteLength<45||arg.copyImage.byteLength>20000000)return {ok:false}
   const data=Buffer.from(arg.copyImage)
   if(data.subarray(0,16).toString('hex')!=='89504e470d0a1a0a0000000d49484452')return {ok:false}
   const width=data.readUInt32BE(16),height=data.readUInt32BE(20)
   if(!width||!height||width>4096||height>4096||width*height>12000000)return {ok:false}
   const {nativeImage,clipboard}=imageTools||require('electron')
   const image=nativeImage.createFromBuffer(data)
   if(!image||image.isEmpty()||image.getSize().width!==width||image.getSize().height!==height)return {ok:false}
   clipboard.writeImage(image)
   const opened=site?await shell.openExternal(site).then(()=>true,()=>false):
    arg.shareTo?await shareToClient(app,shell,arg.shareTo):false
   return {ok:true,copied:true,opened}
  }
  if(typeof arg?.text==='string'&&arg.text.length>0&&arg.text.length<16000000){
   ext='txt';body=Buffer.from('\ufeff'+arg.text,'utf8')
  }else if(arg?.gif instanceof Uint8Array&&arg.gif.byteLength>=32&&arg.gif.byteLength<=100000000){
   body=Buffer.from(arg.gif)
   const w=body.readUInt16LE(6),h=body.readUInt16LE(8)
   // Same pixel budget for both orientations.
   if(body.toString('latin1',0,6)!=='GIF89a'||body.at(-1)!==59||!w||!h||Math.max(w,h)>1920||Math.min(w,h)>1200)return {ok:false}
   ext='gif'
  }else if(Array.isArray(arg?.sheets)&&arg.sheets.length>=1&&arg.sheets.length<=128){
   let total=0
   const files={}
   for(const [i,sheet]of arg.sheets.entries()){
    if(!(sheet instanceof Uint8Array)||sheet.byteLength>20000000||(total+=sheet.byteLength)>170000000)return {ok:false}
    const data=Buffer.from(sheet)
    if(data.length<24||data.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||data.readUInt32BE(16)>4096||data.readUInt32BE(20)>15000)return {ok:false}
    files['flight-'+String(i+1).padStart(3,'0')+'.png']=data
   }
   ext=arg.sheets.length===1?'png':'zip'
   body=ext==='png'?Object.values(files)[0]:require('./support.cjs').zip(files,Date.now())
  }else return {ok:false}
  const label=arg.kind==='ticket'?'Daily-Draw-':arg.kind==='chart'?'Chart-':arg.kind==='report'?'Flight-Report-':''
  const name='Star-Latitude-'+label+new Date().toISOString().replace(/[:T]/g,'-').slice(0,19)+'.'+ext
  const r=await dialog.showSaveDialog(win,{defaultPath:path.join(app.getPath('downloads'),name),filters:[{name:ext.toUpperCase(),extensions:[ext]}]})
  if(r.canceled)return {ok:false,canceled:true}
  if(path.extname(r.filePath).toLowerCase()!=='.'+ext)return {ok:false}
  await fs.promises.writeFile(r.filePath,body,{mode:0o600})
  try{shell.showItemInFolder(r.filePath)}catch{return {ok:true,revealed:false}}
  return {ok:true}
 }catch{return {ok:false}}
}
module.exports={store,writeExport,cutoff}
