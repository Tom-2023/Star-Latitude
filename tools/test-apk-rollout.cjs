'use strict'
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict')
const folder=path.resolve(__dirname,'../out'),temp=path.join(folder,'isolated-test')
const download=require('../MERIDIAN-1.2/app/src/companion-download.cjs')
const {companionUpdate,validPackage}=require('../star-big-title-0.3.0/src/companion-update.cjs')
fs.mkdirSync(temp,{recursive:true})
const {fileName,apkHash,versionCode,versionName}=download
assert.equal(versionCode,34)
assert.equal(versionName,'0.2.1-beta.14')
assert.equal(fileName,'星纬-安卓测试版-0.2.1-14.apk')
assert.equal(apkHash,'5e8e146e92bee93337781c588dc4ff5f63d544a763c2fef83987d7835a6ccb93')
const data=fs.readFileSync(path.join(folder,fileName))
assert.equal(crypto.createHash('sha256').update(data).digest('hex'),apkHash)
assert.equal(fs.readFileSync(path.join(folder,fileName+'.sha256'),'utf8').trim().split(/\s+/)[0].toLowerCase(),apkHash)
assert.equal(validPackage(folder,download),true)
assert.equal(validPackage(folder,{...download,apkHash:'0'.repeat(64)}),false)
const migrations=[[29,29,false,true],[29,0,false,true],[28,28,false,true],[27,27,false,true],[26,30,false,true],[30,29,false,true],[30,30,false,true],[30,0,false,true],[31,28,false,true],[32,30,false,true],[26,31,false,true],[29,29,true,false],[0,0,false,false],[0,0,true,false],[29,31,false,true],[28,29,false,true],[31,31,false,true],[31,0,false,true],[31,32,false,true],[33,30,false,true],
 [32,32,false,true],[32,0,false,true],[32,33,false,true],[32,34,false,false],
 [32,32,true,false],[33,32,false,true],[33,0,false,true],[34,32,false,false],
 [33,33,false,true],[31,33,false,true],[0,33,false,false],[0,32,false,false],
 [33,34,false,false],[34,33,false,false],[34,34,false,false],[33,33,true,false],
 [33,35,false,false],[35,33,false,false],[0,34,true,false],[32,33,true,false]]
for(const [old,installed,first,expected] of migrations){
 const dir=fs.mkdtempSync(path.join(temp,'apk-'))
 if(old)fs.writeFileSync(path.join(dir,'companion-update.json'),JSON.stringify({schema:1,high:old}))
 const session=()=>companionUpdate({dir,folder,meta:download,first})
 const a=session()
 assert.equal(a.available,true)
 assert.deepEqual(a.take(installed),expected?{versionCode,versionName}:null)
 assert.equal(a.take(installed),null)
 assert.equal(session().take(installed),null)
}
async function test(){
 const loop=()=>[{address:'127.0.0.1',name:'test',netmask:'255.0.0.0'}]
 const dl=download.createDownload(folder,loop)
 try{
  const a=await dl.open()
  assert.equal(a.versionName,versionName);assert.ok(a.modules.length)
  const r=await fetch(a.url)
  assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'application/vnd.android.package-archive')
  assert.ok(a.url.endsWith('/Star-Latitude-14.apk'))
  const header=r.headers.get('content-disposition');assert.match(header,/Star-Latitude-14\.apk/)
  assert.ok(header.includes(encodeURIComponent(fileName)))
  assert.ok(Buffer.from(await r.arrayBuffer()).equals(data))
  for(const old of ['08','09','10','11','12','13'])assert.equal((await fetch(a.url.replace('14.apk',old+'.apk'))).status,404)
  assert.equal((await fetch(a.url,{method:'POST'})).status,404)
  console.log('PASS',versionName,data.length,'bytes.',migrations.length,'migrations, duplicate notice, digest, loopback QR retrieval and rejection of prior URLs.')
 }finally{dl.stop()}
}
test().catch(e=>{console.error(e.message);process.exitCode=1})
