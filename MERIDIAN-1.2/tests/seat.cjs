// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
const {chromium}=require('../../star-big-title-0.3.0/node_modules/playwright-core');
const path=require('node:path');
const {MobileHost}=require('../app/src/mobile-host.cjs');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const host=new MobileHost({state:()=>({demo:false,kind:'connected',tour:false})});
 await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0);
 const browser=await chromium.launch({executablePath:(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'),headless:true});
 const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('pageerror',e.message)});page.on('console',m=>console.log('browser',m.type(),m.text()));page.on('response',r=>{if(r.status()>=400)console.log('response',r.status(),new URL(r.url()).pathname)});
 let model={source:'live',flags:{hasVehicle:true,landed:false},ship:{name:'RSI Constellation Andromeda',manufacturer:'Roberts Space Industries',makerKey:'rsi',role:'Medium Freight / Gun Ship',cargoScu:96},flight:{speedMps:268,altitude:1480,radarAltitude:1240,masterMode:'NAV',heading:75},context:{gear:'RETRACTED',door:'CLOSED',doorLock:'LOCKED',armistice:false,landedKnown:true,lamps:{misl:'NOMINAL'}},resources:{h2:76,qf:54},defense:{hull:92,shield:84,faces:[100,74,82,81]},quantum:{state:'IDLE'},location:{map:{system:'stanton',body:'Crusader',place:'Orison'}},weapons:{countermeasures:[{type:'DECOY',amount:24},{type:'NOISE',amount:5}]},telemetry:{serverFps:24,ping:42}};
 model.ship={name:'Origin 400i',manufacturer:'Origin Jumpworks',makerKey:'orig',role:'Expedition',cargoScu:42};
 const boarded={...model,bootMs:4550,ship:{name:'RSI Galaxy',manufacturer:'Roberts Space Industries',makerKey:'rsi',nameZh:'银河',nameEn:'Galaxy',size:'Large'},context:{...model.context,motion:'SEATED',role:'PILOT'}};
 model={...model,flags:{hasVehicle:false},ship:null,context:{game:'IN_GAME',motion:'SEATED'},reports:[{id:'seat-01',code:'seatOn'}]};
 let seq=0;
 const t=setInterval(()=>host.frame({...model,frameSeq:String(++seq),timestamp:Date.now()}),60);
 try{
 await page.goto(host.invite().url);
 await page.waitForSelector('#link.ready',{state:'attached',timeout:8000});
 const set=()=>page.evaluate(()=>({boot:!document.querySelector('.ship-boot').hidden,seat:!document.querySelector('.flight-notice').hidden&&document.querySelector('.flight-notice').innerText.includes('落座')}));
 const samples=[];
 for(let j=0;j<14;j++){samples.push(await set());await page.waitForTimeout(120)}
 model=boarded;
 for(let j=0;j<83;j++){if(j===9)await page.locator('.ship-boot').click({position:{x:51,y:56},timeout:1800});samples.push(await set());if(samples.at(-1).seat)break;await page.waitForTimeout(85)}
 const firstBoot=samples.findIndex(o=>o.boot),lastBoot=samples.findLastIndex(o=>o.boot),firstSeat=samples.findIndex(o=>o.seat);
 console.log({firstBoot,lastBoot,firstSeat});assert.ok(firstBoot>=14&&lastBoot>firstBoot&&firstSeat>lastBoot);
 assert.equal(await page.locator('#phone-faces > div').count(),4);model.defense.faces=[100,74,30,81];
 await page.waitForTimeout(190);const hit=await page.locator('#phone-faces>div').evaluateAll(n=>n.map(x=>!!x.dataset.hitAt));
 console.log('hit',hit);assert.deepEqual(hit,[false,false,true,false]);model.defense.faces=[100,74,50,81];model.defense.hull=34;
 await page.waitForTimeout(270);assert.equal(await page.locator('#phone-hull').evaluate(el=>el.closest('.meter').dataset.health),'34');
 assert.deepEqual(errors,[]);
 }finally{clearInterval(t);host.stop();await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,300),e.stack?.split('\n').slice(-2));process.exitCode=1})
