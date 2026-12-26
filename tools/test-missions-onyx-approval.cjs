'use strict'
// Exercises the offline review page and the three IDs used for full-duration previews.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const out=path.resolve(__dirname,'../out/qa1226')
const ref=JSON.parse(fs.readFileSync(path.join(out,'玛瑙-02-出发前.json'),'utf8').replace(/^\ufeff/,''))
const source=path.join(out,'mission-onyx-audio')
const play=JSON.parse(fs.readFileSync(path.join(source,'playback.json'),'utf8'))
const bank=JSON.parse(fs.readFileSync(path.join(source,'onyx.json'),'utf8'))
const decode=file=>{
 const bytes=execFileSync('ffmpeg',['-nostdin','-loglevel','error','-threads','1','-xerror','-i',file,'-map','0:a:0','-ac','1','-ar','48000','-f','f32le','-'],{maxBuffer:120*1024*1024})
 return new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
}
const reference=decode(path.join(source,'onyx.mp3'))
assert.equal(reference.length,bank.frames)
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
const verify=(key,got)=>{
 const timeline=play[key]
 const file=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer',timeline.file)
 assert.equal(got.voice,pathToFileURL(file).href,key+' active audio')
 introReceipt(file,timeline.sha256,Math.round(got.values.duration*48000))
 const audio=decode(file)
 assert.equal(audio.length,Math.round(got.values.duration*48000))
 assert.deepEqual(got.values.beats,timeline.beats)
 assert.equal(timeline.events.length,got.sheet.length)
 let tail=0,minCorr=1
 for(const [i,c] of got.sheet.entries()){
  const event=timeline.events[i],x=bank.lines[c.id]
  assert.equal(c.id,event.id);assert.equal(c.start,event.start);assert.equal(c.end,event.slotEnd)
  assert.ok(event.sample-tail>=13920,'Missing breath before '+c.id)
  assert.ok(event.endSample<=Math.round(c.end*48000)-14000,'Overrun '+c.id)
  assert.equal(event.endSample-event.sample,x.endSample-x.startSample)
  let xx=0,xy=0,yy=0
  for(let n=event.sample;n<event.endSample;n++){
   const a=audio[n],b=reference[x.startSample+n-event.sample]
   xx+=a*a;yy+=b*b;xy+=a*b
  }
  const corr=xy/Math.sqrt(xx*yy)
  assert.ok(corr>.995,key+' wrong or shifted line '+c.id+' '+corr)
  minCorr=Math.min(minCorr,corr)
  tail=event.endSample
 }
 assert.ok(audio.length-tail>38400,'Missing final breath')
 return minCorr
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--mute-audio']})
 try{
  const page=await browser.newPage({viewport:{width:1600,height:900}})
  const errors=[],external=[]
  await page.addInitScript(()=>{const Native=window.Audio;window.Audio=class extends Native{constructor(...args){super(...args);window.testVoice=this}}})
  page.on('pageerror',e=>errors.push(e.message))
  await page.route(/https?:\/\//,r=>{external.push(r.request().url());return r.abort()})
  await page.goto(pathToFileURL(path.join(out,'mission-onyx-r4-review.html')).href)
  const keys=await page.locator('[data-scene]').evaluateAll(a=>a.map(x=>x.dataset.scene))
  assert.equal(keys.length,20)
  const spoken=await page.evaluate(()=>SLOnyx.spoken())
  assert.deepEqual(Object.keys(spoken),Object.keys(ref.lines))
  for(const [id,[duration,...copy]] of Object.entries(spoken)){
   // Keep the approved recording script intact. Only these two on-screen Chinese strings differ.
   const expected=ref.lines[id].slice(1)
   if(id==='R6'){
    assert.equal(expected[0],'九层中庭有部直梯  坐回一层才能进 站点 B')
    expected[0]='九层中庭有部直梯  坐回一层才能进站点 B'
   }else if(id==='O2'){
    assert.equal(expected[0],'走对了楼翼  你能省下半趟路')
    expected[0]='走对了翼楼  你能省下半趟路'
   }
   assert.deepEqual(copy,expected,id)
   assert.equal(duration,bank.lines[id].slot)
   assert.ok(duration>=2&&duration<=10,id+' unreasonable speaking time')
  }
  const times=[]
  for(const key of keys){
   const got=await page.evaluate(key=>{
     document.querySelector('[data-scene="'+key+'"]').click()
     const m=SLMissionFilm.current,r=m.root,c=r.querySelector('canvas')
     const values=SLMissionFilm.info('onyx',key),d=SLOnyx.sheet(key)
     const t=SLMissionFilm.script('onyx',key)
     for(const b of values.beats)m.jump(b*1000,true)
     const ok=r.open&&c.width>0&&m.time>=m.duration-1
     const id=m.key,voice=window.testVoice?.src
     m.close(true)
     return {ok,id,voice,cues:t.length,values,sheet:d,dialogs:document.querySelectorAll('.sl-mission-film').length}
   },key)
   assert.equal(got.id,key)
   assert.equal(got.dialogs,0)
   assert.ok(got.ok,key+' blank canvas')
   assert.deepEqual(got.sheet.map(c=>c.id),Object.values(ref.routes[key]).flatMap(v=>v.split(' ')))
   assert.equal(got.values.beats.length,Object.keys(ref.routes[key]).length+1)
   const minCorr=verify(key,got)
   times.push({key,minCorr,cues:got.cues,lines:got.sheet.length,duration:got.values.duration})
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[])
  console.log('PASS',keys.length,'full routes;',times.reduce((a,b)=>a+b.cues,0),'subtitles;',times.reduce((a,b)=>a+b.lines,0),'voice slots; scripts equal, local only')
  const dest=process.env.SL_MISSIONS_OUT||out;fs.mkdirSync(dest,{recursive:true})
  fs.writeFileSync(path.join(dest,'mission-onyx-r4-checked.json'),JSON.stringify({times,errors,external},null,2))
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})