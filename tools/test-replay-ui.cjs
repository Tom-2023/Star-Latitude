'use strict'
// Real settings source bundled in memory. Browser route is isolated from the installed app.
// Trace-only actions stand in for native dialogs, clipboard and the host. No shell changes.
const {launch,fixture,out}=require('./test-replay-platform.cjs')
const {build}=require('../star-big-title-0.3.0/node_modules/esbuild')
const {create}=require('../star-big-title-0.3.0/src/replay-desk.cjs')
const {pathToFileURL}=require('node:url')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const ui=path.resolve('star-big-title-0.3.0/src/settings')
const duty=()=>{ // browser fixture
 let next
 const data={phase:'idle',error:'',version:'0.5.0',ui:'zh',titleX:20,titleY:64,titleWidth:85,detailScale:100,mode:'both',
  sound:false,volume:50,titleStyle:'engineering',titleTiming:'short',titleSide:'left',desktopPage:'auto',accepted:true,first:false,
  display:{w:1920,h:1080,dpr:1},pixelShift:true,boot:-1,language:'zh',custom:[],hasContact:true,theme:'orbit',glassTone:'mist'}
 window.settings={state:async()=>({...data}),listen:f=>next=f,change:(k,v)=>{if(k==='language')data.ui=v;data[k]=v;next({...data})},previewSound(){},adjustVolume(){},licenses:async()=>''}
 const msg={version:data.version,history:[],head:'0000000',current:'1111111',source:'same',read:[],events:[],state:'no-release',enabled:true}
 window.latitude={replay:(a,v)=>window.reviewHost(a,v),accountHistory:async()=>({state:'ready',sessions:[]}),clearAccountHistory:async()=>true,
  outputs:async()=>({devices:2,paired:true,phone:true,desktop:true,live:true,link:'connected'}),panels:async()=>true,showConnect(){},
  onUpdate(){},onUpdateReopen(){},updateState:async()=>msg,ready:async()=>true,updateSeen:async()=>true,external:async()=>true,
  updatePolicy:async()=>msg,updateCheck:async()=>msg}
}
async function main(){
 const {outputFiles:[{text}]}=await build({entryPoints:[path.join(ui,'view.js')],bundle:true,format:'esm',write:false,legalComments:'inline',minify:true,target:'chrome140'})
 const b=await launch(),dir=fs.mkdtempSync(path.join(out,'replay-ui-'))
 const model=fixture(),commands=[],errors=[],checks=[]
 let watches=0,bypass=false
 const desk=create({app:{isPackaged:false},enabled:()=>true,zh:()=>true,panels:()=>({replayWatch(){watches++}}),dir})
 const p=await b.newPage({viewport:{width:1280,height:820},deviceScaleFactor:1})
 const timer=setInterval(()=>{
  if(!desk.tracks.started())return
  model.timestamp=Date.now();model.flight.heading=(model.flight.heading+1)%360
  desk.tracks.frame(model,3)
 },110)
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,240))})
 p.setDefaultTimeout(5000)
 try{
  await p.exposeFunction('reviewHost',async(a,v)=>{
   if(a!=='read')commands.push([a,v])
   if(['latest','open','folder','copy'].includes(a))return await desk.run('read')
   if(a==='route'||a==='rotate'||a==='test'){bypass=true;return null}
   return await desk.run(a,v)
  })
  await p.addInitScript(duty)
  await p.route('**/settings/bundle.js',route=>route.fulfill({contentType:'text/javascript',body:text}))
  await p.goto(pathToFileURL(path.join(ui,'index.html')).href)
  const card=p.locator('#sl-rec')
  await card.waitFor({state:'visible'})
  const tap=key=>p.locator('#sl-rec [data-cmd='+key+']').click()
  const arm=unit=>p.locator('#sl-rec [data-unit='+unit+']').click()
  async function skin(skin,tone){
   await p.evaluate(([k,v])=>{settings.change('theme',k);settings.change('glassTone',v)},[skin,tone])
  }
  async function check(w,h,lang,theme,tone,expanded){
   await p.setViewportSize({width:w,height:h})
   await p.waitForTimeout(110)
   const details=await card.evaluate(box=>{
    const fence=box.getBoundingClientRect(),btn=box.querySelector('[data-cmd=record]'),s=getComputedStyle(btn)
    const bad=[...box.querySelectorAll('button,select,strong,small')].filter(e=>e.offsetWidth).flatMap(e=>{
     const r=e.getBoundingClientRect()
     if(r.left<fence.left-1||r.right>fence.right+1||r.bottom>fence.bottom+1||r.top<fence.top-1||e.scrollWidth-e.clientWidth>2)return [[e.innerText.slice(0,48),r.x,r.y,e.scrollWidth,e.clientWidth]]
     return []
    })
    return {bad,h:Math.round(fence.height),w:Math.round(fence.width),text:btn.innerText,color:s.color,bg:s.backgroundColor}
   })
   assert.deepEqual(details.bad,[],JSON.stringify([w,lang,theme,tone,details.bad]))
   assert.equal(details.text.includes('开始'),lang==='zh')
   checks.push({w,h,lang,theme,tone,expanded,...details})
  }
  const delay=t=>p.waitForTimeout(t)
  const snap=async tag=>{await delay(340);await p.screenshot({path:path.join(out,'replay-ui-'+tag+'.png')})}
  await delay(1140)
  if(process.env.SL_SNAPS)await snap('initial')
  await tap('play')
  for(const mode of ['phone','desktop','both']){
   await arm(mode)
   await tap('record')
   await p.locator('#sl-rec[data-active=true]').waitFor()
   await delay(380)
   assert.equal(desk.tracks.read().seen,{phone:1,desktop:2,both:3}[mode])
   assert.ok(await p.locator('#sl-rec [data-unit="phone"]').isDisabled())
   if(mode==='both'&&process.env.SL_SNAPS){await delay(800);await snap('running')}
   await tap('record')
   await p.locator('#sl-rec[data-active=false]').waitFor()
   await tap('play')
  }
  assert.ok(commands.some(c=>c[0]==='open'))
  assert.ok(commands.some(c=>c[0]==='latest'))
  assert.equal(watches,6)
  for(const lang of ['zh','en']){
   await p.evaluate(l=>{settings.change('language',l);window.dispatchEvent(new Event('focus'))},lang)
   await delay(200)
   for(const [theme,tone]of [['orbit','mist'],['glass','mist'],['glass','graphite'],['glass','planet'],['briefing','mist']]){
    await skin(theme,tone)
    await delay(400)
    for(const [w,h]of [[1280,820],[960,620],[860,575]]){
     await check(w,h,lang,theme,tone,false)
     await tap('options')
     await check(w,h,lang,theme,tone,true)
     if(process.env.SL_SNAPS&&lang==='zh'&&w===1280){
      await card.evaluate(e=>e.scrollIntoView({block:'center'}))
      await snap(theme+'-'+tone)
     }
     await tap('options')
    }
   }
  }
  assert.equal(bypass,false)
  assert.deepEqual(errors,[])
  fs.writeFileSync(path.join(out,'replay-ui-checks.json'),JSON.stringify({commands,checks},null,2))
  console.log('PASS main control card',checks.length,'layouts,',watches,'watch changes,',commands.length,'actions')
 }finally{clearInterval(timer);await desk.close();await b.close()}
}
module.exports={duty}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
