'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const os=require('node:os'),fs=require('node:fs'),path=require('node:path')
const {create,ledger}=require('../app/src/telemetry/ledger.cjs')
const raw=(b,playerName='A')=>({game:{state:'GAME_STATE_IN_GAME'},actor:{state:{playerName,uecBalance:b}}})
function temp(t){
 const prefix=path.resolve(os.tmpdir(),'star-latitude-ledger-'),dir=fs.mkdtempSync(prefix)
 // Delete only the two test files. On Windows a forced rm can silently
 // leave a file behind when the temporary directory contains non-ASCII text.
 t.after(()=>{
  for(const f of ['auec-history.bin','auec-history.bin.new-'+process.pid]){
   try{fs.unlinkSync(path.join(dir,f))}catch(e){if(e.code!=='ENOENT')throw e}
  }
  fs.rmdirSync(dir)
 })
 return dir
}
// Test double: bytes on disk are opaque handles. The Windows smoke test exercises safeStorage.
function opaque(){
 const values=[]
 return {isEncryptionAvailable:()=>true,encryptString:s=>Buffer.from('opaque'+(values.push(s)-1)),
 decryptString:b=>values[Number(String(b).replace('opaque',''))]}
}
test('BigInt, ownership, app restart, duplicate snapshots and no disconnected charges',t=>{
 const d=temp(t),safe=opaque()
 let l=create(d,safe)
 const large='9007199254740993'
 l.observe(raw(large,'example-pilot'),20)
 l.observe(raw('9007199254740998','example-pilot'),120)
 assert.deepEqual(l.current().rows,[[120,'5','9007199254740998']])
 const first=l.current()
 l.observe(raw('9007199254740998','example-pilot'),500)
 assert.equal(l.current(),first)
 l.close()
 const disk=fs.readFileSync(path.join(d,'auec-history.bin'),'utf8')
 assert.ok(!disk.includes('900719925')&&!disk.includes('example-pilot'))
 l=create(d,safe)
 assert.equal(l.history(true).sessions[0].rows[0][1],'5')
 assert.equal(l.history().sessions.length,0)
 l.observe(raw(10,'example-pilot'),60000)
 assert.equal(l.current().rows.length,0)
 assert.equal(l.history().sessions.length,1)
 assert.ok(!JSON.stringify(l.history()).includes('example-pilot'))
 l.observe(raw(12,'another-pilot'),60100)
 assert.equal(l.history().sessions.length,0)
 assert.equal(l.history(true).sessions.length,1)
 l.observe(raw(13,'example-pilot'),60200)
 l.observe(raw(12,'example-pilot'),60400)
 l.observe(raw(1024,'example-pilot'),70200)
 assert.equal(l.current().rows.length,0);assert.equal(l.history().sessions[0].rows[0][1],'-1')
 const copy=l.history();copy.sessions[0].rows.length=0;assert.equal(l.history().sessions[0].rows.length,1)
 l.close()
 assert.equal(create(d,safe).history(true).sessions.length,4)
 assert.ok(l.clear());l.close();assert.deepEqual(fs.readdirSync(d),[])
})
test('empty identity, malformed input, menu and unencrypted platform never leave a balance file',t=>{
 const dir=temp(t),book=create(dir,opaque())
 book.observe(raw(1,''),5);book.observe(raw(19,''),10)
 assert.equal(book.current().rows[0][1],'18');assert.equal(book.history().sessions.length,0)
 for(const b of [NaN,null,'12.90','a',1e21])assert.equal(book.observe(raw(b),100),undefined)
 book.close()
 const x=create(dir,{isEncryptionAvailable:()=>false})
 x.observe(raw('194'),10);x.observe(raw('234'),12);x.close()
 assert.equal(x.history(true).state,'unavailable');assert.equal(fs.readdirSync(dir).length,0)
 const y=ledger();y.observe(raw(1),200);y.observe({...raw(2),game:{state:'GAME_STATE_MENU'}},210)
 assert.equal(y.current(),undefined)
})
test('unreadable vault is never overwritten, history and entry counts bounded',t=>{
 const d=temp(t),file=path.join(d,'auec-history.bin'),safe=opaque()
 fs.writeFileSync(file,'broken')
 const book=create(d,safe);assert.equal(book.history(true).state,'unreadable')
 book.observe(raw('806'),300);book.close();assert.equal(fs.readFileSync(file,'utf8'),'broken')
 assert.ok(book.clear())
 for(let j=1;j<=33;j++)for(let k=0;k<103;k++)book.observe(raw(k),j*10000+k)
 book.close()
 const h=create(d,safe).history(true)
 assert.equal(h.sessions.length,10)
 assert.equal(h.sessions[0].rows.length,102)
 assert.equal(h.sessions[0].rows.at(-1)[2],'1')
 assert.equal(h.sessions.flatMap(s=>s.rows).length,1000)
 assert.equal(h.sessions.at(-1).cut,true)
})
const S=require('../app/src/renderer/v5/statement.js')
test('long active flight is bounded in telemetry and available in full only on demand',t=>{
 const dir=temp(t),secret=opaque(),book=create(dir,secret)
 for(let i=0;i<=1350;i++)book.observe(raw(String(BigInt(i)+9007199254740994n),'Pilot-A'),i*25)
 assert.equal(book.current().rows.length,100)
 assert.equal(book.current().rowCount,1000)
 assert.equal(book.history().active.rows.length,1000)
 assert.equal(book.history().active.rows.at(-1)[0],351*25)
 assert(!JSON.stringify(book.history()).includes('Pilot-A'))
 book.observe(raw('42','Pilot-B'),50000)
 book.observe(raw('45','Pilot-B'),51000)
 assert.equal(book.history().sessions.length,0)
 book.close()
 const two=create(dir,secret)
 assert.equal(two.history(true).sessions[0].rows[0][1],'3')
 for(let i=0;i<120;i++){
  two.observe(raw(10,'Pilot-A'),90000+i*5000)
  two.observe(raw(12,'Pilot-A'),90100+i*5000)
 }
 const seen=two.history(true).sessions
 assert.equal(seen.length,121)
 assert.equal(seen.flatMap(s=>s.rows).length,1000)
 assert.equal(S.select(seen).net,1120n)
 two.close()
})
test('local midnight, rolling days, end minute, gap and explicit invalid range',()=>{
 const now=new Date(2026,10,20,14,16,12,50).getTime(),day=86400000
 const ss=[{start:now-day+1,at:now,total:'999333',rows:[[now,'25','999333'],[now-2200,'-6','999308'],[now-day+3,'-7','999314']]},{start:now-day*8,at:now-day,total:'777777',rows:[1,2,3,7,8].map(v=>[now-day*v,String(v),'777777'])}]
 const view=(key,from,to)=>S.select(ss,{key,from,to,now})
 const actual=['today','1','2','3','7','all'].map(k=>view(k).rows.length)
 assert.deepEqual(actual,[2,4,5,6,7,8])
 assert.equal(view('1').net,13n)
 assert.equal(view('all').net,33n)
 const t=S.input(now)
 assert.equal(view('custom',t,t).net,19n)
 assert.equal(view('custom',t,S.input(now-day)),null)
 assert.equal(view('custom','2026-02-30T00:01',t),null)
 assert.equal(view('custom','',t),null)
 for(const en of [true,false]){
  const full=S.exportText(view('all'),true,false,en),brief=S.exportText(view('all'),false,false,en)
  assert.match(full,/\+33 aUEC/)
  assert.equal(full.split('\n').length-brief.split('\n').length,8)
  assert(!full.includes('999,333')&&!brief.includes('777,777'))
  assert(full.indexOf(S.stamp(now-day*8)+'    +8')<full.indexOf(S.stamp(now)+'    +25'))
 }
 assert.equal(S.exportText(view('custom','2010-01-01T01:02','2010-01-01T10:00'),false,false),'')
})
