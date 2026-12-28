// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Star Latitude · release-only art inventory. Read-only. Run after build:ui.
// Optionally pass the assembled directory. Byte-compare against the worktree.
// No licences are inferred by this check. The maker hash list is not an asset.
'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const base=path.resolve(__dirname,'..'),title=path.join(base,'star-big-title-0.3.0')
const panel=path.join(base,'MERIDIAN-1.2/app')
const digest=b=>crypto.createHash('sha256').update(b).digest('hex')
const data=k=>JSON.parse(fs.readFileSync(path.join(__dirname,'data',k+'-hashes.json'),'utf8'))
const files=d=>fs.readdirSync(d,{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).map(x=>path.relative(d,path.join(x.parentPath,x.name)).replaceAll('\\','/')).sort()
const read=(home,k)=>fs.readFileSync(path.join(home,k))
const voiceNames=['cabin','mil-in','mil-out','anchor-evac','professor-pa-Captain','robot-pa-Captain',...Array.from('abcde',x=>'navy-'+x)]
for(const v of ['anchor','precision','horizon','nourish'])for(const effect of ['pa','radio'])
 for(const role of ['Captain','Gunner','Pilot','Engineer','Torpedo'])voiceNames.push([v,effect,role].join('-'))
voiceNames.push('evac-cabin','evac-general',...['anchor','precision','horizon','nourish','professor','robot'].map(v=>'ack-'+v))
for(const v of ['anchor','precision','horizon','nourish','professor','robot'])for(const size of ['deck','light'])
 for(const effect of ['pa','radio'])voiceNames.push([v,'evac',size,effect].join('-'))
const paused=['workshop-format.cjs','workshop-host.cjs','workshop-library.cjs','workshop-triggers.cjs','settings/workshop.css','settings/workshop.js']
const frozen=['src/renderer/v5/workshop-player.js','src/renderer/v5/workshop-display.js']
const safe=(v,msg)=>{if(!v)throw Error(msg)}
function verify(dist){
 const cfg=require(path.join(title,'build/windows.cjs'))
 const project=new Set(),screens=new Set(),logos=data('maker')
 const add=(name)=>{safe(fs.existsSync(path.join(title,name)),'Missing title file '+name)
  safe(cfg.files.some(x=>typeof x==='string'&&!x.startsWith('!')&&path.matchesGlob(name,x)),'Add to build/windows.cjs '+name)
  project.add(name)}
 const instrument=(name)=>{safe(fs.existsSync(path.join(panel,name)),'Missing instrument file '+name);screens.add(name)}
 for(const filename of files(path.join(title,'src'))){
  if(paused.includes(filename))continue
  if(/\.(?:css|html|json|cjs|svg|ico|webp|png|woff2|mp3|pem)$/i.test(filename)||
   (/\.js$/.test(filename)&&!/^settings\/(?!bundle\.js)/.test(filename)&&filename!=='browser-proof.js')||
   /^voices\/[\w-]+\.wav$/.test(filename))add('src/'+filename)
 }
 for(const sound of ['arrival','cinematic-hit-04',...[true,false].flatMap(short=>['cinematic-04','cinematic-classic-04','tactical-04'].map(x=>x+(short?'-short':'-long')))])add('src/'+sound+'.wav')
 safe(voiceNames.length===83&&new Set(voiceNames).size===83,'Voice inventory count or duplicate')
 for(const name of voiceNames){
  const key='src/voices/'+name+'.wav'
  add(key)
  const f=read(title,key)
  safe(f.length>=684&&f.length<=321024&&f.toString('ascii',0,4)==='RIFF'&&f.toString('ascii',8,12)==='WAVE', 'Bad WAV '+name)
 }
 for(const [k,want] of Object.entries(logos)){
  const filename='logo-'+k+'.svg',a='src/data/'+filename,b='src/renderer/logos/'+filename
  add(a);instrument(b)
  safe(digest(read(title,a))===want&&digest(read(panel,b))===want,'Check maker pair '+filename)
 }
 for(const [name,want] of Object.entries(data('upstream')))if(name.endsWith('.ttf')){
  instrument(name.split('/app/')[1])
  safe(digest(read(base,name))===want,'Different upstream font '+name)
 }
 const reviewed=require('./mission-media.cjs').approved()
 safe(reviewed.version===cfg.extraMetadata.version&&Object.keys(reviewed.files).length===({'0.6.1':240,'0.6.2':240,'0.6.0':240,'0.5.2':92,'0.5.1':78})[reviewed.version],'Mission and tour audio inventory')
 for(const [file,info]of Object.entries(reviewed.files)){
  safe(/^[a-z0-9-]+\.mp3$/.test(file),'Unexpected audio filename')
  const key='src/renderer/v5/'+file
  instrument(key)
  const data=read(panel,key)
  safe(data.length===info.bytes&&digest(data)===info.sha256,'Different film audio '+file)
 }
 for(const f of ['assets/mark.svg','assets/icon.png','assets/icon.ico','src/renderer/v5/browser-proof.js','src/renderer/v5/demo-titles.js','src/renderer/v5/strike-voice.mp3','src/renderer/v5/nyx-mira.mp3','src/renderer/idle-nyx.webp','src/renderer/landmarks/area18.png','src/renderer/landmarks/orison.png'])instrument(f)
 for(const [x,y] of [['src/settings/mark.svg','assets/mark.svg'],['src/settings/app.ico','assets/icon.ico'],['src/settings/nyx-1.webp','src/renderer/idle-nyx.webp']]){
  add(x)
  safe(read(title,x).equals(read(panel,y)),x+' and '+y+' differ')
 }
 for(const name of ['src/renderer','assets/news-engine','licenses'])for(const key of files(path.join(panel,name)))if(!frozen.includes(name+'/'+key))instrument(name+'/'+key)
 for(const page of ['index','demo','mobile','pair']){
  const html='src/renderer/'+page+'.html'
  if(!screens.has(html))continue
  for(const match of read(panel,html).toString('utf8').matchAll(/<(?:script|link)\b[^>]*?\s(?:href|src)="([^"]+)"/ig)){
   const rel=match[1].split('?')[0]
   if(rel.startsWith('/')||rel.includes(':'))continue
   instrument(path.posix.normalize('src/renderer/'+rel))
  }
 }
 for(const k of ['src/arms-sync.cjs','src/panel-session.cjs','src/preload.cjs','src/mobile-host.cjs','src/mobile-model.cjs'])instrument(k)
 if(dist){
  const asar=require(path.join(title,'node_modules/@electron/asar')),archive=path.join(dist,'resources/app.asar'),inst=path.join(dist,'Instruments/runtime/resources/app')
  const paths=new Set(asar.listPackage(archive).map(s=>s.replaceAll('\\','/').replace(/^\//,'')))
  for(const name of paused)safe(!paths.has('src/'+name),'Paused feature in console '+name)
  for(const name of frozen)safe(!fs.existsSync(path.join(inst,name)),'Paused feature in panel '+name)
  for(const name of project){
   safe(asar.extractFile(archive,path.normalize(name)).equals(read(title,name)),'Missing or stale title file '+name)
  }
  for(const name of screens){
   safe(read(inst,name).equals(read(panel,name)),'Missing or stale instrument file '+name)
  }
 }
 return {build:cfg.extraMetadata.version,releaseFiles:project.size,panelFiles:screens.size,makerPairs:Object.keys(logos).length,voices:voiceNames.length,mp3:Object.keys(reviewed.files).length,packageChecked:!!dist}
}
if(require.main===module)console.log(verify(process.argv[2]))
module.exports=verify
