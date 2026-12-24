// Optional real-browser integration. No game process, physical controls or saved player accounts.
'use strict';
const {chromium}=require('../../star-big-title-0.3.0/node_modules/playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const src=path.resolve(process.env.MERIDIAN_TEST_APP||path.join(__dirname,'../app'),'src');
const {MobileHost}=require(path.join(src,'mobile-host.cjs'));
const {miningLog}=require(path.join(src,'mining-log.cjs'));
const ref=require(path.join(src,'mining-reference.cjs'));
const {shipProfile}=require(path.join(src,'telemetry/ship-profile.cjs'));
const core=require(path.join(src,'renderer/v5/mining-core.js'));
const snaps=process.env.SL_TEST_IMAGES;
const fixture={version:'5.0',at:1,heads:core.heads.map((_,i)=>[1000+10*i,-10,i===3?3:2,5]),
 passive:Array.from({length:18},(_,i)=>[i+1,0]),extraPower:Array(10).fill(5),partResistance:Array(30).fill(0),
 patches:Array.from({length:6},()=>[0,0,0]),surge:[20,0,1,4,3],ore:{}};
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sl-mine-ui-'));
 let journal=miningLog(dir),seq=0,model,loop,page,browser;
 const errors=[],calls=[],packets=[];
 function ship(className,name,op='COMBAT'){
  const s={className,name};
  model={source:'live',flags:{hasVehicle:true,landed:true},ship:{...s,...shipProfile(s)},
   context:{role:'PILOT',motion:'SEATED',game:'IN_GAME',op,lamps:{misl:'NOMINAL'},gear:'DEPLOYED',landedKnown:true,power:{engine:false,main:false}},
   flight:{speedMps:0,altitude:1480,radarAltitude:0,masterMode:'SCM',heading:75},
   resources:{h2:76,qf:54},defense:{hull:92,shield:84,faces:[100,74,82,81]},
   location:{map:{system:'stanton',body:'Crusader',place:'Orison',level:'site',zh:'奥里森'}},
   quantum:{state:'IDLE'},miningHeads:[],weapons:{countermeasures:[]},telemetry:{serverFps:24,ping:42}}
 }
 let pin='auto';
 ship('ARGO_MOLE_Teach','MOLE');
 model.location.map={system:'stanton',body:'Hurston',place:'Hurston',level:'planet',zh:'赫斯顿'};
 const host=new MobileHost({permitted:()=>false,press:k=>calls.push(k),
  pinView:view=>{pin=view;return true},
  state:()=>({unit:'phone',demo:false,kind:'connected',tour:false,displayPrefs:{boot:0,language:'zh',phonePage:pin}}),
  mineLog:input=>{
   const result=journal.forModel(input,model,ref.read());
   packets.push({kind:input?.preset?'preset':input?'observation':'load',bytes:Buffer.byteLength('mine:'+JSON.stringify(input)),error:result.error});
   return result
  }});
 try{
  if(process.env.SL_TEST_DB){
   fs.copyFileSync(process.env.SL_TEST_DB,path.join(dir,'mining-50.json'));ref.init(dir);assert.ok(ref.read()?.heads)
  }else ref.read=()=>fixture;
  await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0);
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless:true,args:['--disable-gpu','--disable-background-networking']});
  page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true});
  page.on('pageerror',e=>{errors.push(e.message);console.log('page error',e.message)});
  page.setDefaultTimeout(5400);
  loop=setInterval(()=>{model.timestamp=Date.now();model.frameSeq=String(++seq);host.frame(model)},75);
  const sl=s=>page.locator(s+':visible').first(),fit=s=>sl('.mine-calc .mc-screen-fit '+s);
  const f=k=>fit('[data-f="'+k+'"]'),button=n=>fit('[data-mount="'+n+'"]');
  const set=(k,v)=>f(k).selectOption(String(v)),part=(n,id)=>fit('[data-component="'+n+'"]').selectOption(String(id));
  const snap=async name=>{
   await page.waitForTimeout(240);
   if(snaps)await page.screenshot({path:path.join(snaps,'mine-'+name+'.png')});
   const clipped=await page.evaluate(()=>[...document.querySelectorAll('.mine-calc .mc-page,.mine-calc footer,.mine-calc .mc-presets button,.mine-calc .mc-mounts button')]
    .filter(n=>n.offsetWidth&&n.scrollWidth>n.clientWidth+2).map(n=>[n.className,n.scrollWidth,n.clientWidth]));
   assert.deepEqual(clipped,[],name+' has horizontal overflow '+JSON.stringify(clipped))
  };
  async function enter(check=false){
   await page.waitForSelector('#link.ready',{state:'attached',timeout:10000});
   await page.evaluate(()=>{document.querySelector('#tip').hidden=true});
   if(check){
    const height=async(key,value)=>{
     await page.waitForFunction(([k,v])=>document.querySelector('#phone-altitude-key')?.textContent===k&&document.querySelector('#phone-altitude')?.textContent===v,[key,value]);
     assert(await page.locator('#phone-altitude-panel').isVisible())
    };
    await height('AGL','0');
    delete model.flight.radarAltitude;await height('ALT','1.48');await snap('alt-844');
    delete model.flight.altitude;await height('AGL','—');
    model.flight.altitude=1450;model.flight.radarAltitude=25;await height('AGL','25');
    assert.deepEqual(await page.evaluate(()=>{
     const k=FlightStatus.altimeter(),tick=(t,n,a=1480)=>k({altitude:a,radarAltitude:n},'mole',t).compact;
     return [tick(0,410),tick(53),tick(248,420),tick(340),tick(490,425),tick(739,425),tick(740,425),tick(900,-1,-125),tick(935,40),tick(985,3.4e38,3.4e38)];
    }),['AGL 410 m','ALT 1.48 km','ALT 1.48 km','ALT 1.48 km','ALT 1.48 km','ALT 1.48 km','AGL 425 m','ALT -125 m','AGL 40 m','AGL —']);
   }
   await sl('.cockpit [title*="PAGES"]').click();
   await sl('button[data-page="work"]').click();
   if(check){
    await sl('.ops-manual input').fill('8570');
    if(ref.read().signatures){
     await page.waitForFunction(()=>/Aluminium × 2.*刚玉/.test(document.querySelector('.ops-manual output').textContent));
     await snap('signal-844');
     await sl('.rs-list').click();
     assert.equal(await page.locator('.rs-grid button:visible').count(),26);
     await sl('.rs-grid button:has-text("4285")').click();
     assert.equal(await sl('.ops-manual input').inputValue(),'4285')
    }else await page.waitForFunction(()=>/待更新/.test(document.querySelector('.ops-manual output').textContent));
    delete model.flight.radarAltitude;
    await page.waitForFunction(()=>document.querySelector('.ops-bottom b').textContent.includes('ALT 1.45 km'));
   }
   await sl('.mc-launch').click();await sl('.mc-tabs [data-tool="1"]').click();
   await f('fithead').waitFor();await page.waitForTimeout(200)
  }
  const save=async (copy=false)=>{
   await page.waitForTimeout(380);
   await fit(copy?'.mc-copy':'.mc-store').click();
   await page.waitForFunction(()=>[...document.querySelectorAll('.mine-calc footer span')].some(n=>n.offsetWidth&&n.textContent.includes('已保存预设')))
  };
  await page.goto(host.invite().url);await enter(true);
  if(ref.read().hosts){
   await sl('.mc-tabs [data-tool="2"]').click();
   const select=k=>sl('.mine-calc [data-f="'+k+'"]');
   assert.equal(await select('region').inputValue(),'Hurston');
   const rocks=page.locator('.mc-rock:visible');
   await select('find').selectOption('Corundum');
   assert.equal(await rocks.count(),1);
   assert.match(await rocks.first().textContent(),/赫斯顿.*铝矿岩.*4285/);await snap('hurston-844');
   await sl('.mc-rock-scope button:has-text("查周边")').click();
   assert.equal(await select('body').inputValue(),'Hurston');
   assert.equal(await select('find').inputValue(),'Corundum');
   const places=await rocks.evaluateAll(nodes=>nodes.map(n=>n.dataset.site));
   assert.deepEqual(places.sort(),['Aberdeen','Arial','HUR-L1','HUR-L2','HUR-L4','HUR-L5','Hurston','Ita','Magda'].sort());
   assert.match(await sl('.mc-rock[data-site="HUR-L2"]').textContent(),/坚贞梦想站.*4225/);
   await snap('nearby-844');
   for(const [width,height] of [[390,844],[667,375],[1280,720]]){
    await page.setViewportSize({width,height});await snap('nearby-'+width);
   }
   await page.setViewportSize({width:844,height:390});
   for(const method of ['hand','roc']){
    await select('method').selectOption(method);
    assert.equal(await select('find').inputValue(),'');
    assert.equal(await page.locator('.mine-calc [data-f="find"] option[value="Corundum"]').count(),0)
   }
   await select('method').selectOption('ship');
   await sl('.mc-rock-scope button:has-text("当前位置")').click();
   assert.equal(await select('region').inputValue(),'Hurston');
   await sl('.mc-tabs [data-tool="1"]').click()
  }
  assert.equal(await f('fithead').inputValue(),'1');assert.equal(await button(0).getAttribute('aria-pressed'),'true');
  assert.equal(await fit('[data-crew="false"]').getAttribute('aria-pressed'),'true');
  await fit('[data-crew="true"]').click();
  await set('fithead',3);await part(0,2);await part(1,3);await part(2,4);
  await button(1).click();await set('fithead',1);await part(0,4);
  await button(2).click();await set('fithead',1);await part(1,1);await fit('[data-sim="1"]').check();
  const beam=n=>fit('[data-beam="'+n+'"]');
  const ceiling=async()=>Number(await fit('[data-limit="active"]').getAttribute('data-kg'));
  const all=await ceiling();await beam(0).click();const wings=await ceiling();
  assert.ok(all>wings&&wings>0);assert.equal(await fit('.mc-beam-list').locator(':scope > div').count(),2);
  await f('presetName').fill('夜班 · 三矿头');await save();
  const stored=()=>JSON.parse(fs.readFileSync(path.join(dir,'mining-presets.json'),'utf8'));
  const hull=core.shipKey(model.ship);
  const p=stored()[hull][0];assert.equal(p.name,'夜班 · 三矿头');
  assert.deepEqual([p,...p.wings].map(x=>x.parts),[[2,3,4],[4,0],[0,1]]);
  assert.equal(p.selected,2);assert.ok(!('enabled' in p.wings[1]));
  assert.equal(p.beams,6);assert.equal(p.crew,true);assert.deepEqual(p.simSlots,[0,0,2]);
  await snap('wings-844');
  await beam(0).click();assert.equal(await ceiling(),all);
  await snap('triple-844');
  await button(0).click();await f('presetName').fill('深层作业');await save(true);
  assert.equal(await f('id').inputValue(),'2');
  await f('presetName').fill('深层作业 · 二组');await save();
  await set('id',1);
  assert.equal(await f('presetName').inputValue(),p.name);assert.equal(await ceiling(),wings);
  assert.equal(await button(2).getAttribute('aria-pressed'),'true');
  await button(1).click();assert.equal(await fit('[data-component="0"]').inputValue(),'4');
  await sl('.mc-tabs [data-tool="0"]').click();await sl('.mc-screen-scan [data-mount="0"]').click();
  assert.equal(await sl('.mc-screen-scan [data-f="head"]').inputValue(),'3');
  await snap('scan-844');
  await sl('.mc-tabs [data-tool="1"]').click();
  for(const [width,height] of [[390,844],[320,693],[667,375],[932,430],[1280,720]]){
   await page.setViewportSize({width,height});await snap('triple-'+width)
  }
  await page.setViewportSize({width:844,height:390});
  journal=miningLog(dir);
  await page.reload();await enter();
  assert.equal(await f('presetName').inputValue(),'深层作业 · 二组');assert.equal(await f('id').inputValue(),'2');
  assert.equal(await f('fithead').inputValue(),'3');
  assert.equal(await ceiling(),all);
  await set('id',1);assert.equal(await ceiling(),wings);
  await fit('[data-crew="false"]').click();assert.equal(await beam(1).isVisible(),false);
  await f('presetName').fill('右舷 · 单采');await save(true);
  journal=miningLog(dir);await page.reload();await enter();
  assert.equal(await f('presetName').inputValue(),'右舷 · 单采');
  assert.equal(await fit('[data-crew="false"]').getAttribute('aria-pressed'),'true');
  await set('id',1);assert.equal(await ceiling(),wings);
  await button(2).click();assert.equal(await fit('[data-sim="1"]').isChecked(),true);
  assert.equal(await fit('[data-component="1"]').inputValue(),'1');
  ship('MISC_Prospector','Prospector','QUANTUM_NAVIGATION');
  await page.waitForTimeout(600);
  if(!await f('fithead').isVisible())await enter();
  assert.equal(await f('fithead').inputValue(),'0');assert.equal(await button(0).isVisible(),false);
  await f('presetName').fill('单人勘探');await save();await snap('single-844');
  assert.equal(stored().prospector[0].name,'单人勘探');
  assert.deepEqual(stored()[hull].find(x=>x.id===p.id),p);
  assert.equal(fs.existsSync(path.join(dir,'mining-50.jsonl')),false);
  assert.deepEqual(errors,[]);assert.deepEqual(calls,[]);
  // A pilot on a different hull can plan an owned miner. No command is sent.
  ship('RSI_Polaris','Polaris');
  const planner=async()=>{
   await page.waitForSelector('#link.ready',{state:'attached',timeout:9000});
   await page.evaluate(()=>{document.querySelector('#tip').hidden=true});
   if(pin==='auto'){
    await sl('.cockpit [title*="PAGES"]').click();
    const choices=sl('.sl-panel-lock select');
    await snap('pin-844')
    assert.equal(await choices.locator('option').count(),8)
    await choices.selectOption('mining')
   }
   await sl('.mc-launch').click();await sl('.mc-tabs [data-tool="1"]').click();
   await f('fitShip').waitFor();await page.waitForTimeout(460)
   assert.equal(pin,'mining')
  }
  await page.reload();await planner();
  assert.equal(await f('fitShip').locator('option').count(),core.plannedHulls().length+1);
  await set('fitShip','mole');await page.waitForTimeout(465);
  await fit('[data-crew="true"]').click();await beam(0).click();
  await f('presetName').fill('北极星 · 双侧联采');await save();
  await snap('planned-mole')
  const planned=stored().mole[0]
  assert.equal(planned.beams,6);assert.equal(planned.crew,true)
  assert.ok(!('polaris' in stored()))
  await set('fitShip','prospector');await page.waitForTimeout(482);
  assert.equal(await f('presetName').inputValue(),'单人勘探');
  await f('presetName').fill('换船备选 · 单采');await save(true);
  assert.equal(stored().prospector[0].name,'换船备选 · 单采')
  await set('fitShip','mole');await page.waitForTimeout(488)
  assert.equal(await f('presetName').inputValue(),planned.name)
  await sl('.mc-tabs [data-tool="3"]').click();
  assert.ok(await sl('.mc-undo').isDisabled())
  assert.equal(await page.locator('.mine-calc .mc-save [data-result]:enabled').count(),0)
  assert.equal(journal.forModel({plan:'mole',undo:1},model,ref.read()).error,'invalid')
  assert.equal(journal.forModel({plan:'polaris'},model,ref.read()).error,'invalid')
  journal=miningLog(dir);await page.reload();await planner();
  assert.equal(await f('fitShip').inputValue(),'mole')
  assert.equal(await f('presetName').inputValue(),planned.name)
  assert.equal(await fit('[data-crew="true"]').getAttribute('aria-pressed'),'true');
  assert.equal(await beam(0).getAttribute('aria-pressed'),'false')
  assert.equal(await beam(1).getAttribute('aria-pressed'),'true')
  assert.equal(await beam(2).getAttribute('aria-pressed'),'true')
  for(const [width,height] of [[390,844],[667,375],[1280,720]]){
   await page.setViewportSize({width,height});await snap('planned-'+width);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(calls,[]);
  const beforeDelete=stored();
  const removeFit=async cancel=>{
   await page.waitForTimeout(460);
   await fit('.mc-drop').click();
   await sl('.mc-confirm').waitFor();
   if(cancel)await snap('confirm');
   await sl(cancel?'.mc-confirm button:first-of-type':'.mc-confirm-drop').click();
   await page.waitForTimeout(520)
  };
  await removeFit(true);assert.deepEqual(stored(),beforeDelete);
  await removeFit(false);assert.equal((stored().mole||[]).some(x=>x.id===planned.id),false);
  assert.deepEqual(stored().prospector,beforeDelete.prospector);
  journal=miningLog(dir);await page.reload();await planner();
  assert.notEqual(await f('presetName').inputValue(),planned.name);
  assert.equal(await f('fitShip').inputValue(),'mole');
  await set('fitShip','prospector');await page.waitForTimeout(490);
  for(let j=0;j<beforeDelete.prospector.length;j++)await removeFit(false);
  assert.equal(stored().prospector,undefined);assert(await fit('.mc-drop').isDisabled());
  assert.equal(await f('presetName').inputValue(),'');
  await sl('.mc-tabs [data-tool="2"]').click();
  for(const [w,h] of [[844,390],[667,375],[1340,600],[390,844],[320,693]]){
   await page.setViewportSize({width:w,height:h});await snap('filters-'+w);
   const boxes=await page.locator('.mc-filters label:visible').evaluateAll(ns=>ns.map(n=>[n.scrollWidth-n.clientWidth,n.querySelector('select').getBoundingClientRect().top]));
   if(w>h)assert.equal(new Set(boxes.map(z=>z[1])).size,1);
   assert(boxes.every(b=>b[0]<=2),JSON.stringify([w,boxes]));
  }
  console.log('Mining UI passed. Ships:',Object.keys(stored()),'presets:',packets.filter(x=>x.kind==='preset').length);
 }catch(e){
  if(snaps&&page)await page.screenshot({path:path.join(snaps,'mine-error.png')}).catch(()=>{});
  console.log('mining packets',packets);throw e
 }finally{
  clearInterval(loop);host.stop();await browser?.close();fs.rmSync(dir,{recursive:true,force:true})
 }
})().catch(e=>{console.error(e.stack?.slice(0,950));process.exitCode=1});
