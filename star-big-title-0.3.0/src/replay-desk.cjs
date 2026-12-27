'use strict'
const path=require('node:path')
const {recorder,open}=require('./replay-store.cjs')
const {create:createOBS}=require('./obs-source.cjs')
function create({dir,win,app,enabled,panels,zh}){
 const panelSrc=app.isPackaged?path.join(path.dirname(process.execPath),'Instruments','runtime','resources','app','src'):path.resolve(__dirname,'../../MERIDIAN-1.2/app/src')
 const obs=createOBS({dir})
 const folder=path.join(dir,'Instruments')
 let launching=false,closing=false,ready=false,watcher=null
 const tracks=recorder({folder,panelSrc,change:()=>{try{panels()?.replayWatch?.()}catch{}}})
 const read=(problem,ok=!problem)=>({ok,problem,recording:tracks.read(),output:obs.read()})
 async function run(action,value){
  if(!enabled()||closing)return null
  if(!ready){
   ready=true
   try{await obs.resume()}catch{}
  }
  if(action==='read')return read()
  if(launching)return read('busy')
  launching=true
  try{
   if(action==='start'){
    if(tracks.started()||!['phone','desktop','both'].includes(value))return read('invalid')
    return tracks.start(value)?read():read('disk')
   }
   if(action==='stop'){await tracks.stop();return read(tracks.read().issue||undefined)}
   if(action==='route')return await obs.route(value)?read():read(obs.read().failure||'invalid')
   if(action==='test')return obs.test()?read():read(obs.read().clients?'busy':'noSource')
   if(action==='rotate')return await obs.rotate()?read():read('disk')
   if(action==='copy'){
    if(!obs.url())return read('noSource')
    require('electron').clipboard.writeText(obs.url())
    return read()
   }
   if(action==='folder'){
    const fs=require('node:fs')
    fs.mkdirSync(folder,{recursive:true})
    if(!fs.lstatSync(folder).isDirectory())return read('disk')
    const error=await require('electron').shell.openPath(folder)
    return read(error?'disk':undefined)
   }
   if(action==='open'||action==='latest'){
    let file
    if(action==='latest')file=await tracks.latest()
    else{
     const result=await require('electron').dialog.showOpenDialog(win,{
      title:zh()?'回放星纬双端记录':'Replay instruments',
      properties:['openFile','dontAddToRecent'],filters:[{name:'Star Latitude',extensions:['slrec']}],defaultPath:folder
     })
     if(result.canceled||!result.filePaths.length)return read()
     file=result.filePaths[0]
    }
    if(!file||closing||!enabled())return read('file')
    let archive
    try{
     archive=await open(file,panelSrc)
     if(closing||!enabled()){await archive.close();return null}
     const old=watcher
     const viewer=await require('./replay-player.cjs').show({archive,panelSrc,folder,zh:zh(),win})
     old?.close();watcher=viewer
     return read()
    }catch{await archive?.close().catch(()=>{});return read('file')}
   }
   return read('invalid')
  }catch{return read('error')}
  finally{launching=false}
 }
 async function locate(id,value){
  if(!enabled()||closing||launching)return {reason:'busy'}
  if(!watcher?.isOpen()){
   // An explicit seek can open the latest saved session. A missing viewer
   // must not create markers, start a recording, or select an arbitrary file.
   if(id==='desk.mark')return {reason:'closed'}
   const report=await run('latest')
   if(!report?.ok||!watcher?.isOpen())return {reason:'file'}
  }
  if(!enabled()||closing)return {reason:'closed'}
  return watcher.voice(id,value)
 }
 return {run,tracks,locate,focused:()=>!!watcher?.focused(),local:obs.local,publish:obs.publish,caption:obs.caption,
  close(){closing=true;obs.stop();watcher?.close();return tracks.stop()}}
}
module.exports={create}
