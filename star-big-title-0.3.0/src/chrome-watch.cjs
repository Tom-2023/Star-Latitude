'use strict'

// Native Windows caption buttons are outside Chromium's page. Keep their paint in
// step with the renderer when daylight changes or a sleeping laptop wakes.
// At fractional Windows scale a native opaque plate can overhang the
// Chromium band by one physical pixel. Only the glyphs need separate paint.
function overlay({symbolColor,height}) {
  return {color:'#00000000',symbolColor,height}
}
function watch(win, windowPalette) {
  let timer
  function dispose() {
    clearTimeout(timer)
    for (const event of ['show','restore','focus']) win.removeListener(event, sync)
    win.removeListener('closed', dispose)
  }
  function sync() {
    clearTimeout(timer)
    if (win.isDestroyed()) return dispose()
    const now = new Date()
    const next = new Date(now)
    const hour = now.getHours()
    next.setHours(hour < 7 ? 7 : hour < 19 ? 19 : 31, 0, 0, 35)
    timer = setTimeout(sync, Math.max(100, next-now))
    timer.unref?.()
    const palette = windowPalette()
    try {
      win.setBackgroundColor(palette.color)
      win.setTitleBarOverlay?.(overlay(palette))
    } catch { /* The window may be closing or its host may not implement WCO. */ }
  }
  for (const event of ['show','restore','focus']) win.on(event, sync)
  win.once('closed', dispose)
  sync()
  return dispose
}
module.exports = {watch, overlay}
