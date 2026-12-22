const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const url=f=>pathToFileURL(path.resolve(__dirname,'..',f)).href;
const launch=()=>chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});

;(async()=>{
 const browser=await launch(),page=await browser.newPage(),errors=[],warnings=[],summary=[];
 try{
 page.on('pageerror',e=>{if(errors.length<4)console.log(e.message);errors.push(e.message)})
 page.setDefaultTimeout(3200)
 await page.goto(url('星纬-三大星系任务地图来源审阅.html')+'#siege')
 const data=await page.evaluate(()=>Object.entries(FieldTours.plans).map(([id,p])=>[id,p.sections.length,p.pins.length]))
 assert.equal(data.length,7);let tot=0,shown=0
 for(const [width,height] of [[1366,768],[390,844],[844,390],[640,360],[360,740],[1280,720],[768,1024],[320,568],[568,320],[1024,600]]){
  await page.setViewportSize({width,height})
  for(const [id,count,total] of data){
   for(const en of [false,true]){
    await page.evaluate(([id,en])=>FieldAtlas.open(id,{standalone:true,en}),[id,en])
    const stats=await page.evaluate(({id,en,count})=>{
     const $=n=>document.querySelector(n), vec=s=>[...document.querySelectorAll(s)],p=FieldTours.plans[id],res=[];
     const fire=(x,v)=>{x.value=v;x.dispatchEvent(new Event('change',{bubbles:true}))};
     const hit=(node)=>{const r=node.getBoundingClientRect(),x=r.x+r.width*.5,y=r.y+r.height*.5;return node.contains(document.elementFromPoint(x,y))};
     if(!$('.sl-field[data-tour=yes]')||!$('.sf-status span'))throw Error('No sheet');
     for(let i=0;i<count;i++){
      const s=p.sections[i];fire($('[data-pick=floor]'),i+':0')
      if($('[data-chapter]').textContent!==s[en?'en':'name']||$('.sf-status span').textContent!==s[en?'info':'brief'])throw Error('Mismatched info')
      if($('[data-tool=prev]').disabled!==(i===0)||$('[data-tool=next]').disabled!==(i===count-1))throw Error('Nav')
      let groups=vec('.sf-map [data-pin]'),marks=vec('.sf-map [data-offset]'),lost=[],missing=[],cut=[],crop=[],overlap=[],small=[]
      for(const g of groups){

       if(!hit(g.querySelector('circle')))lost.push(g.dataset.pin)
       if(!g.querySelector('[data-offset]'))missing.push(p.pins[+g.dataset.pin][2])
      }
      for(const g of groups){
       document.querySelector('.sf-map [data-pin="'+g.dataset.pin+'"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))
       if(!$('.sf-pins button[data-pin="'+g.dataset.pin+'"][data-selected=true]'))throw Error('Pin selection failed')
      }
      if(groups.length!=s.count)throw Error('Marker count mismatch '+id+' '+i+' '+groups.length+'/'+s.count)
      const box=$('.sf-map').getBoundingClientRect(),z=$('.sf-zoom').getBoundingClientRect()
      const rects=vec('.sf-map [data-offset] rect').map(g=>g.getBoundingClientRect())
      rects.forEach((q,n)=>{if(q.x<box.x-1||q.right>box.right+1||q.top<box.top-1||q.bottom>box.bottom+1||q.right>z.left+1&&q.bottom>z.top+1)cut.push(n)
       if(rects.slice(n+1).some(t=>q.right>t.left&&q.left<t.right&&q.top<t.bottom&&q.bottom>t.top))overlap.push(n)
      })
      for(const sel of ['.sf-status','.sf-picks b','.sf-nav','.sf-grid','.sf-stage','.sl-field header','.sl-field aside','.sf-viewport','.sf-filters','.sf-pins','.sf-zoom']){
       const n=$(sel);if(n&&n.scrollWidth>n.clientWidth+3)crop.push([sel,n.scrollWidth-n.clientWidth])
      }
      for(const sel of ['prev','next','left','right','expand','plus','min','fit','north'])if(!hit($('[data-tool='+sel+']')))small.push(sel)
      res.push({id,i,lang:en?'en':'zh',pins:groups.length,labels:marks.length,lost,missing,overlap,cut,crop,small,box:[Math.round(box.width),Math.round(box.height)]})
     }
     if(count>1){$('[data-tool=prev]').click();if($('[data-pick=floor]').value!==(count-2)+':0')throw Error('back');$('[data-tool=next]').click()}
     for(const op of ['right','left','plus','min','fit','north','expand','expand'])$('[data-tool='+op+']').click()
     return res
    },{id,en,count})
    assert.equal(stats.reduce((n,s)=>n+s.pins,0),total)
    for(const x of stats){
     tot+=x.pins;shown+=x.labels;x.wh=width+'x'+height;summary.push(x)
     if(['lost','missing','overlap','cut','crop','small'].some(k=>x[k].length))warnings.push(x)
    }
   }
  }
 }
 console.log({tot,shown,errors:errors.length,views:summary.length,warnings:warnings.length,issues:Object.fromEntries(['lost','missing','overlap','cut','crop','small'].map(k=>[k,warnings.reduce((n,r)=>n+r[k].length,0)]))})
 if(warnings.length)console.error(warnings.slice(0,4));assert.equal(warnings.length,0)
 assert.equal(errors.length,0)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
