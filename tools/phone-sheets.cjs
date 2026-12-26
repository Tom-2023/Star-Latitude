'use strict'
// Contact sheets made directly from the unmodified loopback screenshots.
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const base=path.resolve(process.env.SL_QA_CAPTURE||'out/qa1226'),dir=process.env.SL_QA_SHEETS?path.resolve(process.env.SL_QA_SHEETS):path.join(base,'share')
const icon=pathToFileURL(path.resolve('star-big-title-0.3.0/src/settings/mark.svg')).href
const brands={drak:['德雷克星际','DRAKE'],rsi:['罗伯茨太空工业','RSI'],orig:['起源跃动','ORIGIN'],aegs:['圣盾动力','AEGIS'],crus:['十字军工业','CRUSADER'],anvl:['铁砧航天','ANVIL'],misc:['武藏工业','MISC'],argo:['阿尔戈航天','ARGO'],mrai:['未来','MIRAI'],cnou:['联合外域','C.O.'],krig:['克鲁格星际','KRUGER'],grey:['格雷市场',"GREY’S MARKET"],gama:['盖塔克制造','GATAC'],xnaa:['奥波阿','AOPOA'],banu:['巴努','BANU'],espr:['埃斯佩里亚','ESPERIA'],vncl:['剜度','VANDUUL'],grin:['灰猫工业','GREYCAT'],tmbl:['图姆布里尔','TUMBRIL']}
const get=(folder,file)=>process.env.SL_QA_SHEETS?path.relative(dir,path.join(base,folder,file)).split(path.sep).map(encodeURIComponent).join('/'):pathToFileURL(path.join(base,folder,file)).href
const html=(name,sub,info,key,body,cols,w,kind='')=>{
 const small=w<2400
 const head=small?89:113
 return '<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><style>'+
 '*{box-sizing:border-box}html,body{margin:0;background:#06111a;color:#f1f6f9;font-family:"HarmonyOS Sans SC","Microsoft Yahei UI",sans-serif}body{padding:0 '+(small?48:72)+'px 32px;background:radial-gradient(ellipse at 0 0,#11313f,transparent 26%),#07141e}h1,h2,h3,p{margin:0}header,footer,.label,.tag{display:flex;align-items:center;justify-content:space-between}header{padding:50px 0 36px;margin-bottom:32px;border-bottom:2px solid #42616a}.brand{display:flex;align-items:center;gap:24px}.brand img{width:'+head+'px;height:'+head+'px}.br{font:600 '+(small?25:35)+'px Bahnschrift;letter-spacing:.16em;color:#99efe8}h1{font:700 '+(small?62:86)+'px/1.23 "Source Han Sans CN","Microsoft Yahei"}header aside{text-align:right}.en{font:400 30px Bahnschrift;letter-spacing:.08em;color:#83b4c0}.top{font-weight:700;color:#b6f9ed;font-size:'+(small?37:48)+'px;margin-bottom:12px}main{display:grid;grid-template-columns:repeat('+cols+',minmax(0,1fr));gap:38px 28px}article{min-width:0}.label{padding:0 0 14px;font-weight:700;line-height:1.2;font-size:'+(small?35:38)+'px;white-space:nowrap}.label strong{font:600 26px Bahnschrift;letter-spacing:.08em;color:var(--tone,#9ce8dc);margin-right:18px}.label em{font:400 '+(small?23:27)+'px Bahnschrift;letter-spacing:.08em;color:#a7c1c8}.label span{display:flex;align-items:center}.label i{display:inline-block;width:7px;height:30px;margin-right:16px;background:var(--tone,#9ce8dc)}article img{display:block;width:100%;outline:1px solid #42606b;outline-offset:-1px;border-radius:10px}.cover{min-width:0;position:relative;align-self:stretch;overflow:hidden;background:linear-gradient(145deg,#113d46,#0c2530);border:1px solid #468088;border-radius:10px;padding:8% 7%;display:flex;flex-direction:column;justify-content:space-between}.cover:before{content:"";position:absolute;inset:0;background-image:linear-gradient(#71dfd510 1px,transparent 1px),linear-gradient(90deg,#71dfd510 1px,transparent 1px);background-size:46px 46px}.cover svg{position:absolute;width:80%;right:-18%;top:-4%}.cover b{color:#84e4dd;font:520 32px Bahnschrift;letter-spacing:.09em}.cover h2{position:relative;font-size:76px;line-height:1.17;letter-spacing:-.03em}.cover h2 strong{font:600 206px/1 Bahnschrift;color:#a9f8ee;display:block;letter-spacing:-.06em}.cover p{font-size:31px;color:#c6dde1;line-height:1.65}footer{margin-top:52px;border-top:2px solid #3a5861;color:#aecbd1;font-size:29px;padding:34px 0 16px}footer b{font:500 30px Bahnschrift;letter-spacing:.08em;color:#93e9e2}.port{grid-column:1/-1;display:grid;grid-template-columns:repeat(5,1fr);gap:24px}.port .label{font-size:32px}.port .label em{display:none}.land{grid-column:1/-1;color:#aee7e7;font-size:38px;font-weight:bold;border-left:8px solid #99e3d7;padding-left:20px;line-height:1.1}'+kind+'</style>'+
 '<header><div class="brand"><img src="'+icon+'"><div><div class="br">STAR LATITUDE　/　星纬</div><h1>'+name+'</h1></div></div><aside><div class="top">'+sub+'</div><div class="en">'+info+'</div></aside></header><main>'+body+'</main><footer><span>《星际公民》社区仪表盘　·　模拟遥测界面预览　·　实际显示随设备及回传数据变化</span><b>'+key+'</b></footer></html>'
}
function tile(file,id,name,sub,tone){return '<article style="--tone:'+(tone||'#a2f6ef')+'"><div class="label"><span><i></i><strong>'+String(id).padStart(2,'0')+'</strong>'+name+'</span><em>'+sub+'</em></div><img src="'+file+'"></article>'}
const orbit='<svg viewBox="0 0 600 560" fill="none" stroke="#7ee1d5" stroke-width="2">'+[86,122,166,201,235].map((r,i)=>'<circle cx="320" cy="220" r="'+r+'" opacity=".38" stroke-dasharray="'+(i%2?'3 12':'none')+'"/>').join('')+'<ellipse cx="320" cy="220" rx="294" ry="72" transform="rotate(-36 320 220)" opacity=".5"/><path d="M0 220H599M320 0V540" opacity=".24"/><circle cx="442" cy="220" r="9" fill="#7ee1d5"/><circle cx="320" cy="133" r="6" fill="#7ee1d5"/><path d="M311 233l9-30 9 30-9-7Z" fill="#9afff0"/></svg>'
async function emit(browser,file,doc,w,quality=94){
 const p=await browser.newPage({viewport:{width:w,height:880},deviceScaleFactor:1})
 const f=path.join(dir,file+'.html')
 fs.writeFileSync(f,doc)
 await p.goto(pathToFileURL(f).href)
 const report=await p.evaluate(async()=>{
  await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode()))
  return [document.documentElement.scrollWidth,document.documentElement.scrollHeight,[...document.querySelectorAll('.label,.cover,article')].filter(el=>el.scrollWidth>el.clientWidth+3&&!el.classList.contains('cover')).map(n=>n.innerText.slice(0,40))]
 })
 if(report[0]>w||report[2].length)throw Error(JSON.stringify(report))
 const dst=path.join(dir,file+'.jpg')
 await p.screenshot({path:dst,type:'jpeg',fullPage:true,quality})
 console.log(file,report,Math.round(fs.statSync(dst).size/1024)+'K')
 await p.close()
}
async function fold(browser){
 const folder='fold-gallery-zh'
 const stats=JSON.parse(fs.readFileSync(path.join(base,folder,'stats.json')))
 for(const [mode,cn]of [['cruise','巡航'],['combat','战斗']]){
  const cells=Object.entries(brands).map(([key,[zh,en]],i)=>{
   const row=stats.find(q=>q.w===902&&q.key===key&&q.mode===mode)
   if(row.bad.length)throw Error(row.file)
   return tile(get(folder,row.file),i+1,zh,en,key==='crus'?'#8caee6':row.accent)
  })
  const card='<div class="cover">'+orbit+'<b>FOLD　 /　'+(mode==='cruise'?'NAV':'SCM')+'</b><h2><strong>19</strong>家厂商</h2><p>左侧星图　右侧船况<br>底部操控　舱门分上下</p></div>'
  for(const cols of [4,2]){
   const w=cols===4?3780:1970
   const doc=html('折叠屏仪表总览','展开内屏　 /　'+cn+'模式','X FOLD3　 ·　 2480 × 2200','STAR LATITUDE　 /　 '+(mode==='cruise'?'01':'02'),card+cells.join(''),cols,w)
   await emit(browser,'星纬-19厂商-'+cn+(cols===4?'-总览':'-长图'),doc,w,cols===4?94:90)
  }
 }
}
async function main(){
 fs.mkdirSync(dir,{recursive:true})
 const b=await chromium.launch({executablePath:process.env.SL_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 try{if(process.argv.includes('--redmi'))await redmi(b);else await fold(b)}finally{await b.close()}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1})

async function redmi(browser){
 const folder='redmi-note-11t-pro'
 const rows=JSON.parse(fs.readFileSync(path.join(base,folder,'report.json')))
 const entries={
  cruise:['巡航仪表','FLIGHT'],combat:['战斗仪表','COMBAT'],quantum:['量子倒计时','QUANTUM'],distance:['剩余航程','DISTANCE'],power:['系统电源','SYSTEMS'],atlas:['星图导航','STARMAP'],cargo:['任务与货运','CONTRACTS'],ship:['舰内导航','DECKS'],freight:['货舱配载','FREIGHT'],arms:['武器查询','ARMORY'],captain:['舰长席','CAPTAIN'],gunner:['炮手席','GUNNER'],engineer:['工程席','ENGINEERING'],torpedo:['鱼雷操控席','ORDNANCE'],evac:['紧急弹射','EJECTION']
 }
 const cards=(orient)=>Object.entries(entries).map(([id,[cn,en]],i)=>{
  const row=rows.find(e=>e.id===id&&e.orient===orient)
  if(!row||row.broken.length||row.dpr!==3)throw Error('missing '+id)
  return tile(get(folder,row.file),i+1,cn,en,orient==='land'?'#9cebdd':'#f6ce7e')
 })
 const landscape=cards('land').join(''),portrait=cards('port').join('')
 const doc=html('红米 Note 11T Pro','横竖屏仪表全览','2460 × 1080　 /　 15 VIEWS','STAR LATITUDE　 /　 RSI POLARIS','<h2 class="land">横屏　 /　 LANDSCAPE</h2>'+landscape+'<h2 class="land">竖屏　 /　 PORTRAIT</h2><div class="port">'+portrait+'</div>',3,3040,'.port{row-gap:34px}.label em{font-size:24px}')
 await emit(browser,'星纬-红米Note11TPro-横竖全览',doc,3040,92)
 await emit(browser,'星纬-红米Note11TPro-横屏',html('红米 Note 11T Pro','横屏仪表　 /　15 个窗口','2460 × 1080　 ·　 LANDSCAPE','STAR LATITUDE　 /　 RSI POLARIS',landscape,3,3830),3830)
 await emit(browser,'星纬-红米Note11TPro-竖屏',html('红米 Note 11T Pro','竖屏仪表　 /　15 个窗口','1080 × 2460　 ·　 PORTRAIT','STAR LATITUDE　 /　 RSI POLARIS',portrait,5,3220,'.label em{font-size:24px}'),3220)
}
