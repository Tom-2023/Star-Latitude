'use strict'
const path=require('node:path'),fs=require('node:fs')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {chromiumPath}=require('./test-tour-media.cjs')
const dest=path.resolve(__dirname,'../out/qa1226')
const latest=process.argv.find(q=>/^--version=\d\d$/.test(q))?.split('=')[1]||'05'
async function run(){
 const browser=await chromium.launch({headless:true,executablePath:chromiumPath})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1748}})
  for(const [id,mode,label] of [['idrisp','deck-05','平面导航'],['idrism','deck-05','平面导航'],['idrisp','film-11','舰长导览'],['idrism','film-11','舰长导览']]){
   const markup=['03',latest].map((tag,i)=>{
    const name='tour-'+id+'-'+mode+'-1440x810-'+tag+'.png'
    const b64=fs.readFileSync(path.join(dest,name)).toString('base64')
    return '<div><h1><b>'+(i?'调整后':'调整前')+'</b><span>伊德里斯-'+id.slice(-1).toUpperCase()+'　/　主甲板　/　'+label+'</span><small>'+(i?'主廊　　支路　　梯道及升降梯':'原版')+'</small></h1><img src="data:image/png;base64,'+b64+'"></div>'
   }).join('')
   await page.setContent('<!doctype html><meta charset=utf-8><style>*{margin:0}body{background:#09151d}h1{padding:0 32px;height:64px;display:flex;align-items:center;gap:32px;font:500 22px "Microsoft YaHei",sans-serif;color:#c4d7de}b{color:#81dcca}div:first-of-type b{color:#97a7b1}small{margin-left:auto;color:#b1d5dd}img{display:block;width:1440px;height:810px}</style>'+markup)
   await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
   await page.screenshot({path:path.join(dest,'tour-'+id+'-'+mode+'-compare-'+latest+'.png')})
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
