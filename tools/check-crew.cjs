
'use strict'
const assert=require('node:assert/strict');
const {commandMap}=require('../MERIDIAN-1.2/app/src/telemetry/commands.cjs')
const {lookup,damageSummary}=require('../MERIDIAN-1.2/app/src/renderer/v5/fire-control.js')
const arms=require('../MERIDIAN-1.2/app/src/renderer/v5/arms-data.js')
module.exports=async ({page,phone,host,flight,set,tap,wait,snap,visible,events})=>{
 const prefix=phone?'phone':'desktop'
 const data=flight()
 const call=['fcstagger','fclight','fcgimbal','fclag','fcsingle','fcline','fcfade'];
 const fields=['staggeredFire','lightAmplification','gimbalsLocked','useLagPips','useSinglePips','precisionLines','useFadingPips'];
 const act=new Set(['v_weapon_staggered_fire_toggle','v_light_amplification_toggle','v_weapon_gimbals_state_toggle','v_weapon_pip_toggle_lead_lag','v_weapon_pip_combination_type_toggle','v_weapon_pip_prec_line_toggle','v_weapon_pip_fade_toggle'])
 const f=lookup(arms.guns),sample='怒涛 加农炮\\nMaris Cannon'
 assert.equal(f(sample)?.dps,6120)
 assert.equal(f('CF-447 Rhino Laser Repeater')?.dps,2204.1)
 assert.equal(f('@item_NameKLWE_LaserRepeater_S3').size,3)
 assert.equal(f('CF-337 黑豹 激光速射炮\\nCF-337 Bulldog Repeater').size,3)
 assert.equal(f('unknown 42'),null)
 assert.equal(damageSummary([{preset:true,name:'unknown'}],f,10000).time,null)
 data.ship={className:'RSI_Polaris',name:'RSI Polaris',nameZh:'北极星',nameEn:'Polaris',makerKey:'rsi',manufacturer:'Roberts Space Industries'}
 Object.assign(data.context,{motion:'SEATED',game:'IN_GAME',role:'GUNNER',turret:true,op:'TURRET',seatName:'前下方炮塔',menuOpen:false})
 data.weapons={available:true,preset:'主炮 · 01',list:[sample,'Maris'].map(name=>({name,preset:true,ready:true,powered:true})),...Object.fromEntries(fields.map(x=>[x,false])),magnifiedUi:true,fallbackConvergenceDistance:true}
 data.flight.heading=247
 const actions=commandMap(data,act)
 assert.deepEqual(Object.keys(actions).sort(),call.slice().sort())
 const stamp='9-15-'+Date.now();data.control={keys:Object.keys(actions),token:stamp}
 const calls=[]
 const press=async (k,t)=>{
  if(t!==stamp||!call.includes(k))return 'STALE'
  calls.push(k)
  setTimeout(()=>{data.weapons[fields[call.indexOf(k)]]=true;void set(data).catch(()=>{})},230)
  return 'OK'
 }
 if(phone){host.permitted=()=>true;host.press=press}
 else{await page.exposeFunction('checkFire',press);await page.evaluate(()=>{window.monitor.press=(k,t)=>checkFire(k,t)})}
 await set(data)
 await visible('.sl-fire').waitFor({timeout:4400})
 await wait(700)
 const chk=async()=>{
  const x=await page.evaluate(()=>{
   const box=document.querySelector('.sl-fire:not([hidden])')||document.querySelector('.sl-crew-console:not([hidden])')
   const coord=e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]}
   const err=[]
   for(const node of box.querySelectorAll('.seat-maker,.seat-name,.seat-bearing,.fc-toggle,.fc-telemetry,.fc-main,.sl-position,.sl-station-tabs,.fc-library')){
    if(!node.clientWidth||!node.checkVisibility())continue
    const [l,t,r,b]=coord(node)
    if(l<-.5||t<-.5||r>innerWidth+1||b>innerHeight+1)err.push([node.className,l,t,r,b])
   }
   const mark=box.querySelector('[data-seat-brand]'),ship=box.querySelector('[data-seat-ship]')
   if(!mark?.naturalWidth||!ship.textContent)err.push('logo')
   return [err,box.querySelector('.seat-bearing strong').textContent]
  })
  assert.equal(x[1],'247°');assert.deepEqual(x[0],[])
 }
 await chk()
 assert.match(await visible('.fc-compare b').innerText(),/12,?240/)
 await snap(prefix+'-gunner-live')
 const run=async()=>{
  for(const k of call){
   const sel='[data-fc="'+k+'"]';await tap(sel)
   await page.waitForFunction(s=>document.querySelector(s)?.getAttribute('aria-pressed')==='true',sel,{timeout:3200})
   await wait(460)
  }
  assert.deepEqual(calls,call)
  await tap('[data-fc="fcmag"]');assert.match(await visible('.fc-missing').innerText(),/只读/)
  await wait(700);await tap('.fc-library')
  await visible('.fc-drawer').waitFor({timeout:2600})
  await tap('.fc-target button:last-child');await wait(650);await snap(prefix+'-gunner-profile')
  assert.match(await visible('.fc-total').innerText(),/8\.2 s/)
  await tap('.fc-sets [data-group="M1"]');await wait(470)
  assert.match(await visible('.fc-total').innerText(),/DPS/)
  await tap('.fc-drawer header button')
  data.ship={makerKey:'gama',className:'GAMA_Railen',name:'Gatac Railen',nameEn:'Railen',nameZh:'锐伦'}
  data.context.seatName='左舷炮塔';data.weapons.list=[0,1].map(()=>({name:'CF-447 Rhino Laser Repeater',powered:true,preset:true,ready:true}))
  await set(data);await wait(780);await chk();await snap(prefix+'-gunner-railen');
  data.weapons={available:false};data.control={keys:[],token:stamp};await set(data);await wait(165)
  await tap('.fc-library');await wait(455);await snap(prefix+'-gunner-reference')
  assert.match(await visible('.fc-total').innerText(),/4,?408/)
  await tap('.fc-drawer header button')
 }
 if(process.env.SL_RECORD)await require('./record-display.cjs')(page,prefix+'-gunner-update',run)
 else await run()
 for(const [width,height] of [[390,844],[320,568],[840,840],[768,1024],[1280,720],[568,320],[844,390]]){
  await page.setViewportSize({width,height});await wait(260);await chk()
  if(width===390)await snap(prefix+'-gunner-portrait')
 }
 await page.setViewportSize(phone?{width:926,height:428}:{width:1366,height:768})
 Object.assign(data.context,{role:'CREW',op:'COMBAT',seatName:'Captain',turret:false})
 data.ship={className:'RSI_Polaris',name:'RSI Polaris',nameZh:'北极星',nameEn:'Polaris',makerKey:'rsi'}
 await set(data);await wait(1670);await visible('.sl-crew-console').waitFor({timeout:3200});await chk()
 await snap(prefix+'-captain')
 console.log(prefix,'crew checks',calls.join(' '),'ok')
}
