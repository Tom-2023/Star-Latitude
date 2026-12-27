// Titles send only an arrival key. Playback is local, never a game command.
// Seat previews, replay, demo, mission titles without a valid contract and
// the presence of a ship alone never create a boarding tour.
(() => {
'use strict'
const films=new Set(['tsg','onyx','nyx','orison','hathor'])
let seat='',armed=false,powerAt=null,playing='',presented=false,arrival=null,lastTrigger='',lastAt=-Infinity
let satAt=0,welcome=null,cabinUntil=0
const prefs=()=>window.latitudePrefs||{}
const phone=()=>window.latitudeUnit!=='desktop'&&(window.latitudeUnit==='phone'||document.body?.dataset.device==='mobile')
const arriving=id=>films.has(id)&&(!phone()||prefs().phoneBriefings===true)&&
 (id==='tsg'?prefs().qvTrigger!=='off':id==='nyx'?prefs().nyxBriefing!==false:prefs().missionBriefings!==false)
const tourAllowed=role=>!phone()&&(role==='captain'?prefs().captainTour===true:role==='pilot'&&prefs().pilotTour!==false)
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
function queue(id){
 if(id!=='nyx'&&(id!=='tsg'||prefs().qvTrigger!=='arrival'))return false
 if(!arriving(id)||document.hidden||window.mobileMode?.demo||arrival||window.SLMissionFilm?.current||window.StrikeBrief?.current)return false
 const now=performance.now()
 if(lastTrigger===id&&now-lastAt<(id==='hathor'?900000:60000))return false
 arrival={id,at:now}
 return true
}
function speech(message){
 const {key,ms}=message||{}
 if(phone()||!seat||!Number.isInteger(ms)||ms<0||ms>15000)return
 const until=ms?performance.now()+ms:0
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
 liveScene=null;lastTracked=detail=null
 if(autoFilm){
  if(autoFilm===window.SLMissionFilm?.current)window.SLMissionFilm.clear()
  if(autoFilm===window.StrikeBrief?.current)window.StrikeBrief.clear()
  autoFilm=null
 }
 arrival=null;stop('seat');seat='';powerAt=welcome=null;cabinUntil=0;armed=presented=false
}
function interrupt(){
 arrival=null;stop('emergency')
 if(window.SLMissionFilm?.current)window.SLMissionFilm.clear()
 if(window.StrikeBrief?.current)window.StrikeBrief.clear()
}
function tick(m,{dock,role,still,travel,urgent,gunner,specialist,pin,k}){
 const now=performance.now()
 const danger=urgent||typeof EmergencyWarning!=='undefined'&&EmergencyWarning.nextActive(m,!m)
 liveScene=!danger&&!document.hidden&&m?.source==='live'?{m,still,dock,role,k,blocked:travel||m.context?.game!=='IN_GAME'}:null
 if(danger){interrupt();presented=true;return}
 if(document.hidden||!m){leave();return}
 const briefOpened=contractTrigger(m,{dock,role,still,travel,gunner,specialist,pin})
 if(!m.ship||!m.flags?.hasVehicle){
  // On foot is a valid place to receive a briefing. Release only the seat.
  stop('seat');arrival=null;seat='';powerAt=welcome=null;cabinUntil=0;armed=presented=false
  return
 }
 if(briefOpened)return
 const captain=role==='captain'
 const seated=!!(captain||role==='pilot')&&m.context?.motion==='SEATED'
 const id=seated?[m.ship.className||m.ship.nameEn||m.ship.name,role].join('/'):''
 if(id!==seat){
  stop('seat');seat=id;satAt=now;powerAt=welcome=null;cabinUntil=0;armed=!!seat&&tourAllowed(role);presented=false
 }
 const on=m.context?.power?.main===true
 if(!on){powerAt=null;if(m.context?.power?.main===false){welcome=null;cabinUntil=0;stop('power')}}
 else powerAt??=now
 if(!tourAllowed(role)){armed=false;stop('disabled')}
 if(travel){
  stop('travel');presented=true
  // Panel telemetry can follow a titleless arrival by one packet.
  if(arrival&&now-arrival.at>1200)arrival=null
  return
 }
 const inIntro=typeof ShipBoot!=='undefined'&&ShipBoot.presenting
 if(arrival){
  const {id,at}=arrival
  if(now-at>6500||!arriving(id)||id==='tsg'&&prefs().qvTrigger!=='arrival'||gunner||window.SLMissionFilm?.current||window.StrikeBrief?.current)arrival=null
  else if(!inIntro&&now-at>=140&&eligible(id,m)&&!document.querySelector('dialog[open]')){
   stop('arrival')
   const en=!!window.StarDisplay?.en
   const from=captain?document.querySelector('.sl-crew-console:not([hidden]) .sl-command-plot'):dock
   const opened=id==='tsg'?!specialist&&pin!=='map'&&!!window.StrikeBrief?.queue(id,true):
    window.SLMissionFilm?.mount(document.body,{id,contract:m.contract,en,steady:still,dock:from||dock})
   if(opened){presented=true;lastTrigger=id;lastAt=now}
   arrival=null
  }
 }
 if(!armed||presented||!id||!on||playing||powerAt==null||now-powerAt<3000)return
 // The console briefly holds its view through sparse packets. A retained
 // view, manual preview or replay must never stand in for a confirmed seat.
 if(window.mobileMode?.demo||m.source&&m.source!=='live'||typeof CrewStation!=='undefined'&&CrewStation.role(m)!==role)return
 // A control packet and the next telemetry frame can arrive in either order.
 const greeting=prefs()[captain?'tourGreetingCaptain':'tourGreetingPilot']
 if(prefs().tourSignals&&greeting&&!welcome&&now-powerAt<3500)return
 if(now-powerAt>35000){presented=true;return}
 if(arrival||inIntro||gunner||m.context.menuOpen||document.querySelector('dialog[open]')||
    window.SLMissionFilm?.current||window.StrikeBrief?.current||window.CommandTour?.state().active)return
 presented=true
 if(!window.CommandTour?.available(m.ship))return
 startTour(m,role,k,dock,still,now,true)
}
function startTour(m,role,k,dock,still,now,automatic){
 const captain=role==='captain'
 const started=window.CommandTour.play({
  automatic,seatElapsedMs:now-satAt,powerElapsedMs:now-powerAt,
  greeted:automatic&&!!welcome,greetingRemainingMs:Math.max(0,(welcome?.until||0)-now),
  cabinRemainingMs:Math.max(0,cabinUntil-now),
  ship:m.ship,role,maker:k,device:'desktop',en:!!window.StarDisplay?.en,steady:still,
  dock:()=>captain?document.querySelector('.sl-crew-console:not([hidden]) .sl-command-plot'):dock,
  onEnd:()=>{playing=''}
 })
 if(started)playing=seat
 return !!started
}
// A voice request reuses the current seat and live role. It cannot impersonate
// another seat, replay a preview, or change power, permissions or routing.
function replayTour(request){
 if(!liveScene||!['pilot','captain','current'].includes(request)||phone())return 'unavailable'
 const {m,role,k,dock,still,blocked}=liveScene
 if(!seat||!['captain','pilot'].includes(role)||!m.ship||!m.flags?.hasVehicle||
    m.context?.motion!=='SEATED'||request!=='current'&&role!==request||
    !tourAllowed(role)||!window.CommandTour?.available(m.ship))return 'unavailable'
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
 if(!liveScene||!films.has(id)||document.hidden||window.mobileMode?.demo)return
 previous={id,cut:id==='onyx'?cut||'overview':undefined}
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
  if(!map||String(map.system).toLowerCase()!=='nyx'||!/^nyx[ _-]?(?:i|1|one)$/i.test(map.body||''))return 'unavailable'
  request='nyx'
 }
 if(request!=='recent'&&!films.has(request))return 'unavailable'
 const wanted=request==='recent'?previous:{id:request}
 if(!wanted||!liveScene||!tracked&&!arriving(wanted.id))return 'unavailable'
 const {m,still,dock,blocked}=liveScene
 if(blocked||document.hidden||window.mobileMode?.demo||m.context?.menuOpen||
   window.CommandTour?.state?.().active||document.querySelector('input:focus,textarea:focus,[contenteditable=true]:focus,.emergency-warning:not([hidden]),.sl-hull-perimeter:not([hidden])'))return 'blocked'
 const brief=window.StrikeBrief?.current,other=window.SLMissionFilm?.current
 if(brief||other){
  if(brief?wanted.id!=='tsg':other.id!==wanted.id)return 'blocked'
  const showing=brief||other
  if(typeof showing.jump!=='function')return 'blocked'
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
 return 'opened'
}
window.SLStories=Object.freeze({tick,queue,leave,eligible,speech,remember,replayFilm,replayTour,trackedBrief,playTracked})
window.addEventListener('pagehide',leave)
document.addEventListener('visibilitychange',()=>{if(document.hidden){arrival=null;stop('hidden')}})
})()
