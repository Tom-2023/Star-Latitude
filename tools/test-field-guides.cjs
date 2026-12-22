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
 const data=await page.evaluate(()=>Object.entries(FieldGuides.plans).map(([id,p])=>[id,p.sections.length,p.pins.length]))
 const paths=await page.evaluate(()=>{
    const cases=[
      ['onyx','Hangar entry','Med station · T1',true],
      ['onyx','Hangar entry','Test chamber',true],
      ['check','West · blue cards','Boards 02 + 03',true],
      ['check','Zone hangar','North lift ↑',false],
      ['orbit','Access A','Board 04',true],
      ['orbit','Access C','Board 07',true],
      ['ruin','Crypt printer','Board 05',true],
      ['ruin','Second room','Ghost Arena',false],
      ['super','South airlock','Red supervisor card',true],
      ['super','Side door','Stacked crates',false]
    ]
    for(const [id,start,end,expected] of cases){
      FieldAtlas.open(id,{standalone:true,guide:true})
      const plan=FieldGuides.plans[id],items=plan.pins
      const index=t=>items.findIndex(p=>p[2]===t)
      const a=index(start),b=index(end)
      if(a<0||b<0)throw Error('Unknown guide node')
      for(const i of [a,b])document.querySelector('.sf-pins [data-pin="'+i+'"]').click()
      const steps=[...document.querySelectorAll('[data-step]')].map(e=>+e.dataset.step)
      if(expected!==(steps.length>0))throw Error('Unexpected route '+[id,start,end,steps].join(' '))
      if(!expected&&document.querySelector('.sf-status').dataset.unlinked!=='yes')throw Error('Missing blocked direction')
      if(expected){
        if(steps[0]!==a||steps.at(-1)!==b)throw Error('Endpoints')
        for(const step of steps){
          document.querySelector('[data-step="'+step+'"]').click()
          if(document.querySelector('[data-pick=floor]').value!==plan.rooms[step][0]+':0')throw Error('Layer step')
        }
      }
      const swap=document.querySelector('[data-tool=swap]')
      if(swap){
        swap.click()
        if(document.querySelector('.sl-field').dataset.guide!=='no')throw Error('Room switch')
        document.querySelector('[data-tool=swap]').click()
        if(document.querySelector('.sl-field').dataset.guide!=='yes')throw Error('Guide switch')
      }
    }
    return cases.length
 })
 console.log('Routes checked',paths)
 assert.equal(data.length,5);let tot=0,shown=0
 for(const [width,height] of [[1366,768],[390,844],[844,390],[640,360],[360,740],[1280,720],[768,1024],[320,568],[568,320],[1024,600]]){
  await page.setViewportSize({width,height})
  for(const [id,count,total] of data){
   for(const en of [false,true]){
    await page.evaluate(([id,en])=>FieldAtlas.open(id,{standalone:true,en,guide:true}),[id,en])
    const stats=await page.evaluate(({id,en,count})=>{
     const $=n=>document.querySelector(n), vec=s=>[...document.querySelectorAll(s)],p=FieldGuides.plans[id],res=[];
     const fire=(x,v)=>{x.value=v;x.dispatchEvent(new Event('change',{bubbles:true}))};
     const hit=(node)=>{const r=node.getBoundingClientRect(),x=r.x+r.width*.5,y=r.y+r.height*.5;return node.contains(document.elementFromPoint(x,y))};
     if(!$('.sl-field[data-guide=yes]')||!$('.sf-status span'))throw Error('No sheet');
     for(let i=0;i<count;i++){
      const s=p.sections[i];fire($('[data-pick=floor]'),i+':0')
      if(!$('.sf-status span').textContent.includes(s[en?'info':'brief']))throw Error('Wrong section brief')
      let groups=vec('.sf-map [data-pin]'),marks=vec('.sf-map [data-offset]'),lost=[],missing=[],cut=[],crop=[],overlap=[],small=[]
      for(const g of groups){

       if(!hit(g.querySelector('circle')))lost.push(g.dataset.pin)
       if(!g.querySelector('[data-offset]'))missing.push(p.pins[+g.dataset.pin][2])
      }
      for(const g of groups){
       document.querySelector('.sf-map [data-pin="'+g.dataset.pin+'"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))
       if(!$('.sf-pins button[data-pin="'+g.dataset.pin+'"][data-selected=true]'))throw Error('Pin selection failed')
       $('[data-tool=reset]').click()
      }
      const expected=p.rooms.filter(q=>q[0]===i).length;if(groups.length!=expected)throw Error('Marker count mismatch '+id+' '+i+' '+groups.length+'/'+expected)
      const box=$('.sf-map').getBoundingClientRect(),z=$('.sf-zoom').getBoundingClientRect()
      const rects=vec('.sf-map [data-offset] rect').map(g=>g.getBoundingClientRect())
      rects.forEach((q,n)=>{if(q.x<box.x-1||q.right>box.right+1||q.top<box.top-1||q.bottom>box.bottom+1||q.right>z.left+1&&q.bottom>z.top+1)cut.push(n)
       if(rects.slice(n+1).some(t=>q.right>t.left&&q.left<t.right&&q.top<t.bottom&&q.bottom>t.top))overlap.push(n)
      })
      for(const sel of ['.sf-status','.sf-picks b','.sf-nav','.sf-grid','.sf-stage','.sl-field header','.sl-field aside','.sf-viewport','.sf-filters','.sf-pins','.sf-zoom']){
       const n=$(sel);if(n&&n.scrollWidth>n.clientWidth+3)crop.push([sel,n.scrollWidth-n.clientWidth])
      }
      for(const sel of ['from','to','reset','left','right','expand','plus','min','fit','north'])if(!hit($('[data-tool='+sel+']')))small.push(sel)
      res.push({id,i,lang:en?'en':'zh',pins:groups.length,labels:marks.length,lost,missing,overlap,cut,crop,small,box:[Math.round(box.width),Math.round(box.height)]})
     }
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
 if(warnings.length)console.error(JSON.stringify(warnings.slice(0,6)));assert.equal(warnings.length,0)
 assert.equal(errors.length,0)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
