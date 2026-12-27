'use strict'
// One manual snapshot, no elevation or changes. Only flags and numeric
// versions cross IPC, never vendor log lines, process details or paths.
const path=require('node:path'),fs=require('node:fs'),{execFile}=require('node:child_process')
const probe=String.raw`$ErrorActionPreference='SilentlyContinue'
$ProgressPreference='SilentlyContinue'
$n='com.starlatitude.streamdock.sdPlugin'
$homeDock=Join-Path $env:APPDATA 'HotSpot\StreamDock'
$base=Join-Path $homeDock 'plugins'
$plug=Join-Path $base $n
$p=Get-Process -Name StreamDock | Sort-Object StartTime | Select-Object -First 1
$cls=(Get-Item -LiteralPath 'Registry::HKEY_CLASSES_ROOT\.sdPlugin').GetValue('')
$assoc=''
if($cls -match '^[a-z0-9\._-]+$'){$assoc=(Get-Item -LiteralPath ('Registry::HKEY_CLASSES_ROOT\'+$cls+'\shell\open\command')).GetValue('')}
$entry=''
if($assoc -match '^\s*\x22?([a-z]:\\[^\x22]*\\StreamDock\.exe)\x22?\s+.*%1'){$entry=$matches[1]}
$bound=[bool]($entry -and (Test-Path -LiteralPath $entry -PathType Leaf))
$exe=$p.Path
if(!$exe -and $bound){$exe=$entry}
$v=''
if($exe){$v=(Get-Item -LiteralPath $exe).VersionInfo.FileVersion}
$step='missing'
if(Test-Path -LiteralPath ($plug+'.zip')){$step='installing'}
if(Test-Path -LiteralPath $plug -PathType Container){
 $step='incomplete'
 $json=Get-Item -LiteralPath (Join-Path $plug 'manifest.json')
 if($json.Length -gt 0 -and $json.Length -lt 262144){$manifest=(Get-Content -Encoding UTF8 -Raw -LiteralPath $json.FullName|ConvertFrom-Json)}
 $keys=@($manifest.Actions|Where-Object {$_.UUID -eq 'com.starlatitude.streamdock.key' -and $_.Controllers -contains 'Keypad'})
 $knobs=@($manifest.Actions|Where-Object {$_.UUID -eq 'com.starlatitude.streamdock.dial' -and $_.Controllers -contains 'Knob'})
 $code=(Test-Path -LiteralPath (Join-Path $plug 'plugin\index.js') -PathType Leaf) -and (Test-Path -LiteralPath (Join-Path $plug 'inspector.html') -PathType Leaf)
 if($keys.Count -and $knobs.Count -and $code){$step='installed'}
}
$hosted=$false
$seen='unknown'
if($p){
 $filter='ParentProcessId='+$p.Id
 $hosted=[bool](Get-CimInstance -ClassName Win32_Process -Filter $filter -OperationTimeoutSec 2|Where-Object {$_.Name -match '^node[0-9]*\.exe$' -and $_.CommandLine -match 'com\.starlatitude\.streamdock\.sdPlugin[\\/]plugin[\\/]index\.js'})
 $log=Get-ChildItem -LiteralPath (Join-Path $homeDock 'logs') -Filter 'log-*.txt' -File|Where-Object {$_.CreationTime -ge $p.StartTime.AddSeconds(-3)}|Sort-Object LastWriteTime -Descending|Select-Object -First 3
 foreach($l in $log){
  if($l.Length -gt 4194304){continue}
  $s=Get-Content -LiteralPath $l.FullName -Encoding UTF8 -Tail 800|Where-Object {$_ -match 'com\.starlatitude\.streamdock\.sdPlugin is now (dis)?connected'}|Select-Object -Last 1
  if($s){if($s -match ' is now connected'){$seen='loaded'}else{$seen='closed'};break}
 }
}
$star=(Get-Process -Name 'Star Latitude'|Select-Object -First 1).Path
$hasBundle=$false
if($star){$hasBundle=Test-Path -LiteralPath (Join-Path (Split-Path -LiteralPath $star) ('resources\decks\'+$n)) -PathType Leaf}
$info=[ordered]@{running=[bool]$p;ver=[string]$v;bound=$bound;phase=$step;plugin=[string]$manifest.Version;child=$hosted;seen=$seen;zip=[bool]$hasBundle;slow=[bool]($p -and !$p.Responding);old=[bool]($v -and [version]$v -lt [version]'3.10.188.226')}`
function summarize(data,bundle,devices=[]){
 const paired=devices.filter(d=>d.family==='streamdock'&&d.paired)
 const online=paired.some(d=>d.online),version=s=>/^\d+(?:\.\d+){1,3}$/.test(s||'')?s:''
 const valid=data&&['installed','installing','incomplete','missing'].includes(data.phase)
 const phase=valid?data.phase:'unknown'
 const has=phase==='installed'
 const loaded=online||(has&&!!data.running&&data.child===true&&data.seen==='loaded')
 const stage=online?'online':!valid?'unknown':data.old?'old':data.slow||phase==='installing'?'wait':
  !data.running?(data.ver?'start':'driver'):!has?(phase==='incomplete'?'incomplete':!bundle?'bundle':!data.bound?'association':'install'):
  loaded?'ready':data.child&&data.seen!=='closed'?'started':'restart'
 return {stage,phase,bundle:!!bundle,app:version(data?.ver),plugin:version(data?.plugin),running:!!data?.running,
  linked:online?'online':paired.length?'offline':'none',loaded}
}
async function check(folder,devices){
 const bundle=!!folder&&!!fs.statSync(path.join(folder,'com.starlatitude.streamdock.sdPlugin'),{throwIfNoEntry:false})?.isFile()
 const result=process.platform==='win32'?await new Promise(resolve=>{
  const exe=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe')
  execFile(exe,['-NoLogo','-NonInteractive','-NoProfile','-Command',probe+'\n$info|ConvertTo-Json -Compress'],
   {windowsHide:true,timeout:8000,maxBuffer:8192},(err,output)=>{try{resolve(err?null:JSON.parse(output.trim()))}catch{resolve(null)}})
 }):null
 return summarize(result,bundle,devices)
}
module.exports={probe,summarize,check}
