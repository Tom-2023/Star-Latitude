const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const url=f=>pathToFileURL(path.resolve(__dirname,'..',f)).href;
const launch=()=>chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});

const cases = {
 decks:['星纬-舰内剖面审阅.html','.ds-plot','.sl-atlas','.ds-reset','[data-opt=cw]','[data-float-label] text','[data-expand]'],
 missions:['星纬-三大星系任务地图来源审阅.html','.sf-map','.sl-field','[data-tool=fit]','[data-tool=right]','[data-offset] text','[data-tool=expand]'],
 walk:['星纬-步行导览审阅.html','.ground-nav:not([hidden]) .foot-plan','.ground-nav:not([hidden])','[data-lens-opt=reset]','[data-lens-opt=cw]','[data-float-label] text','[data-lens-opt=expand]']
};
const err=[],logs=[];
async function check(page,caseName,w,h){
 const [file,map,area,reset,cw,label,full]=cases[caseName];
 await page.setViewportSize({width:w,height:h});await page.goto(url(file)+(caseName==='walk'?'#Area18':''),{waitUntil:'load'});

 if(caseName==='missions')await page.evaluate(()=>FieldAtlas.open("check",{standalone:true}));
 const L=s=>page.locator(area+' '+s).first(),box=page.locator(map).first();
 await box.waitFor();await page.waitForTimeout(100);
 const pct=async()=>parseInt((await L(reset).textContent()).match(/\d+/)?.[0]);
 const get=async()=>box.boundingBox();
 let r=await get(),x=Math.round(r.x+r.width*.5),y=Math.round(r.y+r.height*.5);
 const px=async()=>box.locator(label).first().evaluate(t=>{const q=t.getScreenCTM();return Math.hypot(q.c,q.d)*parseFloat(getComputedStyle(t).fontSize)});
 const n=await box.locator(label).count();assert.ok(n>0,'no label');
 const orig=await px();assert.ok(orig>1);
 const session=await page.context().newCDPSession(page);
 const touch=(type,pairs)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:pairs.map(([x,y],id)=>({x,y,id,force:1,radiusX:2,radiusY:2}))});
 const pinch=async(turn)=>{
  const d=Math.min(43,Math.floor(Math.min(r.width,r.height)/5));
  const points=k=>[[x-Math.round(d*(1+k)*Math.cos(turn*k)),y-Math.round(d*(1+k)*Math.sin(turn*k))],[x+Math.round(d*(1+k)*Math.cos(turn*k)),y+Math.round(d*(1+k)*Math.sin(turn*k))]];
  await touch('touchStart',points(0));for(let i=1;i<=6;i++)await touch('touchMove',points(i/6));await touch('touchEnd',[]);await page.waitForTimeout(90)
 };
 await pinch(0);assert.ok((await pct())>=184,'pinch: '+await L(reset).textContent());
 const big=await px();assert.ok(Math.abs(big-orig)<.45,'text height '+orig+' => '+big);
 await L(cw).click();assert.ok(Math.abs(await px()-orig)<.45,'text rotated');
 await L(reset).click();await pinch(Math.PI/2);
 const dir=await L(caseName==='missions'?'[data-tool=north]':caseName==='walk'?'[data-lens-opt=north]':'[data-opt=north]').textContent();
 assert.ok(caseName==='decks'?/↑|→/.test(dir):/90/.test(dir),'rotation '+dir);
 await L(reset).click();assert.equal(await pct(),100);
 const drag=async(a,b,c,d)=>{await page.mouse.move(a,b);await page.mouse.down();await page.mouse.move(a+c,b+d,{steps:6});await page.mouse.up();await page.waitForTimeout(40)};
 const point=async()=>box.evaluate((b,label)=>{
  const r=b.getBoundingClientRect();
  for(const t of b.querySelectorAll(label)){
   const q=t.getBoundingClientRect(),x=q.x+q.width*.5,y=q.y+q.height*.5;
   if(x<r.left+8||x>r.right-48||y<r.top+8||y>r.bottom-26)continue;
   const el=document.elementFromPoint(x,y),group=el?.closest('[data-float-label],[data-offset]');
   if(group?.contains(t))return [x,y,group.dataset.floatLabel!=null?'[data-float-label="'+group.dataset.floatLabel+'"] text':'[data-offset="'+group.dataset.offset+'"] text'];
  }
 },label);
 let pos=await point();if(!pos)throw Error('no accessible label');
 const posEl=box.locator(pos[2]).first();const start=await posEl.boundingBox();await drag(pos[0],pos[1],32,14);
 const end=await posEl.boundingBox();assert.ok(Math.abs(end.x-start.x-32)<3.1&&Math.abs(end.y-start.y-14)<3.1,'label moved '+JSON.stringify([end.x-start.x,end.y-start.y]));
 const blank=async()=>box.evaluate(b=>{
  const r=b.getBoundingClientRect();
  for(let u=.1;u<.9;u+=.09)for(let v=.2;v<.9;v+=.09){
   const x=Math.round(r.left+r.width*u),y=Math.round(r.top+r.height*v),el=document.elementFromPoint(x,y);
   if(el&&b.contains(el)&&!el.closest('[data-float-label],[data-static],[data-sl],[data-offset],[data-pin],[data-room],[data-level],[data-stop],button,a'))return {x,y}
  }
 });
 const p=await blank();assert.ok(p,'no pan area');
 await drag(p.x,p.y,24,-12);
 const end2=await posEl.boundingBox();assert.ok(Math.abs(end2.x-end.x-24)<3.2&&Math.abs(end2.y-end.y+12)<3.2,'pan offset '+JSON.stringify([end2.x-end.x,end2.y-end.y]));
 const host=page.locator(area).first(),isFull=async()=>host.evaluate(el=>el.hasAttribute('data-map-full'));
 assert.ok(!await isFull(),'drag triggered full');
 await page.mouse.move(x,y);await page.mouse.wheel(0,-110);await page.waitForTimeout(80);assert.ok(await pct()>100,'wheel');
 await L(reset).click();let p2=await blank();await page.mouse.click(p2.x,p2.y);
 assert.ok(await isFull(),'tap to full');await page.waitForTimeout(150);let fr=await get();
 assert.ok(fr.width>=w*.91&&fr.height>=h*.87,'full size '+JSON.stringify(fr));
 await page.keyboard.press('Escape');assert.ok(!await isFull(),'escape');
 await L(full).click();assert.ok(await isFull(),'button to full');
 await L(full).click();assert.ok(!await isFull(),'button to normal');
 await session.detach();
 logs.push({caseName,w,h,labels:n,font:orig,dir,coverage:[Math.round(fr.width*100/w),Math.round(fr.height*100/h)]});
}
(async()=>{const b=await launch();try{
 const page=await b.newPage({hasTouch:true,isMobile:true});page.setDefaultTimeout(1950);page.on('pageerror',e=>err.push('page: '+e.message));
 for(const size of [[1200,680],[390,844],[844,390],[440,956],[956,440],[360,640],[640,360],[768,1024],[1440,900]])for(const name of Object.keys(cases))try{await check(page,name,...size)}catch(e){err.push([name,...size,e.message.slice(0,135),e.stack.split('\n')[1]])}
 console.log('passed',logs.length,'failed',err.length);console.log(err.slice(0,12));
 if(err.length)process.exitCode=1
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})