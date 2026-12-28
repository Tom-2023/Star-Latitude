// Offline recovery only. No snapshot, device address or pairing code is kept.
'use strict'
;(()=>{
 const $=id=>document.getElementById(id)
 if(location.hash||location.search)try{history.replaceState(null,'','/')}catch{}
 let en=!/^(zh|yue)\b/i.test(navigator.language),paused=false,forget=false,job,timer,step=0,deleted=false
 const t=(a,b)=>en?b:a
 try{en=(localStorage.getItem('sl-receiver-language')||(en?'en':'zh'))==='en'}catch{}
 function paint(){
  document.documentElement.lang=en?'en':'zh-CN'
  $('switch-lang').textContent=en?'中文':'EN'
  $('offline-state').textContent=t('离线　/　未接收遥测','OFFLINE   /   NO TELEMETRY')
  $('offline-title').textContent=paused?t('重连已暂停','Reconnect paused'):t('等待电脑上线','Waiting for your PC')
  $('offline-body').textContent=t('此页仅提供连接帮助，不显示上次的仪表数据。','Connection help only. No flight data is shown while offline.')
  $('offline-help').replaceChildren(...[
   t('在电脑上打开星纬，确认手机或副屏输出已开启。','Open Star Latitude on the PC and enable the phone or second display.'),
   t('让设备接入同一私人网络。若出现本地网络提示，请对信任的站点允许访问。','Use the same private network. If prompted, allow local network access only for a site you trust.'),
   t('如果换了电脑、网址或端口，请重新扫码。若浏览器提示证书异常，先在电脑上检查证书。','Scan again if the PC, address or port changed. Resolve certificate warnings on the PC before reconnecting.')
  ].map(str=>{const li=document.createElement('li');li.textContent=str;return li}))
  $('retry').textContent=t('立即重连','Retry now')
  $('pause').textContent=paused?t('继续重试','Resume retries'):t('暂停重试','Pause retries')
  $('forget').textContent=forget?t('确认忘记','Confirm removal'):t('忘记此设备','Forget device')
  $('forget').hidden=deleted
  $('offline-note').textContent=deleted?t('已清除本机连接记录。还需在电脑的配对窗口点「忘记并断开」。','Local pairing cleared. On the PC, choose Forget & disconnect to revoke access.'):
   forget?t('只清除此浏览器的连接记录。电脑端仍需单独撤销。','Clears this browser only. Revoke access separately on the PC.'):
   paused?t('点「继续重试」恢复自动检查。','Resume to check automatically.'):t('恢复连接后，电脑会重新核对设备。','The PC will verify the device again before reconnecting.')
 }
 function stop(){clearTimeout(timer);job?.abort();job=null}
 async function retry(){
  stop()
  if(document.hidden||paused)return
  const c=job=new AbortController(),deadline=setTimeout(()=>c.abort(),3300)
  try{
   const r=await fetch('/.well-known/sl-receiver-online',{credentials:'omit',redirect:'error',mode:'same-origin',cache:'no-store',signal:c.signal})
   if(job===c&&!document.hidden&&r.status===204&&r.headers.get('X-SL-Receiver')==='1'){
    location.replace('/');return
   }
  }catch{}finally{clearTimeout(deadline)}
  if(job!==c||document.hidden||paused)return
  job=null
  timer=setTimeout(retry,Math.min(30000,1500*2**Math.min(step++,5)))
 }
 $('switch-lang').onclick=()=>{en=!en;paint()}
 $('pause').onclick=()=>{forget=false;paused=!paused;step=0;paint();retry()}
 $('retry').onclick=()=>{forget=paused=false;step=0;paint();retry()}
 $('forget').onclick=async()=>{
  paused=true;stop()
  if(!forget){forget=true;paint();return}
  try{
   for(const storage of [sessionStorage,localStorage])for(const name of ['star-latitude.021.resume','star-latitude.layout.1','star-latitude.autoview.1'])storage.removeItem(name)
   document.cookie='sl_home_'+location.port+'=; Max-Age=0; Path=/display; SameSite=Strict'+(location.protocol==='https:'?'; Secure':'')
   // Delete only the receiver identity at this origin, never unrelated app data.
   try{const bc=new BroadcastChannel('sl-receiver-active-v1');bc.postMessage('forget');bc.close()}catch{}
   await new Promise((ok,fail)=>{
    const req=indexedDB.deleteDatabase('star-latitude-consent')
    req.onerror=req.onblocked=fail;req.onsuccess=ok
   })
   deleted=true;forget=false;paint()
  }catch{$('offline-note').textContent=t('请在电脑撤销授权，并清除此站点的数据。','Revoke access on the PC and clear this site’s data.')}
 }
 document.addEventListener('visibilitychange',retry)
 addEventListener('online',retry)
 addEventListener('pagehide',stop)
 addEventListener('pageshow',retry)
 paint()
})()
