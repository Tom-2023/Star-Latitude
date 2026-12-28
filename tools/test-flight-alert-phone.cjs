'use strict'
// Exercise the live alert dispatch code and the actual mobile renderer over
// loopback, without a game connection, paired phone, mic, speaker or real prefs.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {MobileHost}=require('../MERIDIAN-1.2/app/src/mobile-host.cjs')
const policy=require('../star-big-title-0.3.0/src/alert-policy.cjs')
const {open}=require('../star-big-title-0.3.0/src/alert-clips.cjs')
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex')
const out=path.resolve(process.env.SL_QA_CAPTURE||'out/qa1226/flight-alerts')
async function verify(){
 fs.mkdirSync(out,{recursive:true})
 const bank=open(fs.mkdtempSync(path.join(out,'probe-')))
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio']})
 const displayPrefs={boot:0,language:'zh',phoneSound:true,audioEnabled:true,phonePage:'combat'}
 const host=new MobileHost({permitted:()=>false,press:()=>assert.fail('unexpected input'),state:()=>({unit:'phone',demo:false,kind:'connected',displayPrefs})})
 const errors=[],sent=[],received=[]
 try{
  const page=await browser.newPage({viewport:{width:926,height:428},hasTouch:true})
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
   window.playback=[]
   const orig=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...args){
    const b=this.buffer
    if(b?.numberOfChannels===1&&b.sampleRate===16000){
     const samples=Int16Array.from(b.getChannelData(0),x=>Math.round(x*32768))
     const row={length:samples.length,loop:this.loop}
     playback.push(row)
     crypto.subtle.digest('SHA-256',samples.buffer).then(result=>{row.sha=Array.from(new Uint8Array(result),i=>i.toString(16).padStart(2,'0')).join('')})
    }
    return orig.apply(this,args)
   }
  })
  await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
  await page.goto(host.invite().url)
  await page.waitForSelector('#link.ready',{state:'attached',timeout:8100})
  await page.locator('#sl-enable-alerts').click({timeout:6800})
  await page.waitForSelector('#sl-enable-alerts',{state:'hidden',timeout:3100})
  const source=fs.readFileSync(path.resolve(__dirname,'../star-big-title-0.3.0/src/release.cjs'),'utf8')
  const code=source.slice(source.indexOf("const alertPolicy=require('./alert-policy.cjs')"),source.indexOf('function watchWarnings('))
  const env={bank,require:name=>{assert.equal(name,'./alert-policy.cjs');return policy},observedHull:{className:'RSI_Polaris'},
   approved:true,quitting:false,shipCaption:null,tray:null,win:null,Buffer,clearTimeout,performance,
   instruments:{read:()=>({units:['phone']}),alertPhone:cue=>{
    sent.push({key:cue.key,sha:sha(Buffer.from(cue.pcm,'base64'))})
    host.send('flight-alert',cue);return true
   }}}
  const runtime=vm.runInNewContext(code+'\nalertBank=bank;alarmSettings={alertVolume:55,audioEnabled:true};({soundEvent,flightWarnings})',env)
  async function proof(key,id,dispatch){
   const count=sent.length
   if(id==='custom')assert(bank.change(key,'clip',Buffer.from(bank.playback('gearUp'),'base64').subarray(0,6500).toString('base64')))
   else assert(bank.change(key,'voice',id))
   if(dispatch)dispatch()
   else assert(runtime.soundEvent({key,output:'phone'}))
   assert.equal(sent.length,count+1)
   assert.equal(sent[count].key,key)
   const signature=sha(Buffer.from(bank.playback(key,env.observedHull),'base64'))
   assert.equal(signature,sent[count].sha)
   await page.waitForFunction(n=>!!window.playback[n]?.sha,count,{timeout:3000})
   const receipt=await page.evaluate(n=>window.playback[n],count)
   assert.equal(receipt.loop,false)
   assert.equal(receipt.sha,signature,'decoded sample mismatch for '+key+' '+id)
   received.push({key,id,...receipt})
  }
  const raw={header:{},actor:{state:{locomotion:'ACTOR_LOCOMOTION_STATE_SEATED'}},vehicle:{state:{type:'VEHICLE_TYPE_SPACESHIP',className:'RSI_Polaris',power:{powerplants:true,sensors:true},annunciators:{},flight:{state:{gear:'VEHICLE_COMPONENT_DEPLOYMENT_STATE_RETRACTED',isLanded:false},instruments:{speed:45,altitude:730,radarAltitude:100,verticalSpeedIndicator:-3}}}}}
  const settings={...policy.blank(),gearCheck:'phone',radarAlarm:'phone'}
  let seq=0
  function frame(t){raw.header.sequence=String(++seq);runtime.flightWarnings.tick(raw,settings,t)}
  await proof('gearCheck','too-low-gear',()=>{frame(50);frame(300)})
  raw.vehicle.state.flight.state.gear='VEHICLE_COMPONENT_DEPLOYMENT_STATE_DEPLOYED'
  raw.vehicle.state.annunciators.radr='ANNUNCIATOR_STATE_MAJOR_ON'
  await proof('radarAlarm','radar-lock-male',()=>frame(3600))
  for(const [key,ids]of Object.entries({gearCheck:['fbw-too-low-gear','777-too-low-gear','gear-check','gear-check-male','warning','custom'],gearDown:['gear-down','gear-down-male'],gearUp:['gear-up','gear-up-male'],radarAlarm:['radar-lock','custom']}))
   for(const id of ids)await proof(key,id)
  env.observedHull={className:'AEGS_Gladius'}
  for(const key of ['gearCheck','radarAlarm'])assert(bank.change(key,'clip',null))
  for(const key of Object.keys(require('../star-big-title-0.3.0/src/fighter-zh-pcm.json')))await proof(key,'fighter-zh')
  assert.deepEqual(errors,[])
  assert.equal(await page.evaluate(()=>playback.length),received.length)
  fs.writeFileSync(path.join(out,'phone-receipts.json'),JSON.stringify(received,null,2))
  console.log('PASS MobileHost, real phone renderer, WebAudio sample hashes verified',received.length)
 }finally{host.stop();await browser.close()}
}
verify().catch(e=>{console.error(e.stack);process.exitCode=1})
