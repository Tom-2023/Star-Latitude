'use strict';
const fs=require('node:fs'),path=require('node:path');
const src=require('../local-inputs/map-points.json'),titles=require('../star-big-title-0.3.0/src/data/locations.json');
const names=Object.fromEntries(Object.entries(titles).filter(([k,z])=>z.zh&&z.en).map(([k,z])=>[k,[z.en,z.zh]]));
const zh=Object.fromEntries(Object.values(names)),info={};
for(const [system,name,type,body,x,y,z] of src){
 if(!info[system])info[system]={};
 if(!Object.hasOwn(info[system],name))info[system][name]={name,type,body,xyz:[x,y,z],zh:zh[name]||''};
 else info[system][name]=null;
}
const points=src.filter(r=>r[2]==='Planet'||r[1]==='Levski').map(([system,name,type,body,x,y,z])=>({system,name:body,x:x/1e9,y:y/1e9,...(name==='Levski'?{zh:'德拉玛',type:'Asteroid',approx:true}:{zh:zh[name]||body})}));
const gates=require('../local-inputs/gateways.json');
const ports=src.filter(p=>p[2]!=='unknown'&&/Station$|Station (?:Alpha|Theta|Lambda|Delta|BRK-.+)$|Orbituary|Everus Harbor|Baijini Point|Port Tressler|Checkmate$|Grim HEX|Levski|GrimHEX/i.test(p[1])&&!/Wikelo/.test(p[1])).map(([system,name,type,body,x,y])=>({system,name,body,x:x/1e9,y:y/1e9,zh:zh[name]||''}));
const note='// XY system reference: StarCitizenWiki/scunpacked-data, starmap_positions.json c812a75ecd 4.10.3 (meters). Names: local bilingual dictionary.\\n'.replace('\\n','\n');
const dest=path.join(__dirname,'../MERIDIAN-1.2/app/src/');
fs.writeFileSync(dest+'telemetry/chart-index.cjs',note+'module.exports='+JSON.stringify({names,info})+';\n');
fs.writeFileSync(dest+'renderer/v5/coordinates.js',note+'const ChartPoints='+JSON.stringify(points,null,1)+';\nconst GatewayPoints='+JSON.stringify(gates)+';\nconst StationPoints='+JSON.stringify(ports)+';\n');
console.log('System references',points.length,'Known labels',Object.keys(names).length,'Map points',src.length);
