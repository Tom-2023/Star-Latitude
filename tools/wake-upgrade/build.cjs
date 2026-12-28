'use strict'
// Run with node tools/wake-upgrade/build.cjs from an audited Windows x64 source tree.
// No dependency restore, no profile lookup, no network. The GUI is never launched.
const fs=require('node:fs')
const path=require('node:path')
const crypto=require('node:crypto')
const {execFileSync}=require('node:child_process')
if(process.platform!=='win32'||process.arch!=='x64')throw Error('Requires Windows x64')
const repo=path.resolve(__dirname,'../..')
const output=path.join(repo,'out','qa053','update-wake062','helper')
const compiler=path.join(process.env.SystemRoot,'Microsoft.NET','Framework64','v4.0.30319','csc.exe')
const manifest=path.join(__dirname,'asInvoker.manifest')
const icon=path.join(repo,'star-big-title-0.3.0','src','settings','app.ico')
const exe=path.join(output,'Star-Latitude-Upgrade-Helper.exe')
const files=['Migration.cs','Upgrade.cs'].map(s=>path.join(__dirname,s))
for(const file of [...files,icon,manifest]) {
 const st=fs.lstatSync(file)
 if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||fs.realpathSync.native(file)!==file)throw Error('Unsafe input: '+path.basename(file))
}
let parent=repo
for(const name of ['out','qa053','update-wake062','helper']) {
 parent=path.join(parent,name)
 if(!fs.existsSync(parent))fs.mkdirSync(parent)
 const st=fs.lstatSync(parent)
 if(!st.isDirectory()||st.isSymbolicLink()||fs.realpathSync.native(parent)!==parent)throw Error('Unsafe output')
}
if(fs.readdirSync(output).some(n=>[path.basename(exe),path.basename(exe)+'.sha256'].some(f=>f.toLowerCase()===n.toLowerCase())))throw Error('An existing build will not be overwritten')
const work=fs.mkdtempSync(path.join(output,'compile-'))
const tempExe=path.join(work,path.basename(exe))
execFileSync(compiler,['/nologo','/codepage:65001','/platform:x64','/target:winexe','/optimize+','/warnaserror+',
 '/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/win32manifest:'+manifest,'/win32icon:'+icon,'/out:'+tempExe,...files],
 {windowsHide:true,stdio:'inherit',cwd:work,env:{...process.env,TMP:work,TEMP:work}})
fs.copyFileSync(tempExe,exe,fs.constants.COPYFILE_EXCL)
const bytes=fs.readFileSync(exe)
const hash=crypto.createHash('sha256').update(bytes).digest('hex')
fs.writeFileSync(exe+'.sha256',hash+'  '+path.basename(exe)+'\n',{encoding:'ascii',flag:'wx'})
console.log(JSON.stringify({exe,bytes:bytes.length,sha256:hash}))
