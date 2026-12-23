'use strict'
// Run only on the desktop user's explicit request. Never enumerate identifying
// fields, network adapters, files, owner names, account names or BIOS serials.
const os=require('node:os'),path=require('node:path')
const {execFile}=require('node:child_process')
const pcFields=['pcModel','pcOS','pcCPU','pcGPU','pcDriver','ramTotal','ramUsed','appRam','cpuLoad']
const phoneFields=['Model','OS','Chip']
const fields=[...pcFields,...[0,1].flatMap(i=>phoneFields.map(k=>'m'+i+k))]
function clean(input){
 if(typeof input!=='string')return ''
 const s=input.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu,' ').replace(/\s+/g,' ').trim()
 if(!s||/^(?:unknown|default string|to be filled by o\.e\.m\.|system product name|system manufacturer|none|n\/a)$/i.test(s))return ''
 return s.slice(0,384)
}
function sanitize(data){
 const result={}
 for(const key of fields){
  const v=clean(data?.[key])
  if(v)result[key]=v
 }
 return result
}
const command=[
 '[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false)',
 '$ErrorActionPreference="SilentlyContinue"',
 '$c=Get-CimInstance -ClassName Win32_ComputerSystem -Property Manufacturer,Model',
 '$w=Get-CimInstance -ClassName Win32_OperatingSystem -Property Caption,Version,BuildNumber',
 '$g=Get-CimInstance -ClassName Win32_VideoController -Property Name,DriverVersion',
 '$m=Get-CimInstance -ClassName Win32_BaseBoard -Property Manufacturer,Product',
 '[PSCustomObject]@{brand=$c.Manufacturer;model=$c.Model;system=$w.Caption;ver=$w.Version;boardBrand=$m.Manufacturer;board=$m.Product;graphics=($g.Name -join " / ");driver=($g.DriverVersion -join " / ")}|ConvertTo-Json -Compress'
].join(';')
function windows(){
 if(process.platform!=='win32')return Promise.resolve({})
 const exe=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe')
 return new Promise(resolve=>execFile(exe,['-NoProfile','-NonInteractive','-Command',command],
 {windowsHide:true,encoding:'utf8',timeout:7500,maxBuffer:16384},(e,stdout)=>{
  try{resolve(e?{}:JSON.parse(stdout.trim())||{})}catch{resolve({})}
 }))
}
function snapshot(){
 const cpus=os.cpus()
 return cpus.reduce((r,{times})=>{
  r.idle+=times.idle
  r.total+=Object.values(times).reduce((a,b)=>a+b,0)
  return r
 },{idle:0,total:0,name:cpus[0]?.model||''})
}
const gb=n=>(n/1073741824).toFixed(1)+' GiB'
async function desktop(metrics=[]){
 const [w,[a,b]]=await Promise.all([windows(),(async()=>{const start=snapshot();await new Promise(r=>setTimeout(r,650));return [start,snapshot()]})()])
 const total=os.totalmem(),used=total-os.freemem(),all=b.total-a.total
 const load=all?Math.round(Math.max(0,Math.min(1,1-(b.idle-a.idle)/all))*100)+'%':''
 const ws=metrics.reduce((n,item)=>n+(Number(item?.memory?.workingSetSize)||0),0)
 const label=(...v)=>v.map(clean).filter(Boolean).join(' ')
 return sanitize({
  pcModel:clean(w.model)?label(w.brand,w.model):clean(w.board)?label(w.boardBrand,w.board,'(Mainboard)'):clean(w.brand),
  pcOS:label(w.system||os.type(),w.ver||os.release(),os.arch()),
  pcCPU:a.name,pcGPU:w.graphics,pcDriver:w.driver,
  ramTotal:gb(total),ramUsed:gb(used)+' ('+Math.round(used/total*100)+'%)',
  appRam:ws>0?Math.round(ws/1024)+' MiB':'',cpuLoad:load
 })
}
function phone(index,data){
 if(![0,1].includes(index)||!data||typeof data!=='object')return {}
 return sanitize(Object.fromEntries(phoneFields.map(k=>['m'+index+k,data[k.toLowerCase()]])))
}
module.exports={desktop,sanitize,phone,fields}
