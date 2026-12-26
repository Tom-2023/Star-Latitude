'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
module.exports=async({page,phone,host,flight,set,wait,tap,visible})=>{
 const lang=process.env.SL_QA_LANGUAGE||'zh',round=process.env.SL_CREW_ROUND||'r2'
 const prefix=(process.env.SL_REMOTE_DESKTOP?'remote':phone?'phone':'monitor')+'-'+lang
 const out=path.resolve(process.env.SL_QA_CAPTURE,'crew-fold-'+round)
 fs.mkdirSync(out,{recursive:true})
 const summary=[]
 const ships=[
 ['rsi','RSI','Polaris','北极星','RSI_Polaris','Roberts Space Industries'],
 ['orig','Origin','600i Explorer','600i 探索','ORIG_600i','Origin Jumpworks'],
 ['drak','Drake','Ironclad','铁甲','DRAK_Ironclad','Drake Interplanetary'],
 ['aegs','Aegis','Idris-M','伊德里斯-M','AEGS_Idris_M','Aegis Dynamics'],
 ['rsi','RSI','Perseus','英仙座','RSI_Perseus','Roberts Space Industries'],
 ['orig','Origin','600i Touring','600i 旅行','ORIG_600i_Touring','Origin Jumpworks']
 ]
 const setSeat=async (n,j)=>{
  const [makerKey,maker,nameEn,nameZh,className,manufacturer]=ships[n]
  const m=flight()
  m.ship={name:maker+' '+nameEn,nameEn,nameZh,className,makerKey,manufacturer}
  m.flags.landed=false
  m.control={keys:[],token:'local-test'}
  Object.assign(m.context,{role:'CREW',op:'COMBAT',seatName:j==='engineer'?'Engineering Console':'Torpedo Operator',turret:false,landed:false,gear:'RETRACTED',power:{main:true,engine:true,shield:true,weapon:true},lamps:{cool:'NOMINAL',radr:'NOMINAL',qdrv:'NOMINAL'}})
  Object.assign(m.defense,{hull:86,shield:72,faces:[98,62,78,50]})
  await set(m)
  await visible('.sl-crew-console[data-seat='+j+']').waitFor({timeout:5500})
  await wait(400)
  return m
 }
 const capture=async (n,job,w,h,tag='',save=true)=>{
  if(w!==page.viewportSize().width||h!==page.viewportSize().height){
   await page.setViewportSize({width:w,height:h})
   await wait(234)
  }
  await page.evaluate(()=>document.fonts.ready)
  const id=prefix+'-'+ships[n][4]+'-'+job+'-'+w+'x'+h+tag
  const result=await page.evaluate(expectOrigin=>{
   const root=document.querySelector('.sl-crew-console:not([hidden])')
   const rect=e=>e.getBoundingClientRect(),check=e=>e?.offsetWidth&&e.checkVisibility()
   let issues=[]
   for(const e of root.querySelectorAll('button,select,.sl-position,.sl-hull,.seat-bearing,.sl-st,.sl-engine-log,.sl-station-main,.sl-crew-fact,.sl-factory-loads,[data-system],.sl-lock-range,.sl-distance-pick,.sl-sector-num,.sl-crew-fact>*,.sl-hull-track,.sl-event-row,.sl-plan-marker')){
    if(!check(e))continue
    const b=rect(e)
    if(b.left<-.8||b.right>innerWidth+1||e.scrollWidth>e.clientWidth+2)issues.push([e.className||e.localName,e.innerText?.slice(0,22),e.scrollWidth-e.clientWidth])
   }
   const grid=root.querySelector('.sl-station-main')
   const sides=[...grid.querySelectorAll(':scope>section')].map(e=>{
    const b=rect(e),last=[...e.children].filter(check).at(-1)
    return [Math.round(b.width),Math.round(b.height),last?Math.round(b.bottom-rect(last).bottom):null,e.scrollHeight-e.clientHeight]
   })
   const qs=n=>root.querySelector(n)
   const lower=qs('.sl-lock-range'),plot=qs('.sl-command-plot')
   const six=plot?.querySelector('.sl-origin-six')
   if(expectOrigin!==!!six)issues.push(['600i-engineering',expectOrigin,!!six])
   if(six){
    const skin=six.querySelector('.sl-six-skin'),clip=plot.querySelector('clipPath')
    if(clip?.querySelector('path')?.getAttribute('d')!==skin?.getAttribute('d')||
       plot.querySelector('.sl-hull-mask')?.getAttribute('clip-path')!=='url(#'+clip?.id+')')issues.push(['600i-sweep'])
    if(!six.querySelector('.sl-six-roof')||!six.querySelector('.sl-six-window')||plot.querySelector('.sa-panels,.sa-ribs,.sa-spine,rect')||
       [...six.querySelectorAll('path')].some(p=>/[LHV]/i.test(p.getAttribute('d'))))issues.push(['600i-curves'])
   }
   const gear=Array.from(root.querySelectorAll('.sl-tube-grid button')).filter(check)
   const touch=gear.filter(e=>{const b=rect(e);return !e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))})
   return {issues,sides,gridScroll:grid.scrollHeight-grid.clientHeight,lower:lower?.offsetHeight,plot:plot?.offsetHeight,missed:touch.length,racks:gear.length,brand:root.dataset.maker,role:root.dataset.seat,broken:[...root.querySelectorAll('img')].filter(e=>check(e)&&!e.naturalWidth).length}
  },(n===1||n===5)&&job==='engineer')
  summary.push({id,...result})
  if(save)await page.screenshot({path:path.join(out,id+'.png')})
  fs.writeFileSync(path.join(out,prefix+'.json'),JSON.stringify(summary,null,2))
  if(round!=='before')assert.equal(result.broken,0,id)
 }
 const movie=process.env.SL_CREW_VIDEO
 if(movie){
  await page.setViewportSize({width:902,height:800});await setSeat(1,'engineer');await wait(760)
  await require('./record-display.cjs')(page,'crew-fold-'+round+'/'+prefix+'-seats',async()=>{
   const model=await setSeat(1,'engineer')
   await wait(1800);model.context.lamps.cool='MINOR_ON';model.defense.faces[1]=24;model.defense.shield=58;await set(model);await wait(1550)
   model.context.lamps.cool='NOMINAL';await set(model);await wait(1750)
   await setSeat(0,'torpedo');await wait(1950);await tap('.sl-tube-grid button:nth-child(4)');await wait(1040)
   const bar=page.locator('.sl-distance-pick');const b=await bar.boundingBox()
   if(b){await page.mouse.move(b.x+b.width*.06,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width*.67,b.y+b.height/2,{steps:64});await page.mouse.up()}
   await wait(1630);await tap('.sl-tube-grid button:nth-child(2)');await wait(1460)
  })
  return
 }
 const simple=process.env.SL_CREW_FAST==='1'
 for(const [n,job] of [[1,'engineer'],[0,'torpedo'],[2,'engineer'],[3,'torpedo'],[4,'torpedo'],[0,'engineer'],[5,'engineer']].slice(0,simple?2:7)){
  await page.setViewportSize({width:902,height:800})
  const m=await setSeat(n,job)
  if(job==='engineer'&&n!==0){
   m.context.lamps.cool='MINOR_ON';await set(m);await wait(260)
   m.context.lamps.cool='NOMINAL';m.context.lamps.radr='MINOR_ON';await set(m);await wait(240)
  }
  for(const [w,h] of [[902,800],[800,902],[820,360],[360,820],[725,725],[540,480],[600,750],[1024,768],[1366,768],[675,524],[992,1260],[412,915]].slice(0,simple?2:12)){
   await capture(n,job,w,h,'',w>=700||n===1||n===0)
  }
 }
 const bad=summary.filter(a=>a.issues.length||a.broken)
 console.log(prefix,summary.length,'issues',bad.length,bad.slice(0,3).map(a=>[a.id,a.issues.slice(0,2)]))
 if(round!=='before')assert.equal(bad.length,0,'Seat view layout or silhouette failed')
}
