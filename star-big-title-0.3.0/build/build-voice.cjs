'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {execFileSync}=require('node:child_process')
function compile(){
 if(process.platform!=='win32')throw new Error('Build the offline voice helper on Windows')
 const base=path.join(process.env.SystemRoot,'Microsoft.NET','Framework64','v4.0.30319')
 const kits=path.join(process.env['ProgramFiles(x86)'],'Windows Kits','10','UnionMetadata')
 const sdk=fs.readdirSync(kits).filter(k=>/^10\.0\.\d+\.0$/.test(k)).sort((a,b)=>+a.split('.')[2]-b.split('.')[2])
 const winmd=sdk.map(k=>path.join(kits,k,'Windows.winmd')).find(f=>fs.existsSync(f))
 if(!winmd)throw new Error('Install the Windows 10 SDK to build local voice support.')
 const speech=path.resolve(base,'../../assembly/GAC_MSIL/System.Speech/v4.0_4.0.0.0__31bf3856ad364e35/System.Speech.dll')
 if(!fs.existsSync(speech))throw new Error('Install .NET Framework 4.8 desktop speech support')
 const output=path.join(__dirname,'generated','StarLatitude.Voice.exe')
 fs.mkdirSync(path.dirname(output),{recursive:true})
 execFileSync(path.join(base,'csc.exe'),['/nologo','/define:SL_KWS','/target:exe','/platform:x64','/optimize+','/codepage:65001',
  '/r:System.Runtime.dll','/r:System.Runtime.WindowsRuntime.dll','/r:System.Runtime.InteropServices.WindowsRuntime.dll',
  '/r:'+winmd,'/r:'+speech,'/out:'+output,path.join(__dirname,'VoiceInput.cs'),path.join(__dirname,'AudioSource.cs'),path.join(__dirname,'WakeKws.cs')],{stdio:'inherit',windowsHide:true})
 return crypto.createHash('sha256').update(fs.readFileSync(output)).digest('hex')
}
if(require.main===module)console.log('StarLatitude.Voice.exe   '+compile())
module.exports={compile}
