'use strict'
// Run after build.cjs. Isolated tests use random local ports, never the
// installed host, real receiver or a game command.
const {test}=require('node:test')
const {once}=require('node:events')
const {setTimeout:wait}=require('node:timers/promises')
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),http=require('node:http')
const {stripObserver}=require('../../star-big-title-0.3.0/src/deck-desk.cjs')
const layout=require('../../star-big-title-0.3.0/src/deck-model.js')
const pic=require('./n4-strip.cjs'),{snapshot}=require('./client.cjs')
const {desk,n4,clientFor,sample}=require('./test-desk.cjs')
const {Controller}=require('./adapter.cjs')
const dials=require('./actions.cjs'),brands=require('./brand-list.cjs')
const raw=(seq=1,v={})=>({
 header:{sequence:seq},game:{state:'GAME_STATE_IN_GAME',menuOpen:false},
 actor:{state:{locomotion:'ACTOR_LOCOMOTION_STATE_SEATED',nickname:'_private_human_'}},
 vehicle:{state:{className:'DRAK_Ironclad',type:'VEHICLE_TYPE_SPACESHIP',name:'_private_vehicle_',health:.89,shields:{level:.73},flight:{instruments:{boost:{reserves:.64,output:1}}},...v}}
})
const incoming={annunciators:{misl:'ANNUNCIATOR_STATE_MINOR_FLASHING'}}
const enabled=Object.fromEntries(layout.actions.map(k=>[k,true]))
const numbers={v:1,volume:70,view:'combat',boost:64,hull:95,shield:73,warning:null}
const profile=layout.defaultProfile(n4)
const health=structuredClone(profile);health.pages[0].stripMode='health'
const make=(strip=numbers,lang='zh',maker='drak',p=profile,page=0)=>layout.deckState(n4,p,page,{lang,maker,strip,enabled})
const img=(state,i,focus=false)=>pic.svg(pic.cell(state,i,focus))
const unsafe=/(?:<script|<image|href=|file:|__proto__|private|nickname|authorization|token|passphrase|requestId)/i
const folder=path.join(process.env.SL_QA_STREAMDOCK_DIST||path.join(__dirname,'dist'),'packed/com.starlatitude.streamdock.sdPlugin')
const packet=(i,e='willAppear',ext={})=>({
 action:'com.starlatitude.streamdock.dial',context:'dial-'+i,device:'not-a-real-device',event:e,
 payload:{controller:'Knob',width:176,height:112,coordinates:{row:0,column:i},...ext}
})
const toImage=url=>url?.startsWith('data:image/svg+xml;charset=utf8,')?decodeURIComponent(url.split(',')[1]):''
const current=(log,i)=>log.findLast(a=>a.context==='dial-'+i&&a.event==='setImage')?.payload.image
const latest=(log,i)=>toImage(current(log,i))
async function until(ok,name){const at=Date.now();while(!ok()){if(Date.now()-at>3800)assert.fail(name);await wait(12)}}
test('OFF by default, live seated readings only; zero and unavailable stay distinct',()=>{
 let time=20
 const v=stripObserver(()=>time)
 v.observe(raw());assert.equal(v.read(),undefined)
 v.enable(true);v.observe(raw())
 assert.deepEqual(v.read(),{boost:64,hull:89,shield:73,warning:null})
 v.observe(raw(2,{health:.876,shields:{level:0}}))
 assert.deepEqual(v.read(),{boost:64,hull:88,shield:0,warning:null})
 v.observe(raw(2,incoming));assert.equal(v.read().warning,null)
 time+=1051;assert.equal(v.read(),undefined)
 v.observe(raw(3,{health:NaN,shields:{level:1.02}}))
 assert.deepEqual(v.read(),{boost:64,hull:null,shield:null,warning:null})
 for(const entry of [null,{source:'demo'},{source:'replay'},{game:{state:'GAME_STATE_IN_GAME',menuOpen:true}},
  {actor:{state:{locomotion:'ACTOR_LOCOMOTION_STATE_ON_FOOT'}}},{vehicle:null}]){
  v.observe(raw(10,incoming))
  assert.equal(v.read().warning,'missile')
  v.observe(entry?{...raw(11),...entry}:null);assert.equal(v.read(),undefined)
 }
 v.observe(raw(15));assert.ok(v.read())
 v.observe({get vehicle(){throw Error('bad telemetry')}});assert.equal(v.read(),undefined)
 v.enable(false);v.observe(raw(17));assert.equal(v.read(),undefined)
})
test('reserve only, never output or a guessed zero; per-page alternate and alert priority',()=>{
 const v=stripObserver();v.enable(true)
 const inputs=[0,1,.706,.42,undefined,null,-.1,1.01,NaN,Infinity,'0.34',false]
 for(const [i,val] of inputs.entries()){
  v.observe(raw(i+1,{flight:{instruments:{boost:{reserves:val,output:.26}}}}))
  const n=[0,100,71,42][i]??null
  assert.equal(v.read().boost,n)
  const wire=snapshot(make({v:1,...v.read()}),n4)
  assert.equal(wire.strip.boost,n)
  const label=pic.alt(pic.cell(wire,2))
  assert.equal(label,'加力余量 · '+(n===null?'—':n+'%'))
 }
 const read=(p,at=0,warning=null)=>pic.cell(snapshot(make({...numbers,warning},'en','rsi',p,at),n4),2)
 assert.equal(read(profile).type,'boost')
 assert.equal(read(health).type,'health')
 assert.equal(read(health,1).type,'boost')
 assert.equal(read(health,0,'missile').value,'Missile')
 assert.equal(read(profile,0,'missile').value,'Missile')
 const bad=structuredClone(health);bad.pages[0].stripMode='private'
 assert.equal(read(bad).type,'boost')
 assert.equal(layout.normalizeProfile({...n4,model:'MiraBox N4'},health).pages[0].stripMode,undefined)
})
test('uses detector priorities, holds real zero, clears when safe or disconnected',()=>{
 const v=stripObserver();v.enable(true)
 v.observe(raw(1,incoming));assert.equal(v.read().warning,'missile')
 v.observe(raw(2,{...incoming,health:.08}));assert.equal(v.read().warning,'eject')
 v.observe(raw(3,{health:.11}));assert.equal(v.read().warning,'eject')
 v.observe(raw(4,{health:.57,annunciators:{shld:'ANNUNCIATOR_STATE_MAJOR_ON'}}))
 assert.equal(v.read().warning,'shieldAlarm')
 v.observe(raw(5,{annunciators:{wpn:'ANNUNCIATOR_STATE_MINOR_ON'}}));assert.equal(v.read().warning,null)
 v.observe(raw(6,{...incoming,health:0}))
 assert.deepEqual(v.read(),{boost:64,hull:0,shield:73,warning:'mamba'})
 v.observe(null);assert.equal(v.read(),undefined)
 v.observe(raw(1,{flight:{state:{isLanded:false},instruments:{radarAltitude:10,altitude:330,verticalSpeedIndicator:-18}},...incoming}))
 assert.equal(v.read().warning,'pull')
})
test('only N4 Pro gets three optional readings and two local controls, never raw text',()=>{
 for(const model of layout.models){
  const state=layout.deckState(model,layout.defaultProfile(model),0,{strip:numbers})
  assert.equal(!!state.strip,model.id==='n4pro')
  assert.equal(!!snapshot(state,model).strip,model.id==='n4pro')
 }
 assert.equal(snapshot(make(),{...n4,model:'MiraBox N4'}).strip,undefined)
 assert.equal(snapshot(make(),{...n4,family:'streamdeck'}).strip,undefined)
 const s=make({v:1,nickname:'private',volume:101,hull:12.1,view:'constructor',shield:'63',warning:'<script>'})
 assert.deepEqual(s.strip,{v:1,group:0,volume:null,mode:'boost',boost:null,hull:null,view:null,shield:null,warning:null})
 const other=snapshot({...s,strip:{...s.strip,warning:'__proto__',hidden:'private',view:'toString',volume:true,mode:'private',boost:-2,shield:NaN,hull:148}},n4)
 assert.deepEqual(other.strip,s.strip)
 assert.ok(Object.isFrozen(other.strip));assert.doesNotMatch(JSON.stringify(other),unsafe)
 assert.deepEqual(layout.warnings,Object.keys(pic.warnings))
 assert.deepEqual(layout.dialViews,Object.keys(pic.views))
 for(const id of ['gear.toggle','voice.wake','view.turn','audio.turn']){
  const p=structuredClone(profile);p.pages[0].knobs[2][id.endsWith('.turn')?'turn':'press']=id
  const z=make({...numbers,warning:'missile'},'zh','rsi',p)
  for(const value of [z,snapshot({...z,strip:{...numbers,warning:'missile'}},n4)]){
   assert.equal(value.strip.boost,null)
   assert.deepEqual([value.strip.hull,value.strip.shield,value.strip.warning],[null,null,null])
   assert.doesNotMatch(img(value,2),/加力余量|船体|护盾|导弹来袭/)
  }
  assert.equal(z.strip.group,-1)
 }
})
test('all makers, languages, dynamic states and emergency labels produce bounded self-contained SVG',()=>{
 const all=new Set()
 for(const maker of brands.ids)for(const lang of ['zh','en']){
  const z=make(numbers,lang,maker)
  all.add(img(z,0))
  for(const [k,val] of Object.entries(pic.warnings)){
   const data=make({...numbers,warning:k},lang,maker)
   const svg=img(data,2)
   assert.ok(svg.includes(val[lang==='en'?1:0]));assert.doesNotMatch(svg,unsafe)
  }
  for(const name of Object.keys(pic.views)){
   const view=img(make({...numbers,view:name},lang,maker),1,true)
   assert.ok(view.includes(pic.views[name][lang==='en'?1:0]))
  }
  for(const a of dials.press)for(const b of dials.turn){
   const st=structuredClone(z);Object.assign(st.knobs[2],{turn:b,press:a,label:'<script>'})
   const c=img(st,2,true)
   assert.doesNotMatch(c,unsafe);assert.match(c,/width="176" height="112"/)
   assert.ok(encodeURIComponent(c).length<=12000)
  }
 }
 assert.equal(all.size,brands.ids.length*2)
})
test('server keeps paired data local, mute does not hide warnings; known values clear on disconnect',async t=>{
 const d=desk();t.after(()=>d.instance.close())
 d.instance.observe(raw());const result=await d.instance.run('pair')
 const c=clientFor(n4,result.state.port);t.after(()=>c.reset())
 assert.equal(await c.pair(result.invite.code),true)
 assert.equal(c.state.strip.hull,null)
 d.instance.observe(raw(2,incoming));d.state.alertVolume=0
 await c.refresh()
 assert.deepEqual(c.state.strip,{v:1,group:0,volume:0,view:'auto',mode:'boost',boost:64,hull:89,shield:73,warning:'missile'})
 assert.doesNotMatch(JSON.stringify(d.events),unsafe)
 d.setDisplay({link:'demo',units:['phone']});await c.refresh()
 assert.equal(c.state.strip.view,null);assert.equal(c.state.strip.hull,null);assert.equal(c.state.strip.boost,null)
 d.setDisplay({link:'connected',units:['phone']});d.state.phonePage='mining';d.instance.observe(null)
 await c.refresh()
 assert.equal(c.state.strip.view,'mining');assert.equal(c.state.strip.hull,null)
 const p=structuredClone(profile);p.pages[0].knobs[2].press='map.show'
 assert.equal((await d.instance.run('save',{id:n4.id,profile:p})).ok,true)
 d.instance.observe(raw(3,incoming));await c.refresh()
 assert.equal(c.state.strip.warning,null);assert.equal(c.state.strip.shield,null)
 d.instance.observe(null)
 assert.deepEqual(d.log,[])
})

test('auto-detected N4 Pro remembers the chosen readout after restart, without stored signals',async t=>{
 const connect=async d=>{
  const invite=await d.instance.run('pair')
  const c=clientFor(n4,invite.state.port)
  t.after(()=>{c.reset();return d.instance.close()})
  assert.ok(await c.pair(invite.invite.code))
  return c
 }
 const d=desk(),c=await connect(d)
 d.instance.observe(raw(1))
 assert.equal((await d.instance.run('save',{id:n4.id,profile:health})).ok,true)
 await c.refresh()
 assert.equal(c.state.strip.mode,'health')
 const disk=JSON.parse(fs.readFileSync(path.join(d.dir,'deck-layouts-v1.json')))
 assert.equal(disk.layouts[0].profile.pages[0].stripMode,'health')
 assert.doesNotMatch(JSON.stringify(disk),/"(?:volume|warning|shield|boost|hull)" *:|private/)
 c.reset();await d.instance.close()
 const other=desk({dir:d.dir}),after=await connect(other)
 assert.equal(after.state.strip.mode,'health')
 assert.equal(after.state.strip.hull,null)
 assert.equal(after.state.strip.shield,null)
 other.instance.observe(raw(2))
 await after.refresh();assert.match(img(after.state,2),/>89%/)
 assert.equal((await other.instance.run('page',{id:n4.id,page:1})).ok,true)
 await after.refresh();assert.equal(after.state.strip.mode,'boost')
})
test('geometry changes, legacy hosts and a stalled peer keep existing icon and title',async t=>{
 const {EventEmitter}=require('node:events')
 const log=[],client=new EventEmitter()
 Object.assign(client,{state:make(),paired:true,status:'connected',refresh:()=>true,reset:()=>{}})
 const c=new Controller({family:'streamdock',client:()=>client,send:p=>log.push(p),artwork:()=> 'stock'})
 t.after(()=>c.close())
 c.register('not-a-real-device',{name:'N4 Pro',size:{rows:2,columns:5}})
 for(const p of [{width:undefined},{width:176,height:'112'},{width:undefined,height:undefined,controller:undefined},
   {width:112,height:112},{width:'112',height:'112',controller:undefined}]){
  await c.event(packet(0,'willAppear',p))
  assert.match(latest(log,0),/width="176" height="112"/)
 }
 for(const p of [{width:64},{width:'176px',height:'112'},{width:0},{width:81,height:81},
   {width:250,height:1},{width:77,height:undefined},{width:-1},{height:0},{width:800,height:4800},{controller:'Encoder'}]){
  await c.event(packet(0,'willAppear',p))
  assert.equal(current(log,0),'stock')
 }
 await c.event(packet(0,'willAppear',{width:undefined}))
 await c.event(packet(0,'didReceiveSettings',{width:352,height:224}))
 assert.match(latest(log,0),/width="352" height="224"/)
 assert.ok(log.some(a=>a.event==='setTitle'&&a.payload.title===''))
 await c.event(packet(0,'titleParametersDidChange',{width:65,height:65}))
 assert.equal(current(log,0),'stock')
 assert.equal(log.at(-1).payload.title,'音量')
 await c.event(packet(0,'titleParametersDidChange',{}))
 assert.match(latest(log,0),/>70%/)
 const count=log.length
 for(let n=0;n<12;n++)client.emit('display')
 assert.equal(log.length,count)
 for(let n=0;n<10;n++){client.state=make({...numbers,volume:n+31});client.emit('display')}
 assert.ok(log.length-count<=1)
 await wait(170);assert.match(latest(log,0),/>40%/);assert.ok(log.length-count<=2)
 await wait(1530);assert.equal(current(log,0),'stock')
 client.emit('display');assert.match(latest(log,0),/>40%/)
 client.state=make({...numbers,volume:99});client.emit('display')
 await c.event(packet(0,'willDisappear'));const before=log.length
 await wait(180);assert.equal(log.length,before)
})
test('shipped N4 Pro plugin on simulated vendor socket and ephemeral receiver',async t=>{
 const WebSocket=require(path.join(folder,'plugin/ws/index.js'))
 const d=desk();t.after(()=>d.instance.close())
 const invite=await d.instance.run('pair'),port=invite.state.port
 assert.ok(port&&port!==42887)
 const sendHttp=http.request.bind(http)
 t.mock.method(http,'request',(o,...args)=>{
   if(o.port===42887){
    assert.equal(o.host,'127.0.0.1')
    assert.ok(o.path.startsWith('/v1/decks/'))
    return sendHttp({...o,port},...args)
   }
   return sendHttp(o,...args)
 })
 const vendor=new WebSocket.Server({host:'127.0.0.1',port:0})
 await once(vendor,'listening')
 t.after(()=>{for(const s of vendor.clients)s.terminate();vendor.close()})
 const awaitSocket=once(vendor,'connection'),log=[]
 const app=process.env.SL_N4_SOURCE==='1'?require('./plugin.cjs'):require(path.join(folder,'plugin/plugin.cjs'))
 const args=['-port',String(vendor.address().port),'-pluginUUID','fake-qa','-registerEvent','registerPlugin','-info',
  JSON.stringify({devices:[{id:'not-a-real-device',name:'N4 Pro',type:24,size:{rows:2,columns:5}}]})]
 const {ws,controller}=app.connect({family:'streamdock',args,WebSocket,artwork:app.artReader(path.join(folder,'keys'))})
 t.after(()=>{controller.close();ws.terminate()})
 const [socket]=await awaitSocket
 const send=p=>socket.send(JSON.stringify(p))
 socket.on('message',s=>log.push(JSON.parse(s)))
 await until(()=>log.length,'register')
 for(let i=0;i<4;i++)send(packet(i))
 send({...packet(0,'sendToPlugin'),payload:{type:'pair',profile:'auto',code:invite.invite.code}})
 await until(()=>[0,1,2,3].every(i=>latest(log,i)),'four slots')
 const ctl=controller.devices.get('not-a-real-device').client
 send({...packet(1,'sendToPlugin'),payload:{type:'stripMode',mode:'icons'}})
 await until(()=>!latest(log,1)&&current(log,1).startsWith('data:image/png'),'session fallback')
 assert.ok(log.some(e=>e.event==='sendToPropertyInspector'&&e.payload?.stripMode==='icons'))
 send({...packet(1,'sendToPlugin'),payload:{type:'stripMode',mode:'dynamic'}})
 await until(()=>[0,1,2,3].every(i=>latest(log,i)),'session restore')
 assert.deepEqual(d.log,[])
 assert.match(latest(log,0),/>61%/);assert.match(latest(log,1),/自动/)
 assert.equal((latest(log,2).match(/>—</g)||[]).length,1)
 assert.match(latest(log,2),/加力余量/)
 assert.match(latest(log,3),/01 \/ 05/)
 d.instance.observe(raw(1));d.update(sample());await ctl.refresh()
 await until(()=>latest(log,2).includes('64%'),'boost reserve')
 const count=log.filter(e=>e.event==='setImage'&&e.context!=='dial-2').length
 d.instance.observe(raw(2,incoming));d.update(sample());await ctl.refresh()
 await until(()=>latest(log,2).includes('导弹来袭'),'warning')
 assert.equal(log.filter(e=>e.event==='setImage'&&e.context!=='dial-2').length,count)
 for(const i of [0,1,2,3])send(packet(i,'touchTap',{tapPos:[22,42],hold:false}))
 send(packet(0,'dialRotate',{ticks:1,pressed:true}))
 send(packet(2,'dialDown'));send(packet(2,'dialUp'))
 await wait(120);assert.deepEqual(d.log,[])
 send(packet(0,'dialRotate',{ticks:1}))
 await until(()=>latest(log,0).includes('66%'),'confirmed change')
 await until(()=>latest(log,0).includes('font-size="81"'),'zoom feedback')
 assert.deepEqual(d.log,[['alertVolume',66]])
 d.instance.observe(raw(3));d.update(sample());await ctl.refresh()
 await until(()=>latest(log,2).includes('64%'),'restore boost reserve')
 const device=(await d.instance.run('read')).state.devices[0]
 assert.equal((await d.instance.run('save',{id:device.id,profile:health})).ok,true)
 d.instance.observe(raw(4));await ctl.refresh()
 await until(()=>latest(log,2).includes('73%')&&latest(log,2).includes('89%'),'optional hull and shield display')
 d.instance.observe(raw(5,incoming));await ctl.refresh()
 await until(()=>latest(log,2).includes('导弹来袭'),'warning over hull and shield')
 d.instance.observe(raw(6));await ctl.refresh()
 await until(()=>latest(log,2).includes('73%'),'restore hull and shield')
 await wait(90)
 send(packet(3,'dialRotate',{ticks:1}))
 await until(()=>latest(log,3).includes('舱门导航')&&latest(log,3).includes('02 / 05'),'group title')
 await until(()=>latest(log,3).includes('翻页')&&!latest(log,3).includes('舱门导航'),'title settled')
 assert.equal((await d.instance.run('read')).state.devices[0].page,1)
 assert.ok(!log.some(a=>a.event==='setFeedback'||a.event==='setSettings'||a.event==='setGlobalSettings'))
 assert.doesNotMatch(JSON.stringify(log),unsafe)
 assert.ok(!log.filter(a=>a.event==='sendToPropertyInspector').some(a=>Object.hasOwn(a.payload,'strip')))
 assert.equal((await d.instance.run('stop')).ok,true)
 await ctl.refresh();await until(()=>!latest(log,0)&&!latest(log,2),'strip cleared')
})

test('176 × 112 input, English and Chinese label containment in Chromium',async t=>{
 const {chromium}=require('../../star-big-title-0.3.0/node_modules/playwright-core')
 const chrome=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio']})
 t.after(()=>chrome.close())
 const page=await chrome.newPage()
 await page.setContent('<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><div></div>')
 const shapes=[]
 for(const lang of ['zh','en']){
  const add=(st,i,up=true)=>shapes.push(img(st,i,up))
  for(const maker of brands.ids){
   const data=make({...numbers,volume:100,hull:100,shield:100},lang,maker)
   for(let i=0;i<4;i++)add(data,i)
   add(make({...numbers,hull:100,shield:100},lang,maker,health),2)
   for(const boost of [0,1,99,100,null])add(make({...numbers,boost},lang,maker),2)
  }
  for(const k of Object.keys(pic.warnings))add(make({...numbers,warning:k},lang),2)
  for(const k of Object.keys(pic.views))add(make({...numbers,view:k},lang),1)
  for(const k of [null,0,1,99,100])add(make({...numbers,volume:k},lang),0)
  for(const press of dials.press)for(const turn of dials.turn){
   const data=make(numbers,lang)
   Object.assign(data.knobs[2],{turn,press})
   add(data,2)
   data.knobs[2].pressEnabled=false
   add(data,2)
  }
  for(let i=0;i<3;i++)add(make(numbers,lang,'rsi',profile,i),3)
 }
 const bad=await page.evaluate(async shapes=>{
  const bad=new Set(),root=document.querySelector('div')
  for(const svg of shapes){
   root.innerHTML=svg
   const labels=[...root.querySelectorAll('text')]
   const boxes=labels.map(el=>el.getBBox())
   for(let i=0;i<labels.length;i++){
    const r=boxes[i],s=labels[i].textContent
    if(r.x<5||r.y<2||r.x+r.width>375||r.y+r.height>240)bad.add(s+' bounds')
    for(let j=0;j<i;j++){
     const b=boxes[j]
     const dx=Math.min(b.x+b.width,r.x+r.width)-Math.max(b.x,r.x)
     const dy=Math.min(b.y+b.height,r.y+r.height)-Math.max(b.y,r.y)
     if(dx>0&&dy>8)bad.add(s+' overlaps '+labels[j].textContent+' '+Math.floor(dy))
    }
   }
  }
  return [...bad]
 },shapes)
 assert.deepEqual(bad,[])
})
