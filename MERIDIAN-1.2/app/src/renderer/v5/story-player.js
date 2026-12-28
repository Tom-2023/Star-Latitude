// Titles send only an arrival key. Playback is local, never a game command.
// Seat previews, replay, demo, mission titles without a valid contract and
// the presence of a ship alone never create a boarding tour.
(() => {
'use strict'
const films=new Set(['tsg','onyx','nyx','orison','hathor'])
let seat='',armed=false,powerAt=null,playing='',presented=false,arrival=null,lastTrigger='',lastAt=-Infinity
let satAt=0,welcome=null,cabinUntil=0,safetyUntil=0
const prefs=()=>window.latitudePrefs||{}
const phone=()=>window.latitudeUnit!=='desktop'&&(window.latitudeUnit==='phone'||document.body?.dataset.device==='mobile')
const site=id=>/^arrival-(?:\d\d|nyx|pyro|stanton)$/.test(id)&&!!window.SLArrivalGuide?.get?.(id)
const arriving=id=>(films.has(id)||site(id))&&(!phone()||prefs().phoneBriefings===true)&&
 (site(id)?(!prefs().arrivalMuted?.includes(id)&&(window.SLArrivalGuide.get(id).tier==='system'?prefs().systemAuto!==false:prefs().arrivalAuto!==false)):
 (id==='tsg'?prefs().qvTrigger!=='off':id==='nyx'?prefs().nyxBriefing!==false:prefs().missionBriefings!==false))
const playbackHere=()=>!phone()||prefs().phoneBriefings===true
const tourAllowed=role=>playbackHere()&&(role==='captain'?prefs().captainTour===true:role==='pilot'&&prefs().pilotTour!==false)
// A host-verified tracked contract starts the mission clock. Arrival titles
// remain independent for Nyx I and the explicitly selected QV arrival mode.
function activeContract(c){
 if(!c||c.finished===true||c.completed===true||c.active===false||c.accepted===false||c.tracked===false)return false
 if(/^(?:cancelled|canceled|failed|abandoned|completed|offered|expired|untracked)$/i.test(c.status||''))return false
 if(c.total>0&&c.completed>=c.total||Number.isSafeInteger(c.endsAt)&&c.endsAt<=Date.now())return false
 return c.tracked===true||!/^[0-]*$/.test(String(c.id??c.contractId??c.contract_id??'').trim())
}
function principal(value){
 return String(value||'').normalize('NFKC').replace(/<(EM\d+)>[\s\S]*?<\/\1>/ig,'')
  .replace(/<[^>]{0,64}>/g,' ').split(/\\n|[\r\n\[【]/,1)[0].trim().replace(/\s+/g,' ').replace(/,P$/i,'')
}
function contractFilm(c){
 if(!activeContract(c))return ''
 const headings=[c.title,c.template,c.templateId,c.titleKey,c.contractTemplate,c.contractId,c.id].filter(Boolean).map(principal)
 const matches=[]
 if(window.StrikeBrief?.activeGroup?.(c))matches.push('tsg')
 if(headings.some(x=>/^(?:@?(?:northrock_SOO_(?:intro|repeat)_title_\d+|soo2_contract_name)|siege of orison|orison platforms under attack|retake (?:the )?platforms from nine tails|(?:围攻奥[里利迪]森|奥[里利迪]森之围|奥里森平台遭到袭击|从九尾手中夺回平台))$/i.test(x)))matches.push('orison')
 const olp=/^@?RAIN_collectresources_(?:multiple|single)_OLP(?:_name_01)?$/i
 if(!headings.some(x=>/^@?RAIN_collectresources_/i.test(x)&&!olp.test(x))&&
    headings.some(x=>olp.test(x)||/^(?:研究需要关键资源|需要研究资源|Vital Resources Needed For Research|Need Resource for Research)$/i.test(x)))matches.push('hathor')
 if(window.SLOnyx?.match(c))matches.push('onyx')
 return matches.length===1?matches[0]:''
}
function eligible(id,m){
 if(!arriving(id))return false
 if(id==='tsg')return window.StrikeBrief?.allowed(m)===true
 return id==='nyx'||contractFilm(m?.contract)===id
}
const seen=new Set()
let selection=null,autoFilm=null
function consumed(seq){
 seen.add(seq)
 if(seen.size>64)seen.delete(seen.values().next().value)
}
// Cards may launch only the currently tracked film. A stale button, another
// map's title or the voice player's history must never choose a different cut.
let lastTracked=null,detail=null
function trackedKey(c){
 return JSON.stringify([c.id,c.contractId,c.contract_id,c.title,c.template,c.templateId,c.contractTemplate,c.titleKey,c.endsAt])
}
function noteTracked(c,id){
 if(Number.isSafeInteger(c.briefSeq)&&c.briefSeq>0)consumed(c.briefSeq)
 // The host omits briefSeq after the 60 s automatic window. Keep the button
 // labelled Replay while the same contract is open, including on foot.
 lastTracked={id,key:trackedKey(c),seq:c.briefSeq}
}
function trackedBrief(c){
 if(!activeContract(c))return null
 const key=trackedKey(c)
 if(detail?.key!==key)detail={key,id:contractFilm(c)}
 const {id}=detail
 if(!id)return null
 const phoneOff=phone()&&prefs().phoneBriefings!==true
 const ready=!phoneOff&&(id==='tsg'?!!window.StrikeBrief?.canShow?.():!!window.SLMissionFilm?.has?.(id))
 const watched=seen.has(c.briefSeq)||!!(lastTracked?.id===id&&lastTracked.key===key&&
  (!c.briefSeq||!lastTracked.seq||lastTracked.seq===c.briefSeq))
 return {key,id,seq:c.briefSeq,ready,phoneOff,watched}
}
function playTracked(expected,dock){
 if(!liveScene||document.hidden||window.mobileMode?.demo)return 'blocked'
 const {m,still,blocked}=liveScene,c=m.contract,choice=trackedBrief(c)
 if(!choice?.ready||!expected||choice.id!==expected.id||choice.key!==expected.key||
    choice.seq&&expected.seq&&choice.seq!==expected.seq)return 'unavailable'
 if(blocked||m.context?.menuOpen||window.SLMissionFilm?.current||window.StrikeBrief?.current||
   window.CommandTour?.state?.().active||typeof ShipBoot!=='undefined'&&ShipBoot.presenting||
   typeof GroundCabin!=='undefined'&&GroundCabin.presenting||
   document.querySelector('dialog[open],.emergency-warning:not([hidden]),.sl-hull-perimeter:not([hidden]),.seat-transfer:not([hidden]),.sl-atlas:not([hidden])'))return 'blocked'
 // The card is also the return destination. Keep its scroll, filters, and
 // selected wing intact. Automatic-trigger switches do not disable manual play.
 const opts={en:!!window.StarDisplay?.en,steady:still,dock}
 const item=choice.id==='tsg'?window.StrikeBrief.mount(document.body,opts):
   window.SLMissionFilm.mount(document.body,{...opts,id:choice.id,contract:c})
 if(!item)return 'unavailable'
 autoFilm=item;arrival=null;lastTrigger=choice.id;lastAt=performance.now()
 noteTracked(c,choice.id)
 return 'opened'
}
function contractTrigger(m,{dock,role,still,travel,gunner,specialist,pin}){
 const c=m?.contract
 if(autoFilm&&autoFilm!==window.SLMissionFilm?.current&&autoFilm!==window.StrikeBrief?.current)autoFilm=null
 if(document.hidden||m?.source!=='live'||window.mobileMode?.demo||!Number.isSafeInteger(c?.briefSeq)||
    c.briefSeq<1||!Number.isSafeInteger(c.trackedMs)||c.trackedMs<0||c.trackedMs>60000||seen.has(c.briefSeq))return false
 if(!activeContract(c))return false
 // Do not parse titles or scan route tables on every display refresh.
 if(selection?.seq!==c.briefSeq||selection.title!==c.title||selection.id!==c.id){
  selection={seq:c.briefSeq,title:c.title,id:c.id,film:contractFilm(c)}
 }
 const id=selection.film
 if(!id||!arriving(id)||(id==='tsg'&&prefs().qvTrigger==='arrival'))return false
 if((id==='tsg'&&window.StrikeBrief?.current)||window.SLMissionFilm?.current?.id===id){
  consumed(c.briefSeq);return false
 }
 if(c.trackedMs<45000||travel||gunner||specialist&&role!=='captain'||pin==='map'||m.context?.menuOpen||
    window.SLMissionFilm?.current||window.StrikeBrief?.current||typeof ShipBoot!=='undefined'&&ShipBoot.presenting||
    document.querySelector('dialog[open]'))return false
 // Revalidate immediately before starting, including the chosen Onyx wing.
 if(contractFilm(c)!==id)return false
 const en=!!window.StarDisplay?.en
 const from=role==='captain'?document.querySelector('.sl-crew-console:not([hidden]) .sl-command-plot'):dock
 const ground=!m.ship||!m.flags?.hasVehicle||m.context?.motion==='ON_FOOT'
 const origin=ground?null:from||dock||null
 stop('contract')
 const opened=id==='tsg'?window.StrikeBrief?.mount?.(document.body,{en,dock:origin,steady:still,ground}):
   window.SLMissionFilm?.mount(document.body,{id,contract:c,en,steady:still,dock:origin,ground})
 if(!opened)return false
 autoFilm=opened
 noteTracked(c,id)
 presented=true;arrival=null;lastTrigger=id;lastAt=performance.now()
 return true
}
let activeLocation=null,manualLocation=false,latestLocation='',sitePulse=-Infinity
function reportSite(phase){
 if(manualLocation||!activeLocation||!/^arrival-\d\d$/.test(activeLocation.id))return
 const packet={op:'arrival',phase,key:activeLocation.id}
 if(typeof window.sendNarration==='function')window.sendNarration(packet)
 else window.monitor?.narrate?.(packet)
 sitePulse=performance.now()
}
function finishLocation(forget=false){
 if(forget)latestLocation=''
 if(arrival&&(site(arrival.id)||arrival.id==='nyx'))arrival=null
 if(!activeLocation)return
 const item=activeLocation
 reportSite('end')
 activeLocation=null;manualLocation=false
 if(autoFilm===item)autoFilm=null
 if(window.SLMissionFilm?.current===item)window.SLMissionFilm.clear()
}
function locationTick(m,now,travel,dock,still){
 if(travel||m.source!=='live'||window.mobileMode?.demo||m.context?.game!=='IN_GAME'){
  if(!travel||activeLocation||!arrival||now-arrival.at>1200)finishLocation(true)
  return false
 }
 if(activeLocation){
  const permitted=manualLocation?playbackHere():arriving(activeLocation.id)
  if(window.SLMissionFilm?.current!==activeLocation||!permitted)finishLocation()
  else {if(now-sitePulse>1100)reportSite('hold');return true}
 }
 // Nyx I is a location with its own switch. Dispatching it through the QV
 // contract path used to discard it on foot and at a turret.
 if(!arrival||arrival.id!=='nyx'&&!site(arrival.id))return false
 const {id,at}=arrival
 if(now-at>6500||!arriving(id)){arrival=null;return false}
 if(now-at<120||m.context.menuOpen||playing||window.CommandTour?.state?.().active||
    typeof ShipBoot!=='undefined'&&ShipBoot.presenting||now<safetyUntil||now<cabinUntil||now<welcome?.until||
    window.SLMissionFilm?.current||window.StrikeBrief?.current||
    document.querySelector('dialog[open],.sl-atlas:not([hidden]):not([data-passive])'))return true
 const ground=!m.ship||!m.flags?.hasVehicle||m.context?.motion==='ON_FOOT'
 const item=window.SLMissionFilm?.mount?.(document.body,{id,steady:still,en:!!window.StarDisplay?.en,ground,dock:ground?null:dock||null})
 arrival=null
 if(!item)return false
 activeLocation=autoFilm=item
 latestLocation=lastTrigger=id;lastAt=now;presented=true
 reportSite('start')
 return true
}
function queue(id){
 if(id==='arrival-stop'){finishLocation(true);return true}
 if(!site(id)&&id!=='nyx'&&(id!=='tsg'||prefs().qvTrigger!=='arrival'))return false
 if(!arriving(id)||document.hidden||window.mobileMode?.demo||arrival||window.SLMissionFilm?.current||window.StrikeBrief?.current)return false
 const now=performance.now()
 if(lastTrigger===id&&now-lastAt<(id==='hathor'?900000:60000))return false
 arrival={id,at:now}
 return true
}
function speech(message){
 const {key,ms}=message||{}
 if(!playbackHere()||!seat||!Number.isInteger(ms)||ms<0||ms>15000)return
 const until=ms?performance.now()+ms:0
 if(key==='safetyHold'){safetyUntil=until;return}
 if(key==='cabinPA'){
  cabinUntil=until
  if(playing)window.CommandTour?.cabin?.(ms)
 }else if(key===(seat.endsWith('/captain')?'welcomeCaptain':'welcomePilot')){
  welcome=ms?{until}:null
  if(playing&&ms)window.CommandTour?.greeted?.(ms)
 }
}
function stop(reason){
 if(playing){playing='';window.CommandTour?.stop(reason)}
}
function leave(){
 finishLocation(true)
 liveScene=null;lastTracked=detail=null
 if(autoFilm){
  if(autoFilm===window.SLMissionFilm?.current)window.SLMissionFilm.clear()
  if(autoFilm===window.StrikeBrief?.current)window.StrikeBrief.clear()
  autoFilm=null
 }
 arrival=null;stop('seat');seat='';powerAt=welcome=null;cabinUntil=safetyUntil=0;armed=presented=false
}
function interrupt(){
 finishLocation()
 arrival=null;stop('emergency')
 if(window.SLMissionFilm?.current)window.SLMissionFilm.clear()
 if(window.StrikeBrief?.current)window.StrikeBrief.clear()
}
// One automatic tour per live hull in this session, shared by all its seats.
// VehicleState has no serial or destruction event. Keep the watch through
// on-foot samples, power cycles and link gaps, including a trip on a snub.
// A live zero followed by leaving and boarding a healthy ship rearms it.
const watch=new Map()
const hullName=m=>String(m?.ship?.className||m?.ship?.nameEn||m?.ship?.name||'').trim().toLowerCase()
const watchable=m=>m?.source==='live'&&!window.mobileMode?.demo&&m.context?.game==='IN_GAME'
function readWatch(m){
 if(!watchable(m))return
 const onboard=m.flags?.hasVehicle&&!m.flags.onFoot&&m.context?.motion==='SEATED'
 const hull=onboard?hullName(m):''
 if(m.context?.motion==='ON_FOOT'||hull){
  for(const [key,status] of watch)if(key!==hull&&status==='zero')watch.set(key,'left')
 }
 if(!hull||!watch.has(hull))return
 const hp=m.defense?.hull
 if(hp===0&&watch.get(hull)==='played')watch.set(hull,'zero')
 else if(Number.isFinite(hp)&&hp>0){
  if(watch.get(hull)==='left')watch.delete(hull)
  else if(watch.get(hull)==='zero')watch.set(hull,'played')
 }
}
function markSeen(m){
 if(!watchable(m))return
 const hull=hullName(m)
 if(!hull)return
 watch.set(hull,'played')
}
function tick(m,{dock,role,still,travel,urgent,gunner,specialist,pin,k}){
 const now=performance.now()
 readWatch(m)
 const danger=urgent||typeof EmergencyWarning!=='undefined'&&EmergencyWarning.nextActive(m,!m)
 liveScene=!danger&&!document.hidden&&m?.source==='live'?{m,still,dock,role,k,blocked:travel||m.context?.game!=='IN_GAME'}:null
 if(danger){interrupt();presented=true;return}
 if(document.hidden||!m){leave();return}
 // An arrival may reserve this frame for up to 6.5 s. Release an old
 // seat first, even if the last ship object is still in the on-foot frame.
 const captain=role==='captain'
 const aboard=m.ship&&m.flags?.hasVehicle&&!m.flags.onFoot
 const seated=aboard&&(captain||role==='pilot')&&m.context?.motion==='SEATED'
 const id=seated?[m.ship.className||m.ship.nameEn||m.ship.name,role].join('/'):''
 if(seat&&id!==seat){
  stop('seat');seat='';powerAt=welcome=null;cabinUntil=safetyUntil=0;armed=presented=false
 }
 if(locationTick(m,now,travel,dock,still))return
 const briefOpened=contractTrigger(m,{dock,role,still,travel,gunner,specialist,pin})
 if(!aboard){
  // An on-foot location film is independent of a crew tour.
  arrival=null;powerAt=welcome=null;cabinUntil=safetyUntil=0;armed=presented=false
  return
 }
 if(briefOpened)return
 if(id!==seat){
  stop('seat');seat=id;satAt=now;powerAt=welcome=null;cabinUntil=safetyUntil=0;armed=!!seat&&tourAllowed(role);presented=false
 }
 const on=m.context?.power?.main===true
 if(!on){powerAt=null;if(m.context?.power?.main===false){welcome=null;cabinUntil=0;stop('power')}}
 else powerAt??=now
 if(!tourAllowed(role)){armed=false;stop('disabled')}
 else if(id&&!armed){
  // The user can opt in after the seat was reported. A fresh safety delay
  // applies and the live hull ledger still suppresses repeat tours.
  armed=true;presented=false;powerAt=on?now:null
 }
 if(travel){
  stop('travel');presented=true
  // Panel telemetry can follow a titleless arrival by one packet.
  if(arrival&&now-arrival.at>1200)arrival=null
  return
 }
 const inIntro=typeof ShipBoot!=='undefined'&&ShipBoot.presenting
 if(arrival?.id==='tsg'){
  const {at}=arrival
  if(now-at>6500||!arriving('tsg')||prefs().qvTrigger!=='arrival'||gunner||window.SLMissionFilm?.current||window.StrikeBrief?.current)arrival=null
  else if(!inIntro&&now-at>=140&&eligible('tsg',m)&&!document.querySelector('dialog[open]')){
   stop('arrival')
   if(!specialist&&pin!=='map'&&window.StrikeBrief?.queue('tsg',true)){presented=true;lastTrigger='tsg';lastAt=now}
   arrival=null
  }
 }
 if(now<safetyUntil||!armed||presented||!id||!on||playing||powerAt==null||now-powerAt<3000)return
 // The console briefly holds its view through sparse packets. A retained
 // view, manual preview or replay must never stand in for a confirmed seat.
 if(window.mobileMode?.demo||phone()&&!watchable(m)||m.source&&m.source!=='live'||typeof CrewStation!=='undefined'&&CrewStation.role(m)!==role)return
 // A control packet and the next telemetry frame can arrive in either order.
 const greeting=prefs()[captain?'tourGreetingCaptain':'tourGreetingPilot']
 if(prefs().tourSignals&&greeting&&!welcome&&now-powerAt<3500)return
 if(now-powerAt>35000){presented=true;return}
 if(arrival||inIntro||gunner||m.context.menuOpen||document.querySelector('dialog[open]')||
    window.SLMissionFilm?.current||window.StrikeBrief?.current||window.CommandTour?.state().active)return
 presented=true
 if(watch.has(hullName(m))||m.defense?.hull===0||!window.CommandTour?.available(m.ship))return
 startTour(m,role,k,dock,still,now,true)
}
function startTour(m,role,k,dock,still,now,automatic){
 const captain=role==='captain'
 const started=window.CommandTour.play({
  automatic,seatElapsedMs:now-satAt,powerElapsedMs:now-powerAt,
  greeted:automatic&&!!welcome,greetingRemainingMs:Math.max(0,(welcome?.until||0)-now),
  cabinRemainingMs:Math.max(0,cabinUntil-now),
  ship:m.ship,role,maker:k,device:phone()?'phone':'desktop',en:!!window.StarDisplay?.en,steady:still,
  dock:()=>captain?document.querySelector('.sl-crew-console:not([hidden]) .sl-command-plot'):dock,
  onEnd:()=>{playing=''}
 })
 if(started){playing=seat;markSeen(m)}
 return !!started
}
// A voice request reuses the current seat and live role. It cannot impersonate
// another seat, replay a preview, or change power, permissions or routing.
function replayTour(request){
 if(!liveScene||!['pilot','captain','current'].includes(request)||!playbackHere())return 'unavailable'
 const {m,role,k,dock,still,blocked}=liveScene
 if(!seat||!['captain','pilot'].includes(role)||!m.ship||!m.flags?.hasVehicle||
    m.context?.motion!=='SEATED'||request!=='current'&&role!==request||
    m.defense?.hull===0||!tourAllowed(role)||!window.CommandTour?.available(m.ship))return 'unavailable'
 const id=[m.ship.className||m.ship.nameEn||m.ship.name,role].join('/')
 if(blocked||id!==seat||document.hidden||window.mobileMode?.demo||m.context?.menuOpen||
    m.context?.power?.main!==true||typeof CrewStation==='undefined'||CrewStation.role(m)!==role||
    window.SLMissionFilm?.current||window.StrikeBrief?.current||typeof ShipBoot!=='undefined'&&ShipBoot.presenting||
    typeof GroundCabin!=='undefined'&&GroundCabin.presenting||
    document.querySelector('dialog[open],.seat-transfer:not([hidden]),.sl-atlas:not([hidden]),.emergency-warning:not([hidden]),.sl-hull-perimeter:not([hidden])'))return 'blocked'
 const active=window.CommandTour.state()
 if(active.active){
  if(playing!==id||active.role!==role||active.phase!=='playing'||!window.CommandTour.seek(0))return 'blocked'
  if(active.paused)window.CommandTour.pause(false)
  return 'opened'
 }
 if(!startTour(m,role,k,dock,still,performance.now(),false))return 'unavailable'
 presented=true;arrival=null
 return 'opened'
}
// The history contains only the most recent film and Onyx cut on this display.
// Checks for an actual mount keep previews, failed opens and hidden players out.
let previous=null,liveScene=null
function remember(id,cut){
 if(!liveScene||!films.has(id)&&!site(id)||document.hidden||window.mobileMode?.demo)return
 previous={id,cut:id==='onyx'?cut||'overview':undefined}
}
// A direct replay also works when this location never auto-played.
// Resolve only a confirmed map position. Never use a flight plan, selected
// target or a planet above a different, unrecognized station.
function mapFilm(map){
 const norm=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'')
 const system=norm(map?.system).replace(/(?:solar)?system$/,'')
 if(!['nyx','pyro','stanton'].includes(system))return ''
 const rows=(window.SLArrivalGuide?.list?.()||[]).filter(r=>r.system===system&&r.tier!=='system')
 const detail=map.stationId||map.site||map.city||map.gate||map.region
 const labels=[map.stationId,map.site,map.city,map.gate,map.place,map.zh]
 if(!detail&&!map.place&&(map.level==='body'||!map.level))labels.push(map.body)
 for(const name of labels){
  const k=norm(name)
  if(!k)continue
  if(system==='nyx'&&/^(?:nyx(?:1|i|one)|尼克斯(?:1|i|一|壹)(?:号|号星)?)$/.test(k)&&!detail)return 'nyx'
  if(system==='stanton'){
   const city=[['area18','十八区','rikermemorialspaceport','里克纪念空港'],['orison','奥里森','augustdunlowspaceport','奥古斯特顿洛空港'],['lorville','罗威尔','洛维尔','洛威尔','罗维尔','劳威尔','teasaspaceport','特萨空港'],['newbabbage','新巴贝奇','newbabbageinterstellarspaceport','nbis']].findIndex(group=>group.includes(k))
   if(city!==-1)return 'arrival-'+(city+10)
  }
  const found=rows.filter(r=>{
   if(r.tier==='planet'&&detail)return false
   const id=r.id.split(':').at(-1)
   return [r.id,id,id.split('/').at(-1),r.name_en,r.name_zh].some(n=>norm(n)===k)
  })
  if(found.length===1)return found[0].key
 }
 return map.level==='system'&&!detail&&!map.body&&!map.place&&!map.destination?'arrival-'+system:''
}
function replayFilm(request){
 const tracked=request==='tracked'
 if(tracked){
  const choice=trackedBrief(liveScene?.m.contract)
  if(!choice?.ready)return 'unavailable'
  if(!window.StrikeBrief?.current&&!window.SLMissionFilm?.current)return playTracked(choice,liveScene.dock)
  // An Onyx film may be running for another operation at the same site.
  // Replay only if the exact cut matches the currently tracked contract.
  if(choice.id==='onyx'&&window.SLMissionFilm?.current?.id==='onyx'&&
     window.SLMissionFilm.current.key!==(window.SLOnyx?.resolve(liveScene.m.contract)?.key||'overview'))return 'blocked'
  request=choice.id
 }
 if(request==='location'){
  const map=liveScene?.m.location?.map
  request=activeLocation?.id||mapFilm(map)||latestLocation
  if(!request)return 'unavailable'
 }
 if(request!=='recent'&&!films.has(request)&&!site(request))return 'unavailable'
 const wanted=request==='recent'?previous:{id:request}
 if(!wanted||!liveScene)return 'unavailable'
 // Location switches and per-site checkboxes only gate automatic playback.
 // User requests still require a live scene and permission on this device.
 const location=wanted.id==='nyx'||site(wanted.id)
 if(!tracked&&!(location?playbackHere():arriving(wanted.id)))return 'unavailable'
 const {m,still,dock,blocked}=liveScene
 if(blocked||document.hidden||window.mobileMode?.demo||m.context?.menuOpen||
   window.CommandTour?.state?.().active||document.querySelector('input:focus,textarea:focus,[contenteditable=true]:focus,.emergency-warning:not([hidden]),.sl-hull-perimeter:not([hidden])'))return 'blocked'
 const brief=window.StrikeBrief?.current,other=window.SLMissionFilm?.current
 if(brief||other){
  if(brief?wanted.id!=='tsg':other.id!==wanted.id)return 'blocked'
  const showing=brief||other
  if(typeof showing.jump!=='function')return 'blocked'
  if(location&&activeLocation===showing&&!manualLocation){
   reportSite('end')
   manualLocation=true
  }
  showing.jump(0,false)
  return 'opened'
 }
 if(document.querySelector('dialog[open],.ship-boot:not([hidden]),.sl-atlas:not([hidden])'))return 'blocked'
 const ground=!m.ship||!m.flags?.hasVehicle||m.context?.motion==='ON_FOOT'
 const opts={en:!!window.StarDisplay?.en,steady:still,dock:ground?null:dock||null,ground}
 const c=wanted.id==='onyx'&&m.contract&&window.SLOnyx?.match(m.contract)?m.contract:null
 const item=wanted.id==='tsg'?window.StrikeBrief?.mount?.(document.body,opts):
   window.SLMissionFilm?.mount(document.body,{...opts,id:wanted.id,route:wanted.cut,contract:c})
 if(!item)return 'unavailable'
 // Manual replay never arms or consumes a contract timer.
 autoFilm=item;arrival=null
 if(location){activeLocation=item;manualLocation=true}
 return 'opened'
}
window.SLStories=Object.freeze({tick,queue,leave,eligible,speech,remember,replayFilm,replayTour,trackedBrief,playTracked})
window.addEventListener('pagehide',leave)
document.addEventListener('visibilitychange',()=>{if(document.hidden){finishLocation(true);arrival=null;stop('hidden')}})
})()
