'use strict'
// Run from the project root. Isolated synthetic cards, no local flight records.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const path=require('node:path')
const {buildSync}=require('../node_modules/esbuild')
const {chromium}=require('../node_modules/playwright-core')
const settings=path.resolve(__dirname,'../src/settings')
const js=buildSync({stdin:{resolveDir:settings,contents:"import {sheet,watchReport} from './flight-poster.js';window.cards={sheet,watchReport}"},bundle:true,format:'iife',write:false,target:'chrome140'}).outputFiles[0].text

test('Flight preview follows physical pixels, without changing PNG or detailed sheets',async t=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-background-networking','--mute-audio']})
 t.after(()=>browser.close())
 for(const scale of [1,1.25,1.5,1.75,2]){
  const page=await browser.newPage({deviceScaleFactor:scale,viewport:{width:1735,height:1107}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',route=>route.abort())
  await page.setContent('<div id="reports"><div class="fl-card"></div></div>')
  await page.addStyleTag({path:path.join(settings,'flight-reports.css')})
  await page.addScriptTag({content:js})
  for(const [cn,look,fortune] of [[true,'violet',false],[false,{day:.55},true]]){
   const good=await page.evaluate(async({cn,look,fortune})=>{
    const {sheet,watchReport}=window.cards
    const r={title:cn?'飞行报告':'Flight report',cn,hull:'RSI Polaris',span:'2026-12-28',summary:cn?'模拟航程':'Sample',metrics:[[cn?'游戏时长':'Time','00:00:41','']],averages:[],fortune:fortune&&{title:'Trial',rank:'A',line:'Sample',day:'2026-12-28'}}
    const original=sheet(r,[],1,1,look),h=original.height
    const box=document.querySelector('.fl-card')
    box.replaceChildren(original)
    const stop=watchReport(original,r,look)
    const wait=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
    for(const width of [1362,658,1362]){
     box.style.width=width+'px'
     await wait()
     const rect=original.getBoundingClientRect(),s=getComputedStyle(original)
     const physical=(n,border)=>Math.round((n-2*parseFloat(border))*devicePixelRatio)
     if(Math.abs(original.width-physical(rect.width,s.borderLeftWidth))>1||Math.abs(original.height-physical(rect.height,s.borderTopWidth))>1)return [width,original.width,original.height]
    }
    const finalWidth=original.width
    stop()
    box.style.width='624px'
    await wait()
    const paper=sheet(r,[],1,1,look),detailed=sheet(r,[['A','B']],1,1,look)
    return {stopped:original.width===finalWidth,width:paper.width,height:paper.height,pages:detailed.height,unchanged:h===paper.height}
   },{cn,look,fortune})
   const h=fortune?880:794
   assert.deepEqual(good,{stopped:true,width:1440,height:h,pages:h+91,unchanged:true},'DPR '+scale+' '+JSON.stringify(good))
  }
  assert.deepEqual(errors,[])
  await page.close()
 }
})
