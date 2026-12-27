'use strict'
// Headless window in an isolated Electron profile. No OS input or screen capture.
const {app}=require('electron')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const player=require('../star-big-title-0.3.0/src/replay-player.cjs'),store=require('../star-big-title-0.3.0/src/replay-store.cjs')
const panelSrc=path.resolve('MERIDIAN-1.2/app/src'),base=path.resolve('out/isolated-test'),out=path.resolve(process.env.SL_QA_CAPTURE||'out/qa1226')
fs.mkdirSync(base,{recursive:true})
const userData=fs.mkdtempSync(path.join(base,'replay-view-'))
for(const key of ['appData','userData','sessionData','crashDumps'])app.setPath(key,userData)
app.disableHardwareAcceleration()
app.commandLine.appendSwitch('disable-background-networking')
app.commandLine.appendSwitch('disable-component-update')
app.commandLine.appendSwitch('disable-features','MediaRouter')
app.on('window-all-closed',()=>{})
const wait=n=>new Promise(resolve=>setTimeout(resolve,n))
const failSafe=setTimeout(()=>{console.error('FAIL Electron sandbox timed out');app.exit(3)},30000)
app.whenReady().then(async()=>{
 const source=path.join(out,'replay-both.slrec')
 const labels=JSON.parse(fs.readFileSync(path.join(out,'replay-checks.json'),'utf8')).labels
 const original=fs.readFileSync(source)
 const archive=await store.open(source,panelSrc)
 const {view,close,voice}=await player.show({archive,panelSrc,folder:userData,zh:true,hidden:true})
 try{
  const wc=view.webContents
  let triedWindow=false
  view.on('show',()=>{triedWindow=true})
  const consoleErrors=[]
  wc.on('console-message',d=>{if(d?.level==='error')consoleErrors.push(d?.message?.slice(0,170))})
  const evaluate=fn=>wc.executeJavaScript('('+fn.toString()+')()')
  const state=()=>evaluate(()=>({
   init:document.querySelector('#opening')?.hidden,save:typeof window.SLClips?.save,frames:[...document.querySelectorAll('iframe')].map(n=>({
    offline:!n.contentWindow.SLReview,export:!!n.contentWindow.SLClips,privileged:typeof n.contentWindow.require==='function'||!!n.contentWindow.latitude,
    visible:!n.contentDocument.querySelector('.cockpit')?.hidden,
    page:n.contentDocument.querySelector('.cockpit')?.dataset.page,
    tab:n.contentDocument.querySelector('.sl-atlas:not([hidden])')?.dataset.view,
    map:!!n.contentDocument.querySelector('.map-detail:not([hidden])'),
    live:!!n.contentWindow.__monitorStats?.stale,
    counts:n.contentWindow.SLReview?.frames
   })),privileged:typeof require==='function'||!!window.latitude,paused:document.querySelector('#play-icon')?.getAttribute('d')?.startsWith('M7'),
   origin:location.origin
  }))
  let st
  for(let i=0;i<50;i++){
   st=await state()
   if(st.init&&st.frames.length===2&&st.frames.every(s=>s.visible&&!s.offline&&s.counts))break
   await wait(120)
  }
  assert.equal(st.origin,'https://star-latitude-replay.invalid')
  assert.ok(st.init,JSON.stringify(st)+JSON.stringify(consoleErrors))
  assert.ok(!st.privileged)
  assert.equal(st.save,'function')
  assert.ok(st.frames.every(f=>!f.export))
  assert.equal(st.frames.length,2)
  assert.ok(st.frames.every(f=>f.visible&&!f.offline&&!f.privileged&&f.counts>0),JSON.stringify(st))
  if(!st.paused)await evaluate(()=>document.getElementById('play').click())
  const seek=async ms=>{
   await wc.executeJavaScript('(()=>{const t=document.getElementById("time");t.value='+Math.round(ms)+';t.dispatchEvent(new Event("input"))})()')
   await wait(890)
   return (await state()).frames
  }
  const pair=await seek(labels.find(r=>r[1]==='phone cargo')[0]-450)
  assert.equal(pair[0].page,'combat');assert.ok(pair[1].map)
  const next=await seek(labels.find(r=>r[1]==='stop')[0]-380)
  assert.equal(next[0].tab,'cargo');assert.equal(next[1].page,'work')
  const say=(id,value)=>voice('desk.'+id,value)
  const summary=[]
  const expect=async (kind,val,target)=>{
   const r=await say(kind,val);summary.push([kind,val,r])
   assert.equal(r.ok,true,JSON.stringify(summary))
   if(target!=null)assert.ok(Math.abs(r.ms-target)<40,JSON.stringify(summary))
  }
  await expect('mark','pause')
  await expect('seek','time/3',3000)
  await expect('mark','in',3000)
  await expect('seek','forward/2',5000)
  await expect('mark','out',5000)
  assert.equal((await say('seek','time/700')).reason,'bounds')
  assert.equal((await say('event','radar/last')).reason,'noevent')
  await expect('mark','pause',5000)
  await expect('seek','back/2',3000)
  await expect('event','any/next')
  await expect('event','any/prev')
  await expect('mark','list')
  assert.equal((await say('new','open')).reason,'blocked')
  fs.writeFileSync(path.join(out,'voice-replay.json'),JSON.stringify(summary,null,2))
  const bad=await evaluate(()=>window.SLClips.save([[0,1000],[500,600]],'join'))
  assert.equal(bad.ok,false)
  const success=await evaluate(()=>window.SLClips.save([[500,2700],[4000,6100]],'join'))
  assert.ok(success.ok&&success.saved.length===1,JSON.stringify(success))
  const opened=await store.open(path.join(userData,success.saved[0].name),panelSrc)
  assert.equal(opened.info.length,4300)
  assert.equal(opened.info.starts.length,2)
  await opened.close()
  assert.ok(original.equals(fs.readFileSync(source)))
  const denied=await evaluate(async()=>{try{await fetch('/instrument/mobile.js');return 'status-'+(await fetch('/instrument/mobile.js')).status}catch{return 'denied'}})
  assert.equal(denied,'status-404')
  const blocked=await evaluate(async()=>{try{await fetch('https://unregistered.invalid/');return false}catch{return true}})
  assert.equal(blocked,true)
  assert.equal(view.isVisible(),false);assert.equal(triedWindow,false)
  assert.equal(wc.isAudioMuted(),true)
  assert.ok(!consoleErrors.some(s=>/TypeError|ReferenceError|STAR LATITUDE/i.test(s)),JSON.stringify(consoleErrors))
  const details={electron:process.versions.electron,tracks:st.frames.length,seek1:pair,seek2:next,exportedMs:4300,preservedOriginal:true,sandbox:true,hidden:true,blockedExternal:true,liveBridge:false}
  fs.writeFileSync(path.join(out,'replay-electron.json'),JSON.stringify(details,null,2))
  console.log('PASS isolated Electron',JSON.stringify(details))
 }finally{close()}
}).then(()=>{clearTimeout(failSafe);app.exit(0)}).catch(e=>{console.error(e);app.exit(1)})
