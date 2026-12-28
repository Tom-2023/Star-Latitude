'use strict'
// Only names or stable keys, never raw object IDs from entity logs.
const names=require('./data/locations.json')
const clean=s=>String(s||'').normalize('NFKC').trim().replace(/\s+/g,' ')
const key=s=>clean(s).replace(/^(?:洛维尔|洛威尔|罗维尔|劳威尔|罗威尔)市?$/,'罗威尔').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'')
// Curated, unambiguous display labels extend the shipped dictionary. They
// cannot manufacture an actor, position or location id in the telemetry.
const catalog=require('./data/sites-5.json')
const safeLabels=new Map()
const extra=[
 ['Ruin Station','废墟空间站'],['Ruptura OLP','鲁普图拉轨道激光平台'],
 ...['I','II','III'].map(i=>['Ruptura PAF-'+i,'鲁普图拉校准站 '+i]),
 ['Shubin Complex FOE-759','舒宾设施 FOE-759'],["Nam's Hub",'纳姆枢纽'],["Dohm's Complex",'多姆综合设施'],
 ["Burchard's Main Site",'伯查德主基地'],['Covalex Complex U3QN17','科瓦莱克设施 U3QN17'],
 ['Green Imperial Housing Exchange','六角湾'],['Checkmate Station','死局空间站']
]
const byLabel=new Map(),known=new Map()
const approvedLabels=new Map()
function index(dictionary={},additional=[]){
 safeLabels.clear();byLabel.clear();known.clear();approvedLabels.clear()
 for(const [en,zh,system,body,area,type] of [...catalog.names,...additional]){
  const record={en,zh,system,body,area,type}
  for(const label of [en,zh]){
   const k=key(label);if(!k)continue
   const prior=safeLabels.get(k)
   safeLabels.set(k,prior===null||prior&&prior.en!==en?null:record)
  }
 }
 for(const [id,v] of Object.entries({RR_P6_LEO:{en:'Ruin Station',zh:'废墟空间站'},...dictionary,...names})){
  const row={id,...v,zh:catalog.overrides[id]||facility(v.en)||v.zh};known.set(id.toLowerCase(),row)
  for(const label of [v.en,v.zh,row.zh]){
   const k=key(label);if(!k)continue
   if(!byLabel.has(k))byLabel.set(k,row)
   else if(byLabel.get(k)?.id!==id)byLabel.set(k,null)
  }
 }
 for(const [en,zh] of extra)for(const label of [en,zh]){
  const n=key(label)
  approvedLabels.set(n,{en,zh})
  if(!byLabel.has(n))byLabel.set(n,{en,zh})
 }
}
function facility(name){
 if(name==='QV Extraction Station')return 'QV 提取站'
 if(name==='QV Logistics Station')return 'QV 物流站'
 if(name==='QV Breaker Station')return 'QV 破碎站'
 return ''
}
index()
const aliases=new Map([['利夫斯基','Nyx_Levski'],['利物斯基','Nyx_Levski'],['列夫斯基','Nyx_Levski'],['levski','Nyx_Levski'],['戴玛尔','Stanton2b'],['代码尔','Stanton2b'],['戴玛','Stanton2b'],['daymar','Stanton2b'],['赤天使空间站','RR_CRU_LEO'],['炽天使空间站','RR_CRU_LEO'],['greenimperialhousingexchange','GrimHEX'],['格里姆黑克斯','GrimHEX'],['六角湾','GrimHEX'],['checkmatestation','RR_P2_L4'],['ruinstation','RR_P6_LEO'],['废墟空间站','RR_P6_LEO']])
function entry(p){
 if(!p)return
 const id=String(p.id||'').trim().toLowerCase(),n=key(p.display_name||p.displayName)
 // Never assign an unrelated stable key just because the display names coincide.
 if(known.has(id))return known.get(id)
 if(id&&!id.startsWith('label_')){
  // Known station families can have hundreds of separate instances.
  // Keep the actual reported ID instead of borrowing the first match by name.
  const en=/^Nyx_TSG_QVExtractionStation_\d+$/i.test(id)?'QV Extraction Station':
   /^Nyx_Kaboos(?:_\d+)?$/i.test(id)?'QV Logistics Station':
   /^AsteroidClusterBase_Nyx_Rockcracker(?:_\d+)?$/i.test(id)?'QV Breaker Station':''
  if(en)return {id:p.id,en,zh:facility(en)}
  return approvedLabels.get(n)||safeLabels.get(n)||undefined
 }
 return known.get(aliases.get(n)?.toLowerCase())||byLabel.get(n)||approvedLabels.get(n)||safeLabels.get(n)||undefined
}
function expanded(p){
 if(!p)return p
 const row=entry(p),d=clean(p.display_name||p.displayName)
 const id=clean(p.id)||row?.id||(d&&key(d)?'label_'+key(row?.en||d):'')
 if(id===p.id&&d&&d===p.display_name)return p
 return {...p,id,display_name:d||row?.en||''}
}
function label(p){return clean(entry(p)?.en||p?.display_name||p?.displayName)}
function nyxPlanet(p){
 // Prefer an exact reported body. A display alias may fill in an opaque ID,
 // but must not turn Nyx II, another known body or a station into Nyx I.
 if(!p)return false
 const stable=entry(p)?.id||p.id
 if(stable&&known.has(String(stable).toLowerCase()))return /^nyx1$/i.test(stable)
 return [stable,p.display_name,p.displayName,p.en,p.zh].some(n=>
  /^(?:nyx(?:1|i|one)|尼克斯(?:1|i|一|壹)(?:号|号星)?)$/.test(key(n)))
}
function signature(p){
 const row=entry(p)
 if(row?.id)return row.id.toLowerCase()
 const n=key(label(p))
 return aliases.get(n)?.toLowerCase()||key(p?.id)||n
}
function traceId(p){return entry(p)?.id||(!p?'empty':entry(p)?.en?'known-label':'other')}
const nyxStops=/^(?:Levski|People['’]s Service Station (?:Alpha|Delta|Theta|Lambda)|QV (?:Extraction Station|Logistics Station|Breaker Station(?: BRK-\d{3})?)|(?:Stanton|Pyro) Gateway(?: \(Nyx\))?)$/i
function kind(p,system){
 const en=label(p),id=p?.id||''
 const local=safeLabels.get(key(en))
 const actual=String(system||'').replace(/(?:SolarSystem| System)$/i,'').toLowerCase()
 if(local&&actual===local.system){
  if(local.area==='surface')return 'surface'
  if(actual==='nyx'&&local.area==='orbital'&&/(?:station|reststop|platform)/i.test(local.type+' '+local.en))return 'nyx'
 }
 if(/^Nyx(?:SolarSystem| System)?$/i.test(system)&&(nyxStops.test(en)||/^(?:Nyx_Levski|AsteroidClusterBase_Nyx_(?:Social_Keeger|Rockcracker)(?:_\w+)?|Nyx_TSG_QVExtractionStation_\d+|Nyx_Kaboos(?:_\d+)?|RR_JP_Nyx\w+)$/i.test(id)||aliases.get(key(en))==='Nyx_Levski'))return 'nyx'
 if(/^Stanton(?:SolarSystem| System)?$/i.test(system)&&/^RR_(?:(?:ARC|MIC|HUR|CRU)_(?:LEO|L[1-5])|JP_Stanton\w+)$/i.test(id))return 'station'
 if(/^Pyro(?:SolarSystem| System)?$/i.test(system)&&(/^(?:Checkmate(?: Station)?|Ruin Station|Orbituary|Patch City|Gaslight|Rat's Nest|Rod's Fuel 'N Supplies|Endgame|Dudley & Daughters|Starlight Service Station|Megumi Refueling)$/i.test(en)||/^RR_(?:JP_Pyro\w+|P[1-6]_(?:L[1-5]|LEO))$/i.test(id)))return 'station'
 if(/^(?:Stanton\w+_ASD_Delve_Facility_|Outpost_PAF_|UGF_|Outpost_(?!OLP_)|SecurityPost_|FOB_)|^.*_UGF_/i.test(id)||
    /^(?:Onyx Facility |Security Post |Shubin Complex FOE-|Nam's Hub|Dohm's Complex|Burchard's Main Site|Covalex Complex U3QN17)| PAF-[IV]+$/i.test(en))return 'surface'
 return ''
}
const ruleFor=type=>type==='nyx'?70000:type==='surface'?20000:null
const TRAVEL='QUANTUM_TRAVEL_STATE_TRAVELING'
const exited=s=>s==='QUANTUM_TRAVEL_STATE_IDLE'||s==='QUANTUM_TRAVEL_STATE_COOLDOWN'
function proximity(mark=()=>{}){
 let leg=null,pending=null,covered=null,observed='',lastSystem='',rejected=''
 function replay(ordinary,path,now){
  if(!covered||now>covered.until||path?.[0]?.id!==covered.system)return ordinary
  const leaf=path.at(-1)
  if(path.length===1||/Star$/i.test(leaf?.id)||/^delamar$/i.test(label(leaf)))return covered.site
  return ordinary
 }
 function clear(){leg=pending=covered=null;observed=lastSystem=rejected=''}
 function read(f,hit,now){
  const h=f?.hierarchy||[],root=h[0]?.id||'',leaf=h.at(-1)
  if(!f||f.game!=='GAME_STATE_IN_GAME'||f.availability==='NO_ACTOR'||f.game_events?.some(x=>/_ACTOR_(DEAD|RESPAWN|SPAWN)$/.test(x))){clear();return hit}
  if(root&&lastSystem&&root!==lastSystem)clear()
  if(root)lastSystem=root
  if(leaf&&observed!==leaf.id){observed=leaf.id;mark('location',traceId(leaf))}
  if(f.quantum===TRAVEL){
   pending=covered=null
   const dest=expanded(f.destination)
   if(!dest?.id||!label(dest)){
    if(!leg&&rejected!=='empty'){mark('qt-no-target','empty');rejected='empty'}
    if(leg&&now-leg.at>350)leg=null
    return
   }
   const world=/^(Stanton[1-4]|Pyro[1-6]|Nyx[1-3])$/i.test(dest.id)&&dest.id.toLowerCase().startsWith(lastSystem.replace(/(?:SolarSystem| System)$/i,'').toLowerCase())
   const type=kind(dest,lastSystem)||(world?'planet':'')
   if(!type||!lastSystem){
    const code=traceId(dest)
    if(rejected!==code){mark('qt-unmapped',code);rejected=code}
    leg=null;return
   }
   rejected=''
   const sig=signature(dest)
   if(leg?.sig!==sig){leg={sig,type,site:dest,system:lastSystem};mark('qt-target',traceId(dest))}
   leg.at=now
   if(Number.isFinite(f.eta_s)&&f.eta_s>=0&&f.eta_s<=1.25)leg.end=now+f.eta_s*1000
   else if(f.eta_s!=null||!Number.isFinite(leg.end)||Math.abs(now-leg.end)>400)leg.end=undefined
   return
  }
  rejected=''
  if(leg&&!f.quantum&&f.ship&&now-leg.at<=350)return hit
  if(leg){
   // The SDK's remaining_distance_m ends at the planned drop-out, not at the station.
   // Accept a normal crossing of the predicted end, never the path length as a range.
   if(exited(f.quantum)&&now-leg.at<=450&&Number.isFinite(leg.end)&&now-leg.end>=-150&&now-leg.end<=600){
    pending={...leg,exit:now};mark('qt-exit',leg.type)
   }else mark('qt-unconfirmed',leg.type)
   leg=null
  }
  if(covered){
   if(now>covered.until||f.quantum==='QUANTUM_TRAVEL_STATE_ALIGNING'||hit&&signature(hit)!==covered.sig&&kind(hit,root))covered=null
   else if(hit&&signature(hit)===covered.sig){mark('arrival-merged',traceId(hit));return}
  }
  if(!pending)return hit
  if(now-pending.exit>180000||!exited(f.quantum)||!f.ship||f.menu||root&&root!==pending.system){
   pending=null;return hit
  }
  if(hit&&signature(hit)!==pending.sig&&kind(hit,root)){pending=null;return hit}
  // A range can only be supplied by an independently verified, co-targeted centre distance.
  // 5.0 currently supplies no such field. Do not synthesize it from speed, radar altitude or QT.
  const r=f.siteRange,range=ruleFor(pending.type)
  const valid=range!=null&&r?.id===pending.site.id&&Number.isFinite(r?.metres)&&r.metres>=0
  if(valid)pending.ranged=true
  if(pending.ranged&&!valid||valid&&r.metres>ruleFor(pending.type))return hit&&signature(hit)===pending.sig?undefined:hit
  if(!valid&&pending.type==='surface'){
   if(!pending.waiting&&!hit){mark('qt-await-range',traceId(pending.site));pending.waiting=true}
   if(hit&&signature(hit)===pending.sig){mark('surface-hierarchy',traceId(hit));pending=null}
   return hit
  }
  if(!root||f.availability==='NO_STATE'||h.some(p=>!p.id))return
  if(!valid&&hit&&signature(hit)===pending.sig){
   mark('arrival-confirmed',traceId(hit));pending=null;return hit
  }
  // A named planet can be presented on a normal timed exit, before the
  // hierarchy catches up. A different positive location always takes priority.
  if(pending.type==='planet'&&h.length>1&&signature(leaf)!==pending.sig&&!/Star$/i.test(leaf.id)){
   if(now-pending.exit>550||hit)pending=null
   return hit
  }
  if(now-pending.exit<(pending.type==='planet'?160:350)&&!valid)return hit
  if(!valid&&now-pending.exit>2500&&!pending.ranged){pending=null;return hit}
  if(!valid&&kind(leaf,root)&&signature(leaf)!==pending.sig){
   if(now-pending.exit<1200)return
   pending=null;return hit
  }
  const target=pending.site
  mark(valid?'arrival-range':'arrival-planned',traceId(target))
  covered={sig:pending.sig,system:pending.system,site:target,until:now+180000};pending=null
  return target
 }
 // A lobby or a lift can temporarily drop the location hierarchy to just
 // its star system. A cooldown is not evidence that a pilot has departed.
 let visit=null
 // A service station may be reported first by its English name and then by
 // a container ID. This equivalence only applies to de-duplication.
 function visitKey(p){
  const n=key(label(p)),canonical=byLabel.get(n),alias=aliases.get(n);
  if(alias)return alias.toLowerCase()
  if(canonical?.id&&/^(?:RR_|AsteroidClusterBase_Nyx_Social_Keeger_|GrimHEX$|TheCollectorAsteroid_|Nyx_Levski)/i.test(canonical.id))return canonical.id.toLowerCase()
  return signature(p)
 }
 function station(p,root){
  if(!p)return false
  const id=visitKey(p)
  return /^(?:GrimHEX|TheCollectorAsteroid_Stanton[124]|RR_(?:ARC|HUR|CRU|MIC|P[1-6])_(?:LEO|L[1-5])|RR_JP_\w+|AsteroidClusterBase_Nyx_Social_Keeger_00[1-4]|Nyx_Levski)$/i.test(id)||
   /^(?:People['’]s Service Station (?:Alpha|Delta|Theta|Lambda)|Levski)$/i.test(label(p))||kind(p,root)==='station'
 }
 function check(f,hit,now){
  const h=f?.hierarchy||[],root=h[0]?.id||''
  if(visit){
   if(!f||f.game!=='GAME_STATE_IN_GAME'||f.quantum===TRAVEL||root&&root!==visit.root||
      f.game_events?.some(x=>/_ACTOR_(DEAD|RESPAWN|SPAWN)$/.test(x)))visit=null
   else if(h.some(p=>visitKey(p)===visit.sig)||!f.ship||!(f.speed_m_s>35))visit.flying=null
   else if(f.availability!=='NO_ACTOR'&&root){
    visit.flying??=now
    if(now-visit.flying>=20000)visit=null
   }
  }
  const result=read(f,hit,now)
  if(!result||!root||f.game!=='GAME_STATE_IN_GAME')return result
  const sig=visitKey(result)
  if(visit&&visit.sig===sig){
   mark('station-repeat',traceId(result))
   return
  }
  if(station(result,root))visit={root,site:result,sig,flying:null}
  else if(kind(result,root)==='surface'||f.ship&&f.speed_m_s>35&&/^(?:Stanton[1-4]|Pyro[1-6]|Nyx[1-3])(?:[a-z])?$/i.test(result.id))visit=null
  return result
 }
 return {read:check,clear(){clear();visit=null},replay(ordinary,path,now){
  if(visit&&path?.[0]?.id===visit.root&&(path.length===1||!path.slice(1).some(p=>!!label(p))))return visit.site
  return replay(ordinary,path,now)
 }}
}
module.exports={index,entry,nyxPlanet,expanded,label,extra,traceId,signature,kind,ruleFor,proximity}
