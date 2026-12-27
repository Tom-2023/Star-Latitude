'use strict'
// Actual release entry, pair IPC/preload, renderer, MobileHost, local storage
// and identity checks. Only the OS, telemetry, phone sensors and LAN are simulated.
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),os=require('node:os')
const {fork}=require('node:child_process')
const {setTimeout:delay}=require('node:timers/promises')
const root=path.resolve(__dirname,'..'),src=path.join(root,'MERIDIAN-1.2/app/src')
const address={name:'Wi-Fi',address:'127.0.0.1',netmask:'255.0.0.0'}
const files=['display.json','trusted-display-1.json','trusted-display-2.json','trusted-touch.json','trusted-touch-panel.json']
const safeText=e=>String(e.stack||e).replace(/pair=[^ \n&]+/g,'[redacted]').replace(/[\w-]{32,}/g,'[redacted]').slice(0,780)
async function pc(){
 const {mainFixture}=require('./test-workshop-release.cjs')
 const {MobileHost}=require(path.join(src,'mobile-host.cjs'))
 const bridges=[],cleanup=[]
 let online=true
 const receivers={mobile:{networks:()=>online?[address]:[],MobileHost:class extends MobileHost{
  constructor(opts){
   super(opts);bridges.push(this)
  }
  async open(row,port,exact){
   assert.equal(row.address,'127.0.0.1')
   return super.open(row,port,exact)
  }
 }}}
 const qa=mainFixture({after:cb=>cleanup.push(cb)},null,receivers)
 const dir=path.join(qa.dir,'Star Latitude Instruments')
 function meta(){
  const info=qa.events.findLast(e=>e.k==='pair-state')?.v
  return {info,popups:qa.windows.length-1,errors:qa.errs,flags:qa.options?.args,starting:qa.marks.includes('panel-start-error'),
   rows:bridges.filter(b=>b.listening).map(b=>({origin:b.origin,active:b.active,invited:!!b.ticket(),unit:b.state().unit,verified:!!b.session?.verified,
    compare:!!b.approval,control:b.permitted(),mic:!!b.session?.mic,auto:b.receiverTrust.available(b.origin),idle:b.idle}))}
 }
 async function act([action,...values]){
  if(action==='start'){
   const [state,off]=values
   online=!off
   fs.mkdirSync(dir,{recursive:true})
   for(const name of files)if(state?.[name])fs.writeFileSync(path.join(dir,name),state[name])
   await qa.start()
   assert.equal(bridges.length,0)
   assert.equal(await qa.settings.latitude.proceed('本软件完全免费'),true)
   return meta()
  }
  if(action==='show'||action==='disable'){
   if(!await qa.settings.latitude.panels(action==='show'?'phone':'stopPhone'))throw Error('Launch '+qa.errs.join(' / ')+' '+qa.marks.join(', '))
   return meta()
  }
  if(action==='ipc')receivers.pairing.act(...values)
  if(action==='network')online=values[0]
  if(action==='ticket')return bridges.find(b=>b.state().unit===values[0])?.ticket()?.url
  if(action==='status')return qa.settings.latitude.outputs()
  if(action==='quit'){
   for(const name of fs.readdirSync(dir))assert.ok(!name.endsWith('.new'))
   const state={}
   for(const name of files){
    const p=path.join(dir,name)
    if(!fs.existsSync(p))continue
    state[name]=fs.readFileSync(p,'utf8')
    if(name.startsWith('trusted-display')){
     const record=JSON.parse(state[name])
     assert.deepEqual(Object.keys(record).sort(),['adapter','address','fingerprint','netmask','port','version'])
    }
   }
   for(const cb of cleanup.splice(0))await cb()
   return state
  }
  return meta()
 }
 process.on('message',async m=>{
  try{
   const result=await act(m)
   process.send({result},()=>{if(m[0]==='quit')process.exit(0)})
  }catch(e){process.send({error:safeText(e)})}
 })
}
function launch(){
 const proc=fork(__filename,['--pc'],{stdio:['ignore','ignore','inherit','ipc']})
 const call=(...ops)=>new Promise((ok,bad)=>{
  const timeout=setTimeout(()=>fail(new Error('timeout '+ops[0])),12000)
  function fail(e){off();bad(e)}
  function done({result,error}){off();if(error)bad(new Error(error));else ok(result)}
  function early(){fail(new Error('PC closed early '+ops[0]))}
  function off(){clearTimeout(timeout);proc.off('message',done);proc.off('error',fail);proc.off('exit',early)}
  proc.once('exit',early);proc.once('error',fail);proc.once('message',done)
  proc.send(ops)
 })
 return {call,proc}
}
async function until(fn,title){
 const end=Date.now()+18000
 while(Date.now()<end){
  const v=await fn()
  if(v)return v
  await delay(55)
 }
 throw Error('Timed out: '+title)
}
const apple='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'
function nativeIdentity(){
 const crypto=require('node:crypto')
 const keys=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'})
 const key=keys.publicKey.export({format:'der',type:'spki'}).toString('base64url')
 return (origin,nonce)=>{
  const data=Buffer.from('STAR-LATITUDE-TOUCH-V1\n'+origin+'\n'+nonce,'ascii')
  return {key,sig:crypto.sign('sha256',data,keys.privateKey).toString('base64url')}
 }
}
const {chromium,webkit}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const executablePath=process.env.SL_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'
const chrome={headless:true,executablePath,args:['--no-first-run','--no-default-browser-check','--disable-background-networking']}
const engine=process.env.SL_ENGINE==='webkit'?webkit:chromium
const output=process.env.SL_QA_CAPTURE
function workdir(){return fs.mkdtempSync(path.join(os.tmpdir(),'sl-paired-'))}
function dispose(dir){
 assert.equal(path.dirname(fs.realpathSync(dir)),fs.realpathSync(os.tmpdir()))
 assert.match(path.basename(dir),/^sl-paired-[a-z0-9]+$/i)
 fs.rmSync(dir,{recursive:true,force:true,maxRetries:4})
}
function rig(dir,kind='Safari',unit='phone'){
 const phone=unit==='phone',native=kind==='Android'||kind==='Harmony',shell=native&&(phone||kind==='Android')
 const ua=kind==='Android'?'Android StarLatitudeAndroid/5 StarLatitudeDevice/6 StarLatitudeBuild/33 StarLatitudeMic/2 StarLatitudeResume/1 StarLatitudeRemember/1':
  kind==='Harmony'?'OpenHarmony 6 ArkWeb StarLatitudeResume/1 StarLatitudeRemember/1'+(phone?' StarLatitudeHarmony/1 StarLatitudeMic/2':''):
  kind==='browser'?'Android 15 Chrome/136':apple
 const proof=nativeIdentity(), signals=[],messages=[],errors=[]
 let ctx,view,offset=0
 async function open(url,days=0){
  offset=days*86400000
  const opts={...(engine===webkit?{headless:true}:chrome),userAgent:ua,isMobile:true,hasTouch:true,locale:'zh-CN',viewport:{width:844,height:390},deviceScaleFactor:1.5}
  ctx=await engine.launchPersistentContext(dir,opts)
  ctx.setDefaultTimeout(18000)
  await ctx.addInitScript(([ms,home])=>{
   const old=Date.now.bind(Date)
   Date.now=()=>old()+ms
   if(home)Object.defineProperty(navigator,'standalone',{value:true})
  },[offset,kind==='Home'])
  if(native)await ctx.route('**/.well-known/star-latitude-receiver/**',async route=>{
   const q=route.request(),u=new URL(q.url())
   assert.equal(q.headers()['x-star-latitude-receiver'],'1')
   assert.equal(u.hostname,'127.0.0.1')
   signals.push(u.pathname.split('/').pop())
   await route.fulfill({status:200,body:''})
  })
  if(shell)await ctx.route('**/.well-known/star-latitude-proof/**',async route=>{
   const q=route.request(),u=new URL(q.url())
   assert.equal(q.headers()['x-star-latitude-proof'],'1')
   assert.equal(u.hostname,'127.0.0.1')
   await route.fulfill({status:200,json:proof(u.origin,u.pathname.split('/').pop())})
  })
  view=await ctx.newPage()
  view.on('pageerror',e=>errors.push(safeText(e)))
  view.on('websocket',s=>{
   s.on('framereceived',f=>{
    const t=JSON.parse(String(f.payload))[0]
    if(['rejoin-proof','hello','compare','remember-view','sleep','disabled'].includes(t))messages.push(t)
   })
  })
  await view.goto(url)
  return view
 }
 async function loaded(page=view){
  await page.waitForFunction(u=>window.latitudeUnit===u&&!!window.mobileReady,unit)
  await page.evaluate(async()=>await window.mobileReady)
  await page.waitForFunction(()=>document.querySelector('#link').classList.contains('ready'))
  assert.deepEqual(errors,[])
 }
 async function close(){
  if(ctx){await ctx.close();ctx=null}
 }
 return {open,loaded,close,signals,messages,errors,native,get page(){return view}}
}

async function control(browser,client,opts='lang=zh&theme=glass&glassTone=planet'){
 const page=await browser.newPage({viewport:{width:856,height:526},deviceScaleFactor:2,locale:'zh-CN'})
 const errors=[]
 page.on('pageerror',e=>errors.push(safeText(e)))
 await page.addInitScript(()=>{
  window.pairing={listen:fn=>window.renderState=fn,act:(...args)=>{window.lastAction=args}}
 })
 await page.goto(require('node:url').pathToFileURL(path.join(src,'renderer/pair.html')).href+'?'+opts)
 await page.waitForFunction(()=>!!window.renderState)
 async function sync(fn=()=>true){
  const info=await until(async()=>{
   const result=await client.call('state')
   assert.deepEqual(result.errors,[])
   return result.info&&fn(result.info)&&result.info
  },'desktop pairing state')
  await page.evaluate(state=>{window.lastAction=null;window.renderState(state)},info)
  await page.evaluate(()=>document.fonts.ready)
  const fit=await page.evaluate(()=>{
   const box=q=>document.querySelector(q).getBoundingClientRect()
   return box('section').bottom<=box('footer').top+1&&box('footer').bottom<=innerHeight+1&&box('section').top>=box('nav').bottom-1
  })
  assert.ok(fit,'pairing content overlaps the header or footer')
  assert.deepEqual(errors,[])
  return info
 }
 async function click(id){
  await page.locator('#'+id).click()
  const args=await page.evaluate(()=>window.lastAction)
  assert.ok(args,'missing IPC action for '+id)
  return client.call('ipc',...args)
 }
 return {page,sync,click}
}
async function end(client){
 const stopped=new Promise(resolve=>client.proc.once('exit',resolve))
 const state=await client.call('quit')
 assert.equal(await stopped,0)
 return state
}
async function run(kind,slot){
 const dir=workdir(),unit=slot?'desktop':'phone'
 const hand=rig(dir,kind,unit)
 let client,ui,browser
 try{
  browser=await chromium.launch(chrome)
  client=launch()
  const started=await client.call('start')
  assert.equal(started.starting,false)
  assert.equal(started.rows.length,0)
  await client.call('show')
  ui=await control(browser,client)
  await ui.sync(v=>!!v.modules)
  if(slot){
   await ui.click('role1')
   await ui.sync(v=>v.selected===1&&!!v.modules)
  }
  const url=new URL(await client.call('ticket',unit))
  let first=url.href
  if(hand.native){
   if(!slot){
    const key=url.hash.slice(6)
    const dash=require('node:crypto').createHash('sha256').update('SL-DASHBOARD-V2\n'+key).digest().subarray(0,24).toString('base64url')
    first=url.origin+'/#pair='+dash
   }
   first+='&sl-device='+unit
  }
  const view=await hand.open(first)
  if(!hand.native){
   await view.locator(slot?'#sl-as-panel':'#sl-as-phone').click()
   await view.locator('#sl-role-connect').click()
  }
  await hand.loaded()
  const status=await ui.sync(s=>s.canRemember&&s.active)
  assert.equal(status.autoConnect,false)
  assert.equal(await ui.page.isChecked('#auto-connect'),false)
  await ui.page.check('#auto-connect')
  await ui.page.click(slot?'#always':'#readOnly')
  const confirm=await ui.click('done')
  const open=confirm.rows.find(r=>r.unit===unit)
  assert.ok(open.auto&&open.verified&&open.active)
  assert.equal(open.control,!!slot)
  await until(()=>hand.native?hand.signals.at(-1)==='keep-'+unit:view.evaluate(()=>!!localStorage.getItem('star-latitude.autoview.1')),'client persistence')
  await hand.close()
  const state=await end(client)
  assert.ok(state['trusted-display-'+(slot+1)+'.json'])
  await ui.page.close()
  client=launch()
  await client.call('start',state)
  const resumed=await until(async()=>{
   const v=await client.call('state')
   if(v.starting)throw Error('panel launch failed')
   return v.rows.length&&v
  },'saved receiver listening')
  assert.deepEqual(resumed.flags,['--resume-phones'])
  assert.equal(resumed.popups,0)
  assert.equal(resumed.rows.length,1)
  assert.ok(resumed.rows[0].origin===url.origin&&!resumed.rows[0].active&&!resumed.rows[0].invited)
  hand.messages.length=0
  const back=url.origin+(hand.native?'/#sl-device='+unit+'&sl-resume=1&sl-saved=1':'/')
  const page=await hand.open(back,40)
  await hand.loaded()
  const result=await client.call('state')
  assert.equal(result.popups,0)
  assert.equal(result.rows[0].verified,true)
  assert.equal(result.rows[0].control,!!slot)
  assert.equal(result.rows[0].compare,false)
  assert.equal(result.rows[0].invited,false)
  assert.deepEqual(hand.messages.slice(0,2),['rejoin-proof','hello'])
  assert.ok(!(await page.isVisible('#sl-role-connect')))
  assert.ok(!(await page.isVisible('#recover')))
  console.log('PASS',kind,unit,'PC and phone process restart, +40 days, fresh proof, no prompt, no QR, control='+!!slot)
  await client.call('show')
  ui=await control(browser,client)
  await ui.sync(v=>v.autoConnect&&v.active)
  assert.equal(await ui.page.isChecked('#auto-connect'),true)
  assert.equal(await ui.page.getAttribute(slot?'#always':'#readOnly','aria-checked'),'true')
  await ui.click('stop')
  await until(()=>hand.messages.includes('disabled')||page.isVisible('#recover'),'revoked')
  const forgotten=await end(client);client=null
  assert.ok(!Object.keys(forgotten).some(v=>v.startsWith('trusted-')))
  console.log('PASS explicit forget clears saved identity and corresponding control')
 }finally{
  await hand.close();await browser?.close()
  if(client?.proc.connected)await end(client).catch(()=>client.proc.kill())
  dispose(dir)
 }
}
async function main(){
 for(const kind of process.argv.slice(2).length?process.argv.slice(2):['Android','Harmony','Safari','Home','browser']){
  for(const i of process.env.SL_ONE? [0]:[0,1])await run(kind,i)
 }
}
module.exports={launch,end,rig,control,until,chrome,workdir,dispose,delay,safeText}
if(require.main===module)(process.argv[2]==='--pc'?pc():main()).catch(e=>{console.error(safeText(e));process.exitCode=1})
