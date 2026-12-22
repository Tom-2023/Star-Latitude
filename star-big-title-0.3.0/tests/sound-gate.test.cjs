'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../src/overlay.js'),'utf8');
function render(style,dataset={}){
 const hooks={},sounds=[],cards=[],live=new Map(),tasks=new Map();
 let timer=0;
 class Clip{constructor(src){this.src=src;this.volume=0;this.paused=true}play(){sounds.push(this.src);this.paused=false;return Promise.resolve()}pause(){this.paused=true}}
 const node=()=>({classList:{remove(){}},style:{},dataset:{}});
 const el={'#arrival':new Clip('arrival.wav'),'#titles':node(),'#title':node(),'#subtitle':node()};
 el['#arrival'].dataset=dataset;
 const api={onAppearance:f=>hooks.appearance=f,onClear:f=>hooks.clear=f,onVolume:f=>hooks.volume=f,onZoomTime:f=>hooks.zoom=f,onPreview:f=>hooks.preview=f,listen:f=>hooks.show=f,ready:(id,next)=>live.set(id,next)};
 const context={Audio:Clip,document:{querySelector:k=>el[k],fonts:{ready:Promise.resolve()}},window:{titles:api,addEventListener(){}},
  TitleMotion:{play(){},schedule:()=>({total:2})},TitleFace:{apply:(_,v)=>cards.push(v.title)},LatitudeLayout:{place(){}},innerWidth:1600,innerHeight:900,performance,
  setTimeout:f=>{tasks.set(++timer,f);return timer},clearTimeout:id=>tasks.delete(id),requestAnimationFrame:f=>f()};
 vm.runInNewContext(code,context);hooks.appearance({titleStyle:style,titleTiming:'short'});hooks.volume(.6);
 const advance=()=>{for(const [id,f] of [...tasks]){tasks.delete(id);f()}};
 return {hooks,sounds,cards,advance,live}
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
test('tactical 02 stays specific to C',async()=>{
 for(const [style,audio] of [['cinematic','arrival.wav'],['military','tactical-02-short.wav']]){
  const {hooks,sounds,advance}=render(style);
  await hooks.show(gate);advance();assert.deepEqual(sounds,[audio,audio]);
 }
});
test('public builds with missing clips still render both arrivals, silently',async()=>{
 for(const style of ['original','cinematic','military','engineering']){
  const {hooks,sounds,cards,advance}=render(style,{localAudio:'arrival.wav',localTactical:'missing'});
  hooks.preview();await hooks.show(gate);advance();
  assert.deepEqual(cards,['Nyx','Pyro Gateway']);assert.deepEqual(sounds,[]);
 }
 const {hooks,sounds}=render('military',{localTactical:'missing'});
 hooks.preview();assert.deepEqual(sounds,[]);
});
