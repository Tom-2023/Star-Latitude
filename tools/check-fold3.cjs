'use strict'
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const ships=require('../MERIDIAN-1.2/app/src/telemetry/ship-catalog.cjs')
const out=process.env.SL_QA_CAPTURE
module.exports=async ({page,phone,flight,set,wait,tap,visible,snap,host})=>{
 const p=process.env.SL_FOLD_R||'after',m=flight()
 const lang=process.env.SL_QA_LANGUAGE||'zh'
 const choose=async phonePage=>{host.send('display-prefs',{phonePage,boot:0,language:lang,phoneBriefings:false});await wait(320)}
 const resize=async (width,height)=>{await page.setViewportSize({width,height});await wait(520)}
 Object.assign(m.flags,{landed:false});Object.assign(m.context,{landed:false,gear:'RETRACTED',power:{main:true,engine:true,weapon:true,shield:true}})
 Object.assign(m.resources,{qf:44});Object.assign(m.defense,{hull:80,shield:0,faces:[0,0,0,0]})
 const craft=name=>{const row=ships.find(s=>s.name===name);assert(row,name);m.ship={...row,nameEn:row.name,makerKey:row.code}}
 const jump=(n=.292)=>{
 m.quantum={state:'TRAVELING',dest:'microTech',etaSeconds:273,remainingM:5221020000,travelProgress:n,leg:{seconds:117,progress:n,kmps:195,spentPct:2.3,projectedPct:9}}
 Object.assign(m.location.map,{system:'stanton',origin:'Crusader',destination:'microTech',progress:n})
 }
 craft('Clipper');jump()
 await resize(902,800);await set(m);await visible('#phone-progress').waitFor({timeout:6200});await wait(430)
 const snapshot=async name=>{await snap('fold3-'+p+'-'+name)}
 const detail=async tag=>{
   const row=await page.evaluate(()=>{
    const el=[...document.querySelectorAll('.cockpit')].find(e=>e.offsetWidth>0)
    const data=n=>{
     const a=n.getBoundingClientRect(),c=getComputedStyle(n)
     return [n.id||n.className?.baseVal||n.className||n.localName,...[a.x,a.y,a.width,a.height].map(Math.round),c.fontSize,n.getAttribute('style')?.slice(0,120)||'',n.children.length?'':n.textContent?.slice(0,28)]
    }
    return {root:document.documentElement.outerHTML.slice(0,370),body:document.body.outerHTML.slice(0,400),layout:el.outerHTML.slice(0,430),fields:[el,...el.querySelectorAll('*')].filter(n=>n.offsetWidth&&n.offsetHeight).map(data)}
   })
   fs.writeFileSync(path.join(out,'fold3-'+p+'-'+tag+'.json'),JSON.stringify(row,null,2))
 }
 if(p!=='before')assert.equal(await visible('#phone-ship').innerText(),lang==='en'?'Clipper':'快帆 / Clipper')
 await snapshot('land');await detail('land')
 await resize(800,902);await snapshot('portrait');await detail('portrait')
 await tap('#phone-qswitch');await wait(220);await snapshot('distance');await tap('#phone-qswitch')
 await resize(426,999);await snapshot('outer')
 await resize(999,426);await snapshot('cover-land')
 const cruise=()=>{m.quantum={state:'IDLE'};m.location.map={system:'stanton',body:'Crusader',place:'Orison'}
 Object.assign(m.flight,{speedMps:253,radarAltitude:1376,altitude:1513})}
 await resize(902,800);cruise()
 await set(m);await wait(810);await snapshot('cruise');await detail('cruise')
 await choose('combat');await snapshot('combat');await detail('combat')
 await choose('cargo');await snapshot('cargo');await detail('cargo')
 await choose('auto');await tap('.switch-nav [data-view=power]');await wait(250);await snapshot('power');await tap('.switch-nav [data-view=nav]')
 await choose('auto')
 if(process.env.SL_FOLD_VIDEO){
  jump();await set(m);await wait(480)
  await require('./record-display.cjs')(page,'fold3-'+p+'-drake',async()=>{
   for(let j=0;j<=15;j++){
    const n=.292+.003*j;jump(n);m.quantum.etaSeconds=273-Math.floor(j/3);m.quantum.remainingM-=j*22200000
    if(j===8)await tap('#phone-qswitch')
    await set(m)
   }
   await tap('#phone-qswitch');await wait(1050)
   cruise();await set(m);await wait(2930)
   await choose('combat');await wait(2470)
   await choose('auto');await wait(1200)
  })
 }
 if(process.env.SL_FOLD_GALLERY){
  await require('./fold-gallery.cjs')({page,m,craft,choose,cruise,jump,set,wait,out,lang})
  return
 }
 if(!process.env.SL_FOLD_ALL)return
 const results=[]
 const check=async(kind,ship)=>{
  const row=await page.evaluate(()=>{
   const root=document.getElementById('phone-dashboard'),out={}
   for(const name of ['logo','ship','speed','altitude','qvalue','qunit','qswitch','qsecondary','qtitle','qenglish','progress','observed','destination','qt-fuel','orbits','strip','bearing','gear']){
    const n=root.querySelector('#phone-'+name)
    if(!n?.offsetHeight)continue
    const b=n.getBoundingClientRect()
    out[name]=[b.x,b.y,b.right,b.bottom,n.scrollWidth-n.clientWidth,parseFloat(getComputedStyle(n).fontSize)].map(Math.round)
   }
   return {w:innerWidth,h:innerHeight,maker:root.dataset.maker,page:root.dataset.page,boxes:out}
  })
  const b=row.boxes,fail=[]
  for(const [k,[x,y,r,d,extra]]of Object.entries(b)){
   if(k!=='destination'&&extra>3)fail.push([k,'text',extra])
   if(y< -1||x< -1||r>row.w+1||d>row.h+1)fail.push([k,'bounds'])
  }
  for(const [k,l]of [['qtitle','qvalue'],['qtitle','qenglish'],['qenglish','qvalue'],['qsecondary','qswitch'],['qvalue','qunit'],['qunit','qswitch'],['qvalue','qswitch'],['logo','ship'],['destination','qt-fuel'],['speed','altitude']]){
   const x=b[k],y=b[l]
   if(x&&y&&Math.min(x[2],y[2])-Math.max(x[0],y[0])>2&&Math.min(x[3],y[3])-Math.max(x[1],y[1])>2)fail.push([k,l])
  }
  if(!b.orbits||b.orbits[3]-b.orbits[1]<150)fail.push(['map'])
  if(kind==='cruise'?!b.speed:!b.qvalue)fail.push(['wrong-panel'])
  if(fail.length&&results.filter(x=>x.fail.length).length<4)await snapshot('check-'+kind+'-'+row.maker+'-'+row.w)
  results.push({...row,ship,kind,fail})
 }
 const seen=new Set()
 for(const row of ships){
  if(seen.has(row.code))continue
  seen.add(row.code)
  craft(row.code==='drak'?'Clipper':row.name)
  for(const [w,h]of [[902,800],[800,902]]){
   await page.setViewportSize({width:w,height:h})
   jump(.998);m.quantum.etaSeconds=73;m.quantum.remainingM=1251220000;await set(m)
   await check('time',row.name)
   await page.locator('#phone-qswitch:visible').evaluate(n=>n.click());await wait(90);await check('distance',row.name)
   await page.locator('#phone-qswitch:visible').evaluate(n=>n.click())
   cruise();await set(m);await check('cruise',row.name)
   if([ 'orig','rsi','gama','cnou','anvl','aegs','misc'].includes(row.code)&&w===902)await snapshot(row.code+'-cruise')
  }
 }
 fs.writeFileSync(path.join(out,'fold3-'+p+'-matrix.json'),JSON.stringify(results))
 const bad=results.filter(r=>r.fail.length)
 console.log('Fold',lang,results.length,bad.length,bad.slice(0,4).map(q=>[q.ship,q.kind,q.fail]))
 assert.equal(bad.length,0)
}
