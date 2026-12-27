'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
module.exports=async({page,host,flight,walk,set,tap,visible,wait})=>{
 const mini=process.env.SL_LOCAL_SUITE==='mini7'
 const out=path.resolve(process.env.SL_QA_CAPTURE,mini?'ipad-mini-7':'redmi-note-11t-pro')
 fs.mkdirSync(out,{recursive:true})
 const choose=async phonePage=>{host.send('display-prefs',{phonePage,boot:0,language:'zh',phoneBriefings:false});await wait(510)}
 const data=flight(),frames=[]
 Object.assign(data.ship,{className:'RSI_Polaris',name:'RSI Polaris',nameEn:'Polaris',nameZh:'北极星',makerKey:'rsi',cargoScu:576})
 data.flags.landed=false
 Object.assign(data.context,{gear:'RETRACTED',landed:false,power:{main:true,engine:true,shield:true,weapon:true}})
 Object.assign(data.flight,{speedMps:253,radarAltitude:1376,altitude:1513,heading:75})
 data.control={keys:[],token:'local-test'}
 const pilot=structuredClone(data)
 const render=async(id,select,ms=510)=>{
  if(select)await visible(select).waitFor({timeout:4500})
  await wait(ms)
  const orient=page.viewportSize().width>page.viewportSize().height?'land':'port'
  const report=await page.evaluate(s=>{
   const c=s&&[...document.querySelectorAll(s)].find(el=>el.offsetWidth)
   const fields=[],scrollable=[]
   if(c)for(const t of c.querySelectorAll('button,[role="button"],[data-key],#phone-qtitle,#phone-qvalue,#phone-qunit,#phone-speed,#phone-altitude,.battle-low em,.seat-name')){
    if(!t.offsetHeight||t.checkVisibility&&!t.checkVisibility())continue
    const r=t.getBoundingClientRect()
    if(r.right<0||r.left>innerWidth||r.top>innerHeight||r.bottom<0)continue
    const excess=Math.max(-r.left,r.right-innerWidth,r.bottom-innerHeight,-r.top)
    if(excess>2){
     let region=t.parentElement
     while(region&&region!==c&&!(/auto|scroll/.test(getComputedStyle(region).overflowY)&&region.scrollHeight>region.clientHeight+1))region=region.parentElement
     if(region&&region!==c&&r.left>=-.5&&r.right<=innerWidth+.5){
      const old=region.scrollTop,port=region.getBoundingClientRect()
      region.scrollTo({top:old+r.top-port.top-(region.clientHeight-r.height)/2,behavior:'instant'})
      const after=t.getBoundingClientRect(),ok=after.top>=port.top-1&&after.bottom<=port.bottom+1&&t.contains(document.elementFromPoint(after.left+after.width/2,after.top+after.height/2))
      region.scrollTo({top:old,behavior:'instant'})
      if(ok){scrollable.push({label:t.innerText.slice(0,18),excess,reachable:true});continue}
     }
     fields.push([t.id||t.className,t.innerText.slice(0,13),Math.ceil(excess)])
    }
   }
   const broken=[...document.images].filter(n=>n.offsetWidth&&n.src&&n.complete&&!n.naturalWidth).map(n=>n.getAttribute('src').slice(0,70))
   return {width:innerWidth,height:innerHeight,dpr:devicePixelRatio,fields,broken,scrollable}
  },select)
  const file=id+'-'+orient+'.png'
  await page.screenshot({path:path.join(out,file)})
  frames.push({id,orient,file,...report});fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(frames,null,2))
  assert.deepEqual(report.broken,[])
  if(!mini)assert.deepEqual(report.fields,[],file+' inaccessible '+JSON.stringify(report.fields))
 }
 const both=async(id,s,ms)=>{
  for(const [width,height] of mini?[[1133,744],[744,1133]]:[[820,360],[360,820]]){
   await page.setViewportSize({width,height})
   await wait(360);await render(id,s,ms)
  }
 }
 const setPilot=async()=>{await choose('auto');await set(structuredClone(pilot));await wait(470)}
 await setPilot()
 await both('cruise','#phone-dashboard',760)
 const q=structuredClone(pilot)
 q.quantum={state:'TRAVELING',dest:'microTech',etaSeconds:273,remainingM:5218110010,travelProgress:.292,leg:{seconds:117,progress:.292,kmps:195,spentPct:2.3,projectedPct:9}}
 Object.assign(q.location.map,{system:'stanton',origin:'Crusader',destination:'microTech',progress:.292})
 await set(q)
 await both('quantum','#phone-quantum')
 await tap('#phone-qswitch');await both('distance','#phone-quantum');await tap('#phone-qswitch')
 await setPilot();await choose('combat')
 await both('combat','#phone-dashboard')
 const c=structuredClone(pilot)
 c.contract={id:'demo',title:'护送补给船 / Escort',objective:'前往炽天使空间站 / Seraphim Station',completed:2,total:5,giver:'十字军安保'}
 await set(c);await choose('cargo');await both('cargo','.cargo-data')
 await setPilot()
 await tap('.switch-nav [data-view=power]');await both('power','.power-board')
 await tap('.switch-nav [data-view=nav]');await wait(300)
 await tap('#phone-map');await both('atlas','.map-detail',720)
 await tap('.nav-back');await wait(480)
 await tap('.sl-cabin');await both('ship','.sl-atlas')
 await tap('.fr-go');await both('freight','.fr-root')
 await tap('.sl-back');await wait(340);await tap('.sl-arm-go')
 await both('arms','.sa-root')
 await tap('.sl-back');await wait(270);await tap('.sl-back');await wait(430)
 const a=structuredClone(pilot)
 Object.assign(a.context,{role:'GUNNER',turret:true,op:'TURRET',seatName:'前下方炮塔'})
 a.weapons={available:true,preset:'主炮 · 01',list:['Maris Cannon','Maris'].map(name=>({name,preset:true,ready:true,powered:true})),staggeredFire:false,lightAmplification:false,gimbalsLocked:false,magnifiedUi:true,fallbackConvergenceDistance:true}
 await set(a);await wait(1170);await both('gunner','.fc-main')
 for(const [id,seatName]of [['captain','Captain'],['engineer','Engineering Console'],['torpedo','Torpedo Operator']]){
  const seat=structuredClone(pilot)
  Object.assign(seat.context,{role:'CREW',op:'COMBAT',seatName,turret:false})
  await set(seat);await wait(1250);await both(id,'.sl-crew-console')
 }
 await setPilot()
 const e=structuredClone(pilot);e.defense.hull=6
 await set(e);await both('evac','.emergency-warning')
 await setPilot()
 if(mini){
  await set(walk('Hangar 02'));await wait(1800)
  const route=walk('Main Lobby');route.contract=c.contract;await set(route);await visible('.ground-nav').waitFor()
  await wait(1720);await both('walk','.ground-nav',860)
  await tap('.ground-nav .walk-net');await tap('.ground-nav .cash-open');await wait(320);await both('wallet','.ground-nav',450)
  await tap('.cash-panel header button');await tap('.ground-nav .cash-value');await tap('.ground-nav .walk-quest');await both('contract','.mission-panel',460)
  assert.deepEqual(frames.filter(v=>v.fields.length).map(v=>({id:v.id,fields:v.fields})),[])
 }
 console.log(mini?'iPad mini 7':'Redmi',frames.length,frames.filter(n=>n.fields.length).map(n=>[n.file,n.fields.slice(0,2)]))
}
