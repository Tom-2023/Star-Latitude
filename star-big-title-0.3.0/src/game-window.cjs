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
// Explorer can re-stack a secondary taskbar when an app or a game becomes
// foreground. Repair that specific overlap only. Do not hide Explorer, resize a
// screen, focus a window or set an input hook. Use one physical coordinate space.
const findNext=user.func('uintptr_t __stdcall FindWindowExW(uintptr_t, uintptr_t, const char16_t *, const char16_t *)');
const point=koffi.struct({x:'int32',y:'int32'});
const atPoint=user.func('__stdcall','WindowFromPoint','uintptr_t',[point]);
const ancestor=user.func('uintptr_t __stdcall GetAncestor(uintptr_t,uint32_t)');
const position=user.func('int __stdcall SetWindowPos(uintptr_t, intptr_t, int, int, int, int, uint32_t)');
function barPoint(bounds,monitor,bar){
 const [l,t,r,b]=monitor;
 // A normal floating window must not be raised over the shell.
 if(bounds[0]>l||bounds[1]>t||bounds[2]<r||bounds[3]<b)return null;
 const x=Math.max(l,bar[0]),y=Math.max(t,bar[1]),w=Math.min(r,bar[2])-x,h=Math.min(b,bar[3])-y;
 return w>=4&&h>=4?{x:Math.floor(x+w/2),y:Math.floor(y+h/2)}:null;
}
function coverPanel(w){
 if(w.isDestroyed()||!w.isVisible()||w.isMinimized())return false;
 const buf=w.getNativeWindowHandle(),handle=buf.length>=8?buf.readBigUInt64LE():buf.readUInt32LE();
 const display=screenOf(handle,0),info=Buffer.alloc(40),box=Buffer.alloc(16);
 info.writeUInt32LE(40);
 if(!display||!monitorInfo(display,info)||info.readUInt32LE(36)&1||!outer(handle,box))return false;
 const bounds=[0,4,8,12].map(i=>box.readInt32LE(i)),area=[4,8,12,16].map(i=>info.readInt32LE(i));
 for(let i=0,bar=0;i<16;i++){
  bar=findNext(0,bar,'Shell_SecondaryTrayWnd',null);
  if(!bar)break;
  if(screenOf(bar,0)!==display||!outer(bar,box))continue;
  const pt=barPoint(bounds,area,[0,4,8,12].map(j=>box.readInt32LE(j)));
  if(!pt||ancestor(atPoint(pt),2)!==bar)continue;
  // HWND_TOPMOST, SWP_NOSIZE | NOMOVE | NOACTIVATE | NOOWNERZORDER.
  return !!position(handle,-1,0,0,0,0,0x213);
 }
 return false;
}
module.exports={gameRect,gameRunning,clipPanel,clipRect,coverPanel,barPoint}
