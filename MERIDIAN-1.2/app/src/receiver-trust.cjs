// SPDX-License-Identifier: LicenseRef-MITNC-1.0
'use strict'
// One opt-in per output. No QR, socket key, touch grant or microphone credential.
const fs=require('node:fs'),path=require('node:path'),net=require('node:net')
const {secureName}=require('./receiver-https.cjs')
const isAddress=ip=>net.isIPv4(ip)&&(/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)||ip==='127.0.0.1')
function valid(v){
 return v?.version===1&&typeof v.fingerprint==='string'&&/^[a-f0-9]{64}$/.test(v.fingerprint)&&
  isAddress(v.address)&&net.isIPv4(v.netmask)&&v.netmask!=='0.0.0.0'&&
  typeof v.adapter==='string'&&v.adapter.length>0&&v.adapter.length<=256&&
  Number.isInteger(v.port)&&v.port>=42880&&v.port<=42885&&
  (v.origin===undefined||!!secureName(v.origin,v.address,v.port))
}
function receiverTrust(dir,index=0){
 const file=path.join(dir,index===1?'trusted-display-2.json':'trusted-display-1.json')
 let saved=null
 try{
  const entry=JSON.parse(fs.readFileSync(file,'utf8'))
  if(valid(entry))saved=entry
 }catch{}
 const available=origin=>!!saved&&origin===(saved.origin||'http://'+saved.address+':'+saved.port)
 const matches=(origin,id)=>available(origin)&&saved.fingerprint===id
 const network=rows=>{
  if(!saved)return null
  const same=rows.filter(n=>n.netmask===saved.netmask&&n.name===saved.adapter)
  const exact=same.find(n=>n.address===saved.address)
  if(exact||!saved.origin||net.isIPv4(secureName(saved.origin,saved.address,saved.port)))return exact
  // Only a stable HTTPS DNS origin can survive a DHCP change. Never switch
  // adapters, subnets or ports and never accept a different device identity.
  const octets=a=>a.split('.').reduce((s,v)=>(s<<8)|Number(v),0)
  const onNet=same.filter(n=>isAddress(n.address)&&!((octets(n.address)^octets(saved.address))&octets(saved.netmask)))
  return onNet.length===1?onNet[0]:null
 }
 function save(row,port,fingerprint,origin){
  const entry={version:1,address:row?.address,netmask:row?.netmask,adapter:row?.name,port,fingerprint}
  if(origin!==undefined&&origin!=='http://'+row?.address+':'+port)entry.origin=origin
  if(!valid(entry))return false
  try{
   fs.mkdirSync(dir,{recursive:true})
   fs.writeFileSync(file+'.new',JSON.stringify(entry),{mode:0o600})
   fs.renameSync(file+'.new',file)
   saved=entry
   return true
  }catch{return false}
 }
 function forget(){
  if(!saved)return true
  try{fs.unlinkSync(file)}catch(e){if(e.code!=='ENOENT')return false}
  saved=null
  return true
 }
 return {exists:()=>!!saved,secure:()=>saved?.origin||'',controls:touch=>!!saved&&touch.matches({verified:saved.fingerprint}),port:()=>saved?.port,network,available,matches,save,forget}
}
module.exports={receiverTrust}
