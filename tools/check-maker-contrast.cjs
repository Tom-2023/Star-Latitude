'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
module.exports=async({page,phone,host,flight,set,wait,visible})=>{
 const dir=path.resolve(process.env.SL_QA_CAPTURE),lang=process.env.SL_QA_LANGUAGE||'zh',unit=phone?'phone':'desktop'
 fs.mkdirSync(dir,{recursive:true})
 const summary=[]
 if(phone)host.send('display-prefs',{phonePage:'auto',boot:0,language:lang})
 const capture=async(n,width,height,selector)=>{
  await page.setViewportSize({width,height});await wait(380)
  const name=unit+'-'+n+'-'+width+'-'+lang
  const a=await visible(selector).evaluate(root=>{
   const g=root.querySelector('[data-key=door][role=group]')
   const bounds=n=>n.getBoundingClientRect()
   const buttons=g?[...g.querySelectorAll('button')]:[]
   const b=buttons[0],w=g&&bounds(g).width,p=g&&getComputedStyle(g)
   const boxes=buttons.map(x=>{const r=bounds(x);return [Math.round(r.width),Math.round(r.height),x.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))]})
   const colors=[]
   for(const t of root.querySelectorAll('b,button,small,strong,span,i,em,time,label')){
    const r=bounds(t)
    if(!t.offsetHeight||!t.textContent.trim()||r.right<0||r.left>innerWidth||r.top>innerHeight||r.bottom<0||!t.checkVisibility())continue
    const css=getComputedStyle(t)
    let x=t,stack=[]
    while(x&&x!==root.parentElement){
     let z=getComputedStyle(x)
     if(z.backgroundColor!=='rgba(0, 0, 0, 0)'||z.backgroundImage!=='none')stack.push([x.className,z.backgroundColor,z.backgroundImage.slice(0,80)])
     x=x.parentElement
    }
    colors.push([t.textContent.trim().slice(0,25),css.color,css.opacity,t.className,t.parentElement.className,stack.slice(0,4)])
   }
   return {maker:root.dataset.maker||root.closest('[data-maker]')?.dataset.maker,family:root.dataset.gatac,w,pad:p&&p.paddingLeft,boxes,colors}
  })
  await page.screenshot({path:path.join(dir,name+'.png')})
  if(n==='railen'&&phone)assert(a.boxes.length===2&&a.boxes.every(z=>z[2]),name+JSON.stringify(a.boxes))
  summary.push({name,...a});fs.writeFileSync(path.join(dir,unit+'-'+lang+'.json'),JSON.stringify(summary))
 }
 for(const [n,seat]of [['railen',''],['gunner','Front Turret'],['captain','Captain'],['engineer','Engineering Console'],['pilot',null]]){
  const pilot=flight()
  Object.assign(pilot.ship,n==='railen'?{className:'GAMA_Railen',makerKey:'gama',name:'Gatac Railen',nameEn:'Railen',nameZh:'锐伦',manufacturer:'Gatac Manufacture',cargoScu:640}:{name:'Crusader C2 Hercules',nameEn:'C2 Hercules',nameZh:'C2 大力神',makerKey:'crus',className:'CRUS_Starlifter_C2',manufacturer:'Crusader Industries',cargoScu:696})
  Object.assign(pilot.ship,{role:n==='railen'?'Medium Freight':'Heavy Freight'});pilot.flags.landed=false;pilot.control={keys:['dooropen','doorclose'],token:'local-test'}
  Object.assign(pilot.context,{role:!seat?'PILOT':n==='gunner'?'GUNNER':'CREW',op:!seat?'FLIGHT':n==='gunner'?'TURRET':'COMBAT',seatName:seat,turret:n==='gunner',landed:false,gear:'RETRACTED',power:{main:true,engine:true,weapon:true,shield:true},lamps:{radr:'NOMINAL',cool:'NOMINAL',qdrv:'NOMINAL'}})
  pilot.weapons={available:true,preset:'主炮 · 01',list:['Maris Cannon','Maris'].map(name=>({name,preset:true,ready:true,powered:true})),staggeredFire:true,lightAmplification:false,gimbalsLocked:false,magnifiedUi:true,fallbackConvergenceDistance:true}
  await set(pilot);await wait(1220)
  const root=!seat?(n==='railen'?'.cockpit[data-gatac=railen]':'.cockpit[data-maker=crus]'):n==='gunner'?'.sl-fire[data-maker=crus]':'.sl-crew-console[data-maker=crus]'
  await visible(root).waitFor({timeout:5500})
  for(const [w,h]of phone?[[926,428],[428,926],[902,800],[800,902],[740,360]]:[[1366,768],[1024,768]])await capture(n,w,h,root)
 }
 console.log('PASS',summary.map(z=>z.name).length,summary.filter(z=>z.boxes.length).map(z=>[z.name,z.w,z.pad,z.boxes]))
}