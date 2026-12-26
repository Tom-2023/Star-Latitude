'use strict'
// Exercise the real browser controls, WebSocket and command mapper on loopback.
// Only the SDK service is a fixture. No telemetry port or key input is involved.
const {chromium}=require('../../star-big-title-0.3.0/node_modules/playwright-core');
const path=require('node:path');
const {MobileHost}=require(path.resolve(process.env.MERIDIAN_TEST_APP||path.resolve(__dirname,'../app'),'src/mobile-host.cjs'));
const assert=require('node:assert/strict');
const app=path.resolve(process.env.MERIDIAN_TEST_APP||path.resolve(__dirname,'../app'))
const {layout,gestures,tooling,commands}=require(path.join(app,'src/telemetry/commands.cjs'))
const available=new Set([...Object.values(layout).flat(),...Object.values(gestures),
 ...Object.values(tooling.MINING),...Object.values(tooling.SALVAGE),
 'v_set_mining_mode','v_set_salvage_mode','v_set_flight_mode'].filter(Boolean))
const wait=t=>new Promise(r=>setTimeout(r,t))
const viewports=[[844,390],[390,844],[1366,768],[320,568],[568,320],[1024,600],[956,440],[440,956]]
async function check(browser,unit,en,width,height,full){
 let time=Date.now(),allow=true,seq=0
 const seen=[],sent=[],errors=[],results=[],touch=unit==='phone'
 const link={stream:true,actionMetadata:{},client:{
  listTriggerableActions(a,b,c,cb){cb(null,{actions:Array.from(available,actionName=>({actionName}))})},
  triggerGameAction({actionName},b,c,cb){sent.push(actionName);cb(null,{status:'TRIGGER_GAME_ACTION_STATUS_OK'})}
 }}
 const engine=commands(()=>link,()=>time)
 const host=new MobileHost({permitted:()=>allow,press:async(k,token)=>{
  seen.push(k);const result=await engine.press(k,token);results.push(result);return result
 },state:()=>({unit,demo:false,kind:'connected',tour:false,displayPrefs:{boot:0,language:en?'en':'zh'}})})
 await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0)
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch})
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(3900)
 let model={source:'live',flags:{hasVehicle:true,landed:false},ship:{name:'RSI Constellation Andromeda',manufacturer:'Roberts Space Industries',makerKey:'rsi',role:'Medium Freight / Gun Ship',cargoScu:96},flight:{speedMps:268,altitude:1480,radarAltitude:1240,masterMode:'NAV',heading:75},context:{gear:'RETRACTED',door:'CLOSED',doorLock:'LOCKED',armistice:false,landedKnown:true,lamps:{misl:'NOMINAL'}},resources:{h2:76,qf:54},defense:{hull:92,shield:84,faces:[100,74,82,81]},quantum:{state:'IDLE'},location:{map:{system:'stanton',body:'Crusader',place:'Orison'}},weapons:{countermeasures:[{type:'DECOY',amount:24},{type:'NOISE',amount:5}]},telemetry:{serverFps:24,ping:42}};
 model.ship={name:'MISC Prospector',makerKey:'misc',manufacturer:'MISC',nameEn:'Prospector',nameZh:'勘探者',role:'Mining',cargoScu:32}
 model.flags={hasVehicle:true,landed:true,onFoot:false}
 const c=model.context={...model.context,role:'PILOT',motion:'SEATED',game:'IN_GAME',op:'FLIGHT',menuOpen:false,
  lights:false,vtol:'RETRACTED',gear:'DEPLOYED',door:'CLOSED',doorLock:'UNLOCKED',power:{main:false,engine:false,shield:true,weapon:true},armistice:false}
 model.flight.speedMps=0;model.flight.ifcs={coupled:true,gSafe:true}
 const sendFrame=()=>{const m=structuredClone(model);engine.frame(m);host.frame({...m,frameSeq:String(++seq),timestamp:Date.now()})}
 const timer=setInterval(sendFrame,48)
 const $=s=>page.locator(s+':visible').first()
 const hit=async l=>{if(touch)await l.tap();else await l.click()}
 const tap=sel=>hit($(sel))
 const expect=async(fn,msg)=>{for(let i=0;i<85;i++){if(fn())return;await wait(18)}throw Error(msg)}
 const press=async(sel,key,rpc)=>{
  const n=seen.length,ns=sent.length;time+=415
  await tap(sel)
  await expect(()=>results.length>n,'No command at '+sel)
  assert.equal(seen[n],key,sel);assert.equal(results[n],'OK',sel)
  assert.deepEqual(sent.slice(ns),rpc?[rpc]:[],key);await wait(82)
  assert.equal(seen.length,n+1,'Repeated command '+sel)
 }
 const pad=k=>'.control-pad [data-key='+k+']'
 const switchPage=async key=>{
  await tap('.cockpit [aria-expanded][role=button]')
  await tap('.flight-pages button[data-page='+key+']')
  assert.equal(await $('.cockpit [aria-expanded][role=button]').getAttribute('aria-expanded'),'false')
  await page.waitForSelector('.cockpit[data-page='+key+']:visible')
 }
 const fit=async selectors=>{
  const clipped=await page.evaluate(sel=>[...document.querySelectorAll(sel)].filter(x=>x.offsetWidth&&x.checkVisibility()).map(x=>{
   const r=x.getBoundingClientRect(),mid=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
   return [x.dataset.key||x.dataset.page||x.textContent.slice(0,16),Math.round(r.x),Math.round(r.y),x.scrollWidth-x.clientWidth,x.scrollHeight-x.clientHeight,!(mid&&x.contains(mid))]
  }).filter(([,x,y,h,v,other])=>x<0||y<0||h>4||v>4||other),selectors)
  assert.deepEqual(clipped,[],selectors+' '+width+' '+unit)
 }
 try{
  await page.goto(host.invite().url)
  await page.waitForSelector('#link.ready',{state:'attached',timeout:8000})
  await $('.cockpit').waitFor()
  await wait(360)
  assert.match(await $('.repair-name b').textContent(),en?/Orison/i:/奥里森.*Orison/)
  if(full){
   await press('.ready-button','ready','v_flightready')
   c.power.main=c.power.engine=true
   await wait(410)
  }
  if(full){
   c.door='OPENED';await wait(275);
   const gates='.flight-status [data-door-action=';
   await fit('.flight-status [data-door-action]');
   await press(gates+'doorclose]','doorclose','v_close_all_doors');
   assert.equal(await $(gates+'dooropen]').isDisabled(),true);
   c.door='CLOSED';await wait(335);
   await press(gates+'dooropen]','dooropen','v_open_all_doors');
   c.door='OPENED';await wait(240);c.door='CLOSED';await wait(280)
  }
  await tap('[data-key=ctrl]')
  const tabs=page.locator('.control-pad nav button')
  assert.equal(await tabs.count(),5)
  for(let j=0;j<5;j++){
   await hit(tabs.nth(j));await wait(95)
   await fit('.control-pad button')
   if(!full)continue
   const keys=await page.locator('.control-pad .control-key:visible').evaluateAll(bs=>bs.map(n=>n.dataset.key))
   for(const k of keys){
    if(k==='ready'||k==='door'||(j===4&&k==='lock'))continue
    if(k==='lock')c.door='CLOSED'
    if(k==='doorclose')c.door='OPENED'
    if(k==='dooropen'||k==='doortoggle')c.door='CLOSED'
    if(j===4||k==='lock'){c.doorLock='UNLOCKED';await wait(230)}
    const action={
     gear:'v_retract_landing_system',door:'v_open_all_doors',lock:'v_lock_all_doors',doorclose:'v_close_all_doors',dooropen:'v_open_all_doors',doortoggle:'v_toggle_all_doors',
     power:'v_power_set_off',engine:'v_power_set_thrusters_off',weapon:'v_power_set_weapons_off',shield:'v_power_set_shields_off',lights:'v_lights_on',vtol:'v_vtol_on',coupled:'v_ifcs_vector_decoupling_on',gsafe:'v_ifcs_gsafe_off'
    }[k]||layout[k][0]
    await press(pad(k),k,action)
    if(Object.hasOwn(c.power,k))c.power[k]=false
    if(k==='power'){
     assert.ok(await $(pad('engine')).isDisabled(),'pending main command must block engines')
     c.power.main=false
    }
    if(k==='gear')c.gear='RETRACTED'
    if(k==='lock')c.doorLock='LOCKED'
    if(k.startsWith('door'))c.door=k==='doorclose'?'CLOSED':'OPENED'
    if(k==='lights')c.lights=true
    if(k==='vtol')c.vtol='DEPLOYED'
    if(k==='coupled')model.flight.ifcs.coupled=false
    if(k==='gsafe')model.flight.ifcs.gSafe=false
    await wait(130)
   }
  }
  await tap('.control-pad [data-close]')
  for(const key of ['flight','combat','cargo','work','home']){
   await switchPage(key)
   if(key==='combat'){
    // Enhanced combat keeps the map visible. Its power key opens a sheet.
    assert.equal(await $('.switch-nav [data-view=power]').count(),0)
    await tap('.combat-power-key')
    const circuits=page.locator('.combat-power:visible .power-grid button:visible')
    await circuits.first().waitFor()
    assert.equal(await circuits.count(),4)
    await fit('.combat-power .power-grid button')
    await tap('.combat-power header button')
    await page.locator('.combat-power:visible').waitFor({state:'hidden'})
   }else if(key==='home'){
    await tap('.switch-nav [data-view=nav]')
    await tap('.switch-nav [data-view=power]')
    await fit('.power-grid button')
   }
  }

  if(full){
   // A joystick can win the race between mouse-down and release. Recheck the
   // binding when the event completes, even on toggle-only action maps.
   if(!touch){
    const target=$('.power-grid button[data-circuit=shield]'),b=await target.boundingBox(),n=seen.length
    await page.mouse.move(b.x+6,b.y+b.height/2);await page.mouse.down()
    c.power.shield=true;await wait(310);await page.mouse.up();await wait(175)
    assert.equal(seen.length,n,'stale shield command')
    c.power.shield=false;await wait(225)
   }
   for(const [key,op] of [['engine','thrusters'],['weapon','weapons'],['shield','shields'],['power','']]){
    const field=key==='power'?'main':key
    await press('.power-grid button[data-circuit='+key+']',key,'v_power_set_'+(op?op+'_':'')+'on')
    c.power[field]=true;await wait(220)
   }
   await switchPage('cargo')
   await press('.cargo-request','cargo','v_atc_loading_area_request')
   await switchPage('work')
   const tool=(k,v)=>press('.ops-modes [data-key='+k+']',k,'v_set_'+v+'_mode')
   const laser=async(k,send)=>{
    const sel='.ops-keys [data-key=min'+k+']'
    await press(sel,send?'min'+k:k==='fract'?'markfrac':'markextr',send?'v_toggle_mining_laser_type':null)
    await page.waitForSelector(sel+'[aria-pressed=true]')
   }
   await tool('minemode','mining')
   c.op='MINING';await wait(320)
   assert.equal(await $('.ops-modes [data-key=salvmode]').isVisible(),false)
   await press('.ops-keys [data-key=minetype]','minetype','v_toggle_mining_laser_type')
   await tap('.laser-mark')
   await laser('fract',false);await laser('extract',true)
   await press('.laser-reset','minclear',null)
   await tap('.laser-mark')
   await laser('extract',false);await laser('fract',true)
   await tool('flymode','flight')
   c.op='FLIGHT'
   model.ship={name:'Drake Vulture',makerKey:'drak',manufacturer:'Drake',nameEn:'Vulture',nameZh:'秃鹫',role:'Salvage',cargoScu:12}
   await wait(620);await switchPage('work')
   await tool('salvmode','salvage')
   c.op='SALVAGE';await wait(350)
   for(const [k,v] of Object.entries(tooling.SALVAGE)){
    const sel='.ops-keys [data-key='+k+']'
    await press(sel,k,v)
    if(['salfrac','saldiss','salleft','salright','salboth'].includes(k))await page.waitForSelector(sel+'[aria-pressed=true]')
   }
   await tool('flymode','flight')
   c.op='FLIGHT';await wait(340)
   await switchPage('work')
   await tap('.ops-close');await page.waitForSelector('.cockpit[data-page=home]:visible')
   allow=false;await wait(310)
   const before=seen.length,blocked=$('[data-key=gear]');assert.equal(await blocked.getAttribute('aria-disabled'),'true')
   const box=await blocked.boundingBox();await (touch?page.touchscreen.tap(box.x+10,box.y+10):page.mouse.click(box.x+10,box.y+10));await wait(225)
   assert.equal(seen.length,before)
   allow=true
   if(touch){
    model.flags={hasVehicle:false,onFoot:true}
    c.role='';c.motion='ON_FOOT';c.op='';c.game='IN_GAME';model.ship={}
    await wait(2800)
    // The Prospector's crew deck opens on seat exit. Use the same return
    // button as the player before exercising the on-foot controls.
    await $('.sl-atlas .sl-back').waitFor()
    assert.equal(await page.evaluate(()=>ShipAtlas.fromSeat),true)
    await tap('.sl-atlas .sl-back')
    await page.locator('.sl-atlas').first().waitFor({state:'hidden'})
    if(await page.locator('.gesture-show:visible').count()===0)await tap('[data-map=ground]')
    await tap('.gesture-show')
    for(const [k,v] of Object.entries(gestures))await press('[data-gesture='+k+']',k,v)
   }
  }
  assert.deepEqual(errors,[])
  console.log('Controls',unit,en?'en':'zh',width,height,seen.length,'clicks',sent.length,'simulated actions')
 }catch(e){
  console.log('At',unit,width,height,'sent',sent.length,seen.slice(-3),errors.slice(0,2))
  if(process.env.SL_QA_CAPTURE)await page.screenshot({path:path.join(process.env.SL_QA_CAPTURE,'controls-error.png')})
  throw e
 }finally{clearInterval(timer);host.stop();await page.close()}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'),headless:true,args:['--disable-background-networking']})
 try{
  for(const [i,[w,h]] of viewports.entries())if(process.env.SL_QA_CASE===undefined||Number(process.env.SL_QA_CASE)===i)await check(browser,[2,5,6].includes(i)?'desktop':'phone',[2,4,7].includes(i),w,h,true)
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,620));process.exitCode=1})
