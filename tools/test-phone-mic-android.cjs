'use strict'
// Full QR → Android parser → real pinned TLS → paired key → synthetic sensor.
// Raw test data and identifiers are never logged. No system profile is loaded.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {spawn,spawnSync}=require('node:child_process')
const {createInterface}=require('node:readline')
const {once,EventEmitter}=require('node:events')
const crypto=require('node:crypto')
const {createPhoneMic,nativeInvite,rememberMicPair,makeReadableQr}=require('../MERIDIAN-1.2/app/src/phone-mic.cjs')
const QRCode=require('../MERIDIAN-1.2/app/node_modules/qrcode-terminal/vendor/QRCode')
const trusted=process.argv.includes('--native')
const a=path.resolve(__dirname,'../Android-Star-Latitude')
const src=path.join(a,'src/dev/starlatitude/companion')
const base=path.resolve(__dirname,'../out/qa1226/continuation/phone-mic')
const dir=path.join(base,trusted?'automatic-classes':'native-classes')
const zxing=process.env.ZXING_CORE
const java=name=>path.join(process.env.JAVA_HOME,'bin',name+'.exe')
const st=()=>({cwd:base,windowsHide:true})
const wait=n=>new Promise(yes=>setTimeout(yes,n))
async function until(f){for(let i=0;i<600;i++){if(f())return;await wait(10)}throw Error('timeout')}
async function main(){
 fs.mkdirSync(dir,{recursive:true})
 const c=spawnSync(java('javac'),['--release','11','-encoding','UTF-8','-d',dir,'-cp',zxing,
  ...['LocalPair.java','MicTicket.java','NativeMic.java','ScanFrame.java'].map(p=>path.join(src,p)),path.join(a,'tests','MicTicketTest.java')],st())
 assert.equal(c.status,0,'Native test failed to compile')
 const child=spawn(java('java'),['-cp',[dir,zxing].join(path.delimiter),'dev.starlatitude.companion.MicTicketTest',trusted?'native':'legacy'],st())
 const host={active:true,peer:new EventEmitter(),peerIp:'127.0.0.1',net:{address:'192.168.79.71'},origin:'http://192.168.79.71:42880',port:42880,
  session:{androidCode:trusted?30:29,nativeProof:true},permitted:()=>true,local:ip=>ip==='127.0.0.1'}
 const calc=createPhoneMic({read:()=>host,loopbackTest:true})
 let pass=false,counts=0,orders=[],phase,errors=0,frames=[]
 const closed=once(child,'close')
 child.stdin.on('error',()=>{})
 child.stderr.on('data',d=>{errors+=d.length;frames.push(...(d.toString().match(/(?:MicTicketTest|ScanFrame|MicTicket)\.java:\d+|[a-zA-Z.]+(?:Exception|Error)/g)||[]))})
 createInterface({input:child.stdout}).on('line',s=>{
  if(/^[a-f0-9]{64}$/.test(s))host.session.verified=s
  else if(s==='PASS')pass=true
 })
 try{
  await until(()=>!!host.session.verified)
  const callbacks={
   authorized:()=>true,onPcm:buf=>{
    assert.equal(buf.length,1280)
    for(let i=0;i<640;i++)assert.equal(buf.readInt16LE(i*2),i)
    counts++
    setImmediate(()=>calc.listen(false))
   },onState:s=>{
    if(s.phase!==phase)orders.push(phase=s.phase)
    if(s.phase==='ready'&&orders.length===(trusted?1:3))setImmediate(()=>calc.listen(true))
    if(s.phase==='ready'&&orders.length===(trusted?3:5))setImmediate(()=>calc.test(true))
    if(s.phase==='test'&&s.level>.249&&s.level<.251)setImmediate(()=>calc.test(false))
   }
  }
  let modules,parts=[]
  if(trusted){
   const x=crypto.randomBytes(24).toString('base64url')
   const alias=crypto.createHash('sha256').update('SL-DASHBOARD-V2\n'+x).digest().subarray(0,24).toString('base64url')
   assert.ok(nativeInvite(alias,x))
   rememberMicPair(host.session,x,'android')
   const raw=host.origin+'/#pair='+x,qr=new QRCode(-1,0)
   qr.addData(raw);makeReadableQr(qr);modules=qr.modules
   const append=text=>{
    const data=Buffer.from(text,'ascii'),len=Buffer.alloc(2)
    len.writeUInt16BE(data.length);parts.push(len,data)
   }
   append(host.origin+'/#pair='+alias+'&sl-device=phone')
   append(JSON.stringify(await calc.discover(host)))
   let pending=true
   calc.watch(s=>{
    if(pending&&s.auto&&s.phase==='ready'){
     assert.equal(s.bound,false);assert.ok(!s.modules)
     pending=false
     setImmediate(()=>calc.open(callbacks))
    }
   })
  }else modules=(await calc.open(callbacks)).modules
  assert.ok(modules)
  const n=modules.length,size=(n+8)*6
  const out=Buffer.alloc(4+size*size,255)
  out.writeUInt32BE(size)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(modules[y][x])for(let j=0;j<6;j++)
   out.fill(0,4+((y+4)*6+j)*size+(x+4)*6,4+((y+4)*6+j)*size+(x+5)*6)
  child.stdin.end(Buffer.concat([out,...parts]))
  const [code]=await closed
  if(code!==0)throw Error('Native test stopped at '+(phase||'setup')+' ('+errors+' diagnostic bytes; '+frames.join(', ')+')')
  assert.ok(pass);assert.equal(counts,1)
  await until(()=>phase==='off')
  assert.deepEqual(orders,[...(trusted?[]:['starting','pairing']),'ready','streaming','ready','test','ready','off'])
  console.log(trusted?'V2 automatic':'V1 legacy','PASS Android Java + ZXing + pinned TLS + synthetic PCM / level-only / stop')
 }finally{calc.close(true);if(child.exitCode===null)child.kill()}
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
