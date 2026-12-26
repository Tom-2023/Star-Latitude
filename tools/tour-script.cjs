'use strict'
// Offline review copies only. No account, network, TTS provider or operating-system input.
const fs=require('node:fs'),path=require('node:path')
const v=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5')
const words=require(path.join(v,'command-tour-lines')),spec=require(path.join(v,'command-tour-spec'))
const tour=require(path.join(v,'command-tour'))
const out=path.resolve(__dirname,'../out/qa1226')
fs.mkdirSync(out,{recursive:true})
const stamp=ms=>new Date(ms).toISOString().slice(11,23).replace('.',',')
const copy=(name,body)=>fs.writeFileSync(path.join(out,name),body.replaceAll('\n','\r\n'),'utf8')
const unique=new Map(),md=['# 星纬 · 伊森舰长导览','',
 '本次审阅片为无声版。下列时间按预估语速排版，尚未生成新语音。相同句子只列一个录音编号。','']
for(const id of words.ships){
 const {durationMs,cues}=tour.timeline(id),h=spec.resolve(id)
 md.push('## '+h.zh+' · '+h.name,'',h.length+' × '+h.beam+' 米，'+h.decks.length+' 个导览分区，约 '+(durationMs/1000).toFixed(1)+' 秒。','')
 const subs=[]
 for(const [i,q] of cues.entries()){
  const key=q.en
  if(!unique.has(key))unique.set(key,{line:q.id,en:q.en,zh:q.zh,used:[]})
  unique.get(key).used.push({ship:id,cue:q.id})
  md.push('**'+stamp(q.startMs).slice(3,8)+' · '+q.id+'**  ',q.en+'  ',q.zh+'  ','尾留 '+q.pause+' 秒','')
  subs.push(String(i+1),stamp(q.startMs)+' --> '+stamp(q.until),'伊森　'+q.zh,'Eason  '+q.en,'')
 }
 copy('tour-'+id+'-timing.srt',subs.join('\n')+'\n')
}
// Keep the approved captain export schema intact, add only the changed
// lines for pilot pickups. Timings remain per-role even for common phrases.
const alternate=new Map()
for(const id of words.ships){
 const a=tour.timeline(id).cues,b=tour.timeline(id,null,'pilot').cues,subs=[]
 for(const [i,q] of b.entries()){
  if(a[i].id!==q.id||a[i].en!==q.en||a[i].zh!==q.zh){
   if(!alternate.has(q.id))alternate.set(q.id,{line:q.id,from:a[i].id,en:q.en,zh:q.zh,pause:q.pause,used:[]})
   alternate.get(q.id).used.push(id)
  }
  subs.push(String(i+1),stamp(q.startMs)+' --> '+stamp(q.until),'伊森　'+q.zh,'Eason  '+q.en,'')
 }
 copy('tour-'+id+'-pilot-timing.srt',subs.join('\n')+'\n')
}
md.push('## 驾驶员版替换句','', '与舰长版共用主体旁白。各型号另存驾驶员时间轴，避免开头语长不同引起字幕错位。','')
for(const q of alternate.values())md.push('**'+q.from+' → '+q.line+'**  ',q.en+'  ',q.zh+'  ','尾留 '+q.pause+' 秒','')
copy('tour-pilot-pickups.json',JSON.stringify({revision:spec.revision,preliminary:true,cues:[...alternate.values()]},null,2)+'\n')
copy('tour-bilingual-review.md',md.join('\n'))
copy('tour-cue-library.json',JSON.stringify({revision:spec.revision,preliminary:true,cues:[...unique.values()]},null,2)+'\n')
console.log(unique.size+' unique phrases, including the previously reviewed greeting.')
