// Star Latitude · Pilot 04b · adapted for the integrated build, 2026-12-22. See NOTICE.
'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('telemetrySettings',{
 save:key=>ipcRenderer.invoke('v5-setting','save',key),
 clear:()=>ipcRenderer.invoke('v5-setting','clear')
});
contextBridge.exposeInMainWorld('displaySettings',{listen:cb=>ipcRenderer.on('display-prefs',(_,msg)=>cb(msg))})
