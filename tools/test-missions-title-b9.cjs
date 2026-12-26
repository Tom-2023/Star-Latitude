'use strict'
// Real title overlay and console preview with inert display bridges.
// Run from tree root with node tools/test-missions-title-b9.cjs.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {previewLocation}=require('../star-big-title-0.3.0/src/title-preview.cjs')
const src=path.join(__dirname,'../star-big-title-0.3.0/src')
const out=path.resolve(__dirname,'../out/qa1226')
const file=n=>path.join(out,'mission-title-b9-live-'+n)
fs.mkdirSync(out,{recursive:true})
const rows=[
 ['Seraphim Station','赤天使空间站','stanton','Crusader'],
 ['Orison','奥里森','stanton','Crusader'],
 ['Shubin Extraction Center TZV-635','舒宾开采中心 TZV-635','stanton','microTech'],
 ['Area18','十八区','stanton','ArcCorp'],
 ['August Dunlow Spaceport','奥古斯特·邓洛太空港','stanton','Orison'],
 ['Grim HEX','六角湾','stanton','Yela'],
 ['Levski','列夫斯基','nyx','Delamar'],
 ['New Babbage','新巴贝奇','stanton','microTech'],
 ['Pyro Gateway','派罗星门站','stanton','Pyro Gateway']
]
const titleCases=Object.fromEntries(rows.map((row,i)=>{
 const entry={label:row[1]}
 for(const language of ['both','zh','en']){
   const data=previewLocation(row,language,Date.UTC(2026,11,26,4))
   if(i===1)Object.assign(data,{maker:'Origin Jumpworks',slogan:''})
   if(i===3)Object.assign(data,{maker:'Drake Interplanetary',slogan:''})
   if(i===5)Object.assign(data,{maker:'Aegis Dynamics',slogan:''})
   if(i===6)Object.assign(data,{maker:'Anvil Aerospace',slogan:''})
   entry[language]=data
 }
 return [row[0],entry]
}))
const assert=require('node:assert/strict')
const {duty}=require('./test-replay-ui.cjs')
const {build}=require('../star-big-title-0.3.0/node_modules/esbuild')
const cards=Object.values(titleCases)
const target=s=>pathToFileURL(path.join(src,s)).href
const settings={mode:'both',titleWidth:85,detailScale:100,titleX:50,titleY:50,titleStyle:'cinematic',titleTiming:'short',titleSide:'left',motionB:'new',sound:false,volume:0,hold_cinematic:3}
const errors=[]
function watch(p){
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 p.on('requestfailed',r=>{if(r.url().includes('logo-'))errors.push(r.url())})
 p.setDefaultTimeout(6530)
}
async function overlay(b){
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 watch(p)
 await p.addInitScript(()=>{
   window.titles={silent:true,onAppearance:f=>window.appearanceTest=f,onVolume(){},onPreview(){},onZoomTime(){},onClear:f=>window.clearTest=f,listen:f=>window.cardTest=f,ready(){}}
 })
 await p.goto(target('overlay.html'))
 await p.evaluate(()=>document.fonts.ready)
 const failures=[],matrix=[]
 const dims=[[1920,1080],[1280,720],[1366,768],[1024,768],[2160,1440],[3440,1440],[3840,2160],[1080,1920]]
 for(const [width,height] of process.argv.includes('--quick')?dims.slice(0,1):dims){
   await p.setViewportSize({width,height})
   const results=await p.evaluate(({cards,settings,width,height})=>{
     const el=document.querySelector('#titles')
     const resize=(data,opts)=>{
       el.hidden=false;el.classList.remove('entering')
       el.querySelector('.location-main').textContent=data.title
       el.querySelector('.location-sub').textContent=data.subtitle
       TitleFace.apply(el,data,opts)
       return LatitudeLayout.place(el,opts,width,height)
     }
     const check=(data,opts,dim)=>{
       const problems=[],q=s=>el.querySelector(s)
       const box=t=>t.getBoundingClientRect(),slots=box(el)
       if(dim.x<-.1||dim.x+dim.w>width+.1||dim.y<-.1||dim.y+dim.h>height+.1)problems.push('viewport')
       const collides=(l,r)=>Math.min(l.right,r.right)-Math.max(l.left,r.left)>1&&Math.min(l.bottom,r.bottom)-Math.max(l.top,r.top)>1
       const body=['.title-meta','.title-stamp','.location-main','.location-sub','.title-intel']
       if(q('.title-clock').parentElement===el)body.push('.title-clock')
       const test=list=>{
        for(let i=0;i<list.length;i++){
          const a=box(list[i])
          if(!a.width)continue
          let l=a.left,r=a.right
          if(list[i].matches('.location-main,.location-sub')){
            const font=getComputedStyle(list[i]),g=window.glyphs||=document.createElement('canvas').getContext('2d')
            g.font=font.fontWeight+' '+font.fontSize+' '+font.fontFamily
            const chars=Array.from(list[i].textContent)
            const last=g.measureText(chars.at(-1))
            if(opts.titleSide==='left')l-=g.measureText(chars[0]).actualBoundingBoxLeft
            else r-=last.width-last.actualBoundingBoxRight+(parseFloat(font.letterSpacing)||0)
          }
          if(r>slots.right+2||l<slots.left-2||a.bottom>slots.bottom+2||a.top<slots.top-2)problems.push('outside '+list[i].className)
          for(let j=0;j<i;j++)if(collides(a,box(list[j])))problems.push(list[i].className+' over '+list[j].className)
        }
       }
       test(body.map(q));test([...q('.title-meta').children]);test([...q('.title-intel').children])
       const m=el.hasAttribute('data-compact-b')
       if(m&&q('.title-clock').parentElement!==q('.title-meta'))problems.push('clock location')
       if(m&&dim.w>width*.444+1)problems.push('short width')
       const d=LatitudeLayout.place(el,opts,width,height)
       for(const key of ['x','y','w','h'])if(Math.abs(dim[key]-d[key])>.55)problems.push('unstable '+key)
       return problems
     }
     const all=[]
     for(let i=0;i<cards.length;i++){
       for(const mode of ['both','zh','en'])for(const titleSide of ['left','right'])for(const detailScale of [100,50,160]){
         const opts={...settings,mode,titleSide,detailScale},data=cards[i][mode]
         const dim=resize(data,opts)
         const problems=check(data,opts,dim)
         all.push({width,height,i,mode,titleSide,detailScale,problems})
       }
     }
     return all
   },{cards,settings,width,height})
   matrix.push(...results);failures.push(...results.filter(r=>r.problems.length))
 }
 await p.setViewportSize({width:1920,height:1080})
 for(const i of [0,1,0,3])for(const titleSide of ['left','right']){
   const live=await p.evaluate(async ({data,opts})=>{
     window.clearTest()
     window.appearanceTest(opts)
     await window.cardTest(data)
     await Promise.all([...document.images].map(img=>img.decode()))
     const el=document.querySelector('#titles')
     const read=()=>['.location-main','.location-sub','.title-clock','.intel-name','.intel-row .maker-logo','.title-stamp .maker-logo'].map(s=>{
       const t=el.querySelector(s)
       return t?[s,+parseFloat(getComputedStyle(t).fontSize).toFixed(1),t.offsetWidth,t.offsetHeight]:null
     })
     const running=document.getAnimations()
     for(const it of running){it.pause();it.currentTime=1640}
     return {m:read(),short:el.hasAttribute('data-compact-b'),logos:el.querySelectorAll('.maker-logo').length}
   },{data:cards[i].both,opts:{...settings,titleSide}})
   if(i===0&&titleSide==='left'){
     console.log('Seraphim',live.m)
     assert.deepEqual(live.m.slice(0,3).map(x=>x[1]),[76.5,22,10.8])
     assert.equal(live.m[5][2],73)
     assert.ok(live.m[3][1]>18)
   }
   assert.equal(live.short,i!==0)
   assert.ok(live.logos>0)
   await p.screenshot({path:file('overlay-'+i+'-'+titleSide+'.png')})
 }
 const others=await p.evaluate(({settings,card})=>{
   const list=[]
   for(const titleStyle of ['original','engineering','military','cinematic','engineering','original']){
     window.appearanceTest({...settings,titleStyle})
     const el=document.querySelector('#titles')
     list.push([titleStyle,el.hasAttribute('data-compact-b'),el.querySelector('.title-clock').parentElement.className])
   }
   return list
 },{settings,card:cards[1].both})
 for(const [name,isTiny] of others)assert.equal(isTiny,name==='cinematic')
 fs.writeFileSync(file('layout.json'),JSON.stringify({tested:matrix.length,failures,errors},null,2))
 console.log('production matrix',matrix.length,failures.length,failures.slice(0,2))
 await p.close()
 return failures
}
async function desk(b){
 const p=await b.newPage({viewport:{width:1550,height:902}})
 watch(p)
 const {outputFiles:[{text}]}=await build({entryPoints:[path.join(src,'settings/view.js')],bundle:true,format:'esm',write:false,minify:true,target:'chrome140'})
 await p.route('**/settings/bundle.js',r=>r.fulfill({contentType:'text/javascript',body:text}))
 await p.addInitScript(duty)
 await p.exposeFunction('reviewHost',()=>null)
 await p.goto(target('settings/index.html'))
 await p.locator('#sl-reveal').waitFor({state:'attached'})
 await p.evaluate(()=>document.fonts.ready)
 await p.keyboard.press('Escape')
 await p.evaluate(({cards,settings})=>{
    const set=window.settings
    window.b9cards=cards;window.which=0
    window.latitude.titlePreview=async()=>window.b9cards[window.which].both
    set.change('titleStyle','cinematic')
    set.change('titleX',50);set.change('titleY',50)
    document.querySelector('[data-page="titles"]').click()
 },{cards,settings})
 await p.locator('#sampleTitle').waitFor()
 for(const i of [0,1,2,0]){
    await p.evaluate(i=>{window.which=i;document.querySelector('#replayPreview').click()},i)
    await p.waitForFunction(t=>document.querySelector('#primary').textContent===t,cards[i].both.title)
    await p.waitForTimeout(1350)
    const got=await p.evaluate(()=>{
      const el=document.querySelector('#sampleTitle')
      const r=el.getBoundingClientRect(),s=document.querySelector('#sample').getBoundingClientRect()
      return {short:el.hasAttribute('data-compact-b'),ok:r.left>=s.left-.1&&r.right<=s.right+.1&&r.top>=s.top-.1&&r.bottom<=s.bottom+.1,
       logo:[...el.querySelectorAll('img')].every(x=>x.complete&&x.naturalWidth>0)}
    })
    assert.deepEqual(got,{short:i===1,ok:true,logo:true})
    await p.locator('#sample').screenshot({path:file('sample-'+i+'.png')})
 }
 await p.close()
 console.log('settings & SVG ok')
}
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--allow-file-access-from-files','--mute-audio']})
 try{
  const failures=await overlay(browser)
  await desk(browser)
  assert.equal(failures.length,0)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
