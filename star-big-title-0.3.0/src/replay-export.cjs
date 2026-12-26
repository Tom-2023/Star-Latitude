'use strict'
// Only the top-level editor can export a selection. Instrument frames have no bridge.
if(process.isMainFrame){
 const {contextBridge,ipcRenderer}=require('electron')
 contextBridge.exposeInMainWorld('SLClips',Object.freeze({
  save:(ranges,mode)=>ipcRenderer.invoke('sl-export-selection',ranges,mode)
 }))
}
