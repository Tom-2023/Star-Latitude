'use strict'
// Render the real QV renderer in a private fixture. Observe drawing calls there
// only, leaving no test counters, screen recording or probes in production.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const root=path.resolve(__dirname,'..'),dir=path.resolve(root,'MERIDIAN-1.2/app/src/renderer/v5')
const load=name=>fs.readFileSync(path.join(dir,name+'.js'),'utf8')
async function test(){
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-accelerated-2d-canvas']})
 const p=await b.newPage();p.on('pageerror',e=>console.error(e.message))
 try{
  await p.addScriptTag({content:load('strike-hulls')})
  const source=load('strike-scene')
   .replace('function marker(x,y,type,theta,col,scale=1){','function marker(x,y,type,theta,col,scale=1){window.ships.push(col);')
   .replace('return (i,u,s)=>{','window.isolatedRock=t=>{g.clearRect(0,0,730,410);station(350,204,142,t,-.28+.23*Math.sin(t*2),t,-1,0,false,false)};return (i,u,s)=>{')
  await p.addScriptTag({content:source})
  const proof=await p.evaluate(async()=>{
    const cv=document.createElement('canvas'),recog=SLRecognition.render
    SLRecognition.render=(...args)=>{window.ships.push(args[1]);recog(...args)}
    const logs=[]
    for(const small of [false,true]){
      const changes=[],render=SLStrikeDirector.director(cv,false,small,false,'heavy')
      let before=99
      for(let n=0;n<144;n++){
       window.ships=[]
       render(12,n/144,78.6+n/30)
       if(n>98&&ships.length)throw Error('remaining ship at '+n)
       if(ships.length>before)throw Error('ship returned unexpectedly at '+n)
       if(ships.length!==before)changes.push([n,ships.length])
       before=ships.length
      }
      if(changes[0][1]!==13||changes.at(-1)[1]!==0)throw Error(JSON.stringify(changes))
      logs.push({small,changes})
    }
    const probe=document.createElement('canvas');probe.width=365;probe.height=205
    const g=probe.getContext('2d',{willReadFrequently:true})
    function snap(i){
      isolatedRock(i*2*Math.PI/360)
      g.clearRect(0,0,365,205);g.drawImage(cv,0,0,365,205)
      return g.getImageData(0,0,365,205).data
    }
    let prev=snap(0),first=prev,changes=[],coverage=[]
    for(let i=1;i<=360;i++){
      const frame=snap(i);let diff=0,opaque=0
      for(let p=0;p<prev.length;p+=4){
        diff+=Math.abs(frame[p+3]-prev[p+3])+Math.abs(frame[p+1]-prev[p+1])
        if(frame[p+3]>180)opaque++
      }
      coverage.push(opaque);changes.push([i,diff]);prev=frame
    }
    const repeat=snap(0)
    const differed=first.reduce((a,v,i)=>a+(v!==repeat[i]),0),distance=first.reduce((a,v,i)=>a+Math.abs(v-repeat[i]),0)
    changes.sort((a,b)=>b[1]-a[1])
    return {logs,worst:changes[0],high:changes[18],ratio:changes[0][1]/changes[18][1],coverage:[Math.min(...coverage),Math.max(...coverage)],differed,distance}
  })
  assert.ok(proof.ratio<2.5,JSON.stringify(proof))
  assert.ok(proof.coverage[0]>9000)
  assert.ok(proof.distance<512,JSON.stringify(proof)) // ≤ 0.002 luma units/channel after resampling.
  console.log(JSON.stringify(proof))
  const dest=process.env.SL_MISSIONS_OUT||path.join(root,'out/qa1226');fs.mkdirSync(dest,{recursive:true})
  fs.writeFileSync(path.join(dest,'mission-motion-check.json'),JSON.stringify(proof,null,2))
 }finally{await b.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
