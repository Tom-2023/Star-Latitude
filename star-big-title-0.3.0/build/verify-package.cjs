'use strict'
// Run against the final archive, not the working tree or the generated bundle.
// Keep the packaging allow-list explicit. A new runtime module must be reviewed.
const fs=require('node:fs')
const path=require('node:path')
const hash=data=>require('node:crypto').createHash('sha256').update(data).digest('hex')
function check(dir){
 const {listPackage,extractFile}=require('@electron/asar')
 const home=path.join(__dirname,'..')
 const archive=path.join(dir,'resources','app.asar')
 const packed=new Set(listPackage(archive).map(v=>v.replaceAll('\\','/').replace(/^\/+/,'')))
 const expected=new Set(['build/generated/runner.json','src/update-public.pem','src/update-notes.json','src/links.json',
  'src/obs-client.css','src/obs-client.js','src/replay-client.js',
  'src/settings/ship-radio.css','src/settings/first-tour.css',
  'src/replay-shell.css','src/replay-shell.html','src/replay-shell.js','src/replay-timeline.css','src/replay-timeline.js',
  'src/ship-caption.html','src/ship-caption.css','src/ship-caption.js','src/settings/references.css',
  'src/settings/decks.css','src/settings/voice.css','src/settings/chrome-theme.css','src/settings/mist-glass.css','src/settings/controls.css','src/settings/health.css','src/settings/glass-unified.css','src/deck-model.js',
  'src/settings/index.html','src/settings/bundle.js','src/settings/style.css','src/settings/latitude.css','src/settings/skins.css','src/settings/signature.css','src/settings/mark.svg',
  'src/settings/app.ico','src/settings/nyx-1.webp','src/settings/LICENSES.txt','src/overlay.html','src/overlay.js','src/overlay.css','src/layout.js',
  'src/title-motion.js','src/title-face.js','src/title-themes.css','src/arrival.wav','src/cinematic-hit-04.wav','src/cinematic-04-short.wav','src/cinematic-04-long.wav','src/cinematic-classic-04-short.wav','src/cinematic-classic-04-long.wav','src/tactical-04-short.wav','src/tactical-04-long.wav','src/title-grains.js',
  'sdk/LICENSE','sdk/NOTICE'])
 for(const file of fs.readdirSync(path.join(home,'src')))if(file.endsWith('.cjs')&&!/^workshop-/.test(file))expected.add('src/'+file)
 for(const file of packed)if(/^src\/(?:settings\/)?workshop[-.]/.test(file))throw Error('Paused feature in release: '+file)
 for(const name of ['src/settings/index.html','src/settings/bundle.js','src/release.cjs','src/release-preload.cjs']){
  if(/SLWorkshop|workshop-host|workshop-triggers|共创工坊|['"]workshop['"]/.test(extractFile(archive,path.normalize(name)).toString('utf8')))throw Error('Paused UI reference: '+name)
 }
 const voices=fs.readdirSync(path.join(home,'src/voices')).filter(file=>file.endsWith('.wav'))
 if(voices.length<77)throw Error('Missing boarding and alert recordings: '+voices.length)
 for(const file of voices)expected.add('src/voices/'+file)
 for(const v of ['precision','anchor','professor','nourish','horizon'])for(const l of ['en','zh']){
  const file='src/voices/fleet/'+v+'-'+l+'.slv'
  expected.add(file)
  if(hash(extractFile(archive,path.normalize(file)))!==hash(fs.readFileSync(path.join(home,file))))throw Error('Voice bank mismatch '+file)
 }
 // OBS renders the packaged overlay, including the same maker logos and
 // the font files linked from its stylesheet. Verify these before shipping.
 const family='node_modules/@fontsource-variable/google-sans/'
 expected.add(family+'full.css')
 for(const match of fs.readFileSync(path.join(home,family,'full.css'),'utf8').matchAll(/url\(\.\/(files\/google-sans-[a-z-]+\.woff2)\)/g))
  expected.add(family+match[1])
 for(const name of fs.readdirSync(path.join(home,'src/data')))if(/^logo-[\w-]+\.svg$/.test(name))expected.add('src/data/'+name)
 for(const sub of ['src/data','sdk/sc']){
  for(const name of fs.readdirSync(path.join(home,sub),{recursive:true})){
   if(/\.(?:json|proto)$/.test(name))expected.add(sub+'/'+name.replaceAll('\\','/'))
  }
 }
 for(const file of expected){
  if(!packed.has(file))throw Error('Missing packaged file: '+file)
  const bytes=extractFile(archive,path.normalize(file))
  if(!bytes.equals(fs.readFileSync(path.join(home,file))))throw Error('Stale packaged file: '+file)
  if(!file.endsWith('.cjs'))continue
  for(const m of bytes.toString().matchAll(/\brequire\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g)){
   const target=path.posix.normalize(path.posix.join(path.posix.dirname(file),m[1]))
   if(!packed.has(target))throw Error('Missing package dependency: '+file+' -> '+target)
  }
 }
 for(const name of require('../src/deck-desk.cjs').packages){
  const expected=fs.readFileSync(path.join(home,'../devices/decks/dist',name))
  const file=fs.readFileSync(path.join(dir,'resources','decks',name))
  if(!expected.equals(file))throw Error('Stale hardware plugin: '+name)
 }
 const runner=JSON.parse(extractFile(archive,path.normalize('build/generated/runner.json')))
 const displayExe=fs.readFileSync(path.join(dir,'StarLatitude.Display.exe'))
 if(runner.displaySha256!==hash(displayExe))throw Error('Display launcher differs')
 require('./verify-display.cjs')(displayExe,extractFile(archive,path.normalize('src/settings/app.ico')))
 if(runner.voiceSha256!==hash(fs.readFileSync(path.join(dir,'resources','StarLatitude.Voice.exe'))))throw Error('Voice helper hash differs')
 if(runner.lanSha256!==hash(fs.readFileSync(path.join(dir,'resources','StarLatitude.Lan.exe'))))throw Error('LAN helper hash differs')
 if(runner.sha256!==hash(fs.readFileSync(path.join(dir,'resources','StarLatitude.Update.exe'))))throw Error('Update helper hash differs')
 console.log('Verified',expected.size,'packaged runtime files, local imports and updater')
}
module.exports=check
if(require.main===module)check(path.resolve(process.argv[2]||'dist/win-unpacked'))
