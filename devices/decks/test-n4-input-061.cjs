'use strict';
// Manufacturer callbacks, paired desk state and transport failures only.
// No installed preferences, hardware, live socket or game action.
const test=require('node:test');
const assert=require('node:assert/strict');
const {Controller}=require('./adapter.cjs');
const {DeckClient}=require('./client.cjs');
const model=require('../../star-big-title-0.3.0/src/deck-model.js');
const keys='voice.wake map.show tool.ping lock.toggle vtol.toggle lights.toggle tool.power tool.scan cargo.open view.back'.split(' ');
const enabled=Object.fromEntries(model.actions.map(a=>[a,true]));
async function setup(t,{rows=2,nativeRows=false,hold=false,disabled=false}={}){
 const device='test-controller-01',sent=[],calls=[],fail={};
 let clock=10000,client,raw;
 const board=new Controller({family:'streamdock',now:()=>clock,send:m=>sent.push(m),artwork:icon=>icon,
  client:d=>{
   const layout=hold?model.n4FlightProfile(d):{dialOnly:true,pages:[model.defaultProfile(d).pages[0],{keys,knobs:model.defaultProfile(d).pages[0].knobs}]};
   raw=()=>model.deckState(d,layout,hold?0:1,{maker:'rsi',nativeRows,enabled:disabled?{...enabled,'tool.ping':false}:enabled,strip:{v:1,volume:50,boost:45,view:'cruise'}});
   client=new DeckClient(d,{now:()=>clock,request:async(route,body)=>{
    if(route==='pair')return {status:200,data:{ok:true,ttl:3600,token:'test'.repeat(6),state:raw()}};
    calls.push(route==='state'?'read':body.phase+':'+body.action);
    const status=fail[route];
    return status?{status}:{status:200,data:{ok:true,state:raw()}};
   }});
   return client;
  }});
 t.after(()=>board.close());
 board.register(device,{name:'MiraBox N4 Pro',type:24,size:{columns:'5',rows:String(rows)}});
 const ev=(i,event,other={},extra={})=>{
  const dial=i>=10;
  return board.event({action:'com.starlatitude.streamdock.'+(dial?'dial':'key'),context:'slot'+i,event,device,
   payload:{controller:dial?'Knob':'Keypad',coordinates:{column:String(dial?i-10:i%5),row:String(dial?0:(nativeRows?Math.floor(i/5):1-Math.floor(i/5))+rows-2)},...other},...extra});
 };
 for(let i=0;i<14;i++)await ev(i,'willAppear');
 assert(await client.pair('123456'));
 return {client,calls,sent,fail,ev,step:(v=150)=>{clock+=v}};
}
for(const rows of [2,3])for(const nativeRows of [false,true]){
 test('N4 row '+rows+' native '+nativeRows+': artwork, physical inputs and knob labels use a single slot',async t=>{
  const {ev,calls,sent,step}=await setup(t,{rows,nativeRows});
  for(const [i,a]of keys.entries()){
   assert.equal(sent.findLast(x=>x.context==='slot'+i&&x.event==='setImage').payload.image,a);
   await ev(i,'keyDown');await ev(i,'keyDown');await ev(i,'keyUp');
  }
  assert.deepEqual(calls,keys.map(a=>'press:'+a));
  for(let i=10;i<14;i++){step();await ev(i,'dialRotate',{ticks:'-1'});step();await ev(i,'dialDown');await ev(i,'dialUp')}
  assert.deepEqual(calls.slice(10),['turn:audio.turn','press:audio.mute','turn:view.turn','press:map.show','turn:page.turn','press:panel.auto']);
 });
}
test('N4 missing release payload clears the pressed flag, malformed addresses and cross-device callbacks are ignored',async t=>{
 const {ev,calls,step}=await setup(t);
 await ev(1,'keyDown',{}, {payload:{}});step(1450);await ev(1,'keyDown');
 assert.deepEqual(calls,['press:map.show']);
 await ev(1,'keyUp',{}, {device:'other'});await ev(1,'keyDown');
 await ev(1,'keyUp',{}, {payload:undefined});
 for(const bad of ['-1','00','1e0',' 1',null,true,{},'1.0',-4,4])await ev(1,'keyDown',{coordinates:{row:1,column:bad}});
 for(const bad of [{isRepeat:true},{repeat:true},{isInMultiAction:true},{controller:'Knob'}])await ev(1,'keyDown',bad);
 await ev(1,'keyDown',{}, {device:undefined});
 await ev(1,'keyDown');await ev(1,'keyUp');
 assert.deepEqual(calls,['press:map.show','press:map.show']);
});
for(const code of [409,429])test('N4 '+code+' invalidates one press, takes one read, and permits a different physical press',async t=>{
 const {ev,calls,step,fail,client}=await setup(t);
 fail.input=code;await ev(2,'keyDown');await ev(2,'keyUp');
 assert.equal(client.ready,true);assert.deepEqual(calls,['press:tool.ping','read']);
 delete fail.input;step();await ev(1,'keyDown');await ev(1,'keyUp');
 assert.deepEqual(calls,['press:tool.ping','read','press:map.show']);
 fail.input=code;fail.state=429;step();await ev(2,'keyDown');await ev(2,'keyUp');
 assert.equal(client.ready,false);assert.deepEqual(calls.slice(3),['press:tool.ping','read']);
 delete fail.input;delete fail.state;step();
 await ev(1,'keyDown');assert.equal(calls.filter(x=>x.startsWith('press:')).length,3);
 await client.refresh();step();await ev(1,'keyDown');await ev(1,'keyUp');
 assert.equal(calls.at(-1),'press:map.show');
});
test('No re-pair on expired grant. Missing coordinates cannot arm or complete an emergency command',async t=>{
 const {ev,calls,step,fail,client}=await setup(t,{hold:true});
 for(const i of [2,4]){
  await ev(i,'keyDown',{},{payload:{}});await ev(i,'keyUp');assert.equal(calls.length,0);
  step();await ev(i,'keyDown');step(2300);await ev(i,'keyUp',{},{payload:undefined});
  assert.deepEqual(calls.map(x=>x.split(':')[0]),['hold','cancel']);calls.length=0;
 }
 fail.input=401;await ev(1,'keyDown');await ev(1,'keyUp');
 assert.equal(client.paired,false);assert.deepEqual(calls,['press:lock.toggle']);
});

test('Unavailable keys show one local notice until release and never post',async t=>{
 const {ev,calls,sent,step}=await setup(t,{disabled:true});
 const title=()=>sent.findLast(x=>x.event==='setTitle'&&x.context==='slot2').payload.title;
 const old=title();
 await ev(2,'keyDown');step(300);await ev(2,'keyDown');
 assert.equal(title(),'不可用');
 assert.equal(sent.filter(x=>x.event==='showAlert'&&x.context==='slot2').length,1);
 await ev(2,'keyUp');assert.equal(title(),old);assert.deepEqual(calls,[]);
});
