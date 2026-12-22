'use strict'
const dictionary=require('./data/locations.json')
const names={Stanton:'斯坦顿',Pyro:'派罗',Nyx:'尼克斯',Terra:'泰拉'}
const systemName=id=>Object.keys(names).find(k=>String(id).toLowerCase()===k.toLowerCase()+'solarsystem')
const connected=new Set(['Stanton/Pyro','Stanton/Nyx','Pyro/Stanton','Pyro/Nyx','Nyx/Stanton','Nyx/Pyro'])
function gateCards(exit,frame,mode,wall=Date.now()){
 if(!exit||mode==='off')return
 const target=systemName(exit.system.id),from=systemName(exit.origin)
 const place=frame?.hierarchy?.find(v=>/^RR_JP_/i.test(v.id))
 const label=dictionary[place?.id]?.en||place?.display_name||''
 const actual=Object.keys(names).find(k=>label.toLowerCase()===k.toLowerCase()+' gateway')
 const gate=actual||(!place&&connected.has(target+'/'+from)?from:null)
 const ts=Number(frame?.game_time_unix_ms)
 const synced=Number.isSafeInteger(ts)&&ts>=946684800000&&ts<253402300800000
 const when=new Date(synced?ts:wall),time=when.toISOString().slice(11,16)
 const common={time,timeBasis:synced?'gameUTC':'deviceUTC',timeZone:'UTC',gateStep:'system',system:target||exit.system.display_name||'',trail:[],body:'',owner:'',faction:'',dealers:[],brands:[]}
 if(gate&&gate!==target){
  const zh=names[gate]+'星门空间站',en=gate.toUpperCase()+' GATEWAY'
  common.nextCard={...common,gateStep:'station',title:mode==='zh'?zh:en,subtitle:mode==='both'?zh:'',trail:target?[{zh:names[target]+'星系',en:target+' system'}]:[]}
 }
 return common
}
module.exports={gateCards}
