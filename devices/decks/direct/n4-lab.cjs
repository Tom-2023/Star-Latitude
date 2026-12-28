'use strict'
// N4 Pro dry run. Accept ONLY the aggregate JSON from detect-n4.ps1, never
// enumerate HID here. No connected-device path, plugin client, or key sender.
// See docs/NEXT-MIRABOX-USB.md for public device tables and unresolved variants.
const ids = ['1008','1021','1023']
const name = 'MiraBox N4 Pro'
const passive = {deviceOpened:false,accessVerified:false,writes:0,gameCommands:0}
const legacy = ['PnpDevice','CIM']
function assess(input) {
  const out = {...passive,model:name,decision:'unknown',vendorHint:'unknown'}
  if(input?.model !== name || !legacy.includes(input.backend) ||
     input.deviceOpened !== false || input.accessVerified !== false || input.writes !== 0 ||
     !Array.isArray(input.modelIds) || input.modelIds.length!==ids.length)return out
  const found = []
  for(const pid of ids){
    const row = input.modelIds.find(v=>v?.pid===pid && v.vid==='5548')
    if(!row || ![row.usbParents,row.hidInterfaces,row.faulted].every(n=>Number.isSafeInteger(n) && n>=0)
       || row.faulted>row.usbParents+row.hidInterfaces)return out
    if(row.usbParents || row.hidInterfaces) found.push(row)
  }
  if(!['process-visible','no-known-name','unknown'].includes(input.vendorHint) ||
    input.state!==(found.length?'candidate':'not-detected'))return out
  out.vendorHint=input.vendorHint
  if(!found.length)return {...out,decision:'not-detected'}
  if(found.length!==1 || found[0].usbParents>1)return {...out,decision:'multiple'}
  const entry=found[0]
  out.pair='5548:'+entry.pid
  if(entry.faulted)return {...out,decision:'driver-status'}
  if(!entry.usbParents || !entry.hidInterfaces)return {...out,decision:'incomplete'}
  if(entry.pid==='1023')return {...out,decision:'verify-oem'}
  // Neither enumeration nor a missing process establishes ownership or consent.
  return {...out,decision:input.vendorHint==='process-visible'?'keep-plugin':
     input.vendorHint==='unknown'?'owner-unknown':'candidate-only'}
}

// Normalized event pairs from the vendor's *decoded* input stream. These
// aren't raw reports. The app's keyboard order is top-left first, zero based.
// LCD addresses 1..4 belong to the strip, 5 is reserved, 6..15 are the keys.
const keyCodes=[6,7,8,9,10,1,2,3,4,5]
const turns=[0xa0,0x50,0x90,0x70], push=[0x37,0x35,0x33,0x36]
function decode(code,value){
  if(!Number.isInteger(code) || ![0,1].includes(value))return null
  const phase=value?'down':'up',key=keyCodes.indexOf(code)
  if(key!==-1)return {kind:'key',index:key,slot:key+6,phase}
  const dial=push.indexOf(code)
  if(dial!==-1)return {kind:'dial',index:dial,phase}
  if(value)return null
  if(code>=0x40 && code<=0x43)return {kind:'touch',index:code-0x40,slot:code-0x3f,phase:'tap'}
  const rotary=turns.findIndex(first=>first===code || (first+1)===code)
  if(rotary!==-1)return {kind:'dial',index:rotary,phase:'turn',delta:(code%2)?1:-1}
  if(code===0x38 || code===0x39)return {kind:'strip',phase:'swipe',delta:code===0x38?-1:1}
  return null
}

// Simulate the two "N4 Pro common" layouts in settings/deck-presets.js. No
// host profile, telemetry or persisted preference is read or modified.
function sample({maker='drak',lang='zh',page=0,gear='on',health=false,alarm=false}={}){
  const layout=require('../../../star-big-title-0.3.0/src/deck-model.js')
  const model=layout.models.find(x=>x.id==='n4pro')
  const profile=layout.defaultProfile(model)
  profile.pages=profile.pages.slice(0,2)
  profile.pages[0].keys=['tool.fcstagger','tool.fcgimbal','atc.request','tool.door','coupled.toggle',
    'tool.shield','tool.engine','tool.weapon','tool.ready','gear.toggle']
  profile.pages[1].keys=['voice.wake','map.show','tool.ping','lock.toggle','vtol.toggle',
    'lights.toggle','tool.power','tool.scan','cargo.open','view.back']
  profile.pages[0].knobs[0].press='voice.wake'
  profile.dialOnly=true
  if(health)profile.pages[0].stripMode='health'
  const enabled=Object.fromEntries(layout.actions.map(action=>[action,true]))
  const strip={v:1,volume:72,view:'combat',boost:64,hull:95,shield:73,warning:alarm?'missile':null}
  return layout.deckState(model,profile,page,{maker,lang,enabled,strip,gearKind:'foot',
    shieldHealth:{total:73,faces:[97,46,88,61]},status:{'gear.toggle':gear,'tool.engine':'on',
    'tool.shield':'on','tool.weapon':'off','tool.power':'on','lights.toggle':'off'}})
}
function frames(options){
  const state=sample(options),icons=require('../brand-art.cjs'),strip=require('../n4-strip.cjs')
  const keys=state.keys.map(({icon,action,label,status,active,enabled},index)=>{
    const pic=icons.face(icon,state.maker,active,enabled,status,state)
    const text=label.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    const size=state.lang==='en'&&text.length>8 ? 11 : 13
    const title='<text x="48" y="88" text-anchor="middle" font-size="'+size+'" fill="#eef7ff" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-weight="600">'+text+'</text>'
    return {index,slot:index+6,code:keyCodes[index],label,action,width:112,height:112,
      svg:'<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 96 96">'+pic+title+'</svg>'}
  })
  const cells=state.knobs.map((k,index)=>{
    const part=strip.cell(state,index)
    return {index,slot:index+1,code:0x40+index,width:176,height:112,label:strip.alt(part),
      svg:strip.svg(part),left:turns[index],right:turns[index]+1,press:push[index],onPress:k.press,onTurn:k.turn}
  })
  return {keys,cells}
}
function simulate(){
  const {keys,cells}=frames()
  return {...passive,simulation:true,model:name,
    keys:keys.map(k=>({...decode(k.code,1),label:k.label,action:k.action})),
    strip:cells.map(k=>({...decode(k.code,0),label:k.label})),
    knobs:cells.map(k=>[decode(k.left,0),decode(k.right,0),decode(k.press,1),decode(k.press,0)]),
    gestures:[decode(0x38,0),decode(0x39,0)]}
}
module.exports={assess,decode,sample,frames,simulate}
if(require.main===module){
  const mode=process.argv[2]||'--simulate'
  if(mode==='--inventory'){
    let input
    try{
      const data=require('node:fs').readFileSync(0,'utf8').replace(/^\uFEFF/,'')
      if(data.length<8192) input=JSON.parse(data)
    }catch{}
    const result=assess(input)
    if(result.decision==='unknown')process.exitCode=2
    console.log(JSON.stringify(result,null,2))
  }else if(mode==='--simulate')console.log(JSON.stringify(simulate(),null,2))
  else if(mode==='--html')process.stdout.write(require('./n4-preview.cjs').render())
  else{
    console.error('Use --inventory < PnP.json, --simulate, or --html')
    process.exitCode=2
  }
}
