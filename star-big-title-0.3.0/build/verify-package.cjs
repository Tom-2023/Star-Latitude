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
  'src/settings/index.html','src/settings/bundle.js','src/settings/style.css','src/settings/latitude.css','src/settings/skins.css','src/settings/signature.css','src/settings/mark.svg',
  'src/settings/app.ico','src/settings/nyx-1.webp','src/settings/LICENSES.txt','src/overlay.html','src/overlay.js','src/overlay.css','src/layout.js',
  'src/title-motion.js','src/title-face.js','src/title-themes.css','src/arrival.wav','src/cinematic-hit-04.wav','src/cinematic-04-short.wav','src/cinematic-04-long.wav','src/cinematic-classic-04-short.wav','src/cinematic-classic-04-long.wav','src/tactical-04-short.wav','src/tactical-04-long.wav','src/title-grains.js',
  'sdk/LICENSE','sdk/NOTICE'])
 for(const file of fs.readdirSync(path.join(home,'src')))if(file.endsWith('.cjs'))expected.add('src/'+file)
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
 const runner=JSON.parse(extractFile(archive,path.normalize('build/generated/runner.json')))
 if(runner.sha256!==hash(fs.readFileSync(path.join(dir,'resources','StarLatitude.Update.exe'))))throw Error('Update helper hash differs')
 console.log('Verified',expected.size,'packaged runtime files, local imports and updater')
}
module.exports=check
if(require.main===module)check(path.resolve(process.argv[2]||'dist/win-unpacked'))
