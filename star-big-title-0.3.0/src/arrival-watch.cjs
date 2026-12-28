'use strict'
// Automatic introductions require fresh telemetry and either an issued
// ATC request (controlled approach) or a completed title (other places).
// A map selection, manual title replay or screen preview never enters here.
const list=require('./arrival-keys.json')
const {entry,label,nyxPlanet}=require('./site-rules.cjs')
const norm=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'')
const keyMap=new Map(list.map(v=>[v.key,v]))
const names=new Map()
function setName(k,id){
 if(!names.has(k))names.set(k,id)
 else if(names.get(k)!==id)names.set(k,null)
}
for(const item of list){
 if(item.tier==='system')continue
 const id=item.id.split(':').pop()
 for(const name of [item.id,id,id.split('/').pop(),item.name_en,item.name_zh]){
  const k=norm(name)
  if(k.length<3)continue
  setName(k,item.key)
  setName(item.system+'|'+k,item.key)
 }
}
const system=p=>{
 for(const name of [p?.id,p?.display_name,p?.displayName,p?.en,p?.zh]){
  const v=norm(name)
  const en=/^(stanton|nyx|pyro)(?:solarsystem|system)?$/.exec(v)?.[1]
  if(en)return en
  const zh=({斯坦顿:'stanton',派罗:'pyro',尼克斯:'nyx'})[v.replace(/星系$/,'')]
  if(typeof zh==='string')return zh
 }
 return ''
}
const gateId=p=>/(?:^|:)RR_JP_/i.test(p?.id||'')||[p?.display_name,p?.displayName,p?.zh,p?.en].some(s=>/\b(?:gateway|jump point station)$|星门空间站$/i.test(s||''))
function lookup(p,where=''){
 if(!p)return ''
 for(const v of [p.id,p.display_name,p.displayName,p.en,p.zh]){
  const key=names.get(where?where+'|'+norm(v):norm(v))
  if(key&&(!where||keyMap.get(key).system===where))return key
 }
 return ''
}
function resolve(place,frame={},exit){
 if(!place)return ''
 const where=system(frame.hierarchy?.[0])
 if(exit&&system(place))return 'arrival-'+system(place)
 // Never substitute a nearby planet for a station.
 if(nyxPlanet(place))return (!where||where==='nyx')?'nyx':''
 const direct=lookup(place,where)
 if(direct)return direct
 const legacy=entry(place)
 return legacy&&lookup(legacy,where)||lookup({en:label(place)},where)
}
// Only these 28 radio cuts open with an actual controller. In particular,
// Gundo and Jericho are tours and keep the post-title trigger.
const controlled=new Set([1,2,4,5,10,11,12,13,22,23,24,25,26,27,28,29,31,32,33,34,35,37,38,39,40,41,47,48]
 .map(n=>'arrival-'+String(n).padStart(2,'0')))
// The four landing zones share film IDs with their parent planets. Require
// the city/port itself. A planet, target, star-map selection or QT ETA is
// insufficient. All matches use the actor's CURRENT hierarchy.
const airports=new Map()
for(const [id,...forms] of [
 ['arrival-10','Stanton3_Area18','Area18','十八区','18区','Riker Memorial Spaceport','莱克纪念太空港','里克纪念空港'],
 ['arrival-11','Stanton2_Orison','Orison','奥里森','奥利森','August Dunlow Spaceport','奥古斯特·顿洛空港'],
 ['arrival-12','Stanton1_Lorville','Lorville','罗威尔','洛维尔','洛威尔','罗维尔','劳威尔','Teasa Spaceport','特萨空港'],
 ['arrival-13','Stanton4_NewBabbage','New Babbage','新巴贝奇','新巴贝基','New Babbage Interstellar Spaceport','新巴贝奇星际空港','NBIS']
])for(const name of forms)airports.set(norm(name),id)
const radioAlias=new Map([['赤天使空间站','arrival-05'],['Seraphim','arrival-05']].map(([n,id])=>[norm(n),id]))
function controlRegion(points,solar){
 if(solar&&solar!=='stanton')return ''
 let match='',planet=''
 for(const p of points){
  if(!p)continue
  const raw=norm(p.id),station=names.get(raw)
  // Give authoritative IDs precedence over a translated, potentially stale label.
  let port=airports.get(raw),id=port||station
  if(!id){
   for(const v of [p.display_name,p.displayName,p.en,p.zh]){
    const k=norm(v)
    if(!k)continue
    port=airports.get(k)
    id=port||radioAlias.get(k)||names.get(solar?solar+'|'+k:k)
    if(id)break
   }
  }
  if(!id)continue
  if(keyMap.get(id)?.tier==='planet'&&!port){
   planet=id
   continue
  }
  if(!controlled.has(id)||match&&match!==id)return ''
  match=id
 }
 if(planet&&keyMap.get(match)?.tier==='planet'&&planet!==match)return ''
 return match
}
function validMuted(list){
 return Array.isArray(list)&&list.length<=keyMap.size&&list.every(k=>keyMap.has(k))
}
function allowed(id,prefs={}){
 if(id==='nyx')return prefs.nyxBriefing!==false
 if(id==='tsg')return prefs.qvTrigger==='arrival'
 const row=keyMap.get(id)
 if(!row)return false
 return (row.tier==='system'?prefs.systemAuto!==false:prefs.arrivalAuto!==false)&&!prefs.arrivalMuted?.includes(id)
}
function create({preferences,deliver,gate,clearGate}){
 let current=null,station=null,approach=null,context=null,lastNow=0,lastTravel=-Infinity
 const recent=new Map()
 function close(){
  if(current?.sent&&current.id!=='tsg')deliver('arrival-stop')
  current=null
 }
 function depart(){
  if(station)clearGate()
  station=null;approach=null;close()
 }
 function reset(){
  depart();context=null;lastTravel=-Infinity;recent.clear()
 }
 function mark(id,now){
  if(station?.called||!station||station.id!==id)return
  if(gate()!==false)station.called=true
  else station.due=now+1000
 }
 function ack(packet){
  if(!current?.sent||!station||station.id!==current.id||packet?.key!==current.id||!['start','end','hold'].includes(packet.phase))return
  if(packet.phase==='end'){
   // Allow other active displays to renew their playback lease before announcing.
   if(current.started){current.ending=true;station.due=lastNow+1700}
   else current=null
  }else{
   current.started=true;current.ending=false
   station.due=Infinity
   current.contact=lastNow
  }
 }
 function observe(sample,now,jumping=false){
  lastNow=now
  if(sample?.game!=='GAME_STATE_IN_GAME'||sample.availability==='NO_ACTOR'||sample.game_events?.some(k=>/_ACTOR_(DEAD|RESPAWN|SPAWN)$/.test(k))){
   if(context||station||current)reset()
   return
  }
  if(jumping||sample.quantum==='QUANTUM_TRAVEL_STATE_TRAVELING'){
   lastTravel=now;depart();context=null;return
  }
  const points=sample.hierarchy||[]
  if(!points.length){
   // The general title tolerates a short gap. Never arm a call using a
   // previous region once the current frame no longer reports a location.
   if(context)context.radio=''
   if(current?.radio)close()
   if(context&&now-context.at>1500){depart();context=null}
   return
  }
  const solar=system(points[0]),keys=points.map(p=>lookup(p,solar)).filter(Boolean)
  const gp=points.find(p=>{
   if(!gateId(p))return false
   // Named gateways are shared by several systems. Never arm a timer for
   // another system merely because its translated label happens to match.
   const origin=keyMap.get(names.get(norm(p.id)))?.system
   return !solar||!origin||origin===solar
  })
  const atGate=gp&&(lookup(gp,solar)||'unknown/'+norm(gp.id||gp.display_name))
  const radio=(!sample.availability||sample.availability==='KNOWN')?controlRegion(points,solar):''
  if(current?.radio&&current.id!==radio)close()
  if(radio){
   if(approach?.id!==radio)approach={id:radio,played:false}
   approach.lastSeen=now
  }else if(approach&&now-approach.lastSeen>1500)approach=null
  const next={at:now,solar,keys,points,atGate,radio,menu:!!sample.menu}
  context=next
  if(station&&station.id!==atGate){
   if(atGate||now-station.lastSeen>1000){clearGate();station=null}
  }
  if(atGate){
   if(!station)station={id:atGate,due:now+60000,called:false}
   station.lastSeen=now
  }
  if(current){
   const {id,at,solar:origin}=current
   if(origin&&solar&&origin!==solar||!allowed(id,preferences()))close()
   else if(current.tracked&&!present(id)){
    if(now-current.lastSeen>850)close()
    return
   }else{
    if(present(id)){current.tracked=true;current.lastSeen=now}
    if(!current.sent&&now-at>10500)close()
    else if(!current.sent&&now>=at+3000&&!sample.menu){
     current.sent=!!deliver(id)
     if(current.sent){
      current.sentAt=now;recent.set(id,now)
     }
    }else if(current.sent&&current.started&&now-current.contact>4800){
     if(station?.id===id)station.due=now+900
     close()
    }
   }
  }
  if(atGate&&station&&now>=station.due&&!sample.menu){
   if(current?.ending)current=null
   mark(atGate,now)
  }
 }
 function present(id){
  if(!context)return false
  if(controlled.has(id))return context.radio===id
  if(id==='nyx')return (!context.solar||context.solar==='nyx')&&nyxPlanet(context.points.at(-1))
  const row=keyMap.get(id)
  return row?.tier==='system'?context.solar===row.system:context.keys.includes(id)
 }
 // This is a main-process signal. There is no renderer API to simulate a call,
 // and no deferred replay if the screen/region was missing when the call went out.
 function atcIssued(now){
  const id=context?.radio
  if(!id||!Number.isFinite(now)||now<context.at||now-context.at>1200||context.menu||
     approach?.id!==id||approach.played||!allowed(id,preferences()))return false
  close()
  if(!deliver(id))return false
  approach.played=true
  current={id,radio:true,at:now,solar:context.solar,lastSeen:now,tracked:true,sent:true,sentAt:now}
  return true
 }
 function start(id,now){
  if(controlled.has(id)||current?.radio&&context?.radio===current.id)return false
  if(!id||!context||now-context.at>2400||context.menu||!allowed(id,preferences())||
     current?.id===id||now-(recent.get(id)??-Infinity)<60000)return false
  const row=keyMap.get(id)
  if(context.solar&&(row&&row.system!==context.solar||id==='nyx'&&context.solar!=='nyx'))return false
  if(id==='nyx'&&!present(id)&&context.points.length>1&&!/Star$/i.test(context.points.at(-1)?.id))return false
  if(!present(id)){
   if(row?.tier==='system'||row?.tier==='gateway')return false
   // Some remote outposts only have resolved physical coordinates.
   if(now-lastTravel>50000||context.keys.some(k=>keyMap.get(k)?.tier!=='planet'))return false
  }
  if(id==='tsg'&&now-lastTravel>50000)return false
  close()
  current={id,at:now,solar:context.solar,lastSeen:now,tracked:present(id)}
  return true
 }
 // Expose a fixed, local diagnostic code. Do not include location or actor data.
 function status(){
  if(!context)return 'unknown'
  const id=current?.id
  if(id&&id!=='tsg'&&allowed(id,preferences())){
   if(current.sent)return 'sent'
   return lastNow-current.at<3000?'delay':'screen'
  }
  if(context.radio){
   if(!allowed(context.radio,preferences()))return 'off'
   return approach?.played?'recent':'atc-request'
  }
  const here=present('nyx')?'nyx':lookup(context.points.at(-1),context.solar)
  if(controlled.has(here))return 'unknown'
  if(!here)return 'unknown'
  if(!allowed(here,preferences()))return 'off'
  return lastNow-(recent.get(here)??-Infinity)<60000?'recent':'waiting'
 }
 return {reset,observe,start,atcIssued,ack,status}
}
module.exports={list,keyMap,create,allowed,resolve,validMuted}
