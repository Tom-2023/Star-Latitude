'use strict'
// Local Chromium and loopback MobileHost only. A synthetic captain seat checks
// typography, never whether that ship has a dedicated command position.
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict')
const {launch,fixture,panelSrc}=require('./test-replay-platform.cjs')
const {install,issues}=require('./test-idle.cjs')
const D=require(path.join(panelSrc,'renderer/v5/ship-layouts.js'))
const profile=require(path.join(panelSrc,'telemetry/ship-profile.cjs')).shipProfile
const project=require(path.join(panelSrc,'mobile-model.cjs')).gauges()
const hashes=require('./data/maker-hashes.json')
const base=path.resolve(process.env.SL_QA_SHEETS||'out/qa1226/share/r2')
const frames=path.join(base,'source','header')
fs.mkdirSync(frames,{recursive:true})
const label='星纬-长名舰长与驾驶员-同机对照'
const list=D.rows.map(row=>({name:row.name,className:row.classes?.[0],...profile({name:row.name,className:row.classes?.[0]})}))
const check={catalog:list.length,profiles:[],archives:[],issues:[],comparisons:[],stress:[]}
const wait=(page,n)=>page.waitForTimeout(n)
function projectShip(full){
 const ship=project({ship:{...full,roleZh:'forbidden-field',testPrivate:'private',playerId:'private',nickname:'private'}}).ship
 for(const n of Object.keys(ship))assert.ok('name nameZh nameEn manufacturer makerKey role cargoScu size padType lengthM deckKit'.split(' ').includes(n),n)
 return ship
}
async function audit(page){
 const pairs=D.rows.flatMap((row,i)=>(row.classes?.length?row.classes:[undefined]).map((className,j)=>{
   const full=j?{name:row.name,className,...profile({name:row.name,className})}:list[i]
   return {id:row.id,full,wire:projectShip(full)}
 }))
 const stats=await page.evaluate(rows=>{
   const checks=rows.map(({id,full,wire})=>{
     const bad=[],k=Cockpit.code(full),a=Cockpit.shipSummary(full,k,false),b=Cockpit.shipSummary(wire,Cockpit.code(wire),false)
     if(Cockpit.code(wire)!==k||k==='default')bad.push('maker')
     if(!a.first||a.first==='定位未知'||!/[一-龥]/.test(a.first))bad.push('role unknown')
     if(a.cap!==b.cap||a.desc!==b.desc||a.maker!==b.maker)bad.push('subline parity')
     if(Cockpit.shipName(full)!==Cockpit.shipName(wire))bad.push('name parity')
     if(wire.cargoScu===0&&b.cap!=='0 SCU')bad.push('zero lost')
     if(wire.cargoScu==null&&b.cap!=='舱容未知'&&!b.cap.includes('矿袋'))bad.push('inferred')
     for(const lang of [true,false]){
      const summary=Cockpit.shipSummary(wire,k,lang)
      if(summary.choices.some(c=>!c.includes(summary.cap)||!c.includes(summary.first)))bad.push('field omitted')
     }
     return {id,cls:full.className,maker:k,title:Cockpit.shipName(wire),desc:b.desc,cap:b.cap,bad}
   })
   for(const v of [NaN,-1,undefined,null,'0'])if(Cockpit.shipSummary({cargoScu:v},'default',false).cap!=='舱容未知')throw Error('invalid capacity')
   return {checks,makers:Object.fromEntries(Object.entries(Cockpit.brands).map(([k,r])=>[k,r[0]]))}
 },pairs)
 check.profiles=stats.checks
 for(const [key,icon] of Object.entries(stats.makers)){
   if(!icon){assert.equal(key,'vncl');continue}
   const file='logo-'+icon+'.svg',hash=crypto.createHash('sha256').update(fs.readFileSync(path.join(panelSrc,'renderer','logos',file))).digest('hex')
   assert.equal(hash,hashes[icon],file)
   check.archives.push([key,file,hash])
 }
 assert.equal(check.archives.length,18)
 check.issues.push(...stats.checks.filter(q=>q.bad.length))
}
async function compare(env){
 const {page,host}=env
 let model=fixture(),seq=0
 const timer=setInterval(()=>host.frame({...model,frameSeq:++seq,timestamp:Date.now()}),73)
 try{
  host.send('status',{kind:'connected',paired:true})
  await page.locator('.cockpit:visible').first().waitFor()
  for(const [width,height] of [[820,360],[360,820]]){
   await page.setViewportSize({width,height})
   const samples=['Constellation Mk V Centaurus','Idris-P Wikelo War Special','Carrack Expedition w/C8X','A2 Hercules Starlifter Wikelo War Special','Ironclad Assault Wikelo War Special','Guardian MX','600i Explorer']
   for(const sample of samples){
    const ship=list.find(q=>q.name===sample);assert.ok(ship,sample)
    for(const captain of [false,true]){
     model=fixture();model.ship=ship
     if(captain)Object.assign(model.context,{role:'CREW',op:'COMBAT',seatName:'Captain',turret:false})
     await page.waitForFunction(({ship,captain})=>{
       const root=document.querySelector('.sl-crew-console'),name=Cockpit.shipName(ship)
       const node=document.querySelector(captain?'.sl-crew-console:not([hidden]) .seat-name':'#phone-ship')
       return node?.offsetWidth>0&&root.hidden!==captain&&(node.getAttribute('aria-label')||node.closest('[aria-label]')?.getAttribute('aria-label'))===name
     },{ship:projectShip(ship),captain},{timeout:4500})
     await wait(page,720)
     await page.locator('.ship-boot:visible').first().waitFor({state:'hidden',timeout:5600})
     const info=await page.evaluate(({captain,ship})=>{
      const sel=captain?['.sl-crew-console .seat-name','.sl-crew-console .seat-yard','.sl-crew-console .seat-maker']:['#phone-ship','#phone-ship-role','#phone-logo']
      const [name,role,mark]=sel.map(s=>document.querySelector(s)),bad=[]
      const k=Cockpit.code(ship),a=Cockpit.shipSummary(ship,k,false)
      if(!mark.offsetWidth||!mark.complete||!mark.naturalWidth||mark.src!==Cockpit.logo(k))bad.push('logo')
      if(!role.textContent.includes(a.first)||!role.textContent.includes(a.cap))bad.push('role/cap')
      for(const el of [name,role]){
       const rect=el.getBoundingClientRect()
       if(!rect.width||!rect.height||rect.left<-.8||rect.right>innerWidth+.8||el.scrollWidth>el.clientWidth+1)bad.push([el.className||el.id,el.clientWidth,el.scrollWidth])
      }
      const copy=n=>({label:n.textContent,box:n.clientWidth,ink:n.scrollWidth,px:parseFloat(getComputedStyle(n).fontSize)})
      return {maker:k,name:copy(name),role:copy(role),logo:mark.src.split('/').at(-1),bad}
     },{ship:projectShip(ship),captain})
     const job=captain?'captain':'pilot',file=info.maker+'-'+job+'-'+width+'.png'
     const row={width,height,sample,job,file,...info}
     if(info.bad.length)check.issues.push(row)
     check.comparisons.push(row)
     await page.screenshot({path:path.join(frames,file)})
    }
   }
  }
 }finally{clearInterval(timer)}
}

async function stress(env){
 const {page}=env
 for(const [width,height] of [[360,820],[820,360],[320,320],[902,800]]){
  await page.setViewportSize({width,height});await wait(page,90)
  const results=await page.evaluate(rows=>{
   const orig=document.querySelector('.sl-crew-console')
   const shell=orig.cloneNode(false),head=orig.querySelector('header').cloneNode(true)
   head.querySelectorAll('.seat-identity,.seat-bearing').forEach(el=>el.remove())
   shell.append(head);shell.hidden=false;document.body.append(shell)
   const render=CrewStation.stationHeader(head),stats=[]
   try{
    for(const english of [false,true]){
     const badge=head.querySelector('.sl-position')
     if(badge)badge.innerHTML=CrewStation.badge('captain',english)
     for(const q of rows){
      const k=Cockpit.code(q);shell.dataset.maker=k
      const a=render(q,126,k,english,'captain')
      const name=head.querySelector('.seat-name'),role=head.querySelector('.seat-yard'),bad=[]
      if(!role.textContent.includes(a.first)||!role.textContent.includes(a.cap))bad.push('lost role/cap')
      if(name.scrollWidth>name.clientWidth+1||!name.offsetWidth)bad.push('title')
      if(role.scrollWidth>role.clientWidth+1||!role.offsetWidth)bad.push('role')
      stats.push({lang:english?'en':'zh',w:innerWidth,id:q.nameEn,title:name.textContent,sub:role.textContent,bad})
     }
    }
   }finally{shell.remove()}
   return stats
  },list.map(projectShip))
  check.stress.push(...results)
  check.issues.push(...results.filter(q=>q.bad.length))
 }
}
async function main(){
 const browser=await launch()
 let env
 try{
   env=await install(browser,true,{dpr:3,prefs:{boot:0,phoneBriefings:false,phonePage:'auto',language:'zh'}})
   await audit(env.page)
   await compare(env)
   await stress(env)
 }finally{
   if(env)await env.stop()
   await browser.close()
   check.issues.push(...issues)
   fs.writeFileSync(path.join(frames,'headers.json'),JSON.stringify(check))
   console.log({catalog:check.catalog,profiles:check.profiles.length,logos:check.archives.length,comparisons:check.comparisons.length,layouts:check.stress.length,errors:check.issues.length},check.issues.slice(0,3))
 }
 assert.equal(check.issues.length,0)
}

async function sheet(){
 const browser=await launch()
 try{
   const rows=JSON.parse(fs.readFileSync(path.join(frames,'headers.json'))).comparisons
   assert.equal(rows.length,28)
   const page=await browser.newPage({viewport:{width:2400,height:940}})
   const picture=q=>'<a href="source/header/'+q.file+'"><img src="source/header/'+q.file+'" alt="'+q.sample+' · '+q.job+'"></a>'
   let body=''
   for(const maker of ['rsi','aegs','anvl']){
    const pair=rows.filter(q=>q.maker===maker&&q.width===820)
    body+='<h2>'+pair[0].sample+'</h2><section>'+pair.map(picture).join('')+'</section>'
   }
   body+='<h2>竖屏　/　星座半人马座与伊德里斯-P 维科洛战争版</h2><section class="port">'
   for(const maker of ['rsi','aegs'])body+=rows.filter(q=>q.maker===maker&&q.width===360).map(picture).join('')
   body+='</section><h2>厂徽与型号　/　横屏船名栏</h2>'
   for(const maker of ['drak','crus','mrai','orig']){
    const pair=rows.filter(q=>q.maker===maker&&q.width===820)
    body+='<section class="identity">'+pair.map(picture).join('')+'</section>'
   }
   const doc='<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><style>body{margin:0;padding:62px;background:radial-gradient(ellipse at 0 0,#102e38,transparent 36%),#07141e;color:#edf7fd;font-family:"Microsoft YaHei UI",sans-serif}header,section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:center;gap:24px}header{font-size:52px;font-weight:700;margin-top:48px;border-top:1px solid #31606c;padding-top:27px;color:#99efe8}.identity{margin-bottom:12px}.identity a{height:84px;overflow:hidden}img{display:block;width:100%}.port{grid-template-columns:repeat(4,minmax(0,1fr))}h1,h2,p{margin:0}h1{font-size:69px;line-height:1.5}h2{font:500 33px Bahnschrift,"Microsoft YaHei UI";padding:26px 0 15px;color:#d9f1fe}p{color:#acd1de;font-size:30px;line-height:1.6}b{font:600 33px Bahnschrift;color:#92e7dd;letter-spacing:.17em}footer{border-top:1px solid #31606c;margin-top:38px;padding-top:26px}</style><b>STAR LATITUDE　/　REDMI NOTE 11T PRO</b><h1>同机船名与舱容对照</h1><p>横屏 2460 × 1080　·　竖屏 1080 × 2460　·　点图可打开原尺寸画面</p><header><div>驾驶员　/　PILOT</div><div>舰长　/　COMMAND</div></header>'+body+'<footer><p>星纬本地回环测试　·　浏览器模拟屏幕与席位　·　不代表具体船型有独立舰长席</p><p>舱容未知表示未取得该型号的可靠资料，0 SCU 表示已确认额定容量为零。</p></footer></html>'
   const file=path.join(base,label+'.html')
   fs.writeFileSync(file,doc)
   await page.goto(require('node:url').pathToFileURL(file).href)
   await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(n=>n.decode()))})
   await page.screenshot({path:path.join(base,label+'.jpg'),type:'jpeg',quality:95,fullPage:true})
   await page.screenshot({path:path.join(frames,'sheet-small.png'),type:'png',clip:{x:0,y:0,width:2400,height:920}})
 }finally{await browser.close()}
}
if(require.main===module)(process.argv.includes('--sheet')?sheet():main().then(sheet)).catch(e=>{console.error(e);process.exitCode=1})
