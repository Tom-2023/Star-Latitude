'use strict'
// Electron must read the archive as a file; fs would treat app.asar as a directory.
const fs=process.versions.electron?require('original-fs'):require('node:fs')
const p=fs.promises,path=require('node:path'),crypto=require('node:crypto')
const required=['Star Latitude.exe','StarLatitude.release','resources/app.asar','resources/StarLatitude.Update.exe','Instruments/runtime/resources/app/src/panel-session.cjs']
const hash=()=>crypto.createHash('sha256')
function invalid(){throw Object.assign(Error('inventory'),{reason:'inventory'})}
function parse(bytes){
 const rows=[],names=new Set(['sha256.txt']),dirs=new Set()
 if(!bytes.length||bytes.length>=8*1024*1024)invalid()
 for(const line of new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/\r?\n$/,'').split(/\r?\n/)){
  const fields=/^([a-f0-9]{64})  (.{1,1024})$/u.exec(line)
  if(!fields||rows.length>=29998)invalid()
  const [,sha256,name]=fields,parts=name.split('/')
  if(names.has(name.toLowerCase())||parts.some(s=>!s||s.length>245||/[\\:*?"<>|\x00-\x1f]|[. ~]$/u.test(s)||/^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i.test(s)))invalid()
  const key=name.toLowerCase()
  if(dirs.has(key))invalid()
  let parent=''
  for(const part of parts.slice(0,-1)){
   parent=(parent?parent+'/':'')+part.toLowerCase()
   if(names.has(parent))invalid()
   dirs.add(parent)
  }
  names.add(key);rows.push({name,parts,sha256})
 }
 if(!required.every(n=>names.has(n.toLowerCase())))invalid()
 return rows
}
// Match UpdateRunner.CheckTree. An unlisted directory is one finding, even when
// empty. Do not inspect a user's unrelated subtree or follow directory links.
const labels=['install-link','install-access','wake-invalid','wake-temp','wake-migrate','install-extra']
const wake='resources/wake-kws'
const legacyTemp=/^resources\/(?:\.wake-import-[0-9a-f]{32}|\.wake-stage-[0-9a-z]{6})$/i
// lstat covers symlinks and junctions but not every Windows reparse tag.
// Use the existing optional native binding once. The signed native updater
// checks FileAttributes.ReparsePoint again even if the binding cannot load.
let attributes
function reparse(file){
 if(process.platform!=='win32'||process.arch!=='x64')return false
 if(attributes===undefined){
  try{attributes=require('koffi').load('kernel32.dll').func('uint32_t __stdcall GetFileAttributesW(str16)')}
  catch{attributes=null}
 }
 if(!attributes)return false
 const value=attributes(path.toNamespacedPath(file))
 if(value===0xffffffff)throw Error('attribute')
 return (value&0x400)!==0
}
function displayName(rel){
 // Renderer and history never receive a full path or a filesystem exception.
 return rel.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'�').slice(0,240)
}
async function inspect(root,{progress=()=>{},signal,structureOnly=false}={}){
 const info={checked:0,total:0,missing:0,changed:0,unreadable:0,extraFiles:0,extraFolders:0,links:0,legacyWake:'',blocker:'',examples:[],digest:'',state:'scanning'}
 const issues=[],ordinary=[]
 function report(kind,name,blocker=''){
  info[kind]++
  const list=blocker?issues:ordinary
  if(list.length<5)list.push({kind,name:displayName(name)})
  if(blocker&&(!info.blocker||labels.indexOf(blocker)<labels.indexOf(info.blocker)))info.blocker=blocker
 }
 function finish(state){
  info.examples=issues.concat(ordinary).slice(0,5)
  info.state=state
  return info
 }
 const list=path.join(root,'SHA256.txt')
 let rows
 try{
  const dir=await p.lstat(root)
  if(dir.isSymbolicLink()||reparse(root)){
   report('links','.','install-link')
   return finish('inventory')
  }
  if(!dir.isDirectory())throw Error()
 }catch{
  report('unreadable','.', 'install-access')
  return finish('inventory')
 }
 try{
  const s=await p.lstat(list)
  if(!s.isFile()||s.isSymbolicLink()||s.nlink>1||reparse(list)||s.size>=8*1024*1024)invalid()
  const bytes=await p.readFile(list)
  info.digest=hash().update(bytes).digest('hex')
  rows=parse(bytes);info.total=rows.length
 }catch{
  // Without a usable inventory the authenticated same-build ZIP is the
  // authority for repair. Never infer that all unlisted files are safe.
  ordinary.push({kind:'inventory',name:'SHA256.txt'})
 }
 const table=new Map(),folders=new Set()
 for(const row of rows||required.map(name=>({name}))){
  const key=row.name.toLowerCase()
  table.set(key,row)
  for(let i=key.indexOf('/');i!==-1;i=key.indexOf('/',i+1))folders.add(key.slice(0,i))
 }
 let last=0
 function checked(){
  ++info.checked
  if(Date.now()-last>=120||info.checked===info.total){
   last=Date.now();progress({checked:info.checked,total:info.total})
  }
 }
 const seen=new Set(),walk=[['',root]]
 while(walk.length){
  if(signal?.aborted)return finish('cancelled')
  const [parent,dir]=walk.pop()
  try{
   const handle=await p.opendir(dir)
   for await(const name of handle){
    if(signal?.aborted)return finish('cancelled')
    const rel=parent?parent+'/'+name.name:name.name,key=rel.toLowerCase()
    const file=path.join(dir,name.name)
    if(seen.has(key)){report('extraFiles',rel,'install-extra');continue}
    seen.add(key)
    let s,link
    try{
     s=await p.lstat(file)
     link=s.isSymbolicLink()||s.isFile()&&s.nlink>1||reparse(file)
    }catch{report('unreadable',rel,'install-access');continue}
    if(link){
     report('links',rel,'install-link');continue
    }
    if(key===wake){
     // The helper is the only path that can move verified legacy components.
     // Validate only the fixed location inside the selected application.
     let valid=false
     if(s.isDirectory()){
      try{await require('./voice-wake-model.cjs').verifyFolder(file);valid=true}catch{}
     }
     info.legacyWake=valid?'valid':'invalid'
     report(s.isDirectory()?'extraFolders':'extraFiles',rel,valid?'wake-migrate':'wake-invalid')
     continue
    }
    if(legacyTemp.test(rel)){
     report(s.isDirectory()?'extraFolders':'extraFiles',rel,'wake-temp');continue
    }
    if(s.isDirectory()){
     if(folders.has(key))walk.push([rel,file])
     else if(rows||key==='sha256.txt'||table.has(key))report('extraFolders',rel,'install-extra')
     continue
    }
    if(!s.isFile()){report('unreadable',rel,'install-access');continue}
    if(key==='sha256.txt')continue
    if(folders.has(key)){report('extraFiles',rel,'install-extra');continue}
    if(!rows)continue
    const item=table.get(key)
    if(!item){report('extraFiles',rel,'install-extra');continue}
    table.delete(key)
    if(!structureOnly){
     try{
      if(s.size>805306368)invalid()
      const h=hash()
      for await(const block of fs.createReadStream(file,{highWaterMark:512*1024})){
       if(signal?.aborted)return finish('cancelled')
       h.update(block)
      }
      if(h.digest('hex')!==item.sha256)report('changed',rel)
     }catch(e){report(e.code==='ENOENT'?'missing':'unreadable',rel)}
    }
    checked()
   }
  }catch{report('unreadable',parent||'.','install-access')}
 }
 if(!rows)return finish('inventory')
 for(const [key,item] of table){
  if(!seen.has(key))report('missing',item.name)
  checked()
 }
 return finish(info.blocker||info.missing+info.changed+info.unreadable?'damaged':structureOnly?'checked':'intact')
}
module.exports={inspect,parse}
