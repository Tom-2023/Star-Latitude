'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const tag=(process.argv[2]||'trial').replace(/[^\w-]/g,''),movie=process.argv.includes('--clip'),short=process.argv.includes('--one'),quick=process.argv.includes('--quick')
const out=path.resolve('out/qa1226/mission-fold-'+tag)
fs.mkdirSync(out,{recursive:true})
process.env.SL_LOCAL_SUITE='stories';process.env.SL_QA_CAPTURE=out;process.argv[2]='phone'
require('./check-stories.cjs')
require.cache[require.resolve('./check-stories.cjs')].exports=async({page,phone,host,flight,set,tap,wait,snap})=>{
 assert.ok(phone)
 const conf={boot:0,desktopPage:'auto',captainTour:false,pilotTour:false,language:'zh',qvTrigger:'contract',phoneBriefings:true}
 const m=flight(),log=[]
 m.context.power={main:true,engine:true,shield:true,weapon:true}
 const resize=async(w,h)=>{await page.setViewportSize({width:w,height:h});await wait(350)}
 await resize(902,800)
 host.send('display-prefs',conf)
 await set(m)
 await page.locator('#phone-orbits .sl-port-scene[data-mini]:not([inert])').waitFor({timeout:5500})
 await wait(680)
 await page.evaluate(()=>{
  window.visibleMovie=()=>window.SLMissionFilm?.current||window.StrikeBrief?.current
  const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText
  window.labels=null
  proto.fillText=function(str,x,y,max){
   if(window.labels&&this.canvas===visibleMovie()?.root.querySelector('canvas')){
    const q=this.getTransform(),px=this.measureText(str),w=Math.min(px.width,max||Infinity)
    const sx=this.textAlign==='center'?x-w/2:this.textAlign==='right'?x-w:x,top=y-(px.actualBoundingBoxAscent||0),bot=y+(px.actualBoundingBoxDescent||0)
    const a=q.transformPoint({x:sx,y:top}),b=q.transformPoint({x:sx+w,y:bot})
    window.labels.push({s:str,x:a.x,y:a.y,r:b.x,b:b.y,w:this.canvas.width,h:this.canvas.height,alpha:this.globalAlpha})
   }
   return draw.apply(this,arguments)
  }
 })
 const frames=async(id,w,h,k)=>{
  const file=id+'-'+w+'x'+h+'-'+k
  const data=await page.evaluate(({k,file,id})=>{
   const obj=visibleMovie(),r=obj.root
   window.labels=[]
   const times=id==='tsg'?[2600,34150,73000]:id==='orison'?[12500,43500,87000]:id==='nyx'?[3300,12020,39800]:[5500,obj.duration*.425,obj.duration*.86]
   obj.jump(times[k],true)
   const c=r.querySelector('canvas'),rect=el=>{if(el){const a=el.getBoundingClientRect();return [a.x,a.y,a.width,a.height].map(n=>+n.toFixed(1))}}
   const box=rect(r),canvas=rect(c),seen=window.labels.filter(n=>n.alpha>.5),bad=seen.filter(n=>n.x< -2||n.y< -2||n.r>n.w+2||n.b>n.h+2)
   const overflow=[...r.querySelectorAll('button,.sb-brief-meta div,.sb-head,.sb-foot,.sb-copy,.sb-desc,.sb-name,.sb-captions span,.sfm-time,.sb-abc,.sb-line')].filter(n=>n.clientWidth&&n.clientHeight&&(n.scrollWidth>n.clientWidth+2||n.scrollHeight>n.clientHeight+2)).map(n=>[n.className,n.textContent?.slice(0,28),n.clientWidth,n.scrollWidth,n.clientHeight,n.scrollHeight])
   window.labels=null
   return {file,box,canvas,duration:obj.duration,t:obj.time,seen:seen.length,bad,overflow,phase:r.dataset.flight}
  },{id,k,file})
  await wait(85)
  if(k===0||!quick)await snap(file)
  log.push(data)
  fs.writeFileSync(path.join(out,'fold.json'),JSON.stringify(log,null,2))
 }
 let briefSeq=0
 const start=async id=>{
  const title={tsg:'Seeking Tactical Strike Group',onyx:'Jorrit Dossier: Onyx Personnel Files',orison:'Siege of Orison',hathor:'研究需要关键资源'}[id]
  m.contract=title?{id:String(910+briefSeq),title,completed:0,total:2,briefSeq:++briefSeq,trackedMs:45100}:null
  await set(m);await wait(260);if(id==='nyx')host.send('brief',{key:id,full:true})
  await page.waitForFunction(()=>visibleMovie()?.time>115,null,{timeout:8800})
  const code=await page.evaluate(()=>visibleMovie()?.id||'tsg')
  assert.equal(code,id)
 }
 const keys=short?['tsg']:['tsg','orison','nyx','hathor','onyx']
 const sizes=[[902,800],[800,902],[426,999],[999,426]]
 if(process.argv.includes('--sweep')){
  const results=[]
  await start('tsg')
  for(const [w,h]of sizes){
   await resize(w,h)
   const row=await page.evaluate(({w,h})=>{
    const f=visibleMovie(),r=f.root,errors=[],cuts=window.StrikeBrief.beats,lines=window.SLBriefLines||[]
    const textNodes='.sb-head strong,.sb-brief-meta div,.sb-foot small,.sb-head button,.sb-copy .sb-desc,.sb-copy .sb-name,.sb-copy .sb-line,.sb-foot button,.sfm-rail span,.sb-track-below b,.sb-track-above small,.sb-captions span'
    const ink=r.querySelector('.sb-captions')
    let smallest=1000,events=0
    const inspect=(t,i,caption)=>{
     f.jump(t,true)
     const bar=ink.getBoundingClientRect()
     if(caption){
       if(!ink.textContent.includes(caption[3])||!ink.textContent.includes(caption[4]))errors.push([i,'caption'])
       smallest=Math.min(smallest,parseFloat(getComputedStyle(ink.lastElementChild).fontSize))
     }
     for(const n of r.querySelectorAll(textNodes)){
       if(!n.offsetWidth||!n.offsetHeight)continue
       const a=n.getBoundingClientRect()
       if(n.scrollHeight>n.clientHeight+2||n.scrollWidth>n.clientWidth+2||a.x< -1||a.y< -1||a.right>w+1||a.bottom>h+1)errors.push([i,n.textContent.slice(0,33),'overflows'])
       if(n.matches('.sb-captions span')&&caption&&n.textContent.trim()&&(a.top<bar.top-1||a.bottom>bar.bottom+1))errors.push([i,n.textContent.slice(0,33),'caption bounds'])
     }
     events++
    }
    for(let i=0;i<cuts.length-1;i++)inspect((cuts[i]+cuts[i+1])/2,'chapter-'+i)
    for(let i=0;i<lines.length;i++)inspect((lines[i][0]+lines[i][1])/2,i,lines[i])
    return {w,h,lines:lines.length,chapters:cuts.length-1,events,smallest,errors}
   },{w,h})
   results.push(row)
   console.log(w,h,row.lines,row.events,row.errors.length,row.smallest)
  }
  fs.writeFileSync(path.join(out,'qv-sweep.json'),JSON.stringify(results,null,2))
  assert.ok(results.every(r=>r.lines>10&&r.errors.length===0));return
 }
 if(!movie){
  for(const id of keys){
   await resize(...sizes[0]);await start(id)
   for(const [w,h] of sizes){
    await resize(w,h)
    for(let k=0;k<3;k++)await frames(id,w,h,k)
   }
   await page.evaluate(()=>{SLMissionFilm.clear();StrikeBrief.clear()});await wait(390)
  }
  console.log(tag,log.length,'poses',log.filter(z=>z.bad.length).length,'out of range',log.filter(z=>z.overflow.length).length,'overflow')
 }else{
  await require('./record-display.cjs')(page,'mission-fold-inner-'+tag,async()=>{
   await wait(810)
   for(const id of keys){
    await start(id);await wait(id==='tsg'?5150:3870)
    await page.evaluate(()=>visibleMovie().root.querySelector('[data-cmd="close"]').click())
    await page.waitForFunction(()=>!visibleMovie(),null,{timeout:4600})
    await wait(560)
   }
  })
 }
}
require('./test-live-display.cjs')
