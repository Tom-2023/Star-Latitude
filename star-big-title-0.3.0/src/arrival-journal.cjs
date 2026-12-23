'use strict'
// Only allow listed event types and public place keys. Never log the raw location hierarchy.
const fs=require('node:fs'),path=require('node:path')
const allowed=new Set('location qt-no-target qt-unmapped qt-await-range qt-target qt-exit qt-unconfirmed arrival-planned arrival-range arrival-confirmed arrival-merged station-repeat surface-hierarchy replay-hook replay-request replay-empty title-no-focus title-request title-ready title-skipped title-drop title-failed title-queued'.split(' '))
const catalog=require('./data/locations.json')
const tags=new Set('empty known-label other station planet surface nyx active busy lost disabled shortcut tray no-place no-focus expired menu travel changed renderer load first second unknown valid none'.split(' '))
function journal(folder,support){
 const file=path.join(folder,'arrival-check.jsonl')
 let last='',lastAt=0,bytes=0,disabled=false
 try{fs.mkdirSync(folder,{recursive:true});if(fs.existsSync(file)){if(!fs.lstatSync(file).isFile())disabled=true;else bytes=fs.statSync(file).size}}catch{disabled=true}
 return (name,tag='')=>{
  if(!allowed.has(name))return
  const code=Object.hasOwn(catalog,tag)||tags.has(tag)?tag:'other'
  const k=name+'/'+code,now=Date.now()
  if(k===last&&now-lastAt<850)return
  last=k;lastAt=now;support?.mark(name,code)
  if(disabled)return
  const line=JSON.stringify({utc:new Date(now).toISOString(),event:name,code})+'\n'
  if(bytes+line.length>1024*1024){
   try{fs.renameSync(file,file+'.previous');bytes=0}catch{disabled=true;return}
  }
  bytes+=line.length
  fs.appendFile(file,line,()=>{})
 }
}
module.exports={journal}