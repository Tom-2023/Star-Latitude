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
  siteLibrary: (action='read')=>ipcRenderer.invoke('site-library',action),
  updateState: ()=>ipcRenderer.invoke('update-state'),
  updateCheck: ()=>ipcRenderer.invoke('update-check'),
  updateInstall: ()=>ipcRenderer.invoke('update-install'),
  updateSeen: k=>ipcRenderer.invoke('update-seen',k),
  onUpdate: cb=>ipcRenderer.on('update-changed',(_,info)=>cb(info)),
  ready: ()=>ipcRenderer.invoke('settings-ready'),
  accountHistory: ()=>ipcRenderer.invoke('account-history'),
  clearAccountHistory: ()=>ipcRenderer.invoke('clear-account-history'),
  support: id=>ipcRenderer.invoke('support',id),
  reportPreview: which=>ipcRenderer.invoke('diagnostic-preview',which),
  composeIssue: (id,consent)=>ipcRenderer.invoke('diagnostic-issue',id,consent),
  discardReport: ()=>ipcRenderer.invoke('diagnostic-discard'),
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