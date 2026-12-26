// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Star Latitude · local art handoff. No external requests, copied maker logos,
// game files, third-party client scripts, network footage or downloadable audio.
// Generated presence paths and QV illustrations come from the corresponding
// Apache-2.0 display component in this worktree. Retain all component notices.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {chromiumPath}=require('./test-tour-media.cjs')
const verify=require('./test-art-assets.cjs')
const source=path.resolve(__dirname,'..')
const read=name=>fs.readFileSync(path.join(source,name),'utf8')
const r='MERIDIAN-1.2/app/src/renderer/'
const v=r+'v5/'
const m='star-big-title-0.3.0/src/'
const dir=path.join(source,'out/qa1226')
const file=path.join(dir,'ART-REFERENCE.html')
const wings={rsi:'折角测距框与中心菱标',orig:'双弧轮廓与圆点刻度',misc:'圆角检修轨与等距短线',drak:'方槽锁扣与排斜纹',anvl:'装甲齿列与中央卡槽',aegs:'斜边护板与圆形光阑',crus:'穿梭机折翼与双箭',argo:'门架、导轨与吊点',cnou:'开口折面与菱形罗盘',mrai:'前倾折翼与竞速刻线',banu:'交叠弧面与贸易链节',espr:'锐角外壳与纵列刻线',gama:'多段折面与对向三角',grin:'切角矿舱与六边形芯片',krig:'长翼尖角与高速导线',tmbl:'厚框立柱与胎纹斜齿',xnaa:'弧形共振器与双圆标',grey:'缺口轮廓与拼接补片',vncl:'锯齿侧牙与交叉短纹'}
const examples={rsi:'polaris',orig:'600iexplorer',misc:'hullc',drak:'ironclad',anvl:'carrack',aegs:'idrism',crus:'c2hercules',argo:'mole',gama:'railen'}
async function collect(browser){
 const inv=verify()
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',route=>route.abort())
 await page.setContent('<!doctype html><meta charset=utf-8><div class="cockpit"></div><div class="ship-boot"><div class="sl-ribs"></div></div>')
 for(const [,css] of read(r+'index.html').matchAll(/<link rel="stylesheet" href="([\w/-]+\.css)"/g))await page.addStyleTag({content:read(r+css)})
 for(const s of ['flight-roster','boot-timing','cockpit','ship-presence','ship-layouts','map-lens','deck-surface','deck-points','cabin-briefs','command-tour-fleet','command-tour-spec','deck-reference','strike-hulls','strike-lines','strike-scene'])await page.addScriptTag({content:read(v+s+'.js')})
 assert.deepEqual(errors,[])
 const brands=await page.evaluate(({wings,examples})=>{
  const node=document.querySelector('.cockpit'),root=document.querySelector('.ship-boot'),rib=root.querySelector('.sl-ribs')
  return Object.entries(Cockpit.brands).map(([maker,[logo,zh,en]])=>{
   node.dataset.maker=root.dataset.maker=maker
   const css=getComputedStyle(node),bands=ShipPresence.bands(maker)
   rib.innerHTML=bands
   const colors=Object.fromEntries(['base','shade','ink','accent','soft','label','hue','danger','amber','edge'].map(k=>[k,css.getPropertyValue('--'+k).trim()]))
   const group=FlightRoster.filter(q=>q.code===maker)
   const star=group.find(q=>q.id===examples[maker])||group.find(q=>q.kind==='ship')||group[0]
   const timing=BootTiming.range({...star,nameZh:star.zh,lengthM:star.length})
   const ships=group.filter(q=>q.kind==='ship').length
   return {maker,zh,en,logo,colors,ships,surface:group.length-ships,pattern:wings[maker],bands,light:getComputedStyle(rib).color,
    example:star.zh+' / '+star.name,timing:timing.map(t=>String(t/1000)).join('–'),ids:group.map(q=>[q.zh,q.name])}
  })
 },{wings,examples})
 const brief=read(v+'strike-brief.js')
 const steps=JSON.parse(brief.match(/const beats=(\[[^\]]+\])/)[1])
 const cuts=JSON.parse(brief.match(/const cuts=(\[[\s\S]+?\]);/)[1])
 const qv=await page.evaluate(({cuts,steps})=>{
  const cols=document.createElement('canvas')
  const shot=SLStrikeDirector.director(cols,false,false,false,'heavy')
  const slides=cuts.map(([tag,zh,en,goal,english,detail],i)=>{
   const u=[.68,.66,.48,.61,.6,.61,.5,.59,.65,.48,.57,.52,.43][i]??.5
   const t=(steps[i]+(steps[i+1]-steps[i])*u)/1000
   shot(i,u,t)
   const frame=cols.toDataURL('image/webp',.88)
   return {tag,zh,en,goal,detail,start:steps[i],end:steps[i+1],t,frame}
  })
  return {slides,subs:window.SLBriefLines.length}
 },{steps,cuts})
 await page.close()
 assert.equal(brands.length,19)
 assert.equal(brands.filter(x=>x.logo).length,18)
 assert.ok(brands.every(x=>x.bands.includes('108 284')&&x.pattern&&/^#[\da-f]{6}$/i.test(x.colors.accent)))
 assert.equal(new Set(brands.map(x=>x.bands)).size,19)
 assert.equal(brands.reduce((n,x)=>n+x.ships+x.surface,0),308)
 assert.equal(qv.slides.length,13)
 assert.ok(qv.slides.every(x=>x.frame.length>8100&&x.frame.startsWith('data:image/webp')))
 const makerList=Object.keys(require('./data/maker-hashes.json'))
 const extra=makerList.filter(k=>!brands.some(b=>b.logo===k))
 assert.equal(extra.length,2)
 const mark=read(m+'settings/mark.svg').trim()
 const rows=brands.map(b=>[b.maker,b.zh,b.ships,b.surface,b.logo?'logo-'+b.logo+'.svg':'中性仪表标',b.colors.base,b.colors.ink,b.colors.accent,b.pattern].join(' | '))
 const sheet=['| 代码 | 厂商 | 舰船 | 地面 | 文件名 | 底色 | 主字 | 强调 | 入场侧轨造型 |','|---|---|---:|---:|---|---|---|---|---|',...rows.map(row=>'| '+row+' |')].join('\n')
 return {inv,brands,extra,qv,mark,sheet}
}
async function main(){
 fs.mkdirSync(dir,{recursive:true})
 const browser=await chromium.launch({executablePath:chromiumPath,headless:true})
 try{
  const {sheet,mark,...manifest}=await collect(browser)
  const html=read('tools/art-reference.html').replace('{{STAR_MARK}}',mark).replace('{{INVENTORY}}',()=>JSON.stringify(manifest).replace(/</g,'\\u003c'))
  fs.writeFileSync(file,html)
  const md=path.join(source,'docs/ART-REFERENCE.md')
  if(process.argv.includes('--table')&&fs.existsSync(md)){
   const content=fs.readFileSync(md,'utf8')
   assert.match(content,/<!-- MAKERS -->[\s\S]+?<!-- END-MAKERS -->/)
   fs.writeFileSync(md,content.replace(/<!-- MAKERS -->[\s\S]+?<!-- END-MAKERS -->/,'<!-- MAKERS -->\n'+sheet+'\n<!-- END-MAKERS -->'))
  }
  console.log({file:path.basename(file),bytes:fs.statSync(file).size,subs:manifest.qv.subs,frames:manifest.qv.slides.length,logos:manifest.extra,...manifest.inv})
 }finally{await browser.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
module.exports={collect,file}
