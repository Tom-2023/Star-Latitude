const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('titles', {
  listen: callback => ipcRenderer.on('title', (_, value) => callback(value)),
  onZoomTime: callback => ipcRenderer.on('zoom-time', (_,id,ms) => callback(id,ms)),
  onClear: callback => ipcRenderer.on('clear-title', (_,finishSound) => callback(finishSound)),
  onAppearance: callback => ipcRenderer.on('appearance', (_,appearance) => callback(appearance)),
  onVolume: callback => ipcRenderer.on('sound-volume', (_,volume) => callback(volume)),
  onTitleMix: callback => ipcRenderer.on('title-mix', (_,mix) => callback(mix)),
  onPreview: callback => ipcRenderer.on('preview-sound', (_,style) => callback(style)),
  ready: (id,more) => ipcRenderer.send('title-ready', id,more===true),
})
