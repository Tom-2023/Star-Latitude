'use strict'
// The settings page must advertise only words accepted by the same local grammar.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {device}=require('./test-voice-input.cjs')
const guide=require('../star-big-title-0.3.0/src/settings/voice-guide.js')
const {resolve,build}=require('../star-big-title-0.3.0/src/voice-library.cjs')
const {actions}=require('../MERIDIAN-1.2/app/src/renderer/v5/voice-hud.js')
const commands=require('../MERIDIAN-1.2/app/src/voice-actions.cjs')
for(const lang of ['zh','en'])test('Searchable voice guide matches local grammar '+lang,async()=>{
 const d=device(),book=await d.service.run('phrases',lang)
 assert.ok(book.ok)
 const ids=new Set(['wake']),dictionary=build(lang)
 for(const [,,,,cards] of guide.sections)for(const row of cards){
  const keys=row[2].split(' ')
  for(const id of keys){
   assert.ok(book.groups[id]?.length,id)
   assert.ok(!ids.has(id),id)
   if(id!=='cancel')assert.ok(actions[id],id)
   ids.add(id)
  }
  for(const text of (row[lang==='zh'?3:4]||'').split('|').filter(Boolean)){
   assert.ok(keys.some(id=>book.groups[id].includes(text)),text)
  }
 }
 const groups=guide.rows(book.groups,lang)
 assert.deepEqual([...ids].sort(),Object.keys(book.groups).sort())
 for(const [i,section] of groups.entries()){
  for(const [j,card] of section.cards.entries()){
   const ids=guide.sections[i][4][j][2].split(' ')
   const visible=card.main.map(text=>resolve(text,lang)?.id)
   for(const id of ids)assert.ok(visible.includes(id),id)
   for(const word of card.all)assert.ok(ids.includes(resolve(word,lang)?.id),word)
  }
 }
 assert.equal(dictionary.items.length,Object.values(book.groups).flat().length)
 assert.equal((await d.service.run('phrases','bad')).ok,false)
 assert.equal(d.listeners.length,0)
 assert.equal(d.logs.length,0)
})
test('Leaving quantum navigation cannot switch another mode or interrupt transit',()=>{
 const m={flags:{hasVehicle:true},context:{game:'IN_GAME',role:'PILOT',menuOpen:false,motion:'SEATED',op:'FLIGHT'},control:{token:'1-1-1',keys:['flymode','qtmode']}}
 const check=phrase=>commands.check(m,resolve(phrase,'zh').id)
 assert.deepEqual(check('打开量子'),{key:'qtmode'})
 assert.equal(check('关闭量子').status,'unchanged')
 for(const mode of ['MINING','SALVAGE','COMBAT','SCANNING']){
  m.context.op=mode
  assert.equal(check('关闭量子').status,'blocked')
 }
 m.context.op='QUANTUM_NAVIGATION'
 assert.deepEqual(check('关闭量子'),{key:'flymode'})
 m.quantum={state:'TRAVELING'}
 assert.equal(check('关闭量子').status,'blocked')
 assert.equal(resolve('打开量子地图','zh').id,'map.open')
})
