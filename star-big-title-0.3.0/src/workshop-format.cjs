'use strict'
// Workshop documents are data only. This module also runs in the standalone
// service, which never needs access to game state, models or a user's settings.
const themes=['atlas','pearl','amber']
const assets=['system','arrival','squad','target','station','return']
const events=['manual','arrival','contract','boarding']
const alertKeys=['gearUp','gearDown','doorOpen','doorShut','fire','atcCall','mamba','lock','unlock','coupled','vtol','eject','ejectVoice','pull','missile','sink','terrain','traffic','system','proximity','qtDisconnect','qtTicks','cabinPA','welcomePilot','welcomeCaptain','welcomeGunner','welcomeEngineer','welcomeTorpedo','powerAlarm','engineAlarm','shieldAlarm','coolAlarm','driveAlarm','weaponAlarm','radarAlarm','original','cinematic','military','engineering']
const reject=()=>{throw Error('format')}
function shape(o,keys){
 if(!o||typeof o!=='object'||Array.isArray(o)||![Object.prototype,null].includes(Object.getPrototypeOf(o))||Object.keys(o).some(k=>!keys.includes(k)))reject()
}
function line(x,n,empty=false){
 if(typeof x!=='string'||x.length>n*2||/[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u2028-\u202e\u2066-\u2069\ud800-\udfff<>]/u.test(x))reject()
 x=x.normalize('NFC').trim()
 if((!empty&&!x)||Array.from(x).length>n)reject()
 return x
}
function pick(x,values){if(!values.includes(x))reject();return x}
function id(x){if(typeof x!=='string'||!/^[a-f0-9]{32}$/.test(x))reject();return x}
function scenes(rows){
 if(!Array.isArray(rows)||rows.length<1||rows.length>16)reject()
 let length=0
 return Array.from(rows,x=>{
  shape(x,['asset','zh','en','seconds'])
  if(!Number.isFinite(x.seconds)||x.seconds<2||x.seconds>15||(length+=x.seconds)>120)reject()
  const zh=line(x.zh,42,true),en=line(x.en,110,true)
  if(!zh&&!en)reject()
  return {asset:pick(x.asset,assets),zh,en,seconds:x.seconds}
 })
}
function sponsor(value){
  const url=new URL(line(value,320))
  if(url.protocol!=='https:'||url.username||url.password||url.port||!['space.bilibili.com','b23.tv','qr.alipay.com','pay.weixin.qq.com','ko-fi.com','www.patreon.com','patreon.com','afdian.com','afdian.net'].includes(url.hostname)||url.href.length>320)reject()
  return url.href
}
function validate(o){
 const names=['schema','id','title','author','description','kind','theme','allowRemix','sourceId','sourceAuthor','trigger','sponsor']
 shape(o,names.concat(o?.kind==='story'?['scenes']:['audio']))
 if(o.schema!==1||typeof o.allowRemix!=='boolean')reject()
 const doc={schema:1,id:id(o.id),title:line(o.title,64),author:line(o.author,32),description:line(o.description??'',240,true),kind:pick(o.kind,['story','sound']),theme:pick(o.theme??'atlas',themes),allowRemix:o.allowRemix}
 if(o.sourceId!==undefined||o.sourceAuthor!==undefined){
  doc.sourceId=id(o.sourceId);doc.sourceAuthor=line(o.sourceAuthor,32)
  if(doc.id===doc.sourceId)reject()
 }
 if(o.sponsor)doc.sponsor=sponsor(o.sponsor)
 shape(o.trigger,['event','match'])
 const event=pick(o.trigger.event,events)
 doc.trigger={event}
 if(event!=='manual')doc.trigger.match=line(o.trigger.match,80)
 else if(o.trigger.match)reject()
 if(doc.kind==='story')doc.scenes=scenes(o.scenes)
 else{
  shape(o.audio,['alert','pcm'])
  const alert=pick(o.audio.alert,alertKeys),pcm=o.audio.pcm
  if(typeof pcm!=='string'||pcm.length>426668||pcm.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(pcm))reject()
  const buf=Buffer.from(pcm,'base64')
  if(buf.length<1280||buf.length%2||buf.length>(alert==='qtTicks'?28800:alert==='cabinPA'?177600:320000)||buf.toString('base64')!==pcm)reject()
  doc.audio={alert,pcm}
 }
 return doc
}
module.exports={validate,scenes,sponsor,assets,events,themes,alertKeys}
