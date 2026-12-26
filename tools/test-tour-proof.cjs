'use strict'
// Current renderer captures, no interpolation. Reusable internal proof board.
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const {chromiumPath}=require('./test-tour-media.cjs')
const fs=require('node:fs'),path=require('node:path')
const folder=path.resolve(__dirname,'../out/qa1226')
const spec=require('../MERIDIAN-1.2/app/src/renderer/v5/command-tour-spec')
const get=(k,q)=>process.argv.find(a=>a.startsWith('--'+k+'='))?.split('=')[1]||q
const layout=get('layout','film-02,film-04,deck').split(','),rows=get('ships','liberator,hammerhead,perseus,carrack').split(',')
const width=Math.max(320,Math.min(1440,Number(get('width','640')))),height=Math.ceil(width*810/1440)
const version=get('version','01'),rev=get('rev','01')
async function main(){
 if(!/^\d+$/.test(version)||!/^\w+$/.test(rev))throw Error('invalid revision')
 const browser=await chromium.launch({headless:true,executablePath:chromiumPath})
 try{
  const page=await browser.newPage({viewport:{width:layout.length*(width+4),height:(height+42)*rows.length}})
  const shots=fs.readdirSync(folder)
  const html=rows.map(id=>{
   const h=spec.hulls[id]
   return '<h1><b>'+h.code+'　/　'+h.zh+'</b><span>'+h.name.toUpperCase()+'</span><small>'+h.length+' × '+h.beam+' × '+h.height+' m　　'+h.decks.length+' 层　　'+h.cargo+' SCU</small><em>甲板方位示意　·　实机待核</em></h1><main>'+
   layout.map(mode=>{
    const key=shots.find(s=>s.startsWith('tour-'+id+'-'+mode+'-')&&s.endsWith('-1440x810-'+version+'.png'))
    if(!key)throw Error(id+' - '+mode)
    return '<img src="data:image/png;base64,'+fs.readFileSync(path.join(folder,key)).toString('base64')+'">'
   }).join('')+'</main>'
  }).join('')
  await page.setContent('<!doctype html><meta charset=utf-8><style>*{margin:0}body{background:#0c1c28}h1{padding:0 15px;height:40px;display:flex;align-items:center;gap:22px;font:500 16px "Microsoft YaHei",sans-serif;color:#bdd6e6}b{color:#81dcca}small,em{font:400 14px sans-serif;color:#add4d7}em{margin-left:auto;letter-spacing:2px}img{width:'+width+'px;height:'+height+'px;margin:0 2px}main{display:flex;height:'+(height+2)+'px}</style>'+html)
  await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
  await page.screenshot({path:path.join(folder,'tour-fleet-proof-'+rev+'.png')})
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
