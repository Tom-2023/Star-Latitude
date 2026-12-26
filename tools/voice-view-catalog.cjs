'use strict';
// Static, public navigation labels only. No personal pins, action hooks or runtime account data.
const fs=require('node:fs'),v=process.cwd()+'/MERIDIAN-1.2/app/src/renderer/v5/';
const D=global.DeckIndex=require(v+'ship-layouts');global.DeckSurface=require(v+'deck-surface');global.SLDeckPoints=require(v+'deck-points');global.SLDeckPlans=require(v+'deck-reference');global.SLArms=require(v+'arms-core');
const sites=require(v+'sites-5').rows,nets=require(v+'ground-data').nets;
const data=JSON.parse(fs.readFileSync(v+'atlas-data.js','utf8').split('const AtlasData=')[1].trim().replace(/;$/,''));

function catalog(){
 const layers=new Set(['地表','Surface','居住与机库','Habs & hangars','大集市','Grand Barter','精炼','Refinery']);
 for(const ship of D.listed){
   const model=D.profile(ship);if(model?.decks?.length<2)continue;
   for(const row of model?.decks||[])for(const name of [row.zh,row.en])if(name)layers.add(name)
 }
 for(const p of [...Object.values(require(v+'field-guides').plans),...Object.values(require(v+'field-tours').plans)]){
   if(p.levels?.length<2)continue;
   for(const row of p.sections||[])for(const name of [row.zh,row.name,row.en,row.code])if(name)layers.add(name)
 }
 const walk=Object.entries(nets).map(([value,p])=>({value,zh:p.zh,en:p.en}));
 const places=sites.filter(p=>p.named&&['stanton','nyx','pyro'].includes(p.system)).map(p=>({value:p.id,zh:p.zh,en:p.name}));
 for(const p of data.points)if(!sites.some(x=>x.named&&x.name===p.name&&x.system===p.system)&&['stanton','nyx','pyro'].includes(p.system))places.push({value:p.system+'|'+p.name,zh:p.zh,en:p.name});
 return {'deck.name':[...layers].sort(),'walk.place':walk,'map.place':places}
}
module.exports=catalog;
if(require.main===module){
 const lists=catalog(),dest=process.argv[2]||'out/qa1226/continuation/preflight/voice-view-catalog.json';
 for(const [id,rows]of Object.entries(lists)){
   console.log(id,rows.length);
   const bad=rows.filter(o=>typeof o!=='string'&&(!o.zh||!o.en||o.value==null));if(bad.length)throw Error(JSON.stringify(bad.slice(0,2)))
 }
 fs.mkdirSync(require('node:path').dirname(dest),{recursive:true});fs.writeFileSync(dest,JSON.stringify(lists,null,2)+'\n')
}
