'use strict'
// Local-only physical controls. The renderer has layout and pairing requests
// but deliberately no IPC that can trigger a game action or inject a key.
const path=require('node:path')
const fs=require('node:fs')
const {createDeckBridge,normalizeProfile,migrateProfile,MAX_PAGES,allowed}=require('./deck-bridge.cjs')
const {n4Pro,warnings,extras,panels:viewKeys,desktop:deskKeys,dialViews:views}=require('./deck-model.js')

const idOK=id=>typeof id==='string'&&/^sl-[0-9a-f]{24}$/.test(id)
const packages=Object.freeze(['com.starlatitude.streamdock.sdPlugin','com.starlatitude.streamdeck.streamDeckPlugin'])
const clean=profile=>({modelId:profile.modelId,...(profile.dialOnly?{dialOnly:true}:{}),pages:profile.pages.map(row=>({
 ...(row.follow?{follow:row.follow}:{}),...(row.stripMode==='health'?{stripMode:'health'}:{}),keys:row.keys.slice(),knobs:row.knobs.map(({press,turn})=>({press,turn}))
}))})
function layouts(dir){
 const file=path.join(dir,'deck-layouts-v1.json')
 const profiles=Object.create(null)
 let broken=false
 try{
  if(fs.existsSync(file)){
   if(fs.statSync(file).size>4194304)throw new Error('oversize')
   const raw=JSON.parse(fs.readFileSync(file,'utf8'))
   if(raw?.version!==1||!Array.isArray(raw.layouts))throw new Error('format')
   for(const {id,family,rows,cols,dials,profile} of raw.layouts.slice(-64)){
    if(!idOK(id))continue
    const d={family,rows,cols,dials}
    const next=migrateProfile(d,profile)
    profiles[id]={...d,profile:next}
   }
  }
 }catch{broken=true}
 return{
  values:Object.fromEntries(Object.entries(profiles).map(([id,x])=>[id,x.profile])),
  save({id,family,rows,cols,dials},profile){
   if(broken||!idOK(id))return false
   const next={...profiles}
   delete next[id]
   next[id]={family,rows,cols,dials,profile:clean(profile)}
   const rowsOut=Object.entries(next).slice(-64).map(([id,v])=>({id,...v}))
   const bytes=JSON.stringify({version:1,layouts:rowsOut})
   if(Buffer.byteLength(bytes)>4194304)return false
   try{
    fs.writeFileSync(file+'.pending',bytes,{mode:0o600})
    fs.renameSync(file+'.pending',file)
    for(const key of Object.keys(profiles))delete profiles[key]
    for(const {id,...entry} of rowsOut)profiles[id]=entry
    return true
   }catch{return false}
  }
 }
}
// The deck observer shares the warning detector, never the audio driver.
// Only attach it while an online N4 Pro has a free third dial. Keep numbers
// and an allowlisted warning code; clear them on a gap, menu or seat change.
function stripObserver(now=()=>performance.now()){
 let reading,seen=-Infinity,watch=false
 const policy=require('./alert-policy.cjs')
 const frac=n=>Number.isFinite(n)&&n>=0&&n<=1?Math.round(n*100):null
 const detector=policy.detector((current,_,time,v)=>{
  if(!current){reading=undefined;seen=-Infinity;return}
  // Reserves are optional. Output and the HUD's zero fallback are not a fuel reading.
  reading={boost:frac(v.flight?.instruments?.boost?.reserves),hull:frac(v.health),shield:frac(v.shields?.level),
   warning:policy.order.find(k=>warnings.includes(k)&&current[k]===true)||null}
  seen=time
 })
 const clear=()=>{reading=undefined;seen=-Infinity;detector.clear()}
 return {
  enable(on){if(watch!==on){watch=on;clear()}},
  observe(raw){
   if(!watch)return
   try{
    const time=now()
    if(!raw?.vehicle?.state||raw.game?.state!=='GAME_STATE_IN_GAME'||raw.game.menuOpen!==false||
      raw.actor?.state?.locomotion!=='ACTOR_LOCOMOTION_STATE_SEATED'||raw.source==='demo'||raw.source==='replay'){
     clear();return
    }
    detector.tick(raw,null,time)
   }catch{clear()}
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
 function snapshot(){
  if(!permitted())return{}
  const p=panels()
  const controls=p?.deck?.state?.()
  const access=p?.deck?.availableExtras?.()
  const display=p?.read?.()
  const settings=read()
  const volume=settings.alertVolume
  const target=display?.right||display?.units?.includes('desktop')?'desktopPage':
   display?.units?.includes('phone')?'phonePage':null
  const online=!!target&&display.link!=='demo'
  return{maker:controls?.maker,lang:settings.ui==='en'?'en':'zh',
   follow:display?.link==='connected'?controls?.follow:undefined,status:display?.link==='connected'?controls?.status:undefined,
   gearKind:display?.link==='connected'?controls?.gearKind:undefined,
   shieldHealth:display?.link==='connected'?controls?.shieldHealth:undefined,
   strip:{v:1,volume:settings.audioEnabled===false?0:volume,view:online?settings[target]:null,...(display?.link==='connected'?strip.read():undefined)},
   enabled:{...access?.enabled,...controls?.enabled,
    'voice.wake':typeof win?.slVoiceWake==='function',
    'audio.mute':Number.isInteger(volume),'audio.up':settings.audioEnabled!==false&&volume<100,'audio.down':settings.audioEnabled!==false&&volume>0,
    ...Object.fromEntries(Object.keys(viewKeys).map(id=>[id,online])),
    ...Object.fromEntries(deskKeys.map(id=>[id,!!openPage&&desktopReady()])),'view.next':online,'view.prev':online},
   active:{...access?.active,...controls?.active,'voice.wake':win.slVoiceListening===true,'audio.mute':settings.audioEnabled===false,...Object.fromEntries(Object.entries(viewKeys).map(([id,page])=>[id,online&&settings[target]===page]))}}
 }
 async function apply(action){
  if(!permitted()||!allowed(action,snapshot()))return false
  if(action==='voice.wake')return (await win.slVoiceWake())!==false
  if(action.startsWith('audio.')){
   const state=read(),v=state.alertVolume
   if(action==='audio.mute')return change('audioEnabled',state.audioEnabled===false)===true
   if(!Number.isInteger(v)||state.audioEnabled===false)return false
   const value=Math.max(0,Math.min(100,v+(action==='audio.up'?5:-5)))
   return v!==value&&change('alertVolume',value)===true
  }
  if(deskKeys.includes(action))return desktopReady()&&!!openPage&&await openPage(action.slice(4))===true
  if(Object.hasOwn(viewKeys,action)||action==='view.next'||action==='view.prev'){
   const display=panels()?.read()
   const key=display?.right||display?.units?.includes('desktop')?'desktopPage':'phonePage'
   const n=views.indexOf(read()[key])
   return change(key,viewKeys[action]||views[(Math.max(0,n)+(action==='view.next'?1:-1)+views.length)%views.length])===true
  }
  if(extras.includes(action))return await panels()?.deck?.pressExtra?.(action)===true
  return await panels()?.deck?.press?.(action)===true
 }
 function publish(data){
  const active=permitted()&&data.devices.some(d=>d.online)
  strip.enable(active&&data.devices.some(d=>d.online&&n4Pro({...d,...d.state})&&
    d.state.knobs[2]?.turn==='none'&&d.state.knobs[2]?.press==='none'))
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
 const receiver=createDeckBridge({profiles:saved.values,apply:async action=>{
  const ok=await apply(action)
  if(ok&&action!=='voice.wake')try{usage?.({source:'deck',id:action})}catch{}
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
