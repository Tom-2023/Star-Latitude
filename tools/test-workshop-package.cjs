'use strict'
// Read-only for a supplied build. --fixture creates its own small throwaway
// archive so this gate can be tested before the full Windows package exists.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createRequire}=require('node:module')
const app=path.resolve(__dirname,'../star-big-title-0.3.0')
const panel=path.resolve(__dirname,'../MERIDIAN-1.2/app')
const asar=require(path.join(app,'node_modules/@electron/asar'))
const qr='node_modules/qrcode-terminal/vendor/QRCode'
const core=[
 'src/release.cjs','src/release-preload.cjs','src/latitude.cjs','src/alert-clips.cjs','src/flight-session.cjs',
 'src/settings/index.html','src/settings/workshop.css','src/settings/bundle.js',
 ...['triggers','host','library','format'].map(n=>'src/workshop-'+n+'.cjs')
]
const runtime=[
 'src/panel-session.cjs','src/preload.cjs','src/mobile-host.cjs','src/renderer/mobile.js',
 'src/renderer/index.html','src/renderer/demo.html',
 ...['player','mobile-player','story-player','workshop-player','workshop-display'].map(n=>'src/renderer/v5/'+n+'.js')
]
const dependency=fs.readdirSync(path.join(panel,qr)).filter(x=>x.endsWith('.js')).map(x=>qr+'/'+x)
const unpack=dir=>path.join(dir,'Instruments','runtime','resources','app')
const archive=dir=>path.join(dir,'resources','app.asar')
function verify(dir){
 const instrument=dir?unpack(dir):panel
 const index=dir?new Set(asar.listPackage(archive(dir)).map(x=>x.replace(/\\/g,'/').replace(/^\/+/,''))):null
 let bundle
 for(const f of core){
  const expected=fs.readFileSync(path.join(app,f))
  if(index){
   assert.ok(index.has(f),'Missing workshop file '+f)
   assert.ok(expected.equals(asar.extractFile(archive(dir),path.normalize(f))),'Stale workshop file '+f)
  }
  if(f.endsWith('/bundle.js'))bundle=expected.toString('utf8')
 }
 if(index)assert.ok(![...index].some(x=>/(?:^|\/)(?:private-v1\.json|.*\.slwork|workshop\.sqlite|server\.cjs\.config)$/i.test(x)),'Local workshop data in package')
 for(const marker of ['SLWorkshopPlayer','applySound','onAlertLibraryChanged','apply-sound','wk-head']){
  assert.ok(bundle.includes(marker),'Incomplete settings bundle '+marker)
 }
 assert.ok(dependency.length>=10,'QRCode dependency unavailable')
 for(const f of [...runtime,...dependency]){
  const file=path.join(instrument,f)
  assert.ok(fs.lstatSync(file).isFile(),'Unpacked dependency is not a file '+f)
  const real=fs.realpathSync(file)
  assert.equal(path.relative(fs.realpathSync(instrument),real),path.normalize(f),'Outside staged runtime '+f)
  const buf=fs.readFileSync(file)
  assert.ok(buf.equals(fs.readFileSync(path.join(panel,f))),'Stale instrument dependency '+f)
  if(f.endsWith('.html')){
   const view=buf.toString('utf8'),scripts=[...view.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m=>m[1])
   const indices=['workshop-player','workshop-display','story-player','player'].map(n=>scripts.indexOf('v5/'+n+'.js'))
   assert.ok(indices.every((x,i)=>x>=0&&(!i||x>indices[i-1])),'Playback scripts out of order in '+f)
  }
 }
 const entry=path.join(instrument,'src/panel-session.cjs')
 const resolved=createRequire(entry).resolve('qrcode-terminal/vendor/QRCode')
 assert.equal(fs.realpathSync(resolved),fs.realpathSync(path.join(instrument,qr,'index.js')),'QRCode resolved outside display package')
 return {main:core.length,hud:runtime.length,qrcode:dependency.length,packageChecked:Boolean(dir)}
}
async function fixture(){
 const base=path.resolve(__dirname,'../out/isolated-test')
 fs.mkdirSync(base,{recursive:true})
 const parent=fs.mkdtempSync(path.join(base,'workshop-package-'))
 const staged=path.join(parent,'app'),capsule=path.join(parent,'capsule')
 function clone(root,target,files){
  for(const f of files){
   const dest=path.join(target,f)
   fs.mkdirSync(path.dirname(dest),{recursive:true})
   fs.copyFileSync(path.join(root,f),dest)
  }
 }
 try{
  clone(app,staged,core);clone(panel,unpack(capsule),[...runtime,...dependency])
  fs.mkdirSync(path.dirname(archive(capsule)),{recursive:true})
  await asar.createPackage(staged,archive(capsule))
  const result=verify(capsule)
  const tree=path.join(unpack(capsule),qr)
  fs.renameSync(path.join(tree,'QRUtil.js'),path.join(tree,'QRUtil.js.absent'))
  assert.throws(()=>verify(capsule),/QRUtil\.js/)
  return {...result,packageChecked:false,simulation:'synthetic archive and one missing QR dependency'}
 }finally{
  const checked=fs.realpathSync(parent)
  assert.equal(path.dirname(checked),fs.realpathSync(base))
  assert.match(path.basename(checked),/^workshop-package-[a-zA-Z0-9]+$/)
  assert.ok(fs.lstatSync(parent).isDirectory())
  fs.rmSync(parent,{recursive:true,force:true,maxRetries:3})
 }
}
if(require.main===module)(async()=>{
 const input=process.argv[2]
 console.log(input==='--fixture'?await fixture():verify(input?path.resolve(input):null))
})().catch(e=>{console.error(e.stack);process.exitCode=1})
module.exports=verify
