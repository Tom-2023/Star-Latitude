'use strict';
// Compile the fixed, non-elevated Windows swap helper at build time only.
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto')
const {execFileSync}=require('node:child_process')
const generated=path.join(__dirname,'generated')
fs.mkdirSync(generated,{recursive:true})
if(process.platform!=='win32')throw Error('Build the Windows updater on Windows')
const compiler=path.join(process.env.SystemRoot,'Microsoft.NET','Framework64','v4.0.30319','csc.exe')
const runner=path.join(generated,'StarLatitude.Update.exe')
execFileSync(compiler,['/nologo','/target:winexe','/platform:x64','/optimize+','/r:System.IO.Compression.dll','/out:'+runner,path.join(__dirname,'UpdateRunner.cs')],{windowsHide:true,stdio:'inherit'})
const sha256=crypto.createHash('sha256').update(fs.readFileSync(runner)).digest('hex')
fs.writeFileSync(path.join(generated,'runner.json'),JSON.stringify({sha256})+'\n')
console.log('StarLatitude.Update.exe   '+sha256)
