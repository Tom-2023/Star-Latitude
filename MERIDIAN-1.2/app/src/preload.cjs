// Star Latitude · Pilot 04c · adapted for the integrated build, 2026-12-23. See NOTICE.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

// Applies only to this desktop renderer, never to a paired mobile browser.
let shield=false;
ipcRenderer.on('panel-shield',(_event,value)=>{shield=value===true});
for(const event of ['pointerdown','pointerup','mousedown','mouseup','click','dblclick','auxclick','contextmenu','wheel','dragstart','touchstart']){
 window.addEventListener(event,e=>{
  if(!shield||!e.isTrusted)return;
  if(e.cancelable)e.preventDefault();
  e.stopImmediatePropagation();
 },{capture:true,passive:false});
}
contextBridge.exposeInMainWorld('monitor', {
  narrate:packet=>ipcRenderer.send('panel-narrate',packet),
  onEvacuation:cb=>{
   let changed=false
   ipcRenderer.on('evacuation',(_,id)=>{changed=true;cb(id)})
   ipcRenderer.invoke('evac-current').then(id=>{if(!changed)cb(id)}).catch(()=>{})
  },
  silenceAlarm:id=>ipcRenderer.invoke('evac-mute',id),
  onVoiceView:cb=>ipcRenderer.on('voice-view',(_,msg)=>{
   let status='blocked'
   try{status=cb(msg)}catch{}
   ipcRenderer.send('panel-voice-view-reply',msg.seq,typeof status==='string'?status:'blocked')
  }),
  onVoice:cb=>ipcRenderer.on('voice-input-status',(_,msg)=>cb(msg)),
  watchReplay:cb=>ipcRenderer.on('replay-watch',(_,active)=>cb(active===true)),
  replayState:packet=>ipcRenderer.send('replay-state',packet),
  openMapSource:key=>ipcRenderer.invoke('open-map-source',key),
  onControl(callback) {
    const handler = (_event, message) => callback(message);
    ipcRenderer.on('control', handler);
    return () => ipcRenderer.removeListener('control', handler);
  },
  onIdleMedia(callback) {
    const handler = (_event, packet) => callback(packet);
    ipcRenderer.on('idle-media', handler);
    return () => ipcRenderer.removeListener('idle-media', handler);
  },
  onHardware(callback) {
    const handler = (_event, sample) => callback(sample);
    ipcRenderer.on('hardware', handler);
    return () => ipcRenderer.removeListener('hardware', handler);
  },
  onTelemetry(callback) {
    const handler = (_event, model) => callback(model);
    ipcRenderer.on('telemetry', handler);
    return () => ipcRenderer.removeListener('telemetry', handler);
  },
  onTelemetryStatus(callback) {
    const handler = (_event, status) => callback(status);
    ipcRenderer.on('telemetry-status', handler);
    return () => ipcRenderer.removeListener('telemetry-status', handler);
  },
  walletHistory(){return ipcRenderer.invoke('panel-history')},
  pinView(key){return ipcRenderer.invoke('pin-view',key)},
  cargoPlan(row){return ipcRenderer.invoke('cargo-plan',row)},
  mineLog(row){return ipcRenderer.invoke('mine-log',row)},
  armsCatalog(stamp=''){return ipcRenderer.invoke('arms-index',stamp)},
  siteCatalog(stamp=''){return ipcRenderer.invoke('site-index',stamp)},
  onMarketUpdated(cb){ipcRenderer.on('market-updated',()=>cb())},
  stationQuotes(site,refresh=false){return ipcRenderer.invoke('station-quotes',site,refresh===true)},
  miningData(refresh=false){return ipcRenderer.invoke('mining-data',refresh===true)},
  press(key,stamp){return ipcRenderer.invoke('manual-control',key,stamp)},
  report(status) {
    ipcRenderer.send('renderer-status', status);
  },
});
contextBridge.exposeInMainWorld('displaySettings',{listen:cb=>ipcRenderer.on('display-prefs',(_,msg)=>cb(msg))})
