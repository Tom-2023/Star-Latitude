'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {execFileSync}=require('node:child_process')
const base=path.resolve(__dirname,'../receivers')
const read=f=>fs.readFileSync(path.join(base,f),'utf8')
test('Windows entry validates 19 cases, no UI launched',{skip:process.platform!=='win32'},()=>{
 const dir=process.env.SL_QA_CAPTURE||path.join(__dirname,'../out');fs.mkdirSync(dir,{recursive:true})
 const exe=path.join(dir,'TestReceiver.exe')
 const csc=path.join(process.env.SystemRoot,'Microsoft.NET','Framework64','v4.0.30319','csc.exe')
 execFileSync(csc,['/nologo','/codepage:65001','/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/main:ReceiverTest','/out:'+exe,path.join(base,'windows/Display.cs'),path.join(__dirname,'TestReceiver.cs')],{windowsHide:true})
 assert.match(execFileSync(exe,{windowsHide:true,encoding:'utf8'}),/passed: 19/)
})
test('HarmonyOS 6+ launch paths, permission and app icon references',()=>{
 const pkg=JSON.parse(read('harmony/AppScope/app.json5')).app,root='harmony/entry/src/main/'
 const module=JSON.parse(read(root+'module.json5')).module
 assert.equal(pkg.bundleName,'app.starlatitude.receiver');assert.equal(module.mainElement,'EntryAbility')
 assert.deepEqual(module.requestPermissions,[{name:'ohos.permission.INTERNET'},
   {name:'ohos.permission.MICROPHONE',reason:'$string:microphone_reason',usedScene:{abilities:['EntryAbility'],when:'inuse'}}])
 assert.ok(JSON.parse(read(root+'resources/base/element/string.json')).string.find(e=>e.name==='microphone_reason')?.value.includes('前台'))
 const profile=JSON.parse(read('harmony/build-profile.json5'))
 assert.equal(profile.app.products[0].compatibleSdkVersion,'6.0.0(20)')
 assert.match(read(root+module.abilities[0].srcEntry),/loadContent\('pages\/Index'\)/)
 const screens=JSON.parse(read(root+'resources/base/profile/main_pages.json')).src
 assert.deepEqual(screens,['pages/Index'])
 const app=read(root+'ets/'+screens[0]+'.ets')
 assert.match(app,/privateOrigin\(this\.address, this\.asDisplay\)/);assert.match(app,/fileAccess\(false\)/)
 assert.match(app,/onOverrideUrlLoading/)
 assert.match(app,/scanBarcode\.startScanForResult/);assert.match(app,/scanCore\.ScanType\.QR_CODE/)
 assert.match(app,/asDisplay: boolean = false/);assert.match(app,/扫码配对/);assert.match(app,/enableAlbum: false/)
 assert.match(app,/parseScan\(result.originalValue\)/);assert.match(app,/dashboardTicket\(code.ticket\)/)
 assert.doesNotMatch(app,/console\.|record\([^)]*(originalValue|ticket|address\s*\+|origin\s*\+)/)
 assert.equal(pkg.icon,'$media:layered_image')
 assert.equal(module.abilities[0].icon,pkg.icon)
 assert.equal(module.abilities[0].startWindowIcon,'$media:latitude_foreground')
 const layers=JSON.parse(read('harmony/AppScope/resources/base/media/layered_image.json'))['layered-image']
 assert.deepEqual(layers,{background:'$media:latitude_background',foreground:'$media:latitude_foreground'})
 for(const layer of Object.keys(layers)){
   const bytes=fs.readFileSync(path.join(base,'harmony/AppScope/resources/base/media/latitude_'+layer+'.png'))
   assert.equal(bytes.readUInt32BE(16),1024);assert.equal(bytes.readUInt32BE(20),1024)
 }
 assert.strictEqual(pkg.versionCode,9);assert.strictEqual(pkg.versionName,'0.1.8')
 const icon=fs.readFileSync(path.join(base,'harmony/AppScope/resources/base/media/app_icon.png'))
 assert.ok(icon.readUInt32BE(16)>63);assert.equal(icon.readUInt32BE(16),icon.readUInt32BE(20))
 for(const f of fs.readdirSync(path.join(base,'harmony'),{recursive:true}).filter(f=>/\.json5?$/.test(f)))JSON.parse(read('harmony/'+f))
})
test('Harmony receiver actually runs the same origin acceptance/rejection vectors as Windows',async()=>{
 const {stripTypeScriptTypes}=require('node:module')
 const code=stripTypeScriptTypes(read('harmony/entry/src/main/ets/receiver/Origin.ets'))
 const {privateOrigin,parseScan}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
 const same=fs.readFileSync(path.join(__dirname,'TestReceiver.cs'),'utf8').match(/var urls=new\[\]\{([^}]+)\}/)[1]
 const values=JSON.parse('['+same+']');assert.equal(values.length,19)
 assert.equal(privateOrigin('192.168.1.2'),'http://192.168.1.2:42880/')
 assert.equal(privateOrigin('192.168.1.2',true),'http://192.168.1.2:42883/')
 assert.equal(privateOrigin('192.168.1.2:42885',false),'http://192.168.1.2:42885/')
 assert.equal(privateOrigin('192.168.1.2:42885',true),'http://192.168.1.2:42885/')
 values.forEach((v,i)=>assert.equal(!!privateOrigin(v),i<3,v))
 for(const v of ['','http://10..0.1','10.0.0.1:','10.0.0.1:42886','10.0.0.1:42880/a','192.168.0.1:2942','10.0.0.1#'])assert.equal(privateOrigin(v),'')
 for(const v of ['10.0.0.1','172.16.0.1','172.31.255.254','192.168.0.1']){
  for(let port=42880;port<=42885;port++){
   const origin='http://'+v+':'+port,ticket='abc0123456_DE-XY'.repeat(2)
   assert.equal(privateOrigin(origin+'/'),origin+'/')
   for(const suffix of ['','&sl-device=desktop','&sl-device=phone']){
    const scan=origin+'/#pair='+ticket+suffix
    assert.deepEqual(parseScan(scan),{origin,ticket})
    assert.equal(privateOrigin(scan),'')
   }
  }
 }
 const t='x'.repeat(32),o='http://192.168.1.2:42880/',good=o+'#pair='+t
 for(const invalid of [o,good+'#',good+'\n',good+'1',good.substring(1),good.slice(0,-1),good+'&sl-device=x',good+'&sl-device=phone&sl-device=phone',good+'&redirect=1',good.replace('192.168.1.2','192.168.00.1'),good.replace('192.168.1.2','172.32.0.4'),good.replace('192.168.1.2','192.168.0.256'),good.replace('192.168.1.2','10.0.0.1@1.2.3.4'),good.replace('192.168.1.2','example.org'),good.replace('42880','42886'),good.replace('http','https'),good.replace('http','file'),good+'?',o+'?key=1#pair='+t,o+'#mic='+t,o+'#pair='+t+'%20',o+'#pair='+t.slice(2)+'==',o+'p/#pair='+t,o+'#pair='+t.slice(1)+' ',o+'#pair='+t.slice(1)+'+'])assert.equal(parseScan(invalid),null)

})
test('macOS plist, URL checks and universal build targets (without running Xcode)',()=>{
 const data=JSON.parse(execFileSync('python',['-X','utf8','-c','import json,plistlib,sys;print(json.dumps(plistlib.load(open(sys.argv[1],"rb"))))',path.join(base,'macOS/Info.plist')],{encoding:'utf8'}))
 assert.equal(data.CFBundleExecutable,'Display');assert.ok(data.NSLocalNetworkUsageDescription)
 assert.equal(data.NSAppTransportSecurity.NSAllowsArbitraryLoads,undefined)
 assert.deepEqual(Object.keys(data.NSAppTransportSecurity.NSExceptionDomains).sort(),['10.0.0.0/8','172.16.0.0/12','192.168.0.0/16'])
 const swift=read('macOS/Display.swift');assert.match(swift,/toggleFullScreen/);assert.match(swift,/url\.host == origin\?\.host/)
 assert.match(swift,/42880\.\.\.42885/);assert.match(read('macOS/build.sh'),/arm64 x86_64/)
})

test('clean checkout includes Harmony icon and Windows generates its icon before compiling viewer',()=>{
 const icon=fs.readFileSync(path.join(base,'harmony/AppScope/resources/base/media/app_icon.png'))
 assert.ok(fs.readFileSync(path.join(base,'macOS/Display.icns')).subarray(16).equals(icon))
 assert.match(read('harmony/.gitignore'),/^!AppScope\/resources\/base\/media\/app_icon\.png$/m)
 const prep=read('../star-big-title-0.3.0/build/prepare.mjs')
 const iconAt=prep.indexOf("fs.writeFileSync(dir+'app.ico',")
 assert.ok(iconAt>=0&&iconAt<prep.indexOf("import('./build-updater.cjs')"))
})
test('missing viewer icon sizes are rejected separately from manifest verification',()=>{
 const check=require('../star-big-title-0.3.0/build/verify-display.cjs')
 const ico=Buffer.alloc(6+16*7+40*7)
 ico.writeUInt32LE(0x10000);ico.writeUInt16LE(7,4)
 const images=[16,24,32,48,64,128,256].map((w,i)=>{
  const p=6+i*16,start=6+7*16+i*40
  ico[p]=ico[p+1]=w%256;ico.writeUInt32LE(40,p+8);ico.writeUInt32LE(start,p+12)
  const bytes=Buffer.alloc(40,i+1);bytes.copy(ico,start)
  return bytes
 })
 const exe=Buffer.concat([Buffer.from('MZ'),...images])
 assert.equal(check(exe,ico),7)
 for(let i=0;i<images.length;i++){
  const missing=Buffer.from(exe)
  missing[2+i*40]=0
  assert.throws(()=>check(missing,ico),/Missing display icon/)
 }
 assert.throws(()=>check(exe,ico.subarray(0,-1)),/Invalid display icon/)
})
