'use strict'
// Tests produce only isolated fixtures and a visual comparison. No plugin
// installation, vendor commands or access to a real keypad.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {stateAtlas}=require('./build.cjs'),{artReader}=require('./plugin.cjs')
const {face}=require('./brand-art.cjs'),{svg,draw}=require('./make-icons.cjs')
const {Controller}=require('./adapter.cjs')
const {ids}=require('./brand-list.cjs'),live=require('./state-keys.cjs')
const out=path.resolve(process.env.SL_QA_CAPTURE||'out/qa1226/continuation/remember-1227','presets')
fs.mkdirSync(out,{recursive:true})
const base=fs.mkdtempSync(path.join(out,'atlas-'))
const gear='gear.toggle',list=['off','pending','on','unknown']
const png=(key,id,enabled,status)=>draw(svg(144,144,face(key,id,false,enabled,status)))
function write(file,data){
 fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,data)
}
const read=artReader(base),bytes=image=>Buffer.from(image.split(',')[1],'base64')
const styles=new Set(),counts={brands:ids.length,keys:live.keys.length,entries:0,events:0}
assert.equal(ids.length,20)
assert.equal(live.index(gear,true,'unknown'),-1)
for(const maker of ids){
 const file=path.join(base,maker+'-live.bin'),atlas=stateAtlas(maker)
 write(file,atlas)
 for(const enabled of [true,false]){
  write(path.join(base,maker+(enabled?'':'-dim'),gear+'.png'),png(gear,maker,enabled,'unknown'))
  for(const id of live.keys){
   const seen=new Set()
   for(const state of live.states){
    const image=read(id,maker,false,enabled,state)
    const pic=bytes(image)
    assert.equal(pic.readUInt32BE(0),0x89504e47)
    assert.equal(pic.readUInt32BE(16),144)
    assert.equal(pic.readUInt32BE(20),144)
    assert.deepEqual(pic,png(id,maker,enabled,state),[id,maker,state,enabled].join(','))
    seen.add(image);counts.entries++
   }
   assert.equal(seen.size,3,[maker,id,enabled].join(','))
  }
  assert.deepEqual(bytes(read(gear,maker,false,enabled,'unknown')),png(gear,maker,enabled,'unknown'))
 }
 styles.add(list.map(s=>read(gear,maker,false,true,s)).join('|'))
}
assert.equal(styles.size,20)
for(const family of ['streamdock','streamdeck']){
 const events=[],adapter={family,slotControl:()=>({index:0}),artwork:read,send:packet=>events.push(packet)}
 const binding={action:gear,icon:gear,label:'起落架',enabled:true,active:false,status:'off'}
 const ctx={client:{paired:true,state:{keys:[binding],page:0,pages:2,maker:'rsi',lang:'zh'}}}
 const slot={id:'mock',ctx,kind:'key'}
 const fire=(state,stale=false)=>{
  binding.status=state;ctx.stale=stale
  const last=events.length
  Controller.prototype.show.call(adapter,slot)
  assert.equal(events.length,last+2)
  assert.equal(events[last].event,'setImage')
  assert.deepEqual(bytes(events[last].payload.image),png(gear,ctx.client.state.maker,!stale,stale?'unknown':state))
  if(stale)assert.equal(events[last+1].payload.title,'离线')
  Controller.prototype.show.call(adapter,slot)
  assert.equal(events.length,last+2)
  counts.events++
 }
 fire('off');fire('pending');fire('on');fire('unknown');fire('on');fire('on',true);fire('on')
 ctx.client.state.maker='drak';fire('on');ctx.client.state.page=1;fire('on')
}
assert.throws(()=>read('../bad','rsi',true,true,'on'))
assert.throws(()=>read(gear,'../bad',true,true,'on'))
let body='<rect width="1280" height="960" fill="#071622"/>'
const text=(x,y,s,n=25)=>'<text x="'+x+'" y="'+y+'" font-size="'+n+'" font-weight="600" font-family="Microsoft YaHei" fill="#dcf5ff">'+s+'</text>'
body+=text(63,67,'起落架  /  LANDING GEAR',37)+text(927,65,'星纬    ·    状态预览',24)
const columns=['收起   UP','动作中   MOVING','放下   DOWN','无回传   UNKNOWN','断开   OFFLINE']
columns.forEach((name,j)=>body+=text(226+j*208,138,name,19))
for(const [i,[maker,name]]of [['rsi','RSI'],['drak','DRAKE'],['orig','ORIGIN'],['aegs','AEGIS']].entries()){
 const y=177+i*188
 body+=text(44,y+79,name,25)
 for(let j=0;j<5;j++){
  const image=read(gear,maker,false,j<4,list[j]||'unknown')
  body+='<image x="'+(227+j*208)+'" y="'+y+'" width="144" height="144" href="'+image+'"/>'
 }
}
write(path.join(out,'gear-live.png'),draw(svg(1280,960,body,'0 0 1280 960')))
write(path.join(out,'live-icons.json'),JSON.stringify(counts,null,2))
console.log('PASS',counts)
