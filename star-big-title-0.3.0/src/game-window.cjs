// Only public Win32 window attributes. Never open the game process.
const koffi = require('koffi')
const user = koffi.load('user32.dll')
const foreground = user.func('uintptr_t __stdcall GetForegroundWindow()')
const className = user.func('int __stdcall GetClassNameW(uintptr_t, void *, int)')
const title = user.func('int __stdcall GetWindowTextW(uintptr_t, void *, int)')
const getRect = user.func('int __stdcall GetClientRect(uintptr_t, void *)')
const toScreen = user.func('int __stdcall ClientToScreen(uintptr_t, void *)')

function stringOf(read, handle) {
  const bytes = Buffer.alloc(512)
  return bytes.toString('utf16le', 0, read(handle, bytes, 256) * 2).trim()
}

function gameRect(handle = foreground()) {
  if (!handle || stringOf(className, handle) !== 'CryENGINE' ||
      !/^Star Citizen\b/i.test(stringOf(title, handle))) return null
  const rect = Buffer.alloc(16)
  if (!getRect(handle, rect) || !toScreen(handle, rect)) return null
  const [x,y,width,height] = [0,4,8,12].map(i => rect.readInt32LE(i))
  return width > 0 && height > 0 ? { x,y,width,height } : null
}

// Trim only this app's secondary BrowserWindow, using physical coordinates from
// one Win32 coordinate space. A negative desktop origin and mixed DPI are valid.
const screenOf=user.func('uintptr_t __stdcall MonitorFromWindow(uintptr_t, uint32_t)');
const monitorInfo=user.func('int __stdcall GetMonitorInfoW(uintptr_t, void *)');
const outer=user.func('int __stdcall GetWindowRect(uintptr_t, void *)');
const region=user.func('int __stdcall SetWindowRgn(uintptr_t, uintptr_t, int)');
const graphics=koffi.load('gdi32.dll');
const createRgn=graphics.func('uintptr_t __stdcall CreateRectRgn(int, int, int, int)');
const freeRgn=graphics.func('int __stdcall DeleteObject(uintptr_t)');
function clipRect([x,y,r,b],[left,top,right,bottom]){
 const w=Math.min(right,r)-Math.max(left,x),h=Math.min(bottom,b)-Math.max(top,y);
 if(w<=0||h<=0)return false;
 const l=Math.max(left-x,0),t=Math.max(top-y,0);
 if(!l&&!t&&w===r-x&&h===b-y)return null;
 return [l,t,l+w,t+h];
}
const clipped=new WeakMap();
function clipPanel(w,secondary=true){
 if(w.isDestroyed())return false;
 const buf=w.getNativeWindowHandle(),handle=buf.length>=8?buf.readBigUInt64LE():buf.readUInt32LE();
 const moni=screenOf(handle,0),info=Buffer.alloc(40),box=Buffer.alloc(16);
 info.writeUInt32LE(40);
 if(!moni||!monitorInfo(moni,info)||!outer(handle,box))return false;
 if(secondary&&(info.readUInt32LE(36)&1))return false;
 const area=[4,8,12,16].map(i=>info.readInt32LE(i)),actual=[0,4,8,12].map(i=>box.readInt32LE(i));
 const crop=clipRect(actual,area);
 if(crop===false)return false;
 const key=JSON.stringify([actual,area]);
 if(clipped.get(w)===key)return true;
 if(crop){
   const r=createRgn(...crop);
   if(!r)return false;
   if(!region(handle,r,1)){freeRgn(r);return false}
 }else if(clipped.has(w)&&!region(handle,0,1))return false;
 clipped.set(w,key);
 return true
}
const find=user.func('uintptr_t __stdcall FindWindowW(const char16_t *,const char16_t *)')
function gameRunning(){
 const hwnd=find('CryENGINE',null)
 return !!hwnd&&/^Star Citizen\b/i.test(stringOf(title,hwnd))
}
module.exports={gameRect,gameRunning,clipPanel,clipRect}
