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
 let seq=0;
 const t=setInterval(()=>host.frame({...model,frameSeq:String(++seq),timestamp:Date.now()}),60);
 try{
 await page.goto(host.invite().url);
 await page.waitForFunction(()=>document.querySelector('#phone-speed')?.textContent==='268',null,{timeout:8000});
 clearInterval(t);
 await page.evaluate(()=>{window.monitor.onControl(()=>{});document.querySelector('#tip').hidden=true});
 const issues=[];let count=0;
 for (const [width,height,insets,name]of [[875,400,'0 0 23px 45px','android'],[956,440,'0 62px 20px','iphone'],[440,956,'62px 0 20px','portrait'],[812,375,'0 44px 21px','x'],[875,400,'18px 45px 18px 0','curve'],[360,740,'30px 16px 20px 16px','hua']]){
  await page.setViewportSize({width,height});
  const data=await page.evaluate(insets=>{
    document.getElementById('limits').style.padding=insets;window.dispatchEvent(new Event('resize'));
    const all=[],el=document.querySelector('.ship-boot'),dims=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right-innerWidth,r.bottom-innerHeight].every(q=>Math.abs(q)<.51)};
    const list=[...Object.keys(Cockpit.brands),'default','mx'];
    const panel=document.querySelector('.cockpit');panel.hidden=false;
    for(const id of list){
     const makerKey=id==='mx'?'mrai':id;
     const ship={name:id==='mx'?'Guardian MX':id==='orig'?'Origin 400i':id==='gama'?'Syulen':'Constellation Andromeda',makerKey};
     ShipBoot.launch(ship,performance.now(),4500);panel.dataset.maker=makerKey;
     for(const anim of el.getAnimations({subtree:true})){anim.pause();anim.currentTime=1900}
     const f=el.querySelector('.boot-face').getBoundingClientRect();
     // The Crusader plaque sits on the left bulkhead in landscape.
     const plaque=makerKey==='crus'&&innerWidth/innerHeight>1.39;
     const aligned=plaque?Math.abs(f.x-innerWidth*.081)<.7&&f.right<innerWidth*.5:Math.abs(f.x+f.width/2-innerWidth/2)<.7;
     const safe=el.dataset.maker===makerKey&&dims(el)&&dims(panel)&&aligned&&f.width>0&&f.height>0;
     const rails=el.querySelector('.boot-rails').getBoundingClientRect(),footer=el.querySelector('.boot-footer').getBoundingClientRect();
     if(!safe||footer.height&&rails.height&&rails.bottom>footer.top+.51)all.push([id,safe,rails.bottom,footer.top]);
    }
    ShipBoot.stop();Departure.update(true,null);panel.hidden=true;
    if(!dims(document.querySelector('.departure')))all.push(['clock']);
    return [list.length,all]
  },insets);
  count+=data[0];if(data[1].length)issues.push([name,data[1].slice(0,4)]);
  await page.waitForTimeout(150);await page.screenshot({path:path.join(require('node:os').tmpdir(),'时钟测试-'+name+'.png')});
 }
 console.log('cases',count,'defects',JSON.stringify(issues));assert.deepEqual(issues,[]);assert.deepEqual(errors,[]);
 }finally{clearInterval(t);host.stop();await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,280),e.stack?.split('\n').slice(-2));process.exitCode=1})
