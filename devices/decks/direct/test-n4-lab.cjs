'use strict'
// Run independently with node --test. No device, vendor software or browser required.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {assess,decode,frames,sample,simulate}=require('./n4-lab.cjs')
const report=(pid='1008',vendorHint='no-known-name')=>({
  model:'MiraBox N4 Pro',state:pid?'candidate':'not-detected',backend:'PnpDevice',
  modelIds:['1008','1023','1021'].map(id=>({vid:'5548',pid:id,usbParents:pid===id?1:0,hidInterfaces:pid===id?4:0,faulted:0})),
  vendorHint,deviceOpened:false,accessVerified:false,writes:0
})
function expect(report,decision){
  const r=assess(report)
  assert.equal(r.decision,decision)
  for(const key of ['deviceOpened','accessVerified'])assert.equal(r[key],false)
  assert.equal(r.writes+r.gameCommands,0)
  assert.ok(!JSON.stringify(r).includes('PRIVATE'))
}
test('N4 Pro inventory never infers consent or access and ignores private fields',()=>{
  expect(report(null,'process-visible'),'not-detected')
  expect(report(),'candidate-only')
  expect({...report('1021'),backend:'CIM',path:'PRIVATE'},'candidate-only')
  expect(report('1023'),'verify-oem')
  expect(report('1021','process-visible'),'keep-plugin')
  expect(report('1008','unknown'),'owner-unknown')
  const row=report()
  Object.assign(row.modelIds[0],{serial:'PRIVATE',usbParents:2})
  expect(row,'multiple')
  row.modelIds[0].usbParents=0
  expect(row,'incomplete')
  row.modelIds[0].usbParents=1
  row.modelIds[0].hidInterfaces=0
  expect(row,'incomplete')
  row.modelIds[0].faulted=1
  expect(row,'driver-status')
  row.modelIds[1].usbParents=1
  expect(row,'multiple')
})
test('unrelated devices, reports missing HID, duplicate and impossible counters are inert',()=>{
  for(const override of [{vid:'6602',pid:'1001'},{vid:'5548',pid:'1001'},{pid:'1023'},{hidInterfaces:-1},{faulted:10},{usbParents:0.25}]){
    const r=report()
    Object.assign(r.modelIds[0],override)
    expect(r,'unknown')
  }
  for(const bad of [null,'',[],{},42])expect(bad,'unknown')
  for(const bad of [{deviceOpened:true},{writes:1},{model:'N4'},{state:'not-detected'},{modelIds:[]},{backend:'none'}]){
    expect({...report(),...bad},'unknown')
  }
})
test('SDK key reports are bottom-row first; display slots are top-row first',()=>{
  const order=[6,7,8,9,10,1,2,3,4,5],f=frames()
  assert.equal(f.keys.length,10)
  for(const [index,code] of order.entries()){
    for(const value of [0,1])assert.deepEqual(decode(code,value),{kind:'key',index,phase:value?'down':'up',slot:index+6})
    assert.equal(f.keys[index].code,code)
    assert.equal(f.keys[index].slot,6+index)
  }
  assert.deepEqual(f.keys.map(k=>k.action),['tool.fcstagger','tool.fcgimbal','atc.request','tool.door',
    'coupled.toggle','tool.shield','tool.engine','tool.weapon','tool.ready','gear.toggle'])
  assert.equal(frames({page:1}).keys[6].action,'tool.power')
})
test('touch-only release, dial rotation, dial press, gesture channels are disjoint',()=>{
  for(const [index,[left,right,button]] of [[160,161,55],[80,81,53],[144,145,51],[112,113,54]].entries()){
    assert.deepEqual(decode(64+index,0),{kind:'touch',index,phase:'tap',slot:index+1})
    for(const code of [64+index,left,right])assert.equal(decode(code,1),null)
    assert.deepEqual(decode(left,0),{kind:'dial',index,phase:'turn',delta:-1})
    assert.deepEqual(decode(right,0),{kind:'dial',index,phase:'turn',delta:1})
    for(const value of [0,1])assert.deepEqual(decode(button,value),{kind:'dial',index,phase:value?'down':'up'})
  }
  for(const d of [-1,1])assert.deepEqual(decode(d<0?56:57,0),{kind:'strip',phase:'swipe',delta:d})
  for(const v of [-1,0,11,63,68,256,NaN,'6',1.1,null])assert.equal(decode(v,0),null)
  for(const v of [-1,2,NaN,'1',null])assert.equal(decode(1,v),null)
  const events=[]
  for(let k=0;k<256;k++)for(const v of [0,1])if(decode(k,v))events.push(decode(k,v))
  assert.equal(events.length,42)
  assert.ok(!events.some(e=>e.slot===5))
})
test('dry display reuses the app artwork, live-style states and boost/health/warning priority',()=>{
  for(const maker of ['drak','orig','rsi'])for(const lang of ['zh','en'])for(const page of [0,1]){
    const f=frames({lang,page,maker})
    assert.deepEqual(f.cells.map(c=>c.slot),[1,2,3,4])
    for(const image of [...f.cells,...f.keys]){
      assert.match(image.svg,new RegExp('width="'+image.width+'" height="112"'))
      assert.doesNotMatch(image.svg,/<script|href=|<image |NaN|undefined/)
    }
  }
  assert.equal(sample().model,'MiraBox N4 Pro')
  assert.notEqual(frames().keys[9].svg,frames({gear:'off'}).keys[9].svg)
  assert.match(frames().cells[2].label,/64%/)
  assert.match(frames({health:true}).cells[2].label,/95%.*73%/)
  assert.doesNotMatch(frames({health:true,alarm:true}).cells[2].label,/%/)
  const result=simulate()
  assert.equal(result.writes+result.gameCommands,0)
  assert.equal(result.deviceOpened,false)
})
test('HTML is a local model only, with no network or device bridge',()=>{
  const html=require('./n4-preview.cjs').render()
  assert.match(html,/未连接实体/)
  assert.match(html,/default-src 'none'/)
  assert.doesNotMatch(html,/WebSocket|navigator\.(usb|hid)|fetch\(|file:|https?:|window\.monitor|require\(/)
})
