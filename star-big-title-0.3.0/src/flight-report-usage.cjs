'use strict'
// The record is an allow-listed action ID. Never store speech, search text,
// phone data, ship nicknames, slider values or a replay path here.
const fs=require('node:fs')
const {labels,panels}=require('./deck-model.js')
const {vocabulary}=require('./voice-commands.cjs')
const home=require('./voice-home.cjs')
const tags={'desk.dock':home.dockTopics,'desk.page':home.pages,'desk.topic':home.topics,'desk.find':home.switches,'desk.learn':home.platforms,'desk.switch':home.switches,'desk.event':home.events}
const questions=new Set(['desk.dock','desk.topic','desk.find','desk.learn'])
const actions=new Set(['film.play','tour.play','site.ships','site.parts','map.place','deck.level','deck.name','drive.shop','mineral.find','ship.price','ship.weapons','walk.place','desk.seek','desk.skin','desk.replay','desk.record','desk.number','desk.mark'])
const devices=new Set(['phone','display','deck','desk','speech','ask'])
const system={gear:'gear.toggle',coupled:'coupled.toggle',lock:'lock.toggle',dooropen:'door.open',doorclose:'door.close',lights:'lights.toggle',vtol:'vtol.toggle',atc:'atc.request'}
function canonical(id,arg){
 if(!id||typeof id!=='string'||id==='none'||id==='voice.wake')return
 if(Object.hasOwn(tags,id)){
  const field=String(arg||'').split('/')[0]
  if(Object.hasOwn(tags[id],field))return id+':'+field
  if(id==='desk.event'||id==='desk.switch')return id
  return
 }
 if(id==='pin'){
  return Object.keys(panels).find(k=>panels[k]===arg)
 }
 if(Object.hasOwn(system,id))return system[id]
 if(Object.hasOwn(labels,id)||Object.hasOwn(vocabulary,id)||actions.has(id))return id
 if(Object.hasOwn(labels,'tool.'+id))return 'tool.'+id
}
const safeCount=n=>Number.isSafeInteger(n)&&n>0?n:0
function usageStore({disk,can,atomic,os,clock,enabled,recorder}){
 const path=disk('desktop-usage.dat')
 let count=0,launch=0,top={},memory=false,unreadable=false
 try{
  if(fs.existsSync(path)){
   const pathInfo=fs.lstatSync(path)
   if(!can()||!pathInfo.isFile()||pathInfo.size>1048576)throw Error()
   const row=JSON.parse(os.decryptString(fs.readFileSync(path)))
   count=safeCount(row.count)
   for(const [key,value]of Object.entries(row.top||{})){
    const [name,target]=key.split(':')
    if(questions.has(name)&&canonical(name,target)===key)top[key]=safeCount(value)
   }
  }
 }catch{unreadable=true;memory=true}
 function save(){
  if(unreadable||!can()){memory=true;return}
  try{atomic(path,os.encryptString(JSON.stringify({count,top})));memory=false}catch{memory=true}
 }
 function record({source,id,state='opened',value}={}){
  if(!enabled()||!devices.has(source)||!['sent','opened'].includes(state))return
  const key=canonical(id,value)
  if(!key)return
  const question=questions.has(id)
  if(source==='ask'&&!question)return
  if(source==='desk'||source==='ask'){
   if(source==='desk'){count++;launch++}
   if(question)top[key]=(top[key]||0)+1
   save()
  }
  const row=recorder.current(),now=clock()
  if(!row||!recorder.active()||now<row.start||Math.abs(row.end-now)>3500)return
  if(row.usage.length>=50000){row.truncated=true;recorder.touch();return}
  const event={at:now,key,source,question,state}
  row.usage.push(event)
  recorder.touch()
  if(state==='sent')return ()=>{
   if(recorder.current()!==row||!recorder.active()||event.state!=='sent')return
   event.state='confirmed';recorder.touch()
  }
 }
 function reset(){
  try{fs.rmSync(path,{force:true})}catch{return false}
  count=0;launch=0;top={};memory=false;unreadable=false;return true
 }
 function summary(){
  const popular=Object.entries(top).sort((a,b)=>b[1]-a[1])[0]
  return {launch,count,top:popular?.[0]||'',times:popular?.[1]||0,memory}
 }
 return {record,summary,reset}
}
module.exports={usageStore,canonical}
