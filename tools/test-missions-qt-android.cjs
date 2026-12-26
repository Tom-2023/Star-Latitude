'use strict'
// Offline UI geometry regression. Extract only pure fixture functions, never run the handset host or the connection test.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const root=__dirname
const tag=process.argv[2]||'drak'
const out=process.env.SL_QA_CAPTURE=path.resolve('out/qa1226/mission-android-'+tag)
fs.mkdirSync(out,{recursive:true})
const {launch}=require('./test-replay-platform.cjs'),{install,issues}=require('./test-idle.cjs')
const src=fs.readFileSync(path.join(root,'qa-android-live.cjs'),'utf8')
const pure=src.match(/function flight\(\)[\s\S]*?(?=\nfunction walk)/)[0]+'\n'+src.match(/const cycle=\[[^\n]+/)[0]+'\n'+src.match(/function telemetry\(pos,frac\)[\s\S]*?(?=\nconst host)/)[0]
const simulate=vm.runInNewContext(pure+'\n(frac=>telemetry(cycle.indexOf("quantum"),frac))',{}, {timeout:400})
async function run(){
 const browser=await launch(),summary=[]
 try{
 const configs=process.argv.slice(3)
 for (const config of (configs.length?configs:['800x365x3.5'])) {
 const [dim,language='zh',maker='drak',scenario='base']=config.split('_');
 const [width,height,dpr]=dim.split('x').map(Number)
 const {page,host}=await install(browser,true,{prefs:{boot:-1,language,desktopPage:'auto',pilotTour:false,phoneBriefings:true,nyxBriefing:true,missionBriefings:true,qvTrigger:'arrival'},dpr})
 try{
 if(scenario==='still')await page.emulateMedia({reducedMotion:'reduce'})
 if(scenario.startsWith('ios'))await page.evaluate(name=>{
   Object.defineProperty(navigator,'userAgent',{configurable:true,value:'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) Version/26.1 Mobile/15E148 Safari/604.1'})
   Object.defineProperty(window,'orientation',{configurable:true,value:name.includes('Right')?-90:90})
   for(const [key,value]of Object.entries({width:440,height:956}))Object.defineProperty(screen,key,{configurable:true,value})
   if(name.endsWith('Full'))document.getElementById('limits').style.padding='0 62px 21px 62px'
 },scenario)
 await page.setViewportSize({width,height})
 host.send('status',{kind:'connected',paired:true})
 const start=await page.evaluate(()=>Date.now())
 let seq=0,frac=0.41
 const pump=()=>{const m=simulate(frac)
   if(maker!=='drak')m.ship={name:maker==='rsi'?'RSI Polaris':'Origin 600i',className:maker==='rsi'?'RSI_Polaris':'ORIG_600i',makerKey:maker,manufacturer:maker==='rsi'?'Roberts Space Industries':'Origin Jumpworks'}
   if(scenario==='local')Object.assign(m.location.map,{origin:'Crusader',originName:'Orison',destination:'Crusader',destName:'Seraphim Station',progress:frac}),m.quantum.dest='Seraphim Station'
   if(scenario==='gate'){m.location.map={system:'nyx',origin:'Stanton Gateway',destination:'Nyx I'};m.quantum.dest='Nyx I'}
   if(scenario==='unknown')m.location.map={system:'stanton'},m.quantum.dest='Unknown waypoint'
   if(scenario==='partial')delete m.quantum.travelProgress
   if(scenario==='end'){m.quantum.etaSeconds=4;m.quantum.travelProgress=.996}
   if(scenario==='long'){m.quantum.remainingM=168.63471e9;m.quantum.etaSeconds=7078}
   host.frame({...m,bootAt:start-40000,frameSeq:String(++seq),timestamp:start+70*seq})}
 const interval=setInterval(pump,70)
 try{
 pump()
 await page.waitForTimeout(1030)
 const geometry=await page.evaluate(()=>[...document.querySelectorAll('canvas, #phone-quantum, #phone-quantum *')].map(n=>{const r=n.getBoundingClientRect();return [n.id||n.className?.baseVal||n.className||n.tagName,n.children.length?null:n.textContent?.slice(0,40),...['x','y','width','height'].map(k=>Math.round(r[k])),n.width||0,n.height||0]}).filter(a=>a[4]&&a[5]))
 await page.screenshot({path:path.join(out,config+'.png')})
 await page.screenshot({path:path.join(out,config+'-css.png'),scale:'css'})
 fs.writeFileSync(path.join(out,config+'.json'),JSON.stringify(geometry,null,2))
 const layout=()=>page.evaluate(()=>{
  const loc=s=>document.querySelector('#phone-quantum '+s),c=document.querySelector('#phone-orbits canvas.sl-space-camera')
  const area=n=>{const {left,top,right,bottom}=n.getBoundingClientRect();return [left,top,right,bottom]}
  const boxes=[loc('#phone-qtitle'),loc('#phone-qenglish'),c,loc('#phone-qvalue'),loc('#phone-qunit'),loc('button#phone-qswitch'),loc('#phone-progress')].filter(Boolean).map(area)
  const overlaps=[]
  for(let i=0;i<boxes.length;i++){
   const [l,t,r,b]=boxes[i]
   if(l<-.5||r>innerWidth+.5||t<-.5||b>innerHeight+.5)overlaps.push(['out',i])
   for(let j=0;j<i;j++){
    const [x,y,u,v]=boxes[j]
    if(Math.min(r,u)-Math.max(l,x)>1&&Math.min(b,v)-Math.max(t,y)>1)overlaps.push([j,i])
   }
  }
  const skin=c&&getComputedStyle(c.parentElement)
  return {clean:skin&&skin.backgroundImage==='none'&&skin.borderTopWidth==='0px'&&skin.borderBottomWidth==='0px',boxes,overlaps,inset:c?.dataset.inset,track:c?.dataset.track,mode:c?.closest('.sl-qt-track')?'inline':'side',width:c?.clientWidth,height:c?.clientHeight,fraction:c?.dataset.fraction,dest:c?.dataset.to,value:loc('#phone-qvalue')?.textContent}
 })
 const timer=await layout()
 await page.locator('#phone-qswitch').tap()
 await page.waitForTimeout(180)
 const distance=await layout()
 await page.screenshot({path:path.join(out,config+'-distance.png'),scale:'css'})
 const flags=[]
 if(!timer.clean||!distance.clean)flags.push('local grid')
 if([...timer.overlaps,...distance.overlaps].length)flags.push('geometry')
 if(timer.value===distance.value)flags.push('distance')
 if(scenario==='unknown'||scenario==='partial'){
  if(timer.track==='leg'||timer.fraction)flags.push('unverified')
 } else if(timer.fraction!==(scenario==='end'?'0.9960':'0.4100')||timer.track!=='leg')flags.push('telemetry')
 if(config.startsWith('800x365x3.5')||scenario==='local'){
  await page.locator('#phone-qswitch').tap()
  frac=.492
  await page.waitForTimeout(380)
  const updated=await layout()
  if(updated.fraction!=='0.4920')flags.push('progress')
  frac=.51
  await page.waitForTimeout(300)
  if(!await page.locator('.exit-advisory').isVisible())flags.push('exit')
  await page.screenshot({path:path.join(out,config+'-exit.png'),scale:'css'})
 }
 console.log(config,timer.width+'x'+timer.height,timer.inset,timer.value,distance.value,flags)
 summary.push({config,timer,distance,flags})
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,1))
 }finally{clearInterval(interval)}
 }finally{host.stop();await page.close()}
 }
 }finally{await browser.close()}
 if(summary.some(e=>e.flags.length))throw Error('geometry or route failures')
 if(issues.length)throw Error(JSON.stringify(issues))
}
run().catch(e=>{console.error(e);process.exitCode=1})
