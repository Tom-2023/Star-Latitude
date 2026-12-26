// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
const {chromium}=require('../../star-big-title-0.3.0/node_modules/playwright-core');
const path=require('node:path');
const {MobileHost}=require(path.resolve(process.env.MERIDIAN_TEST_APP||path.resolve(__dirname,'../app'),'src/mobile-host.cjs'));
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const calls=[];let allow=true;
 const host=new MobileHost({permitted:()=>allow,press:k=>{calls.push(k);return "OK"},state:()=>({demo:false,kind:'connected',tour:false,displayPrefs:{boot:0,language:'zh'}})});
 await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0);
 const browser=await chromium.launch({executablePath:(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'),headless:true,args:["--disable-gpu","--disable-background-networking"]});
 const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('pageerror',e.message)});page.on('console',m=>console.log('browser',m.type(),m.text()));page.on('response',r=>{if(r.status()>=400)console.log('response',r.status(),new URL(r.url()).pathname)});
 let model={source:'live',flags:{hasVehicle:true,landed:false},ship:{name:'RSI Constellation Andromeda',manufacturer:'Roberts Space Industries',makerKey:'rsi',role:'Medium Freight / Gun Ship',cargoScu:96},flight:{speedMps:268,altitude:1480,radarAltitude:1240,masterMode:'NAV',heading:75},context:{gear:'RETRACTED',door:'CLOSED',doorLock:'LOCKED',armistice:false,landedKnown:true,lamps:{misl:'NOMINAL'}},resources:{h2:76,qf:54},defense:{hull:92,shield:84,faces:[100,74,82,81]},quantum:{state:'IDLE'},location:{map:{system:'stanton',body:'Crusader',place:'Orison'}},weapons:{countermeasures:[{type:'DECOY',amount:24},{type:'NOISE',amount:5}]},telemetry:{serverFps:24,ping:42}};
 model.ship={name:'RSI Galaxy',manufacturer:'Roberts Space Industries',makerKey:'rsi',nameZh:'银河',nameEn:'Galaxy',size:'Large',role:'Modular',cargoScu:64};
 model.flags.landed=true;model.context={...model.context,role:'PILOT',motion:'SEATED',game:'IN_GAME',op:'COMBAT',gear:'DEPLOYED',power:{engine:false,main:false},armistice:false,landedKnown:true};model.flight.masterMode='SCM';model.flight.speedMps=0;
 model.control={keys:['ready','engine','power','atc','dock','cargo'],token:'1-1-'+Date.now()};model.location.map.zh='奥里森';model.location.map.level='site';
 let seq=0;
 const t=setInterval(()=>host.frame({...model,frameSeq:String(++seq),timestamp:Date.now()}),60);
 try{
 await page.goto(host.invite().url);
 page.setDefaultTimeout(4800);
 await page.waitForSelector('#link.ready',{state:'attached',timeout:8000});
 const hot=page.locator('.ready-button:visible').first();
 await hot.waitFor();
 assert.equal(await page.evaluate(()=>window.StarDisplay?.boot),0);
 await page.waitForTimeout(450);
 const active=page.locator('.cockpit:visible').first();
 const snap=async name=>{await page.waitForTimeout(190);await page.screenshot({path:path.join(require('node:os').tmpdir(),'prep-'+name+'.png')})};
 const phase=async (label,command)=>{
   await page.waitForFunction(([label,command])=>[...document.querySelectorAll('.ready-button')].some(b=>b.offsetWidth>0&&b.textContent.includes(label)&&b.dataset.command===command),[label,command],{timeout:command==='engine'?14500:6200});
   assert.equal(await active.getAttribute('data-page'),'home');
 };
 await phase('一键启动','ready');
 await page.evaluate(()=>document.querySelector('#tip').hidden=true);await snap('cold');
 await hot.click();await page.waitForTimeout(210);assert.deepEqual(calls,['ready']);
 model.context.power.main=true;
 await page.waitForTimeout(520);
 assert.equal(await hot.isDisabled(),true);
 assert.deepEqual(calls,['ready']);
 await phase('启动引擎','engine');await snap('engine');
 assert.deepEqual(calls,['ready'],'Power-only echo must never start the engine by itself');
 await hot.click();await page.waitForTimeout(210);assert.deepEqual(calls,['ready','engine']);
 model.context.power.engine=true;
 await phase('一键关闭','power');
 await snap('parked');
 await hot.click();await page.waitForTimeout(230);assert.deepEqual(calls,['ready','engine','power']);
 assert.equal(await hot.isDisabled(),true);
 await page.waitForFunction(()=>[...document.querySelectorAll('.ready-button')].some(b=>b.offsetWidth>0&&!b.disabled&&b.dataset.command==='power'),undefined,{timeout:7000});
 assert.deepEqual(calls,['ready','engine','power'],'No automatic repeat on a missing power-off echo');
 await page.locator('.service-guide:visible').first().click();await snap('guide');
 const panel=page.locator('.service-sheet:visible');
 assert.equal(await panel.locator('[aria-pressed=true]').count(),0);
 for(const [width,height] of [[844,390],[390,844],[320,640],[740,320],[1366,768]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(130);
  for(const name of ['补充弹药','修复船体','补充燃油']){
   const button=panel.locator('.ground-options button').filter({hasText:name});await button.click();await page.waitForTimeout(45);
   assert.equal(await button.getAttribute("aria-pressed"),"true");assert.equal(await panel.locator('[aria-pressed=true]').count(),1);
   assert.equal(await panel.locator('.ground-options [aria-pressed=true] b').textContent(),name);
   // This fixture intentionally has no public mobiGlas action.
   assert.match(await panel.locator('footer[role=status]').textContent(),/F1.*着陆服务/);
   assert.equal(await panel.locator("main").evaluate(n=>n.scrollWidth>n.clientWidth+2||n.scrollHeight>n.clientHeight+2),false,'Overflow '+width);
   if(name==='补充弹药'&&(width===844||width===390))await snap('guide-'+width);
  }
 }
 await page.setViewportSize({width:844,height:390});
 assert.deepEqual(calls,['ready','engine','power']);await page.locator('.service-sheet:visible header button').click();
 await page.setViewportSize({width:390,height:844});await phase('一键关闭','power');await snap('tall');
 await page.setViewportSize({width:910,height:410});
 model.flags.landed=false;await page.waitForTimeout(300);assert.equal(await hot.count(),0);assert.equal(await active.getAttribute('data-page'),'combat');
 model.flags.landed=true;await phase('一键关闭','power');
 for(const power of [{main:false,engine:true},{main:true},{engine:false},{main:null,engine:false},{}]){
   model.context.power=power;await page.waitForTimeout(180);assert.equal(await hot.count(),0);
 }
 model.context.power={main:true,engine:true};model.context.role='PASSENGER';await page.waitForTimeout(230);assert.equal(await hot.count(),0);
 model.context.role='PILOT';model.context.lamps.misl='MAJOR_FLASHING';await page.waitForTimeout(280);assert.equal(await hot.count(),0);
 model.context.lamps.misl='NOMINAL';allow=false;await phase('一键关闭','power');await hot.click();await page.waitForTimeout(110);assert.deepEqual(calls,['ready','engine','power']);
 // Parked Galaxy, powered weapons but no live flight systems. Test the actual
 // mobile projection, DOM and touch handler, including an engine-only echo.
 allow=true;
 model.context.power={main:true,engine:false,weapon:true,life:false,cooling:true,gravity:false,sensors:false,shield:false,shieldGen:false,emitters:false};
 Object.assign(model.context.lamps,{pwr:'NOMINAL',qdrv:'OFF',radr:'OFF',thr:'OFF'});
 model.control.keys=['ready','power','atc'];
 await phase('一键启动','ready');
 await hot.waitFor();await snap('galaxy-cold');
 const status=page.locator('.flight-notice:visible b');
 assert.doesNotMatch((await status.allTextContents()).join(''),/允许触控/);
 const before=calls.length;
 await hot.click();
 await page.waitForFunction(()=>[...document.querySelectorAll('.ready-button')].some(b=>b.offsetWidth&&b.disabled));
 model.context.power.engine=true;model.context.lamps.thr='NOMINAL';
 await page.waitForTimeout(300);
 assert.equal(await hot.getAttribute('data-command'),'ready');
 assert.equal(await hot.isDisabled(),true);
 await hot.evaluate(b=>{b.click();b.click()});
 await snap('galaxy-pending');
 assert.deepEqual(calls.slice(before),['ready']);
 await phase('一键启动','ready');
 assert.equal(await hot.isDisabled(),false);
 assert.deepEqual(calls.slice(before),['ready']);
 await status.filter({hasText:'整船启动未确认'}).waitFor();
 await hot.click();await page.waitForTimeout(240);
 assert.deepEqual(calls.slice(before),['ready','ready']);
 Object.assign(model.context.power,{life:true,sensors:true,shield:true,shieldGen:true,emitters:true});
 model.control.keys=['power','engine','atc'];model.context.lamps.radr='NOMINAL';
 await phase('一键关闭','power');await snap('galaxy-live');
 assert.doesNotMatch((await status.allTextContents()).join(''),/启动未确认/);
 await hot.click();await page.waitForTimeout(230);
 assert.deepEqual(calls.slice(before),['ready','ready','power']);
 model.context.power={main:false,engine:false};model.control.keys=['ready','power'];
 await phase('一键启动','ready');
 console.log('preflight tests passed',calls);

 assert.deepEqual(errors,[]);
 }finally{clearInterval(t);host.stop();await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,340),e.stack?.split('\n').slice(-2));process.exitCode=1})
