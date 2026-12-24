// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
const path=require('node:path'),fs=require('node:fs');
const {record,preset,shipKey,plannedHulls,stationCount}=require('./renderer/v5/mining-core.js'),{layout}=require('./ore-reference.cjs');
function miningLog(profile,clock=Date.now){
 const file=path.join(profile,'mining-50.jsonl');
 const presets=path.join(profile,'mining-presets.json');
 let rows=[],last=-Infinity,fittings=Object.create(null),readFailed=false;
 try{
  if(fs.statSync(presets).size>=4194304)throw Error('presets too large');
  const data=JSON.parse(fs.readFileSync(presets,'utf8'));
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('invalid presets');
  for(const [h,items] of Object.entries(data))
   if(/^[a-z0-9]{1,45}$/.test(h)&&Array.isArray(items))fittings[h]=items.map(preset).filter(Boolean).slice(0,99);
 }catch(e){readFailed=e.code!=='ENOENT'}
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
 function writeConfig(next,backup=false){
  try{
   const text=JSON.stringify(next);
   if(Buffer.byteLength(text)>=4194304)return 'full';
   if(backup&&fs.existsSync(presets))fs.copyFileSync(presets,presets+'.before-delete');
   fs.writeFileSync(presets+'.tmp',text);fs.renameSync(presets+'.tmp',presets);
   fittings=Object.assign(Object.create(null),next);return ''
  }catch{return 'disk'}
 }
 function log(item,hull='',db=null){
  const key=/^[a-z0-9]{1,45}$/.test(hull)?hull:'';
  const configs=key&&fittings[key]||[];
  const view=()=>({rows:rows.slice(0,100),configs:fittings[key]||[]});
  if(!item)return view();
  const now=clock();
  if(Object.hasOwn(item,'removePreset')){
   const spec=item.removePreset;
   if(readFailed)return {error:'disk'};
   if(!key||item.hull!==key||!Number.isInteger(spec?.id)||spec.id<1||spec.id>99||!Number.isSafeInteger(spec.rev)||spec.rev<0||
      Object.keys(item).some(k=>!['plan','hull','removePreset'].includes(k)))return {error:'invalid'};
   const existing=configs.find(a=>a.id===spec.id);
   if(!existing||(existing.rev||0)!==spec.rev||spec.name!==(existing.name||''))return {...view(),error:'conflict'};
   const updated={...fittings,[key]:configs.filter(c=>c.id!==spec.id)};
   if(!updated[key].length)delete updated[key];
   const error=writeConfig(updated,true);
   return error?{error}:{...view(),ok:true,removed:spec.id}
  }
  if(item.preset){
   const p=preset(item.preset);
   if(readFailed)return {error:'disk'};
   if(!p||!key||item.hull!==key||stationCount(key)!==(p.wings?3:1)||
      [p,...(p.wings||[])].some(s=>s.parts.length!==db?.heads?.[s.head]?.[2]))return {error:'invalid'};
   const saved=configs.find(a=>a.id===p.id);
   if((p.rev||0)!==(saved?.rev||0))return {...view(),error:'conflict'};
   p.rev=(p.rev||0)+1;
   const next={...fittings,[key]:[p,...configs.filter(a=>a.id!==p.id)].slice(0,99)};
   const error=writeConfig(next);if(error)return {error};
   return {...view(),ok:true}
  }
  if(now-last<680)return {error:'fast'};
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
 function forModel(item,model,db){
  // A manually opened loadout is local planning. Field observations and
  // undo still require a fresh mining feed, regardless of the visible page.
  const age=clock()-model?.timestamp;
  if(!Number.isFinite(age)||age>2600||age<0)return {error:'offline'};
  // A non-selected hull is a loadout bank, never the active ship. Only
  // explicit roster keys can be used, and only for reading/saving a preset.
  if(item&&Object.hasOwn(item,'plan')){
   if(typeof item.plan!=='string'||!shipKey(model.ship)||!plannedHulls().some(p=>p.key===item.plan)||
     Object.keys(item).some(k=>!['plan','hull','preset','removePreset'].includes(k)))return {error:'invalid'};
   if(!item.preset&&!item.removePreset&&Object.keys(item).length!==1)return {error:'invalid'};
   const reply=log(item.preset||item.removePreset?item:null,item.plan,db)
   if(reply?.rows)reply.rows=[]
   return reply
  }
  if(item&&!item.preset&&!item.removePreset&&model.context?.op!=='MINING')return {error:'mode'};
  const hull=shipKey(model.ship);
  if(!hull&&model.context?.op!=='MINING')return {error:'offline'};
  return log(item,hull,db)
 }
 return {log,forModel}
}
module.exports={miningLog};
