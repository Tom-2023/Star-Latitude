'use strict'
const path=require('node:path'), fs=require('node:fs'),assert=require('node:assert/strict')
module.exports=async function({page,phone,flight,set,tap,snap,visible,wait}){
 const remote=!!process.env.SL_REMOTE_DESKTOP,label=(remote?'remote':phone?'phone':'desktop')+'-'+(process.env.SL_QA_LANGUAGE||'zh')
 const sizes=[[902,800],[800,902],[999,426],[426,999],[560,535],[540,640],[861,364],[364,861],[320,568],[360,640],[375,812],[390,844],[412,915],[430,932],[344,882],[568,320],[640,360],[736,414],[812,375],[844,390],[882,344],[915,412],[1024,600],[1024,768],[768,1024],[800,1280],[1194,834],[1120,890],[896,828],[720,720],[512,512],[449,469],[700,630],[630,700],[1536,864],[1280,720],[1920,1080],[2560,1080],[3440,1440],[1440,900],[1366,768],[2160,1350],[1080,1920],[900,1440],[1920,540],[1440,2160]]
 if(!phone)await page.evaluate(language=>window.StarDisplay.apply({language,boot:0}),process.env.SL_QA_LANGUAGE||'zh')
 const m=flight();m.flags.landed=m.context.landed=false;m.context.gear='RETRACTED';m.context.power={main:true,engine:true,shield:true,weapon:true};m.flight.speedMps=850
 const rows=[],issues=[],out=process.env.SL_QA_CAPTURE
 m.quantum={state:'TRAVELING',dest:'microTech',etaSeconds:13,remainingM:1200000,travelProgress:.966,leg:{seconds:278,progress:.966,kmps:101666.7,spentPct:14}}
 Object.assign(m.location.map,{origin:'Crusader',destination:'New Babbage',progress:.966})
 if(!remote&&phone)await page.evaluate(()=>window.Cockpit?.prefs?.({desktopPage:'auto'}))
 await set(m)
 await visible('#phone-progress').waitFor({timeout:5300})
 await wait(1050); assert.equal(await page.evaluate(()=>!!window.StarDisplay?.en),process.env.SL_QA_LANGUAGE==='en')
 const target=await visible('#phone-destination').getAttribute('title')
 if(process.env.SL_QA_LANGUAGE==='en')assert.equal(target,'microTech');else assert.match(target,/微科星/)
 for(const mode of ['time','distance']){
 if(mode==='distance'){await tap('#phone-qswitch');await wait(240)}
 for(const [width,height] of sizes){
 await page.setViewportSize({width,height});await wait(138)
 const d=await page.evaluate(async()=>{
 await document.fonts.ready
 const diag=[],box={}
 const panel=document.querySelector('#phone-quantum').getBoundingClientRect()
 for(const s of ['#phone-quantum .qt-top','#phone-destination','#phone-qtitle','#phone-qenglish','#phone-qvalue','#phone-qunit','#phone-qsecondary','#phone-qswitch','#phone-quantum .sl-cabin','#phone-progress','#phone-observed']){
 const el=document.querySelector(s),r=el?.getBoundingClientRect()
 if(!el||!r?.width||!r?.height||getComputedStyle(el).visibility==='hidden'){
 if(!/qenglish|qt-top|sl-cabin/.test(s))diag.push(['hidden',s]); continue}
 const key=s.split(' ').pop().replace('#phone-','')
 box[key]={x:r.left,y:r.top,w:r.width,h:r.height,f:parseFloat(getComputedStyle(el).fontSize),text:el.textContent.slice(0,48)}
 if(key==='qtitle'){
  const range=document.createRange();range.selectNodeContents(el)
  const glyphs=range.getBoundingClientRect()
  if(glyphs.width<1||glyphs.right>r.right+1||glyphs.left<r.left-1)diag.push(['glyphs',key,Math.round(glyphs.width),Math.round(r.width)])
 }
 const delta=Math.max(panel.x-r.x,panel.y-r.y,r.right-panel.right,r.bottom-panel.bottom,r.right-innerWidth,r.bottom-innerHeight)
 if(delta>2)diag.push(['outside',key,Math.round(delta)])
 if(el.scrollWidth-el.clientWidth>2 && !/destination|qt-top/.test(s)&& el.clientWidth>0)diag.push(['width',key,el.scrollWidth-el.clientWidth])
 }
 const nodes=Object.entries(box)
 for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
 const [k,a]=nodes[i],[l,b]=nodes[j];if(k==='progress'&&l==='observed')continue; if(k==='.qt-top'&&['observed','destination'].includes(l))continue
 const x=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),y=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)
 if(x>1&&y>1)diag.push(['overlap',k,l,Math.round(x),Math.round(y)])
 }
 return {diag,box}
 })
 const english=process.env.SL_QA_LANGUAGE==='en'
 assert.equal(d.box.qtitle?.text,mode==='time'?(english?'Quantum exit in':'距量子结束还剩'):(english?'Distance to arrival':'距目的地还剩'),label+' '+mode+' '+width+'×'+height)
 rows.push({width,height,mode,...d});if(d.diag.length)issues.push([width,height,mode,d.diag])
 if(out&&mode==='distance'&&[568,1024,1366].includes(width))await page.screenshot({path:path.join(out,'qt-'+label+'-distance-'+width+'x'+height+'.png')})
 if(out&&mode==='time'&&([861,364,720,344,1024,320].includes(width)||d.diag.length&&issues.length<3))await page.screenshot({path:path.join(out,'qt-'+label+'-'+width+'x'+height+'.png')})
 }}
 if(out)fs.writeFileSync(path.join(out,'qt-matrix-'+label+'.json'),JSON.stringify(rows))
 console.log(label,rows.length,'frames',issues.length,'fail',JSON.stringify(issues.slice(0,3)));assert.equal(issues.length,0)
}