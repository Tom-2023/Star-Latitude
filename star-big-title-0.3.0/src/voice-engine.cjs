'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {execFile,spawn}=require('node:child_process')
const {encode,phrases}=require('./voice-commands.cjs')
const errors=new Set(['device','permission','runtime','language','grammar','stopped'])
function parseLanguages(text){
 const result={}
 for(const line of text.split(/\r?\n/)){
  const tag=/^LANG ((?:zh|en)-[a-zA-Z-]{2,15})$/.exec(line)?.[1]
  if(!tag)continue
  if(/^zh-(?:Hans(?:-CN)?|CN)$/i.test(tag))result.zh=tag
  if(/^en-/i.test(tag)&&(!result.en||tag==='en-US'))result.en=tag
 }
 return result
}
const validInput=v=>v==='default'||v==='phone'||typeof v==='string'&&/^[0-9a-f]{64}$/.test(v)
function winRTWords(lang,continuous,library){
 // WinRT accepts only a bounded flat list. Keep all direct commands for
 // the active window, then add named one-shots without displacing them.
 const rows=phrases(lang,continuous),norm=require('./voice-library.cjs').norm
 const seen=new Set(rows.map(x=>norm(x.text)))
 const add=row=>{
  if(rows.length>=16384||row.text.length>88)return
  const word=norm(row.text)
  if(word&&!seen.has(word)){rows.push(row);seen.add(word)}
 }
 for(const row of library.items)add(row)
 if(continuous){
  const zh=lang==='zh',join=zh?'':' '
  const commands=library.items.filter(x=>!['wake','cancel'].includes(x.id))
  const calls=library.items.filter(x=>x.id==='wake').map(x=>x.text)
  const common=zh?['伊森','依森','你好伊森','在吗伊森','嘿伊森','Eason','Eson','hey Eason','hey Eson']:calls
  const prompt=(prefix,row)=>add({...row,text:prefix+join+row.text,prompt:true})
  const covered=new Set()
  for(const row of commands){
   if(row.value!=null)continue
   const first=!covered.has(row.id)
   covered.add(row.id)
   if(!first&&zh&&!['map.open','cargo.open'].includes(row.id))continue
   for(const lead of common){
    prompt(lead,row)
    if(first)prompt(lead+join+(zh?'请':'please'),row)
   }
  }
  for(const row of commands){
   if(rows.length>=16384)break
   prompt(zh?'伊森':'Eason',row)
  }
 }
 return rows
}
function windowsEngine(packaged){
 let pcm={}
 function selected(input,lang){return validInput(input)&&!!pcm[lang]}
 function inspect(){return {...pcm}}
 function binary(){
  const dir=packaged?process.resourcesPath:path.resolve(__dirname,'../build/generated')
  const runner=path.join(dir,'StarLatitude.Voice.exe')
  if(packaged){
   const hash=crypto.createHash('sha256').update(fs.readFileSync(runner)).digest('hex')
   if(require('../build/generated/runner.json').voiceSha256!==hash)throw new Error('helper')
  }
  return runner
 }
 async function probe(){
  const exe=binary()
  return new Promise((resolve,reject)=>{
   execFile(exe,['--probe'],{encoding:'utf8',timeout:6000,windowsHide:true,maxBuffer:8192},(err,data)=>{
    if(err)reject(new Error('runtime'))
    else{
     pcm=parseLanguages(data.replace(/^LANG .*$/gm,'').replace(/^PCM /gm,'LANG '))
     resolve({...parseLanguages(data),...pcm})
    }
   })
  })
 }
 function listen({lang,locale,continuous,input='default',emit}){
  const use=selected(input,lang)
  const library=require('./voice-library.cjs').build(lang)
  const words=use?library.items:winRTWords(lang,continuous,library)
  if(!use&&input!=='default')throw new Error('language')
  const proc=spawn(binary(),use?['--input',pcm[lang],input]:['--listen',locale],{stdio:['pipe','pipe','ignore'],windowsHide:true})
  let closed=false,buffer='',ready=false
  function close(){
   if(closed)return
   closed=true
   try{proc.stdin.end()}catch{}
   if(proc.exitCode===null)setTimeout(()=>{if(proc.exitCode===null)proc.kill()},950).unref()
  }
  function error(why){
   if(closed)return
   close()
   emit('error',errors.has(why)?why:'runtime')
  }
  function message(line){
   if(closed)return
   if(line==='READY'&&!ready){ready=true;emit('ready');return}
   if(line==='TIMEOUT'){close();emit('timeout');return}
   if(line==='REJECT'&&ready){emit('reject');return}
   if(line.startsWith('ERROR ')){error(line.slice(6));return}
   const match=/^MATCH (\d{1,5})( P)?$/.exec(line),i=match?.[1]
   if(ready&&i&&words[i]){
    const w=words[i]
    if(match[2]&&(!use||!continuous||w.id==='wake'||w.id==='cancel')){emit('reject');return}
    if(!use&&w.prompt){
     // View lookups require the original command text, not its wake prefix.
     const row=require('./voice-library.cjs').resolve(w.text,lang)
     if(!continuous||!row?.prompt||row.id!==w.id||row.value!==w.value){emit('reject');return}
     emit('match',row);return
    }
    emit('match',match[2]?{...w,prompt:true}:w);return
   }
   error('runtime')
  }
  proc.stdout.setEncoding('utf8')
  proc.stdout.on('data',chunk=>{
   if(closed)return
   buffer+=chunk
   if(buffer.length>2048)return error('runtime')
   const rows=buffer.split(/\r?\n/)
   buffer=rows.pop()
   for(const line of rows)message(line)
  })
  proc.once('error',()=>error('runtime'))
  proc.once('close',()=>error('stopped'))
  proc.stdout.on('error',()=>error('runtime'))
  proc.stdin.on('error',()=>error('runtime'))
  proc.stdin.write(encode(words),'utf8')
  function feed(chunk){
   if(!ready||closed||input!=='phone'||!Buffer.isBuffer(chunk)||chunk.length!==1280)return false
   if(proc.stdin.writableLength>10240){error('device');return false}
   proc.stdin.write(chunk.toString('base64')+'\n','ascii')
   return true
  }
  return {close,feed}
 }
 function devices(){
  return new Promise((resolve,reject)=>{
   execFile(binary(),['--devices'],{encoding:'utf8',timeout:6000,windowsHide:true,maxBuffer:256*1024},(err,data)=>{
    if(err){reject(new Error('device'));return}
    const byId=new Map()
    for(const line of data.split(/\r?\n/)){
     const fields=/^DEVICE ([a-f0-9]{64}) ([01]) ([\w+/=]{1,3072})$/.exec(line)
     if(!fields)continue
     const id=fields[1],name=Buffer.from(fields[3],'base64').toString('utf8').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,240)
     if(name)byId.set(id,{id,name,default:fields[2]==='1'})
    }
    resolve([...byId.values()].sort((a,b)=>Number(b.default)-Number(a.default)||a.name.localeCompare(b.name)))
   })
  })
 }
 // Dedicated process deliberately has no grammar or command channel.
 function meter(input,emit){
  if(!validInput(input)||input==='phone')throw Error('device')
  const p=spawn(binary(),['--meter',input],{stdio:['pipe','pipe','ignore'],windowsHide:true})
  let text='',closed=false
  function close(){
   if(closed)return
   closed=true
   p.stdin.end()
   if(p.exitCode===null)setTimeout(()=>{if(p.exitCode===null)p.kill()},780).unref()
  }
  function end(reason){
   if(closed)return
   close();emit('end',reason)
  }
  p.stdout.setEncoding('utf8')
  p.stdout.on('data',chunk=>{
   if(closed)return
   text+=chunk
   if(text.length>4096){end('runtime');return}
   const lines=text.split(/\r?\n/)
   text=lines.pop()
   for(const line of lines){
    if(closed)return
    if(line==='READY')continue
    const v=/^LEVEL ([0-9]{1,5})$/.exec(line)
    if(v&&Number(v[1])<=32768){emit('level',Number(v[1])/32768);continue}
    const reason=line.split(' ')[1]
    return end(errors.has(reason)?reason:'device')
   }
  })
  for(const stream of [p,p.stdin,p.stdout])stream.on('error',()=>end('device'))
  p.once('close',code=>end(code===0?'':'device'))
  return {close}
 }
 return {probe,listen,inspect,selected,devices,meter}
}
module.exports={windowsEngine,parseLanguages,validInput,winRTWords}
