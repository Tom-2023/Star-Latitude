'use strict';

const {test}=require('node:test');
const {once}=require('node:events');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const WS=require(require.resolve('ws',{paths:[path.resolve(__dirname,'../../MERIDIAN-1.2/app')]}));
const {chromium}=require('../../star-big-title-0.3.0/node_modules/playwright-core');
const {hardware}=require('./adapter.cjs');

test('packaged bilingual property inspectors, 256–422 px, transient pairing, no external requests',async t=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  t.after(()=>b.close());
  const vendor=new WS.Server({host:'127.0.0.1',port:0});
  t.after(()=>{for(const c of vendor.clients)c.terminate();vendor.close();});
  await once(vendor,'listening');
  for (const family of ['streamdeck','streamdock']) for(const lang of ['zh','en']) {
    const page=await b.newPage();
    const errors=[],received=[],network=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text());});
    page.on('request',r=>{if(!r.url().startsWith('file:'))network.push(r.url());});
    const dist=(family==='streamdock'?process.env.SL_QA_STREAMDOCK_DIST:process.env.SL_QA_STREAMDECK_DIST)||path.join(__dirname,'dist');
    const root=path.join(dist,family==='streamdock'?'packed':'styled',hardware(family)+'.sdPlugin');
    const capture=process.env.SL_QA_CAPTURE||path.join(__dirname,'dist');
    const id='key-0',action=hardware(family)+'.key';
    const testData={family,paired:false,status:'unpaired',model:family==='streamdeck'?'Stream Deck +':'MiraBox N4 Pro',
      rows:2,cols:family==='streamdeck'?4:5,dials:4,page:0,pages:0,kind:'key',index:0};
    await page.goto(pathToFileURL(path.join(root,'inspector.html')).href);
    const awaiting=once(vendor,'connection');
    await page.evaluate(args=>window.connectElgatoStreamDeckSocket(...args),
      [String(vendor.address().port),id,'registerPropertyInspector',JSON.stringify({application:{language:lang}}),JSON.stringify({action,context:id})]);
    const [socket]=await awaiting;
    socket.on('message',s=>{
      const msg=JSON.parse(s);
      received.push(msg);
      if(msg.event==='sendToPlugin') {
        const fx=msg.payload.type==='stripMode'&&family==='streamdock';
        const paired=fx||msg.payload.type==='pair' && msg.payload.code==='123456';
        const stripMode=paired&&family==='streamdock'?(fx?msg.payload.mode:'dynamic'):undefined;
        socket.send(JSON.stringify({event:'sendToPropertyInspector',context:id,action,
          payload:{...testData,paired,stripMode,status:paired?'connected':'unpaired',type:'status',page:paired?1:0,pages:paired?3:0}}));
      }
    });
    await page.waitForFunction(()=>document.querySelector('#key').textContent.includes('×'),null,{timeout:2500});
    assert.equal(await page.locator('option[value^="n4"]').count(),family==='streamdock'?2:0);
    await page.selectOption('#profile','manual');
    for(const width of [256,326,422]) {
      await page.setViewportSize({width,height:490});
      const overflow=await page.evaluate(()=>[...document.querySelectorAll('input,button,select,p,main')].filter(n=>n.offsetWidth&&(n.getBoundingClientRect().right>innerWidth+1||n.scrollWidth>n.clientWidth+3)).map(n=>n.id||n.className));
      assert.deepEqual(overflow,[]);
    }
    await page.setViewportSize({width:336,height:466});
    await page.screenshot({path:path.join(capture,family+'-'+lang+'-setup.png')});
    await page.fill('#pin','12bad');
    assert.equal(await page.isDisabled('#submit'),true);
    await page.fill('#pin','123456');
    await page.click('#submit');
    await page.locator('#forget').waitFor({state:'visible',timeout:2600});
    assert.equal(await page.inputValue('#pin'),'');
    const secrets=await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage,document.body.innerText]));
    assert.ok(!secrets.includes('123456'));
    assert.equal(received.length,3);
    assert.equal(received[2].payload.type,'pair');
    assert.equal(received[2].payload.profile,'manual');
    await page.setViewportSize({width:336,height:278});
    await page.screenshot({path:path.join(capture,family+'-'+lang+'-linked.png')});
    assert.equal(await page.isVisible('#stripmode'),family==='streamdock');
    if(family==='streamdock'){
      for(const [i,mode] of ['icons','dynamic'].entries()){
        await page.setViewportSize({width:256,height:326});
        assert.ok(await page.locator('#stripmode').evaluate(el=>el.offsetWidth&&el.getBoundingClientRect().right<=256&&el.scrollWidth<=el.clientWidth+1));
        await page.click('#stripmode');
        await page.waitForFunction(mode=>document.querySelector('#stripmode').dataset.mode!==mode,mode,{timeout:2000});
        assert.deepEqual(received[3+i].payload,{type:'stripMode',mode});
      }
    }
    await page.click('#forget');
    await page.locator('#pin').waitFor({state:'visible',timeout:2600});
    assert.equal(received[family==='streamdock'?5:3].payload.type,'forget');
    assert.equal(await page.isVisible('#stripmode'),false);
    assert.deepEqual(network,[]);
    assert.deepEqual(errors,[]);
    await page.close();
  }
});
