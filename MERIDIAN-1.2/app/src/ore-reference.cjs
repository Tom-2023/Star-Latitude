// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
// Trusted names and site order only. No markup or external names reach the renderer.
const layout={"Aaron Halo":{"ship":["Beryl","Aslarite","Titanium","Ice","Aluminium","Copper","Iron","Silicon","Quantainium","Agricium","Corundum","Hephaestanite","Tin"]},"Aberdeen":{"ship":["Aluminium","Corundum","Titanium","Ouratite","Quantainium","Agricium","Aslarite","Beryl"],"roc":["Feynmaline","Glacosite","Beradom"],"hand":["Aphorite","Dolivine","Hadanite"]},"Akiro Cluster":{"ship":["Torite","Copper","Ice","Silicon","Iron","Riccite","Stileron","Hephaestanite","Tin","Laranite","Taranite"]},"ARC-L1":{"ship":["Tungsten","Taranite","Corundum","Aluminium","Hephaestanite"]},"ARC-L2":{"ship":["Tungsten","Taranite","Corundum","Aluminium","Hephaestanite"]},"ARC-L3":{"ship":["Agricium","Beryl","Iron","Copper","Ice"]},"ARC-L4":{"ship":["Tungsten","Taranite","Corundum","Aluminium","Hephaestanite"]},"ARC-L5":{"ship":["Aslarite","Gold","Iron","Copper","Ice"]},"Arial":{"ship":["Aluminium","Corundum","Hephaestanite","Tin","Ouratite","Quantainium","Copper","Quartz","Silicon","Agricium","Beryl"],"roc":["Feynmaline","Glacosite","Beradom"],"hand":["Aphorite","Dolivine","Hadanite"]},"Breaker Stations Interior":{"hand":["Aphorite","Sadaryx"]},"Breaker Stations Large Geode":{"ship":["Savrilium","Torite"]},"Calliope":{"ship":["Iron","Hephaestanite","Ice","Quantainium","Quartz","Silicon","Beryl"],"roc":["Glacosite","Beradom","Feynmaline"],"hand":["Aphorite","Dolivine","Janalite"]},"Cellin":{"ship":["Agricium","Silicon","Quartz","Taranite","Quantainium","Aslarite","Titanium","Hephaestanite","Beryl"],"roc":["Beradom","Glacosite","Feynmaline"],"hand":["Aphorite","Dolivine","Hadanite"]},"Clio":{"ship":["Copper","Ice","Taranite","Quantainium","Tin","Beryl"],"roc":["Glacosite","Beradom","Feynmaline"],"hand":["Aphorite","Dolivine","Janalite"]},"CRU-L1":{"ship":["Titanium","Bexalite","Iron","Copper","Ice"]},"CRU-L2":{"ship":["Titanium","Bexalite","Iron","Copper","Ice"]},"CRU-L3":{"ship":["Torite","Aluminium","Corundum","Hephaestanite"]},"CRU-L4":{"ship":["Aslarite","Gold","Iron","Copper","Ice"]},"CRU-L5":{"ship":["Agricium","Beryl","Iron","Copper","Ice"]},"Daymar":{"ship":["Silicon","Quartz","Agricium","Quantainium","Hephaestanite","Aslarite","Titanium","Beryl"],"roc":["Beradom","Feynmaline","Glacosite"],"hand":["Aphorite","Dolivine","Hadanite"]},"Euterpe":{"ship":["Copper","Ice","Taranite","Quantainium","Tin","Beryl"],"roc":["Glacosite","Beradom","Feynmaline"],"hand":["Aphorite","Dolivine","Janalite"]},"Glaciem Ring":{"ship":["Torite","Ice","Iron","Bexalite","Lindinium","Savrilium","Borase","Gold","Tungsten"]},"Hathor Caves":{"hand":["Carinite","Aphorite","Jaclium","Dolivine","Saldynium","Hadanite","Janalite"]},"HUR-L1":{"ship":["Laranite","Borase","Aluminium","Corundum","Hephaestanite"]},"HUR-L2":{"ship":["Tungsten","Taranite","Corundum","Aluminium","Hephaestanite"]},"HUR-L3":{"ship":["Titanium","Bexalite","Iron","Copper","Ice"]},"HUR-L4":{"ship":["Laranite","Borase","Aluminium","Corundum","Hephaestanite"]},"HUR-L5":{"ship":["Torite","Aluminium","Corundum","Hephaestanite"]},"Hurston":{"ship":["Aluminium","Tin","Ouratite","Quantainium","Copper","Corundum","Agricium","Beryl"],"roc":["Beradom","Glacosite","Feynmaline"],"hand":["Aphorite","Dolivine","Hadanite"]},"Ita":{"ship":["Tin","Aluminium","Aslarite","Quantainium","Copper","Corundum","Agricium","Titanium","Beryl"],"roc":["Glacosite","Feynmaline","Beradom"],"hand":["Aphorite","Dolivine","Hadanite"]},"Keeger Belt":{"ship":["Torite","Aluminium","Ice","Bexalite","Lindinium","Savrilium","Corundum","Borase","Gold","Tungsten"]},"Lyria":{"ship":["Copper","Iron","Laranite","Quantainium","Tin","Tungsten","Beryl"],"roc":["Beradom","Glacosite","Feynmaline"],"hand":["Aphorite","Dolivine","Janalite"]},"Magda":{"ship":["Aluminium","Iron","Aslarite","Titanium","Quantainium","Corundum","Agricium","Beryl"],"roc":["Glacosite","Feynmaline","Beradom"],"hand":["Aphorite","Dolivine","Hadanite"]},"MIC-L1":{"ship":["Torite","Aluminium","Corundum","Hephaestanite"]},"MIC-L2":{"ship":["Torite","Aluminium","Corundum","Hephaestanite"]},"MIC-L3":{"ship":["Aslarite","Gold","Iron","Copper","Ice"]},"MIC-L4":{"ship":["Agricium","Beryl","Iron","Copper","Ice"]},"MIC-L5":{"ship":["Torite","Aluminium","Corundum","Hephaestanite"]},"microTech":{"ship":["Hephaestanite","Ice","Iron","Quantainium","Quartz","Silicon","Beryl"],"roc":["Glacosite","Beradom","Feynmaline"],"hand":["Aphorite","Dolivine","Janalite"]},"Nyx I":{"ship":["Copper","Aluminium","Hephaestanite","Gold","Quartz","Bexalite","Agricium","Laranite","Titanium","Torite","Tin","Aslarite","Savrilium","Beryl"],"roc":["Feynmaline","Glacosite"],"hand":["Dolivine","Sadaryx","Aphorite"]},"Pyro I":{"ship":["Iron","Copper","Tin","Stileron","Taranite"],"roc":["Beradom"],"hand":["Aphorite","Dolivine","Hadanite"]},"Monox":{"ship":["Hephaestanite","Iron","Tin","Stileron","Quartz","Silicon","Copper","Taranite"],"roc":["Glacosite"],"hand":["Aphorite","Dolivine","Hadanite"]},"Bloom":{"ship":["Iron","Quartz","Borase","Riccite","Stileron","Hephaestanite","Silicon","Bexalite","Gold","Laranite","Taranite"],"roc":["Beradom"],"hand":["Aphorite","Dolivine","Janalite"]},"Pyro IV":{"ship":["Laranite","Copper","Iron","Borase","Stileron","Tungsten","Tin","Bexalite","Gold","Taranite"],"roc":["Feynmaline"],"hand":["Aphorite","Dolivine","Hadanite"]},"Ignis":{"ship":["Silicon","Tin","Gold","Riccite","Copper","Hephaestanite","Bexalite","Borase","Laranite"],"roc":["Feynmaline"],"hand":["Aphorite","Dolivine","Hadanite"]},"Vatra":{"ship":["Iron","Silicon","Gold","Riccite","Hephaestanite","Bexalite","Borase","Laranite"],"roc":["Beradom","Glacosite"],"hand":["Aphorite","Dolivine","Hadanite"]},"Adir":{"ship":["Iron","Tungsten","Borase","Riccite","Laranite","Bexalite","Gold"],"roc":["Glacosite"],"hand":["Aphorite","Dolivine","Hadanite"]},"Fairo":{"ship":["Tungsten","Silicon","Iron","Bexalite","Gold","Laranite","Hephaestanite","Borase"],"roc":["Beradom"],"hand":["Aphorite","Dolivine","Hadanite"]},"Fuego":{"ship":["Aslarite","Iron","Hephaestanite","Bexalite","Borase","Agricium","Titanium","Quartz","Silicon","Gold"],"roc":["Feynmaline"],"hand":["Aphorite","Dolivine","Janalite"]},"Vuur":{"ship":["Hephaestanite","Iron","Bexalite","Agricium","Aslarite","Quartz","Silicon","Borase","Gold","Titanium"],"roc":["Glacosite"],"hand":["Aphorite","Dolivine","Hadanite"]},"Terminus":{"ship":["Copper","Ice","Gold","Agricium","Titanium","Riccite","Stileron","Tin","Bexalite","Borase","Aslarite","Laranite","Taranite"],"roc":["Feynmaline"],"hand":["Aphorite","Dolivine","Janalite"]},"Wala":{"ship":["Laranite","Copper","Iron","Beryl","Quantainium","Tungsten","Tin"],"roc":["Beradom","Glacosite","Feynmaline"],"hand":["Aphorite","Dolivine","Janalite"]},"Yela":{"ship":["Agricium","Silicon","Quartz","Taranite","Quantainium","Aslarite","Titanium","Hephaestanite","Beryl"],"roc":["Glacosite","Beradom","Feynmaline"],"hand":["Aphorite","Dolivine","Hadanite"]},"Yela Asteroid Belt":{"ship":["Titanium","Copper","Ice","Iron","Ouratite","Agricium","Aslarite","Tin"]}};
const methods=['ship','roc','hand'];
const shipNames=new Set(Object.values(layout).flatMap(row=>row.ship||[]));
const shipSites=Object.keys(layout).filter(k=>layout[k].ship?.length);
// Empty arrays mean the directory lists a primary rock. Missing metadata is unknown.
function validHosts(hosts){
 return !!hosts&&Object.keys(hosts).length===shipSites.length&&shipSites.every(k=>{
  const row=hosts[k],names=layout[k].ship;
  return !!row&&Object.keys(row).length===names.length&&names.every(n=>{
   const list=row[n];
   return Array.isArray(list)&&list.length<=names.length&&new Set(list).size===list.length&&
    list.every(rock=>rock!==n&&names.includes(rock)&&row[rock]?.length===0)
  })
 })
}
function validSignals(signals){
 return !!signals&&Object.keys(signals).length===shipNames.size&&[...shipNames].every(n=>
  Number.isSafeInteger(signals[n])&&signals[n]>=100&&signals[n]<100000);
}
function parseSignals(html){
 const text=html.split('</main>')[0].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
 if(!text.includes('MINERAL MARKET INTELLIGENCE PATCH 5.0 '))throw Error('Unsupported signal patch');
 const out={};
 for(const [,name,rs] of text.matchAll(/\b([A-Za-z]+) Server Base [^()]{1,62}\(⊙\) Base \(1×\) (\d{1,3}(?:,\d{3})?) RS/g)){
  if(!shipNames.has(name)||Object.hasOwn(out,name))throw Error('Unexpected signal entry');
  out[name]=Number(rs.replace(',',''));
 }
 if(!validSignals(out))throw Error('Incomplete signal reference');
 return out;
}
function parse(html,hosts){
 const links=hosts?[...html.split('</main>')[0].matchAll(/title="([^"]+)" href="\/data\/mineral-directory\/([a-z-]+)"><span>([A-Za-z]+)<\/span>/g)]:[];
 let cursor=0;
 const text=html.split('</main>')[0].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
 if(!text.includes('LOCATION FINDER PATCH 5.0 '))throw Error('Unsupported ore patch');
 const rows=text.split('Showing 54 celestial bodies ')[1]?.split(' Scan Log ').slice(0,54);
 if(rows?.length!==54)throw Error('Unexpected regions');
 const out={};
 for(const line of rows){
  const k=line.split(' Orbit: ')[0].replace(/^Pyro .+? \((.+?)\)$/,'$1');
  if(!Object.hasOwn(layout,k)||Object.hasOwn(out,k))throw Error('Unknown site '+k);
  const group=out[k]={};
  const data=line.split('Optimal Refinery')[0].split(/(Ship Laser Ores|ROC Vehicle Gems|FPS Hand Gems) \(\s*\d+\s*\)/);
  for(let i=1;i<data.length;i+=2){
   const m=methods[['Ship Laser Ores','ROC Vehicle Gems','FPS Hand Gems'].indexOf(data[i])];
   const entries=[...data[i+1].matchAll(/\b([A-Za-z]+) (?:([0-9.]+)\s*%|by ground)/g)].map(it=>[it[1],it[2]===undefined?null:+it[2]]);
   if(layout[k][m]?.length!==entries.length)throw Error('Unexpected yield count for '+k+' '+m);
   if(hosts)for(const [name] of entries){
    const link=links[cursor++];
    if(!layout[k][m].includes(name)||link?.[3]!==name||link[2]!==name.toLowerCase())throw Error('Ore metadata mismatch');
    const inside=/^Inside ([A-Za-z]+(?: \/ [A-Za-z]+)*) rocks$/.exec(link[1]);
    if(!inside&&link[1]!=='View '+name+' details')throw Error('Unexpected rock reference');
    if(m==='ship')(hosts[k]??={})[name]=inside?inside[1].split(' / '):[];
   }
   const map=Object.fromEntries(entries);
   group[m]=layout[k][m].map(n=>map[n]);
  }
 }
 if(!valid(out))throw Error('Yield validation failed');
 if(hosts&&(cursor!==links.length||!validHosts(hosts)))throw Error('Rock validation failed');
 return out
}
function valid(output){
 return !!output&&Object.keys(output).length===Object.keys(layout).length&&Object.keys(layout).every(k=>{
  const row=output[k];return row&&Object.keys(row).length===Object.keys(layout[k]).length&&Object.keys(layout[k]).every(m=>{
   const a=row[m];return Array.isArray(a)&&a.length===layout[k][m].length&&a.every(n=>n===null||Number.isFinite(n)&&n>=0&&n<=100);
  });
 })
}
module.exports={parse,valid,layout,validHosts,validSignals,parseSignals};
