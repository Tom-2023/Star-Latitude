'use strict'
// Local-only physical controls. The renderer has layout and pairing requests
// but deliberately no IPC that can trigger a game action or inject a key.
const path=require('node:path')
const fs=require('node:fs')
const {createDeckBridge,normalizeProfile,migrateProfile,MAX_PAGES,allowed}=require('./deck-bridge.cjs')
const {n4Pro,warnings,physicalOnly,extras,panels:viewKeys,desktop:deskKeys,dialViews:views}=require('./deck-model.js')

const idOK=id=>typeof id==='string'&&/^sl-[0-9a-f]{24}$/.test(id)
const packages=Object.freeze(['com.starlatitude.streamdock.sdPlugin','com.starlatitude.streamdeck.streamDeckPlugin'])
const clean=profile=>({modelId:profile.modelId,...(profile.dialOnly?{dialOnly:true}:{}),pages:profile.pages.map(row=>({
 ...(row.follow?{follow:row.follow}:{}),...(row.stripMode?{stripMode:row.stripMode}:{}),keys:row.keys.slice(),knobs:row.knobs.map(({press,turn})=>({press,turn}))
}))})
// A device owns its working layout and its named snapshots. Keep version 1
// readable and write the two atomically. Never persist plugin handles or grants.
const {models,validGrid}=require('./deck-model.js')
const maximumBytes=16*1024*1024, presetLimit=24
const fold=s=>s.toLowerCase()
function title(s,empty=false){
 if(typeof s!=='string'||s.length>256||/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/u.test(s))return null
 const text=s.normalize('NFKC').trim().replace(/\s+/g,' ')
 return (text||empty)&&text.length<=32?text:null
}
function namedProfile(device,raw){
 if(!raw||!Array.isArray(raw.pages)||!raw.pages.length||raw.pages.length>MAX_PAGES||
    raw.dialOnly!==undefined&&typeof raw.dialOnly!=='boolean')return null
 const next=normalizeProfile(device,raw)
 if((raw.modelId??'auto')!==next.modelId||!!raw.dialOnly!==!!next.dialOnly)return null
 for(let i=0;i<next.pages.length;i++){
  const page=raw.pages[i],out=next.pages[i]
  if(!Array.isArray(page?.keys)||!Array.isArray(page.knobs)||page.keys.length!==out.keys.length||
    page.knobs.length!==out.knobs.length||(page.follow||undefined)!==out.follow||page.stripMode!==out.stripMode||
    out.keys.some((key,k)=>page.keys[k]!==key)||
    out.knobs.some(({press,turn},k)=>page.knobs[k]?.press!==press||page.knobs[k]?.turn!==turn))return null
 }
 return clean(next)
}
function layouts(dir){
 const file=path.join(dir,'deck-layouts-v1.json')
 const profiles=new Map()
 const empty=()=>({alias:'',activePreset:'',presets:[],importedModels:[]})
 const modelFits=(d,id)=>models.some(m=>m.id===id&&m.family===d.family)
 let broken=false
 try{
  if(fs.existsSync(file)){
   if(fs.statSync(file).size>maximumBytes)throw new Error('oversize')
   const raw=JSON.parse(fs.readFileSync(file,'utf8'))
   if(raw?.version!==1||!Array.isArray(raw.layouts)||raw.layouts.length>64)throw new Error('format')
   for(const row of raw.layouts){
    const {id,family,rows,cols,dials,profile}=row,d={family,rows,cols,dials}
    if(!idOK(id)||profiles.has(id)||!validGrid(d))throw new Error('device')
    const value={...d,...empty(),profile:clean(migrateProfile(d,profile))}
    if(family==='streamdock'&&row.nativeRows===true)value.nativeRows=true
    const imported=row.importedModels??[],sets=row.presets??[]
    value.alias=title(row.alias??'',true)
    if(value.alias===null||!Array.isArray(sets)||sets.length>presetLimit||
      !Array.isArray(imported)||imported.length>models.length||imported.some(m=>!modelFits(d,m)))throw new Error('sets')
    value.importedModels=[...new Set(imported)]
    for(const item of sets){
     const name=title(item.name),p=namedProfile(d,item.profile)
     if(!name||!p||value.presets.some(set=>fold(set.name)===fold(name)))throw new Error('preset')
     value.presets.push({name,profile:p})
    }
    value.activePreset=value.presets.find(s=>s.name===row.activePreset)?.name||''
    profiles.set(id,value)
   }
  }
 }catch{broken=true}
 const matches=(d,p)=>p&&d.family===p.family&&d.rows===p.rows&&d.cols===p.cols&&d.dials===p.dials
 function commit(d,meta){
  if(broken||!idOK(d.id)||!validGrid(d))return false
  const {family,rows,cols,dials}=d
  const next=new Map(profiles)
  next.set(d.id,{family,rows,cols,dials,...meta})
  if(next.size>64)return false
  const layouts=Array.from(next,([id,row])=>({id,...row}))
  const bytes=JSON.stringify({version:1,layouts})
  if(Buffer.byteLength(bytes)>maximumBytes)return false
  try{
   fs.writeFileSync(file+'.pending',bytes,{mode:0o600})
   fs.renameSync(file+'.pending',file)
   profiles.set(d.id,next.get(d.id))
   return true
  }catch{return false}
 }
 function record(d){
  const p=profiles.get(d.id)
  if(p&&!matches(d,p))return null
  return p?{...p,presets:p.presets.slice(),importedModels:p.importedModels.slice()}:{...empty(),profile:clean(d.profile)}
 }
 function run(cmd,d,x){
  const entry=record(d)
  if(!entry)return {reason:'layout'}
  if(cmd==='n4Rows'){
   if(!n4Pro({...d,...d.state})||typeof x.nativeRows!=='boolean')return {reason:'layout'}
   if(x.nativeRows)entry.nativeRows=true
   else delete entry.nativeRows
   return commit(d,entry)?{}:{reason:'storage'}
  }
  const sets=entry.presets
  const name=title(x.name,cmd==='renameDevice')
  if(name===null&&cmd!=='importPresets')return {reason:'layout'}
  const index=name?sets.findIndex(s=>fold(s.name)===fold(name)):-1
  const current=sets[index]
  let profile
  if(cmd==='renameDevice')entry.alias=name
  else if(cmd==='importPresets'){
   const key=x.modelId
   if(!modelFits(d,key)||!Array.isArray(x.items)||x.items.length>presetLimit)return {reason:'layout'}
   if(entry.importedModels.includes(key))return {}
   for(const item of x.items){
    const titleText=title(item?.name)
    const p=namedProfile(d,{modelId:key,pages:item?.pages,dialOnly:item?.dialOnly})
    if(!titleText||!p)return {reason:'layout'}
    if(sets.some(s=>fold(s.name)===fold(titleText)))continue
    if(sets.length>=presetLimit)return {reason:'limit'}
    sets.push({name:titleText,profile:p})
   }
   entry.importedModels.push(key)
  }else if(cmd==='savePreset'){
   if(current&&x.replace!==true)return {reason:'duplicate'}
   if(!current&&x.replace===true)return {reason:'ended'}
   if(!current&&sets.length>=presetLimit)return {reason:'limit'}
   const p=namedProfile(d,x.profile)
   if(!p)return {reason:'layout'}
   sets[current?index:sets.length]={name,profile:p}
   if(current&&entry.activePreset===current.name)entry.activePreset=JSON.stringify(entry.profile)===JSON.stringify(p)?name:''
  }else if(!current)return {reason:'ended'}
  else if(cmd==='previewPreset'||cmd==='loadPreset'){
   profile=namedProfile(d,current.profile)
   if(!profile)return {reason:'layout'}
   if(cmd==='previewPreset')return {profile}
   entry.profile=profile
   entry.activePreset=current.name
  }else if(cmd==='renamePreset'){
   const to=title(x.newName)
   if(!to)return {reason:'layout'}
   if(sets.some((s,i)=>i!==index&&fold(s.name)===fold(to)))return {reason:'duplicate'}
   sets[index]={...current,name:to}
   if(entry.activePreset===current.name)entry.activePreset=to
  }else if(cmd==='deletePreset'){
   sets.splice(index,1)
   if(entry.activePreset===current.name)entry.activePreset=''
  }else return {reason:'unknown'}
  return commit(d,entry)?{profile}:{reason:'storage'}
 }
 return{
  run,
  get(d){
   const p=profiles.get(d.id)
   return matches(d,p)?p.profile:undefined
  },
  nativeRows(d){
   const p=profiles.get(d?.id)
   return !!(p&&matches(d,p)&&p.nativeRows===true)
  },
  info(d){
   const p=profiles.get(d.id)
   if(!matches(d,p))return empty()
   return {alias:p.alias,presets:p.presets.map(s=>s.name),activePreset:p.activePreset,importedModels:p.importedModels.slice()}
  },
  save(d,profile){
   const entry=record(d)
   if(!entry)return false
   entry.profile=clean(profile)
   const current=entry.presets.find(s=>s.name===entry.activePreset)
   if(!current||JSON.stringify(current.profile)!==JSON.stringify(entry.profile))entry.activePreset=''
   return commit(d,entry)
  }
 }
}
// The deck observer shares the warning detector, never the audio driver.
// Only attach it while an online N4 Pro has a free third dial. Keep numbers
// and an allowlisted warning code; clear them on a gap, menu or seat change.
// Quantise only published flight instruments. Location IDs are selected
// from the packaged chart. No raw strings, mission IDs or player data leave
// this observer. A missing field stays unavailable, even at a fresh timestamp.
let placeIndex
function chartPlace(row){
 if(!row||typeof row!=='object')return
 if(!placeIndex){
  placeIndex=new Map()
  for(const [id,p] of Object.entries(require('./data/locations.json'))){
   for(const term of [id,p.key,p.zh,p.en])if(typeof term==='string'&&term){
    const key=term.trim().toLowerCase()
    if(!placeIndex.has(key))placeIndex.set(key,id)
   }
  }
 }
 for(const term of [row.id,row.displayName,row.display_name]){
  if(typeof term!=='string'||term.length>144)continue
  const id=placeIndex.get(term.trim().toLowerCase())
  if(id)return id
 }
}
const categories=[/hauling|搬运|货运|运输|haul cargo/i,/delivery|deliver |送货|递送|投递/i,
 /bounty|赏金|缉拿/i,/mercenary|消灭|佣兵|歼灭|clear out/i,/salvage|打捞|回收/i,
 /mining|采矿|矿物/i,/rescue|救援|搜救/i,/investigation|调查/i,/escort|护送|护航/i,
 /trade|trading|交易/i,/defen[cs]e|defend|保卫|防守/i]
function instruments(v,raw,last){
 const i=v.flight?.instruments||{},a=raw.actor?.state||{}
 const num=n=>Number.isFinite(n)?Math.round(n):null
 const pct=n=>Number.isFinite(n)&&n>=0&&n<=1?Math.round(n*100):null
 const master=String(v.masterMode?.mode||'').replace(/^VEHICLE_MASTER_MODE_/,'')
 const places=[]
 const chain=a.location?.hierarchy
 if(Array.isArray(chain))for(const p of chain.slice(-20)){
  const key=chartPlace(p)
  if(key&&places.at(-1)!==key)places.push(key)
 }
 const tc=a.trackedContract
 // The game sends details once per revision. Keep only the projected type
 // and counts for the same revision in this session.
 const data=tc?.details||(tc&&a._contract)
 const same=tc&&tc.revision!=null&&tc.revision===last?.revision
 const goal=String(data?.title||'').slice(0,192)
 const task=tc?(data?categories.findIndex(pattern=>pattern.test(goal))+1:same?last.task:0):null
 const stack=raw.weapons?.countermeasures
 const charges=type=>{
  if(!Array.isArray(stack)||stack.length>64)return null
  const pods=stack.filter(p=>p?.type==='COUNTERMEASURE_TYPE_'+type)
  return pods.length&&pods.every(p=>Number.isSafeInteger(p.amount)&&p.amount>=0)?
    pods.reduce((sum,p)=>sum+p.amount,0):null
 }
 return {master:master==='NAVIGATION'?'NAV':['NAV','SCM','STEALTH'].includes(master)?master:null,
  heading:Number.isFinite(i.heading)&&i.heading>=0&&i.heading<=360?Math.round(i.heading)%360:null,
  radarAltitude:num(i.radarAltitude),altitude:num(i.altitude),speed:num(i.speed),vsi:num(i.verticalSpeedIndicator),
  place:places.at(-1)||null,region:places.at(-2)||null,h2:pct(i.hydrogenFuel),qf:pct(i.quantumFuel),
  decoy:charges('DECOY'),noise:charges('NOISE'),task,
  done:!data&&same?last.done:num(data?.objectivesCompleted),
  total:!data&&same?last.total:num(data?.objectivesTotal)}
}
function stripObserver(now=()=>performance.now()){
 let reading,seen=-Infinity,watch=false,extended=false,flight,task,foot=-Infinity
 const policy=require('./alert-policy.cjs')
 const frac=n=>Number.isFinite(n)&&n>=0&&n<=1?Math.round(n*100):null
 const detector=policy.detector((current,_,time,v,raw)=>{
  if(!current){reading=task=flight=undefined;seen=foot=-Infinity;return}
  if(extended){
   flight=instruments(v,raw,time-seen>=0&&time-seen<=1050?task:null)
   const tc=raw.actor?.state?.trackedContract
   task=tc?{revision:tc.revision,task:flight.task,total:flight.total,done:flight.done}:undefined
  }
  // Reserves are optional. Output and the HUD's zero fallback are not a fuel reading.
  reading={boost:frac(v.flight?.instruments?.boost?.reserves),hull:frac(v.health),shield:frac(v.shields?.level),
   warning:policy.order.find(k=>warnings.includes(k)&&current[k]===true)||null}
  seen=time
 })
 const clear=()=>{reading=task=flight=undefined;seen=foot=-Infinity;detector.clear()}
 return {
  enable(on,extra=false){
   if(watch!==on){watch=on;clear()}
   if(extended!==extra){extended=extra;flight=task=undefined}
  },
  observe(raw){
   if(!watch)return
   try{
    const time=now()
    if(!raw?.vehicle?.state||raw.game?.state!=='GAME_STATE_IN_GAME'||raw.game.menuOpen!==false||
      raw.actor?.state?.locomotion!=='ACTOR_LOCOMOTION_STATE_SEATED'||raw.source==='demo'||raw.source==='replay'){
     clear()
     if(extended&&raw?.game?.state==='GAME_STATE_IN_GAME'&&raw.game.menuOpen===false&&
        raw.source!=='demo'&&raw.source!=='replay'&&raw.actor?.state?.locomotion&&
        raw.actor.state.locomotion!=='ACTOR_LOCOMOTION_STATE_SEATED')foot=time
     return
    }
    detector.tick(raw,null,time)
   }catch{clear()}
  },
  flight(){
   const t=now()
   if(!watch||!extended)return
   if(flight&&t>=seen&&t-seen<=1050)return {phase:'live',...flight}
   return {phase:t>=foot&&t-foot<=1050?'unseated':'waiting'}
  },
  read(){
   const age=now()-seen
   return watch&&age>=0&&age<=1050?reading:undefined
  }
 }
}
function create({dir,enabled,win,panels,read,change,receive,folder,openFolder,revealFile,openURL,port,usage=null,openPage=null,desktopReady=()=>false}){
 const saved=layouts(dir),strip=stripObserver()
 let inspecting
 let closed=false,busy=false,live=false
 const permitted=()=>!closed&&enabled()
 function displayTarget(p,display){
  if(typeof p?.deckTarget==='function')return p.deckTarget()
  return display?.right||display?.units?.includes('desktop')?'desktopPage':
   display?.units?.includes('phone')?'phonePage':null
 }
 function blockedReason(action){
  if(action==='voice.wake')return 'MIC'
  if(action.startsWith('audio.'))return read().audioEnabled===false?'MUTED':'LIMIT'
  if(Object.hasOwn(viewKeys,action)||action==='view.next'||action==='view.prev')return 'NO_DISPLAY'
  if(deskKeys.includes(action))return 'DISABLED'
  return panels()?.deck?.blockedReason?.(action)||'DISABLED'
 }
 function snapshot(device){
  if(!permitted())return{}
  const p=panels()
  const controls=p?.deck?.state?.()
  const access=p?.deck?.availableExtras?.()
  const display=p?.read?.()
  const settings=read()
  const volume=settings.alertVolume
  const target=displayTarget(p,display)
  const online=!!target&&display.link!=='demo'
  return{nativeRows:saved.nativeRows(device),maker:controls?.maker,lang:settings.ui==='en'?'en':'zh',
   follow:display?.link==='connected'?controls?.follow:undefined,status:display?.link==='connected'?controls?.status:undefined,
   gearKind:display?.link==='connected'?controls?.gearKind:undefined,
   shieldHealth:display?.link==='connected'?controls?.shieldHealth:undefined,
   strip:{v:1,volume:settings.audioEnabled===false?0:volume,view:online?settings[target]:null,
    ...(display?.link==='connected'?strip.read():undefined),
    scene:display?.link==='connected'?controls?.follow:undefined,
    flight:display?.link==='connected'?strip.flight():undefined},
   holdContext:access?.holdContext,
   enabled:{...access?.enabled,...controls?.enabled,
    'voice.wake':typeof win?.slVoiceWake==='function',
    'audio.mute':Number.isInteger(volume),'audio.up':settings.audioEnabled!==false&&volume<100,'audio.down':settings.audioEnabled!==false&&volume>0,
    ...Object.fromEntries(Object.keys(viewKeys).map(id=>[id,online])),
    ...Object.fromEntries(deskKeys.map(id=>[id,!!openPage&&desktopReady()])),'view.next':online,'view.prev':online},
   active:{...access?.active,...controls?.active,'voice.wake':win.slVoiceListening===true,'audio.mute':settings.audioEnabled===false,...Object.fromEntries(Object.entries(viewKeys).map(([id,page])=>[id,online&&settings[target]===page]))}}
 }
 async function apply(action,holdContext,device){
  if(!permitted())return false
  if(!allowed(action,snapshot(device)))return {ok:false,reason:blockedReason(action)}
  if(action==='voice.wake')return (await win.slVoiceWake())===false?{ok:false,reason:'MIC'}:true
  if(action.startsWith('audio.')){
   const state=read(),v=state.alertVolume
   if(action==='audio.mute')return change('audioEnabled',state.audioEnabled===false)===true
   if(!Number.isInteger(v)||state.audioEnabled===false)return false
   const value=Math.max(0,Math.min(100,v+(action==='audio.up'?5:-5)))
   return v!==value&&change('alertVolume',value)===true
  }
  if(deskKeys.includes(action))return desktopReady()&&!!openPage&&await openPage(action.slice(4))===true
  if(Object.hasOwn(viewKeys,action)||action==='view.next'||action==='view.prev'){
   const p=panels(),key=displayTarget(p,p?.read())
   if(!key)return {ok:false,reason:'NO_DISPLAY'}
   const current=read()[key],n=views.indexOf(current)
   // The local map can have been dismissed without changing the saved pin.
   if(action==='map.show'&&current==='map'&&p?.deck?.pressExtraResult)
    return await p.deck.pressExtraResult('map.open')
   return change(key,viewKeys[action]||views[(Math.max(0,n)+(action==='view.next'?1:-1)+views.length)%views.length])===true
  }
  const deck=panels()?.deck
  if(physicalOnly.includes(action)||extras.includes(action)){
   const held=physicalOnly.includes(action)?holdContext:undefined
   if(deck?.pressExtraResult)return await deck.pressExtraResult(action,held)
   return await deck?.pressExtra?.(action,held)===true
  }
  if(deck?.pressResult)return await deck.pressResult(action)
  return await deck?.press?.(action)===true
 }
 function publish(data){
  const active=permitted()&&data.devices.some(d=>d.online)
  const extended=active&&data.devices.some(d=>d.online&&(
   d.state.keys.some(k=>k.action.startsWith('read.'))||
   n4Pro({...d,...d.state})&&['route','systems','instruments'].includes(d.state.strip?.mode)))
  strip.enable(extended||active&&data.devices.some(d=>d.online&&n4Pro({...d,...d.state})&&
    d.state.knobs[2]?.turn==='none'&&d.state.knobs[2]?.press==='none'),extended)
  if(active!==live){
   live=active
   Promise.resolve(receive?.(active)).catch(()=>{})
  }
  if(!permitted())return
  if(!busy&&data.running&&!data.pairing&&!data.devices.length){
   void receiver.stop()
   return
  }
  if(!win.isDestroyed()&&!win.webContents.isDestroyed())win.webContents.send('deck-changed',data)
 }
 const receiver=createDeckBridge({profiles:saved.get,details:saved.info,blockedReason,apply:async(action,_device,holdContext)=>{
  const ok=await apply(action,holdContext,_device)
  if((ok===true||ok?.ok===true)&&ok?.reason!=='UNCHANGED'&&action!=='voice.wake')try{usage?.({source:'deck',id:action})}catch{}
  return ok
 },readState:snapshot,onChange:publish,port})
 const error=reason=>({ok:false,reason})
 const ok=extra=>({ok:true,state:receiver.summary(),...extra})
 async function run(cmd,x){
  if(!permitted())return error('denied')
  if(cmd==='read')return ok()
  if(cmd==='checkDock'){
   try{
    inspecting??=require('./deck-check.cjs').check(folder,receiver.summary().devices).finally(()=>{inspecting=null})
    const check=await inspecting
    return permitted()?ok({check}):error('denied')
   }catch{return error('failed')}
  }
  if(busy)return error('busy')
  busy=true
  try{
   if(cmd==='driver'||cmd==='plugin'||cmd==='profile'){
    const model=require('./deck-model.js').models.find(m=>m.id===x?.modelId)
    if(!model)return error('layout')
    const {drivers,makeProfile}=require('./deck-profile.cjs')
    if(cmd==='driver'){
     if(!openURL)return error('missing')
     await openURL(drivers[model.family])
     return ok()
    }
    if(cmd==='plugin'){
     if(!folder)return error('missing')
     const file=path.join(folder,packages[model.family==='streamdock'?0:1])
     if(!fs.statSync(file).isFile())return error('missing')
     if(await openFolder(file)){
      await openFolder(folder)
      return error('association')
     }
     return ok()
    }
    if(model.family!=='streamdeck')return error('layout')
    // Only a new file under our own app directory. No writes to vendor
    // profiles, no automatic USB control, never pass a renderer path to shell.
    const dest=path.join(dir,'DeckProfiles')
    fs.mkdirSync(dest,{recursive:true})
    const file=path.join(dest,'Star-Latitude-'+model.id+'-'+Date.now()+'.streamDeckProfile')
    fs.writeFileSync(file,makeProfile(model.id),{flag:'wx'})
    if(await openFolder(file)){
     await openFolder(dest)
     return error('import')
    }
    return ok()
   }
   if(cmd==='revealDock'){
    // Only select our own packaged file. Never open an arbitrary user path
    // or launch the installer from a voice question.
    if(!folder)return error('missing')
    const file=path.join(folder,packages[0])
    if(!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return error('missing')
    if(revealFile){await revealFile(file);return ok()}
    return await openFolder(folder)?error('failed'):ok()
   }
   if(cmd==='plugins'){
    if(!folder||!packages.every(name=>fs.statSync(path.join(folder,name)).isFile()))return error('missing')
    const problem=await openFolder(folder)
    return problem?error('missing'):ok()
   }
   if(cmd==='pair'){
    await receiver.start()
    if(!permitted()){await receiver.stop();return error('denied')}
    return ok({invite:receiver.beginPair()})
   }
   if(cmd==='stop'){await receiver.stop();return ok()}
   if(!idOK(x?.id))return error('unknown')
   const item=receiver.summary().devices.find(d=>d.id===x.id)
   if(!item)return error('ended')
   if(cmd==='revoke')return receiver.revoke(x.id)?ok():error('ended')
   if(cmd==='page')return receiver.page(x.id,x.page)?ok():error('layout')
   if(['n4Rows','renameDevice','savePreset','loadPreset','previewPreset','renamePreset','deletePreset','importPresets'].includes(cmd)){
    const result=saved.run(cmd,item,x)
    if(result.reason)return error(result.reason)
    if(cmd==='previewPreset')return ok({profile:result.profile})
    if(cmd==='loadPreset'){
     if(!receiver.edit(x.id,result.profile))return error('ended')
    }else publish(receiver.summary())
    return ok()
   }
   if(cmd==='save'){
    if(!x.profile||!Array.isArray(x.profile.pages)||x.profile.pages.length<1||x.profile.pages.length>MAX_PAGES)return error('layout')
    const profile=normalizeProfile(item,x.profile)
    if(x.page!==undefined&&(!Number.isInteger(x.page)||x.page<0||x.page>=profile.pages.length))return error('layout')
    if(!saved.save(item,profile))return error('storage')
    if(!receiver.edit(x.id,profile))return error('ended')
    if(x.page!==undefined)receiver.page(x.id,x.page)
    return ok()
   }
   return error('unknown')
  }catch(e){return error(cmd==='plugins'?'missing':e?.code==='EADDRINUSE'?'occupied':'failed')}
  finally{
   busy=false
   // A six-digit code opens the only listening window. Closing, expiring
   // or revoking the last device releases the port, including failed pairs.
   const current=receiver.summary()
   if(current.running&&!current.pairing&&!current.devices.length)void receiver.stop()
  }
 }
 async function close(){
  closed=true;strip.enable(false)
  if(live){live=false;await receive?.(false)}
  await receiver.stop()
 }
 return {run,close,observe:strip.observe}
}
module.exports={create,packages,stripObserver}
