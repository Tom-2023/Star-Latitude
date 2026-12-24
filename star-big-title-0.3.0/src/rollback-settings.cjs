'use strict'
// Local recovery for display preferences only. Never copy logs, keys, ledger or browser storage.
const fs = require('node:fs')
const path = require('node:path')
function snapshot(userData,appData,version) {
 if(!/^\d+\.\d+\.\d+$/.test(version))return false
 const dest=path.join(userData,'Rollback','before-'+version)
 const entries=[[userData,'latitude.json'],[userData,'settings.json'],[path.join(appData,'Star Latitude Instruments'),'display.json']]
 try{
  if(fs.existsSync(path.join(dest,'.done')))return true
  if(fs.lstatSync(userData).isSymbolicLink())return false
  for(const d of [path.dirname(dest),dest]){
   if(!fs.existsSync(d))fs.mkdirSync(d,{mode:0o700})
   if(!fs.lstatSync(d).isDirectory())return false
  }
  for(const [dir,f] of entries){
   const p=path.join(dir,f)
   if(!fs.existsSync(p))continue
   const st=fs.lstatSync(p)
   if(!st.isFile()||st.size>2*1024*1024||fs.lstatSync(dir).isSymbolicLink())return false
   const backup=path.join(dest,f)
   if(fs.existsSync(backup)){
    if(!fs.lstatSync(backup).isFile()||!fs.readFileSync(p).equals(fs.readFileSync(backup)))return false
   }else{
    fs.copyFileSync(p,backup,fs.constants.COPYFILE_EXCL)
    if(!fs.readFileSync(p).equals(fs.readFileSync(backup)))return false
   }
  }
  fs.writeFileSync(path.join(dest,'.done'),version+'\n',{mode:0o600,flag:'wx'})
  return true
 }catch{return false}
}
module.exports={snapshot}