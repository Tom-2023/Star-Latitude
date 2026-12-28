'use strict'
// Keep this in sync with build/WakeKws.cs. Neither the renderer, the
// environment nor the caller of install/migrate chooses the model location.
const path=require('node:path').win32
let system,base
function win32(){
 if(system)return system
 if(process.platform!=='win32'||process.arch!=='x64')throw Error('platform')
 const koffi=require('koffi')
 const kernel=koffi.load('kernel32.dll')
 const readSystem=kernel.func('uint32_t __stdcall GetSystemDirectoryW(void *, uint32_t)')
 const buffer=Buffer.alloc(520)
 const n=readSystem(buffer,260)
 if(!n||n>=260)throw Error('system')
 const dir=buffer.toString('utf16le',0,n*2)
 const shell=koffi.load(path.join(dir,'shell32.dll'))
 system={
  dir,
  folder:shell.func('int32_t __stdcall SHGetFolderPathW(uintptr_t, int, uintptr_t, uint32_t, void *)'),
  attributes:kernel.func('uint32_t __stdcall GetFileAttributesW(str16)'),
  driveType:kernel.func('uint32_t __stdcall GetDriveTypeW(str16)')
 }
 return system
}
function localData(){
 if(base)return base
 const b=Buffer.alloc(520)
 // CSIDL_LOCAL_APPDATA / SHGFP_TYPE_CURRENT. No creation, fallback or
 // expansion of an inherited LOCALAPPDATA value.
 if(win32().folder(0,0x1c,0,0,b)!==0)throw Error('profile')
 const p=b.toString('utf16le').split('\0',1)[0]
 if(!/^[a-z]:\\./i.test(p)||path.normalize(p)!==p||win32().driveType(p.slice(0,3))!==3)throw Error('profile')
 base=p
 return p
}
function modelRoot(){
 return path.join(localData(),'Star Latitude','Speech','kws-v1')
}
function plain(p){
 const attr=win32().attributes(p)
 if(attr===0xffffffff||(attr&0x400)!==0)throw Error('path')
}
module.exports={modelRoot,plain,systemDirectory:()=>win32().dir}
