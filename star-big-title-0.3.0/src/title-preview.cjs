'use strict'
// Read-only preview. Draw from the bundled and locally synced names, never
// from private telemetry, and never advance the in-game arrival detector.
const catalog=require('./data/sites-5.json')
const {expanded,entry}=require('./site-rules.cjs')
const {titleText}=require('./titles.cjs')
const {locationContext}=require('./location-context.cjs')
const {missionCards}=require('./mission-cards.cjs')
const {gateCards}=require('./gate-arrival.cjs')
const systemNames={stanton:'Stanton',pyro:'Pyro',nyx:'Nyx'}
const systemZh={Stanton:'斯坦顿',Pyro:'派罗',Nyx:'尼克斯'}
const names=Object.values(systemNames)
const root=name=>({id:name+'SolarSystem',display_name:name+' System'})
function systemTitle(name,mode){
 const zh=systemZh[name]+'星系'
 return {title:mode==='zh'?zh:name.toUpperCase()+' SYSTEM',subtitle:mode==='both'?zh:''}
}
function previewLocation([en,zh,system,body],mode,now){
 const star=systemNames[system],place=expanded({display_name:en})
 const hierarchy=[root(star)]
 if(body&&body!==en&&body!==star)hierarchy.push(expanded({display_name:body}))
 hierarchy.push(place)
 const frame={hierarchy,ship:{manufacturer:'Roberts Space Industries'}}
 const label=titleText(place,mode)
 if(zh&&!entry(place)?.zh){
  if(mode==='zh')label.title=zh
  if(mode==='both')label.subtitle=zh
 }
 return {...label,...locationContext(place,frame,now),...missionCards(place,frame,mode,label,now)}
}
function createPreview(snapshot=()=>null,random=Math.random,clock=Date.now){
 let choices=[],stamp,previous=null,gate
 const draw=items=>items[Math.min(items.length-1,Math.floor(random()*items.length))]
 return (which,language)=>{
  const mode=['en','zh','both'].includes(language)?language:'both'
  const now=clock()
  if(which==='gate'){
   const target=draw(names.filter(v=>v!==gate))
   const origin=draw(names.filter(v=>v!==target))
   gate=target
   return {...systemTitle(target,mode),...gateCards({system:root(target),origin:root(origin).id},{hierarchy:[root(target)]},mode,now)}
  }
  if(which!=='random'&&which!=='same')return null
  const cache=snapshot()
  if(!choices.length||stamp!==cache?.stamp){
   stamp=cache?.stamp
   const all=[...catalog.names,...(cache?.rows||[])]
   const bodies=new Map()
   for(const [, ,system,body] of all){
    if(!body||!Object.hasOwn(systemNames,system))continue
    const planet=entry({display_name:body})
    if(planet?.zh&&planet?.en)bodies.set(planet.en,[planet.en,planet.zh,system,''])
   }
   const unique=new Map()
   for(const row of [...all,...bodies.values()]){
    if(!row[0]||!Object.hasOwn(systemNames,row[2]))continue
    unique.set(row[0].toLowerCase(),row)
   }
   choices=[...unique.values()]
   if(!choices.includes(previous))previous=null
  }
  if(!choices.length)return null
  if(which==='random'||!previous){
   let next=draw(choices)
   if(previous&&next===previous&&choices.length>1)next=choices[(choices.indexOf(next)+1)%choices.length]
   previous=next
  }
  return previewLocation(previous,mode,now)
 }
}
module.exports={createPreview,previewLocation}
