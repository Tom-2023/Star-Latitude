'use strict'
// node tools/test-tour.cjs [--browser] [--all-screens]
// An isolated browser only loads the local renderer with synthetic seat events.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const src=path.resolve(__dirname,'../MERIDIAN-1.2/app/src'),v=path.join(src,'renderer/v5/')
const get=k=>require(path.join(v,k))
const spec=get('command-tour-spec'),words=get('command-tour-lines'),tour=get('command-tour')
const freights=get('freight-grids'),{shipProfile}=require(path.join(src,'telemetry/ship-profile.cjs'))
global.DeckIndex=get('ship-layouts')
global.DeckSurface=get('deck-surface')
global.SLDeckPoints=get('deck-points')
global.SLDeckPlans=get('deck-reference')
global.SLArms=get('arms-core')
const expected={
 caterpillar:[111.5,39.5,576,2,2],
 polaris:[181,87,576,4,5],idrisp:[243,127,1374,9,8],idrism:[243,127,1326,9,7],
 ironclad:[117,50,2200,5,2],ironcladassault:[117,50,1440,5,3],
 '890jump':[210,80,388,6,2],reclaimer:[160,120,420,5,1]
}
const additional={
 "liberator":[119.0,67.0,400,3,1],
 "hammerhead":[120.0,72.0,64,3,6],
 "tiburon":[121.0,68.0,64,3,1],
 "perseus":[100.0,50.0,96,3,2],
 "carrack":[126.0,74.0,456,5,3],
 "carrackexpedition":[126.0,74.0,456,5,3],
 "galaxy":[110.0,60.0,64,2,0],
 "c2hercules":[94.0,70.0,696,2,0],
 "m2hercules":[94.0,70.0,522,2,0],
 "a2hercules":[94.0,70.0,216,2,0],
 "starlancertac":[90.0,60.0,96,2,2],
 "starlancermax":[90.0,60.0,224,3,0],
 "starfarer":[102.0,48.5,291,4,3],
 "starfarergemini":[102.0,48.5,291,4,3],
 "600iexplorer":[91.5,52.0,44,3,0],
 "600itouring":[91.5,52.0,20,3,0],
 "hullc":[91.2,36.1,4608,2,0],
 "constellationmkivphoenix":[62,26.6,80,2,2],
 "constellationmkivphoenixemerald":[62,26.6,80,2,2],
 "constellationmkivandromeda":[62,26.6,96,2,2],
 "constellationmkivaquila":[62,26.6,96,2,1],
 "constellationmkivtaurus":[69,28.6,174,2,1],
 "constellationmkivtauruswikelowarspecial":[69,28.6,174,2,1],
 "constellationmkvcentaurus":[82.5,47.5,240,3,0],
 "asgard":[48.0,38.0,180,2,1],
 "400i":[56.0,32.0,42,2,0]
}
for(const id of Object.keys(spec.hulls)){
 if(additional[id])expected[id]=additional[id]
}
const report={revision:spec.revision,ships:{},aliases:0,floors:0,modules:0,grids:0,lines:0}
function inside([x,y],poly){
 let b=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [u,v]=poly[i],[r,s]=poly[j]
  if((v>y)!==(s>y)&&x<(r-u)*(y-v)/(s-v)+u)b=!b
 }
 return b
}
function geometry(h){
 const [L,W,capacity,z,nt]=expected[h.id],envelope=h.parts.flat()
 assert.equal(h.length,L);assert.equal(h.beam,W);assert.equal(h.cargo,capacity)
 const range=n=>Math.max(...envelope.map(p=>p[n]))-Math.min(...envelope.map(p=>p[n]))
 assert.ok(Math.abs(range(0)-L)<1e-5&&Math.abs(range(1)-W)<1e-5,h.id+' plan distorted')
 assert.equal(h.decks.length,z);assert.equal(h.stations.filter(p=>p.kind==='turret').length,nt)
 let prev=-Infinity
 for(const d of h.decks){
  assert.ok(d.z>prev&&d.z<h.height);prev=d.z;report.floors++
  assert.ok(d.zh&&d.en&&d.hint?.length>=2,h.id+'/'+d.id)
  assert.equal(new Set(d.rooms.map(p=>p.id)).size,d.rooms.length)
  for(const [i,a] of d.rooms.entries()){
   const name=h.id+'/'+d.id+'/'+a.id
   assert.ok(a.l>0&&a.w>0&&a.en&&a.zh,name)
   assert.ok(h.parts.some(p=>inside([a.x,a.y],p)),name+' centre outside')
   const poly=spec.compartment(a)
   for(const [x,y] of poly){
    assert.ok(h.parts.some(p=>inside([x*.999+a.x*.001,y*.999+a.y*.001],p)),name+' outside')
   }
   for(const b of d.rooms.slice(i+1)){
    if(a.pin||b.pin)continue
    const dx=Math.min(a.x+a.l/2,b.x+b.l/2)-Math.max(a.x-a.l/2,b.x-b.l/2)
    const dy=Math.min(a.y+a.w/2,b.y+b.w/2)-Math.max(a.y-a.w/2,b.y-b.w/2)
    assert.ok(dx<=.2||dy<=.2,name+' overlaps '+b.id)
   }
   report.modules++
  }
 }
 for(const m of h.stations){
  const [top,bottom]=spec.heightPair(h,m.x)
  const pivot=spec.mountZ(h,m)
  assert.ok(pivot>=bottom&&pivot<=top,h.id+'/pivot/'+m.id)
 }
 const boxes=(freights[h.id]||freights[DeckIndex.byId.get(h.id)?.base]).rows
 const dims=(a,b)=>[a,b].sort((x,y)=>x-y).join('×')
 const grids=h.decks.flatMap(d=>d.rooms).flatMap(spec.grids)
 const cargo=boxes.reduce((n,[,x,y,z])=>n+x*y*z,0)
 assert.equal(cargo,capacity,h.id+' grid sum')
 assert.deepEqual(boxes.map(([,a,b])=>dims(a,b)).sort(),grids.map(([,,a,b])=>dims(a,b)).sort(),h.id+' grid footprints')
 report.grids+=grids.length
}
function plans(h){
 const m=DeckIndex.profile(DeckIndex.byId.get(h.id)),arm=SLArms.resolve(m)
 assert.equal(m.ship.capacity,h.cargo);assert.equal(m.ship.length,h.length)
 assert.equal(m.decks.length,h.decks.length)
 const codes=[]
 for(const i of m.decks.keys()){
  const d=DeckSurface.sheetFor(m,i)
  assert.ok(d.rooms.length&&d.outline?.length>3)
  assert.doesNotMatch(d.outline+d.surface+d.furniture+d.geometry,/(?:undefined|NaN|Infinity)/)
  for(const q of d.rooms){
   if(q.arm)codes.push(q.arm)
   if(q.arm)assert.ok(arm.places.some(p=>p.code===q.arm),h.id+'/'+q.arm)
  }
 }
 if(h.id==='polaris')assert.deepEqual(codes.slice(0,3),['M1','M2','M3'])
 if(h.style==='idris'){
  assert.equal(codes.includes('M8'),h.id==='idrisp')
  assert.equal(h.stations.some(p=>p.id==='rail'),h.id==='idrism')
 }
 if(h.style==='ironclad'){
  const floor=h.decks.find(d=>d.id==='capt')
  const pod=floor.rooms.find(r=>r.id==='command'),link=floor.rooms.find(r=>r.id==='collar')
  assert.ok(pod.y>link.y&&Math.abs(link.x-pod.x)<pod.l*.24)
  assert.ok(!inside([pod.x,pod.y],h.outline))
  assert.equal(h.decks.find(d=>d.id==='hab').rooms.filter(r=>r.group==='heads').length,2)
 }
 return codes
}
function timeline(h){
 const a=tour.compile(h.id),u=tour.timeline(h.id)
 assert.ok(a&&u&&u.cues.length>10&&u.durationMs===a.durationMs)
 assert.ok(u.durationMs-u.cues.at(-1).endMs>=1000,h.id+' holds final line')
 assert.equal(u.cues[0].id,'welcome.captain');assert.equal(u.cues.at(-1).id,'common.end')
 assert.ok(a.body.faces.length>5)
 for(const f of a.body.faces)assert.ok(f.points.flat().every(x=>Number.isFinite(x)),h.id+' mesh')
 assert.equal(new Set(a.cues.map(q=>q.id)).size,a.cues.length)
 let at=0
 for(const q of a.cues){
  assert.ok(q.startMs>=at&&q.endMs>q.startMs&&q.until>=q.endMs);at=q.until
  assert.ok(q.zh&&q.en&&q.pause>=0&&Number.isFinite(q.x)&&Number.isFinite(q.y))
  if(!['hull','stack'].includes(q.target))assert.ok(q.targets.length>0,h.id+' / '+q.id)
  assert.ok(['weapons','stack','hull'].includes(q.deck)||q.layer>=0)
 }
 const ts=u.cues.map((q,i)=>({id:q.id,startMs:1000*i,endMs:1000*(i+1)}))
 for(const data of [ts,ts.slice().reverse(),Object.fromEntries(ts.map(q=>[q.id,q]))]){
  const b=tour.timeline(h.id,data)
  assert.deepEqual(b.cues.map(q=>q.startMs),ts.map(q=>q.startMs))
  assert.deepEqual(b.cues.map(q=>q.endMs),ts.map(q=>q.endMs))
 }
 report.lines+=u.cues.length
 return {cues:u.cues.length,durationMs:u.durationMs,faces:a.body.faces.length}
}
function core(){
 assert.deepEqual([...words.ships].sort(),Object.keys(expected).sort())
 for(const [className,cap] of [['RSI_Galaxy',64],['RSI_Galaxy_TEMP_Cargo',720],['RSI_Galaxy_TEMP_Medical',68]]){
  const c=tour.compile({className})
  if(!spec.hulls.galaxy)break
  assert.equal(c.hull.cargo,cap)
  const bay=c.cues.find(q=>q.id==='gal.module')
  assert.ok(bay.targets.length)
  const amount=c.hull.decks.flatMap(d=>d.rooms).flatMap(spec.grids).reduce((n,[,,a,b,c])=>n+a*b*c,0)
  assert.equal(amount,cap)
  assert.equal(spec.hulls.galaxy.cargo,64)
 }

 for(const k of [undefined,null,'','AEGS_Idris_K','AEGS_Idris','constructor','__proto__','unknown','RSI_Unknown_Test']){
  assert.equal(spec.resolve(k),null)
  assert.equal(tour.available(k),false)
  assert.equal(tour.timeline(k),null)
 }
 for(const [id,h] of Object.entries(spec.hulls)){
  assert.equal(spec.resolve(h.zh),h)
  assert.equal(spec.resolve({className:h.name}),h)
  geometry(h)
  report.ships[id]={...timeline(h),codes:plans(h)}
 }
 for(const [id,r] of DeckIndex.byId){
  const h=spec.hulls[id]||spec.hulls[r.base]
  if(!h)continue
  for(const value of [r,id,...r.aliases||[],...r.classes||[]]){
   assert.equal(spec.resolve(value)?.id,h.id,id+' alias '+value)
   report.aliases++
  }
  for(const className of r.classes||[]){
   const p=shipProfile({className})
   assert.equal(p.lengthM,h.length)
   const reference=h.id==='galaxy'&&/TEMP_Cargo$/i.test(className)?720:h.id==='galaxy'&&/TEMP_Medical$/i.test(className)?68:h.cargo
   if(!r.base||p.cargoScu!=null)assert.equal(p.cargoScu,reference)
  }
 }
 report.uniqueLines=new Set(words.ships.flatMap(id=>words.script(id).map(q=>q.en))).size
}

async function browserTests(){
 const {setup,ready,chromiumPath}=require('./test-tour-media.cjs')
 const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
 const browser=await chromium.launch({headless:true,executablePath:chromiumPath})
 try{
  const {page,errors}=await setup(browser)
  const receiver=await page.evaluate(()=>{
   const trial=(unit,body,role,device)=>{
    window.latitudeUnit=unit
    document.body.dataset.device=body
    const open=CommandTour.play({role,device,ship:'polaris',motion:false})
    if(open)CommandTour.stop('emergency')
    return open
   }
   const cases=[
    trial('desktop','mobile','pilot','desktop'),
    trial('desktop','mobile','captain'),
    trial('desktop','mobile','gunner'),
    trial('desktop','mobile','captain','phone'),
    trial('desktop','tablet','captain','desktop'),
    trial('phone','mobile','pilot','desktop'),
    trial('phone','desktop','captain','desktop'),
    trial(undefined,'mobile','captain','desktop')
   ]
   delete window.latitudeUnit
   delete document.body.dataset.device
   return cases
  })
  assert.deepEqual(receiver,[true,true,false,false,false,false,false,false])
  const policy=await page.evaluate(()=>{
   const requested=[undefined,'engineer','gunner','torpedo','none',null,''].map(role=>CommandTour.play({role,ship:'polaris'}))
   const blocked=[]
   for(const device of ['phone','tablet','mobile','iPhone','Android']){
    document.body.dataset.device=device
    blocked.push(CommandTour.play({ship:'polaris',role:'captain'}))
    delete document.body.dataset.device
    blocked.push(CommandTour.play({device,ship:'polaris',role:'captain'}))
    blocked.push(CommandTour.play({device,ship:'polaris',role:'pilot'}))
   }
   blocked.push(CommandTour.play({role:'captain',ship:'RSI_Unknown_Test'}))
   window.notices=[]
   const open=CommandTour.play({ship:{className:'RSI_Polaris'},role:'captain',device:'desktop',
    onCue:(q,i,ms)=>notices.push(q.id),onEnd:r=>notices.push(r)})
   const duplicate=CommandTour.play({role:'captain',ship:'idrisp'})
   const nope=CommandTour.seek(-12)
   const seek=CommandTour.state().phase==='opening'&&notices.length===0
   return {requested,blocked,open,duplicate,nope,seek,total:document.querySelectorAll('.sl-captain-tour').length}
  })
  assert.equal([...policy.requested,...policy.blocked].some(Boolean),false)
  assert.equal(policy.open,true);assert.equal(policy.duplicate,false);assert.equal(policy.nope,false)
  assert.equal(policy.total,1);assert.equal(policy.seek,true)
  await page.waitForFunction(()=>notices.length>0||!CommandTour.state().active,undefined,{timeout:7200})
  assert.deepEqual(await page.evaluate(()=>notices.slice(0,1)),['welcome.captain'],errors.join(' '))
  assert.equal(await page.evaluate(()=>CommandTour.seek(CommandTour.timeline('polaris').cues.find(c=>c.id==='pol.med').startMs+100)),true)
  await page.waitForFunction(()=>notices.includes('pol.med'))
  await page.locator('.sl-captain-skip').click()
  await page.waitForFunction(()=>!CommandTour.state().active)
  assert.deepEqual(await page.evaluate(()=>[notices[0],notices.at(-1),CommandTour.state().active]),['welcome.captain','dismissed',false])
  for(const id of words.ships){
   const captain=words.script(id),pilot=words.script(id,'pilot')
   assert.equal(pilot[0].id,'welcome.pilot')
   assert.equal(pilot.at(-1).id,'common.end.pilot')
   assert.ok(![pilot[0],pilot.at(-1)].some(x=>/Captain|舰长/.test(x.zh+x.en)))
   const masterOnly=['pol.capt','id.capt','ic.cabin','oj.title','prs.capt','gal.capt','ox.owner']
   const changed={'ic.look':'ic.driverLook','ic.living':'ic.driver','rc.capt':'rc.driver','ca.bunks':'ca.driver'}
   const original=captain.slice(1,-1).filter(c=>!masterOnly.includes(c.id))
   assert.deepEqual(pilot.slice(1,-1).map(c=>c.id),original.map(c=>changed[c.id]||c.id))
   for(const [i,base] of original.entries()){
    if (changed[base.id])continue
    if (['sfr.crew','oi.crew','oj.crew','oi.rec'].includes(base.id)){
     assert.equal(pilot[i+1].en,base.en)
     assert(base.id==='oi.rec'?pilot[i+1].target==='mess':['bunks','crew'].includes(pilot[i+1].target))
     assert(!pilot[i+1].context.includes('capt'))
    }else assert.deepEqual(pilot[i+1],base)
   }
   const proof=await page.evaluate(id=>{
    const t=CommandTour.timeline(id,{'welcome.pilot':{durationMs:3400}},'pilot')
    const start=CommandTour.play({ship:id,role:'pilot',device:'desktop'})
    const s=CommandTour.state(),title=document.querySelector('.sl-captain-tour')?.getAttribute('aria-label')
    const stop=CommandTour.stop('seat')
    return [start,stop,s.role,title,t.cues[0].endMs,t.cues[0].id,t.cues.at(-1).id]
   },id)
   assert.deepEqual(proof,[true,true,'pilot','驾驶员全舰导览',3400,'welcome.pilot','common.end.pilot'])
   await ready(page,id)
   const result=await page.evaluate(id=>{
    const v=CommandTour.play({role:'captain',ship:id,captions:false,onEnd:r=>notices.push(r)})
    const state=CommandTour.state()
    const stopped=CommandTour.stop('seat')
    return [v,state.ship,stopped,notices.at(-1),!!document.querySelector('.sl-captain-tour')]
   },id)
   assert.deepEqual(result,[true,id,true,'seat',false])
  }
  assert.equal(await page.evaluate(()=>CommandTour.play({ship:'ironclad',role:'captain'})),true)
  await page.waitForTimeout(280)
  await page.keyboard.press('Escape')
  await page.waitForFunction(()=>!CommandTour.state().active)
  assert.deepEqual(await page.evaluate(()=>{
   const r=CommandTour.play({ship:'ironclad',role:'pilot',maker:'drake'})
   const p=CommandTour.state()
   return [r,p.phase,p.maker,CommandTour.stop('emergency'),CommandTour.state().active,!!document.querySelector('.sl-captain-tour')]
  }),[true,'opening','DRAK',true,false,false])
  assert.equal(await page.evaluate(()=>CommandTour.state().active),false)
  assert.equal(await page.evaluate(()=>{
   const timeline=CommandTour.timeline('idrisp')
   return CommandTour.play({ship:'idrisp',role:'captain',startMs:timeline.durationMs-90,onEnd:r=>notices.push(r)})
  }),true)
  await page.waitForFunction(()=>notices.at(-1)==='ended')
  assert.equal(await page.locator('.sl-captain-tour').count(),0)
  for(const role of ['captain','pilot']){
   const receipt=await page.evaluate(async role=>{
    const calls=[],t=CommandTour.timeline('polaris',null,role),last=t.cues.at(-1)
    let resolve
    const done=new Promise(r=>resolve=r),start=performance.now()
    const go=CommandTour.play({ship:'polaris',role,motion:false,startMs:last.endMs-45,
     onCue:q=>calls.push(q.id),onEnd:r=>resolve([r,performance.now()-start])})
    if(!go)throw Error('Could not start ending check')
    const output=()=>document.querySelector('.sl-tour-main').toDataURL('image/png')
    await new Promise(r=>setTimeout(r,260))
    const a=output()
    await new Promise(r=>setTimeout(r,600))
    const stable=a===output()
    return {calls,stable,end:await done}
   },role)
   assert.deepEqual(receipt.calls,[role==='pilot'?'common.end.pilot':'common.end'])
   assert.equal(receipt.end[0],'ended')
   assert.ok(receipt.end[1]>=1000)
   assert.equal(receipt.stable,true)
  }
  report.policy={blocked:policy.blocked.length+policy.requested.length,skipped:true,escape:true,seatExit:true,ended:true}
  report.checks=[]
  let screens=[[1366,768],[1080,1920],[720,720]]
  if(process.argv.includes('--all-screens'))screens.push([3840,1600],[1024,768],[2560,1440],[384,854],[800,600],[1280,1024],[1440,900],[854,384])
  const labels=[]
  for(const [w,h] of screens){
   await page.setViewportSize({width:w,height:h})
   for(const id of words.ships){
    await ready(page,id)
    const row=await page.evaluate(({w,h})=>{
     const c=canvas.getContext('2d',{alpha:false})
     const warnings=[],times=[],logs=[]
     let count=0,span=0
     const native=c.fillText
     c.fillText=function(text,x,y,limit){
      if(!text||!String(text).trim()||c.globalAlpha<.09)return native.apply(c,arguments)
      const m=c.getTransform(),font=+c.font.match(/([\d.]+)px/)?.[1]
      if(![x,y,font,m.a,m.b,m.c,m.d,m.e,m.f].every(Number.isFinite))throw Error('non-finite label')
      if(!m.b&&!m.c){
       const width=Math.min(c.measureText(text).width,limit||1e6)
       const x0=x-(c.textAlign==='right'?width:c.textAlign==='center'?width*.5:0)
       const u=m.e+x0*m.a,v=m.f+y*m.d,b=m.d*font
       const item={text,x:u,y:v-b*.39,w:width*m.a,h:.78*b}
       if(u<-.5||u+item.w>canvas.width+.5||item.y<-.5||item.y+item.h>canvas.height+.5)
        warnings.push([span,'outside',text,Math.round(u),Math.round(v)])
       for(const obj of logs){
        const dx=Math.min(u+item.w,obj.x+obj.w)-Math.max(u,obj.x)
        const dy=Math.min(item.y+item.h,obj.y+obj.h)-Math.max(item.y,obj.y)
        if(dx>Math.min(item.w,obj.w)*.12&&dy>Math.min(item.h,obj.h)*.32)
         warnings.push([span,'intersection',text,obj.text,Math.round(dx),Math.round(dy)])
       }
       logs.push(item)
      }
      return native.apply(c,arguments)
     }
     const scale=Math.min(1,Math.sqrt(2359296/(w*h)))
     canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
     for(const q of scene.cues){
      span=q.id
      for(const en of [false,true])for(const captions of q===scene.cues[0]?[true,false]:[true]){
       logs.length=0
       const t=performance.now()
       const output=CommandTour.draw(canvas,scene,(q.startMs+q.endMs)/2,{logo:icon,en,captions})
       times.push(performance.now()-t)
       if(output.cue.id!==q.id||logs.length<5)throw Error('wrong or empty cue '+q.id)
       count++
      }
     }
     c.fillText=native
     return {id:scene.hull.id,screen:w+'x'+h,count,warnings:Array.from(new Set(warnings.map(q=>JSON.stringify(q)))).map(s=>JSON.parse(s))}
    },{w,h})
    if(row.warnings.length)labels.push(row)
    delete row.warnings
    report.checks.push(row)
   }
  }
  report.frames=report.checks.reduce((t,r)=>t+r.count,0)
  report.warnings=labels
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
async function main(){
 core()
 const browser=process.argv.includes('--browser')||process.argv.includes('--all-screens')
 if(browser)await browserTests()
 const dir=path.resolve(__dirname,'../out/qa1226')
 fs.mkdirSync(dir,{recursive:true})
 fs.writeFileSync(path.join(dir,'tour-'+(browser?'browser':'core')+'-test.json'),JSON.stringify(report,null,2)+'\n')
 console.log(report.revision,report.floors,'levels',report.modules,'rooms',report.grids,'grids',report.aliases,'aliases',report.lines,'cues',report.frames||0,'frames')
 if(browser&&report.warnings.length){
  console.log(report.warnings.length,'cases with label collisions',JSON.stringify(report.warnings[0]).slice(0,600))
  process.exitCode=1
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
