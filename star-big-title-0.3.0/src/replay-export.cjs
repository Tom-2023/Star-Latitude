'use strict'
// Only the top-level editor can export a selection. Instrument frames have no bridge.
if(process.isMainFrame){
 const {contextBridge,ipcRenderer}=require('electron')
 let receive
 const waiting=[]
 async function deliver(data){
  if(!receive){if(waiting.length<3)waiting.push(data);return}
  let result
  try{result=await receive(data)}catch{result={reason:'blocked'}}
  ipcRenderer.send('sl-replay-response',data.serial,result)
 }
 ipcRenderer.on('sl-replay-request',(_,data)=>{void deliver(data)})
 contextBridge.exposeInMainWorld('SLClips',Object.freeze({
  onSeek:callback=>{
   if(receive||typeof callback!=='function')return
   receive=callback
   for(const item of waiting.splice(0))void deliver(item)
  },
  save:(ranges,mode)=>ipcRenderer.invoke('sl-export-selection',ranges,mode)
 }))
}
