'use strict'
// This local screencast is a render replay, not a speech-recognition test.
// The small cue identifies a simulated intent. No microphone is queried.
const assert=require('node:assert/strict')
const record=require('./record-display.cjs')
process.env.SL_LOCAL_SUITE='voiceviews'
const demo=async({page,phone,host,flight,walk,set,wait})=>{
 const device=phone?'phone':'desktop'
 const prefs={language:'zh',boot:0,audioEnabled:false,captainTour:false,pilotTour:false}
 if(phone)host.send('display-prefs',prefs)
 else await page.evaluate(v=>{pref(v);control({displayPrefs:v})},prefs)
 const m=flight()
 await set(m)
 const cue=async(label,id,value,delay=1590)=>{
  const result=await page.evaluate(([label,id,value])=>{
   const out=id?SLVoiceViews.open(id,value):'opened'
   const line=document.getElementById('intent-label')||document.createElement('div')
   line.id='intent-label';line.textContent='模拟口令   /   '+label
   Object.assign(line.style,{position:'fixed',zIndex:'2147483647',inset:'auto auto 7px 50%',transform:'translateX(-50%)',background:'#0A2029F5',color:'#bdf4f2',border:'1px solid #7cccca90',font:'bold clamp(13px,1.45vw,23px) "Microsoft YaHei",sans-serif',letterSpacing:'1px',lineHeight:'1.5',padding:'3px 14px',borderRadius:'7px',pointerEvents:'none',whiteSpace:'pre'})
   document.body.append(line)
   return out
  },[label,id,value])
  assert.ok(result==='opened'||result==='unchanged',label+' returned '+result)
  await wait(delay)
 }
 await record(page,device+'-voice-views',async()=>{
  await cue('打开量子地图','map.open')
  await cue('查看炽天使空间站','map.place',269,1920)
  await cue('关闭地图','map.close',null,960)
  await cue('打开医疗舱','medical.open')
  await cue('查看医疗复活范围','medical.range')
  await cue('返回船内图','view.back',null,970)
  await cue('第二层','deck.level',2)
  await cue('查看货物网格','cargo.open')
  await cue('返回船内图','view.back',null,940)
  await cue('返回','view.back',null,790)
  await cue('打开工程面板','engineering.open')
  await cue('返回','view.back',null,600)
  m.flags.landed=false;m.context.gear='RETRACTED'
  m.location.map={system:'stanton',origin:'Crusader',destination:'ArcCorp',destName:'Area18',progress:.74}
  m.quantum={state:'TRAVELING',travelProgress:.74,dest:'Area18',remainingM:1250017910,etaSeconds:44}
  await set(m);await wait(460)
  await cue('显示量子距离','qt.distance')
  await cue('切换到秒数','qt.time')
  const foot=walk('Levski')
  foot.location={map:{system:'nyx',place:'Levski',body:'Delamar',level:'station',zh:'列夫斯基'},hierarchy:['Levski'],walkingArea:'public'}
  await page.evaluate(()=>document.getElementById('intent-label')?.remove())
  await set(foot);await wait(1060)
  await page.locator('.seat-transfer:visible').waitFor({state:'hidden'})
  await cue('去地表','deck.level',0)
  await cue('下一层','deck.down')
  await cue('查看大集市','deck.name','大集市')
  await cue('切到奥里森步行图','walk.place','orison',1980)
 })
}
const id=require.resolve('./check-voice-views.cjs')
require.cache[id]={id,filename:id,loaded:true,exports:demo}
require('./test-live-display.cjs')
