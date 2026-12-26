'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const {assistant}=require('../star-big-title-0.3.0/src/lan-assistant.cjs')
const {execFileSync}=require('node:child_process'),path=require('node:path'),fs=require('node:fs')
test('no network parameters or silent rule changes',async()=>{
 const calls=[]
 const run=assistant({platform:'win32',app:{isPackaged:false},shell:{openPath:p=>{calls.push(p);return ''},openExternal:u=>calls.push(u)},exec(){assert.fail('real process launched')}})
 for(const v of [null,'off','disable','allow all','netsh',{},'__proto__','file:///c:/'])assert.equal(await run(v,true),'disabled')
 assert.equal(await run('allow',true),'incomplete');assert.equal(await run('undo',true),'incomplete')
 assert.equal(calls.length,0)
 assert.equal(await run('settings',true),'opened');assert.equal(await run('network',false),'opened')
 assert.deepEqual(calls,[path.join(process.env.SystemRoot,'System32','Firewall.cpl'),'ms-settings:network-status'])
})
test('no-COM build exercises the actual rule planner in memory',{skip:process.platform!=='win32'},()=>{
 const dir=path.resolve(__dirname,'../out');fs.mkdirSync(dir,{recursive:true})
 const exe=path.join(dir,'LanIsolatedTest.exe')
 execFileSync(path.join(process.env.SystemRoot,'Microsoft.NET','Framework64','v4.0.30319','csc.exe'),['/nologo','/define:ISOLATED_TEST','/platform:x64','/out:'+exe,path.resolve(__dirname,'../star-big-title-0.3.0/build/LanAccess.cs'),path.resolve(__dirname,'IsolatedLanTest.cs')],{windowsHide:true})
 assert.equal(fs.readFileSync(exe).toString('utf16le').includes('HNetCfg'),false)
 assert.match(execFileSync(exe,{windowsHide:true,encoding:'utf8'}),/PASS isolated store/)
})
