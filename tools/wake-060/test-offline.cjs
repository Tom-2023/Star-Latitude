'use strict'
// No device access. Compile to an isolated directory and exercise only the
// check-input protocol, with optional SAPI synthesis fed to '--input ... phone'.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {spawn,spawnSync}=require('node:child_process')
const {test}=require('node:test'),assert=require('node:assert/strict')
const {createInterface}=require('node:readline')
const root=path.resolve(__dirname,'../..','star-big-title-0.3.0')
const {build}=require(path.join(root,'src/voice-library.cjs'))
const {encode}=require(path.join(root,'src/voice-commands.cjs'))
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const files=['onnxruntime.dll','sherpa-onnx-c-api.dll','tokens.txt',
 'encoder-epoch-13-avg-2-chunk-8-left-64.int8.onnx',
 'decoder-epoch-13-avg-2-chunk-8-left-64.onnx',
 'joiner-epoch-13-avg-2-chunk-8-left-64.int8.onnx']
test('optional name spotter | verified assets or unchanged SAPI fallback',async t=>{
 if(process.platform!=='win32'||process.arch!=='x64')return t.skip('Windows x64 only')
 const base=path.join(process.env.SystemRoot,'Microsoft.NET/Framework64/v4.0.30319')
 const compiler=path.join(base,'csc.exe')
 const speech=path.resolve(base,'../../assembly/GAC_MSIL/System.Speech/v4.0_4.0.0.0__31bf3856ad364e35/System.Speech.dll')
 const kits=path.join(process.env['ProgramFiles(x86)']||process.env.ProgramFiles,'Windows Kits/10/UnionMetadata')
 if(![compiler,speech,kits].every(p=>fs.existsSync(p)))return t.skip('Windows SDK required')
 const winmd=fs.readdirSync(kits).map(k=>path.join(kits,k,'Windows.winmd')).find(p=>fs.existsSync(p))
 if(!winmd)return t.skip('Windows metadata required')
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sl-唤醒-'))
 const exe=path.join(dir,'Spotter.exe'),dest=path.join(dir,'wake-kws')
 t.after(()=>{
  for(const file of files){const f=path.join(dest,file);if(fs.existsSync(f))fs.unlinkSync(f)}
  if(fs.existsSync(dest))fs.rmdirSync(dest)
  if(fs.existsSync(exe))fs.unlinkSync(exe)
  fs.rmdirSync(dir)
 })
 const opt={encoding:'utf8',windowsHide:true,cwd:dir,timeout:30000,env:{...process.env,TEMP:dir,TMP:dir}}
 const run=(bin,args,input='')=>{
  const res=spawnSync(bin,args,{...opt,input})
  assert.equal(res.status,0,res.error?.message||res.stdout||res.stderr)
  return res.stdout.trim()
 }
 run(compiler,['/nologo','/define:SL_KWS;SL_KWS_ISOLATED','/target:exe','/platform:x64','/optimize+','/codepage:65001',
  '/r:System.Runtime.dll','/r:System.Runtime.WindowsRuntime.dll','/r:System.Runtime.InteropServices.WindowsRuntime.dll',
  '/r:'+winmd,'/r:'+speech,'/out:'+exe,...['VoiceInput.cs','AudioSource.cs','WakeKws.cs'].map(f=>path.join(root,'build',f))])
 const locales=run(exe,['--probe'])
 if(!/^PCM zh-CN$/m.test(locales))return t.skip('Chinese SAPI recognition unavailable')
 const library=build('zh',true),words=library.pcmItems||library.items
 const check=(enhanced=true)=>run(exe,['--check-input','zh-CN','phone',...(enhanced?['--kws']:[])],encode(words)).split(/\r?\n/)
 const count='LIST '+words.length
 assert.deepEqual(check(false),[count])
 assert.deepEqual(check(),['KWS unavailable',count])
 const source=process.env.SL_WAKE_DIR
 if(!source){t.diagnostic('Absent-model fallback passed. Set SL_WAKE_DIR to a verified wake-kws folder for optional tests.');return}
 fs.mkdirSync(dest)
 for(const name of files)fs.copyFileSync(path.resolve(source,name),path.join(dest,name),fs.constants.COPYFILE_EXCL)
 const tokens=path.join(dest,'tokens.txt')
 fs.appendFileSync(tokens,'# integrity check\n')
 assert.deepEqual(check(),['KWS unavailable',count])
 fs.copyFileSync(path.resolve(source,'tokens.txt'),tokens)
 assert.deepEqual(check(),['KWS ready',count])
 // Even when all six byte hashes are correct, the helper must refuse
 // extra content and aliases in the directory from which it loads DLLs.
 const foreign=path.join(dest,'extra.txt'),alias=path.join(dir,'linked-tokens.txt')
 fs.writeFileSync(foreign,'unlisted',{flag:'wx'})
 try{assert.deepEqual(check(),['KWS unavailable',count])}finally{fs.unlinkSync(foreign)}
 fs.linkSync(tokens,alias)
 try{assert.deepEqual(check(),['KWS unavailable',count])}finally{fs.unlinkSync(alias)}
 assert.deepEqual(check(),['KWS ready',count])
 assert.deepEqual(check(false),[count])
 if(!process.env.SL_WAKE_PCM)return
 if(!/^SPEAKER zh-CN /m.test(run(exe,['--radio-voices'])))return t.skip('Chinese system voice unavailable')
 const tests=[
  ['你好伊森','wake'],['伊森','wake'],['伊森在吗','wake'],['在吗',null],['你好',null],['嘿',null],
  ['你叫什么名字',null],['天气怎么样',null],['安卓','android']
 ]
 const sample=text=>{
  const reply=run(exe,['--radio-render'],'zh\t\t'+Buffer.from(text).toString('base64')+'\n')
  assert.match(reply,/^SAMPLE /)
  return Buffer.from(reply.slice(7),'base64')
 }
 const checkPCM=async(words,tests)=>{
 const audio=tests.map(([say])=>sample(say))
 const child=spawn(exe,['--input','zh-CN','phone','--kws'],{cwd:dir,windowsHide:true,stdio:['pipe','pipe','inherit']})
 const close=new Promise(resolve=>child.once('close',resolve)),events=[]
 child.stdin.on('error',e=>events.push(e.message))
 createInterface({input:child.stdout}).on('line',line=>events.push(line))
 try{
  child.stdin.write(encode(words))
  for(let k=0;k<360&&!events.includes('READY')&&child.exitCode===null;k++)await pause(50)
  assert.deepEqual(events.splice(0),['KWS ready','READY'])
  const frame=Buffer.alloc(1280)
  for(const [i,pcm]of audio.entries()){
   for(let j=-7*frame.length;j<pcm.length+43*frame.length;j+=frame.length){
    frame.fill(0)
    if(j>=0&&j<pcm.length)pcm.copy(frame,0,j,j+frame.length)
    child.stdin.write(frame.toString('base64')+'\n')
    await pause(20)
   }
   const [say,target,prompt=false]=tests[i]
   const matches=events.splice(0).filter(e=>e!=='REJECT').map(e=>{
    const hit=/^MATCH (\d+)( P)?$/.exec(e)
    assert.ok(hit&&words[+hit[1]],say+' '+e)
    return {...words[+hit[1]],prompt:!!hit[2]}
   })
   if(target==='blocked')assert.ok(matches.every(m=>m.id!=='gear.down'&&m.id!=='gear.up'&&m.id!=='gear.toggle'&&!m.prompt),say+' '+JSON.stringify(matches))
   else if(!target)assert.ok(matches.every(m=>m.id!=='wake'&&!m.prompt&&m.value!=='jump-summary'),say)
   else{
    assert.equal(matches.length,1,say)
    assert.equal(matches[0].prompt,prompt,say)
    if(typeof target==='object')assert.deepEqual([matches[0].id,matches[0].value],[target.id,target.value],say)
    else assert.equal(target==='wake'||target.startsWith('gear.')?matches[0].id:matches[0].value,target,say)
   }
  }
 }finally{
  child.stdin.end()
  const timer=setTimeout(()=>child.kill(),4000)
  try{assert.equal(await close,0)}finally{clearTimeout(timer)}
 }
 }
 if(process.env.SL_WAKE_ACTIONS){
  for(const text of ['所有记录','航程回顾','切换皮肤','声音设置','如何连接苹果手机','近三天','打开设置','概览','报告概览']){
   const command=words.find(item=>item.text===text)
   assert.ok(command,text)
   tests.push([text,command],['伊森'+text,command,true])
  }
 }
 await checkPCM(words,tests)
 if(!process.env.SL_WAKE_ACTIONS)return
 const game=build('zh',false),gear=[]
 for(const [i,text]of ['打开起落架','收起起落架','起落架放下','起落架升起','帮我打开起落架','帮我收起起落架','起落架打开','起落架收起起落架'].entries()){
  const id=i%2?'gear.up':'gear.down'
  gear.push([text,id],['伊森'+text,id,true])
 }
 for(const text of ['不要打开起落架','别收起起落架','不要帮我打开起落架','伊森请不要打开起落架',
  '起落架放下了吗','起落架收起起落架了吗','打开起落架还是收起起落架','收起起落架再打开起落架','伊森打开起落架然后收起起落架','朋友说打开起落架']){
  gear.push([text,'blocked'])
 }
 await checkPCM(game.pcmItems||game.items,gear)
})
