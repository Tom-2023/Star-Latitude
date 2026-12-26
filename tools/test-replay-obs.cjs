'use strict'
// Local-only end-to-end test and footage of the actual OBS browser layer.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os'),http=require('node:http')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const source=require('../star-big-title-0.3.0/src/obs-source.cjs')
const out=path.resolve(process.env.SL_QA_CAPTURE||'out/qa1226')
fs.mkdirSync(out,{recursive:true})
async function timeout(fn,max=2200){
 const deadline=Date.now()+max;while(!await fn()){if(Date.now()>deadline)throw Error('operation timed out');await new Promise(r=>setTimeout(r,35))}
}
async function check(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sl-obs-'))
 let obs=source.create({dir,portNumber:0})
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 try{
  assert.equal(obs.local(),true);assert.equal(obs.url(),'');assert.equal(obs.read().ready,false)
  assert.equal(await obs.route('bogus'),false);assert.equal(await obs.route('both'),true)
  const url=obs.url(),base=url.split('#')[0],key=url.split('#')[1]
  assert.equal(key.length,48);assert.ok(!JSON.stringify(obs.read()).includes(key))
  const get=(p,headers={})=>new Promise((resolve,reject)=>{
   http.get(base+p,{headers},r=>{r.resume();resolve(r.statusCode)}).on('error',reject)
  })
  for(const [p,code,h] of [['',200],['overlay.js',200],['data/logo-rsi.svg',200],['data/locations.json',404],['passphrase.cjs',404],['events',403],['events',403,{Authorization:'Bearer wrong'}],['events',404,{Host:'another.local',Authorization:'Bearer '+key}],['events',404,{Origin:'https://example.com',Authorization:'Bearer '+key}],['events',404,{'Sec-Fetch-Site':'cross-site',Authorization:'Bearer '+key}]])assert.equal(await get(p,h),code,p)
  assert.ok(!JSON.stringify(source.card({title:'ORISON',ship:'private',mission:{kind:'site',title:'private',objective:'private'},nextCard:{raw:'private'}})).includes('private'))
  const page=await browser.newPage({viewport:{width:1440,height:810}})
  const errors=[],requests=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>requests.push(r.url()))
  page.on('response',r=>{if(!r.ok()&&!r.url().endsWith('favicon.ico'))errors.push('status '+r.status()+' '+new URL(r.url()).pathname)})
  page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text().slice(0,90))})
  await page.goto(url)
  await timeout(()=>obs.read().clients===1)
  await page.screenshot({path:path.join(out,'replay-obs-blank.png'),omitBackground:true})
  const wait=t=>page.waitForTimeout(t)
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Emulation.setDefaultBackgroundColorOverride',{color:{r:13,g:34,b:47,a:1}})
  async function play(){
   for(const [idx,style] of ['original','cinematic','military','engineering'].entries()){
    const profile={titleStyle:style,titleWidth:style==='original'?85:81,titleX:style==='original'?50:5,titleY:style==='original'?50:52,detailScale:100,mode:'both',motionB:'new',motionC:'new',titleTiming:'short',titleSide:style==='military'?'right':'left',customPlacement:false}
    obs.publish('appearance',profile)
    obs.publish('title',{title:'ORISON',subtitle:'奥里森',time:'17:42',timeBasis:'reference',maker:'Roberts Space Industries',owner:'Crusader Industries',trail:[{zh:'十字军',en:'Crusader'}],id:idx})
    obs.caption({started:Date.now(),cues:[{at:0,until:2350,zh:'欢迎登舰 舰长',en:'Welcome aboard, Captain.'}]})
    await page.locator('#titles[data-style="'+style+'"]:visible').waitFor({timeout:2200})
    await page.locator('#obs-sub:visible').waitFor({timeout:2200})
    await wait(1320)
    const info=await page.evaluate(()=>({
     title:document.querySelector('#title').textContent,caption:document.querySelector('#obs-sub').textContent,
     src:[...document.images].every(img=>img.naturalWidth>0),
     audio:document.querySelector('audio').paused,
     valid:['#title','#obs-sub'].every(sel=>{const x=document.querySelector(sel).getBoundingClientRect();return x.x>=-1&&x.y>=-1&&x.right<=innerWidth+1&&x.bottom<=innerHeight+1})
    }))
    assert.ok(info.valid&&info.src&&info.audio&&info.title.replace(/\s+/g,'').includes('ORISON')&&info.caption.includes('Captain'),JSON.stringify(info))
    await page.screenshot({path:path.join(out,'replay-obs-'+style+'.png')})
    await wait(1000)
    obs.publish('clear-title');obs.caption(null)
    await wait(215)
    assert.equal(await page.locator('#titles:visible,#obs-sub:visible').count(),0)
   }
  }
  if(process.env.SL_RECORD_REVIEW)await require('./record-display.cjs')(page,'replay-obs',play)
  else await play()
  obs.publish('title',{id:23,title:'GATEWAY',subtitle:'星门',zoomMs:900,zoomDurationMs:1150,zoomFadeMs:500,nextCard:{title:'SECOND',subtitle:'第二张'}})
  obs.publish('zoom-time',[23,0]);await wait(320)
  assert.equal(await page.locator('#titles:visible').count(),1)
  obs.publish('clear-title')
  assert.equal(await obs.route('obs'),true);assert.equal(obs.local(),false)
  obs.caption({started:Date.now(),cues:[{at:0,until:1800,en:'Welcome aboard, Captain.',zh:'欢迎登舰 舰长'}]})
  assert.equal(obs.test(),false,'do not interrupt an active line with a test card')
  obs.caption(null)
  assert.ok(obs.test());await wait(210)
  assert.equal(await page.locator('#obs-sub:visible').count(),1)
  assert.equal(await obs.rotate(),true);await wait(270)
  assert.notEqual(obs.url(),url)
  assert.equal(await get('events',{Authorization:'Bearer '+key}),403)
  assert.equal(await page.locator('#obs-sub:visible').count(),0)
  assert.ok(requests.every(x=>x.startsWith(base)&&!/\.(?:wav|mp3|json|cjs)$/.test(x)))
  assert.deepEqual(errors,[])
  await page.close();obs.stop()
  obs=source.create({dir,portNumber:0});await obs.resume()
  assert.equal(obs.local(),false);assert.equal(obs.read().mode,'obs')
  assert.equal(await obs.route('local'),true);assert.equal(obs.url(),'');assert.ok(obs.local())
  console.log('OBS • 4 styles, 2 subtitle lines, transparent clear, zoom, session, origin, asset/token ACL and revocation OK')
 }finally{
  obs.stop();await browser.close()
 }
}
check().catch(err=>{console.error(err);process.exitCode=1})
