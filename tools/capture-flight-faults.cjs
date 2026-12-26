'use strict'
// Only assembles existing untouched browser captures into side-by-side QA sheets.
// Historical "before" captures require the earlier revision under a different build.
const path=require('node:path'), fs=require('node:fs')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const out=path.resolve(process.env.SL_QA_CAPTURE||'out/qa1226/faults')
function capture(prefix,screen,scenario){
 const image=fs.readFileSync(path.join(out,[prefix,screen,scenario].join('-')+'.png')).toString('base64')
 return '<figure class="'+screen+'"><img src="data:image/png;base64,'+image+'"></figure>'
}
const comparisons=[
 ['nav','导航模式下关闭护盾、武器、散热和传感器','四个橙色关闭标记全部消除'],
 ['shutdown','主动关闭全船电源和引擎','只保留电源和引擎的灰蓝色关闭标记'],
 ['partial','护盾与武器同时告警，随后武器恢复','保留护盾警告，清除已失效的 +1']
]
const genuine=[
 ['minor','护盾回传一般警告','保留黄色警告'],
 ['major','护盾升级为严重警告','升级为红色警告'],
 ['restored','警告解除','清除故障灯与文字']
]
async function sheet(browser,screen,n){
 const title=screen==='phone'?'手机横屏':screen==='desktop'?'电脑副屏':'双端警告与恢复'
 const labels=screen?['修复前','修复后']:['手机横屏','电脑副屏']
 const rows=(screen?comparisons:genuine).map(([key,name,result],i)=>{
  const left=screen?capture('before',screen,key):capture('after','phone',key)
  const right=capture('after',screen||'desktop',key)
  return '<section><h2><b>0'+(i+1)+'</b>'+name+'<span>'+result+'</span></h2><div class="pair">'+left+right+'</div></section>'
 }).join('')
 const page=await browser.newPage({viewport:{width:1860,height:960}})
 await page.setContent(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
 *{box-sizing:border-box}html,body{margin:0;background:#091925;color:#f2f7f9;font:500 22px "Microsoft YaHei",sans-serif}
 main{padding:36px 48px 28px;background:linear-gradient(125deg,#0e2535,#081720 70%)}
 header,h2{display:flex;align-items:baseline;margin:0}
 header{padding-bottom:22px;border-bottom:1px solid #375765}
 h1{margin:0;font-size:38px;letter-spacing:1.3px}header span{font-weight:600;color:#adcadc;margin-left:auto;font-size:20px}
 header b{font:700 19px Consolas;color:#71dbd1;letter-spacing:2px;margin-right:22px}
 .pair{display:grid;grid-template-columns:1fr 1fr;gap:22px}
 .legend{font-size:23px;color:#bad3df;margin:27px 0 13px}
 .legend div{display:flex;align-items:center;gap:16px}
 .legend div:before{content:'';height:15px;width:7px;background:#7794a6}
 .legend div:nth-child(2):before{background:#87e4d8}
 .legend div:after{content:'';flex:1;height:1px;background:#365867}
 h2{font-size:23px;font-weight:500;padding:20px 0 14px;line-height:1.4}
 h2 b{font:700 18px Consolas;color:#8ec3d1;margin-right:20px}
 h2 span{color:#a9e6d9;margin-left:auto;font-size:20px}
 figure{margin:0;height:${screen==='phone'?'236':screen==='desktop'?'284':'114'}px;overflow:hidden;position:relative;background:#081722}
 img{width:100%;display:block}figure.phone img{position:absolute;top:0}figure.phone{height:${screen?"236":"98"}px;align-self:center}
 footer{border-top:1px solid #35505c;margin-top:32px;padding-top:20px;color:#94acbc;font-size:19px}
 </style><main><header><b>STAR LATITUDE</b><h1>驾驶员故障灯 · ${title}</h1><span>北极星　/　模拟游戏回传　/　真实界面截图</span></header>
 <div class="pair legend"><div>${labels[0]}</div><div>${labels[1]}</div></div>${rows}
 <footer>截取实际页面上方区域。两列使用同一组测试信号，未连接游戏，声音仅核对触发记录。</footer></main></html>`)
 await page.evaluate(async()=>{await Promise.all(Array.from(document.images,x=>x.decode()));await document.fonts.ready})
 const result=path.join(out,n+'.png')
 await page.locator('main').screenshot({path:result})
 console.log(result)
 await page.close()
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 try{
  await sheet(browser,'phone','01-phone-before-after')
  await sheet(browser,'desktop','02-desktop-before-after')
  await sheet(browser,null,'03-both-minor-major-clear')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
