// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict'
const { stations, coords } = require('./service-catalog.cjs')
const { records, fold } = require('../renderer/v5/station-guide.js')
const { placeOf } = require('./star-map.cjs')

const ranks = ['Tiny', 'XS', 'S', 'M', 'L', 'XL']
const sizes = { Snub:'XS', Small:'S', Medium:'M', Large:'L', Capital:'XL' }
const cities = {
 area18:['十八区','18区','Riker Memorial Spaceport'],
 orison:['奥里森','奥利森','August Dunlow Spaceport'],
 newbabbage:['新巴贝奇','新巴贝基','New Babbage Interstellar Spaceport','NBIS'],
 lorville:['罗威尔','洛维尔','洛威尔','罗维尔','劳威尔','Teasa Spaceport'],
 levski:['列夫斯基','利夫斯基','利物斯基','Levski Spaceport']
}
// Match a gateway within its host system. A jump point, the system name
// and the station next to the jump point have different meanings.
// Some records omit their hangar sizes. Use marked reference data only
// for explicitly named facilities. Never infer sizes from a station class.
// Reference pages: Staffel Tiger's Stanton notes and Star Docs, in SOURCES.md.
const rest = new Set(('ARC-L1 ARC-L2 ARC-L3 ARC-L5 CRU-L4 CRU-L5 HUR-L2 HUR-L3 HUR-L4 HUR-L5 MIC-L1 MIC-L2 MIC-L3 MIC-L4 MIC-L5').toLowerCase().split(' '))
const extraDock = new Set(('ARC-L1 ARC-L2 ARC-L3 ARC-L4 ARC-L5 HUR-L2 HUR-L4 MIC-L1 MIC-L2 MIC-L3 MIC-L4 MIC-L5').toLowerCase().split(' '))
const index = new Map()
const regional = new Map()
const key = (sys,term)=>sys+'/'+fold(term)
for (const row of stations) {
 const sys = fold(row.system), name = fold(row.name)
 const guide = records.find(r=>r.system===sys && r.match.includes(name))
 const labels = cities[name] || []
 const aliases = [row.name, ...(guide ? [guide.id,guide.key,...guide.terms] : labels)]
 const short = row.name.replace(/^(?:HUR|MIC|CRU|ARC)-L\d\s+/,'')
 const position = row.coords || [...aliases,short].map(alias=>coords[fold(alias)]).find(Boolean)
 const code=row.name.split(' ')[0].toLowerCase()
 const supplement=sys==='stanton'&&!row.pads.length
 const pads=!supplement?row.pads:
  guide?.id==='GrimHEX'?['XL']:rest.has(code)?code==='mic-l1'?['M','L']:['S','M','L']:row.pads
 const docking=!!row.docking||sys==='stanton'&&(extraDock.has(code)||['RR_ARC_LEO','RR_CRU_LEO'].includes(guide?.id))
 const station={...row,pads,docking,coords:position||null,nameZh:guide?.zh||labels[0]||'',
  referredPads:pads!==row.pads,referredDock:docking&&!row.docking}
 if (!regional.has(sys)) regional.set(sys,[])
 regional.get(sys).push(station)
 for (const alias of aliases) {
  const id=key(sys,alias)
  if (id!==sys+'/') index.set(id,index.has(id) && index.get(id)!==station ? null : station)
 }
}
function reference(name) {
 const location = coords[fold(name)]
 return location?.body && location.xyz?.length===3 && location.xyz.every(Number.isFinite) ? location : null
}
function serviceNavigation(ship, map, quantum) {
 const sys=fold(map?.system)
 const candidates=regional.get(sys)
 const pad=ranks.includes(ship?.padType)?ship.padType:sizes[ship?.size]
 if (!pad || !candidates) return null
 const hull=fold(ship.nameEn||ship.className||ship.name)
 // An XL requirement alone does not imply compatibility with a docking arm.
 const canDock=/^(?:rsi|aegs|orig|misc)?(?:idris[mp]|polaris|890jump|hammerhead|perseus|hullc)/.test(hull)
 const berth=s=>s.pads.find(p=>ranks.indexOf(p)>=ranks.indexOf(pad))
 const fits=s=>!!berth(s)||canDock&&s.docking
 function identify(s) {
  const dock=canDock&&s.docking&&(pad==='XL'||!berth(s))
  return {...s,berth:dock?'dock':berth(s)||'',checkPad:!fits(s),
   referenceOnly:dock?s.referredDock:s.referredPads}
 }
 const traveling=quantum?.state==='TRAVELING'
 const dest=traveling ? String(quantum.dest||map.destName||'').trim() : ''
 if (traveling&&!dest) return null
 const terms=traveling?[dest]:[map.stationId,map.city,map.site,map.place]
 const exact=terms.filter(Boolean).map(t=>index.get(key(sys,t))).find(Boolean)
 if (exact && (fits(exact)||!exact.pads.length)) {
  // An empty pad list means no size evidence. A service exists at the
  // named location, but the UI must not promise an available berth.
  const distanceM=traveling&&Number.isFinite(quantum.remainingM)&&quantum.remainingM>=0?quantum.remainingM:null
  return {...identify(exact),distanceM,quality:traveling?'quantum':'onsite'}
 }
 const goal=traveling&&!exact?placeOf({displayName:dest},sys):null
 const origin=exact?.coords || terms.map(reference).find(Boolean) || reference(goal?.name)
 const body=fold(origin?.body||exact?.body||(traveling?goal?.body:map.body))
 // A missing body is not a region. Never treat two empty body names as a match.
 if (!body) return null
 const near=candidates.filter(s=>fits(s)&&(fold(s.body)===body||fold(s.coords?.body)===body))
 if (!near.length) return null
 // VerseTime coordinates are offsets in a specific body's frame. Do not
 // measure from one moon to another or from a star to a planet in this frame.
 near.sort((a,b)=>Number(identify(a).referenceOnly)-Number(identify(b).referenceOnly))
 const estimates=[]
 if (origin) for(const s of near) {
  if (!s.coords||fold(s.coords.body)!==fold(origin.body)) continue
  const distanceM=Math.hypot(...origin.xyz.map((x,i)=>x-s.coords.xyz[i]))*1000
  if (Number.isFinite(distanceM)) estimates.push({...s,distanceM})
 }
 if (estimates.length) {
  estimates.sort((a,b)=>a.distanceM-b.distanceM)
  return {...identify(estimates[0]),quality:traveling?'destination-reference':'reference'}
 }
 // Only identify a service in the region. Do not label it as nearest.
 return {...identify(near[0]),distanceM:null,quality:traveling?'destination-region':'region'}
}
module.exports={serviceNavigation}
