'use strict'
// Electron must read the archive as a file; fs would treat app.asar as a directory.
const fs=process.versions.electron?require('original-fs'):require('node:fs')
const p=fs.promises,path=require('node:path'),crypto=require('node:crypto')
const required=['Star Latitude.exe','StarLatitude.release','resources/app.asar','resources/StarLatitude.Update.exe','Instruments/runtime/resources/app/src/panel-session.cjs']
const hash=()=>crypto.createHash('sha256')
function invalid(){throw Object.assign(Error('inventory'),{reason:'inventory'})}
function parse(bytes){
 const rows=[],names=new Set(['sha256.txt'])
 if(!bytes.length||bytes.length>8*1024*1024)invalid()
 for(const line of new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/\r?\n$/,'').split(/\r?\n/)){
  const fields=/^([a-f0-9]{64})  (.{1,1024})$/u.exec(line)
  if(!fields||rows.length>=29998)invalid()
  const [,sha256,name]=fields,parts=name.split('/')
  if(names.has(name.toLowerCase())||parts.some(s=>!s||s.length>245||/[\\:*?"<>|\x00-\x1f]|[. ~]$/u.test(s)||/^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i.test(s)))invalid()
  names.add(name.toLowerCase());rows.push({name,parts,sha256})
 }
 if(!required.every(n=>names.has(n.toLowerCase())))invalid()
 return rows
}
async function inspect(root,{progress=()=>{},signal}={}){
 const info={checked:0,total:0,missing:0,changed:0,unreadable:0,examples:[],digest:'',state:'scanning'}
 const list=path.join(root,'SHA256.txt')
 let rows
 try{
  const folder=await p.lstat(root),s=await p.lstat(list)
  if(!folder.isDirectory()||folder.isSymbolicLink()||!s.isFile()||s.isSymbolicLink()||s.size>8*1024*1024)invalid()
  const bytes=await p.readFile(list)
  info.digest=hash().update(bytes).digest('hex')
  rows=parse(bytes);info.total=rows.length
 }catch{return {...info,state:'inventory'}}
 const report=(kind,name)=>{
  info[kind]++
  if(info.examples.length<5)info.examples.push({kind,name})
 }
 let last=0
 for(const item of rows){
  if(signal?.aborted)return {...info,state:'cancelled'}
  let file=root
  try{
   for(let i=0;i<item.parts.length;i++){
    file=path.join(file,item.parts[i])
    const s=await p.lstat(file)
    if(s.isSymbolicLink()||(i<item.parts.length-1?!s.isDirectory():!s.isFile()||s.nlink>1||s.size>805306368))invalid()
   }
   const h=hash()
   for await(const block of fs.createReadStream(file,{highWaterMark:512*1024})){
    if(signal?.aborted)return {...info,state:'cancelled'}
    h.update(block)
   }
   if(h.digest('hex')!==item.sha256)report('changed',item.name)
  }catch(e){report(e.code==='ENOENT'?'missing':'unreadable',item.name)}
  ++info.checked
  if(Date.now()-last>=120||info.checked===info.total){
   last=Date.now();progress({checked:info.checked,total:info.total})
  }
 }
 return {...info,state:info.missing+info.changed+info.unreadable?'damaged':'intact'}
}
module.exports={inspect,parse}
