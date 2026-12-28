const fs = require('node:fs')
const path = require('node:path')
const titleOptions = require('./title-options.cjs')
const styleOptions = require('./style-options.cjs')

const valid = {
  mode: v => ['en','zh','both'].includes(v),
  ui: v => ['en','zh'].includes(v),
  sound: v => typeof v === 'boolean',
  quantumZoom: v => typeof v === 'boolean',
  motionB: v => v === 'classic'||v === 'new',
  motionC: v => v === 'classic'||v === 'new',
  titleTiming: v => v === 'short'||v === 'long',
  titleStyle: v => typeof v === 'string' && Object.hasOwn(styleOptions,v),
  volume: v => Number.isInteger(v) && v >= 0 && v <= 100,
}
const timing=require('./title-motion.js')
for(const key of timing.keys)valid[key]=timing.valid
for (const [key,{min,max,step,engineeringMax}] of Object.entries(titleOptions)) {
  valid[key] = (v,style) => Number.isInteger(v) && v >= min && v <= (style==='engineering' ? engineeringMax??max : max) && (v - min) % step === 0
}

function preferences(folder, locale) {
  const file = path.join(folder,'settings.json')
  const value = { mode:'both', ui:/^zh\b/i.test(locale) ? 'zh' : 'en', sound:true, volume:35, quantumZoom:false, titleStyle:'original' }
  for (const [key,option] of Object.entries(titleOptions)) value[key] = option.default
  try {
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'))
    // The previous slider expressed scale relative to the original 85% width.
    if (saved?.titleWidth === undefined && Number.isInteger(saved?.fontScale) &&
        saved.fontScale >= 25 && saved.fontScale <= 115) {
      saved.titleWidth = Math.round(saved.fontScale * 85 / 100)
    }
    // Migrate cooldowns saved by the previous one-second slider.
    const seconds = saved?.cooldownSeconds
    const { min, max, step } = titleOptions.cooldownSeconds
    if (Number.isInteger(seconds) && seconds >= min && seconds <= max) {
      saved.cooldownSeconds = Math.round(seconds / step) * step
    }
    for (const [key,accepts] of Object.entries(valid)) {
      if (accepts(saved?.[key],saved?.titleStyle)) value[key] = saved[key]
    }
    for (const key of ['titleX','titleY']) {
      if (!valid[key](saved?.[key])) value[key] = styleOptions[value.titleStyle][key]
    }
  } catch { /* New profile or damaged file: start with safe defaults. */ }

  function set(key, next) {
    if (typeof key !== 'string' || !Object.hasOwn(valid,key) || !valid[key](next,value.titleStyle)) return false
    if (value[key] === next) return true
    const updated = {...value,[key]:next}
    if (key === 'titleStyle') {
      if (!valid.titleWidth(updated.titleWidth,next)) updated.titleWidth = styleOptions[next].titleWidth ?? titleOptions.titleWidth.default
      for (const axis of ['titleX','titleY']) {
        if (value[axis] === styleOptions[value.titleStyle][axis]) updated[axis] = styleOptions[next][axis]
      }
    }
    try {
      fs.writeFileSync(file + '.tmp', JSON.stringify(updated) + '\n')
      fs.renameSync(file + '.tmp',file)
      Object.assign(value,updated)
      return true
    } catch { return false }
  }
  function patch(changes) {
    const style=changes.titleStyle??value.titleStyle
    if (!Object.entries(changes).every(([k,v])=>Object.hasOwn(valid,k)&&valid[k](v,style))) return false
    if (!valid.titleWidth(changes.titleWidth??value.titleWidth,style)) return false
    if (Object.keys(changes).every(k=>value[k]===changes[k])) return true
    try {
      fs.writeFileSync(file + '.tmp', JSON.stringify({...value,...changes}) + '\n')
      fs.renameSync(file + '.tmp',file)
      Object.assign(value,changes)
      return true
    } catch { return false }
  }
  return { value, set, patch }
}

module.exports = { preferences }
