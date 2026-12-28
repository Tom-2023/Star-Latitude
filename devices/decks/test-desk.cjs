'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {setTimeout:wait}=require('node:timers/promises')
const {create,packages}=require('../../star-big-title-0.3.0/src/deck-desk.cjs')
const {createDeckControl}=require('../../MERIDIAN-1.2/app/src/deck-control.cjs')
const {DeckClient}=require('./client.cjs')
const {identify}=require('./devices.cjs')
const {defaultProfile}=require('../../star-big-title-0.3.0/src/deck-model.js')
const sample=(key='gear')=>({
 timestamp:Date.now(),flags:{hasVehicle:true},ship:{className:'DRAK_Ironclad'},
 context:{motion:'SEATED',game:'IN_GAME',menuOpen:false,role:'PILOT',gear:'DEPLOYED',door:'CLOSED',doorLock:'UNLOCKED'},
 control:{keys:[key],token:'1-2-3'},flight:{ifcs:{coupled:true}}
})
const n4=identify('streamdock','anonymous-sample',{type:24,name:'MiraBox N4 Pro',size:{columns:5,rows:2}}).device
const alternate=identify('streamdeck','anonymous-other',{type:1,name:'Mini'}).device
function clientFor(device,port){
 assert(port>0&&port!==42887)
 const request=async(route,body,token)=>{
  const res=await fetch('http://127.0.0.1:'+port+'/v1/decks/'+route,{
   method:'POST',headers:{'Content-Type':'application/json','X-SL-Deck':'1',...token?{Authorization:'Bearer '+token}:{}},
   body:JSON.stringify(body)
  })
  return {status:res.status,data:await res.json()}
 }
 return new DeckClient(device,{request})
}
function desk(options={}){
 const {mock,dir=fs.mkdtempSync(path.join(process.env.TEMP||__dirname,'sl-deck-'))}=options
 const log=[],events=[],state={ui:'zh',alertVolume:61,desktopPage:'auto',phonePage:'auto'}
 const enabled=options.enabled||(()=>true)
 let model=sample(),active=false,display={right:true,units:[],link:'connected'}
 const win={isDestroyed:()=>false,webContents:{isDestroyed:()=>false,send:(name,item)=>{events.push(item);mock?.(item)}}}
 const panels={deck:createDeckControl({read:()=>active?model:null,manual:(...args)=>{log.push(args);return 'OK'}}),read:()=>display}
 if(options.extra)panels.deck={...panels.deck,...options.extra}
 const instance=create({dir,port:0,enabled,win,panels:()=>panels,read:()=>state,
  change:(k,v)=>{log.push([k,v]);state[k]=v;return true},receive:on=>{active=on},
  folder:options.folder||path.join(__dirname,'dist'),openFolder:p=>{log.push(['folder',p]);return ''}})
 return {win,dir,instance,events,log,state,online:()=>active,update:t=>model=t,setDisplay:x=>display=x}
}
async function pair(d,device=n4){
 const join=await d.instance.run('pair')
 assert.equal(join.ok,true)
 const client=clientFor(device,join.state.port)
 assert.equal(await client.pair(join.invite.code),true)
 assert.equal(await client.refresh(),true)
 return client
}
const press=(c,index)=>c.input({control:'key',phase:'press',index})
const dial=(c,index,step)=>c.input({control:'dial',phase:'turn',index,step})
const clean=s=>!JSON.stringify(s).match(/anonymous-sample|1-2-3|authorization|token|credential|passphrase|pairCode|nickname|sessionId/i)
if(require.main===module){
test('XL explicit key binding rechecks permissions and rejects stale dashboard or unconfirmed responses',async t=>{
 const delivered=[],enabled=Object.create(null)
 const extra={availableExtras:()=>({enabled,active:{'ship.open':true}}),pressExtraResult:async id=>{
  delivered.push(id)
  return id==='medical.open'?{ok:false,reason:'NO_DISPLAY'}:{ok:true}
 }}
 const d=desk({extra});t.after(()=>d.instance.close())
 const xl=identify('streamdeck','desktop-xl-test',{type:2,name:'Stream Deck XL',size:{columns:8,rows:4}}).device
 const c=await pair(d,xl);t.after(()=>c.reset())
 assert.equal(c.state.keys.length,32)
 assert.equal(c.state.keys[13].enabled,false)
 assert.equal(await press(c,13),false)
 Object.assign(enabled,{'ship.open':true,'medical.open':true,'tool.wipe':true})
 await c.refresh()
 assert.equal(c.state.keys[13].enabled,true)
 assert.equal(c.state.keys[13].active,true)
 enabled['ship.open']=false
 assert.equal(await press(c,13),false)
 assert.deepEqual(delivered,[])
 enabled['ship.open']=true
 await c.refresh()
 assert.equal(await press(c,13),true)
 await wait(95)
 assert.equal(await press(c,15),false)
 assert.deepEqual(delivered,['ship.open','medical.open'])
 const manual=defaultProfile(xl)
 manual.pages[0].keys[5]='tool.wipe'
 manual.pages[0].keys[24]='tool.wipe'
 manual.pages[0].keys[31]='tool.wipe'
 assert.equal((await d.instance.run('save',{id:xl.id,profile:manual})).ok,true)
 await c.refresh()
 assert.equal(c.state.keys[5].action,'tool.wipe')
 assert.equal(c.state.keys[24].action,'page.prev')
 assert.equal(c.state.keys[31].action,'page.next')
 await wait(105)
 assert.equal(await press(c,5),true)
 assert.deepEqual(delivered,['ship.open','medical.open','tool.wipe'])
 await wait(100)
 assert.equal(await press(c,31),true)
 assert.equal(c.state.page,1)
 await wait(100)
 assert.equal(await press(c,24),true)
 assert.equal(c.state.page,0)
 assert.deepEqual(d.log,[])
})

test('controller is closed by default and does not open a listener on read, startup or a denied request',async t=>{
 let allow=false
 const d=desk({enabled:()=>allow})
 t.after(()=>d.instance.close())
 assert.equal((await d.instance.run('pair')).reason,'denied')
 allow=true
 assert.equal((await d.instance.run('read')).state.running,false)
 assert.equal((await d.instance.run('trigger',{id:n4.id,action:'gear.toggle'})).ok,false)
 assert.deepEqual(d.log,[]);assert.equal(d.online(),false)
})
test('transient authorization and fresh physical presses, voice, volume and display routing',async t=>{
 const d=desk();t.after(()=>d.instance.close())
 const client=await pair(d)
 t.after(()=>client.reset())
 assert.equal(d.online(),true)
 assert.equal(client.state.keys[0].enabled,false)
 assert.equal(client.state.keys[1].enabled,true)
 assert.equal(client.state.keys[1].active,true)
 assert.equal(client.state.maker,'drak')
 assert.equal(await press(client,1),true);assert.deepEqual(d.log,[['gear','1-2-3','deck']])
 assert.equal(await press(client,0),false)
 d.win.slVoiceWake=()=>{d.log.push(['voice'])}
 await wait(91);await client.refresh();assert.equal(await press(client,0),true)
 assert.deepEqual(d.log.at(-1),['voice'])
 await wait(91);assert.equal(await dial(client,0,-1),true)
 assert.deepEqual(d.log.at(-1),['alertVolume',56])
 await wait(91);assert.equal(await dial(client,1,1),true)
 assert.deepEqual(d.log.at(-1),['desktopPage','cruise'])
 d.setDisplay({right:false,units:['phone'],link:'connected'})
 await wait(91);assert.equal(await dial(client,1,-1),true)
 assert.deepEqual(d.log.at(-1),['phonePage','salvage'])
 await wait(91);assert.equal(await dial(client,3,1),true)
 assert.equal(client.state.page,1);assert.equal(d.log.length,5)
 assert.equal((await d.instance.run('page',{id:n4.id,page:0})).state.devices[0].page,0)
 assert.equal((await d.instance.run('revoke',{id:n4.id})).ok,true)
 await wait(10);assert.equal(d.online(),false)
 assert.equal((await d.instance.run('read')).state.running,false)
 assert(clean(d.events))
})
test('in-game commands require a sole pilot, a fresh frame and an exact supported operation',async()=>{
 let frame=sample(),log=[]
 const core=createDeckControl({read:()=>frame,manual:(...args)=>{log.push(args);return 'OK'}})
 const checks=[null,{source:'demo'},{source:'replay'},{timestamp:Date.now()-1052},{timestamp:Date.now()+200},{context:{...frame.context,menuOpen:true}},{context:{...frame.context,role:'TURRET'}},{control:{keys:['gear'],token:'malformed'}},{flags:{hasVehicle:false}}]
 for(const extra of checks){
  frame=extra===null?null:{...sample(),...extra}
  assert.equal(await core.press('gear.toggle'),false)
  assert.equal(core.state().enabled['gear.toggle'],undefined)
 }
 frame=sample('doortoggle')
 assert.equal(await core.press('door.open'),false)
 assert.equal(await core.press('power'),false)
 assert.equal(await core.press('constructor'),false)
 assert.equal(log.length,0)
 for (const [action,key] of Object.entries({'gear.toggle':'gear','coupled.toggle':'coupled','lock.toggle':'lock','door.open':'dooropen','door.close':'doorclose','atc.request':'atc','vtol.toggle':'vtol','lights.toggle':'lights'})){
  frame=sample(key)
  assert.equal(await core.press(action),true)
  assert.deepEqual(log.at(-1),[key,'1-2-3','deck'])
 }
})
test('layout is preserved locally without a credential and does not grant a session after restart',async t=>{
 const d=desk(),c=await pair(d)
 t.after(()=>c.reset())
 const original=defaultProfile(n4)
 original.pages[0].keys[4]='lights.toggle'
 original.pages[0].keys[3]='internal.unsafe'
 original.extras='private-token'
 const edit=await d.instance.run('save',{id:n4.id,profile:original})
 assert.equal(edit.state.devices[0].profile.pages[0].keys[4],'lights.toggle')
 assert.equal(edit.state.devices[0].profile.pages[0].keys[3],'none')
 const saved=JSON.parse(fs.readFileSync(path.join(d.dir,'deck-layouts-v1.json')))
 assert(clean(saved))
 await d.instance.close()
 const other=desk({dir:d.dir});t.after(()=>other.instance.close())
 assert.equal((await other.instance.run('read')).state.devices.length,0)
 const restored=await pair(other);t.after(()=>restored.reset())
 assert.equal(restored.state.keys[4].action,'lights.toggle')
 const client2=await pair(other,alternate)
 t.after(()=>client2.reset())
 const state=(await other.instance.run('read')).state
 assert.equal(state.devices.length,2)
 assert.equal((await other.instance.run('revoke',{id:n4.id})).ok,true)
 assert.equal(other.online(),true)
 assert.equal(await restored.refresh(),false)
 const last=await other.instance.run('stop')
 assert.equal(last.state.running,false)
 assert.equal(other.online(),false)
})
test('corrupted files remain intact and a missing installer is never opened',async t=>{
 const d=desk({folder:'missing-qa-folder'});t.after(()=>d.instance.close())
 const file=path.join(d.dir,'deck-layouts-v1.json')
 fs.writeFileSync(file,'broken file')
 const other=desk({dir:d.dir});t.after(()=>other.instance.close())
 const c=await pair(other);t.after(()=>c.reset())
 assert.equal((await other.instance.run('save',{id:n4.id,profile:defaultProfile(n4)})).reason,'storage')
 assert.equal(fs.readFileSync(file,'utf8'),'broken file')
 assert.equal((await d.instance.run('plugins')).reason,'missing')
 assert.equal(packages.length,2)
 assert.deepEqual(d.log,[])
})
}
module.exports={desk,clientFor,n4,alternate,sample,press,dial}
