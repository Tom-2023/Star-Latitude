'use strict'
const { chromium } = require('../star-big-title-0.3.0/node_modules/playwright-core')
const path=require('node:path'), {pathToFileURL}=require('node:url'), assert=require('node:assert/strict')
const params=Object.fromEntries(process.argv.slice(2).map(s=>s.slice(2).split('=')))
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 try{
  const page=await browser.newPage(), errors=[],summary=[]
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  await page.goto(pathToFileURL(path.resolve(__dirname,'..','星纬-三大星系任务地图来源审阅.html')).href+'#siege')
  for(const size of (params.sizes||'1440x900').split(',')){
   const [width,height]=size.split('x').map(Number)
   await page.setViewportSize({width,height})
   for(const id of (params.only||'check,orbit,ruin,super').split(',')){
    const codes=await page.evaluate(([id,en])=>{
     FieldAtlas.open(id,{standalone:true,en,guide:true})
     return FieldGuides.plans[id].sections.map(x=>x.code)
    },[id,!!params.en])
    for(const [i,code] of codes.entries()){
     await page.locator('[data-pick=floor]').selectOption(i+':0')
     if(params.route)await page.evaluate(({id,i})=>{
      const pp=FieldGuides.plans[id],r=pp.rooms,ids=pp.pins.filter(q=>r[q[0]][0]===i)
      for(const q of [ids[0],ids.at(-1)])document.querySelector('.sf-pins [data-pin="'+q[0]+'"]').click()
     },{id,i})
     if(params.rev)await page.screenshot({path:path.join(__dirname,'../out/qa1226/tour-way-'+code+'-'+size+'-'+params.rev+'.png')})
     if(params.check)summary.push(await page.evaluate(({id,i})=>{
      const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],g=FieldGuides.plans[id]
      const inSheet=n=>g.rooms[n][0]===i,counts=g.rooms.filter(([z])=>z===i).length
      const layout=$('[data-tool=scheme]'),diag=()=>$('.sf-map').innerHTML
      if(!layout||layout.getBoundingClientRect().width<30)throw Error(id+' layout toggle hidden')
      const nodes=all('.sf-map [data-room]'),tiles=all('.sf-map [data-link]')
      if(nodes.length!==counts||all('.sf-map [data-offset]').length!==counts)throw Error('missing label '+id+' '+i)
      const links=g.edges.filter(([a,b])=>inSheet(a)&&inSheet(b)).map(([a,b])=>a+':'+b)
      if(links.join(',')!==tiles.map(n=>n.dataset.link).join(','))throw Error('changed graph '+id+' '+i)
      if(/NaN|undefined|Infinity/.test(diag()))throw Error('invalid layout '+id)
      const boxes=nodes.map(n=>n.getBoundingClientRect())
      for(const [j,a] of boxes.entries())for(const b of boxes.slice(j+1)){
       if(a.x<b.x+b.width-1&&b.x<a.x+a.width-1&&a.y<b.y+b.height-1&&b.y<a.y+a.height-1)throw Error('node collision '+id+' '+i)
      }
      const before=diag()
      layout.click()
      if(before===diag()||$('.sf-map [data-link]'))throw Error('rollback unavailable '+id)
      $('[data-tool=scheme]').click()
      if(!$('.sf-map [data-link]')||all('.sf-map [data-room]').length!==counts)throw Error('cannot return '+id)
      return {id,i,counts,links:links.length}
     },{id,i}))
    }
   }
  }
  assert.equal(errors.length,0)
  console.log(JSON.stringify({sheets:summary.length,rooms:summary.reduce((n,x)=>n+x.counts,0),links:summary.reduce((n,x)=>n+x.links,0)}))
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
