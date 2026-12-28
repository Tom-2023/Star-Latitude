'use strict'
// Shared by the settings renderer and the main process. Zero disables the
// optional gate, except lead=0 which keeps the adaptive pull-up horizon.
const limits=Object.freeze({
 height:[1,100000,1], ceiling:[0,100000,1], descent:[0.1,5000,0.1],
 speed:[0,20000,0.1], lead:[0,60,1], interval:[2,60,1]
})
const travel={speed:0,direction:'min'}
const repeat={mode:'once',interval:5}
const defaults=Object.freeze({
 terrain:Object.freeze({height:500,descent:12,...travel}),
 sink:Object.freeze({height:5000,descent:20,...travel}),
 pull:Object.freeze({ceiling:0,descent:12,...travel,lead:0}),
 gearCheck:Object.freeze({height:150,descent:2,...travel,...repeat}),
 radarAlarm:Object.freeze({...repeat})
})
function validate(key,raw){
 if(!Object.hasOwn(defaults,key)||!raw||typeof raw!=='object'||Array.isArray(raw))return null
 const fields=Object.keys(defaults[key])
 if(Object.keys(raw).length!==fields.length)return null
 const rule={}
 for(const k of fields){
  if(!Object.hasOwn(raw,k))return null
  const value=raw[k]
  if(k==='mode'){
   if(value!=='once'&&value!=='repeat')return null
  }else if(k==='direction'){
   if(value!=='min'&&value!=='max')return null
  }else{
   const [min,max,step]=limits[k]
   if(!Number.isFinite(value)||value<min||value>max||
      (step===1?!Number.isInteger(value):!Number.isInteger(value*10)))return null
  }
  rule[k]=value
 }
 return Object.freeze(rule)
}
function speedMatches(rule,value){
 // A scalar of 0 can also be an omitted protobuf field. A descending craft
 // has positive total speed. Do not turn absent data into a slow approach.
 if(rule.speed===0)return true
 if(!Number.isFinite(value)||value<=0)return false
 const threshold=Math.fround(rule.speed)
 return rule.direction==='max'?value<=threshold:value>=threshold
}
module.exports={limits,defaults,validate,speedMatches}
