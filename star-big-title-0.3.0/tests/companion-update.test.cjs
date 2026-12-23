'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const test=require('node:test'),assert=require('node:assert/strict');
const {companionUpdate}=require('../src/companion-update.cjs');
const {createHash}=require('node:crypto');
function env(t,upgrade=false){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sl-apk-release-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 if(upgrade)fs.writeFileSync(path.join(dir,'updates.json'),JSON.stringify({version:1,viewed:{'0.4.4':[]}}));
 const fileName='example.apk',key=path.join(dir,fileName),bytes=Buffer.from('fixture');
 fs.writeFileSync(key,bytes);
 const apkHash=createHash('sha256').update(bytes).digest('hex');
 const init=(versionCode=26,first=false)=>companionUpdate({dir,folder:dir,meta:{versionCode,versionName:'0.2.1-beta.'+(versionCode-20),fileName,apkHash},first});
 return {dir,key,bytes,init}
}
test('fresh setup records silently, desktop-only builds and rebuilt identical versions stay quiet',t=>{
 const {init}=env(t);
 assert.equal(init(26,true).take(),null);
 assert.equal(init().take(),null);
 assert.equal(init().take(),null);
 assert.equal(init(27).take().versionCode,27)
});
test('migrates a 0.4.4 user, only one hint per newer APK across launch, rollback and return',t=>{
 const {init}=env(t,true),app=init();
 assert.deepEqual(app.take(),{versionCode:26,versionName:'0.2.1-beta.6'});
 assert.equal(app.take(),null);
 assert.equal(init().take(),null);
 assert.equal(init(25).take(),null);
 assert.equal(init().take(),null);
 assert.equal(init(27).take(26).versionCode,27)
});
test('missing, changed or unreadable APK offers no invalid QR and consumes no update',t=>{
 const {init,key,bytes}=env(t,true);
 const started=init();
 fs.unlinkSync(key);assert.equal(started.take(),null);assert.equal(init().available,false);
 fs.writeFileSync(key,'untrusted');assert.equal(init().available,false);assert.equal(init().take(),null);
 fs.writeFileSync(key,bytes);assert.equal(init().take().versionCode,26)
});
test('current known native client suppresses the hint, no downgrade or repeat on restart',t=>{
 const {init}=env(t,true);
 assert.equal(init().take(26),null);assert.equal(init().take(25),null);
 assert.equal(init(27).take(28),null)
});
test('no Android baseline, old desktop without APK or corrupt ledger does not claim an update',t=>{
 const {init,dir}=env(t);
 assert.equal(init().take(),null);
 fs.writeFileSync(path.join(dir,'companion-update.json'),'{');
 assert.equal(init(29).take(),null);
 assert.equal(init(30).take().versionCode,30)
});
