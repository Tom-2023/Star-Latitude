'use strict'
// Visible labels, not just element bounds. Uses a headless browser and a loopback phone.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {MobileHost}=require('../MERIDIAN-1.2/app/src/mobile-host.cjs')
const ships=require('../MERIDIAN-1.2/app/src/telemetry/ship-catalog.cjs')
const out=path.resolve(process.env.SL_QA_CAPTURE||'out/qa1226/button-labels')
fs.mkdirSync(out,{recursive:true})
const sizes=[[902,800],[800,902],[720,720],[600,600],[426,999],[999,426],[320,568],[344,882],[364,861],[568,320],[861,364],[926,428],[390,844],[768,1024],[1024,768]]
async function run(browser,lang){
 const page=await browser.newPage({hasTouch:true,viewport:{width:902,height:800}})
 const host=new MobileHost({permitted:()=>false,press:async()=>{throw Error('unexpected command')},state:()=>({unit:'phone',demo:false,kind:'connected',tour:false,displayPrefs:{boot:0,language:lang,phonePage:'auto',pilotTour:false,captainTour:false}})})
 const results=[],errors=[],bad=[]
 page.on('pageerror',err=>errors.push(err.message))
 const jump={state:'TRAVELING',dest:'microTech',etaSeconds:273,remainingM:5221020000,travelProgress:.962,leg:{seconds:117,progress:.962,kmps:195,spentPct:2.3,projectedPct:9}}
 const airborne={source:'live',flags:{hasVehicle:true,onFoot:false,landed:false},context:{role:'PILOT',motion:'SEATED',game:'IN_GAME',op:'FLIGHT',menuOpen:false,lights:false,vtol:'RETRACTED',gear:'RETRACTED',door:'CLOSED',doorLock:'UNLOCKED',armistice:false,landedKnown:true,lamps:{misl:'NOMINAL'},power:{main:true,engine:true,weapon:true,shield:true}},
 flight:{speedMps:253,altitude:1513,radarAltitude:1376,masterMode:'NAV',heading:75,ifcs:{coupled:true,gSafe:true}},telemetry:{serverFps:24,ping:42},
 resources:{h2:76,qf:44},defense:{hull:80,shield:70,faces:[80,60,75,65]},weapons:{countermeasures:[{type:'DECOY',amount:24},{type:'NOISE',amount:5}]},
 quantum:jump,location:{map:{system:'stanton',origin:'Crusader',destination:'microTech',progress:.962}}}
 const m=ships.find(row=>row.name==='Clipper')
 airborne.ship={...m,nameEn:m.name,makerKey:m.code}
 let interval,seq=0
 try{
  await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
  interval=setInterval(()=>host.frame({...airborne,frameSeq:String(++seq),timestamp:Date.now()}),65)
  await page.goto(host.invite().url)
  await page.waitForSelector('#phone-progress:visible',{timeout:8500})
  for(const state of ['jump','cruise']){
   if(state==='cruise'){
    airborne.quantum={state:'IDLE'}
    airborne.location.map={system:'stanton',body:'Crusader',place:'Orison'}
    await page.waitForSelector('#phone-speed:visible',{timeout:3700})
   }
   await page.waitForTimeout(450)
   for(const [width,height] of sizes){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(160)
    const labels=await page.evaluate(state=>{
     const ret={}
     for(const key of ['gear','door','coupled','vtol','lock','ctrl','fuel']){
      const el=key==='fuel'?document.querySelector(state==='jump'?'#phone-qt-fuel':'#phone-qf'):document.querySelector('#phone-strip [data-key="'+key+'"]')
      const title=key==='fuel'?el?.parentElement?.querySelector('span'):el?.querySelector('span')
      if(!title?.offsetWidth){ret[key]=null;continue}
      const rect=title.getBoundingClientRect(),cell=(key==='fuel'?title.parentElement:el).getBoundingClientRect()
      ret[key]={text:title.innerText,overflow:Math.round(Math.max(0,cell.left-rect.left,cell.top-rect.top,rect.right-cell.right,rect.bottom-cell.bottom,title.scrollWidth-title.clientWidth)),html:title.outerHTML.slice(0,192)}
     }
     return ret
    },state)
    const expected=lang==='en'?{gear:'GEAR',door:'DOORS',coupled:'CPLD',vtol:'VTOL',lock:'Door lock',ctrl:'Flight controls',fuel:'QF'}:{gear:'起落架',door:'舱门',coupled:'耦合',vtol:'垂直起降',lock:'舱门锁',ctrl:'飞行控制',fuel:'量子燃料'}
    const failures=Object.entries(expected).flatMap(([k,term])=>!labels[k]?.text.includes(term)?[k+'.text']:labels[k].overflow>3?[k+'.bounds']:[])
    if(failures.length)bad.push([lang,state,width,height,failures])
    if([902,800,320,390,861].includes(width))await page.screenshot({path:path.join(out,[lang,state,width,height].join('-')+'.png')})
    results.push({lang,state,width,height,labels,failures})
   }
  }
  fs.writeFileSync(path.join(out,lang+'.json'),JSON.stringify({results,errors},null,2))
  console.log(lang,results.length,bad.length,bad.slice(0,3))
  assert.deepEqual(errors,[])
  return bad.length
 }finally{clearInterval(interval);host.stop();await page.close()}
}
;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'})
 try{
  const counts=await Promise.all(['en','zh'].map(lang=>run(browser,lang)))
  assert.deepEqual(counts,[0,0])
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
