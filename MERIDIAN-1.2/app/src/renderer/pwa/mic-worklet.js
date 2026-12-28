// SPDX-License-Identifier: LicenseRef-MITNC-1.0
'use strict'
// 16 kHz mono PCM16 in 20 ms blocks. In level mode only peaks leave the
// processor. Replacing a command resets partial buffers and its sequence.
class ReceiverMic extends AudioWorkletProcessor {
 constructor(){
  super()
  this.reset({})
  this.port.onmessage=({data})=>this.reset(data)
 }
 reset({mode,seq}){
  this.mode=mode;this.seq=seq
  this.phase=this.sum=this.samples=this.count=this.peak=0
  this.buf=null
 }
 packet(kind,bytes){
  const out=new DataView(new ArrayBuffer(5+bytes))
  out.setUint8(0,kind);out.setUint32(1,this.seq)
  return out
 }
 process(inputs){
  if(this.mode!=='streaming'&&this.mode!=='test')return true
  const channel=inputs[0]?.[0]
  if(!channel)return true
  const levels=this.mode==='test'
  for(let i=0;i<channel.length;i++){
   this.sum+=channel[i];this.samples++;this.phase+=16000
   if(this.phase<sampleRate)continue
   this.phase-=sampleRate
   const value=Math.round(Math.max(-1,Math.min(1,this.sum/this.samples))*32767)
   this.sum=this.samples=0
   if(levels){
    this.peak=Math.max(Math.abs(value),this.peak)
    if(++this.count<1600)continue
    this.buf=this.packet(2,2);this.buf.setUint16(5,this.peak);this.peak=0
   }else{
    if(!this.buf)this.buf=this.packet(1,640)
    this.buf.setInt16(5+this.count*2,value,true)
    if(++this.count<320)continue
   }
   const b=this.buf.buffer
   this.port.postMessage(b,[b])
   this.count=0;this.buf=null
  }
  return true
 }
}
registerProcessor('sl-receiver-mic',ReceiverMic)
