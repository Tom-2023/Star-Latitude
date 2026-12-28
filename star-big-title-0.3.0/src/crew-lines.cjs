'use strict'
// Script IDs, not arbitrary text, cross the boundary to speech synthesis.
// Keys also drive the cut sheet. Reuse a take across variants, not across voices.
const makers={
 rsi:['罗伯茨太空工业','Roberts Space Industries','#83daff','horizon'],
 aegs:['圣盾动力','Aegis Dynamics','#90ccff','anchor'],
 anvl:['铁砧航天','Anvil Aerospace','#9cf2c9','precision'],
 crus:['十字军工业','Crusader Industries','#99dfff','nourish'],
 drak:['德雷克星际','Drake Interplanetary','#ffc46c','professor'],
 orig:['起源跃动','Origin Jumpworks','#f5dfae','nourish'],
 misc:['武藏工业','MISC','#bcf1de','horizon'],
 argo:['阿尔戈航天','Argo Astronautics','#ffb36b','horizon'],
 cnou:['联合外域','Consolidated Outland','#fbc497','nourish'],
 grin:['灰猫工业','Greycat Industrial','#ffcc70','horizon'],
 tmbl:['图姆布里尔','Tumbril','#dbeaa1','nourish'],
 mrai:['未来','Mirai','#8af5d0','precision'],
 banu:['巴努','Banu','#fadf9c','horizon'],
 krig:['克鲁格星际','Kruger Intergalactic','#dcc1ff','horizon'],
 gama:['盖塔克','Gatac Manufacture','#8dffeb','horizon'],
 xnaa:['奥波阿','Aopoa','#b8e597','horizon'],
 espr:['埃斯佩里亚','Esperia','#ffbfa4','horizon'],
 grey:['格雷市场',"Grey’s Market",'#e6ced6','anchor']
}
const series=[90,80,70,60,50,45,35,25,15,5,0],compact=[100,75,35,0]
const phrases={
 pilot:['行船不规范','Fly recklessly'],
 captain:['指挥不规范','Take a risk in command'],
 gunner:['炮术不合格','Miss your mark'],
 engineer:['修船不规范','Cut corners on repairs'],
 torpedo:['操作不规范','Skip a safety check'],
 driver:['行车不规范','Drive recklessly'],
 mech:['操作不规范','Skip a safety check']
}
const classes=['pilot','captain','gunner','engineer','torpedo','driver','mech']
const actions={
 powerOn:['主电源已开启。','Main power on.'],powerOff:['主电源已关闭。','Main power off.'],
 engineOn:['引擎已启动。','Engines online.'],engineOff:['引擎已关闭。','Engines off.'],
 coolersOn:['冷却系统已开启。','Cooling online.'],coolersOff:['冷却系统已关闭。','Cooling offline.'],
 shieldOn:['护盾已开启。','Shields online.'],shieldOff:['护盾已关闭。','Shields offline.'],
 gearOn:['起落架已放下。','Landing gear down.'],gearOff:['起落架已收起。','Landing gear up.'],
 coupledOn:['耦合模式已开启。','Coupled mode engaged.'],coupledOff:['已切至解耦模式。','Decoupled mode engaged.'],
 vtolOn:['垂直起降已开启。','Vertical takeoff mode on.'],vtolOff:['垂直起降已关闭。','Vertical takeoff mode off.'],
 atc:['正在呼叫空管。','Calling air traffic control.'],dock:['已发送对接请求。','Docking request sent.'],
 cargo:['已申请装卸区。','Loading area requested.'],weaponOn:['武器已通电。','Weapons online.'],weaponOff:['武器已断电。','Weapons offline.'],
 lightsOn:['外灯已开启。','Exterior lights on.'],lightsOff:['外灯已关闭。','Exterior lights off.'],
 lockOn:['舱门已上锁。','Doors locked.'],lockOff:['舱门已解锁。','Doors unlocked.'],
 doorOn:['舱门已开启。','Doors open.'],doorOff:['舱门已关闭。','Doors closed.']
}
const lows={
 anchor:[['护盾低于安全值，注意规避。','Shields below safe levels. Take evasive action.'],['船体受损严重，立即脱离。','Major hull damage. Disengage.']],
 precision:[['护盾告急，避开火线。','Shields critical. Break contact.'],['船体告急，脱离交战。','Hull critical. Break off.']],
 professor:[['盾快撑不住了，快闪开！','Shields are failing. Move!'],['船快扛不住了，赶紧撤！','Hull’s giving way. Get clear!']],
 horizon:[['护盾低于安全水平。','Shield strength below safe limits.'],['船体完整度低于安全水平。','Hull integrity below safe limits.']],
 nourish:[['护盾偏低，请避开危险区域。','Shields low. Please steer clear of danger.'],['船体损伤严重，请尽快撤离危险区域。','Severe hull damage. Please move to safety.']],
 robot:[['警告，护盾处于危险水平。','Warning. Shield strength critical.'],['警告，船体完整度告急。','Warning. Hull integrity critical.']]
}
const crossing={
 military:['全舰注意，即将穿越星门。各就战位，系好安全带，检查个人防护。','All hands, jump point ahead. Take your stations, strap in and check protective gear.'],
 cargo:['即将穿越星门。暂停装卸，锁定货物，所有人员返回岗位并系好安全带。','Jump point ahead. Stop cargo operations, secure all loads and strap in at your stations.'],
 passenger:['各位旅客，我们即将穿越星门。餐饮和娱乐服务暂时停止，请回到座位，系好安全带。','We’re approaching a jump point. Dining and entertainment are on hold. Please return to your seats and fasten your seat belts.'],
 civil:['即将穿越星门。请返回岗位，收好随身物品，系好安全带。','Jump point ahead. Return to your stations, stow loose items and buckle up.']
}
const percentages=[...new Set([...series,...compact])]
const readout=(key,n)=>{
 if(!percentages.includes(n)||!['hull','shields'].includes(key))return
 if(key==='shields')return n===0?['护盾耗尽，船体直接暴露在攻击下。','Shields down. Hull exposed.']:['护盾剩余百分之'+n+'。','Shields at '+n+' percent.']
 return n===0?['船体完整度为零。','Hull integrity zero.']:['船体完整度剩余百分之'+n+'。','Hull integrity at '+n+' percent.']
}
// Separate sentences so a fixed maker or the all-pilot override needs no new takes.
function lines({key,voice,maker,role,n,duty}){
 if(!Object.hasOwn(makers,maker)||!Object.hasOwn(lows,voice))return []
 const out=[],push=(id,pair)=>{if(pair)out.push({id,zh:pair[0],en:pair[1]})}
 if(key==='safety'&&classes.includes(role)){
  const [zh,en]=makers[maker]
  push('from-'+maker,[zh+'提醒您，','A reminder from '+en+'.'])
  push('road',['道路千万条，安全第一条，','Wherever you go, safety comes first.'])
  const [cn,english]=phrases[role]
  push('rule-'+(role==='torpedo'?'mech':role),[cn+'，亲人两行泪。',english+' and your loved ones may pay the price.'])
 }else if(key==='gate'&&Object.hasOwn(crossing,duty))push('gate-'+duty,crossing[duty])
 else if(key==='shields'||key==='hull')push(key+'-'+n,readout(key,n))
 else if(key==='weakShields'||key==='weakHull')push(key,lows[voice][key==='weakHull'?1:0])
 else if(Object.hasOwn(actions,key))push(key,actions[key])
 return out
}
const settings=()=>({fleetVoice:'en',fleetEffect:'auto',fleetTempo:115,fleetSafety:true,fleetDamage:true,fleetHull:true,fleetControls:true,
 fleetCaution:true,fleetSubtitles:true,fleetGate:true,fleetMaker:'auto',fleetWording:'auto',fleetFrequency:'all',
 fleetSeats:[...classes],fleetKeys:Object.keys(actions),fleetSteps:percentages.slice()})
const base=settings()
function valid(field,v){
 if(!Object.hasOwn(base,field))return false
 if(typeof base[field]==='boolean')return typeof v==='boolean'
 if(Array.isArray(base[field]))return Array.isArray(v)&&v.length<=base[field].length&&new Set(v).size===v.length&&v.every(x=>base[field].includes(x))
 if(field==='fleetMaker')return v==='auto'||typeof v==='string'&&Object.hasOwn(makers,v)
 return ({fleetVoice:['en','zh'],fleetEffect:['auto','dry','pa','radio'],fleetTempo:[100,115,130,145],fleetWording:['auto','pilot'],fleetFrequency:['all','balanced','urgent']})[field]?.includes(v)===true
}
module.exports={makers,actions,phrases,series,compact,classes,lines,lows,settings,valid,percentages,crossing}
