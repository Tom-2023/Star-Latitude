'use strict';
// All HTTP uses an ephemeral, isolated loopback port. No real receiving app,
// device, global keyboard handler or game command is used.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const vm = require('node:vm');
const fs = require('node:fs');
const { randomUUID } = require('node:crypto');
const { setTimeout:wait } = require('node:timers/promises');
const { identify, controlFrom } = require('./devices.cjs');
const { DeckClient,post,snapshot } = require('./client.cjs');
const actions = require('./actions.cjs');
const m=require('../../star-big-title-0.3.0/src/deck-bridge.cjs');
const n4=identify('streamdock','serial-must-stay-private',{type:24,name:'MiraBox N4 Pro',size:{columns:5,rows:2}}).device;
const deck=identify('streamdeck','another-private-id',{type:1,name:'name-not-for-sharing'}).device;
const all = Object.fromEntries(actions.press.map(action=>[action,true]));
const live = ()=>({enabled:all,active:{'gear.toggle':true},maker:'drak',lang:'zh'});
const request=http.request.bind(http);

async function isolated(t,opts={}) {
  const log=[],changes=[];
  const instance=m.createDeckBridge({port:0,apply:(action,device)=>log.push({action,device}),
    readState:live,onChange:state=>changes.push(state),...opts});
  const status=await instance.start();
  assert.equal(status.running,true);
  assert.ok(status.port>0);
  t.after(()=>instance.stop());
  // The production client's destination is hardcoded. Rewrite only the
  // test process's outgoing request to this test's disposable server.
  t.mock.method(http,'request',(o,cb)=>{
    assert.equal(o.host,'127.0.0.1');
    assert.equal(o.port,42887);
    return request({...o,port:status.port},cb);
  });
  const connect=async device=>{
    const client=new DeckClient(device);
    t.after(()=>client.reset());
    const pair=instance.beginPair();
    assert.match(pair.code,/^\d{6}$/);
    assert.ok(pair.expiresAt>Date.now()+110000);
    assert.equal(await client.pair(pair.code),true);
    return client;
  };
  return {instance,connect,log,changes,port:status.port};
}
function event(device, extras={}) {
  return {v:1,device,id:randomUUID(),seq:1,at:Date.now(),control:'key',index:0,phase:'press',action:'voice.wake',...extras};
}
function realPost(port,body,opts={}) {
  return new Promise((resolve,reject)=>{
    const data=Buffer.from(JSON.stringify(body));
    const r=request({host:'127.0.0.1',port,path:opts.path||'/v1/decks/pair',method:opts.method||'POST',
      headers:{'Content-Length':data.length,'Content-Type':'application/json',...opts.headers}},res=>{
      res.resume();
      res.on('end',()=>resolve(res.statusCode));
    });
    r.on('error',reject);
    r.end(data);
  });
}

test('host and isolated editor agree on every device and binding',()=>{
  const context={};
  vm.runInNewContext(fs.readFileSync(require.resolve('../../star-big-title-0.3.0/src/deck-model.js'),'utf8'),context);
  const frontend=context.SLDeckModel;
  assert.deepEqual(m.actions,actions.press);
  assert.deepEqual([...m.turns].sort(),[...actions.turn].sort());
  assert.equal(m.models.length>=12,true);
  for (const d of m.models) {
    const profile=m.defaultProfile(d);
    assert.equal(JSON.stringify(frontend.defaultProfile(d)),JSON.stringify(profile));
    assert.ok(profile.pages[0].keys.includes('voice.wake'));
    const assigned=new Set(profile.pages.flatMap(p=>p.keys).filter(a=>a!=='none'&&!a.startsWith('page.')));
    const core=m.actions.filter(a=>a!=='none'&&!a.startsWith('page.')&&!a.startsWith('read.')&&!m.extras.includes(a)&&!m.physicalOnly.includes(a)&&!m.desktop.includes(a)&&!a.startsWith('panel.'));
    for(const key of m.physicalOnly)assert.ok(!assigned.has(key),d.id+' must not silently add physical-only keys');
    for(const key of core)assert.ok(assigned.has(key),d.id+' '+key);
    for(const key of [...Object.keys(m.panels),'cargo.open','mineral.list','app.reports'])assert.ok(assigned.has(key),d.id+' '+key);
    for(const row of profile.pages){
      assert.ok(!row.keys.includes('none'),d.id+' has empty slots');
      assert.equal(new Set(row.keys).size,row.keys.length,d.id+' has duplicate keys')
    }
    for (let i=0;i<profile.pages.length;i++) {
      const page=m.deckState(d,profile,i,live());
      assert.equal(page.keys.length,d.rows*d.cols);
      assert.ok(snapshot(page,d));
      if (d.dials) assert.equal(page.knobs.at(-1).turn,'page.turn');
      {
        assert.equal(page.keys.at(-d.cols).action,'page.prev');
        assert.equal(page.keys.at(-1).action,'page.next');
      }
      assert.equal(JSON.stringify(frontend.deckState(d,profile,i,live())),JSON.stringify(page));
    }
  }
});
test('old dial layouts retain every displaced action, plan once and never lose either triangle',()=>{
  for(const d of m.models.filter(model=>model.dials).concat([{family:'streamdock',rows:1,cols:3,dials:1}])){
    const page=m.defaultProfile(d).pages[0];
    const keys=page.keys.map((a,i)=>i===page.keys.length-1?'vtol.toggle':i===page.keys.length-d.cols?'lights.toggle':a);
    const pages=Array.from({length:24},()=>({...page,keys}));
    const current=m.migrateProfile(d,{pages});
    assert.deepEqual(m.migrateProfile(d,current),current);
    assert.deepEqual(current.pages.slice(24).flatMap(p=>p.keys.filter(k=>k!=='none'&&!k.startsWith('page.'))),
     Array.from({length:24},()=>['lights.toggle','vtol.toggle']).flat());
    assert.equal(keys.at(-1),'vtol.toggle');
    for(const p of current.pages){
      assert.equal(p.keys.at(-d.cols),'page.prev');assert.equal(p.keys.at(-1),'page.next');
      assert.equal(p.knobs.at(-1).turn,'page.turn');
    }
  }
});
test('no disclosure of raw IDs, nicknames, keys or pairing credentials',async t=>{
  const {instance,connect,changes,log}=await isolated(t);
  const client=await connect(n4);
  const ui=instance.summary();
  assert.equal(ui.devices[0].paired,true);
  assert.match(ui.devices[0].id,/^sl-[0-9a-f]{24}$/);
  assert.equal(ui.pairing,false);
  assert.equal(client.state.keys[1].active,true);
  assert.equal(await client.input({control:'key',index:0,phase:'press'}),true);
  assert.deepEqual(log.map(x=>x.action),['voice.wake']);
  assert.doesNotMatch(JSON.stringify([ui,client,changes,log]),/serial-must-stay-private|name-not-for-sharing|"code"|token|Authorization/i);
  assert.equal(instance.revoke(n4.id),true);
  assert.equal(await client.refresh(),false);
  assert.equal(client.status,'expired');
  assert.equal(client.paired,false);
  assert.equal(await client.input({control:'key',index:0,phase:'press'}),false);
  assert.equal(instance.summary().devices.length,0);
});
test('one-time codes, five failures, host and origin checks, unknown data and routes',async t=>{
  const {instance,log,port}=await isolated(t);
  const {code}=instance.beginPair();
  const body={v:1,code,device:n4};
  assert.equal(await realPost(port,body,{headers:{Origin:'null'}}),403);
  assert.equal(await realPost(port,body,{headers:{Host:'localhost:'+port}}),403);
  assert.equal(await realPost(port,body,{headers:{'Content-Type':'text/plain'}}),403);
  assert.equal(await realPost(port,body,{path:'/v1/decks/other'}),404);
  assert.equal(await realPost(port,body,{method:'OPTIONS'}),404);
  assert.equal(await realPost(port,{...body,unexpected:true}),400);
  assert.equal(await realPost(port,{...body,device:{...n4,serial:'x'}}),400);
  assert.equal(await realPost(port,{...body,device:{...n4,rows:100}}),400);
  const wrong=code==='000001'?'000002':'000001';
  for(let i=0;i<5;i++)assert.equal((await post('pair',{...body,code:wrong})).status,403);
  assert.equal(instance.summary().pairing,false);
  assert.equal((await post('pair',body)).status,403);
  const next={...body,code:instance.beginPair().code};
  const paired=await post('pair',next);
  assert.equal(paired.status,200);
  assert.equal((await post('pair',next)).status,403);
  assert.equal((await post('state',{v:1,device:n4})).status,401);
  assert.equal((await post('state',{v:1,device:deck},paired.data.token)).status,401);
  assert.equal((await post('state',{v:1,device:{...n4,dials:3}},paired.data.token)).status,401);
  assert.equal(log.length,0);
});
test('dial advances exactly one page and never forwards a page action',async t=>{
  const {instance,connect,log}=await isolated(t);
  const c=await connect(n4);
  assert.equal(await c.input({control:'dial',index:3,phase:'turn',step:5}),false);
  assert.equal(await c.input({control:'dial',index:3,phase:'turn',step:1}),true);
  assert.equal(c.state.page,1);
  assert.equal(log.length,0);
  const layout=instance.summary().devices[0].profile;
  layout.pages[1].knobs[3].turn='audio.turn';
  assert.equal(instance.edit(n4.id,layout).pages[1].knobs[3].turn,'page.turn');
  await wait(82);
  assert.equal(await c.input({control:'dial',index:0,phase:'turn',step:-1}),true);
  assert.deepEqual(log.map(x=>x.action),['audio.down']);
  assert.deepEqual(instance.summary().devices[0].lastInput.index,0);
  await wait(82);
  assert.equal(await c.input({control:'dial',index:1,phase:'press'}),true);
  assert.deepEqual(log.map(x=>x.action),['audio.down','map.show']);
});
test('Mini uses the two corner keys and manually corrected host geometry',async t=>{
  const {instance,connect,log}=await isolated(t);
  const c=await connect(deck);
  assert.equal(await c.input({control:'key',index:3,phase:'press'}),true);
  assert.equal(c.state.page,c.state.pages-1);
  await wait(82);
  assert.equal(await c.input({control:'key',index:5,phase:'press'}),true);
  assert.equal(c.state.page,0);
  assert.equal(log.length,0);
  const corrected=m.defaultProfile(deck,'plus');
  instance.edit(deck.id,corrected);
  assert.equal(await c.refresh(),true);
  assert.equal(c.state.cols,4);
  assert.equal(c.state.dials,4);
  assert.equal(c.state.modelId,'plus');
  await wait(82);
  assert.equal(await c.input({control:'dial',index:3,phase:'turn',step:1}),true);
  assert.equal(c.state.page,1);
  assert.equal(instance.summary().devices[0].cols,3);
  assert.equal(instance.summary().devices[0].state.cols,4);
});
test('allowlist, stale input, UUID, sequencing, duplicate and disabled controls',async t=>{
  let enabled={};
  const {instance,log}=await isolated(t,{readState:()=>({enabled})});
  const {data}=await post('pair',{v:1,device:n4,code:instance.beginPair().code});
  const input=x=>post('input',x,data.token);
  const e=event(n4);
  assert.equal((await input(e)).status,409);
  enabled=all;
  assert.equal((await input({...e,at:Date.now()-5000})).status,400);
  assert.equal((await input({...e,index:90})).status,400);
  assert.equal((await input({...e,phase:'turn',step:1})).status,400);
  assert.equal((await input({...e,action:'gear.toggle'})).status,409);
  assert.equal((await input({...e,action:'unknown'})).status,409);
  assert.equal((await input({...e,id:'invalid'})).status,400);
  assert.equal((await input({...e,extra:1})).status,400);
  assert.equal((await input(e)).status,200);
  assert.equal((await input({...e,seq:2})).status,409);
  assert.equal((await input({...e,id:randomUUID()})).status,409);
  assert.equal(log.length,1);
  await instance.stop();
  assert.equal(instance.summary().running,false);
  assert.equal(instance.summary().devices.length,0);
});
test('unknown/partial profile stays inert and cannot override reserved knobs',()=>{
  const x=m.normalizeProfile(n4,{modelId:'mini',pages:[{keys:['random'],knobs:[{press:'foo',turn:'view.next'}]}]});
  assert.equal(x.modelId,'auto');
  assert.equal(x.pages[0].keys.every((a,i)=>a===(m.locked(n4,'key',i)||'none')),true);
  assert.deepEqual(x.pages[0].knobs[0],{press:'none',turn:'none'});
  assert.equal(x.pages[0].knobs.at(-1).turn,'page.turn');
  assert.deepEqual(controlFrom({device:n4,rowOffset:0},'key',{coordinates:{row:1,column:4}}),{control:'key',index:9});
});
test('pairing expiry, no action retry, old poll cannot revert a newer page',async t=>{
  let now=100000, pending, pressed=0;
  const page=n=>m.deckState(n4,null,n,live());
  const request=async route=>{
    if (route==='pair') return {status:200,data:{ok:true,state:page(0),ttl:43200,token:'a'.repeat(32)}};
    if (route==='state') return new Promise(resolve=>{pending=resolve});
    pressed++;
    if (pressed>1) throw new Error('lost reply');
    return {status:200,data:{ok:true,state:page(1)}};
  };
  const c=new DeckClient(n4,{now:()=>now,request});
  t.after(()=>c.reset());
  await c.pair('123456');
  const pendingRead=c.refresh();
  const turn={control:'dial',index:3,phase:'turn',step:1};
  assert.equal(await c.input(turn),true);
  pending({status:200,data:{ok:true,state:page(0)}});
  await pendingRead;
  assert.equal(c.state.page,1);
  assert.equal(await c.input(turn),false);
  assert.equal(c.ready,false);
  assert.equal(pressed,2);
  now+=43200001;
  assert.equal(c.paired,false);
  assert.equal(c.status,'expired');
});

test('32-key XL has the approved 4x8 page and reserved corners, older saved layouts remain user-owned',()=>{
 const xl=m.models.find(x=>x.id==='xl')
 const profile=m.defaultProfile(xl)
 assert.equal(profile.pages.length,3)
 assert.deepEqual(profile.pages[0].keys,[
  'voice.wake','gear.toggle','atc.request','coupled.toggle','vtol.toggle','lights.toggle','wings.open','wings.close',
  'door.open','door.close','lock.toggle','map.show','qt.toggle','ship.open','cargo.open','medical.open',
  'mode.nav','mode.scm','mode.quantum','mode.weapons','engineering.open','armory.open','contract.open','mineral.list',
  'page.prev','view.prev','view.next','audio.down','audio.mute','audio.up','view.back','page.next'])
 for (const k of ['gunner.open','deck.previous','deck.next','film.play.recent','film.play.orison','deck.level.8'])
  assert.ok(profile.pages[1].keys.includes(k),k)
 for(const page of profile.pages){
  assert.equal(page.keys.length,32);assert.equal(page.keys.includes('none'),false)
  assert.equal(page.keys[24],'page.prev');assert.equal(page.keys[31],'page.next')
 }
 const legacy={modelId:'auto',pages:[['gear.toggle','none','voice.wake'],['map.show'],['audio.up']].map(keys=>({
   keys:Array.from({length:32},(_,i)=>i===24?'page.prev':i===31?'page.next':keys[i]||'none'),knobs:[]}))}
 assert.deepEqual(m.migrateProfile(xl,legacy),legacy)
 for(const d of m.models){
  const sample=m.defaultProfile(d)
  for(const id of m.actions){
   sample.pages[0].keys[0]=id
   if(d.dials)sample.pages[0].knobs[0].press=id
   const state=m.deckState(d,sample,0,{enabled:{[id]:true}})
   assert.equal(state.keys[0].action,id)
   if(d.dials)assert.equal(state.knobs[0].press,id.startsWith('read.')||['tool.exitseat','tool.eject'].includes(id)?'none':id)
   if(id.startsWith('read.'))assert.equal(m.allowed(id,{enabled:{[id]:true}}),false)
  }
 }
})
test('extensions are local, translated, unambiguous, and constrained by the same command vocabulary',()=>{
 const dir='../../MERIDIAN-1.2/app/src/'
 const table=require(dir+'voice-actions.cjs').table
 const {layout,gestures,tooling}=require(dir+'telemetry/commands.cjs')
 const voice=require('../../star-big-title-0.3.0/src/voice-library.cjs').build('zh').items
 const fixedViews=voice.filter(item=>item.kind==='view'&&item.value==null)
 for(const id of [...Object.keys(table),...fixedViews.map(v=>v.id)])assert.ok(m.extras.includes(id),id)
 for(const key of [...Object.keys(layout),...Object.keys(gestures),...Object.values(tooling).flatMap(g=>Object.keys(g)),
   'fcstagger','fcgimbal','fclag','fclight','fcline','fcsingle','fcfade','decoy','noise','mobiglas','doortoggle'])
  assert.ok(m.extras.includes('tool.'+key),key)
 for(const id of m.extras){
   assert.ok(!/eject|self.?destruct|fire\.weapon|missile/.test(id),id)
   assert.ok(m.labels[id].zh&&m.labels[id].en&&m.descriptions[id].zh&&m.descriptions[id].en,id)
   assert.equal(m.allowed(id,{}),false)
   assert.equal(m.allowed(id,{enabled:{[id]:1}}),false)
   assert.equal(m.allowed(id,{enabled:{[id]:true}}),true)
 }
 const art=require('./brand-art.cjs')
 for(const maker of Object.keys(art.themes)){
   const seen=new Set()
   for(const key of actions.icons){
     const svg=art.glyph(key,maker)
     assert.ok(/<(?:circle|path|rect)\b/.test(svg),key)
     assert.doesNotMatch(svg,/undefined|NaN|Infinity|href|<script|url\(/)
     assert.ok(!seen.has(svg),maker+' / '+key);seen.add(svg)
   }
 }
})
