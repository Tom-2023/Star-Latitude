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
