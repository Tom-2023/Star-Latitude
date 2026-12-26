'use strict'
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const home=path.resolve(__dirname,'../out/qa1226')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio']})
 try{
  const page=await browser.newPage({viewport:{width:2540,height:842}})
  const card=(tag,source,label)=>{
   const src='data:image/png;base64,'+fs.readFileSync(path.join(home,source+'.png')).toString('base64')
   return '<section><header><b>'+tag+'</b>'+label+'</header><main><img width="1920" height="1080" src="'+src+'"></main></section>'
  }
  await page.setContent('<style>*{box-sizing:border-box}body{margin:0;background:#091824;font:500 23px Microsoft YaHei UI,sans-serif;color:#ddf7ff;display:flex;justify-content:center;gap:24px}header{display:flex;align-items:center;height:90px;gap:27px}b{font:700 27px Consolas;color:#79dced;border:1px solid #417c90;padding:5px 14px}main{overflow:hidden;width:1228px;height:711px;border:1px solid #417c90}img{margin:-146px 0 0 -30px;display:block}</style>'+card('R5','mission-stations-r5-delamar','德拉玛 / Delamar　原画面')+card('R6','mission-navigation-r6-delamar','前后景碎星带　·　装饰图层，不参与导航'))
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode()))})
  await page.screenshot({path:path.join(home,'mission-delamar-r5-r6.png')})
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
