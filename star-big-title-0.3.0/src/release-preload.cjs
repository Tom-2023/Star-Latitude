const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('settings', {
  state: () => ipcRenderer.invoke('settings'),
  licenses: () => ipcRenderer.invoke('licenses'),
  change: (key, value) => ipcRenderer.invoke('preference',key,value),
  previewSound: () => ipcRenderer.invoke('preview-sound'),
  adjustVolume: volume => ipcRenderer.invoke('adjust-volume',volume),
  connect: secret => ipcRenderer.invoke('connect',secret),
  disconnect: () => ipcRenderer.invoke('disconnect'),
  forget: () => ipcRenderer.invoke('forget'),
  listen: callback => ipcRenderer.on('state', (_,state) => callback(state)),
})
contextBridge.exposeInMainWorld('latitude', {
  support: ()=>ipcRenderer.invoke('support'),
  quit: ()=>ipcRenderer.invoke("decline"),
  proceed: answer=>ipcRenderer.invoke('acknowledge',answer),
  external: name=>ipcRenderer.invoke('source',name),
  showConnect: cb=>ipcRenderer.on('show-connect',()=>cb()),
  download: (action,ip)=>ipcRenderer.invoke('companion-download',action,ip),
  outputs: ()=>ipcRenderer.invoke('panel-status'),
  panels: scope=>ipcRenderer.invoke('open-panels',scope),
  logs: ()=>ipcRenderer.invoke('show-logs'),
})
window.addEventListener('error',e=>ipcRenderer.invoke('ui-error',e.target===window?'script':'resource'),true)
window.addEventListener('unhandledrejection',()=>ipcRenderer.invoke('ui-error','rejection'))