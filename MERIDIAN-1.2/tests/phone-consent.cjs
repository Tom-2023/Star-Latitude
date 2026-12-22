// Star Latitude · Pilot 04c · added for the integrated build, 2026-12-23. See NOTICE.
'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{once}=require('node:events');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {WebSocket}=require('../app/node_modules/ws');
const {MobileHost}=require('../app/src/mobile-host.cjs');
const {consent,challenge}=require('../app/src/touch-consent.cjs');
const signFixture=(dev,origin,nonce)=>{
 const key=dev.publicKey.export({format:'der',type:'spki'}).toString('base64url');
 const sig=crypto.sign('sha256',Buffer.from('STAR-LATITUDE-TOUCH-V1\n'+origin+'\n'+nonce),dev.privateKey).toString('base64url');
 return JSON.stringify({key,sig})
};
const make=()=>crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'});
const a=make(),b=make(),origin='http://127.0.0.1:42880';
function probe(dev,base=origin){
 const c=challenge(base);return c.consume(signFixture(dev,base,c.nonce));
}
test('Android verification binds to one local origin and expires',()=>{
 let now=100;
 const start=()=>challenge(origin,()=>now);
 const c=start(),s=signFixture(a,origin,c.nonce);assert.equal(c.consume(s),probe(a));assert.equal(c.consume(s),'');
 const d=start();assert.equal(d.consume(signFixture(a,'http://127.0.0.1:20001',d.nonce)),'');
 const e=start();now+=12001;assert.equal(e.consume(signFixture(a,origin,e.nonce)),'');assert.equal(start().consume('{}'),'');
});
test('Consent is local, opt-in, revocable and expires with no session or private credentials saved',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'sl-test-consent-'));
 t.after(()=>{fs.rmSync(path.join(root,'trusted-touch.json'),{force:true});fs.rmdirSync(root)});
 let now=123456789,clock=()=>now;
 const dev={verified:probe(a)},other={verified:probe(b)};
 const m=consent(root,clock);
 assert.equal(m.enabled(dev),false);assert.equal(m.remember({},true),false);assert.equal(m.remember(dev,true),true);
 assert.equal(m.enabled(dev),true);assert.equal(m.enabled(other),false);
 assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(path.join(root,'trusted-touch.json'),'utf8'))).sort(),['fingerprint','until']);
 const p=consent(root,clock);
 p.verified(other);assert.equal(p.enabled(other),false);
 p.verified(dev);assert.ok(p.enabled(dev));now+=30*86400000+2;assert.ok(!p.enabled(dev));
 p.remember(dev,true);p.grant(dev,false);assert.ok(!p.enabled(dev));assert.equal(consent(root,clock).exists(),false);
 const browser={};p.reset();p.grant(browser,true);p.reconnect(browser);assert.ok(p.enabled(browser));p.reset();assert.ok(!p.enabled(browser));
});
test('Verified phone reconnect does not transfer control to a second handset, session-only browser or demo',async t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'sl-test-restore-'));
 let trust=consent(root),calls=0,demo=false;
 const host=new MobileHost({state:()=>({demo}),permitted:()=>trust.enabled(host.session),press:()=>{calls++;return 'OK'},change(k){
  if(k==='paired')trust.reset();
  if(k==='resumed')trust.reconnect(host.session);
  if(k==='verified')trust.verified(host.session)
 }});
 t.after(()=>{host.stop();trust.forget();fs.rmdirSync(root)});
 await host.open({address:'127.0.0.1',netmask:'255.0.0.0'},0);
 const next=async w=>JSON.parse((await once(w,'message'))[0].toString());
 const open=async(dev,resume)=>{
  const w=new WebSocket(host.origin.replace('http:','ws:')+'/display',{origin:host.origin});
  await once(w,'open');
  w.send(JSON.stringify({nativeTouch:!!dev,...(resume?{resume}:{pair:host.invite().key})}));
  const [key,v]=await next(w);assert.equal(key,'hello');
  if(dev){assert.equal(trust.enabled(host.session),false);w.send('proof:'+signFixture(dev,host.origin,v.deviceChallenge))}
  return w
 };
 const check=async(w,code)=>{w.send('press:map:1-1-1738000000000:1');const [k,v]=await next(w);assert.equal(k,'result');assert.equal(v.status,code)};
 let w=await open(a);await check(w,'DENIED');trust.remember(host.session,true);await check(w,'OK');
 const id=host.session.key;
 w=await open(null,id);await check(w,'DENIED');
 w=await open(a,id);await check(w,'OK');demo=true;await check(w,'DENIED');demo=false;
 w=await open(b);await check(w,'DENIED');trust=consent(root);
 w=await open(a);await check(w,'OK');trust.forget();await check(w,'DENIED');assert.equal(calls,3);
 w.close();
});
