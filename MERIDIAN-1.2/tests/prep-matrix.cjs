// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
const {chromium}=require('../../star-big-title-0.3.0/node_modules/playwright-core');
const path=require('node:path');
const {MobileHost}=require('../app/src/mobile-host.cjs');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const calls=[];let allow=true;
 const host=new MobileHost({permitted:()=>allow,press:k=>{calls.push(k);return "OK"},state:()=>({demo:false,kind:'connected',tour:false})});
 await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0);
 const browser=await chromium.launch({executablePath:(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'),headless:true});
 const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('pageerror',e.message)});page.on('console',m=>console.log('browser',m.type(),m.text()));page.on('response',r=>{if(r.status()>=400)console.log('response',r.status(),new URL(r.url()).pathname)});
 let model={source:'live',flags:{hasVehicle:true,landed:false},ship:{name:'RSI Constellation Andromeda',manufacturer:'Roberts Space Industries',makerKey:'rsi',role:'Medium Freight / Gun Ship',cargoScu:96},flight:{speedMps:268,altitude:1480,radarAltitude:1240,masterMode:'NAV',heading:75},context:{gear:'RETRACTED',door:'CLOSED',doorLock:'LOCKED',armistice:false,landedKnown:true,lamps:{misl:'NOMINAL'}},resources:{h2:76,qf:54},defense:{hull:92,shield:84,faces:[100,74,82,81]},quantum:{state:'IDLE'},location:{map:{system:'stanton',body:'Crusader',place:'Orison'}},weapons:{countermeasures:[{type:'DECOY',amount:24},{type:'NOISE',amount:5}]},telemetry:{serverFps:24,ping:42}};
 model.ship={name:'RSI Galaxy',manufacturer:'Roberts Space Industries',makerKey:'rsi',nameZh:'银河',nameEn:'Galaxy',size:'Large',role:'Modular',cargoScu:64};
 model.flags.landed=true;model.context={...model.context,role:'PILOT',motion:'SEATED',game:'IN_GAME',op:'COMBAT',gear:'DEPLOYED',power:{engine:false,main:false},armistice:false,landedKnown:true};model.flight.masterMode='SCM';model.flight.speedMps=0;
 model.control={keys:['ready','engine','power','atc','dock','cargo'],token:'1-1-'+Date.now()};model.bootMs=0;model.location.map.zh='奥里森';model.location.map.level='site';
 let seq=0;
 const t=setInterval(()=>host.frame({...model,frameSeq:String(++seq),timestamp:Date.now()}),60);
 try{
 await page.goto(host.invite().url);
 await page.waitForSelector('.ready-button:visible',{timeout:7000});await page.evaluate(()=>{document.querySelector('#tip').hidden=true;ShipBoot.stop()});
 await page.waitForTimeout(1700);
 let cases=0;const problems=[];
 for(const [width,height,insets,name] of [[875,400,'0 0 23px 45px','android'],[956,440,'0 62px 20px','iphone'],[440,956,'62px 0 20px','portrait'],[812,375,'0 44px 21px','x'],[875,400,'18px 4px 18px 42px','curve'],[360,740,'26px 0 24px','compact'],[740,360,'0 20px 0 40px','small'],[1280,720,'0','pad'],[390,844,'47px 0 34px','phone']]){
  await page.setViewportSize({width,height});await page.evaluate(s=>{document.getElementById('limits').style.padding=s;window.dispatchEvent(new Event('resize'))},insets);await page.waitForTimeout(170);
  const [n,issues]=await page.evaluate(()=>{
   const c=document.querySelector('.cockpit'),b=c.querySelector('.ready-button'),rect=s=>c.querySelector(s).getBoundingClientRect(),t=['.brand-mark','#phone-ship','.ready-button','#phone-mode','#phone-server','#phone-ping','#phone-menu'];
   const family=[...Object.keys(Cockpit.brands),'default'],bad=[];const old=c.dataset.maker;
   for(const f of family){
    c.dataset.maker=f;
    const a=rect('.flight-head');
    for(const [i,q] of t.entries()){
     const r=rect(q);
     if(r.left<a.left-2||r.right>a.right+2||r.top<a.top-2||r.bottom>a.bottom+2||!r.width||!r.height)bad.push([f,q,'bounds']);
     for(const z of t.slice(i+1)){const s=rect(z);if(Math.min(r.right,s.right)-Math.max(r.left,s.left)>1&&Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>1)bad.push([f,q,z]);}
    }
    if(b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1)bad.push([f,'oversize']);
   }
   c.dataset.maker=old;return [family.length,bad]
  });
  cases+=n;if(issues.length)problems.push([name,issues.length,issues.slice(0,2)]);
  if(['android','iphone','compact','x','pad','portrait'].includes(name))await page.screenshot({path:path.join(require('node:os').tmpdir(),'precheck-'+name+'.png')});
 }
 console.log('cases',cases,'issues',JSON.stringify(problems));assert.equal(problems.length,0);

 assert.deepEqual(errors,[]);
 }finally{clearInterval(t);host.stop();await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,340),e.stack?.split('\n').slice(-2));process.exitCode=1})
