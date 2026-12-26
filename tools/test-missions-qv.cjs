'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const root=path.resolve(__dirname,'..'),dest=process.env.SL_MISSIONS_OUT||path.join(root,'out/qa1226'),url=pathToFileURL(path.join(root,'MERIDIAN-1.2/app/src/renderer')+path.sep).href
async function run(){
 fs.mkdirSync(dest,{recursive:true})
 const file=path.join(dest,'mission-qv-test.html')
 fs.writeFileSync(file,'<!doctype html><meta charset="utf-8"><base href="'+url+'"><link rel="stylesheet" href="crew-console.css"><link rel="stylesheet" href="v5/mission-film.css"><style>*{box-sizing:border-box}body{background:#071723;color:white;margin:0;font-family:system-ui}#f{width:100vw;height:100vh;position:relative;--accent:#9AE6FF}</style><div id="f"></div>'+['mission-film','strike-hulls','strike-lines','strike-scene','strike-brief'].map(f=>'<script src="v5/'+f+'.js"></script>').join(''))
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true})
 const page=await b.newPage({viewport:{width:1280,height:720}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 try{
  await page.goto(pathToFileURL(file).href)
  await page.evaluate(()=>{
   const S=window.StrikeBrief;
   const title='需要战术打击群\\n[互安防务 - 战术打击群]<EM3>300 REP</EM3><EM4>[蓝图]</EM4>'
   const contracts=[
     [{id:12,title},true],[{id:'7',title:'Seeking Tactical Strike Group\n[Intersec]' },true],[{id:'a',title:'@Intersec_TSG_Group_Title_001'},true],
     ...['协助人民联盟飞船宁静号','战略轰炸','检索剜度数据','保卫人民联盟飞行员','撤离任务','战术轰炸行动'].map(x=>[{id:12,title:x+'\n[互安防务 - 战术打击群]'},false]),
     [null,false],[{title,id:''},false],[{title,id:2,total:3,completed:3},false],[{title:'Other\\n[Seeking Tactical Strike Group]',id:8},false],
     [{title:'Distress signal',objective:'Seeking Tactical Strike Group',id:7},false]]
   for(const [contract,val] of contracts)if(S.activeGroup(contract)!==val)throw Error(JSON.stringify(contract))
   for(const [mode,id,want] of [['arrival','',true],['contract','',false],['contract','42',true],['off','42',false]]){
     window.latitudePrefs={qvTrigger:mode}
     const m={ship:{name:'Polaris'},contract:{title,id}}
     S.queue('tsg',false);S.tick(document.getElementById('f'),m,false,false)
     if(!!document.querySelector('.sl-brief')!==want)throw Error('tick mismatch '+mode+' '+id)
     S.clear()
   }
   if(window.SLBriefLegacyLines)throw Error('unexpected second script')
  })
  let checks=0
  const proof=[]
  for(const released of [true]){
   const status=await page.evaluate(async()=>{
    window.latitudePrefs={qvTrigger:'off'}
    const s=StrikeBrief.mount(document.getElementById('f'),{steady:true})
    const audio=new Audio('v5/strike-voice.mp3')
    await new Promise((r,j)=>{audio.addEventListener('error',()=>j(new Error('missing mp3')));audio.onloadedmetadata=r})
    let checks=0
    for(const [a,b,who,en,zh] of SLBriefLines){
      s.jump((a+b)*.5,true)
      let box=s.root.querySelector('.sb-captions')
      if(!box.innerText.includes(en)||!box.innerText.includes(zh)||+box.style.opacity<.1)throw Error('wrong cue '+a+' '+box.textContent)
      ++checks
    }
    s.jump(4200,true);window.step=s
    if(!s.root.querySelector('.sb-brief-meta').innerText.includes('救出加布'))throw Error('dossier missing')
    return {duration:audio.duration,checks}
   })
   checks+=status.checks
   proof.push(status)
   assert.ok(Math.abs(status.duration-83.4)<.1)
   await page.screenshot({path:path.join(dest,'mission-qv-dossier.png')})
   await page.evaluate(()=>window.step.close(true))
  }
  assert.deepEqual(errors,[])
  fs.writeFileSync(path.join(dest,'mission-qv-check.json'),JSON.stringify(proof,null,2))
  console.log('14 contract cases, 4 trigger modes, '+checks+' dual caption cues checked',proof)
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
