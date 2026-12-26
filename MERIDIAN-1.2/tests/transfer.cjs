// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
const {chromium}=require('../../star-big-title-0.3.0/node_modules/playwright-core');
const path=require('node:path');
const {MobileHost}=require('../app/src/mobile-host.cjs');
const assert=require('node:assert/strict');
const root=process.env.SL_QA_CAPTURE||require('node:os').tmpdir();
(async()=>{
 const host=new MobileHost({state:()=>({demo:false,kind:'connected',tour:false})});
 await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0);
 const browser=await chromium.launch({executablePath:(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'),headless:true});

 const errors=[];
 const make=async(standalone,cookies=[])=>{
   const ctx=await browser.newContext({viewport:{width:440,height:956},userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',isMobile:true,hasTouch:true,locale:'zh-CN'});
   await ctx.addCookies(cookies);
   const p=await ctx.newPage();p.setDefaultTimeout(4500);
   p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(st=>Object.defineProperty(navigator,'standalone',{value:st}),standalone);return p
 };
 const done=async page=>{
  try{await page.waitForSelector('#link.ready',{state:'attached',timeout:8500})}
  catch(e){console.error('Pairing',await page.evaluate(()=>[document.hidden,document.querySelector('#hint')?.textContent,document.querySelector('#info')?.textContent]),errors);throw e}
 };
 // The browser now waits for the operator to choose a layout. Never
 // consume the pairing ticket or the transfer cookie on page load.
 const connect=async p=>{
  await p.waitForSelector('#sl-role-connect:visible');
  assert.equal(await p.locator('#sl-as-phone').getAttribute('aria-pressed'),'true');
  await p.click('#sl-role-connect');
 };
 const load=async p=>{await p.goto(host.origin);await connect(p);await p.waitForSelector('#sl-role-connect:visible');await p.waitForSelector('#manual:visible')};
 try{
   const sf=await make(false);await sf.goto(host.invite().url);await connect(sf);await done(sf);
   const before=host.session, cookies=await sf.context().cookies();
   assert.equal(cookies.length,1);assert.equal(cookies[0].path,'/display');assert.ok(!sf.url().includes('#'));assert.ok(cookies[0].value!==before.key);
   const home=await make(true,cookies);await home.goto(host.origin);await connect(home);await done(home);
   const after=host.session;assert.ok(after!==before);assert.equal(host.session.install,null);
   await sf.close();await home.close();
   const reopened=await make(true);const state=await (async()=>{return after})();
   // Separate isolated context simulates a replay of the original cookie.
   const bad=await make(true,cookies);await load(bad);assert.ok(host.session===state);
   const pin=host.invite();await connect(bad);await bad.waitForFunction(()=>/\d{6}/.test(document.getElementById('hint').innerText));
   assert.ok(host.approval&&host.ticket()===pin);
   assert.equal(host.decision(true,'x'),false);assert.equal(host.decision(true,host.approval.code),true);
   await done(bad);assert.ok(host.active&&host.session!==state);
   const saved=host.session;
   await bad.reload();await done(bad);assert.ok(saved===host.session&&!host.ticket());
   const tab=await bad.context().newPage();await tab.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}));await bad.close();await tab.goto(host.origin);await done(tab);assert.ok(host.session===saved);
   await load(reopened);await connect(reopened);await reopened.waitForSelector('#sl-role-connect:visible');assert.equal(host.session,saved);
   await reopened.screenshot({path:path.join(root,'苹果-连接恢复.png')});assert.deepEqual(errors,[]);
   console.log('PASS Safari cookie-only migration, single use, independent PC confirmation, reload, stored standalone resume, refusal without invitation');
 }finally{host.stop();await browser.close()}
})().catch(e=>{console.error(e.name,e.message.split('\n')[0],e.stack.split('\n').slice(-2));process.exit(1)})
