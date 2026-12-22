'use strict'
// Only names or stable keys, never raw object IDs from entity logs.
const names=require('./data/locations.json')
const clean=s=>String(s||'').normalize('NFKC').trim().replace(/\s+/g,' ')
const key=s=>clean(s).toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'')
// Curated, unambiguous display labels extend the shipped dictionary. They
// cannot manufacture an actor, position or location id in the telemetry.
const catalog=require('./data/sites-5.json')
const safeLabels=new Map()
for(const [en,zh,system,body,area,type] of catalog.names){
 const record={en,zh,system,body,area,type}
 for(const label of [en,zh]){
  const k=key(label);if(!k)continue
  const prior=safeLabels.get(k)
  safeLabels.set(k,prior===null||prior&&prior.en!==en?null:record)
 }
}
const extra=[
 ['Ruin Station','废墟空间站'],['Ruptura OLP','鲁普图拉轨道激光平台'],
 ...['I','II','III'].map(i=>['Ruptura PAF-'+i,'鲁普图拉校准站 '+i]),
 ['Shubin Complex FOE-759','舒宾设施 FOE-759'],["Nam's Hub",'纳姆枢纽'],["Dohm's Complex",'多姆综合设施'],
 ["Burchard's Main Site",'伯查德主基地'],['Covalex Complex U3QN17','科瓦莱克设施 U3QN17'],
 ['Green Imperial Housing Exchange','格里姆黑克斯'],['Checkmate Station','死局空间站']
]
const byLabel=new Map(),known=new Map()
for(const [id,v] of Object.entries(names)){
 const row={id,...v,zh:catalog.overrides[id]||v.zh};known.set(id.toLowerCase(),row)
 for(const label of [v.en,v.zh,row.zh]){
  const k=key(label);if(!k)continue
  if(!byLabel.has(k))byLabel.set(k,row)
  else if(byLabel.get(k)?.id!==id)byLabel.set(k,null)
 }
}
const approvedLabels=new Map()
for(const [en,zh] of extra)for(const label of [en,zh]){
 const n=key(label)
 approvedLabels.set(n,{en,zh})
 if(!byLabel.has(n))byLabel.set(n,{en,zh})
}
const aliases=new Map([['利夫斯基','Nyx_Levski'],['利物斯基','Nyx_Levski'],['列夫斯基','Nyx_Levski'],['levski','Nyx_Levski'],['戴玛尔','Stanton2b'],['代码尔','Stanton2b'],['戴玛','Stanton2b'],['daymar','Stanton2b'],['赤天使空间站','RR_CRU_LEO']])
function entry(p){
 if(!p)return
 const id=String(p.id||'').trim().toLowerCase(),n=key(p.display_name||p.displayName)
 // Never assign an unrelated stable key just because the display names coincide.
 if(known.has(id))return known.get(id)
 if(id&&!id.startsWith('label_'))return approvedLabels.get(n)||safeLabels.get(n)||undefined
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
function signature(p){
 const row=entry(p)
 if(row?.id)return row.id.toLowerCase()
 const n=key(label(p))
 return aliases.get(n)?.toLowerCase()||key(p?.id)||n
}
function traceId(p){return entry(p)?.id||(!p?'empty':entry(p)?.en?'known-label':'other')}
const nyxStops=/^(?:Levski|People['’]s Service Station (?:Alpha|Delta|Theta|Lambda)|QV (?:Extraction Station|Breaker Station(?: BRK-\d{3})?)|(?:Stanton|Pyro) Gateway(?: \(Nyx\))?)$/i
function kind(p,system){
 const en=label(p),id=p?.id||''
 const local=safeLabels.get(key(en))
 const actual=String(system||'').replace(/(?:SolarSystem| System)$/i,'').toLowerCase()
 if(local&&actual===local.system){
  if(local.area==='surface')return 'surface'
  if(actual==='nyx'&&local.area==='orbital'&&/(?:station|reststop|platform)/i.test(local.type+' '+local.en))return 'nyx'
 }
 if(/^Nyx(?:SolarSystem| System)?$/i.test(system)&&(nyxStops.test(en)||/^(?:Nyx_Levski|AsteroidClusterBase_Nyx_(?:Social_Keeger|Rockcracker)(?:_\w+)?|Nyx_TSG_QVExtractionStation_\d+|RR_JP_Nyx\w+)$/i.test(id)||aliases.get(key(en))==='Nyx_Levski'))return 'nyx'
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
 let leg=null,pending=null,covered=null,observed='',lastSystem=''
 function replay(ordinary,path,now){
  if(!covered||now>covered.until||path?.[0]?.id!==covered.system)return ordinary
  const leaf=path.at(-1)
  if(path.length===1||/Star$/i.test(leaf?.id)||/^delamar$/i.test(label(leaf)))return covered.site
  return ordinary
 }
 function clear(){leg=pending=covered=null;observed=lastSystem=''}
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
    if(leg&&now-leg.at>350)leg=null
    return
   }
   const type=kind(dest,lastSystem)
   if(!type||!lastSystem){leg=null;return}
   const sig=signature(dest)
   if(leg?.sig!==sig){leg={sig,type,site:dest,system:lastSystem};mark('qt-target',traceId(dest))}
   leg.at=now
   if(Number.isFinite(f.eta_s)&&f.eta_s>=0&&f.eta_s<=1.25)leg.end=now+f.eta_s*1000
   else if(f.eta_s!=null||!Number.isFinite(leg.end)||Math.abs(now-leg.end)>400)leg.end=undefined
   return
  }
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
   if(hit&&signature(hit)===pending.sig){mark('surface-hierarchy',traceId(hit));pending=null}
   return hit
  }
  if(!root||f.availability==='NO_STATE'||h.some(p=>!p.id))return
  if(!valid&&hit&&signature(hit)===pending.sig){
   mark('arrival-confirmed',traceId(hit));pending=null;return hit
  }
  if(now-pending.exit<350&&!valid)return hit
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
 return {read,clear,replay}
}
module.exports={entry,expanded,label,extra,traceId,signature,kind,ruleFor,proximity}