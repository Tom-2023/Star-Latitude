'use strict'
// Headless, local test. Exercises the actual HTML media clock and MP3 decoders, not a synthetic Audio stub.
const assert=require('node:assert/strict')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {setup,chromiumPath}=require('./test-tour-media.cjs')
async function main(){
 const browser=await chromium.launch({executablePath:chromiumPath,headless:true,args:['--mute-audio','--autoplay-policy=no-user-gesture-required']})
 try{
  const {page,errors}=await setup(browser)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.addScriptTag({url:'/v5/story-player.js'})
  // Default is the full strict release check. Local --refit exercises
  // the not-yet-recorded sessions in subtitle-only mode as well.
  const refit=process.argv.includes('--refit')
  const report=await page.evaluate(async ({quick,refit})=>{
   window.latitudePrefs={tourCaptions:true,tourVoice:true,tourVolume:62}
   const state=CommandTour.state,A=window.Audio,wait=t=>new Promise(r=>setTimeout(r,t))
   const records=[],audios=[]
   let deny=false
   window.Audio=function(){const a=new A();audios.push(a);if(deny)a.play=()=>Promise.reject(new Error('mock denied'));return a}
   const check=(ok,msg)=>{if(!ok)throw Error(msg+' '+JSON.stringify(state()))}
   const until=async(p,msg,limit=3600)=>{
    const start=performance.now()
    while(!p(state())){if(performance.now()-start>limit)check(false,msg);await wait(20)}
   }
   const play=(ship,role='captain',extra={})=>CommandTour.play({ship,role,device:'desktop',motion:false,...extra})
   const a=()=>audios.at(-1)
   const playing=(ms=50)=>until(s=>s.audio==='playing'&&s.elapsedMs>=ms&&!a().muted&&!a().seeking,'playback')
   const end=()=>{
    CommandTour.stop('test')
    check(!state().active&&!document.querySelector('.sl-captain-tour'),'leftover overlay')
    check(!audios.some(z=>z.hasAttribute('src')||!z.paused),'leftover sound')
   }
   const temporary=new Set(refit?['a2hercules.captain','a2hercules.pilot','constellationmkivphoenix.captain','constellationmkivphoenix.pilot','constellationmkivphoenixemerald.captain','constellationmkivphoenixemerald.pilot','constellationmkivandromeda.captain','constellationmkivandromeda.pilot','constellationmkivaquila.captain','constellationmkivaquila.pilot','constellationmkivtaurus.captain','constellationmkivtaurus.pilot','constellationmkivtauruswikelowarspecial.captain','constellationmkivtauruswikelowarspecial.pilot','890jump.captain','890jump.pilot','ironclad.captain','ironclad.pilot','ironcladassault.captain','ironcladassault.pilot','reclaimer.pilot','carrack.pilot','carrackexpedition.pilot','caterpillar.captain','caterpillar.pilot']:[])
   let sub=0,silent=0
   const ships=quick?['polaris','ironclad','890jump']:CommandTourLines.ships
   for(const ship of ships)for(const role of ['captain','pilot']){
    const scene=CommandTour.compile(ship,undefined,role)
    if(temporary.has(ship+'.'+role)){
     const count=audios.length
     check(scene&&!scene.recorded,'expected silent draft '+ship)
     check(play(ship,role),'subtitles '+ship)
     await wait(80)
     check(state().active&&count===audios.length,'stale audio for '+ship)
     end();silent++;sub+=scene.cues.length;continue
    }
    check(scene?.recorded,'timeline '+ship)
    check(play(ship,role),'play '+ship)
    check(!play('polaris'),'multiple tours')
    await playing()
    const path='v5/command-tour-'+ship+(role==='pilot'?'-pilot':'')+'.mp3'
    check(a().currentSrc.endsWith(path),'wrong media '+path)
    const tail=a().duration*1000-scene.cues.at(-1).endMs
    check(Math.abs(tail)<1350,'duration '+ship+' '+tail)
    check(Math.abs(a().volume-.62)<.01&&a().playbackRate===1&&state().role===role,'gain or rate')
    const ms=scene.cues[2].startMs+65
    CommandTour.seek(ms)
    await playing(ms+25)
    check(state().index===2&&Math.abs(a().currentTime*1000-state().elapsedMs)<300,'seek '+ship)
    records.push({ship,role,cues:scene.cues.length,tail:Math.round(tail)})
    end()
   }
   check(!CommandTour.play({ship:'polaris',role:'pilot',device:'phone'}),'phone')
   check(!play('polaris','gunner'),'gunner')
   check(play('polaris'),'control play')
   await playing()
   const click=k=>document.querySelector('.sl-tour-tools [data-action="'+k+'"]').click()
   click('pause')
   const pts=state().elapsedMs
   await wait(180)
   check(state().elapsedMs===pts&&state().paused&&a().paused,'pause')
   click('next')
   await until(s=>s.index===1,'paused seek')
   click('pause');await playing()
   click('prev');await until(s=>s.index===0&&s.audio==='playing','prev')
   click('voice')
   await until(s=>s.audio==='muted','mute')
   const muted=state().elapsedMs
   await until(s=>s.elapsedMs>muted+110,'silent progress')
   check(a().paused,'audible after mute')
   click('voice');await playing()
   latitudePrefs.tourCaptions=false;latitudePrefs.tourVolume=31
   await until(s=>!s.captions&&Math.abs(s.volume-.31)<.02,'prefs')
   latitudePrefs.tourVoice=false
   await until(s=>s.audio==='off'&&!a().hasAttribute('src'),'disabled')
   latitudePrefs.tourCaptions=true;latitudePrefs.tourVoice=true
   await playing()
   check(state().captions,'captions')
   CommandTour.cabin(800)
   await until(s=>s.volume<.1,'duck')
   await until(s=>s.volume>.27,'restore')
   end()
   check(play(refit?'polaris':'890jump','pilot',{automatic:true,greeted:true,greetingRemainingMs:200}),'auto')
   check(state().audio==='greeting'&&a().paused,'duplicate greeting')
   await until(s=>s.index===1&&s.audio==='playing','skip greeting')
   end()
   deny=true;check(play('polaris'),'denied')
   await until(s=>s.audio==='unavailable'&&s.elapsedMs>120,'denied fallback')
   deny=false;click('voice');await playing()
   const finishAt=state().durationMs
   CommandTour.seek(finishAt-1780)
   await playing(finishAt-1740)
   await until(s=>!s.active,'natural end')
   end()
   latitudePrefs.tourSignals=true;latitudePrefs.tourGreetingPilot=true
   const m={ship:{name:'RSI Polaris',className:'RSI_Polaris'},flags:{hasVehicle:true},context:{motion:'SEATED',power:{main:false,engine:false}}}
   const tick=(params={})=>SLStories.tick(m,{role:'pilot',k:'rsi',still:true,...params})
   tick();check(!state().active,'power off')
   m.context.power.main=true;tick();await wait(2700);tick();check(!state().active,'early')
   SLStories.speech({key:'welcomePilot',ms:950});await wait(380);tick()
   check(state().active&&state().audio==='greeting','welcome')
   await until(s=>s.index===1&&s.audio==='playing','automatic play')
   tick({urgent:true})
   check(!state().active&&a().paused,'emergency')
   tick();check(!state().active,'restarted after emergency')
   SLStories.leave()
   return {silent,sub,tracks:records.length,cues:records.reduce((n,r)=>n+r.cues,0),tailMs:[Math.min(...records.map(r=>r.tail)),Math.max(...records.map(r=>r.tail))],controls:'ok',welcomeAndCabin:'ok',emergency:'ok'}
  },{quick:process.argv.includes('--quick'),refit})
  assert.deepEqual(errors,[])
  if(!process.argv.includes('--quick')){assert.equal(report.silent,refit?25:0);assert.equal(report.tracks,refit?43:68);assert.equal(report.cues+report.sub,1050)}
  console.log(JSON.stringify(report))
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
