'use strict'
const {svg}=require('./readouts.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {themes}=require('./brand-art.cjs')
const fields=['speed','altitude','shield','h2','boost','heading','qf','hull','radarAltitude']
const samples=[267,5826,87,65,34,89,100,15,245]
const data={...Object.fromEntries(fields.map((f,i)=>[f,samples[i]])),phase:'live'}
let count=0
for(const maker of Object.keys(themes))for(const lang of ['zh','en']){
 for(const k of fields){
  const make=(phase,x)=>{const art=svg('read.'+k,{phase,[k]:x},maker,lang)
   assert.match(art,/width="112" height="112"/)
   assert.doesNotMatch(art,/NaN|Infinity|undefined|<script|href=|<image|foreignObject|onload|url\(/)
   count++;return art}
  const upper=k==='heading'?'000°':'0'
  assert.match(make('live',0),new RegExp('>'+upper+'<'))
  for(const x of [null,undefined,NaN,Infinity,'<script>',{},false,1e26]){
   assert.match(make('live',x),lang==='en'?/NO DATA/:/无读数/)
  }
  assert.match(make('unseated',53),lang==='en'?/NO SEAT/:/未入座/)
  assert.match(make('waiting',53),lang==='en'?/WAITING/:/等待游戏/)
  assert.equal(make('live',data[k]),svg('read.'+k,data,maker,lang))
 }
}
assert.equal(svg('tool.eject',data,'orig','en'),'')
assert.match(svg('read.altitude',{phase:'live',altitude:-10},'rsi','en'),/>-10</)
assert.match(svg('read.heading',{phase:'live',heading:359.9},'rsi','en'),/>000°</)
assert.match(svg('read.shield',{phase:'live',shield:101},'rsi','en'),/NO DATA/)
if(process.argv.includes('--preview')){
 const {Resvg}=require(require.resolve('@resvg/resvg-js',{paths:[path.resolve(__dirname,'../../star-big-title-0.3.0'),__dirname]}))
 const out=path.resolve(__dirname,'../../out/qa053/deck-params-060')
 fs.mkdirSync(out,{recursive:true})
 const boards=[
 ['zh','default',data],['en','drak',data],['zh','orig',{...data,heading:0,speed:1096,qf:0,altitude:123450,radarAltitude:9999}],
 ['zh','gama',data],['zh','misc',data],['zh','rsi',data],['zh','anvl',data],['en','argo',data],['zh','aegs',{phase:'live'}]
 ]
 const width=112*9+10*9+10,height=boards.length*122+10
 let art='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'"><rect width="100%" height="100%" fill="#090d14"/>'
 for(const [i,[lng,maker,m]] of boards.entries())for(const [j,k] of fields.entries()){
   art+='<g transform="translate('+(10+122*j)+' '+(10+122*i)+')">'+svg('read.'+k,m,maker,lng).replace(/^<svg [^>]*font-family=/,'<g font-family=').replace(/<\/svg>$/,'</g>')+'</g>'
 }
 art+='</svg>'
 const png=new Resvg(art,{font:{loadSystemFonts:true}}).render().asPng()
 fs.writeFileSync(path.join(out,'readouts-orbit.png'),png)
}
console.log('Display-only SVG keys',count,'checks over',Object.keys(themes).length,'themes in both languages')
