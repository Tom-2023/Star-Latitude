'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {once} = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {crc32}=require('node:zlib');
const unzipper=require('../../star-big-title-0.3.0/node_modules/unzipper');
const {setTimeout:wait} = require('node:timers/promises');
const {identify,controlFrom}=require('./devices.cjs');
const {hardware}=require('./adapter.cjs');
const {icons,press} = require('./actions.cjs');
const {createDeckBridge}=require('../../star-big-title-0.3.0/src/deck-bridge.cjs');
const {manifest}=require('./manifest.cjs');
const WebSocket=require(require.resolve('ws',{paths:[path.resolve(__dirname,'../../MERIDIAN-1.2/app')]}));
const {argumentsFor}=require('./plugin.cjs');
// The desktop may ship a newer Stream Dock archive with a separately
// verified Stream Deck archive. Both paths point to read-only build outputs.
const distFor=family=>path.resolve((family==='streamdock'?process.env.SL_QA_STREAMDOCK_DIST:process.env.SL_QA_STREAMDECK_DIST)||path.join(__dirname,'dist'));
const folder=family=>path.join(distFor(family),family==='streamdock'?'packed':'styled',hardware(family)+'.sdPlugin');
const forbidden=/private-|user-name|supersecret|token|Authorization/i;
const raw='private-vendor-id-only';
const enabled=Object.fromEntries(press.map(a=>[a,true]));

function registration(family) {
  return family==='streamdeck' ?
    {id:raw,name:'user-name',type:7,size:{rows:2,columns:4},isConnected:true} :
    {id:raw,name:'user-name N4 Pro',type:41,size:{rows:2,columns:5}};
}
function event(family,kind,index,evt='willAppear') {
  const cols=family==='streamdeck'?4:5;
  const dial=kind==='dial';
  return {
    action:hardware(family)+'.'+kind,
    context:kind+'-'+index,
    device:raw,event:evt,
    payload:{controller:dial?(family==='streamdeck'?'Encoder':'Knob'):'Keypad',
      coordinates:{column:dial?index:index%cols,row:dial?0:Math.floor(index/cols)},
      isInMultiAction:false}
  };
}
async function until(predicate,details) {
  const before=Date.now();
  while (!predicate()) {
    if (Date.now()-before>3500) assert.fail(details);
    await wait(8);
  }
}

test('manufacturer models, coherent coordinates and anonymous stable IDs',()=>{
  const sample=registration('streamdock');
  const dock=identify('streamdock',raw,sample);
  assert.deepEqual([dock.device.model,dock.device.rows,dock.device.cols,dock.device.dials],['MiraBox N4 Pro',2,5,4]);
  assert.equal(identify('streamdock',raw,{...sample,name:'N4 Pro'}).device.id,dock.device.id);
  assert.notEqual(identify('streamdeck',raw,registration('streamdeck')).device.id,dock.device.id);
  assert.doesNotMatch(JSON.stringify(dock),forbidden);
  assert.equal(identify('streamdeck','',{}),null);
  assert.equal(identify('streamdock',raw,{name:'custom'}),null);
  const manual=identify('streamdock',raw,{}, {profile:'manual',rows:3,cols:5,dials:0});
  assert.equal(manual.device.rows,3);
  assert.equal(identify('streamdock',raw,{}, {profile:'manual',rows:3,cols:25,dials:0}),null);
  const stripe=identify('streamdock',raw,{...sample,size:{rows:3,columns:5}});
  assert.equal(stripe.rowOffset,1);
  assert.equal(controlFrom(stripe,'key',event('streamdock','key',0).payload),null);
  assert.equal(controlFrom(stripe,'key',event('streamdock','key',5).payload).index,0);
  for (const family of ['streamdock','streamdeck']) {
    const reg=identify(family,raw,registration(family));
    for(const kind of ['key','dial']) {
      const n=kind==='key'?reg.device.rows*reg.device.cols:reg.device.dials;
      for (let i=0;i<n;i++) {
        assert.deepEqual(controlFrom(reg,kind,event(family,kind,i).payload),{control:kind,index:i});
        assert.equal(controlFrom(reg,kind,{...event(family,kind,i).payload,isInMultiAction:true}),null);
      }
      assert.equal(controlFrom(reg,kind,event(family,kind,n).payload),null);
    }
  }
  assert.equal(identify('streamdeck',raw,{type:13}).device.dials,6);
  assert.equal(identify('streamdeck',raw,{type:10}).device.cols,16);
  assert.equal(identify('streamdeck',raw,{type:1}).device.cols,3);
  for (const type of [0,1,2,5,7,9,10,13]) assert.ok(identify('streamdeck',raw,{type}));
  assert.throws(()=>argumentsFor(['-port','127.0.0.1:1234','-pluginUUID','abc','-registerEvent','registerPlugin','-info','{}']));
});

test('0.6 plugin upgrade keeps the installed action UUIDs, title region and platform version format',()=>{
  for (const [family,oldVersion,nextVersion] of [['streamdock','1.0.5','1.0.6'],['streamdeck','1.0.3.0','1.0.4.0']]){
    const meta=manifest(family);
    const uuid='com.starlatitude.'+family;
    assert.equal(meta.UUID,uuid);
    assert.deepEqual(meta.Actions.map(a=>a.UUID),[uuid+'.key',uuid+'.dial']);
    assert.equal(meta.Version,nextVersion);
    assert.match(meta.Version,family==='streamdock'?/^\d+\.\d+\.\d+$/:/^\d+\.\d+\.\d+\.\d+$/);
    assert.equal(+meta.Version.split('.')[2],+oldVersion.split('.')[2]+1);
    assert.match(meta.Description,/起落架/);
    assert.match(meta.Description,/shield/);
    for (const a of meta.Actions) {
      assert.equal(a.States[0].TitleAlignment,'bottom');
      assert.equal(a.States[0].ShowTitle,true);
    }
  }
});

for (const family of ['streamdeck','streamdock']) {
  test(family+' package, local images, DPI variants and archive contents',async()=>{
    const root=folder(family);
    const meta=JSON.parse(fs.readFileSync(path.join(root,'manifest.json')));
    assert.deepEqual(meta,manifest(family));
    const packaged=require(path.join(root,'plugin/plugin.cjs'));
    const art=packaged.artReader(path.join(root,'keys'));
    const unpacked=family==='streamdock'?require('./plugin.cjs').artReader(path.join(folder('streamdeck'),'keys')):null;
    for (const id of icons) {
      const local=fs.readFileSync(path.join(distFor(family),'..','icons',id+'.png'));
      for (const offset of [16,20]) assert.equal(local.readUInt32BE(offset),144);
      const svg=fs.readFileSync(path.join(distFor(family),'..','icons',id+'.svg'),'utf8');
      assert.doesNotMatch(svg,/href|<script|file:|url\(/i);
      const variants=new Set();
      for(const color of require('./brand-list.cjs').ids) {
        for (const [active,enabled] of [[false,false],[false,true],[true,true]]) {
          const pic=art(id,color,active,enabled);
          if(unpacked)assert.equal(pic,unpacked(id,color,active,enabled));
          variants.add(pic);
          assert.match(pic,/^data:image\/png;base64,iVBOR/);
          const bytes=Buffer.from(pic.split(',')[1],'base64');
          for(const offset of [16,20]) assert.equal(bytes.readUInt32BE(offset),144);
        }
      }
      assert.equal(variants.size,60);
    }
    assert.throws(()=>art('../../private','rsi',false));
    assert.throws(()=>art('page.next','../private',false));
    for(const [id,base] of [['mark',256],['category',28],['key',20],['dial',20],['key-state',72],['dial-state',72]]) {
      for(const scale of [1,2]) {
        const file=path.join(root,'art',id+(scale===1?'':'@2x')+'.png');
        const png=fs.readFileSync(file);
        assert.equal(png.readUInt32BE(16),base*scale);
      }
    }
    const file=path.join(distFor(family),hardware(family)+(family==='streamdeck'?'.streamDeckPlugin':'.sdPlugin'));
    // Compare the complete local archive in memory without creating an extraction tree.
    const archive=await unzipper.Open.buffer(fs.readFileSync(file));
    if(family==='streamdock')assert.ok(archive.files.length<150);
    const expected=new Set(fs.readdirSync(root,{recursive:true,withFileTypes:true})
      .filter(f=>f.isFile()).map(f=>path.relative(path.dirname(root),path.join(f.parentPath,f.name)).split(path.sep).join('/')));
    const unique=new Set();
    for(const item of archive.files){
      assert.ok(!unique.has(item.path),'duplicate archive member '+item.path);
      unique.add(item.path);
    }
    const members=archive.files.filter(item=>item.type==='File');
    assert.equal(members.length,expected.size);
    for(let i=0;i<members.length;i+=10)await Promise.all(members.slice(i,i+10).map(async member=>{
      const name=member.path;
      assert.ok(expected.delete(name),'unexpected archive member '+name);
      const data=await member.buffer(),local=fs.readFileSync(path.join(path.dirname(root),name));
      assert.equal(data.length,member.uncompressedSize,name);
      assert.equal(crc32(data)>>>0,member.crc32>>>0,name);
      if(name.endsWith('manifest.json'))assert.deepEqual(JSON.parse(data),JSON.parse(local),name);
      else assert.ok(data.equals(local),name);
    }));
    assert.equal(expected.size,0);
  });

  test(family+' packaged listener ↔ simulated vendor WebSocket ↔ isolated Star Latitude',async t=>{
    const log=[],rawFeed=[],display=[];
    const bridge=createDeckBridge({port:0,apply:a=>log.push(a),
      readState:()=>({lang:'zh',maker:'drak',enabled,active:{'gear.toggle':true}})});
    const {port}=await bridge.start();
    t.after(()=>bridge.stop());
    const real=http.request.bind(http);
    t.mock.method(http,'request',(o,...args)=>{
      // Leave the vendor WebSocket on its random port. Only redirect the
      // clipboard-free Star Latitude API to this test's throwaway instance.
      if (o.port===42887 && String(o.path||'').startsWith('/v1/decks/')) {
        assert.equal(o.host,'127.0.0.1');
        return real({...o,port},...args);
      }
      return real(o,...args);
    });
    const vendor=new WebSocket.Server({host:'127.0.0.1',port:0});
    await once(vendor,'listening');
    t.after(()=>{for(const s of vendor.clients)s.terminate();vendor.close();});
    const serverReady=once(vendor,'connection');
    const root=folder(family);
    const app=process.env.SL_DECK_SOURCE==='1'?require('./plugin.cjs'):require(path.join(root,'plugin/plugin.cjs'));
    const args=['-port',String(vendor.address().port),'-pluginUUID','session-id','-registerEvent','registerPlugin','-info',
      JSON.stringify({devices:[registration(family)]})];
    const {ws,controller}=app.connect({family,args,WebSocket:require(path.join(root,'plugin/ws/index.js')),artwork:app.artReader(path.join(root,'keys'))});
    t.after(()=>ws.terminate());
    const [sock]=await serverReady;
    sock.on('message',s=>{rawFeed.push(s.toString());display.push(JSON.parse(s));});
    const send=o=>sock.send(JSON.stringify(o));
    await until(()=>display[0],'registration');
    assert.deepEqual(display[0],{event:'registerPlugin',uuid:'session-id'});
    // Default N4 Pro vendor row 1 is the upper bank.
    const first=family==='streamdock'?5:0;
    send(event(family,'key',first));
    send(event(family,'key',first+1));
    send(event(family,'dial',3));
    const inspector={action:hardware(family)+'.key',context:'key-'+first,event:'sendToPlugin'};
    send({...inspector,payload:{type:'status'}});
    await until(()=>display.some(x=>x.payload?.status==='unpaired'),'initial state');
    const {code}=bridge.beginPair();
    send({...inspector,payload:{type:'pair',code,profile:'auto'}});
    await until(()=>display.some(x=>x.payload?.status==='connected'),'pair');
    assert.doesNotMatch(JSON.stringify(rawFeed),forbidden);
    assert.ok(display.some(x=>x.context==='key-'+first && x.payload?.title==='伊森'));
    assert.ok(display.some(x=>x.context==='key-'+(first+1) && x.payload?.image?.startsWith('data:image/png')));
    const press=event(family,'key',first,'keyDown');
    const up=event(family,'key',first,'keyUp');
    // Other device, wrong action, wrong coordinates, key logic and touch
    // must all remain inert. There is no mapping based on button titles.
    send({...press,device:'other'});
    send({...press,action:'different'});
    send({...press,payload:event(family,'key',first+1).payload});
    send({...press,payload:{...press.payload,isInMultiAction:true}});
    send({...press,event:'touchTap'});
    send({...inspector,payload:{type:'input',action:'door.open'}});
    await wait(105);
    assert.equal(log.length,0);
    send(press);
    await until(()=>log.length===1,'one keyDown');
    await wait(94);
    send(press);
    send(up);
    await wait(95);
    assert.deepEqual(log,['voice.wake']);
    const dial=event(family,'dial',3,'dialRotate');
    send({...dial,payload:{...dial.payload,pressed:true,ticks:7}});
    send({...dial,payload:{...dial.payload,ticks:0}});
    await wait(90);
    assert.equal(bridge.summary().devices[0].page,0);
    send({...dial,payload:{...dial.payload,ticks:17}});
    await until(()=>display.some(x=>x.payload?.page===2),'single dial advance');
    assert.equal(bridge.summary().devices[0].page,1);
    assert.equal(bridge.summary().devices[0].lastInput.index,3);
    assert.deepEqual(log,['voice.wake']);
    await wait(95);
    send(press);send(up);
    await until(()=>log.length===2,'new page');
    assert.deepEqual(log,['voice.wake','door.open']);
    send({...press,event:'willDisappear'});
    await wait(110);
    send(press);
    send({event:'deviceDidDisconnect',device:raw});
    await until(()=>controller.slots.size===0,'disconnect');
    send(press);
    await wait(90);
    assert.equal(log.length,2);
    {
      // Same-process hotplug deliberately keeps the in-memory grant,
      // but discards all titles, actions and stale key state until refresh.
      const held=controller.devices.get(raw);
      assert.equal(controller.devices.size,1);
      assert.equal(held.detached,true);
      assert.equal(held.slots.size,0);
      assert.equal(held.client.state,null);
      assert.equal(held.client.status,'offline');
      assert.equal(held.client.ready,false);
      controller.close();
    }
    assert.equal(controller.devices.size,0);
    assert.equal(display.some(x=>x.event==='setSettings'||x.event==='setGlobalSettings'),false);
    assert.equal(display.some(x=>x.context==='dial-3' && x.event===(family==='streamdeck'?'setFeedback':'setImage')),true);
  });
}
