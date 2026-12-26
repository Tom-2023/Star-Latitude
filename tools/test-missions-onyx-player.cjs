'use strict'
// Offline native media test. Mute the host output, never replace the decoder,
// media clock, animation clock or timer. Exercise the actual drawing surface.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const dir=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5')
const qa=path.resolve(__dirname,'../out/qa1226')
const out=process.env.SL_MISSIONS_OUT||path.join(qa,'mission-rc-onyx-player')
const routes=['P3M1','RAIN_CollectResources_YormandiEyes','P1M1','P1M2','P1M3','overview','P2M1','P2M2','P2M3','P2M4','ItemGathering_ASD','P3Repeat','bhg_bounty_title_ASD_Engineering_001','bhg_bounty_title_ASD_Research_001','engineering','research','P2M1_Repeat','P2M2_Repeat','P2M3_Repeat','P2M4_Repeat']
const tests=routes.map((route,i)=>({id:'onyx',route,file:'onyx-'+String(i+1).padStart(2,'0')+'.mp3'}))
for(const [id,file] of [['hathor','hathor-voice.mp3'],['orison','orison-voice.mp3'],['nyx','nyx-mira.mp3']])tests.push({id,file})
const results=[],external=[],errors=[]
function save(){
 fs.mkdirSync(out,{recursive:true})
 fs.writeFileSync(path.join(out,'playback.json'),JSON.stringify({tested:results.length,external,errors,results},null,2))
}
async function exercise({id,route,file,url,phone}){
 const M=SLMissionFilm,check=(ok,s)=>{if(!ok)throw Error(file+' '+s)}
 const wait=t=>new Promise(res=>setTimeout(res,t))
 const until=async(pred,label,timeout=3600)=>{
   const start=performance.now()
   while(!pred()){
    if(performance.now()-start>timeout)throw Error(file+' timeout '+label+' '+JSON.stringify(events.slice(-5)))
    await wait(12)
   }
 }
 const mark=()=>performance.now()
 const options={id,route,paused:true}
 window.latitudeUnit=phone?'phone':'desktop'
 window.latitudePrefs={phoneBriefings:!phone}
 const pref='sl.brief.voice.1'
 localStorage.removeItem(pref)
 const n=audios.length
 if(phone){
   check(!M.mount(document.body,options)&&audios.length===n,'mobile opted out')
   window.latitudePrefs.phoneBriefings=true
   document.body.dataset.device='mobile'
 }
 const f=M.mount(document.body,options)
 check(f&&M.current===f&&audios.length===n+1,'mount')
 const audio=audios[n],root=f.root
 const ui=cmd=>root.querySelector('[data-cmd='+cmd+']')
 const click=cmd=>ui(cmd).click()
 const details=()=>events.filter(e=>e.n===n)
 const playing=()=>audio.readyState>=2&&!audio.paused&&!audio.seeking
 check(audio instanceof HTMLAudioElement&&audio.src===url,'source '+audio.src)
 check(M.mount(document.body,options)===f&&!M.mount(document.body,{id:id==='onyx'?'orison':'onyx'}),'reentry')
 check(audios.length===n+1,'duplicate audio')
 await until(()=>root.dataset.flight==='play','first frame')
 check(audio.paused&&f.paused,'paused entry')
 check(ui('voice').getAttribute('aria-pressed')===(phone?'false':'true'),'unconfigured voice preference')
 if(phone){
   click('pause')
   await wait(130)
   check(f.time>0&&audio.paused&&!details().some(e=>e.e==='playing'),'phone default silent')
   click('voice')
   await until(playing,'mobile enable')
   click('pause')
 }
 const script=M.script(id,route)
 const start=script[0][0]*1000+105
 f.jump(start,false)
 await until(()=>playing()&&audio.currentTime*1000>start+145&&Math.abs(f.time-audio.currentTime*1000)<115,'decoded speech')
 check(audio.currentSrc===url,'decoded URL')
 check(Math.abs(f.duration-audio.duration*1000)<110,'duration '+audio.duration+' vs '+f.duration)
 const sync=[Math.round(Math.abs(f.time-audio.currentTime*1000))]
 click('pause')
 check(f.paused&&audio.paused,'pause')
 const a0=audio.currentTime,z=f.time
 await wait(85)
 check(f.time===z&&Math.abs(audio.currentTime-a0)<.02,'pause drift')
 const bar=root.querySelector('input')
 const middle=script[Math.floor(script.length/2)][0]*1000+120
 bar.value=String(middle);bar.dispatchEvent(new Event('input',{bubbles:true}))
 check(f.paused&&audio.paused&&Math.abs(f.time-middle)<101,'seek paused')
 click('pause')
 await until(()=>playing()&&audio.currentTime*1000>middle+80&&Math.abs(f.time-audio.currentTime*1000)<115,'seek resume')
 sync.push(Math.round(Math.abs(f.time-audio.currentTime*1000)))
 click('voice')
 const before=f.time
 check(audio.paused&&localStorage.getItem(pref)==='off','mute')
 await until(()=>f.time-before>120,'silent time')
 click('voice')
 await until(()=>playing()&&audio.currentTime*1000>before+180&&Math.abs(f.time-audio.currentTime*1000)<115,'unmute')
 check(localStorage.getItem(pref)==='on','unmute preference')
 sync.push(Math.round(Math.abs(f.time-audio.currentTime*1000)))
 const last=script.at(-1)
 const lastAt=Math.min(f.duration-460,Math.max(last[0]*1000+210,last[1]*1000-260))
 f.jump(lastAt,false)
 await until(()=>playing()&&audio.currentTime*1000>lastAt+40&&Math.abs(f.time-audio.currentTime*1000)<115,'last line')
 const phases=[]
 let arrived=0,leaving=0
 const obs=new MutationObserver(()=>{
   const phase=root.dataset.flight
   phases.push(phase)
   if(phase==='hold')arrived=mark()
   if(phase==='leave')leaving=mark()
 })
 obs.observe(root,{attributes:true,attributeFilter:['data-flight']})
 await until(()=>arrived>0,'hold',Math.max(f.duration-lastAt+1800,4000))
 check(audio.paused&&f.time===f.duration,'hold clock')
 const canvas=root.querySelector('canvas')
 const fingerprint=()=>{
    const c=document.createElement('canvas');c.width=120;c.height=70
    const ctx=c.getContext('2d');ctx.drawImage(canvas,0,0,120,70)
    const data=ctx.getImageData(0,0,120,70).data
    let sum=0,light=0
    for(let j=0;j<data.length;j+=4){const y=data[j]+data[j+1]+data[j+2];sum=(Math.imul(sum,31)+y)>>>0;if(y>135)light++}
    return [sum,light]
 }
 const frame=fingerprint(),count=details().filter(e=>e.e==='playing').length
 check(frame[1]>5,'black frame')
 const text=inks.filter(k=>k[0]>=arrived-150).map(k=>k[1])
 const i=text.lastIndexOf(last[2])
 check(i>=0,'last Chinese missing')
 const english=text.slice(i+1).filter(t=>!t.endsWith(':  ')).join(' ')
 check(english.includes(last[3]),'last English missing '+english.slice(0,80))
 await wait(620)
 check(root.dataset.flight==='hold'&&f.time===f.duration&&audio.paused,'hold interrupted')
 check(fingerprint()[0]===frame[0],'frame changed in hold')
 await until(()=>!root.isConnected,'return')
 obs.disconnect()
 const hold=Math.round(leaving-arrived)
 check(hold>=990&&hold<1750,'hold length '+hold+' '+phases)
 check(count===details().filter(e=>e.e==='playing').length,'voice repeated')
 check(!M.current&&audios.every(a=>a.paused&&!a.hasAttribute('src')),'orphan')
 check(!details().some(e=>e.e==='error'),'decoder error')
 return {id,route,file,phone,duration:f.duration,decoded:Math.round(audioDurations[n]*1000),sync,hold,frame,phases,events:details()}
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--allow-file-access-from-files','--mute-audio','--autoplay-policy=no-user-gesture-required']})
 try{
   const p=await browser.newPage({viewport:{width:1024,height:600}})
   await p.route(/^https?:\/\//,r=>{external.push(r.request().url());return r.abort()})
   p.on('pageerror',e=>errors.push(e.message))
   await p.addInitScript(()=>{
    window.events=[];window.audios=[];window.audioDurations=[];window.inks=[]
    window.Audio=new Proxy(Audio,{construct(target,args){
     const a=Reflect.construct(target,args),n=audios.length
     audios.push(a)
     for(const e of ['loadedmetadata','playing','seeking','seeked','pause','error','ended','emptied'])a.addEventListener(e,()=>{
       if(e==='loadedmetadata')audioDurations[n]=a.duration
       events.push({n,e,ms:Math.round(a.currentTime*1000),at:Math.round(performance.now())})
     })
     return a
    }})
    const old=CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText=function(s){
     if(this.canvas.closest('.sl-mission-film')&&this.globalAlpha>.1)inks.push([performance.now(),s])
     if(inks.length>2000)inks.splice(0,1000)
     return old.apply(this,arguments)
    }
   })
   await p.goto(pathToFileURL(path.join(qa,'mission-onyx-r4-review.html')).href)
   for(const x of ['command-tour-spec','command-tour-lines','command-tour','mission-film-orison','mission-film-hathor','mission-film-nyx'])await p.addScriptTag({path:path.join(dir,x+'.js')})
   const selected=process.argv.slice(2)
   for(const test of [...tests,{...tests[0],phone:true}]){
     if(selected.length&&!selected.some(x=>test.file.includes(x)))continue
     if(test.phone)await p.setViewportSize({width:800,height:365})
     const result=await p.evaluate(exercise,{...test,url:pathToFileURL(path.join(dir,test.file)).href})
     results.push(result);save()
     console.log(test.file,result.phone?'phone':'monitor',result.hold,'ms hold, sync',result.sync)
   }
   assert.ok(results.length)
   if(!selected.length)assert.equal(results.length,24)
   await p.evaluate(async()=>{
     const M=SLMissionFilm
     window.latitudeUnit='desktop'
     const f=M.mount(document.body,{id:'onyx',route:'P3M1'})
     const a=audios.at(-1)
     const wait=t=>new Promise(r=>setTimeout(r,t))
     for(let i=0;i<120&&(a.paused||a.currentTime<.1);i++)await wait(20)
     if(a.paused||a.currentTime<.1)throw Error('unable to begin emergency stop')
     M.stop()
     if(f.root.isConnected||!a.paused||a.hasAttribute('src'))throw Error('stop')
     const g=M.mount(document.body,{id:'hathor'})
     await wait(20);M.clear();await wait(240)
     if(g.root.isConnected||M.current||audios.some(a=>!a.paused||a.hasAttribute('src')))throw Error('clear during entry')
   })
   assert.deepEqual(errors,[]);assert.deepEqual(external,[])
   console.log('OK',results.length,'real decodes, mid-play stop, clear during entry, no external connections')
 }catch(e){errors.push(e.message);throw e}finally{save();await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
