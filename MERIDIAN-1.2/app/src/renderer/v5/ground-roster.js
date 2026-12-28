// Ground classification, restricted to roster matches and official type fields.
// Unknown variants never inherit the previous vehicle or a ship's data.
'use strict'
const GroundRoster=(()=>{
 const pool=typeof module!=='undefined'&&module.exports?require('./flight-roster.js'):typeof FlightRoster!=='undefined'?FlightRoster:[]
 const norm=v=>String(v||'').slice(0,180).normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'')
 const find=new Map(),otherClasses=new Set()
 for(const r of pool){
  if(r.kind!=='surface'){
   for(const k of [r.id,...(r.classes||[])])if(k)otherClasses.add(norm(k))
   continue
  }
  for(const s of [r.id,r.name,r.zh,...(r.classes||[]),...(r.aliases||[]),r.code+r.name])if(s)find.set(norm(s),r)
 }
 // The live HUD can send an English product name without a class, or
 // a roster alias with "Rover" inserted before the variant. Accept complete
 // names only. Hangar/mission text is never evidence of occupying a vehicle.
 for(const [id,labels] of Object.entries({
  hm6spartan:['Spartan','Anvil Spartan'],hm6centurion:['Centurion','Anvil Centurion'],
  hm6ballista:['Ballista','Anvil Ballista'],hm6auxilia:['Anvil Auxilia','Anvil HM6 Auxilia','安维尔 辅助军'],
  csvsm:['CSV Cargo','CSV SM Cargo'],mfc:['Greycat MFC'],pelican:['MISC Pelican'],
  atlsiktiakuma:['ATLS IKTI','ATLS IKTI Akuma','战斗机甲 Akuma'],
  atlscoolmetalcolor:['采矿机甲 冷金属'],atlsorangeline:['采矿机甲 橙线'],atlssnowlandcolor:['采矿机甲 雪域'],
  argoatlsgeoikti:['战斗机甲 GEO IKTI'],argoatlsiktirad:['战斗机甲 IKTI RAD'],mdc:['防空车'],
  ursa:['Ursa Rover','RSI Ursa Rover','RSI Ursa Rover Base','大熊座探测车','大熊座全地形车','大熊座漫游车'],
  ursafortuna:['Ursa Rover Fortuna','RSI Ursa Rover Fortuna','Ursa Rover Emerald'],
  ursamedivac:['Ursa Rover Medivac','RSI Ursa Rover Medivac','Nursa','RSI Nursa','医疗大熊座','大熊座医疗版'],
  ursamedivacwikelospecial:['RSI Ursa Rover Medivac Stealth','Ursa Medivac Wikelo Special']
 })){
  const row=find.get(id)
  if(row)for(const label of labels)if(!find.has(norm(label)))find.set(norm(label),row)
 }
 const scheme={
  rsi:['#6cdffb','#105473','#071017','#b6cedb','axis'],
  argo:['#ff952e','#71370b','#21170f','#e9c9a1','rig'],
  tmbl:['#d2d975','#444d20','#191b0f','#d7ddae','dash'],
  anvl:['#72ee93','#2a6235','#07160f','#bddec1','range'],
  drak:['#ffcf38','#6b5313','#15140c','#efe09e','signal'],
  grin:['#ffbb48','#6f5132','#201d1c','#e8d7c7','works'],
  misc:['#b8e9af','#546d40','#16261f','#cadaac','band'],
  orig:['#8bdfef','#214661','#0b1724','#c9e1ea','orbit'],
  mrai:['#61e1bf','#104f63','#101424','#bee0de','split'],
  cnou:['#ffbd68','#68472d','#231c16','#ecd6ac','horizon'],
  xnaa:['#db97f6','#5b285b','#191021','#efcbf2','arc'],
  default:['#ff9562','#4c2d1d','#0b0e10','#b6cedb','axis']
 }
 function category(id,kind){
  if(/atls/.test(id))return 'mech'
  if(/^(dragonfly|nox|x1|hoverquad|pulse)/.test(id)||kind==='GRAVLEV')return 'lift'
  if(/^(nova|storm)/.test(id))return 'tank'
  if(/(hm6|ballista)/.test(id))return 'truck'
  if(/^(roc|mule|csv|mfc|raptor|pelican)/.test(id))return 'utility'
  if(/^(ptv|stv|utv|cyclone)/.test(id))return 'buggy'
  if(/^(ursa|lynx|m[td]c)/.test(id))return 'rover'
  return 'unknown'
 }
 const kindOf=value=>String(value||'').toUpperCase().replace(/^VEHICLE_TYPE_/,'').replace(/-CLASS$/,'')
 // This classification is for display arbitration only. The phone gets
 // an enum, not the SDK's opaque seat or hardpoint name.
 function seatTag(value){
  const seat=String(value||'').slice(0,80).normalize('NFKC').replace(/([a-z0-9])([A-Z])/g,'$1 $2').replace(/[_./-]+/g,' ')
  if(/passenger|co ?pilot|crew|bunk|engineer|turret|gunner|副驾|乘客|炮塔|炮手|工程/i.test(seat))return 'non-driver'
  return /\b(?:pilot|driver|driving wheel)\b|驾驶(?:员|位|座|席)/i.test(seat)?'pilot':''
 }
 // flight-model may receive a vehicle state before the make or class.
 // Its English captions are placeholders even on a localized client.
 const realName=v=>typeof v==='string'&&!!v.trim()&&!/^(?:NO VEHICLE\s*\/\/\s*ON FOOT|NO VESSEL LINK|UNKNOWN|UNSPECIFIED|VEHICLE|CREW STATUS|未知|—|-)$/i.test(v.trim())
 function anonymousDriver(ship,raw){
  if(!ship)return true
  if([kindOf(raw),kindOf(ship.type)].some(t=>t==='SPACESHIP'||t==='BOAT'))return false
  return ![ship.className,ship.class_name,ship.nameEn,ship.name,ship.nameZh,ship.id].some(realName)
 }
 function lookup(ship,raw,listedOnly=false){
  if(!ship)return null
  const explicit=kindOf(raw),fallback=kindOf(ship.type)
  const kind=explicit&&explicit!=='UNKNOWN'&&explicit!=='UNSPECIFIED'?explicit:fallback
  if(kind==='SPACESHIP'||kind==='BOAT'||otherClasses.has(norm(ship.className||ship.class_name)))return null
  let r
  for(const v of [ship.className,ship.class_name,ship.nameEn,ship.name,ship.nameZh,ship.id]){
   if(!v)continue
   const id=norm(v)
   r=find.get(id)||find.get(id.replace(/^(?:rsi|tmbl|drak|anvl|misc|mrai|xnaa|orig|argo|grin|cnou)/,''))
   if(r)break
  }
  if(!r&&(listedOnly||!['GROUND','GRAVLEV'].includes(kind)))return null
  const id=r?.id||norm(ship.name||ship.className)
  const body=category(id,kind)
  const maker=r?.code||ship.makerKey||'default'
  const names={hm6spartan:'斯巴达',hm6auxilia:'辅助军',hm6centurion:'百夫长',hm6ballista:'弩炮',mtc:'战术车',mdc:'防空车',mfc:'移动制造中心',ursamedivac:'大熊座 医疗版',argoatlsgeoikti:'战斗机甲 GEO IKTI',argoatlsiktirad:'战斗机甲 IKTI RAD',atlsiktiakuma:'战斗机甲 Akuma',atlscoolmetalcolor:'采矿机甲 冷金属',atlsorangeline:'采矿机甲 橙线',atlssnowlandcolor:'采矿机甲 雪域'}
  const label=names[id]||r?.zh||ship.nameZh||ship.name||ship.className||'—'
  const en=r?.name||ship.nameEn||ship.name||ship.className||'—'
  const work=/ikti|cyclone(?:aa|tr|mt)|centurion/.test(id)?'combat':/mining/i.test(r?.role)||id.includes('atlsgeo')?'mine':/medivac|auxilia/.test(id)?'med':id==='mfc'?'make':id==='pelican'?'haul':/combat|anti-air/i.test(r?.role)||body==='tank'?'combat':/freight|cargo/i.test(r?.role)?'haul':'drive'
  const identity=id==='hm6spartan'?['装甲运兵车','Armoured personnel carrier']:id==='hm6auxilia'?['医疗与制造支援','Medical and fabrication support']:id==='mfc'?['野外制造车','Fabrication vehicle']:id==='mdc'?['机动防空车','Mobile air defence']:id==='mtc'?['战术巡逻车','Tactical vehicle']:id==='roc'?['单人采矿车','Single-seat miner']:id==='rocds'?['双人采矿车','Two-seat miner']:id==='pelican'?['货运卡车','Cargo truck']:work==='med'?['医疗救援车','Medical rover']:body==='mech'?work==='mine'?['采矿机甲','Mining suit']:work==='combat'?['战斗机甲','Combat suit']:['搬运机甲','Cargo suit']:
   id==='nova'?['重型坦克','Heavy tank']:id==='stormaa'?['防空坦克','Anti-air tank']:body==='tank'?['轻型坦克','Light tank']:id==='cyclonern'?['侦察越野车','Scout rover']:id==='cyclonerc'?['竞速越野车','Racing rover']:id==='cycloneaa'?['防空越野车','Anti-air rover']:id==='cyclonemt'||id==='cyclonetr'?['战术越野车','Tactical rover']:body==='lift'?['悬浮载具','Gravlev']:work==='mine'?['地面采矿车','Mining vehicle']:work==='haul'?['地面货运车','Freight vehicle']:
   body==='truck'||work==='combat'?['战术载具','Tactical vehicle']:id==='lynx'?['豪华旅行车','Luxury rover']:body==='buggy'?['轻型越野车','Light rover']:body==='rover'?['全地形探索车','All-terrain rover']:['地面载具','Ground vehicle']
  return {id,body,maker,label,en:en==='Ursa'?'Ursa Rover':en,work,identity,scheme:scheme[maker]||scheme.default}
 }
 return {lookup,scheme,anonymousDriver,seatTag}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=GroundRoster
