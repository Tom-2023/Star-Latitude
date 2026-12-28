'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const root=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5')
function runtime(){
 const code=['deck-points.js','deck-surface.js','cabin-briefs.js','deck-reference.js','arm-plot.js']
  .map(n=>fs.readFileSync(path.join(root,n),'utf8')).join('\n;\n')
 // Expose only the rendering function in this isolated copy.
 const unit=code.replace('return {sheetFor,matrices,mount,render','return {drawSheet,sheetFor,matrices,mount,render')
 return vm.runInNewContext(unit+'\n;({SLDeckPlans,DeckSurface})')
}
test('Hyūn uses one lift and four ordered plans without exterior storage on the airlock floor',()=>{
 const {SLDeckPlans:plans,DeckSurface:surface}=runtime()
 const deck=plans.data.hyun
 const expected=[['ramp','airlock','modules','rack','lift'],['eng','panel','fire','lift'],['bunk','wc','mess','window','lift'],['pilot','canopy','bay','lift']]
 assert.equal(deck.levels.length,4)
 assert.equal(deck.first,0)
 for(const [i,keys] of expected.entries()){
  const d=plans.layout({base:'hyun',refPlan:deck},i)
  assert.equal(d.hyun,true)
  assert.deepEqual(Array.from(d.rooms,q=>q.k),keys)
  for(const en of [false,true])for(const [width,height] of [[1366,620],[390,658],[812,260]]){
   const svg=surface.drawSheet(d,{en,width,height,portrait:height>width,topic:'',focus:'lift',clear:0,side:0})
   assert.match(svg,new RegExp('data-deck="L'+(i+1)+'"'))
   assert.equal((svg.match(/data-floor=/g)||[]).length,4)
   assert.equal((svg.match(/data-shaft=/g)||[]).length,1)
   assert.match(svg,/data-sl-hull="hyun"/)
   assert.match(svg,/data-external="true"/)
   assert.match(svg,/32 SCU/)
   assert.match(svg,/4 × 8 SCU/)
   assert.doesNotMatch(svg.split('data-section="cabin"')[1],/SCU|data-room="(?:grid|pods)"/)
   assert.doesNotMatch(svg,/NaN|undefined|Infinity/)
   for(const key of keys){
    assert.equal(svg.split('data-room="'+key+'"').length,2)
    assert.equal(svg.split('data-hit="'+key+'"').length,2)
    assert.ok(d.info[key][Number(en)])
   }
  }
 }
 for(const base of ['syulen','syulenpyamexec']){
  const d=plans.layout({base,refPlan:plans.data[base]},0)
  assert.ok(d.rocket&&!d.hyun)
 }
})
