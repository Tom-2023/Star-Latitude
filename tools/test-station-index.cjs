const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const url=f=>pathToFileURL(path.resolve(__dirname,'..',f)).href;
const launch=()=>chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});

;(async()=>{
 const browser=await launch(),page=await browser.newPage(),errors=[],warnings=[],summary=[];
 try{
 page.on('pageerror',e=>{if(errors.length<4)console.log(e.message);errors.push(e.message)})
 page.setDefaultTimeout(3200)

 await page.goto(url('星纬-三大星系任务地图来源审阅.html')+'#jericho')
 const items=await page.evaluate(()=>FieldIndex.areas.filter(a=>a.brief).map(a=>[a.id,a.aliases]));
 assert.equal(items.length,10);
 for(const [id,aliases] of items){
   for(const alias of aliases)assert.equal(await page.evaluate(x=>FieldAtlas.match(x),alias),id)
 }
 for(const [id,k] of [['RR_P3_L5_CLINIC','far-3-5'],['AsteroidClusterBase_Pyro_Dungeon_P3_L5','super'],['PYAM-SUPVISR-3-5','super'],['RR_P2_L4','check'],['RR_P2_L1',''],['RR_P2_LEO','far-2-0'],['3-5','']])assert.equal(await page.evaluate(x=>FieldAtlas.match(x),id),k);
 const dims=[[1366,768],[390,844],[844,390],[640,360],[360,740],[1280,720],[768,1024],[320,568],[568,320],[1024,600]]
 for(const [width,height] of dims){
   await page.setViewportSize({width,height});
   for(const [id] of items){
    for(const en of [false,true]){
     const result=await page.evaluate(([id,en])=>{
      FieldAtlas.open(id,{standalone:true,en})
      const $=q=>document.querySelector(q), box=$('.sf-facts'), heading=$('h2');
      return {overflow:document.querySelector('.sl-field').scrollWidth-innerWidth,scroll:box.scrollHeight-box.clientHeight,clip:box.scrollWidth-box.clientWidth,top:heading.getBoundingClientRect().top,links:Array.from(document.querySelectorAll('.sf-sources a'),a=>a.href).every(x=>/^https:\/\//.test(x)),bad:en&&/[\u4e00-\u9fff]/.test($('.sf-grid').innerText)}
     },[id,en])
     assert.ok(result.links&&!result.bad);
     if(result.overflow>1||result.clip>1||result.scroll>2||result.top<3)warnings.push([id,width,en,result]);
     summary.push(result)
    }
   }
 }
 await page.evaluate(()=>FieldAtlas.open('far-3-5',{standalone:true,en:false}));await page.click('[data-tool=super]');
 assert.equal(await page.inputValue('[data-pick=area]'),'super');assert.ok(await page.locator('.sf-map').count()>0);
 console.log('brief checks',summary.length,'warnings',warnings.length,JSON.stringify(warnings.slice(0,4)))
 assert.equal(errors.length,0);assert.equal(warnings.length,0);
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,470));process.exitCode=1})
