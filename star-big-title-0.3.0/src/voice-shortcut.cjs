'use strict'
// Use the same foreground guard as replay-key. A background game never owns
// the accelerator. The hardware deck remains unrelated to this registration.
const {valid}=require('./voice-keycodes.cjs')
function watchVoiceKey({key,wake,report,live,shortcuts,foreground,every=setInterval,cancel=clearInterval}){
 if(!valid(key))throw new Error('shortcut')
 if(key==='both'){
  const states=['off','off']
  const handles=['numadd','Shift+='].map((combo,i)=>watchVoiceKey({key:combo,wake,live,shortcuts,foreground,every,cancel,report:s=>{
   states[i]=s
   if(states.includes('off'))return
   report(states.every(v=>v==='conflict')?'conflict':states[0]==='conflict'?'padBusy':states[1]==='conflict'?'topBusy':
    states.every(v=>v==='active')?'active':'waiting')
  }}))
  return ()=>handles.forEach(stop=>stop())
 }
 const events=shortcuts||require('electron').globalShortcut
 const focused=foreground||require('./game-window.cjs').gameRect
 let owner=false,stopped=false,conflict=false,seen='',timer
 const update=next=>{if(next!==seen){seen=next;report(next)}}
 function drop(){
  if(owner){owner=false;try{events.unregister(key)}catch{}}
 }
 function guard(){try{return !stopped&&live()&&!!focused()}catch{return false}}
 function check(){
  if(!guard()){drop();update(conflict?'conflict':'waiting');return}
  if(owner)return
  try{
   // Don't rely on a duplicate register returning false in this process.
   if(!events.isRegistered(key)){
    owner=events.register(key,()=>{if(owner&&guard())wake()})===true
   }
  }catch{owner=false}
  conflict=!owner
  update(conflict?'conflict':'active')
 }
 check()
 timer=every(check,240)
 return ()=>{stopped=true;cancel(timer);drop()}
}
module.exports={watchVoiceKey}
