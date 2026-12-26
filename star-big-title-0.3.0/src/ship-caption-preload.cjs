'use strict'
const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('shipSpeech',{on:fn=>{ipcRenderer.on('ship-caption',(_,p)=>fn(p))}})
