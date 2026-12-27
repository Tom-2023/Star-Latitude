'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm')
const {test}=require('node:test')
const file=path.join(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5/system-space.js')
const source=fs.readFileSync(file,'utf8').replace('return {mount,skin,project}','return {mount,skin,project,visualTrack}')
const tracking=vm.runInNewContext(source+'\nSystemSpace.visualTrack')
test('measured progress remains immutable and the marker advances between sparse packets',()=>{
 const t=tracking()
 let p=0,active=0,rate=0
 for(let n=0;n<350;n++){
  const d=Object.freeze({origin:'Crusader',destination:'Area18',progress:Math.floor(n/4)/88})
  const next=t.read(d,'a',n*1000/60,false)
  assert.ok(next>=p&&next<=d.progress)
  if(n>8&&next>p)active++
  rate=Math.max(rate,next-p)
  p=next
 }
 assert.ok(active>330);assert.ok(rate<.006)
 for(let i=350;i<520;i++)p=t.read({origin:'Crusader',destination:'Area18',progress:1},'a',i*1000/60,false)
 assert.equal(p,1);assert.equal(t.moving,false)
})
test('new trip, backward seek, suspension, unobserved progress and reduced motion reset the marker',()=>{
 const t=tracking(),read=(progress,time,id='C',instant=false)=>t.read({progress,origin:'O',destination:id},'a',time,instant)
 assert.equal(read(0,0),0);assert.ok(read(.1,16)<.1);assert.ok(t.moving)
 assert.equal(read(.8,32),.8)
 assert.equal(read(.7,48),.7)
 assert.equal(read(.75,64,'D'),.75)
 assert.equal(read(.76,800,'D'),.76)
 assert.equal(read(null,811,'D'),null);assert.equal(t.moving,false)
 assert.equal(read(.88,822,'D'),.88)
 assert.equal(read(.9,840,'D',true),.9);assert.equal(t.moving,false)
 assert.equal(read(NaN,850),null)
 assert.equal(read(1.2,860),1)
 assert.equal(read(-.25,870),0)
})
