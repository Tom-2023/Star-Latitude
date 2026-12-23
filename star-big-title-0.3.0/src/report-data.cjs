'use strict'
// Read known local game log locations only. Never copy a raw line into an
// archive, console, renderer or URL. Unknown event types are dropped.
const fs=require('node:fs'),path=require('node:path')
const {repo}=require('./update-feed.cjs')
const names=new Map([
 ['Join PU','join'],['Channel Connection Complete','channel-ready'],['Channel Disconnected','disconnected'],
 ['Channel Process Disconnection','disconnecting'],['SystemQuit','quit'],['PlayerJoined','player-joined'],
 ['Vehicle Control Flow','vehicle-control'],['SCEvtNotify_BuildingBlocksRequestOpenDoors','door-ui'],
 ['Particle Emitter Rendered from multiple views!','particle-view'],['CrySystem::Quit','quit'],
 ['Client Connected','connected'],['Game Started','started']
])
async function tail(full,limit){
 const meta=await fs.promises.lstat(full)
 if(!meta.isFile())throw Error('type')
 const file=await fs.promises.open(full,'r')
 try{
  const size=Math.min(meta.size,limit),start=meta.size-size
  const data=Buffer.alloc(size)
  const n=await file.read(data,0,size,start)
  const begin=start?data.indexOf(10)+1:0
  return {text:data.toString('utf8',begin,n.bytesRead),truncated:start>0}
 }finally{await file.close()}
}
function launches(body){
 const list=[]
 for(const m of body.matchAll(/Launching Star Citizen (LIVE|PTU|EPTU|HOTFIX|TECH-PREVIEW) from \(([A-Za-z]:[\\/][^\r\n<>?"|*]{1,600}?)\)(?:[,." ]|$)/gmi)){
  const clean=m[2].replace(/[\\/]+/g,'\\').replace(/\\$/,'')
  if(!/^[A-Za-z]:\\/.test(clean)||clean.slice(2).includes(':')||clean.split('\\').some(p=>p==='.'||p==='..'))continue
  if(!clean.toLowerCase().endsWith('\\starcitizen\\'+m[1].toLowerCase()))continue
  list.push(path.win32.join(clean,'Game.log'))
 }
 return [...new Set(list.reverse())]
}
async function locate(appData,env=process.env){
 const sources=new Set()
 // Look only at known local launch records and supported game channels.
 // A rotated launcher log may contain the last successful start after an update.
 for(const name of ['log.log','log.old.log'])try{
  const r=await tail(path.join(appData,'rsilauncher','logs',name),4*1024*1024)
  for(const full of launches(r.text).slice(0,20))sources.add(full)
 }catch{}
 if(env.ProgramFiles)for(const channel of ['LIVE','PTU','EPTU','HOTFIX','TECH-PREVIEW']){
  sources.add(path.join(env.ProgramFiles,'Roberts Space Industries','StarCitizen',channel,'Game.log'))
 }
 let best='',newest=-1
 for(const full of sources)try{
  const info=await fs.promises.lstat(full)
  if(info.isFile()&&info.mtimeMs>newest){best=full;newest=info.mtimeMs}
 }catch{}
 return best
}
function gameEvents(body,truncated=false){
 const counts={},rows=[]
 let start=null,end=null
 for(const s of body.split(/\r?\n/)){
  if(!s.startsWith('<')||s.length>65536)continue
  const head=/^<(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z)> \[[^\]\r\n]{1,18}\]\s*<([^>]{1,88})>/.exec(s)
  if(!head)continue
  const t=Date.parse(head[1])
  if(!Number.isFinite(t))continue
  if(start===null)start=t
  end=t
  const tag=head[2]
  let kind=names.get(tag)
  if(['CContextEstablisherStepStart','ContextEstablisherTaskFinished'].includes(tag)){
   const step=/\b(ModelWaitForViews|WaitClientPlayer|WaitForLocalPlayer)\b/.exec(s)?.[1]
   if(step)kind=step+(tag.endsWith('StepStart')?'-start':'-end')
  }
  if(!kind)continue
  const cause=/\bcause=(3\d{4})\b/i.exec(s)?.[1]
  const code=['disconnected','disconnecting','quit'].includes(kind)&&cause?Number(cause):undefined
  const times=Number(/\[SPAM (\d{1,6})\]/.exec(s)?.[1]||1)
  counts[kind]=(counts[kind]||0)+times
  const prior=rows.at(-1)
  const ms=Math.max(0,t-start)
  if(prior&&prior.event===kind&&prior.code===code&&Math.abs(ms-prior.lastMs)<1500){
   prior.count+=times;prior.lastMs=ms
  }else rows.push({event:kind,ms,lastMs:ms,count:times,code})
 }
 return {state:start==null?'unknown':'ready',durationSeconds:Math.max(0,Math.round((end-start)/1000)),truncated:truncated||rows.length>800,counts,rows:rows.slice(-800),startUTC:start===null?null:new Date(start).toISOString(),endUTC:end===null?null:new Date(end).toISOString()}
}
async function gameLog(appData,manual){
 let full=manual
 if(!full)full=await locate(appData)
 if(!full)return {state:'missing'}
 try{
  if(!/^Game(?:[ _-][^\\/]*)?\.log$/i.test(path.basename(full))||!path.isAbsolute(full))return {state:'missing'}
  const f=await tail(full,12*1024*1024)
  const info=await fs.promises.lstat(full)
  const channel=path.basename(path.dirname(full)).toUpperCase()
  return {...gameEvents(f.text,f.truncated),channel:/^(?:LIVE|PTU|EPTU|HOTFIX|TECH-PREVIEW)$/.test(channel)?channel:'',
   manual:!!manual,modifiedUTC:new Date(info.mtimeMs).toISOString()}
 }catch{return {state:'unavailable'}}
}
const count=(rows,k,v)=>rows.filter(x=>x[k]===v).length
function range(items,key,mode='max'){
 let out=null
 for(const row of items){
  const n=row[key]
  if(Number.isFinite(n)&&n>=0&&n<1e9)out=out===null?n:Math[mode](out,n)
 }
 return out==null?'—':String(Math.round(out*10)/10)
}
// Plain-text preview and GitHub use exactly the same allowlist and wording.
// Never insert any string supplied by the client, the game or a log line.
// The public draft contains application observations and opt-in log codes only.
// Session telemetry stays on the player's machine, including aggregate readings.
function summary(records,game,zh=true,local=false){
 const {report,logs,activity}=records
 const version=require('./update-notes.json').version
 const t=(a,b)=>zh?a:b
 const perf=logs.filter(i=>i.event==='performance')
 const doors=logs.filter(i=>i.event==='door-check')
 const power=logs.filter(i=>i.event==='power-check')
 const attempts=logs.filter(i=>i.event==='action')
 const errors=activity.filter(i=>['ui-error','render-crash','process-error','panel-start-error','save-error'].includes(i.event))
 const c=game?.counts
 const when=game?.endUTC&&Date.parse(game.endUTC)<Date.parse(report.fromUTC)?t('先于星纬启动','prior run'):t('最近游戏记录','latest game log')
 const num=n=>Number.isSafeInteger(n)&&n>=0?n:0
 const gameText=game?.state!=='ready'?t('未包含可识别事件','no recognized events'):[
  when+(game.truncated?t('（节选）',' (partial)'):''),
  'Join '+num(c.join)+' · WaitClientPlayer '+num(c['WaitClientPlayer-start'])+'/'+num(c['WaitClientPlayer-end']),
  'ModelWaitForViews '+num(c['ModelWaitForViews-start'])+'/'+num(c['ModelWaitForViews-end']),
  t('断开和退出代码 ','Disconnect/quit codes ')+([...new Set(game.rows.filter(e=>/^(disconnected|disconnecting|quit)$/.test(e.event)&&Number.isInteger(e.code)&&e.code>=30000&&e.code<=39999).map(e=>e.code))].slice(-5).join(', ')||'—')
 ].join('\n')
 const diff=group=>count(group,'type','changed')+'/'+group.length
 const text=[
  t('发生了什么、如何复现（请补充）','What happened and how can we reproduce it?'),
  '',t('星纬自动整理的诊断摘要','Star Latitude diagnostic summary'),'','~~~',
  'Star Latitude '+version+' · Windows x64',
  t('星纬事件 / 仪表事件 / 错误 ','App / display / errors ')+activity.length+' / '+logs.length+' / '+errors.length,
  t('已接收 / 操作请求 ','Accepted / actions ')+count(attempts,'reply','OK')+'/'+attempts.length,
  ...(local?[
  t('状态变化 / 观测  舱门 ','Changes / checks  Doors ')+diff(doors)+t('  电源 ','  Power ')+diff(power),
  t('采样 / 落座 / 离座 ','Samples / seated / left ')+perf.length+' / '+count(perf,'type','seat-enter')+' / '+count(perf,'type','seat-exit'),
  'FPS min  client '+range(perf,'clientFps','min')+' · server '+range(perf,'serverFps','min'),
  'ms max  main '+range(perf,'mainMs')+' · GPU '+range(perf,'gpuMs')+' · ping '+range(perf,'pingMs'),
  'ms max  feed gap '+range(perf,'gapMs')+' · panel lag '+range(perf,'panelLagMs'),
  ]:[]),
  'Game.log · '+gameText,'~~~'
 ].join('\n')
 return {title:t('[故障反馈] 星纬 ','[Bug] Star Latitude ')+version,body:text}
}
function issue(draft){
 const u=new URL(repo+'/issues/new')
 u.searchParams.set('title',draft.title);u.searchParams.set('body',draft.body)
 if(u.href.length>3500)throw Error('limit')
 return u.href
}
module.exports={launches,gameEvents,locate,gameLog,summary,issue}
