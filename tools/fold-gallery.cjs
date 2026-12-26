'use strict'
// Loopback telemetry fixtures only. Never touch a game connection or an installed profile.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const fleet={
 drak:'Clipper',rsi:'Polaris',orig:'600i Explorer',aegs:'Idris-M',
 crus:'C2 Hercules',anvl:'Carrack',misc:'Hull C',argo:'RAFT',
 mrai:'Guardian MX',cnou:'Nomad',krig:'L-21 Wolf',grey:'Shiv',
 gama:'Railen',xnaa:'Khartu-al',banu:'Defender',espr:'Glaive',
 vncl:'Scythe',grin:'ROC',tmbl:'Nova'
}
module.exports=async({page,m,craft,choose,cruise,jump,set,wait,out,lang})=>{
 const target=path.join(out,'fold-gallery-'+lang)
 fs.mkdirSync(target,{recursive:true})
 const stats=[]
 const snap=async(key,mode,w)=>{
  const report=await page.evaluate(()=>{
   const d=document.querySelector('#phone-dashboard'),rect=x=>x.getBoundingClientRect(),bad=[]
   const find=s=>d.querySelector(s)
   const check=(q,scope)=>{
    const r=rect(q),p=rect(scope)
    if(!r.width||!r.height)bad.push([q.id||q.className,'notVisible'])
    const outside=Math.max(r.right-p.right,p.left-r.left,p.top-r.top,r.bottom-p.bottom)
    if(outside>2)bad.push([q.id||q.className,'clipped',Math.round(outside)])
   }
   const c=find('.ship-condition'),l=find('.side-instrument'),main=find('#phone-strip'),t=find('.battle-data')
   const actions=[...main.querySelectorAll('[data-key],[data-door-action]')].filter(e=>e.offsetHeight)
   for(const q of actions)check(q,main)
   const get=k=>find('[data-door-action=door'+k+']')
   const a=rect(get('open')),b=rect(get('close'))
   if(a.bottom>b.top+1||a.width<.8*rect(get('open').parentElement).width)bad.push(['door-order'])
   if(rect(c).left<rect(l).right-1||Math.abs(rect(c).top-rect(l).top)>2)bad.push(['pair'])
   if(rect(l).height<.25*innerHeight||rect(find('#phone-orbits')).height<.126*innerHeight)bad.push(['empty-rail'])
   const combat=!!t.offsetWidth
   if(combat){
    if(rect(t).height<innerHeight*.22||Math.abs(rect(l).top-rect(t).bottom)>2)bad.push(['empty-battle'])
    const numbers=[...t.querySelectorAll('em')].filter(n=>n.offsetHeight)
    if(numbers.length<3)bad.push(['metrics',numbers.length])
    for(const n of numbers){
     check(n,t)
     if(n.closest('.battle-low'))check(n,n.closest('.battle-low'))
    }
    for(const n of t.querySelectorAll('.shield-scan,.battle-ammo'))check(n,t)
   }
   for(const n of d.querySelectorAll('#phone-hull,#phone-shield,#phone-faces,.ship-condition .meter'))if(n.offsetHeight)check(n,c)
   const brand=find('#phone-logo'),name=find('#phone-ship'),role=find('#phone-ship-role')
   for(const n of [name,role])if(n.clientWidth&&n.scrollWidth>n.clientWidth+1)bad.push([n.id,'header clipped',n.scrollWidth,n.clientWidth,n.textContent])
   if(role.clientWidth&&!/(SCU|舱容未知)/.test(role.textContent))bad.push(['no capacity',role.textContent])
   if(brand.offsetHeight&&brand.src!==Cockpit.logo(d.dataset.maker))bad.push(['wrong brand',d.dataset.maker])
   if(brand.offsetHeight&&(!brand.complete||!brand.naturalWidth))bad.push(['missing-logo'])
   if(d.querySelectorAll('img').length&&Array.from(d.querySelectorAll('img')).some(i=>i.offsetWidth&&i.src&&i.complete&&!i.naturalWidth))bad.push(['missing-image'])
   return {maker:d.dataset.maker,ship:name.innerText,details:role.textContent,brand:brand.src?.split('/').at(-1),page:d.dataset.page,combat,bad,door:[a.width,a.height],bank:rect(main).height,accent:getComputedStyle(d).getPropertyValue('--accent').trim(),frames:[rect(l).height,rect(c).height,rect(t).height]}
  })
  if(key!==report.maker||report.combat!==(mode==='combat'))report.bad.push(['state',report.maker,report.page])
  const file=key+'-'+mode+'-'+w+'.png'
  stats.push({...report,key,mode,w,file})
  if(w===902||report.bad.length||['drak','rsi'].includes(key))await page.screenshot({path:path.join(target,file)})
 }
 for(const [w,h]of [[902,800],[800,902]]){
  await page.setViewportSize({width:w,height:h});await wait(280)
  for(const [key,name] of Object.entries(fleet)){
   cruise();craft(name)
   const ground=['grin','tmbl'].includes(key)
   Object.assign(m.defense,{hull:96,shield:82,faces:[84,76,80,88]})
   Object.assign(m.flight,{masterMode:'NAV',speedMps:ground?22:253,radarAltitude:ground?0:1376})
   await choose('auto');await set(m);await wait(480)
   await snap(key,'cruise',w)
   m.flight.masterMode='SCM';await set(m);await choose('combat');await wait(180)
   await snap(key,'combat',w)
   if(key==='drak'&&w===902){
    await wait(1100);await snap(key,'combat',w)
   }
  }
 }
 const failures=stats.filter(s=>s.bad.length)
 fs.writeFileSync(path.join(target,'stats.json'),JSON.stringify(stats,null,2))
 console.log('gallery',lang,stats.length,'failures',failures.length,JSON.stringify(failures.slice(0,3).map(x=>[x.file,x.bad])))
 assert.equal(failures.length,0)
}
