'use strict'
// Export script and bilingual / individual SRT from the actual renderer.
// No TTS, account, paid tools or video assets are used.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const v5=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5')
const out=process.env.SL_MISSIONS_OUT||path.resolve(__dirname,'../out/qa1226')
const selected=process.argv.slice(2)
fs.mkdirSync(out,{recursive:true})
global.window={}
require(path.join(v5,'mission-film.js'))
const player=window.SLMissionFilm
const clock=t=>{
 const n=Math.round(t*1000)
 return [Math.floor(n/3600000),Math.floor(n/60000)%60,Math.floor(n/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')+','+String(n%1000).padStart(3,'0')
}
for(const name of ['orison','nyx','onyx','hathor']){
 if(selected.length&&!selected.includes(name))continue
 const file=path.join(v5,'mission-film-'+name+'.js')
 if(!fs.existsSync(file)&&!selected.length)continue
 require(file)
 assert.ok(player.has(name),'registration or cue validation failed: '+name)
 for(const route of name==='onyx'?['',...new Set([...window.SLOnyx.routes(),...window.SLOnyx.scenarios()].map(x=>x.id))]:['']){
 const cues=player.script(name,route)
 assert.ok(cues.length)
 const {duration,title,beats,speaker}=player.info(name,route)
 const words=cues.map(c=>c[3]).join(' ').split(/\s+/).length
 const base=path.join(out,'mission-'+name+(route?'-'+route:''))
 for(const language of ['zh','en','dual']){
   const srt=cues.map(([a,b,cn,us],i)=>{
     const zh=speaker?speaker[0]+'　'+cn:cn,en=speaker?speaker[1]+': '+us:us
     return [String(i+1),clock(a)+' --> '+clock(process.env.SL_REVIEW_HOLD==='1'&&i===cues.length-1?duration+1:b),...(language==='dual'?[zh,en]:[language==='zh'?zh:en])].join('\r\n')}).join('\r\n\r\n')
   fs.writeFileSync(base+'-'+language+'.srt','\uFEFF'+srt+'\r\n','utf8')
   assert.equal((fs.readFileSync(base+'-'+language+'.srt','utf8').match(/ --> /g)||[]).length,cues.length)
 }
 for(const [i,language] of [[2,'zh'],[3,'en']])fs.writeFileSync(base+'-'+language+'-script.txt',cues.map(row=>row[i]).join('\r\n\r\n')+'\r\n')
 fs.writeFileSync(base+'-script.json',JSON.stringify({title,speaker,duration,beats,cues,words},null,2))
 console.log('PASS '+name+' '+route+' '+duration+' s, '+cues.length+' bilingual cues, '+words+' English words.')
 }
}
