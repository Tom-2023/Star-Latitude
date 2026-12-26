'use strict'
// Real loopback MobileHost and receiver pages with simulated viewport/UA only.
// No player credentials, microphone, Android tools or network access.
const {MobileHost}=require('../MERIDIAN-1.2/app/src/mobile-host.cjs')
const {launch}=require('./test-replay-platform.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const out=path.resolve(__dirname,'../out/qa1226/continuation/connection12')
const scenes=[
 ['android','Android StarLatitudeAndroid/5 StarLatitudeBuild/31 StarLatitudeMic/2','phone',820,360],
 ['harmony','OpenHarmony StarLatitudeHarmony/1 StarLatitudeMic/2','phone',902,800],
 ['ios','iPhone AppleWebKit/605.1.15 Safari/604.1','phone',390,844],
 ['pwa','iPhone AppleWebKit/605.1.15 Safari/604.1','desktop',320,568],
 ['mac','Macintosh AppleWebKit/605.1 Safari/605.1','desktop',1440,900],
 ['win','Windows NT 10 Chrome/129','desktop',1366,768],
 ['fold','OpenHarmony 6.0 ArkWeb','desktop',800,902]
]
const tones=['orbit','briefing','mist','graphite','planet','auto']
const props=t=>({language:'zh',boot:-1,phonePage:'auto',desktopPage:'auto',theme:['orbit','briefing'].includes(t)?t:'glass',glassTone:t})
const errors=[],checks=[]
fs.mkdirSync(out,{recursive:true})
async function run(browser,i){
 const [name,ua,unit,width,height]=scenes[i]
 const page=await browser.newPage({viewport:{width,height},locale:'zh-CN',hasTouch:i<4,userAgent:'Mozilla/5.0 '+ua})
 if(name==='pwa')await page.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}))
 page.setDefaultTimeout(8600)
 page.on('pageerror',e=>errors.push([name,e.message.slice(0,112)]))
 await page.route('**/*',r=>/^(http:\/\/127\.0\.0\.1:|data:|blob:)/.test(r.request().url())?r.continue():r.abort())
 let prefs=props(tones[i%tones.length])
 const host=new MobileHost({permitted:()=>false,press:()=>{throw Error('unexpected action')},
 state:()=>({unit,demo:false,tour:false,kind:'connected',displayPrefs:prefs})})
 try{
  await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
  await page.goto(host.invite().url+'&sl-device='+unit)
  await page.waitForSelector('#link.ready',{state:'attached'})
  await page.waitForSelector('.departure[data-idle] header .idle-mark:visible')
  for(let j=0;j<tones.length;j++){
   const t=tones[(i+j)%tones.length]
   const tone=t==='auto'?new Date().getHours()>=7&&new Date().getHours()<19?'mist':'graphite':t
   prefs=props(t)
   if(j===1)await page.setViewportSize({width:height,height:width})
   if(j===2)await page.setViewportSize({width,height})
   if(j)host.send('display-prefs',prefs)
   await page.waitForFunction(({tone,p})=>{
    const host=document.querySelector('.departure')
    return host.dataset.idle===p.theme&&(p.theme!=='glass'||host.dataset.glass===tone)&&
      document.body.dataset.receiverSkin===tone
   },{tone,p:prefs})
   await page.waitForTimeout(j?105:490)
   const check=await page.evaluate(()=>{
    const q=s=>document.querySelector(s),mark=q('.idle-mark'),a=mark.getBoundingClientRect(),b=q('.departure header b').getBoundingClientRect()
    const holder=q('.idle-entry-symbol').getBoundingClientRect(),unit=q('.departure header span').getBoundingClientRect()
    const info=JSON.parse(localStorage.getItem('star-latitude.receiver-skin.1'))
    return {anchored:!holder.width||(Math.abs(holder.left+holder.width/2-a.left-a.width/2)<1.5&&Math.abs(holder.top+holder.height/2-a.top-a.height/2)<1.5),
     validCell:a.width>0&&a.right<b.right&&b.right<=unit.left+1&&unit.right<=innerWidth+1&&a.left>=0,
     appearance:Object.keys(info).sort().join(','),theme:info.theme,menuSkin:document.body.dataset.receiverSkin,device:window.latitudeUnit}
   })
   const row={name,t,...check}
   checks.push(row)
   assert.ok(check.anchored&&check.validCell&&check.theme===prefs.theme&&check.device===unit&&check.appearance==='glassTone,theme',JSON.stringify(row))
   if(!j)await page.screenshot({path:path.join(out,name+'-first.png')})
   if(j===2){
    // Expose only the connection surface for visual review. The live link,
    // page state and pairing confirmation are unaffected.
    await page.evaluate(()=>document.getElementById('link').classList.remove('ready'))
    await page.waitForTimeout(390)
    await page.screenshot({path:path.join(out,name+'-connection.png')})
    await page.evaluate(()=>document.getElementById('link').classList.add('ready'))
   }
  }
  console.log('PASS',name,unit)
 }finally{host.stop();await page.close()}
}
;(async()=>{const b=await launch();try{
 for(let i=0;i<scenes.length;i++)await run(b,i)
 assert.deepEqual(errors,[])
 console.log(checks.length+' receiver theme checks')
}finally{fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({checks,errors},null,2));await b.close()}})().catch(e=>{console.error(e.stack?.slice(0,395));process.exitCode=1})
