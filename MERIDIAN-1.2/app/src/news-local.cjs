'use strict'
const {createHash}=require('node:crypto')
const editions=require('./news-cn.json')
function digest(a){return createHash('sha256').update(a.title+'\n'+(a.summary||'')).digest('hex')}
function heading(title){
 const s=title.replace(/^Letter From The Chairman\b/i,'制作人来信')
 .replace(/^This Week in Star Citizen\b/i,'《星际公民》本周看点')
 .replace(/^Star Citizen Alpha\s+([.\dA-Za-z-]+)(?:\s+Patch Notes)?$/i,'《星际公民》Alpha $1 更新说明')
 .replace(/^Inside Star Citizen\s*[:–-]/i,'走进星际公民 · ')
 .replace(/^Star Citizen Live\s*[:–-]/i,'星际公民直播 · ')
 .replace(/^Q&A:/i,'问答 · ').replace(/\bPatch Notes\b/gi,'更新说明')
 .replace(/\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d\d?)(?:st|th|nd|rd)?,?\s+(20\d\d)/ig,(m,d,y)=>y+'年'+(1+['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(m.slice(0,3).toLowerCase()))+'月'+d+'日')
 return s!==title&&/[\u4e00-\u9fff]/.test(s)&&!/[a-z]{7,}/i.test(s)?s:''
}
function translated(a,bank){
 const id=digest(a),row=editions[id]||bank?.[id]
 if(!row&&!heading(a.title))return a
 const [titleZh,summaryZh]=row||[heading(a.title),'']
 return {...a,titleZh,summaryZh,translatedBy:editions[id]?'editor':row?'local':'term'}
}
function bilingual(packet,bank){
 return !packet?null:{...packet,items:packet.items.map(i=>translated(i,bank))}
}
module.exports={digest,heading,bilingual,translated}
