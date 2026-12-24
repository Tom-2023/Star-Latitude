'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../src/overlay.js'),'utf8');
function render(style){
 const hooks={},sounds=[],cards=[],live=new Map(),tasks=new Map();
 let timer=0;
 class Clip{constructor(src){this.src=src;this.volume=0;this.paused=true}play(){sounds.push(this.src);this.paused=false;return Promise.resolve()}pause(){this.paused=true}}
 const node=()=>({classList:{remove(){}},style:{},dataset:{}});
 const el={'#arrival':new Clip('arrival.wav'),'#titles':node(),'#title':node(),'#subtitle':node()};
 const api={onTitleMix:f=>hooks.mix=f,onAppearance:f=>hooks.appearance=f,onClear:f=>hooks.clear=f,onVolume:f=>hooks.volume=f,onZoomTime:f=>hooks.zoom=f,onPreview:f=>hooks.preview=f,listen:f=>hooks.show=f,ready:(id,next)=>live.set(id,next)};
 const context={Audio:Clip,document:{querySelector:k=>el[k],fonts:{ready:Promise.resolve()}},window:{titles:api,addEventListener(){}},
  TitleMotion:{play(){},schedule:()=>({total:2})},TitleFace:{apply:(_,v)=>cards.push(v.title)},LatitudeLayout:{place(){}},innerWidth:1600,innerHeight:900,performance,
  setTimeout:f=>{tasks.set(++timer,f);return timer},clearTimeout:id=>tasks.delete(id),requestAnimationFrame:f=>f()};
 vm.runInNewContext(code,context);hooks.appearance({titleStyle:style,titleTiming:'short'});hooks.volume(.6);
 const advance=()=>{for(const [id,f] of [...tasks]){tasks.delete(id);f()}};
 return {hooks,sounds,cards,advance,live,arrival:el["#arrival"]}
}
const gate={id:'jump',title:'Nyx',gateStep:'system',nextCard:{title:'Pyro Gateway',gateStep:'station'}};
for(const type of ['original','engineering'])test(type+' single impact across both hard-cut cards',async()=>{
 const {hooks,sounds,cards,advance,live}=render(type);
 await hooks.show(gate);assert.equal(live.get('jump'),true);advance();
 assert.deepEqual(cards,['Nyx','Pyro Gateway']);assert.deepEqual(sounds,['arrival.wav']);assert.equal(live.get('jump'),false);
 await hooks.show({id:2,title:'Levski'});assert.equal(sounds.length,2);
 await hooks.show(gate);hooks.clear(true);advance();assert.equal(sounds.length,3);assert.equal(cards.at(-1),'Nyx');
 hooks.volume(0);await hooks.show(gate);advance();assert.equal(sounds.length,3);
});
test('B retains the original impact plus a timed second layer, C plays the approved second take',async()=>{
 for(const entrance of ['new','classic'])for(const timing of ['short','long'])for(const style of ['cinematic','military']){
  const audio=style==='military'?['tactical-04-'+timing+'.wav']:['cinematic-hit-04.wav','cinematic-'+(entrance==='new'?'':'classic-')+'04-'+timing+'.wav'];
  const {hooks,sounds,advance}=render(style);
  hooks.appearance({titleStyle:style,titleTiming:timing,motionB:entrance,motionC:entrance});
  await hooks.show(gate);advance();assert.deepEqual(sounds,[...audio,...audio]);
 }
});
test('per-style mute does not hide cards or affect other sounds, previews do not change the selected title',async()=>{
 const {hooks,sounds,cards,advance,arrival}=render('cinematic')
 hooks.mix({cinematic:{on:false,level:100},original:{on:true,level:25},military:{on:true,level:50},engineering:{on:false,level:10}})
 await hooks.show(gate);advance();assert.equal(sounds.length,0);assert.equal(cards.length,2)
 hooks.preview('original');assert.deepEqual(sounds,['arrival.wav']);assert.equal(arrival.volume,.15)
 hooks.preview('military');assert.equal(sounds[1],'tactical-04-short.wav');assert.equal(arrival.volume,.3)
 hooks.preview('engineering');hooks.preview();assert.equal(sounds.length,2)
 hooks.volume(0);hooks.preview('original');assert.equal(sounds.length,2)
 hooks.mix({original:{on:false,level:20}});hooks.volume(.8)
 hooks.clear(false);hooks.appearance({titleStyle:'original'});await hooks.show(gate);advance()
 assert.equal(sounds.length,2);assert.equal(cards.length,4)
});
