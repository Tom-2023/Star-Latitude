'use strict'
/* Instrument a private copy in a headless browser. Nothing injected into production. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const root=path.resolve(__dirname,'..'),dest=process.env.SL_MISSIONS_OUT||path.join(root,'out/qa1226'),v=path.join(root,'MERIDIAN-1.2/app/src/renderer/v5')
const read=f=>fs.readFileSync(path.join(v,f),'utf8')
async function run(){
 fs.mkdirSync(dest,{recursive:true})
 const data=[],issues=[]
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 const page=await browser.newPage()
 page.on('pageerror',e=>issues.push(e.message))
 const scene=read('mission-film-orison.js')
   .replace('const skin=tour.body.faces.map','window.trueHull=ship.id;const skin=tour.body.faces.map')
   .replace('hold(a,25)','if(g.globalAlpha>.3)window.medRows.push([index,where,a[0]/W,a[1]/H]);hold(a,25)')
   .replace('const {center,nose}=craftAt(tr.xy,tr.heading,size,engine)','$&\n   window.checkFlight(key,track,u,center,nose,tr.i,g.globalAlpha,W,H)')
   .replace('alpha(a,()=>unitIcon(pos,heading,false,size,seed,ink))','if(a>.43)window.red++;$&')
   .replace('unitIcon(a,theta,true,size,i*.65,ink)','if(g.globalAlpha>.42)window.green++;$&')
 try{
  for(const [width,height] of [[844,390],[390,844],[512,512],[960,540]]){
   await page.setViewportSize({width,height})
   await page.goto('about:blank')
   await page.setContent('<style>body{margin:0}</style>')
   await page.addStyleTag({content:read('mission-film.css')})
   await page.addScriptTag({content:read('mission-film.js')})
   for(const file of ['command-tour-spec.js','command-tour-lines.js','command-tour.js'])await page.addScriptTag({content:read(file)})
   await page.addScriptTag({content:scene})
   const report=await page.evaluate(()=>{
    window.medRows=[];window.trueHull=null
    const moves=[],counts=[],windows=[[12.55,14.54],[17.26,18.35],[37.11,42.13],[61.08,66.19]]
    let now
    window.green=0;window.red=0
    window.checkFlight=(key,pts,u,center,nose,i,alpha,W,H)=>{
      const [x,y]=pts[i],dx=pts[i+1][0]-x,dy=pts[i+1][1]-y
      const [X,Y]=center,Vx=nose[0]-X,Vy=nose[1]-Y
      const v=Math.max(0,Math.min(1,((X-x)*dx+(Y-y)*dy)/(dx*dx+dy*dy)))
      const gap=Math.hypot(X-x-dx*v,Y-y-dy*v)
      const angle=Math.abs(Math.atan2(dx*Vy-dy*Vx,dx*Vx+dy*Vy))*180/Math.PI
      const heading=Math.atan2(Vy,Vx)
      moves.push({time:now,key,gap,angle,u,heading,x:X,y:Y,W,H})
    }
    const F=window.SLMissionFilm.mount(document.body,{id:'orison',paused:true,clean:true})
    const samples=[]
    for(const [a,b] of windows){
     const start=moves.length
     for(let i=0;i<=Math.floor((b-a)*30);i++){
       now=a+i/30
       F.jump(now*1000,true)
     }
     const m=moves.slice(start)
     let maxStep=0,maxTurn=0,worstTime=0,turnTime=0,minEdge=1e5
     for(let j=0;j<m.length;j++){
       const {x,y,W,H}=m[j]
       minEdge=Math.min(minEdge,x,W-x,y,H-y)
       if(!j)continue
       const jump=Math.hypot(x-m[j-1].x,y-m[j-1].y)
       const dh=m[j].heading-m[j-1].heading
       const turn=Math.abs(Math.atan2(Math.sin(dh),Math.cos(dh)))*180/Math.PI
       if(jump>maxStep){maxStep=jump;worstTime=m[j].time}
       if(turn>maxTurn){maxTurn=turn;turnTime=m[j].time}
     }
     samples.push({a,b,key:m[0]?.key,n:m.length,expected:Math.floor((b-a)*30)+1,from:m[0]?.u,to:m.at(-1)?.u,gap:Math.max(...m.map(k=>k.gap)),angle:Math.max(...m.map(k=>k.angle)),minEdge,maxStep,worstTime,maxTurn,turnTime})
    }
    for(const time of [8.2,17.8,18.7,19.7,20.4,21.1,22.2,24.36,26.65,28,29.08,31.1,32.1,34.3,39.5,42.5,45.6,48.6,50.4,52.3,54.31,55.9,57.2,63.8,65.8,67.5,68.9,70.35,73.7,76,80.7,84.5]){
      window.green=window.red=0
      F.jump(time*1000,true)
      counts.push([time,window.green,window.red])
    }
    window.medRows=[]
    for(const t of [26.49,31.35,43.09,54.86,67.94,70.53])F.jump(t*1000,true)
    F.close()
    return {samples,counts,med:window.medRows,hull:window.trueHull}
   })
   data.push({width,height,...report})
   console.log(width+'×'+height,report.samples.map(k=>[k.key,k.n,Math.round(k.minEdge),+k.maxStep.toFixed(2),+k.worstTime.toFixed(2),+k.maxTurn.toFixed(2),+k.turnTime.toFixed(2)]))
   if(width===960)console.log('squad>4',report.counts.filter(a=>a[1]>4),'densities',report.counts.map(a=>a[2]))
  }
 }finally{await browser.close()}
 fs.writeFileSync(path.join(dest,'mission-flight-check.json'),JSON.stringify(data,null,1))
 assert.deepEqual(issues,[])
 for(const report of data){
   assert.equal(report.hull,'ironclad')
   assert.deepEqual(report.med.map(k=>k[0]),[1,2,3,4,5,6])
   for(const [id,tag,x,y] of report.med)assert(x>.035&&x<.965&&y>.09&&y<.855,report.width+' px medical '+id+' clipped '+[x,y])
   assert(report.counts.every(q=>q[1]===0||q[1]===4))
   const expected=['inspiration','solanki','hart','admin']
   for(const m of report.samples){
    assert.equal(m.key,expected.shift())
    assert(m.n>=m.expected-1,m.key+' missing frames '+m.n+'/'+m.expected)
    assert(m.from<.01&&m.to>.99)
    assert(m.gap<.001&&m.angle<.001)
    assert(m.minEdge>40&&m.maxTurn<10&&m.maxStep<28)
   }
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})