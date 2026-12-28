'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {spawn}=require('node:child_process')
const notes=require('./update-notes.json')
const {feed,sha,systemFetch}=require('./update-feed.cjs')
const {version}=notes
const pause=t=>new Promise(r=>setTimeout(r,t))
const history=notes.history.map(h=>({version:h.version,keys:h.changes.filter(row=>row[0]!=='baseline').map(row=>row[1])}))
const topics=new Set(['orientation','guide',...history.flatMap(h=>h.keys)])
function stateStore(dir){
 const file=path.join(dir,'updates.json')
 let cache={},events=[],viewed={}
 try{
  if(fs.lstatSync(file).isFile()&&fs.statSync(file).size<65536){
   const v=JSON.parse(fs.readFileSync(file,'utf8'))
   if(v?.version===1){
    if(v.cache&&typeof v.cache==='object'&&!Array.isArray(v.cache))cache=v.cache
    if(Array.isArray(v.events))events=v.events.slice(-32).filter(x=>typeof x?.code==='string'&&/^[a-z-]{1,24}$/.test(x.code)&&Number.isFinite(x.when))
    if(v.viewed&&typeof v.viewed==='object'&&!Array.isArray(v.viewed))viewed=v.viewed
   }
  }
 }catch{}
 // Preserve read state only as far back as the last change to that topic.
 const read=new Set(),pending=new Set(topics)
 for(const h of history){
  const keys=viewed[h.version]
  if(Array.isArray(keys))for(const k of keys)if(pending.has(k))read.add(k)
  pending.delete('guide');pending.delete('orientation')
  for(const k of h.keys)pending.delete(k)
 }
 function save(){
  try{
   fs.mkdirSync(dir,{recursive:true})
   viewed[version]=[...read]
   const tmp=file+'.'+crypto.randomBytes(5).toString('hex')
   fs.writeFileSync(tmp,JSON.stringify({version:1,viewed,cache,events:events.slice(-32)}),{flag:'wx',mode:0o600})
   fs.renameSync(tmp,file);return true
  }catch{return false}
 }
 return {cache,read,events,save,
  seen(k){if(!topics.has(k))return false;if(read.has(k))return true;read.add(k);return save()},
  log(code){events.push({when:Date.now(),code});if(events.length>32)events.shift();save()}}
}
function identity(root){
 try{
  const f=path.join(root,'StarLatitude.release')
  const folder=fs.lstatSync(root)
  if(!folder.isDirectory()||folder.isSymbolicLink())return ''
  const s=fs.lstatSync(f)
  if(!s.isFile()||s.isSymbolicLink()||s.nlink>1||s.size>=1024)return ''
  const rows=fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'').replace(/\r?\n$/,'').split(/\r?\n/)
  const [name,v,id]=rows
  if(rows.length===3&&name===notes.project&&version===v&&sha(id))return id
 }catch{}
 return ''
}
const workerProblems=new Set(['folder','package','install','install-parent','install-name','install-path','install-worker','install-backup'])
const localProblems=new Set(['install-access','install-link','install-extra','install-inventory','install-missing','install-change','wake-migrate','wake-invalid','wake-temp'])
function flag(code){throw Object.assign(new Error(code),{reason:code})}
function bootState(root){
 const nonce=process.env.SL_RELEASE_TRIAL,mode=process.env.SL_RELEASE_STATE
 delete process.env.SL_RELEASE_STATE
 delete process.env.SL_RELEASE_TRIAL
 if(!/^[a-f0-9]{32}$/.test(nonce||'')||!['restored','trial'].includes(mode))return null
 const dir=path.join(path.dirname(root),'.sl-stage-'+nonce)
 try{
  if(!fs.lstatSync(dir).isDirectory()||!fs.lstatSync(path.join(dir,'apply')).isFile())return null
 }catch{return null}
 return {dir,mode}
}
function ready(boot){
 if(!boot||boot.mode!=='trial')return false
 try{
  fs.writeFileSync(path.join(boot.dir,'healthy'),'1',{flag:'wx'});return true
 }catch{return false}
}
async function stageUpdate({root,source,manifest,engine,progress,busy,exit,mark,channel:requested,repair=false,control={},preflight}){
 // A separate, new sibling is required. Never rename an arbitrary directory,
 // a development checkout or the root of a drive.
 if(!source||identity(root)!==source||root===path.parse(root).root||!fs.lstatSync(root).isDirectory())flag('folder')
 if(path.basename(process.execPath).toLowerCase()!=='star latitude.exe')flag('install-name')
 const upstream=path.join(root,'resources','StarLatitude.Update.exe')
 let runner
 const known=require('../build/generated/runner.json')
 try{
  if(repair&&known.repairRunner)runner=Buffer.from(known.repairRunner,'base64')
  else runner=fs.readFileSync(upstream)
  if(crypto.createHash('sha256').update(runner).digest('hex')!==known.sha256)flag('helper')
 }catch{flag('helper')}
 const work=path.join(path.dirname(root),'.sl-stage-'+crypto.randomBytes(16).toString('hex'))
 try{fs.mkdirSync(work,{mode:0o700})}catch{flag('folder')}
 const worker=path.join(work,'runner.exe')
 const file=path.join(work,'release.zip')
 let applied=false,sub
 try{
  let logged=''
  const signal=control.abort?AbortSignal.any([control.abort.signal,AbortSignal.timeout(90*60*1000)]):undefined
  await engine.download(manifest,file,(p,relay,channel,detail)=>{
   const cn=channel==='CNB'
   if(relay&&logged!==channel){mark(cn?'cnb-zip':'relay-zip');logged=channel}
   progress(cn?'cnb-download':relay?'relay-download':'downloading',p,{...detail,channel})
  },signal,requested,control)
  if(signal?.aborted)flag('cancelled')
  progress('verifying',100)
  if(busy())flag('game')
  // The directory may have changed while the download was in progress.
  // No runner is started until a second read-only check succeeds.
  await preflight()
  if(signal?.aborted)flag('cancelled')
  if(busy())flag('game')
  fs.writeFileSync(worker,runner,{flag:'wx',mode:0o700})
  sub=spawn(worker,[String(process.pid),version,manifest.version,manifest.sha256,manifest.commit,...(repair?['repair']:[])],{cwd:work,windowsHide:true,detached:true,stdio:'ignore'})
  let failed=false
  sub.on('error',()=>{failed=true})
  sub.unref()
  const limit=Date.now()+5*60*1000
  while(!failed&&Date.now()<limit){
   let value=''
   try{value=fs.readFileSync(path.join(work,'status'),'ascii')}catch{}
   if(value==='ready'){
    if(busy())flag('game')
    progress('installing',100)
    mark('handover')
    fs.writeFileSync(path.join(work,'apply'),'1',{flag:'wx'})
    applied=true;exit();return
   }
   if(workerProblems.has(value))flag(value)
   if(sub.exitCode!==null)break
   await pause(200)
  }
  flag('helper')
 }finally{
  if(!applied){
   if(sub){try{fs.writeFileSync(path.join(work,'cancel'),'1',{flag:'wx'})}catch{}}
   // Only unlink a cancelled download. Keep diagnostic data for a failed worker.
   try{fs.unlinkSync(file)}catch{}
   try{fs.rmdirSync(work)}catch{}
  }
 }
}
function manager({app,session,net,dialog,window,log,busy,enabled}){
 const root=path.dirname(process.execPath),source=app.isPackaged?identity(root):''
 const saved=stateStore(app.getPath('userData'))
 const boot=app.isPackaged?bootState(root):null
 const engine=feed({version,revision:source,cache:saved.cache,partialDir:path.join(app.getPath('userData'),'verified-downloads'),allowMirror:()=>saved.cache.directOnly!==true,fetcher:systemFetch(net,session.fromPartition('sl-release'))})
 let info={state:'idle'},running=null,working=false,progress=null,problem='',confirmed=false
 let control=null,integrity=null
 const validRoute=v=>['auto','GitHub','CNB'].includes(v)
 const selection=()=>validRoute(saved.cache.route)?saved.cache.route:saved.cache.directOnly?'GitHub':'auto'
 const setRoute=v=>{
  if(!enabled()||!validRoute(v)||running)return frozen()
  if(working&&!control?.route?.(v))return frozen()
  saved.cache.route=v
  saved.cache.directOnly=v==='GitHub'
  if(!saved.save())problem='policy-error'
  else if(!working)problem=''
  send();return frozen()
 }
 function pauseDownload(){
  if(!enabled()||!working||!control?.route||!control?.abort)return false
  control.abort.abort();return true
 }
 const health=local=>({...local,canRepair:!!source&&!local.blocker&&identity(root)===source})
 async function scan(){
  if(!app.isPackaged||!enabled()||working||running||busy())return frozen()
  working=true;problem='';integrity={state:'scanning',checked:0,total:0};send()
  try{
   const local=await require('./update-integrity.cjs').inspect(root,{progress:part=>{integrity={state:'scanning',...part};send()}})
   integrity=health(local)
   mark(integrity.blocker||'scan-'+integrity.state)
  }catch{integrity={state:'inventory',blocker:'install-access',canRepair:false};mark('install-access')}
  finally{working=false;send()}
  return frozen()
 }
 function mark(code){log('update-'+code);saved.log(code)}
 const frozen=()=>({
  version,edition:notes.edition,history:notes.history,tourPending:!saved.read.has('orientation'),read:[...saved.read],events:saved.events.slice(-12),
  integrity,packaged:app.isPackaged,channel:selection(),switchable:!!control?.route,allowMirror:saved.cache.directOnly!==true,enabled:!!source&&app.isPackaged,boot:boot?.mode||'',busy:!!running||working,progress,problem,...info
 })
 function send(){
  if(!window.isDestroyed()&&!window.webContents.isDestroyed())window.webContents.send('update-changed',frozen())
 }
 function shown(){
  if(confirmed)return true
  confirmed=true
  if(boot?.mode==='restored')mark('restored')
  if(boot?.mode==='trial'&&ready(boot))mark('booted')
  return true
 }
 function check(){
  if(!enabled()||working)return frozen()
  if(running)return running
  problem='';progress=null
  info={state:'checking'}
  running=engine.check(selection()).then(r=>{info=r;if(r.viaRelay)mark(r.mirror==='CNB'?'cnb-feed':'relay-feed');if(r.relayFailed)mark('relay-failed');mark(r.state)},()=>{info={state:'offline'};mark('offline')})
  .then(()=>{running=null;send();return frozen()})
  send();return running
 }
 async function install(zh,channel=selection(),tag,repair=false){
  if(!['auto','GitHub','CNB'].includes(channel)||tag!==undefined&&tag!==info.manifest?.tag)return false
  if(!enabled()||!source||working||running)return false
  if(repair?(!integrity?.canRepair||!['damaged','inventory','intact'].includes(integrity.state)):info.state!=='available'||!info.manifest)return false
  let manifest=repair?null:info.manifest
  working=true;problem='';send()
  let snapshot
  async function preflight(){
   let local
   try{local=await require('./update-integrity.cjs').inspect(root,{structureOnly:true})}
   catch{integrity={state:'inventory',blocker:'install-access',canRepair:false};flag('install-access')}
   // A missing or unreadable list is not an authorization to move unknown
   // content. Same-build repair uses the server-signed archive's list and the
   // native runner still checks every entry before swap.
   const blocked=local.blocker||
    (!repair&&local.state==='inventory'?'install-inventory':'')||
    (!repair&&local.missing?'install-missing':'')
   if(blocked){
    integrity=health(local)
    flag(blocked)
   }
   if(!source||identity(root)!==source||snapshot!==undefined&&snapshot!==local.digest){
    integrity=null
    flag('install-change')
   }
   snapshot=local.digest
   // A structural pass must never be presented as a successful hash scan.
   if(integrity?.blocker||integrity?.digest!==local.digest)integrity=null
  }
  try{
   if(busy())flag('game')
   progress={step:'preparing',percent:0};send()
   await preflight()
   if(busy())flag('game')
   const v=repair?version:manifest.version
   const where=channel==='auto'?'':channel==='CNB'?(zh?'国内 CNB':'CNB'):'GitHub'
   const answer=await dialog.showMessageBox(window,repair?{type:'question',defaultId:0,cancelId:0,
    buttons:zh?['取消','修复并重启']:['Cancel','Repair and restart'],
    title:'Star Latitude',message:zh?'重新下载并修复星纬 '+version+'？':'Repair Star Latitude '+version+'?',
    detail:zh?'仅允许同版本、同构建的官方签名包。会下载完整压缩包，核对后重启。保留原文件夹，设置、航程和自选音频保持不变。':'Downloads the full signed ZIP for this exact build and restarts after verification. Your old folder, settings, flight logs and audio will be kept.'}:{type:'question',defaultId:0,cancelId:0,
    buttons:zh?['本次不更新','更新并重启']:['Not this time','Update and restart'],
    title:'Star Latitude',message:zh?(where?'从 '+where+' ':'')+'更新星纬至 '+v+'？':'Update Star Latitude to '+v+(where?' via '+where:'')+'?',
    detail:zh?'这是测试版本，建议慎重更新。请先备份设置，更新时仪表会暂时断开。需要回退时，先从托盘退出，再到同级 Star-Latitude-backup-… 目录运行旧版 Star Latitude.exe。':'Test build. Back up your settings before updating. Displays will briefly disconnect. To revert, quit from the tray and run Star Latitude.exe in the adjacent Star-Latitude-backup-… folder.'})
   if(answer.response!==1)return 'later'
   if(busy())flag('game')
   // A confirmation dialog may remain open while another operation writes.
   await preflight()
   if(busy())flag('game')
   if(repair){
    progress={step:'repair-check',percent:0};send()
    manifest=await engine.repairManifest(channel)
    if(busy())flag('game')
    // Resolving the signed same-build manifest is itself a network round trip.
    await preflight()
    if(busy())flag('game')
   }
   control={abort:new AbortController()}
   mark(repair?'repair-start':'download')
   await stageUpdate({root,source,engine,manifest,busy,mark,channel,repair,control,preflight,
    progress:(step,percent,details)=>{progress={step,percent,...details};send()},exit:()=>app.quit()})
   return true
  }catch(e){
   problem=e.reason==='cancelled'?'paused':e.code==='ENOSPC'?'disk-full':(workerProblems.has(e.reason)||localProblems.has(e.reason)||['game','invalid','helper','rate','build-mismatch','absent','offline','slow'].includes(e.reason))?e.reason:'failed'
   mark(problem);return false
  }finally{control=null;working=false;progress=null;send()}
 }
 function policy(allow){
  if(typeof allow!=='boolean'||working||running||!enabled())return frozen()
  saved.cache.directOnly=!allow;saved.cache.route=allow?'auto':'GitHub'
  if(!saved.save())problem='policy-error'
  else{problem='';mark(allow?'auto-channel':'direct-channel')}
  send();return frozen()
 }
 return {shown,read:frozen,check,install,policy,setRoute,pauseDownload,scan,repair:zh=>install(zh,selection(),undefined,true),seen:k=>saved.seen(k)}
}
// Background checks never initiate installation. Resume after sleep if a check is due.
function watchReleases({updates,canCheck,clock=Date.now,power,set=setInterval,clear=clearInterval}){
 const period=30*60*1000
 let next=clock()+period,stopped=false
 function due(){
  if(stopped||!canCheck())return
  const now=clock(),state=updates.read()
  if(state.busy)return
  const last=Number(state.checked)
  if(last>0&&last<=now&&last+period>now){next=last+period;return}
  if(now<next&&next-now<=period)return
  next=now+period
  void updates.check()
 }
 const timer=set(due,60000)
 timer.unref?.()
 power?.on('resume',due)
 return ()=>{stopped=true;clear(timer);power?.removeListener('resume',due)}
}
module.exports={manager,stateStore,identity,bootState,ready,watchReleases}
