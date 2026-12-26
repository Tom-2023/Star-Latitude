'use strict'
// Use the shipped Canvas2D player. Capture ink boxes at draw time;
// this does not inspect a game window and does not read any game's frames.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const v=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5')
const out=path.resolve(__dirname,'../out/qa1226')
const id=process.argv[2]||'orison',rev=process.argv[3]||'r5'
const route=process.env.SL_ROUTE||''
const key='mission-caption-'+id+(route?'-'+route:'')+'-'+rev
const fold=process.argv.includes('--fold')
const compact=process.argv.includes('--compact')
const variants=compact?[[926,428],[800,365],[844,390],[896,414],[915,412],[932,430],[999,426],[898,428],[899,428],[1030,489],[1030,490],[620,428],[621,428],[640,360],[720,360],[800,450],[852,480],[428,428],[540,480],[490,490],[710,490],[810,490]]:fold?[[902,800],[800,902],[999,426],[426,999]]:[[1920,1080],[1600,900],[1280,720],[1366,768],[2560,1080],[3440,1440],[3840,1080],[1024,768],[1080,1920],[1680,1050],[926,428],[390,844],[720,720],[880,720]]
const slash=s=>s.replace(/\s+/g,' ').trim()
function approve(script,raw){
 assert.equal(slash(script.map(c=>c[2]).join(' ')),slash(raw.map(c=>c[2]).join(' ')))
 assert.equal(slash(script.map(c=>c[3]).join(' ')),slash(raw.map(c=>c[3]).join(' ')))
 for(const [a,b,cn,en] of raw){
  const cues=script.filter(c=>c[0]>=a&&c[1]<=b)
  assert.equal(cues[0][0],a)
  assert.equal(cues.at(-1)[1],b)
  assert.equal(cues.map(c=>c[2]).join('  '),cn)
  assert.equal(cues.map(c=>c[3]).join(' '),en)
 }
}
// The approved silent draft is still the text and shot reference. In the
// voiced cut, each caption instead follows the measured voice onsets.
// Check both sides of the B-key intro remix. The baseline has the accepted
// voice and exact cue schedule. Its hash must remain valid and the product
// must match the independently staged mix with the same number of PCM samples.
function introReceipt(file,baseHash,frames){
 const home=path.resolve(__dirname,'../out/qa1226/mission-intro-050')
 const receipt=JSON.parse(fs.readFileSync(path.join(home,'ledger.json'),'utf8'))
 const hash=p=>require('node:crypto').createHash('sha256').update(fs.readFileSync(p)).digest('hex')
 const name=path.basename(file),mix=receipt.tracks[name]
 assert.equal(receipt.sampleRate,48000)
 assert.equal(receipt.keys.replace(/\\/g,'/'),'star-big-title-0.3.0/src/cinematic-04-long.wav')
 assert.equal(hash(path.resolve(__dirname,'..',receipt.keys)),receipt.sha256)
 assert.equal(mix.original,baseHash)
 assert.equal(hash(path.join(home,'baseline',name)),baseHash)
 assert.equal(hash(path.join(home,'v5',name)),mix.sha256)
 assert.equal(hash(file),mix.sha256)
 assert.notEqual(mix.sha256,baseHash)
 assert.equal(mix.frames,frames)
 assert.ok(mix.hits.length>10&&mix.keysTail<3.5&&mix.post4PCMExact&&mix.post4Corr>.9996)
 assert.ok(mix.level.dbtp< -2&&Math.abs(mix.level.lufs-mix.originalLevel.lufs)<.6)
 if(name.startsWith('onyx-'))assert.ok(mix.speechOverKeysDB>15)
 return mix.sha256
}
function verifyVoicedCut(script,info,ref){
 const read=f=>fs.readFileSync(path.join(out,f))
 const json=f=>JSON.parse(read(f).toString('utf8').replace(/^\ufeff/,''))
 const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex')
 const q='mission-tracks/'+id
 const original='mission-'+id+'-script.json',draft=json(original)
 const aligned=json(q+'-aligned.json'),mix=json(q+'-cuts.json')
 assert.equal(hash(read(original)),mix.scriptHash)
 approve(draft.cues,json(ref))
 assert.deepEqual(script.map(c=>c.slice(2)),draft.cues.map(c=>c.slice(2)))
 assert.deepEqual(info.beats,draft.beats)
 assert.deepEqual(info.beats,aligned.beats)
 assert.equal(info.duration,mix.duration)
 assert.deepEqual(script,aligned.cues)
 assert.equal(script.length,mix.cuts.length)
 for(const [i,c] of script.entries()){
  const a=mix.cuts[i]
  assert.equal(a.line,i+1)
  assert.deepEqual(c.slice(0,2),a.subtitle)
  assert.ok(c[0]>=0&&c[0]<=a.voice[0]&&a.voice[0]<a.voice[1]&&a.voice[1]<=c[1]&&c[1]<=info.duration)
  if(i)assert.ok(c[0]-script[i-1][1]>=.08999)
 }
 const file=path.join(v,id+'-voice.mp3')
 let trackHash=mix.sha256
 if(id==='orison'){
  assert.deepEqual(info.speaker,['沃德指挥官','Cmdr. Ward','#99eccb'])
  trackHash=introReceipt(file,mix.sha256,Math.round(info.duration*48000))
 }else assert.equal(hash(fs.readFileSync(file)),mix.sha256)
 assert.equal(hash(read(q+'-review.mp3')),mix.sha256)
 return {scriptHash:mix.scriptHash,originalTrack:mix.sha256,trackHash,approvedGroups:json(ref).length,voiceCuts:mix.cuts.length,duration:info.duration}
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--allow-file-access-from-files','--mute-audio']})
 try{
  const p=await browser.newPage({viewport:{width:1920,height:1080}})
  const err=[]
  p.on('pageerror',e=>err.push(e.message))
  await p.goto('about:blank')
  await p.evaluate(url=>{const el=document.createElement('base');el.href=url;document.head.append(el)},pathToFileURL(path.dirname(v)+path.sep).href)
  if(fold)await p.evaluate(()=>{window.latitudeUnit='phone';window.latitudePrefs={phoneBriefings:true};document.body.dataset.device='mobile'})
  await p.evaluate(controls=>{window.testControls=controls},process.argv.includes('--controls'))
  await p.addStyleTag({path:path.join(v,'mission-film.css')})
  for(const x of ['command-tour-spec','command-tour-lines','command-tour','mission-film','mission-film-'+id])await p.addScriptTag({path:path.join(v,x+'.js')})
  await p.evaluate(({id,route})=>{
    window.cues=SLMissionFilm.script(id,route)
    window.canvasText=[]
    const old=CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText=function(str,x,y,max){
      if(this.canvas.closest('.sl-mission-film')&&this.globalAlpha>.1){
       const m=this.measureText(str),mat=this.getTransform(),sx=Math.min(1,(max||Infinity)/m.width)
       const l=x-m.actualBoundingBoxLeft*sx,r=x+m.actualBoundingBoxRight*sx
       const t=y-m.actualBoundingBoxAscent,b=y+m.actualBoundingBoxDescent
       if(mat.b===0&&mat.c===0)canvasText.push({str,l:l*mat.a+mat.e,r:r*mat.a+mat.e,t:t*mat.d+mat.f,b:b*mat.d+mat.f,sx})
      }
      return old.apply(this,arguments)
    }
  },{id,route})
  const script=await p.evaluate(()=>cues)
  const source={orison:'奥里森-05-出发前.json',hathor:'哈索尔-02-班前.json'}[id]
  const ref=process.argv.slice(4).find(k=>!k.startsWith('--'))||source
  const proof=source?verifyVoicedCut(script,await p.evaluate(id=>SLMissionFilm.info(id),id),ref):null
  if(ref&&!proof)approve(script,JSON.parse(fs.readFileSync(path.join(out,ref),'utf8').replace(/^\ufeff/,'')))
  const all=[],bad=[]
  for(const [width,height] of variants){
   await p.setViewportSize({width,height})
   const r=await p.evaluate(async({id,route,width,height})=>{
    const f=SLMissionFilm.mount(document.body,{id,route,paused:true,clean:!window.testControls})
    if(window.testControls){
     const timeout=performance.now()+2200
     while(f.root.dataset.flight!=='play'&&performance.now()<timeout)await new Promise(requestAnimationFrame)
     if(f.root.dataset.hide!=='no')throw new Error('controls missing')
    }
    const c=f.root.querySelector('canvas')
    const issues=[],counts=[]
    const controlTop=window.testControls?f.root.querySelector('.sfm-bar').offsetTop*c.height/c.clientHeight:Infinity
    let tight=1,wrapped=0,dist=Infinity
    for(let i=0;i<cues.length;i++){
      const [a,b,cn,us]=cues[i]
      canvasText.length=0
      f.jump((a+b)*500,true)
      const q=canvasText.findIndex(k=>k.str===cn)
      if(q<0){issues.push([i,'Chinese missing']);continue}
      const cc=canvasText.slice(q)
      // A named speaker occupies a separate measured colour run.
      const english=cc.slice(1).filter(k=>!k.str.endsWith(':  ')).map(k=>k.str).join(' ')
      if(english!==us)issues.push([i,'EN mismatch',english])
      const rows=cc.filter(k=>!k.str.endsWith(':  '))
      if(rows.length>2)wrapped++
      for(let j=0;j<rows.length;j++){
        const t=rows[j]
        tight=Math.min(tight,t.sx)
        if(t.b>controlTop-1)issues.push([i,'overlaps controls',t.b-controlTop])
        if(t.l<0||t.r>c.width+.01||t.t<0||t.b>c.height+.01)issues.push([i,'viewport',t])
        if(j){
          dist=Math.min(dist,t.t-rows[j-1].b)
          if(t.t<rows[j-1].b-.5)issues.push([i,'overlapping caption',rows[j-1].b-t.t])
        }
        for(let k=0;k<q;k++){
          const other=canvasText[k]
          if(Math.min(t.r,other.r)>Math.max(t.l,other.l)+1&&Math.min(t.b,other.b)>Math.max(t.t,other.t)+1)issues.push([i,'overlap with map',other.str])
        }
      }
      counts.push(rows.length)
    }
    f.close(true)
    return {width,height,issues,tight,wrapped,dist,total:cues.length,controls:!!window.testControls}
   },{id,route,width,height})
   all.push(r);if(r.issues.length)bad.push(r)
  }
  const ledger={clips:id,proof,draft:rev,count:script.length,
    maxZh:Math.max(...script.map(a=>a[2].length)),maxEn:Math.max(...script.map(a=>a[3].length)),minSec:+Math.min(...script.map(a=>a[1]-a[0])).toFixed(2),
    tests:script.length*all.length,totalIssues:bad.reduce((s,a)=>s+a.issues.length,0),errors:err,measurements:all}
  const dest=process.env.SL_MISSIONS_OUT||out
  fs.mkdirSync(dest,{recursive:true})
  fs.writeFileSync(path.join(dest,key+'.json'),JSON.stringify(ledger,null,2))
  console.log(key,ledger.tests,'checks',ledger.totalIssues,'issues;',bad.slice(0,3).map(a=>[a.width,a.issues.slice(0,2)]))
  assert.equal(ledger.totalIssues,0)
  assert.deepEqual(err,[])
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
