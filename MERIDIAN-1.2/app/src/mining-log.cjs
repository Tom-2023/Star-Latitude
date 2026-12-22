// Star Latitude · Pilot 04b · added for the integrated build, 2026-12-22. See NOTICE.
'use strict';
const path=require('node:path'),fs=require('node:fs');
const {record,preset}=require('./renderer/v5/mining-core.js'),{layout}=require('./ore-reference.cjs');
function miningLog(profile,clock=Date.now){
 const file=path.join(profile,'mining-50.jsonl');
 const presets=path.join(profile,'mining-presets.json');
 let rows=[],last=0,fittings=Object.create(null);
 try{
  if(fs.statSync(presets).size<4194304){
   for(const [h,items] of Object.entries(JSON.parse(fs.readFileSync(presets,'utf8'))))
    if(/^[a-z0-9]{1,45}$/.test(h)&&Array.isArray(items))fittings[h]=items.map(preset).filter(Boolean).slice(0,99);
  }
 }catch{}
 // Only load the most recent observations. No account identifier is kept.
 try{
  const n=fs.statSync(file).size,fd=fs.openSync(file,'r'),buf=Buffer.alloc(Math.min(n,262144));
  try{fs.readSync(fd,buf,0,buf.length,n-buf.length)}finally{fs.closeSync(fd)}
  for(const line of buf.toString('utf8').trim().split('\n')){
   try{const r=JSON.parse(line);if(r.undo&&rows[0]?.at===r.undo){rows.shift();continue}
    const v=record(r,layout,r.at);if(v&&r.version==='5.0')rows.unshift(v)
   }catch{}
  }
  rows=rows.slice(0,300)
 }catch{}
 function log(item,hull='',db=null){
  const key=/^[a-z0-9]{1,45}$/.test(hull)?hull:'';
  const configs=key&&fittings[key]||[];
  const view=()=>({rows:rows.slice(0,100),configs:fittings[key]||[]});
  if(!item)return view();
  const now=clock();
  if(now-last<680)return {error:'fast'};
  if(item.preset){
   const p=preset(item.preset);
   if(!p||!key||item.hull!==key||p.parts.length!==db?.heads?.[p.head]?.[2])return {error:'invalid'};
   const next={...fittings,[key]:[p,...configs.filter(a=>a.id!==p.id)].slice(0,99)};
   try{fs.writeFileSync(presets+'.tmp',JSON.stringify(next));fs.renameSync(presets+'.tmp',presets);fittings=Object.assign(Object.create(null),next);last=now}
   catch{return {error:'disk'}}
   return {...view(),ok:true}
  }
  if(!item.undo&&key&&item.hull!==key)return {error:'invalid'};
  const undo=item.undo&&rows[0]?.at===item.undo&&now-item.undo<=120000;
  const x=undo?{undo:item.undo,at:now}:record(item,layout,now);
  if(!x)return {error:'invalid'};
  try{
   if(fs.existsSync(file)&&fs.statSync(file).size>=4194304)fs.renameSync(file,file+'.'+now);
   fs.appendFileSync(file,JSON.stringify(x)+'\n','utf8')
  }catch{return {error:'disk'}}
  last=now;
  if(undo)rows.shift();else{rows.unshift(x);rows=rows.slice(0,300)}
  return {...view(),ok:true}
 }
 return {log}
}
module.exports={miningLog};
