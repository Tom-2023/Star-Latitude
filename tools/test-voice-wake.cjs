'use strict'
// No devices or app launch. The Windows fixture also feeds locally synthesized
// speech through the in-memory PCM path when both Mandarin packs are present.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process')
const {createRequire}=require('node:module')
const {EventEmitter}=require('node:events')
const {PassThrough}=require('node:stream')
const voice=path.resolve(__dirname,'../star-big-title-0.3.0/src')
const grammar=require(path.join(voice,'voice-commands.cjs'))
const {build,resolve,isIntent,norm}=require(path.join(voice,'voice-library.cjs'))
const {winRTWords}=require(path.join(voice,'voice-engine.cjs'))
const {device,active}=require('./test-voice-input.cjs')
const cases={
 zh:{
  calls:['伊森','依森','Eason','Eson','你好伊森','在吗伊森','嘿伊森','伊森，在吗？','嘿依森','Hey Eason','Hey Eson'],
  greetings:['你好','在吗','你在吗','嘿','hey','hello','are you there','嗨','哈喽','你叫什么名字','天气怎么样'],
  gear:'放下起落架',polite:'请',map:'打开地图',extra:'查看货物网格',cancel:'取消'
 },
 en:{
  calls:['Eason','Eson','Hey Eason','hey Eson','Hello Eason','Are you there Eson','Eason, are you there?'],
  greetings:['hey','hello','are you there','hi','嘿','你好','在吗'],
  gear:'gear down',polite:'please ',map:'open map',extra:'open quantum map',cancel:'cancel'
 }
}
const wait=()=>new Promise(done=>setImmediate(done))
for(const [lang,c] of Object.entries(cases)){
 test(lang+' | passive, one-shot, already awake and cancel',async()=>{
  const d=device()
  try{
   await d.service.run('apply',{...active,lang})
   await d.indicate('ready')
   const send=async text=>{
    const row=resolve(text,lang)
    d.listeners.at(-1).emit(row?'match':'reject',row)
    await wait()
   }
   for(const hello of c.greetings)for(const suffix of ['',c.gear,c.polite+c.gear,c.map]){
    const text=hello+' '+suffix
    assert.equal(resolve(text,lang),undefined,text)
    await send(text)
    await send(c.gear)
    assert.equal(d.service.summary().phase,'standby',text)
    assert.equal(d.logs.length,0,text)
   }
   for(const name of c.calls){
    assert.equal(resolve(name,lang)?.id,'wake',name)
    await send(name)
    assert.equal(d.service.summary().phase,'listening',name)
    await send(c.cancel)
    d.advance(2300)
    assert.equal(d.service.summary().phase,'standby')
    for(const command of [c.gear,c.polite+c.gear,c.map,c.extra]){
     const text=name+', '+command
     const row=resolve(text,lang)
     assert.equal(row?.id,resolve(command,lang)?.id,text)
     assert.equal(row?.prompt,true,text)
     assert.ok(isIntent(row,lang),text)
    }
   }
   await send(c.calls[0]);await send(c.gear)
   assert.equal(d.logs.length,1)
   d.advance(3000)
   await send((lang==='zh'?'在吗伊森':'Hey Eson')+' '+c.polite+c.gear)
   assert.equal(d.logs.length,2)
   assert.ok(d.logs.every(log=>log[0]==='gear'))
  }finally{d.service.close()}
 })
 test(lang+' | WinRT direct commands, named view dispatch and bounded one-shots',async t=>{
  const lib=build(lang)
  const words=winRTWords(lang,true,lib)
  const byName=new Map(words.map((row,i)=>[norm(row.text),i]))
  assert.equal(byName.size,words.length)
  assert.ok(words.length<=16384)
  for(const row of lib.items)assert.ok(byName.has(norm(row.text)),row.text)
  for(const row of words){
   assert.ok(row.text.length<=88)
   if(row.id==='wake'||row.prompt)assert.match(norm(row.text),/伊森|依森|eason|eson/u)
   if(!row.prompt)continue
   const decoded=resolve(row.text,lang)
   assert.equal(decoded?.id,row.id,row.text)
   assert.equal(decoded.value,row.value)
   assert.equal(decoded.prompt,true)
   assert.ok(isIntent(decoded,lang))
  }
  assert.ok(!winRTWords(lang,false,lib).some(row=>row.prompt))
  for(const hello of c.greetings)for(const suffix of ['',c.gear,c.map])assert.ok(!byName.has(norm(hello+suffix)))
  const filename=path.join(voice,'voice-engine.cjs'),req=createRequire(filename)
  const child=Object.assign(new EventEmitter(),{stdin:new PassThrough(),stdout:new PassThrough(),exitCode:0})
  const fake={spawn(){return child}}
  const mod={exports:{}}
  new Function('module','require','__dirname',fs.readFileSync(filename,'utf8'))(mod,k=>k==='node:child_process'?fake:req(k),voice)
  const events=[]
  const run=mod.exports.windowsEngine(false).listen({lang,locale:'test',continuous:true,emit:(...args)=>events.push(args)})
  try{
   assert.equal(child.stdin.read().toString(),grammar.encode(words))
   child.stdout.write('READY\n')
   for(const call of lang==='zh'?['伊森','嘿伊森','在吗伊森','你好伊森','Hey Eson']:c.calls){
    for(const command of [c.gear,c.polite+c.gear,c.map,c.extra]){
     const text=call+' '+command,index=byName.get(norm(text))
     assert.ok(Number.isInteger(index),text)
     child.stdout.write('MATCH '+index+'\n')
     await wait()
     const [event,row]=events.at(-1)
     assert.equal(event,'match',text)
     assert.equal(row.id,resolve(command,lang).id,text)
     assert.equal(row.prompt,true,text)
     assert.ok(isIntent(row,lang),text)
    }
   }
   t.diagnostic('grammar '+words.length+', direct '+lib.items.length+', prompted '+words.filter(x=>x.prompt).length)
  }finally{run.close()}
 })
}
test('Windows local matcher | compile source, no device access',async t=>{
 if(process.platform!=='win32')return t.skip('Windows build host only')
 const compiler=path.join(process.env.SystemRoot,'Microsoft.NET/Framework64/v4.0.30319/csc.exe')
 const speech=path.resolve(path.dirname(compiler),'../../assembly/GAC_MSIL/System.Speech/v4.0_4.0.0.0__31bf3856ad364e35/System.Speech.dll')
 const kits=path.join(process.env['ProgramFiles(x86)']||process.env.ProgramFiles,'Windows Kits/10/UnionMetadata')
 if(![compiler,speech,kits].every(f=>fs.existsSync(f)))return t.skip('Windows SDK required')
 const winmd=fs.readdirSync(kits).map(k=>path.join(kits,k,'Windows.winmd')).find(f=>fs.existsSync(f))
 if(!winmd)return t.skip('Windows SDK metadata required')
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'sl-wake-'))
 const src=path.join(dir,'WakeCheck.cs'),exe=path.join(dir,'WakeCheck.exe')
 t.after(()=>{for(const f of [src,exe])fs.rmSync(f,{force:true});fs.rmdirSync(dir)})
 fs.writeFileSync(src,[
 'using System; using System.Collections.Generic; using System.Text;',
 'using System.Linq; using System.IO; using System.Speech.AudioFormat; using System.Speech.Synthesis;',
 'class WakeCheck { static void Main(string[] args) {',
 ' Console.InputEncoding = new UTF8Encoding(false); Console.OutputEncoding = new UTF8Encoding(false);',
 ' var phrases=new List<string>(); var ids=new Dictionary<string,int>(); string s;',
 ' if(args[0]=="samples"){',
 '  if(!Inputs.Languages().Contains("zh-CN")){Console.WriteLine("SKIP zh-CN recognizer unavailable");return;}',
 '  using(var tts=new SpeechSynthesizer()){',
 '   var voice=tts.GetInstalledVoices().FirstOrDefault(v=>v.Enabled && v.VoiceInfo.Culture.Name=="zh-CN");',
 '   if(voice==null){Console.WriteLine("SKIP zh-CN synthesis unavailable");return;}',
 '   tts.SelectVoice(voice.VoiceInfo.Name);tts.Rate=0;tts.Volume=82;',
 '   var fmt=new SpeechAudioFormatInfo(16000,AudioBitsPerSample.Sixteen,AudioChannel.Mono);',
 '   while((s=Console.ReadLine())!=null)using(var pcm=new MemoryStream()){',
 '    tts.SetOutputToAudioStream(pcm,fmt);tts.Speak(s);tts.SetOutputToNull();',
 '    Console.WriteLine(Convert.ToBase64String(pcm.ToArray()));',
 '   }',
 '  }return;',
 ' }',
 ' while((s=Console.ReadLine())!=null && s!=".") {ids.Add(VoiceInput.Canon(s),phrases.Count);phrases.Add(s);}',
 ' if(args[0]=="pcm"){Environment.ExitCode=Inputs.Local("zh-CN","phone",phrases,ids,false);return;}',
 ' var wakes=Inputs.WakePhrases(phrases); var fillers=Inputs.Courtesy(args[0]=="zh");',
 ' Console.WriteLine(wakes.Length);',
 ' while((s=Console.ReadLine())!=null)Console.WriteLine(Inputs.MatchLocal(s,ids,wakes,fillers));',
 '}}'
 ].join('\n'))
 const opt={encoding:'utf8',windowsHide:true,timeout:20000,env:{...process.env,TEMP:dir,TMP:dir}}
 const run=cp.spawnSync(compiler,['/nologo','/target:exe','/platform:x64','/optimize+','/codepage:65001','/main:WakeCheck',
  '/r:System.Runtime.dll','/r:System.Runtime.WindowsRuntime.dll','/r:System.Runtime.InteropServices.WindowsRuntime.dll',
  '/r:'+winmd,'/r:'+speech,'/out:'+exe,path.resolve(voice,'../build/VoiceInput.cs'),path.resolve(voice,'../build/AudioSource.cs'),src],opt)
 assert.equal(run.status,0,run.stdout||run.stderr)
 for(const [lang,c] of Object.entries(cases)){
  const lib=build(lang),wakes=lib.items.filter(row=>row.id==='wake')
  const checks=[...c.greetings,...wakes.map(x=>x.text)].flatMap(call=>['',c.gear,c.polite+c.gear,c.map,c.extra].map(cmd=>call+', '+cmd))
  checks.push(c.gear,c.map,c.cancel,c.polite+c.gear)
  const r=cp.spawnSync(exe,[lang],{...opt,input:grammar.encode(lib.items)+checks.join('\n')+'\n'})
  assert.equal(r.status,0,r.stderr)
  const [n,...output]=r.stdout.trim().split(/\r?\n/)
  assert.equal(Number(n),wakes.length)
  assert.equal(output.length,checks.length)
  checks.forEach((text,i)=>{
   const agreed=resolve(text,lang)
   const expected=agreed?'MATCH '+lib.items.indexOf(lib.byName.get(norm(agreed.text)))+(agreed.prompt?' P':''):'REJECT'
   assert.equal(output[i],expected,text)
  })
  t.diagnostic(lang+' addressed calls '+n+', checks '+checks.length)
 }
 await t.test('Mandarin PCM | standalone name, one-shot and plain command',async t=>{
  const wake=['wake',undefined,false]
  const samples=[
   ['你好伊森',wake],['伊森',wake],['伊森在吗',wake],
   ['伊森声音设置',['desk.page','alerts',true]],['安卓',['desk.learn','android',false]],
   ['伊森',wake],['你好',null],['在吗',null],['嘿',null],
   ['你叫什么名字',null],['天气怎么样',null]
  ]
  const synth=cp.spawnSync(exe,['samples'],{...opt,input:samples.map(x=>x[0]).join('\n')+'\n',maxBuffer:2*1024*1024})
  assert.equal(synth.status,0,synth.stderr)
  if(synth.stdout.startsWith('SKIP '))return t.skip(synth.stdout.trim().slice(5))
  const audio=synth.stdout.trim().split(/\r?\n/).map(line=>Buffer.from(line,'base64'))
  assert.equal(audio.length,samples.length)
  // Match the production PCM transport. WinRT trims the list to reserve space
  // for addressed commands, which changes SAPI’s competing phrase paths.
  const library=build('zh',true),words=library.pcmItems||library.items
  const proc=cp.spawn(exe,['pcm'],{windowsHide:true,stdio:['pipe','pipe','inherit']})
  const closed=new Promise(resolve=>proc.once('close',resolve))
  const events=[]
  proc.stdin.on('error',e=>events.push(e.message))
  proc.on('error',e=>events.push(e.message))
  require('node:readline').createInterface({input:proc.stdout}).on('line',line=>events.push(line))
  const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  try{
   proc.stdin.write(grammar.encode(words))
   for(let i=0;i<240&&!events.length&&proc.exitCode===null;i++)await pause(50)
   assert.equal(events.shift(),'READY','PCM recognizer failed to start')
   for(const [i,pcm] of audio.entries()){
    assert.ok(pcm.length>4000)
    // 40 ms per 16 kHz mono frame. Bound the decoder queue and allow the
    // recognizer to finish each utterance before the next one starts.
    const frame=Buffer.alloc(1280)
    for(let at=-7*frame.length;at<pcm.length+43*frame.length;at+=frame.length){
     frame.fill(0)
     if(at>=0&&at<pcm.length)pcm.copy(frame,0,at,at+frame.length)
     proc.stdin.write(frame.toString('base64')+'\n')
     await pause(20)
    }
    const [say,wanted]=samples[i],received=events.splice(0)
    const hits=received.filter(line=>line!=='REJECT').map(line=>{
     const match=/^MATCH (\d+)( P)?$/.exec(line)
     assert.ok(match&&words[+match[1]],say+' '+line)
     const hit=words[+match[1]]
     return [hit.id,hit.value,!!match[2]]
    })
    // On standby, an unaddressed command cannot act. Casual speech must
    // neither wake the assistant nor count as an addressed request.
    if(!wanted){
     assert.ok(hits.every(([id,,prefix])=>id!=='wake'&&!prefix),say+' '+JSON.stringify(hits))
     continue
    }
    // 伊森 and 依森 can trade places acoustically. Both must mean a standalone
    // wake, never an addressed command or a shifted entry in the full list.
    assert.deepEqual(hits,[wanted],say+' '+JSON.stringify(received))
   }
  }finally{
   proc.stdin.end()
   const timer=setTimeout(()=>proc.kill(),4000)
   try{assert.equal(await closed,0)}finally{clearTimeout(timer)}
  }
 })
})
