'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {gameEvents,summary,issue,launches}=require('../src/report-data.cjs')
const {offThread}=require('../src/support.cjs')
const source=[
 '<2026-12-21T12:00:00.000Z> [Notice] <Join PU> sessionId=PrivateTokenDoNotInclude',
 '<2026-12-21T12:00:01.000Z> [Notice] <CContextEstablisherStepStart> Starting CET \'WaitClientPlayer\'',
 '<2026-12-21T12:00:01.900Z> [Notice] <ContextEstablisherTaskFinished> CET completed WaitClientPlayer',
 '<2026-12-21T12:00:02.000Z> [Notice] <Chat> secret person=unwanted',
 '<2026-12-21T12:00:02.000Z> [Warning] <Particle Emitter Rendered from multiple views!> [SPAM 512]',
 '<2026-12-21T12:00:05.000Z> [Notice] <SystemQuit> name=unwanted IP 172.16.0.7 cause=30016'
].join('\n')
test('launcher extraction permits only a local live or test installation',()=>{
 const real=String.raw`[main] Launching Star Citizen LIVE from (D:\\Example (test)\\StarCitizen\\LIVE).`
 assert.equal(launches(real).length,1)
 for(const invalid of [real.replace('D:',''),real.replace('D:','https:'),real.replace('LIVE).','PTU).'),real.replace('Example (test)','..')])assert.deepEqual(launches(invalid),[])
})
test('only numeric event facts and predetermined text make it into public draft',()=>{
 const game=gameEvents(source)
 assert.equal(game.counts['WaitClientPlayer-start'],1);assert.equal(game.counts['WaitClientPlayer-end'],1)
 assert.equal(game.counts['particle-view'],512);assert.ok(!JSON.stringify(game).includes('unwanted'))
 const draft=summary({report:{fromUTC:'2026-12-22T08:00:00Z'},activity:[{code:'secret'}],logs:[{event:'performance',role:'secret',clientFps:'secret',pingMs:12.3},{event:'action',key:'PrivateTokenDoNotInclude',reply:'OK'}]},game)
 const url=new URL(issue(draft));assert.equal(url.origin,'https://github.com')
 assert.equal(url.pathname,'/Tom-2023/Star-Latitude/issues/new')
 assert.equal(url.searchParams.get('body'),draft.body)
 assert.ok(!/secret|unwanted|PrivateToken|172\.16|2026-12-21/.test(draft.body))
 assert.ok(draft.body.includes('30016'));assert.ok(!draft.body.includes('12.3'));assert.doesNotMatch(draft.body,/seated|坐|FPS min|feed gap/)
})
test('report worker handles opt out, historical game sessions and current filtered panel events',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sl-report-'))
 t.after(()=>{for(const file of fs.readdirSync(dir))fs.unlinkSync(path.join(dir,file));fs.rmdirSync(dir)})
 const manual=path.join(dir,'Game.log')
 fs.writeFileSync(manual,source)
 fs.writeFileSync(path.join(dir,'flight-check.jsonl'),[{}, {event:'failure',utc:'2025-02-02T03:33:00.000Z'},{event:'door-check',utc:'2026-12-22T08:00:04.000Z',role:'PILOT',type:'changed',token:'secret',cash:'710'}].map(i=>JSON.stringify(i)).join('\n'))
 const job={manual,folder:dir,appData:dir,display:{w:100,h:110,dpr:2},start:Date.parse('2026-12-22T08:00:00Z'),now:Date.parse('2026-12-22T08:02:00Z'),activity:[{event:'startup'}],version:'0.4.3',zh:false}
 const first=await offThread(job);assert.equal(first.game,'excluded');assert.equal(first.events,1)
 const result=await offThread({...job,withGame:true})
 assert.equal(result.game,'ready');assert.ok(result.prior);assert.ok(!result.draft.body.includes('Doors 1/1'));assert.ok(Buffer.from(result.zip).includes('local-only.txt'));assert.ok(result.zip.length>550)
 assert.ok(!result.draft.body.includes('token'))
})
