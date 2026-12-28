'use strict'
// Application-rendered voice lines are local. Neither a nickname nor a flight
// event is ever sent to a text-to-speech service.
const fs=require('node:fs'),path=require('node:path')
const voices=['factory','male','female','anchor','precision','horizon','nourish','robot','professor']
const effects=['auto','pa','radio']
const roles={welcomePilot:['驾驶员','Pilot'],welcomeCaptain:['舰长','Captain'],welcomeGunner:['炮手','Gunner'],welcomeEngineer:['工程师','Engineer'],welcomeTorpedo:['鱼雷操控员','Torpedo Officer']}
const modes=['three','loop','40s']
const defaults={evacMode:'three',evacBalance:50,voice:'factory',effect:'auto',subtitles:true,tour:false}
function options(o){
 if(!o||!voices.includes(o.voice)||!effects.includes(o.effect)||typeof o.subtitles!=='boolean'||(o.tour!==undefined&&typeof o.tour!=='boolean'))return null
 if(o.evacMode!==undefined&&!modes.includes(o.evacMode))return null
 const balance=o.evacBalance===undefined?defaults.evacBalance:o.evacBalance
 if(!Number.isInteger(balance)||balance<0||balance>100)return null
 return {evacMode:o.evacMode||'three',evacBalance:balance,voice:o.voice,effect:o.effect,subtitles:o.subtitles,tour:o.tour===true}
}
let resolve,deckIndex
function details(hull={}){
 try{
  const base=process.versions.electron&&require('electron').app?.isPackaged
    ?path.resolve(path.dirname(process.execPath),'Instruments/runtime/resources/app/src')
    :path.resolve(__dirname,'../../MERIDIAN-1.2/app/src')
  resolve??=require(path.join(base,'telemetry/ship-profile.cjs')).shipProfile
  deckIndex??=require(path.join(base,'renderer/v5/ship-layouts.js'))
  const ship=deckIndex.identify(hull)
  return {...resolve(hull),...hull,deckId:ship?.id,deckBase:ship?.base}
 }catch{return hull}
}
// Deck announcements are only used for known walkable decks. A second
// layout sheet for an external cargo bay alone is not a crew deck.
const multiDeck=new Set('starfarer starfarergemini caterpillar idrism idrisp redeemer 890jump carrack carrackwc8x carrackexpeditionwc8x carrackexpedition hullc reclaimer polaris 600itouring 600iexplorer hammerhead c2hercules m2hercules a2hercules vulture mercury valkyrie valkyrieliberatoredition mole argomolecarbonedition argomoletalusedition perseus railen 400i liberator raft galaxy ironclad ironcladassault starlancermax starlancertac clipper moth tiburon tyilui constellationmkvcentaurus hyun'.split(' '))
const passenger=new Set('300i 85x 400i 600itouring 600iexplorer 600iexecutiveedition 890jump constellationmkivphoenix constellationmkivphoenixemerald mpuvpersonnel'.split(' '))
function passengerHull(hull={},id,base){
 if(hull.type&&hull.type!=='VEHICLE_TYPE_SPACESHIP')return false
 const key=String(hull.className||hull.nameEn||hull.name||'').replace(/[^a-z0-9]/ig,'').toLowerCase()
 if(/ironclad|dropship|combat|assault|military|tactical/.test(key))return false
 return passenger.has(id)||passenger.has(base)||/^(?:orig(?:injumpworks|in)?)?(?:890j(?:ump)?|890|400i|600i(?:touring|explorer|luxury|executiveedition)?)$/.test(key)||
   /^(?:(?:rsi)?constellation(?:mkiv|mk4)?phoenix(?:emerald|gs)?|(?:crus)?(?:spirit)?e1(?:spirit)?|(?:crus)?genesis(?:starliner)?)$/.test(key)||
   /^(?:luxury )?(?:touring|passenger(?: transport)?|passenger liner)$/i.test(hull.role||'')
}
const evacuation={
 nourish:[[0,'各位请注意','Attention, please.'],[1040,'本舰船体严重受损','We have severe hull damage.'],[2590,'请乘客有序前往出口','Passengers, proceed calmly to the exits.'],[4980,'各区工作人员确认乘客全部撤离后再离开','Crew, clear your sections before you leave.']],
 anchor:[[0,'全体弃舰','All hands, abandon ship!'],[1420,'船体严重受损','Severe hull damage.'],[2400,'立即前往逃生集合点','Move to your escape stations.'],[3890,'各层负责人清舱后撤离','Deck officers, clear your decks, then get out.']],
 precision:[[0,'全体弃舰','All hands, abandon ship!'],[1560,'船体严重受损','Severe hull damage.'],[2560,'立即前往逃生集合点','Move to your escape stations.'],[4080,'各层负责人清舱后撤离','Deck officers, clear your decks, then get out.']],
 professor:[[0,'船体撑不住了','Hull’s badly hit.'],[920,'全员撤离','Everybody off the ship!'],[2030,'别停下','Keep moving.'],[2910,'各区带队的挨个舱室查清楚','Section leads, check every compartment.'],[4850,'你们最后走','You’re last out.']],
 robot:[[0,'船体严重损毁','Critical hull damage.'],[1060,'各层立即撤离','Evacuate all decks.'],[2210,'各区负责人确认无人滞留后撤离','Section leads, verify all personnel are clear before leaving.']],
 horizon:[[0,'各层注意','Attention, all decks.'],[1390,'船体严重受损','Severe hull damage.'],[2470,'请有序撤离','Evacuate in good order.'],[3970,'各区负责人清点人员后撤离','Section leads, account for your crews before leaving.']]
}
function distress(style){
 const {voice,effect}=style,group=style.multi?'deck':'light'
 const clip=voice+'-evac-'+group+'-'+effect
 const raw=read(clip)
 if(!raw)return
 const offset=effect==='radio'?178:0
 const displayEnd=raw.length/32-offset-(effect==='radio'?245:0)
 const lines=evacuation[voice].filter(([at])=>at<displayEnd-60)
 return {clip,voice,effect,pcm:raw.toString('base64'),cues:cues(lines.map(([at,zh,en],i)=>[at,lines[i+1]?.[0]||displayEnd,zh,en]),offset)}
}
function bank(hull,prefs=defaults){
 const p=details(hull),id=String(p.className||p.nameEn||p.name||'').replace(/[^A-Za-z0-9]/g,'').toLowerCase()
 const maker=String(p.makerKey||id.slice(0,4)).toLowerCase()
 const industrial=/reclaimer/.test(id),drake=maker==='drak'||/ironclad|corsair/.test(id)
 const touring=passengerHull(p,p.deckId,p.deckBase)
 const multi=multiDeck.has(p.deckId)||multiDeck.has(p.deckBase)||/^(?:orig(?:in)?)?(?:400i|600i|890j(?:ump)?)$/.test(id)
 const military=!industrial&&!touring&&(/warship|combat|fighter|bomber|carrier|gunship|intercept|destroyer|military|corvette|dropship|frigate|torpedo/i.test(p.role)||/polaris|perseus|idris|javelin|hammerhead|ironcladassault|retaliator/.test(id))
 const small=!!(/^(small|snub)$/i.test(p.size)||/^(xs|s|tiny)$/i.test(p.padType)||(!p.size&&p.lengthM>0&&p.lengthM<=29))
 let voice=prefs.voice
 if(industrial)voice='robot'
 else if(drake)voice='professor'
 else if(voice==='factory'){
  // Use the same cast for the welcome, in-seat callouts and Eason.
  // C2 and M2 are both listed as freighters but have different tour voices.
  const castId=[p.deckId,p.deckBase].find(k=>k&&Object.hasOwn(captainCast,k))
  const brand=makerAlias(maker),voicesByMaker=require('./crew-lines.cjs').makers
  if(castId)voice=captainCast[castId]
  else if(Object.hasOwn(voicesByMaker,brand))voice=voicesByMaker[brand][3]
  else if(touring)voice='nourish'
  else if(military)voice='anchor'
  else voice=maker==='xian'?'nourish':'horizon'
 }else if(voice==='male')voice=military?'anchor':'horizon'
 else if(voice==='female')voice=military?'precision':'nourish'
 return {voice,military,small,touring,multi,effect:prefs.effect==='auto'?(small?'radio':'pa'):prefs.effect}
}
const cached=new Map()
function read(name){
 if(cached.has(name))return cached.get(name)
 if(!/^[a-zA-Z0-9-]+$/.test(name))return
 let f
 try{f=fs.readFileSync(path.join(__dirname,'voices',name+'.wav'))}catch{return}
 if(f.length<684||f.length>321024||f.toString('ascii',0,4)!=='RIFF'||f.toString('ascii',8,16)!=='WAVEfmt '||f.readUInt16LE(20)!==1||f.readUInt16LE(22)!==1||f.readUInt32LE(24)!==16000||f.readUInt16LE(34)!==16||f.toString('ascii',36,40)!=='data'||f.readUInt32LE(40)!==f.length-44||f.length%2)return
 const data=f.subarray(44)
 cached.set(name,data);return data
}
const bell=Buffer.from(require('./flight-chimes.cjs').chime,'base64')
function join(before,main,after,pause=0){
 const size=before.length+main.length+after.length+pause*2
 if(size>320000)return null
 const gap=Buffer.alloc(pause)
 return Buffer.concat([before,gap,main,gap,after])
}
const cues=(rows,delay=0)=>rows.map(([at,until,zh,en])=>({at:Math.round(delay+at),until:Math.round(delay+until),zh,en}))
function make(key,hull={},prefs=defaults){
 if(key==='easonAck'){
  const {voice}=bank(hull,prefs)
  const clip='ack-'+voice,raw=read(clip)
  // One direct answer, without the PA chimes that frame a ship-wide broadcast.
  return raw&&{clip,voice,effect:'reply',pcm:raw.toString('base64'),cues:cues([[0,raw.length/32,'随时待命','Standing by.']])}
 }
 if(key==='cabinPA'){
  const audio=read('cabin')
  return audio&&{pcm:audio.toString('base64'),voice:'nourish',effect:'pa',cues:cues([
   [1460,2930,'欢迎登舰','Welcome aboard.'],
   [2930,5870,'请您入座  系好安全带','Please take your seat and fasten your seat belt.'],
   [5870,8140,'祝您旅途愉快','We hope you enjoy the flight.']
  ])}
 }
 const role=roles[key],emergency=key==='ejectVoice'
 if(!emergency&&!role)return
 const style=bank(hull,prefs),suf=key.slice(7)
 if(emergency){
  const voice=distress(style)
  if(voice)return voice
 }
 const specialist=style.voice==='professor'||style.voice==='robot'
 const names=emergency?['anchor-evac']:specialist
   ? [suf==='Captain'?style.voice+'-pa-Captain':style.voice+'-welcome-'+style.effect+'-'+suf]
   : [style.voice+'-'+style.effect+'-'+suf]
 const clip=names.find(x=>!!read(x))
 if(!clip)return
 const raw=read(clip),short=style.military||style.effect==='radio'
 const intro=short?read('mil-in')||bell:bell,outro=short?read('mil-out')||bell:bell
 // A distress call must never wait for the longer public-address signal.
 const before=emergency?Buffer.alloc(0):intro,after=emergency?Buffer.alloc(0):outro
 const main=join(before,raw,after)
 if(!main)return
 const text=emergency?cues([[0,1750,'全体人员  立即撤离','All hands, abandon ship!'],[1750,4410,'重复  立即撤离','Repeat, abandon ship!']]):
  cues([[0,Math.max(2010,Math.min(2850,raw.length/32+140)),'欢迎登舰  '+role[0],'Welcome aboard, '+role[1]+'.']],before.length/32)
 return {pcm:main.toString('base64'),cues:text,clip,voice:clip.split('-')[0],effect:style.effect}
}
function sample(name){
 if(!/^(?:navy-[abcde]|evac-(?:cabin|general)|(?:(?:fbw|777)-)?too-low-gear|(?:gear-(?:up|down|check)|radar-lock)(?:-male)?)$/.test(name))return
 return read(name)?.toString('base64')
}
const makerAlias=code=>({aopo:'xnaa',tumb:'tmbl',krgr:'krig',mirai:'mrai',grcy:'grin'})[code]||code
const captainCast={
 "400i": "nourish",
 "600iexplorer": "nourish",
 "600itouring": "nourish",
 "890jump": "nourish",
 "a2hercules": "anchor",
 "asgard": "precision",
 "c2hercules": "horizon",
 "carrack": "horizon",
 "carrackexpedition": "horizon",
 "caterpillar": "professor",
 "constellationmkivandromeda": "horizon",
 "constellationmkivaquila": "horizon",
 "constellationmkivphoenix": "nourish",
 "constellationmkivphoenixemerald": "nourish",
 "constellationmkivtaurus": "horizon",
 "constellationmkivtauruswikelowarspecial": "horizon",
 "constellationmkvcentaurus": "horizon",
 "galaxy": "horizon",
 "hammerhead": "anchor",
 "hullc": "horizon",
 "idrism": "anchor",
 "idrisp": "anchor",
 "ironclad": "professor",
 "ironcladassault": "professor",
 "liberator": "precision",
 "m2hercules": "anchor",
 "perseus": "anchor",
 "polaris": "anchor",
 "reclaimer": "robot",
 "starfarer": "horizon",
 "starfarergemini": "anchor",
 "starlancermax": "horizon",
 "starlancertac": "anchor",
 "tiburon": "anchor"
}
// The welcome recordings and the command tours predate the 0.6 reply bank.
// Use the recording actually cast for a tour, then the maker for uncast hulls.
// The desktop keeps its original wake line and ignores stale ship telemetry.
function easonReply(phase,hull,prefs=defaults,override='auto',desktop=false){
 if(phase!=='wake'&&phase!=='return')return null
 if(desktop&&phase==='wake')return make('easonAck',{},prefs)
 const h=desktop?{}:details(hull||{})
 const style=bank(h,prefs)
 const voice=style.voice
 const effect=desktop?style.effect:['pa','radio','dry'].includes(override)?override:style.effect
 // The Reclaimer uses the Anchor master with offline mechanical processing.
 const drySource=voice==='robot'&&effect==='dry'?'anchor':voice
 const clip=drySource==='horizon'&&effect==='pa'&&phase==='return'?'eason-copy':
     ['eason',drySource,effect,phase].join('-')
 const raw=read(clip)
 if(!raw)return null
 const words=phase==='wake'?['我在听','Standing by.']:['收到','Copy that.']
 return {clip,voice,effect,pcm:raw.toString('base64'),cues:cues([[0,raw.length/32,...words]])}
}
// The desktop glass sounds are UI cues. Neither cue is a ship announcement.
function deskCue(phase){
 const name=phase==='timeout'?'glass-timeout':(phase==='wake'||phase==='return')?'glass-wake':''
 const pcm=name&&read(name)
 return pcm?{clip:name,pcm:pcm.toString('base64'),effect:'ui',cues:[]}:null
}
module.exports={details,deskCue,easonReply,passengerHull,roles,voices,defaults,options,bank,make,sample}
