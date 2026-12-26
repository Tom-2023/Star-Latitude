'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{createHash}=require('node:crypto');
const app=path.resolve(process.env.MERIDIAN_TEST_APP||path.join(__dirname,'../app'));
const {createDownload,fileName,apkHash,versionName}=require(path.join(app,'src/companion-download.cjs'));
const loopback=()=>[{name:'Loopback',address:'127.0.0.1',netmask:'255.0.0.0'}];
const folder=process.argv[2]||process.env.STAR_DOWNLOAD_DIR||path.resolve(__dirname,'../..');
test('APK endpoint serves exactly the approved build and invalidates old invite', {skip:!fs.existsSync(path.join(folder,fileName))}, async t=>{
 const dl=createDownload(folder,loopback,3000);t.after(()=>dl.stop());
 assert.equal((await dl.open('127.0.0.2')).error,'network');
 const code=await dl.open();assert.ok(code.modules.length>20);assert.equal(code.versionName,versionName);
 const r=await fetch(code.url);assert.equal(r.status,200);
 assert.equal(createHash('sha256').update(Buffer.from(await r.arrayBuffer())).digest('hex'),apkHash);
 assert.equal((await fetch(code.url,{method:'HEAD'})).headers.get('content-type'),'application/vnd.android.package-archive');
 assert.equal((await fetch(code.url+'-invalid')).status,404);
 assert.equal((await fetch(code.url,{method:'POST'})).status,404);
 const next=await dl.open();assert.notEqual(next.url,code.url);
 // A new short-lived listener can reclaim the same local port. The old
 // URL must then be rejected with an empty 404, not expose the next APK.
 if(new URL(code.url).origin===new URL(next.url).origin){
   const stale=await fetch(code.url);
   assert.equal(stale.status,404);assert.equal((await stale.arrayBuffer()).byteLength,0);
 }else await assert.rejects(()=>fetch(code.url));
 dl.stop();await assert.rejects(()=>fetch(next.url));
});
test('missing APK and expired codes do not serve files',async t=>{
 const dl=createDownload(__dirname,loopback);t.after(()=>dl.stop());assert.equal((await dl.open()).error,'missing');
 if(!fs.existsSync(path.join(folder,fileName)))return;
 const temp=createDownload(folder,loopback,50);t.after(()=>temp.stop());
 const invitation=await temp.open();await new Promise(r=>setTimeout(r,130));await assert.rejects(()=>fetch(invitation.url));
});