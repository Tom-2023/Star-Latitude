// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
const catalog=require('./ship-catalog.cjs');
const deckIndex=require('../renderer/v5/ship-layouts.js');
const manufacturers=new Map(catalog.map(r=>[r.code,r.manufacturer]));
const normalize=value=>String(value||'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/mk(iv|iii|ii|i|v)(?=[a-z]|$)/g,(_,n)=>'mk'+({iv:4,iii:3,ii:2,i:1,v:5})[n]);
const exact=new Map(), loose=new Map();
function register(table,key,row){
 if(key)table.set(key,table.has(key)&&table.get(key)!==row?null:row);
}
for(const row of catalog){
 const n=normalize(row.name);
 const extra=({c2hercules:['starLifterC2','herculesC2','c2'],m2hercules:['starLifterM2','herculesM2','m2'],a2hercules:['starLifterA2','herculesA2','a2'],mercury:['mercurystarrunner','msr'],'890jump':['890j'],auroramk2:['aurora2'],cutlassblack:['cutlass'],gladius:['gladiusbase'],guardian:['guardianbase'],constellationmk4andromeda:['constellation']})[n]||[];
 for(const prefix of ['',row.code,normalize(row.manufacturer)]){
  for(const alias of [n,...extra.map(normalize)])register(exact,prefix+alias,row);
  register(loose,prefix+n.replace(/mk[1-5]/g,''),row);
 }
}
// Fallback only for hulls without a matching matrix record. These are the
// measured landing envelopes in the 5.0.0 reference, not ship-class guesses.
const envelope={commandmodule:'XS',mpuvcargo:'Tiny',mpuvpersonnel:'Tiny',m60:'Tiny'};
function shipProfile(ship){
 if(!ship)return {};
 const hits=[ship.className,ship.name].map(normalize).filter(Boolean);
 const lookup=table=>hits.map(value=>table.get(value)||table.get((ship.makerKey||'')+value)).find(Boolean);
 // Match a specific game class before generic or translated display names.
 const hull=deckIndex.identify(ship),kit=deckIndex.configuration(ship);
 const mkiv=hull?.id?.startsWith('constellationmkiv');
 const variant=deckIndex.classLabel(ship,hull);
 const deckKit=kit.module||kit.medPort&&'tier'+kit.medPort;
 // Bare Galaxy never implies a mission module, even when the pilot previously
 // viewed another fit in the deck planner.
 const moduleCapacity=hull?.id==='galaxy'?(deckKit==='cargo'?720:deckKit==='medical'?68:64):undefined;
 const row=hull?exact.get(normalize(hull.name)):lookup(exact)||lookup(loose);
 if(!row&&hull){
  const parent=hull.base&&exact.get(normalize(deckIndex.byId.get(hull.base)?.name));
  return {...(deckKit?{deckKit}:{}),nameZh:variant?.zh||hull.zh,nameEn:variant?.name||hull.name,makerKey:hull.code,manufacturer:manufacturers.get(hull.code),
   role:hull.role||parent?.role,size:parent?.size,padType:parent?.padType||envelope[hull.id],
   lengthM:Number(hull.length)||parent?.lengthM,cargoScu:moduleCapacity??(mkiv&&hull.base?deckIndex.byId.get(hull.base)?.capacity:undefined)??(typeof hull.capacity==='number'&&hull.capacity>=0?hull.capacity:undefined)};
 }
 if(!row)return {};
 return {...(deckKit?{deckKit}:{}),nameZh:variant?.zh||row.nameZh,nameEn:variant?.name||row.name,makerKey:row.code,manufacturer:row.manufacturer,role:row.role,size:row.size,padType:row.padType,lengthM:mkiv&&hull.length?hull.length:row.lengthM,
    cargoScu:moduleCapacity??(typeof row.cargoScu==='number'&&row.cargoScu>=0?row.cargoScu:undefined)};
}
module.exports={shipProfile};