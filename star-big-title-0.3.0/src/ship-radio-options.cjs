'use strict'
const {defaults,keys,hullSteps}=require('./ship-radio-policy.cjs')
const fleet=require('./crew-lines.cjs')
const {inspect}=require('./quantum-music.cjs')
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto')
const between=(n,start,end)=>Number.isInteger(n)&&n>=start&&n<=end
const tone=v=>typeof v==='string'&&(['','auto','warm','clear'].includes(v)||/^sys:[^\u0000-\u001f\u202a-\u202e\u2066-\u2069]{1,120}$/u.test(v))
function accepts(id,key,v){
 if(id==='general')return (
  fleet.valid(key,v)||key==='voice'&&tone(v)||key==='language'&&['auto','zh','en','both'].includes(v)||
  key==='volume'&&between(v,0,100)||key==='effect'&&['radio','dry'].includes(v))
 if(!keys.includes(id))return false
 if(key==='mode')return (id==='income'?['ding','speech','file']:id==='hullMusic'?['file']:['speech','file']).includes(v)
 return key==='enabled'&&typeof v==='boolean'||key==='voice'&&tone(v)&&id!=='hullMusic'||
  key==='at'&&hullSteps.includes(id)&&between(v,1,99)||
  key==='minutes'&&id==='hullMusic'&&between(v,0,60)||
  key==='slow'&&id==='hullFinal'&&typeof v==='boolean'
}
function ordered(rows){
 return rows.hullMusic.at>rows.hullLow.at&&rows.hullLow.at>rows.hullFinal.at
}
function read(file){
 const config={...defaults(),...fleet.settings()}
 try{
  if(fs.lstatSync(file).size>1024*1024)return config
  const saved=JSON.parse(fs.readFileSync(file,'utf8'))
  if(saved?.version!==1)return config
  for(const key of ['language','voice','effect','volume',...Object.keys(fleet.settings())])if(accepts('general',key,saved[key]))config[key]=saved[key]
  for(const id of keys){
   const row=saved.rows?.[id]
   if(!row||typeof row!=='object'||Array.isArray(row))continue
   const target=config.rows[id]
   for(const key of Object.keys(target))if(accepts(id,key,row[key]))target[key]=row[key]
   if(typeof row.file==='string'&&row.file.length<=32767)target.file=row.file
   if(target.mode==='file'&&!target.file)target.enabled=false
  }
  if(!ordered(config.rows))return {...defaults(),...fleet.settings()}
 }catch{return {...defaults(),...fleet.settings()}}
 return config
}
function options(dir){
 const file=path.join(dir,'ship-radio.json')
 let config=read(file)
 // Deliberately separate from the public preferences, log, report, panel
 // and device APIs. Renderer sees a basename only, never a playable URL.
 function publicConfig(){
  const rows={}
  for(const [key,{file,...value}] of Object.entries(config.rows))
   rows[key]={...value,name:path.basename(file).replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'')}
  return {...config,rows,fleetSeats:config.fleetSeats.slice(),fleetKeys:config.fleetKeys.slice(),fleetSteps:config.fleetSteps.slice()}
 }
 function write(next){
  const tmp=file+'.'+randomUUID()+'.tmp'
  try{
   fs.writeFileSync(tmp,JSON.stringify({...next,version:1}),{encoding:'utf8',mode:0o600,flag:'wx',flush:true})
   fs.renameSync(tmp,file);config=next;return ''
  }catch{try{fs.unlinkSync(tmp)}catch{};return 'save'}
 }
 function save(id,patch){
  if(id==='general')return write({...config,...patch})
  const row={...config.rows[id],...patch}
  const rows={...config.rows,[id]:row}
  if(!ordered(rows))return 'order'
  if(row.enabled&&row.mode==='file'){
   const error=row.file?inspect(row.file):'missing'
   if(error)return error
  }
  return write({...config,rows})
 }
 function set(id,field,value){
  if(!accepts(id,field,value))return 'format'
  return save(id,{[field]:value})
 }
 function link(id,path){
  if(!keys.includes(id))return 'format'
  if(path===null)return save(id,{file:'',...(config.rows[id].mode==='file'?{enabled:false}:{})})
  const error=inspect(path)
  return error||save(id,{file:path,mode:'file'})
 }
 return {current:()=>config,publicConfig,set,link}
}
module.exports={options,accepts}
