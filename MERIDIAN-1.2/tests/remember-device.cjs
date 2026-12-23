'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {consent,challenge}=require('../app/src/touch-consent.cjs');
const dev=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'});
const origin='http://127.0.0.1:42990';
function proof(nonce,base=origin){
 const {x,y}=dev.publicKey.export({format:'jwk'});
 const key=Buffer.concat([Buffer.from([4]),Buffer.from(x,'base64url'),Buffer.from(y,'base64url')]).toString('base64url');
 const sig=crypto.sign('sha256',Buffer.from('STAR-LATITUDE-WEB-V1\n'+base+'\n'+nonce),{key:dev.privateKey,dsaEncoding:'ieee-p1363'}).toString('base64url');
 return JSON.stringify({key,sig})
}
test('Browser proof is one-use, origin and type bound, and expires',()=>{
 let now=100;const clock=()=>now;
 const web=()=>challenge(origin,clock,true),a=web(),b=web(),n=challenge(origin),m=web();
 const signed=proof(a.nonce);assert.ok(signed.length<340);assert.match(a.consume(signed),/^[0-9a-f]{64}$/);
 assert.equal(a.consume(signed),'');assert.equal(b.consume(proof(b.nonce,'http://127.0.0.1:42991')),'');
 assert.equal(n.consume(proof(n.nonce)),'');assert.equal(m.consume(signed),'');
 const late=web();now+=12000;assert.equal(late.consume(proof(late.nonce)),'');
 for(const invalid of [null,undefined,'[]','{}','false','-'.repeat(341)])assert.equal(web().consume(invalid),'')
});
test('Always is per slot, never implicit, survives application restart, forget is effective and delayed proofs cannot restore it',t=>{
 let now=1;const root=fs.mkdtempSync(path.join(os.tmpdir(),'latitude-permissions-'));
 const read=(i=0)=>consent(root,()=>now,i);
 const a={verified:'1'.repeat(64)},b={verified:'2'.repeat(64)};
 t.after(()=>{read().forget();read(1).forget();fs.rmdirSync(root)});
 const initial=read();
 assert.equal(initial.permanent(),false);initial.verified(a);assert.equal(initial.enabled(a),false);
 assert.equal(initial.remember({verified:''},true,true),false);
 assert.equal(initial.remember(a,true,true),true);assert.ok(initial.permanent());
 assert.ok(read(1).remember(b,true));assert.equal(read(1).permanent(),false);
 now+=366*86400000;
 assert.equal(read(1).exists(),false);const r=read();assert.ok(r.permanent());
 r.reconnect(a);assert.equal(r.enabled(a),false);
 r.verified(b);assert.equal(r.enabled(b),false);r.verified(a);assert.ok(r.enabled(a));
 assert.ok(r.grant(a,false));r.verified(a);assert.equal(r.enabled(a),false);assert.equal(read().exists(),false);
 assert.ok(r.remember(a,true,true));assert.ok(r.remember(a,true));assert.equal(read().permanent(),false);
 assert.ok(r.remember(b,true,true));const next=read();next.verified(a);assert.equal(next.enabled(a),false);next.verified(b);assert.ok(next.enabled(b));
 assert.ok(next.forget());assert.equal(next.enabled(b),false)
});
test('A null date, unknown version or broken preference cannot authorize a device',t=>{
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'latitude-preferences-')),file=path.join(base,'trusted-touch.json');
 t.after(()=>{fs.unlinkSync(file);fs.rmdirSync(base)});
 for(const row of [{until:null},{until:null,permanent:true},{version:2,until:null},{version:1,until:null,permanent:true},{version:2,until:0,permanent:true}]){
  fs.writeFileSync(file,JSON.stringify({fingerprint:'3'.repeat(64),...row}));
  assert.equal(consent(base).exists(),false)
 }
});

test('Done grants exactly the selected access, requires a fresh verification and never promotes a stale or unverified device',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'latitude-done-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 let time=1000;const open=(i=0)=>consent(dir,()=>time,i);
 const a={verified:'1'.repeat(64)},b={verified:'2'.repeat(64)},pending={};
 let c=open();
 assert.equal(c.confirm(null,'always'),false);
 assert.equal(c.confirm(pending,'always'),false);
 assert.equal(c.confirm(pending,'remember'),false);
 assert.equal(c.confirm(a,'invalid'),false);
 c.verified(a);assert.equal(c.enabled(a),false);assert.deepEqual(fs.readdirSync(dir),[]);
 assert.equal(c.confirm(a,'always'),true);assert.equal(c.enabled(a),true);assert.equal(c.permanent(),true);
 time+=365*86400000;c=open();assert.equal(c.enabled(a),false);
 c.verified(b);assert.equal(c.enabled(b),false);
 const panel=open(1);panel.verified(a);assert.equal(panel.enabled(a),false);
 c.verified(a);assert.equal(c.enabled(a),true);
 assert.equal(c.confirm(a,'remember'),true);assert.equal(c.permanent(),false);
 const start=time;time=start+29*86400000;c=open();c.verified(a);assert.equal(c.enabled(a),true);
 time=start+30*86400000;assert.equal(c.enabled(a),false);
 assert.equal(c.confirm(a,'always'),true);assert.equal(c.confirm(a,'touch'),true);
 assert.equal(c.enabled(a),true);assert.equal(open().exists(),false);
 assert.equal(c.confirm(a,'readOnly'),true);c.verified(a);assert.equal(c.enabled(a),false);
});
test('A failed permission save preserves the previous device, a revoke failure blocks touch and can be retried',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'latitude-retry-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const c=consent(dir),a={verified:'1'.repeat(64)},b={verified:'2'.repeat(64)};
 const file=path.join(dir,'trusted-touch.json');
 assert.equal(c.confirm(a,'always'),true);c.reset();c.verified(b);
 fs.mkdirSync(file+'.new');assert.equal(c.confirm(b,'always'),false);
 assert.equal(c.enabled(b),false);assert.equal(c.revokePending,false);
 assert.equal(c.confirm(b,'readOnly'),true);assert.equal(consent(dir).matches(a),true);
 fs.rmdirSync(file+'.new');c.reset();c.verified(a);assert.equal(c.enabled(a),true);
 fs.renameSync(file,file+'.old');fs.mkdirSync(file);
 assert.equal(c.confirm(a,'readOnly'),false);assert.equal(c.enabled(a),false);assert.equal(c.revokePending,true);
 assert.equal(c.confirm(a,'touch'),false);assert.equal(c.enabled(a),false);
 fs.rmdirSync(file);fs.renameSync(file+'.old',file);
 assert.equal(c.confirm(a,'readOnly'),true);assert.equal(c.revokePending,false);
 assert.equal(consent(dir).matches(a),false);
});
test('An explicit local choice during verification takes priority over an old permanent grant for the same device only',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'latitude-delayed-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const a={verified:'1'.repeat(64)},other={verified:'3'.repeat(64)};
 for(const choice of ['touch','readOnly']){
  const c=consent(dir),pending={verified:''};
  assert.ok(c.confirm(a,'always'));c.reset();
  assert.ok(c.confirm(pending,choice));pending.verified=a.verified;c.verified(pending);
  assert.equal(c.enabled(pending),choice==='touch');
  assert.equal(consent(dir).matches(a),false);
  assert.ok(c.confirm(other,'always'));c.reset();pending.verified='';
  assert.ok(c.confirm(pending,choice));pending.verified=a.verified;c.verified(pending);
  assert.equal(consent(dir).matches(other),true);
 }
});
