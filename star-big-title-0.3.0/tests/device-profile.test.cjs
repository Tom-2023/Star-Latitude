'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const profile=require('../src/device-profile.cjs')
const {offThread}=require('../src/support.cjs')
const {locate,issue}=require('../src/report-data.cjs')
test('Only editable fields reach the optional local attachment, never the GitHub body',async()=>{
 const sample=profile.sanitize({pcModel:'one\\r\n line',imei:'secret',pcGPU:'a'.repeat(1200),passwd:'secret',pcCPU:{}})
 assert.deepEqual(Object.keys(sample),['pcModel','pcGPU']);assert.equal(sample.pcGPU.length,384)
 assert.deepEqual(profile.phone(0,{model:'Phone',chip:'unknown',mac:'secret',version:'hidden',os:'Android'}),{m0Model:'Phone',m0OS:'Android'})
 assert.deepEqual(profile.phone(6,{model:'another'}),{})
 const job={folder:os.tmpdir(),display:{w:1440,h:900,dpr:1},version:'0.4.5',start:1,now:Date.now(),activity:[],zh:true}
 const a=await offThread(job),b=await offThread({...job,device:{pcModel:'ManualCheck123',IMEI:'private',m0OS:'iOS',pcCPU:'Example CPU'}})
 assert.equal(Buffer.from(a.zip).includes('device-info.json'),false);assert.equal(Buffer.from(b.zip).includes('device-info.json'),true)
 assert.deepEqual(a.draft,b.draft);assert.ok(!issue(b.draft).includes('ManualCheck123'))
})
test('The freshest known game log wins even when it is only present in a rotated launcher record',async t=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'sl-launches-')),games=path.join(temp,'Games','StarCitizen'),logs=path.join(temp,'rsilauncher','logs')
 const log=channel=>path.join(games,channel,'Game.log')
 fs.mkdirSync(logs,{recursive:true})
 const entries=[]
 for(const channel of ['LIVE','EPTU']){
  const f=log(channel);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,'')
  fs.utimesSync(f,1,channel==='EPTU'?300:100)
  entries.push('Launching Star Citizen '+channel+' from ('+path.dirname(f).replaceAll('\\','\\\\')+').')
 }
 fs.writeFileSync(path.join(logs,'log.log'),entries[0]);fs.writeFileSync(path.join(logs,'log.old.log'),entries[1]);
 t.after(()=>fs.rmSync(temp,{recursive:true,force:true}))
 if(process.platform==='win32')assert.equal(await locate(temp,{}),log('EPTU'))
 assert.equal(await locate(temp,{ProgramFiles:path.join(temp,'not-installed')}),process.platform==='win32'?log('EPTU'):'')
})
