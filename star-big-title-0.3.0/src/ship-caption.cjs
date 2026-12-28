'use strict'
// A small, independent overlay. It never changes foreground windows, the
// active title timer, resolution or input. OBS follows the same clock.
const path=require('node:path')
function create({BrowserWindow,screen,gameRect,desk}){
 let w,epoch=0,hideAt=0,follow,ready,line
 function close(){
  epoch++;line=null
  clearInterval(follow);follow=null
  if(w&&!w.isDestroyed()){w.webContents.send('ship-caption',null);w.hide()}
  desk?.caption(null)
 }
 function track(){
  if(!line||Date.now()>=hideAt){close();return}
  if(desk?.local()===false){if(w&&!w.isDestroyed()&&w.isVisible())w.hide();return}
  const r=gameRect()
  if(!r){if(w&&!w.isDestroyed()&&w.isVisible())w.hide();return}
  const bounds=screen.screenToDipRect(null,r)
  const h=Math.max(70,Math.round(bounds.height*.154))
  const target={x:bounds.x,y:bounds.y+bounds.height-h-Math.round(bounds.height*.053),width:bounds.width,height:h}
  if(!w||w.isDestroyed()){
   w=new BrowserWindow({...target,show:false,transparent:true,frame:false,backgroundColor:'#00000000',
    focusable:false,skipTaskbar:true,hasShadow:false,resizable:false,movable:false,
    minimizable:false,maximizable:false,fullscreenable:false,
    webPreferences:{preload:path.join(__dirname,'ship-caption-preload.cjs'),partition:'eason',sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}})
   w.setIgnoreMouseEvents(true);w.setAlwaysOnTop(true,'screen-saver')
   w.webContents.setWindowOpenHandler(()=>({action:'deny'}))
   w.webContents.on('will-navigate',e=>e.preventDefault())
   ready=w.loadFile(path.join(__dirname,'ship-caption.html')).then(()=>true,()=>false)
  }
  const current=w.getBounds()
  if(Object.keys(target).some(k=>target[k]!==current[k]))w.setBounds(target)
  if(!w.isVisible()||w._eason!==epoch){
   const id=epoch
   void ready.then(ok=>{
    if(!ok||epoch!==id||w?.isDestroyed()||!line||desk?.local()===false||!gameRect())return
    if(w._eason!==id){w._eason=id;w.webContents.send('ship-caption',line)}
    if(!w.isVisible())w.showInactive()
   })
  }
 }
 function show(cues,started=Date.now(),speaker){
  if(!Array.isArray(cues)||!cues.length||!cues.every(x=>typeof x.zh==='string'&&typeof x.en==='string'&&Number.isFinite(x.at)&&Number.isFinite(x.until)&&x.at>=0&&x.until>x.at&&x.until<600000))return
  epoch++
  line={cues,started,nameZh:speaker?.nameZh||'伊森',nameEn:speaker?.nameEn||'Eason',
   color:/^#[0-9a-f]{6}$/i.test(speaker?.color)?speaker.color:'#ffda83',maker:!!speaker}
  hideAt=started+Math.max(...cues.map(x=>x.until))
  desk?.caption(line)
  clearInterval(follow);follow=setInterval(track,128);follow.unref?.()
  track()
 }
 return {show,close,destroy(){close();if(w&&!w.isDestroyed())w.destroy();w=null}}
}
module.exports={create}
