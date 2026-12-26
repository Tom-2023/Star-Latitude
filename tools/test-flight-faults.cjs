'use strict'
// Synthetic values encoded and decoded through the same local protobuf schema as live telemetry.
// No game/server connection. Only the ephemeral loopback phone test service is opened.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createRequire}=require('node:module')
const {pathToFileURL}=require('node:url')
const root=path.resolve(__dirname,'../MERIDIAN-1.2/app/src')
const local=createRequire(path.join(root,'panel-session.cjs'))
const {MobileHost}=local('./mobile-host.cjs')
const {buildLiveModel}=local('./telemetry/flight-model.cjs')
const {withContext}=local('./telemetry/context.cjs')
const engineering=local('./renderer/v5/engineering.js')
const {gauges}=local('./mobile-model.cjs')
const policy=require('../star-big-title-0.3.0/src/alert-policy.cjs')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const out=path.resolve(process.env.SL_QA_CAPTURE||'out/qa1226/faults')
const proto=local('@grpc/proto-loader').loadSync('sc/game/telemetry/v1/api.proto',{
 keepCase:false,longs:String,enums:String,defaults:true,oneofs:true,includeDirs:[path.join(root,'telemetry/proto')]
})
const packet=proto['sc.game.telemetry.v1.TelemetryStreamResponse']
const equipment={pwr:'main',thr:'engine',shld:'shield',wpn:'weapon',cool:'cooling',radr:'sensors',qdrv:'quantum'}
const keys={pwr:'powerAlarm',wpn:'weaponAlarm',thr:'engineAlarm',shld:'shieldAlarm',cool:'coolAlarm',qdrv:'driveAlarm',radr:'radarAlarm'}
const allOn={powerplants:true,engines:true,weapons:true,coolers:true,lifeSupport:true,gravityGenerators:true,sensors:true,shieldGenerators:true,shieldEmitters:true}
const allOff=Object.fromEntries(Object.keys(allOn).map(k=>[k,false]))
const whole=v=>Object.fromEntries(Object.keys(equipment).map(k=>[k,v]))
let seq=0
function raw({ann={},power={},mode='SCM',level=.8,locomotion='SEATED',menu=false,ship='RSI_Polaris'}={}){
 const state={name:'RSI Polaris',className:ship,manufacturer:'Roberts Space Industries',type:'VEHICLE_TYPE_SPACESHIP',
   flight:{state:{gear:'VEHICLE_COMPONENT_DEPLOYMENT_STATE_RETRACTED'},instruments:{altitude:1128,radarAltitude:1000}},
   power:power&&{...allOn,...power},annunciators:ann&&{...whole(1),...ann},masterMode:{mode:'VEHICLE_MASTER_MODE_'+mode,spooled:true},health:.95,
   shields:{level,faces:[level,level,level,level]}}
 const source={header:{sequence:String(++seq)},game:{state:'GAME_STATE_IN_GAME',menuOpen:menu},vehicle:ship?{state}:null,
   actor:{state:{locomotion:'ACTOR_LOCOMOTION_STATE_'+locomotion,crewRole:'ACTOR_CREW_ROLE_PILOT',operatorMode:'ACTOR_OPERATOR_MODE_COMBAT'}}}
 return packet.deserialize(packet.serialize(source))
}
const model=v=>withContext(buildLiveModel(v),v)
const flags=m=>engineering.inspect(m).filter(x=>x.flag).map(x=>x.id+'.'+x.state)

const nav={mode:'NAVIGATION',ann:{wpn:2,shld:2,cool:2,radr:2,qdrv:2},power:{weapons:false,shieldGenerators:false,shieldEmitters:false,coolers:false,sensors:false},level:0}
const examples=[
 ['nominal',{},[]],
 ['off',{ann:whole(2)},[]],
 ['nav',nav,[]],
 ['oneEmitter',{mode:'NAVIGATION',ann:{shld:2},power:{shieldEmitters:false},level:0},[]],
 ['guns',{ann:{wpn:2},power:{weapons:false}},[]],
 ['empty',{level:0},[]],
 ['unknown',{ann:whole(0),power:null},[]],
 ['missing',{ann:null,power:null},[]],
 ['shutdown',{ann:whole(2),power:allOff},['main.off','engine.off']],
 ['main',{power:{powerplants:false}},['main.off']],
 ['engine',{ann:{thr:2},power:{engines:false}},['engine.off']],
 ['offNoPower',{ann:whole(2),power:null},[]],
 ['readyAgain',{},[]],
 ['minor',{ann:{shld:3}},['shield.minor']],
 ['steadyMinor',{ann:{shld:4}},['shield.minor']],
 ['major',{ann:{shld:5}},['shield.major']],
 ['steadyMajor',{ann:{shld:6}},['shield.major']],
 ['restored',{},[]],
 ['two',{ann:{shld:5,wpn:4}},['shield.major','weapon.minor']],
 ['partial',{ann:{shld:5}},['shield.major']],
 ['recovered',{power:{engines:false},ann:{shld:1,thr:2}},['engine.off']],
 ['genuineNav',{...nav,ann:{...nav.ann,shld:6}},['shield.major']],
 ['signalGap',{ann:null,power:null},[]],
 ['realAfterGap',{ann:{wpn:5}},['weapon.major']],
 ['readyToLeave',{},[]],
 ['both',{ann:{shld:4,wpn:6}},['shield.minor','weapon.major']],
 ['onFoot',{ship:null,locomotion:'ON_FOOT'},[]],
 ['again',{},[]],
 ['engineFault',{ann:{thr:5},power:{engines:false}},['engine.major']],
 ['offAtEnd',{ann:{thr:2},power:{engines:false}},['engine.off']],
 ['healthyAtEnd',{},[]]
]
const snapshot=()=>{
 const visible=e=>e&&e.offsetWidth>0&&e.offsetHeight>0&&!e.hidden&&e.checkVisibility()
 const rail=[...document.querySelectorAll('.sl-faults')].find(visible)
 const popup=[...document.querySelectorAll('.sl-system-note')].find(visible)
 const cockpit=[...document.querySelectorAll('.cockpit')].find(visible)
 const flags=rail?[...rail.children].filter(visible):[]
 return {
  cockpit:!!cockpit,combat:[...document.querySelectorAll('.battle-top')].some(visible),
  alarms:flags.map(x=>x.dataset.bus+'.'+x.dataset.level),
  colour:flags.map(x=>getComputedStyle(x).color),
  flashed:flags.filter(x=>x.dataset.flash==='true').map(x=>x.dataset.bus),
  label:rail?.getAttribute('title')||'',
  toast:popup?.textContent||'',level:popup?.dataset.level||'',
  notice:!!document.querySelector('.battle-top[data-notice]'),
  area:(rail||document.querySelector('.sl-faults'))?.parentElement?.getBoundingClientRect().toJSON()
 }
}
async function screen(browser,phone){
 const device=phone?'phone':'desktop'
 const page=await browser.newPage({viewport:phone?{width:926,height:428}:{width:1366,height:768},hasTouch:phone})
 const errors=[],report=[]
 const prefers={boot:0,language:'zh',pilotTour:false,captainTour:false,pixelShift:false,phonePage:'combat',desktopPage:'combat'}
 page.on('pageerror',e=>errors.push(e.message.slice(0,150)))
 page.setDefaultTimeout(5000)
 let host,timer,sequence=0,shown=model(raw())
 try{
  const wait=t=>page.waitForTimeout(t)
  const capture=async tag=>page.screenshot({path:path.join(out,'after-'+device+'-'+tag+'.png')})
  if(phone){
   host=new MobileHost({permitted:()=>false,press:async()=>{throw Error('No control in fixture')},state:()=>({unit:'phone',demo:false,kind:'connected',tour:false,displayPrefs:prefers})})
   await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
   timer=setInterval(()=>{if(shown)host.frame({...shown,frameSeq:String(++sequence),timestamp:Date.now(),bootAt:Date.now()-30000})},65)
   await page.goto(host.invite().url)
   await page.waitForSelector('#link.ready',{state:'attached',timeout:8200})
  }else{
   await page.addInitScript(()=>{
    window.monitor={onHardware(){},onControl:f=>window.ctl=f,onTelemetry:f=>window.tele=f,onTelemetryStatus:f=>window.stat=f,report(){},manualControl(){throw Error('Not allowed')}}
    window.displaySettings={listen:f=>window.pref=f}
    let step=0
    window.emit=()=>{if(window.liveFrame)tele({...window.liveFrame,frameSeq:String(++step),timestamp:Date.now(),bootAt:Date.now()-30000})}
   })
   await page.goto(pathToFileURL(path.join(root,'renderer/index.html')).href+'?boot=0&lang=zh&shift=off')
   await page.evaluate(([m,c])=>{window.liveFrame=m;ctl({visible:true,steady:false,displayPrefs:c});stat({kind:'connected'});emit();setInterval(emit,65)},[shown,prefers])
  }
  await page.waitForSelector('.cockpit:visible')
  await wait(570)
  for(const [id,input,expected] of examples){
   const start=Date.now()
   shown=model(raw(input))
   if(!phone)await page.evaluate(m=>{window.liveFrame=m;emit()},shown)
   await wait(id==='onFoot'||id==='again'?1160:245)
   let r=await page.evaluate(snapshot)
   while(Date.now()-start<1300&&(!r.combat!==(id==='onFoot')||String(expected)!==String(r.alarms))){await wait(60);r=await page.evaluate(snapshot)}
   r.elapsed=Date.now()-start
   report.push({id,expected,...r})
   if(['nominal','nav','shutdown','minor','major','restored','two','partial','recovered','signalGap','realAfterGap','onFoot','again','genuineNav','healthyAtEnd'].includes(id))await capture(id)
   checkUi(id,input,expected,r)
  }
  // Stop delivery while a warning is visible. A stale in-memory sample
  // must not keep the old banner on a new session.
  const put=async v=>{
   shown=v
   if(!phone)await page.evaluate(m=>{window.liveFrame=m;emit()},shown)
  }
  await put(model(raw({ann:{wpn:5}})))
  await page.waitForSelector('.sl-faults [data-bus=weapon]:visible')
  await put(null)
  if(phone)host.send('status',{kind:'disconnected'})
  else await page.evaluate(()=>stat({kind:'disconnected'}))
  await wait(2100)
  const offline=await page.evaluate(snapshot)
  assert.deepEqual(offline.alarms,[],'stale lamps')
  assert.equal(offline.toast,'','stale toast')
  if(phone)host.send('status',{kind:'connected'})
  else await page.evaluate(()=>stat({kind:'connected'}))
  await put(model(raw()))
  await page.waitForSelector('.battle-top:visible')
  await wait(330)
  const online=await page.evaluate(snapshot)
  assert.deepEqual(online.alarms,[],'reconnect')
  assert.equal(online.toast,'','clear on reconnect')
  report.push({id:'linkLost',expected:[],...offline},{id:'linkRestored',expected:[],...online})
  assert.deepEqual(errors,[])
 }catch(e){await page.screenshot({path:path.join(out,'debug-failure-'+device+'.png')}).catch(()=>{});throw e}
 finally{
  clearInterval(timer)
  host?.stop();await page.close()
  fs.writeFileSync(path.join(out,'after-'+device+'.json'),JSON.stringify({errors,report},null,2))
 }
 console.log(device,report.length,'mismatches',report.filter(r=>!['onFoot','linkLost'].includes(r.id)&&(!r.combat||String(r.expected)!==String(r.alarms))).map(r=>r.id+'='+r.alarms),'toast counts',report.filter(x=>x.toast).map(q=>q.id+'='+q.toast))
}

function logic(){
 const phone=gauges()
 let combinations=0,bothChannels=0
 for(const [k,id] of Object.entries(equipment)){
  for(const [n,value] of ['UNSPECIFIED','NOMINAL','OFF','MINOR_FLASHING','MINOR_ON','MAJOR_FLASHING','MAJOR_ON','FUTURE'].entries()){
   for(const power of [null,allOn,allOff,{...allOn,shieldEmitters:false}]){
    const lamp=n===7?127:n
    const data={ann:{[k]:lamp},power,level:0}
    const full=model(raw(data)),small=phone(full)
    const expected=n>=3&&n<=6?n>=5?'major':'minor':''
    for(const m of [full,small]){
     const rows=engineering.inspect(m)
     const row=rows.find(x=>x.id===id)
     assert.equal(m.context.lamps[k],n===7?undefined:value)
     assert.equal(row.flag,!!expected||power===allOff&&['main','engine'].includes(id),k+' '+n)
     if(expected)assert.equal(row.state,expected)
     assert.equal(row.flashing,[3,5].includes(n))
     assert.ok(!rows.some(r=>r.id!==id&&r.flag&&!['main','engine'].includes(r.id)))
     if(power===null&&!n)assert.equal(row.state,'unknown')
    }
    for(const output of ['computer','phone']){
     const settings={...policy.blank(),[keys[k]]:output,system:output}
     const sounds=[],driver=policy.driver(cue=>sounds.push(cue.key+'.'+cue.output))
     const send=(d,t)=>driver.tick(raw(d),settings,t)
     send({},100);send(data,350);send(data,1500);send({},1800);send({},2100)
     assert.deepEqual(sounds,expected==='major'?[keys[k]+'.'+output]:[],k+' '+n+' '+output)
     driver.clear()
     bothChannels++
    }
    combinations++
   }
  }
 }
 for(const [id,values,wanted] of examples){
  const m=model(raw(values))
  assert.deepEqual(m.flags.hasVehicle?flags(m):[],wanted,'Desktop '+id)
  assert.deepEqual(m.flags.hasVehicle?flags(phone(m)):[],wanted,'Phone '+id)
 }
 const settings=Object.assign(policy.blank(),Object.fromEntries(Object.values(keys).map(k=>[k,'computer'])))
 const heard=[],all=policy.driver(cue=>heard.push(cue.key))
 for(const [i,ann] of [whole(1),whole(2),whole(3),whole(5),whole(6),whole(2),whole(1),whole(1)].entries())all.tick(raw({ann}),settings,1000*i)
 assert.deepEqual(heard,['powerAlarm'])
 all.tick(raw({ann:whole(1)}),settings,7900)
 all.tick(raw({ann:whole(5)}),settings,8100)
 assert.deepEqual(heard,['powerAlarm','powerAlarm'])
 const missing=raw({ann:{radr:6}})
 missing.vehicle.state.flight.state=null
 const sparse=[]
 policy.driver(c=>sparse.push(c.key)).tick(missing,settings,100)
 assert.deepEqual(sparse,['radarAlarm'])
 const report={source:'Synthetic messages encoded and decoded through the bundled TelemetryStreamResponse type',combinations,bothChannels,
  automaticSound:'Signal routed to a test callback, no physical speaker used',unknownFuture:127,sameFrame:heard,scenarios:examples.length}
 console.log('PASS',report)
 fs.writeFileSync(path.join(out,'policy.json'),JSON.stringify(report,null,2))
}
function checkUi(id,input,expected,r){
 assert.equal(r.combat,id!=='onFoot',id+' combat page')
 assert.deepEqual(r.alarms,expected,id)
 assert.deepEqual(r.flashed,expected.map(x=>x.split('.')[0]).filter(bus=>[3,5].includes(input.ann?.[Object.keys(equipment).find(k=>equipment[k]===bus)])),id+' motion')
 assert.deepEqual(r.colour,expected.map(v=>({major:'rgb(255, 113, 100)',minor:'rgb(255, 208, 94)',off:'rgb(173, 191, 203)'})[v.split('.')[1]]),id+' severity colour')
 if(!expected.some(x=>!x.endsWith('.off'))){
  assert.equal(r.toast,'',id+' notice cleared')
  if(id!=='onFoot')assert.equal(r.notice,false,id+' stale banner')
 }
 if(id==='minor')assert.equal(r.level,'minor')
 if(id==='major')assert.equal(r.level,'major')
 if(id==='two')assert.match(r.toast,/\+1/)
 if(id==='partial'){assert.match(r.toast,/护盾/);assert.doesNotMatch(r.toast,/\+/)}
}

if(require.main===module)(async()=>{
 fs.mkdirSync(out,{recursive:true})
 logic()
 if(process.argv.includes('--logic'))return
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 try{for(const x of await Promise.allSettled([screen(browser,false),screen(browser,true)]))if(x.status==='rejected')throw x.reason}
 finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
