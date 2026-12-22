import { build } from 'esbuild'
import { Resvg } from '@resvg/resvg-js'
import pngToIco from 'png-to-ico'
import fs from 'node:fs'

const dir = 'src/settings/'
const audio = fs.readFileSync('src/overlay.html','utf8')
const original = audio.includes('src="arrival.wav"') && fs.existsSync('src/arrival.wav')
const tactical = !audio.includes('data-local-tactical') && ['short','long'].every(k=>fs.existsSync('src/tactical-02-'+k+'.wav'))
await build({entryPoints:[dir+'view.js'],bundle:true,format:'esm',outfile:dir+'bundle.js',
  define:{ HAS_ARRIVAL_SOUND:String(original), HAS_TACTICAL_SOUND:String(tactical) },
  legalComments:'inline',minify:true,target:'chrome140'})
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 100 100">
<rect width="100" height="100" rx="20" fill="#081722"/>
<g fill="none" stroke="#85e4e2"><circle cx="50" cy="50" r="35" stroke-width="3"/><path d="M16 50H84M25 28Q50 40 75 28M25 72Q50 60 75 72" stroke-width="2.5" opacity=".8"/>
<ellipse cx="50" cy="50" rx="45" ry="15" transform="rotate(-32 50 50)" stroke-width="3.5"/></g>
<path d="M60 12L61 35L78 44L58 48L50 70L49 49L30 40L52 34Z" fill="#f4f8ee"/><circle cx="18" cy="75" r="6" fill="#ff9d62"/></svg>`
fs.writeFileSync(dir+'mark.svg',svg)
const images = [16,24,32,48,64,128,256].map(width =>
  new Resvg(svg,{font:{loadSystemFonts:false},fitTo:{mode:'width',value:width}}).render().asPng())
fs.writeFileSync(dir+'app.ico',await pngToIco(images))
const panel='../MERIDIAN-1.2/app/assets/'
fs.mkdirSync(panel,{recursive:true})
if(fs.existsSync(panel)){
  fs.writeFileSync(panel+'mark.svg',svg)
  fs.writeFileSync(panel+'icon.ico',await pngToIco(images))
  fs.writeFileSync(panel+'icon.png',images.at(-1))
}
const notices = ['../NOTICE','../SOURCES.md','THIRD_PARTY_NOTICES.txt','LICENSE','sdk/NOTICE','sdk/LICENSE','src/data/VERSE-TIME-LICENSE.txt']
  .map(file => fs.readFileSync(file,'utf8'))
if(fs.existsSync('../LICENSE-Star-Latitude'))notices.unshift(fs.readFileSync('../LICENSE-Star-Latitude','utf8'))
for (const pkg of ['@mdi/js','@material/web','lit','lit-html','lit-element','@lit/reactive-element','tslib',
  '@fontsource-variable/google-sans','electron','@grpc/grpc-js','@grpc/proto-loader','koffi']) {
  const base = 'node_modules/'+pkg
  const license = fs.readdirSync(base).find(f=>/^licen[cs]e(\.(md|txt))?$/i.test(f))
  if (!license) throw new Error('Missing license for '+pkg)
  notices.push(pkg,fs.readFileSync(base+'/'+license,'utf8'))
}
for (const name of ['NOTICE','LICENSE','TRADEMARK.md','THIRD_PARTY.md']){
 const file='../MERIDIAN-1.2/'+name
 if(fs.existsSync(file))notices.push('MERIDIAN / '+name,fs.readFileSync(file,'utf8'))
}
fs.writeFileSync(dir+'LICENSES.txt',notices.join('\n\n'))
