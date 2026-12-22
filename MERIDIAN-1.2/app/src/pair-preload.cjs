// Star Latitude · Pilot 04b · adapted for the integrated build, 2026-12-22. See NOTICE.
'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('pairing',{
 listen(cb){ipcRenderer.on('pair-state',(_,s)=>cb(s))},
 act(action,value,slot){ipcRenderer.send('pair-action',action,value,slot)}
});
contextBridge.exposeInMainWorld('displaySettings',{listen:cb=>ipcRenderer.on('display-prefs',(_,msg)=>cb(msg))})