// SPDX-License-Identifier: LicenseRef-MITNC-1.0
'use strict'
;(()=>{
 const id=v=>document.getElementById(v)
 const standalone=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches
 const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 const endpoint=location.protocol==='https:'
 // Loopback has a secure context for local development. A plain LAN link
 // never registers a worker, offers browser audio capture or upgrades silently.
 const installable=isSecureContext&&(endpoint||location.hostname==='127.0.0.1')&&'serviceWorker'in navigator
 let deferred,installed=false,offline=false,registration,listener,updatedAt=0
 addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferred=event;listener?.()})
 addEventListener('appinstalled',()=>{installed=true;deferred=null;listener?.()})
 function register(){
  if(!installable||document.hidden||location.pathname!=='/'||location.search||location.hash)return
  if(registration){
   if(Date.now()-updatedAt>3600000){updatedAt=Date.now();registration.update().catch(()=>{})}
   return
  }
  navigator.serviceWorker.register('/receiver-sw.js',{scope:'/',updateViaCache:'none'}).then(r=>{
   registration=r;updatedAt=Date.now()
   return navigator.serviceWorker.ready
  }).then(()=>{offline=true;listener?.()}).catch(()=>{offline=false;listener?.()})
 }
 const make=(tag,cls,parent)=>{
  const el=document.createElement(tag);if(cls)el.className=cls
  if(parent)parent.append(el)
  return el
 }
 function create(control){
  const slot=id('link'),actions=id('actions')
  if(!slot||!actions||control.native||window!==window.top)return
  const tray=make('div','sl-tools',slot)
  const btn=(parent,name,fn,cls='')=>{
   const b=make('button',cls,parent)
   b.type='button';b.id='sl-web-'+name;b.onclick=fn
   return b
  }
  const open=btn(tray,'open',show),pause=btn(tray,'pause',()=>control.toggle())
  const options=btn(actions,'options',show)
  const box=make('dialog','sl-pocket',document.body)
  box.id='sl-web-dialog';box.setAttribute('aria-labelledby','sl-web-title')
  const brand=make('div','sl-pocket-brand',box)
  const mark=make('img','',brand);mark.src='/pwa/mark.svg';mark.alt=''
  make('strong','',brand).textContent='STAR LATITUDE'
  const close=btn(brand,'close',()=>box.close())
  const status=make('small','',box),heading=make('h2','',box);heading.id='sl-web-title'
  const about=make('p','',box),list=make('ol','',box)
  const micBox=make('section','',box);micBox.id='sl-web-mic-row';micBox.hidden=true
  const micNote=make('p','',micBox),micButton=btn(micBox,'mic',control.microphone)
  const stopMic=btn(document.body,'stop-mic',e=>{if(control.state().mic?.live)control.microphone(e)})
  stopMic.hidden=true
  const buttons=make('div','sl-pocket-actions',box)
  const install=btn(buttons,'install',async()=>{
   const prompt=deferred
   if(!prompt)return
   deferred=null
   try{await prompt.prompt();installed=(await prompt.userChoice)?.outcome==='accepted'}catch{}
   paint()
  },'sl-go')
  const change=btn(buttons,'switch',()=>{box.close();control.choose()})
  const halt=btn(buttons,'halt',()=>{box.close();control.toggle()})
  const forget=btn(buttons,'forget',async()=>{
   if(!confirm){confirm=true;paint();return}
   confirm=false;box.close();await control.forget()
  })
  const note=make('p','',box);note.id='sl-web-note';note.setAttribute('role','status')
  let confirm=false,owner=null,previousLanguage=''
  function show(){
   if(box.open)return
   clearTimeout(control.closeTimer())
   confirm=false;paint()
   box.showModal();box.scrollTop=0;close.focus({preventScroll:true})
  }
  box.addEventListener('close',()=>{actions.hidden=true;confirm=false})
  const put=(el,text)=>{if(el.textContent!==text)el.textContent=text}
  function paint(){
   const state=control.state()
   const lang=state.language
   const en=lang==='en'||(!lang&&window.StarDisplay?.en)
   const both=['both','dual','bi','bilingual'].includes(lang)
   const t=(a,b)=>both?a+' · '+b:en?b:a
   const phrase=(a,b)=>en?b:a
   if(previousLanguage!==(en?'en':'zh')){
    previousLanguage=en?'en':'zh'
    try{localStorage.setItem('sl-receiver-language',previousLanguage)}catch{}
   }
   const own=installed||standalone()
   const canPause=state.connecting||state.paused
   const more=own?t('连接帮助','Connection help'):t('添加到主屏幕','Add to Home Screen')
   put(open,more);put(options,state.mic?.available?t('连接与麦克风','Connection & mic'):more)
   pause.hidden=!canPause
   halt.hidden=!canPause
   const label=state.paused?t('继续重连','Resume retries'):t('暂停重连','Pause retries')
   put(halt,label);put(pause,label)
   put(close,t('关闭','Close'))
   put(status,(endpoint?'HTTPS':installable?t('本机演示','Local test'):'HTTP')+'   /   '+(offline?t('离线帮助可用','Help available offline'):t('在线连接','Online mode')))
   put(heading,own?t('这台设备的连接','This display'):t('从主屏幕打开星纬','Launch from Home Screen'))
   put(about,own?
    phrase('在原网络打开电脑端，星纬会先核对设备身份，再恢复上次的用途。','On your usual network, the PC verifies this device before restoring its previous role.'):
    phrase('主屏图标只记住这个入口。仪表和控制仍需连接电脑。','The icon opens this address. Instruments and controls still need a live PC connection.'))
   const steps=[]
   if(!own){
    if(apple){
     steps.push(phrase('请用 Safari 打开，轻点「分享」。如菜单折叠，先点「更多」。','Open this page in Safari and tap Share. Tap View More if needed.'))
     steps.push(phrase('选择「添加到主屏幕」，如有「作为网页 App 打开」请开启，再点「添加」。','Choose Add to Home Screen. If shown, turn on Open as Web App and tap Add.'))
    }else{
     steps.push(deferred?phrase('点下方「安装星纬」，在浏览器中确认。','Choose Install below and confirm in your browser.'):
       phrase('在浏览器菜单中选择「安装应用」或「添加到主屏幕」。没有该项时可保存书签。','Use Install app or Add to Home screen in the browser menu. If neither appears, save a bookmark.'))
    }
   }
   steps.push(phrase('在电脑配对窗口勾选「记住这台设备」，点「完成」。首次从图标打开时，可能还需核对一次数字。','Select Remember this device and Done on the PC. The first launch from the icon may require one more code check.'))
   steps.push(phrase('切换用途或电脑地址变了，请扫对应布局的新码。不要把配对链接转发给别人。','Changing layouts or using a different PC address? Scan the new layout code. Keep pairing links private.'))
   if(!endpoint&&!installable)steps.push(phrase('普通局域网连接只适合可信网络。离线帮助和浏览器麦克风需要可信 HTTPS，当前请用电脑麦。','Use HTTP only on a trusted network. Offline help and browser audio input require trusted HTTPS. Use the PC mic here.'))
   else if(!endpoint)steps.push(phrase('本机只演示离线帮助。手机访问电脑时，离线帮助和浏览器麦克风都需要可信 HTTPS。','Offline help is running locally. On another device, offline help and browser audio input require trusted HTTPS.'))
   else if(!offline)steps.push(phrase('离线帮助尚未就绪，请保持连接并允许此站点使用本机存储。','Offline help is not ready. Stay connected and allow site storage.'))
   const key=steps.join('\n')
   if(key!==owner){owner=key;list.replaceChildren(...steps.map(v=>{const li=make('li');li.textContent=v;return li}))}
   install.hidden=own||!deferred;put(install,t('安装星纬','Install'))
   change.hidden=!state.canChoose
   put(change,t('切换用途','Switch layout'))
   forget.hidden=!state.known
   put(forget,confirm?t('确认忘记','Confirm removal'):t('忘记此设备','Forget device'))
   put(note,confirm?phrase('将清除此浏览器的连接记录。若离线，还需在电脑上撤销。','This clears this browser’s pairing. If offline, revoke it on the PC as well.'):
    state.unit?state.unit==='desktop'?t('副屏布局','Second display'):t('手机仪表盘','Dashboard'):
    phrase('如浏览器询问本地网络权限，请确认该电脑可信。','Only allow local network access for a PC you trust.'))
   micBox.hidden=!state.mic?.available
   stopMic.hidden=!state.mic?.live
   if(!micBox.hidden){
    put(micButton,state.mic.action);put(micNote,state.mic.detail)
    micButton.disabled=!!state.mic.disabled
    if(!stopMic.hidden)put(stopMic,state.mic.action)
   }
  }
  for(const b of [open,options]){b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-controls',box.id)}
  listener=paint
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)register()})
  addEventListener('pageshow',register)
  addEventListener('online',register)
  paint();register()
  return {paint,close(){if(box.open)box.close()}}
 }
 window.StarReceiverWeb=Object.freeze({create})
})()
