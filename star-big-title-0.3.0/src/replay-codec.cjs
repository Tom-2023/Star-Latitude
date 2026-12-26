'use strict'
// Versioned, positive-selection projection. The recorder has no raw actor or network source.
// Both incoming UI events and reopened archives pass through the same finite vocabularies.
const path=require('node:path')
const tracks=['phone','desktop'],modes=[...tracks,'both']
const own=(o,key)=>o&&Object.hasOwn(o,key)?o[key]:undefined
const index=(a,n)=>Number.isInteger(a)&&a>=0&&a<n?a:undefined
const bounded=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max?v:undefined
const num=v=>{if(Number.isFinite(v)&&Math.abs(v)<1e15)return Math.round(v*10000)/10000}
const bool=v=>typeof v==='boolean'?v:undefined
const choose=options=>{const allow=new Set(options.split(' '));return v=>allow.has(v)?v:undefined}
const val=(x,k,f)=>f(own(x,k))
const select=(obj,types)=>{
 const out={}
 for(const [k,f]of types){
  const x=val(obj,k,f)
  if(x!==undefined)out[k]=x
 }
 return out
}
const many=(v,max,f)=>Array.isArray(v)?v.slice(0,max).map(f).filter(v=>v!=null):[]
const system=choose('stanton nyx pyro Stanton Nyx Pyro')
const height=choose('planet moon surface gate station city site system orbit space body region outpost poi area jump point unknown')
const size=choose('XS S M L XL')
const qstate=choose('OFF IDLE TRAVELING TRAVELLING COOLDOWN ALIGNING CALIBRATING SPOOLING READY COMPLETE CANCELED CANCELLED FAILED UNKNOWN UNSPECIFIED EXITING EXIT INACTIVE INTERRUPTED DISABLED TARGETING ENROUTE TUNING JAMMED OBSTRUCTED TARGET_LOCKED')
const weaponMode=choose('DEFAULT NONE ALL AUTO PRIMARY SECONDARY PRESET_1 PRESET_2 BALLISTIC ENERGY')
const lamps=choose('NOMINAL MINOR_FLASHING MINOR_ON MAJOR_FLASHING MAJOR_ON CAUTION WARNING FAILURE CRITICAL MALFUNCTION DISABLED FAULT ERROR OFFLINE ALERT ACTIVE DAMAGED DESTROYED OFF ON RED YELLOW GREEN NORMAL UNKNOWN UNSPECIFIED')
const field=(names,f)=>names.split(' ').map(k=>[k,f])
const nums=names=>field(names,num),flags=names=>field(names,bool)
const shape=fields=>v=>select(v,fields)
const leg=shape([...nums('progress seconds km kmps spentPct projectedPct'),...flags('partial completed held')])
const platform=choose('phone desktop')
const state=choose('idle connecting connected waiting_game waiting_auth auth_error unsupported error')
function link(v){
 const kind=val(v,'kind',state)
 return kind?{kind,paired:val(v,'paired',bool)===true}:undefined
}
const page=choose('home flight combat cargo work')
const pin=choose('auto cruise combat cargo mining salvage map quantum')
const seat=choose('captain gunner engineer torpedo pilot')
const course=choose('distance time')
const job=choose('home combat supply systems')
const action=choose('gear door lock atc dock cargo power engine weapon shield ready lights mode nav scm vtol coupled gsafe hud map ping scan assist esp doorclose dooropen doortoggle command cabin panel menu measure dial part decoy noise minemode salvmode countermeasure')
const viewFields=[
 ['w',v=>index(v,8193)],['h',v=>index(v,8193)],['form',platform],['page',page],['pin',pin],['side',choose('nav power')],
 ['skin',choose('orbit glass briefing classic')],['tone',choose('mist graphite planet auto')],['lang',choose('zh en system')],['edition',choose('simple plus')],
 ['crew',seat],['manual',seat],['job',job],['which',course],['atlas',choose('plan pick arms cargo')],['zone',choose('all exits guns stores med')],
 ['deck',v=>index(v,20)],['stationTab',v=>index(v,14)],['gun',v=>index(v,96)],['tab',v=>index(v,16)],
 ['tool',v=>index(v,14)],['rack',v=>index(v,64)],['boot',v=>Number.isInteger(v)?bounded(v,-1,15):undefined],
 ['mapItem',v=>index(v,512)],['mapSystem',system],
 ...flags('openMenu idle powerPopup fullMap mine walking dismissed quiet showCrew threat launch narrow')
]
function view(v){
 if(!v||typeof v!=='object')return
 const x=select(v,viewFields)
 if(!x.form||x.w<1||x.h<1||!x.w||!x.h)return
 return x
}
function pulse(p){
 const k=action(p?.key),x=index(p?.x,1001),y=index(p?.y,1001)
 return k&&x!=null&&y!=null?{key:k,x,y}:undefined
}
function build(panelSrc){
 const {shipProfile}=require(path.join(panelSrc,'telemetry/ship-profile.cjs'))
 const {gauges}=require(path.join(panelSrc,'mobile-model.cjs'))
 const project=gauges()
 const {guns}=require(path.join(panelSrc,'renderer/v5/arms-data.js'))
 const weapons=new Map()
 for(const id of Object.keys(guns)){
  const g=guns[id]
  for(const key of [id,g.name,g.zh])if(key)weapons.set(key.toLowerCase(),g.name)
 }
 const weapon=v=>typeof v==='string'&&v.length<100?weapons.get(v.toLowerCase()):undefined
 const names=new Map()
 const add=t=>{if(typeof t==='string'&&t.length>0&&t.length<=120)names.set(t.toLowerCase(),t)}
 const {names:stations,overrides}=require('./data/sites-5.json')
 for(const row of Object.values(require('./data/locations.json'))){
  add(row.en);add(row.zh)
  if(row.zh?.startsWith('玛瑙设施 '))names.set(row.zh.replace('玛瑙设施 ','玛瑙 设施 '),row.zh)
 }
 for(const pair of Object.values(require(path.join(panelSrc,'telemetry/chart-index.cjs')).names))for(const name of pair)add(name)
 for(const row of stations){add(row[0]);add(row[1]);add(row[3])}
 for(const label of Object.values(overrides))add(label)
 for(const n of ['Stanton','Nyx','Pyro','Orison','Crusader','ArcCorp','microTech','Hurston','Arial','Delamar','Area18','Grim HEX','Levski','Seraphim Station','New Babbage','QV Extraction Station'])add(n)
 // Normalize historical display strings only to labels from the bundled catalog.
 for(const [old,id] of [['代码尔','Stanton2b'],['赤天使空间站','RR_CRU_LEO'],['格里姆黑克斯','GrimHEX']]){
  if(overrides[id])names.set(old,overrides[id])
 }
 const site=v=>typeof v==='string'&&v.length<=120?names.get(v.toLowerCase()):undefined
 let previous,identity
 function ship(o){
  if(!o||typeof o!=='object')return null
  const [name,hull,makerKey,className]=['nameEn','name','makerKey','className'].map(k=>typeof o[k]==='string'?o[k].slice(0,110):'')
  const cacheKey=[name,hull,makerKey,className].join('|')
  if(cacheKey===previous)return identity
  const known=shipProfile({name:name||hull,className,makerKey})
  previous=cacheKey
  // No callsigns, named vehicles, nicknames, classes, serials or entity IDs.
  identity=known.nameEn?{...known,name:known.nameEn}:{name:'Unknown',nameEn:'Unknown',nameZh:'未识别'}
  return identity
 }
 const mapFields=[...field('place zh body region city site origin originName originZh destination destName destZh gate entryGate',site),['system',system],['level',height],['progress',num],['time',s=>typeof s==='string'&&/^\d\d:\d\d$/.test(s)?s:undefined],['phase',choose('sunrise sunset morning noon afternoon evening night dawn dusk polarDay polarNight')],['timeBasis',choose('reference game local deviceLocal deviceUTC gameUTC')]]
 const portFields=[...field('name zh',site),['source',choose('station city near location hierarchy service parent')]]
 const serviceFields=[...field('name nameZh',site),['distanceM',num],['quality',choose('reference estimated measured local nearby parent')],...flags('docking refuel berth checkPad referenceOnly'),['pads',v=>many(v,8,size)]]
 const location=shape([['walkingArea',choose('public hangar')],['port',v=>v?select(v,portFields):undefined],['map',v=>v?select(v,mapFields):undefined],['service',v=>v?select(v,serviceFields):undefined],['localService',bool],['hierarchy',v=>many(v,6,site)]])
 const mechanism=choose('RETRACTED DEPLOYING DEPLOYED RETRACTING RAISED LOWERED MOVING OPEN OPENED OPENING CLOSING CLOSED LOCKED UNLOCKED MIXED UNKNOWN ACTIVE INACTIVE ON OFF PARTIAL UNSPECIFIED UNAVAILABLE EXTENDED')
 const context=shape([
  ...flags('engineeringTerminal turret lights hud vtol armistice landedKnown menuOpen missileKnown'),
  ['specialist',seat],['pcHour',v=>bounded(v,0,24)],
  ['game',choose('IN_GAME FRONT_END IN_MENU UNSPECIFIED LOADING MAIN_MENU DISCONNECTED IN_WORLD')],
  ['role',choose('PILOT GUNNER CREW CAPTAIN PASSENGER ENGINEER TURRET CO_PILOT COPILOT UNSPECIFIED')],
  ['motion',choose('SEATED ON_FOOT EVA DEAD SWIMMING STANDING ENTERING EXITING UNSPECIFIED')],
  ['op',choose('TURRET INACTIVE REFUEL MINING SALVAGE MISSILE MISSILE_OPERATOR COMBAT SCANNING SCAN GUNS GUN QUANTUM_NAVIGATION QUANTUM_TRAVEL FLIGHT NAV NAVIGATION UNSPECIFIED DEFAULT')],
  ['kind',choose('SPACESHIP GRAVLEV BOAT VEHICLE_TYPE_SPACESHIP GROUND VEHICLE_TYPE_GROUND UNSPECIFIED')],
  ['power',shape(flags('main engine shield weapon cooling life gravity sensors shieldGen emitters'))],
  ['lamps',shape(field('misl prox pwr thr shld cool qdrv wpn radr hit',lamps))],
  ...field('gear door doorLock vtol',v=>bool(v)??mechanism(v)),
  ['seatName',n=>typeof n==='string'&&/^(?:turret|manned|remote|gunner|operator|seat|upper|lower|left|right|top|bottom|front|rear|aft|side|nose|chin|bow|port|starboard|dorsal|ventral|captain|commander|engineer|copilot|pilot|weapons|missile|torpedo|control|officer|bridge|secondary|main|[0-9 _.-])+$/i.test(n.slice(0,48))?n.slice(0,48):undefined]
 ])
 const listItem=shape([['name',weapon],...flags('powered ready'),['preset',x=>num(x)??weaponMode(x)]])
 const result={
  ship,
  flags:shape(flags('hasVehicle landed shieldPowered onFoot spooled')),
  context,
  flight:shape([...nums('speedMps heading altitude radarAltitude vsi gForce gPeak'),['masterMode',choose('NAV NAVIGATION STEALTH SCM QT QTM TRAVEL SCANNING QUANTUM FLIGHT GUNS COMBAT UNSPECIFIED ---')],['ifcs',shape(flags('coupled gSafe cruise esp proximity'))],['boost',shape([...flags('engaged critical'),...nums('output reserves')])]]),
  resources:shape(nums('h2 qf boost')),
  quantum:shape([['dest',site],['state',qstate],...nums('etaSeconds remainingM calibration spool travelProgress'),['leg',v=>v?leg(v):undefined],['lastLeg',v=>v?leg(v):undefined]]),
  vitals:shape([...nums('health oxygen hunger thirst heartRate bodyTemp gravity pressure envTemp'),['breathable',bool]]),
  defense:shape([...nums('shield hull'),['faces',v=>many(v,8,num)]]),
  location,
  systems:v=>many(v,32,shape(flags('online'))),
  weapons:shape([...flags('available staggeredFire lightAmplification gimbalsLocked useLagPips useSinglePips precisionLines useFadingPips magnifiedUi'),...nums('groupIndex fallbackConvergenceDistance'),['preset',v=>num(v)??weaponMode(v)],['list',v=>many(v,96,listItem)],['countermeasures',v=>many(v,32,shape([['amount',num],['type',choose('DECOY NOISE FLARE CHAFF')]]))]]),
  miningHeads:v=>many(v,8,a=>index(a,14)),
  telemetry:shape(nums('fps ping serverFps packetLoss frameTime')),
  bootAge:v=>bounded(v,0,22000),
  bootMs:v=>bounded(v,0,22000)
 }
 const keys=Object.keys(result)
 function capture(m){
  if(m?.source!=='live')return
  // Only the mobile projection is considered; even that is reduced again before storing.
  const raw=project({...m,wallet:undefined,contract:undefined})
  const age=num(m.timestamp-m.bootAt)
  raw.bootAge=age!==undefined?Math.round(Math.max(0,Math.min(22000,age))/100)*100:undefined
  if(m.ship)raw.ship=m.ship
  // The mobile model omits gun names outside the gunner seat. Keep catalog matches for the desktop.
  if(Array.isArray(m.weapons?.list))for(let i=0;i<raw.weapons.list.length;i++)raw.weapons.list[i].name=weapon(m.weapons.list[i]?.name)
  return keys.map(k=>result[k](raw[k])??null)
 }
 function decode(i,v){
  if(v===null)return null
  return result[keys[i]](v)??null
 }
 return {capture,keys,decode}
}
module.exports={tracks,modes,build,view,pulse,link}
