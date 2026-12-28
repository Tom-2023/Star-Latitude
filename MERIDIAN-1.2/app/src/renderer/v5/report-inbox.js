'use strict'
// A paired PC can offer a transfer. Only the recipient's tap starts any I/O.
// All received media stays in memory, scoped to this offer and its deadline.
;(()=>{
 const kinds={report:['飞行报告','Flight report'],chart:['航程星图','Route map'],ticket:['今日航签','Daily fortune']}
 const MB=1024*1024
 let active=null
 function validate(msg){
  const {kind,items,ttlMs}=msg||{}
  if(typeof kind!=='string'||!Object.prototype.hasOwnProperty.call(kinds,kind)||!Array.isArray(items)||!items.length||items.length>64||
     !Number.isSafeInteger(ttlMs)||ttlMs<=0||ttlMs>120000)return
  let key,bytes=0
  const list=[]
  for(let i=0;i<items.length;i++){
   const item=items[i]
   const match=typeof item?.url==='string'&&/^\/sl-report\/([A-Za-z0-9_-]{32})\/(0|[1-9]\d?)$/.exec(item.url)
   if(!match||+match[2]!==i||(i&&key!==match[1])||!Number.isSafeInteger(item.bytes)||item.bytes<10)return
   const gif=item.type==='image/gif'
   if(gif?(items.length!==1||kind!=='chart'):item.type!=='image/png')return
   key=match[1]
   bytes+=item.bytes
   if(bytes>(gif?65:24)*MB)return
   list.push({url:item.url,type:item.type,bytes:item.bytes})
  }
  return {key,kind,items:list,bytes,ttlMs}
 }
 const remaining=s=>Math.min(s.until-Date.now(),s.end-performance.now())
 function release(s){
  s.request?.abort()
  s.request=null
  if(s.picture){s.picture.onload=s.picture.onerror=null;s.picture.removeAttribute('src');s.picture=null}
  if(s.url){URL.revokeObjectURL(s.url);s.url=null}
  s.files.length=0
 }
 function reset(){
  const s=active
  if(!s)return
  active=null
  clearTimeout(s.timer)
  release(s)
  if(s.node.open)s.node.close()
  s.node.remove()
  if(s.focus?.isConnected)s.focus.focus?.({preventScroll:true})
 }
 function valid(s){
  if(s!==active)return false
  if(remaining(s)>0)return true
  reset()
  return false
 }
 // Stream in one image at a time. Stop as soon as the host exceeds its
 // declared size, including a chunked response without Content-Length.
 async function receive(item,signal){
  const response=await fetch(item.url,{mode:'same-origin',cache:'no-store',redirect:'error',credentials:'same-origin',
   headers:{'X-SL-Report':'1'},referrerPolicy:'no-referrer',signal})
  const len=response.headers.get('content-length')
  const mime=response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  if(!response.ok||response.redirected||mime!==item.type||(len!==null&&+len!==item.bytes))throw Error('Invalid response')
  let blob
  if(response.body?.getReader){
   const reader=response.body.getReader(),chunks=[]
   let size=0
   for(;;){
    const {done,value}=await reader.read()
    if(done)break
    size+=value.byteLength
    if(size>item.bytes||signal.aborted){reader.cancel().catch(()=>{});throw Error('Invalid size')}
    chunks.push(value)
   }
   blob=new Blob(chunks,{type:item.type})
  }else{
   if(len===null)throw Error('Missing length')
   blob=await response.blob()
  }
  if(blob.size!==item.bytes||signal.aborted)throw Error('Incomplete')
  const header=new Uint8Array(await blob.slice(0,8).arrayBuffer())
  const ok=item.type==='image/png'?[137,80,78,71,13,10,26,10].every((v,i)=>header[i]===v):
   /^GIF8[79]a$/.test(String.fromCharCode(...header.slice(0,6)))
  if(!ok)throw Error('Invalid image')
  return blob
 }
 function element(parent,tag,name,text){
  const el=document.createElement(tag)
  if(name)el.className='sl-ri-'+name
  if(text)el.textContent=text
  if(tag==='button')el.type='button'
  parent.append(el)
  return el
 }
 function canShare(files){
  try{return typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&
    typeof File==='function'&&navigator.canShare({files})}
  catch{return false}
 }
 function androidActions(s,aside,index){
  const current=/\bStarLatitudeReports\/1\b/.test(navigator.userAgent)
  if(!current&&!/\bStarLatitudeAndroid\//.test(navigator.userAgent))return false
  const {say,items}=s
  const hint=element(aside,'p','hint',current?
   say('点下方按钮，选择保存或分享当前图片。若链接过期，请在电脑重新发送。','Save or share the current image. If the link expires, send it again from your PC.'):
   say('此版接收器只能预览。请更新安卓接收器，或在系统浏览器重新配对后发送。','Preview only. Update the Android receiver, or pair in a browser and resend from your PC.'))
  hint.setAttribute('role','status')
  if(!current)return true
  const button=element(element(aside,'div','buttons'),'button','primary',say('保存或分享','Save or share'))
  const item=items[index]
  button.onclick=async e=>{
   if(!e.isTrusted||!valid(s)||!button.isConnected||button.disabled||s.index!==index)return
   button.disabled=true
   try{
    // The Android receiver asks again in its own sheet. Do not pass blobs,
    // filenames, arbitrary URLs, actions or a session to the native side.
    const response=await fetch('/.well-known/sl-native-report',{method:'GET',mode:'same-origin',credentials:'same-origin',
     cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:s.request.signal,headers:{
      'X-SL-Report':'1','X-SL-Report-Path':item.url,'X-SL-Report-Type':item.type,'X-SL-Report-Bytes':String(item.bytes)}})
    if(response.status!==202)throw Error('Receiver unavailable')
    if(valid(s)&&button.isConnected)hint.textContent=say('请在系统窗口确认。若需再次发送，请在电脑重新分享。','Confirm on your device. For another transfer, send it again from your PC.')
   }catch{
    if(valid(s)&&button.isConnected)hint.textContent=say('无法打开系统窗口，请在电脑重新发送。','Unable to open the system sheet. Send again from your PC.')
   }finally{button.disabled=false}
  }
  return true
 }
 function showFile(s){
  if(!valid(s))return
  const {say,files,body,title}=s,index=s.index,multiple=files.length>1,file=files[index]
  if(s.url)URL.revokeObjectURL(s.url)
  if(s.picture)s.picture.onload=s.picture.onerror=null
  body.replaceChildren()
  s.url=URL.createObjectURL(file)
  const view=element(body,'div','view')
  const image=s.picture=element(view,'img','picture')
  image.alt=title+' · '+(index+1)+' / '+files.length
  image.onerror=()=>{if(valid(s)&&image===s.picture)failed(s)}
  image.onload=()=>{
   if(valid(s)&&s.picture===image&&s.kind==='report'&&image.naturalHeight>image.naturalWidth*1.2)view.classList.add('sl-ri-long')
  }
  image.src=s.url
  const aside=element(body,'div','aside')
  if(multiple){
   const nav=element(aside,'div','pages')
   const flip=(n,label,mark)=>{
    const btn=element(nav,'button','flip',mark)
    btn.setAttribute('aria-label',label)
    btn.disabled=!files[index+n]
    btn.onclick=()=>{if(valid(s)&&btn.isConnected&&!btn.disabled){s.index+=n;showFile(s)}}
   }
   flip(-1,say('上一页','Previous page'),'‹')
   element(nav,'span','count',(index+1)+' / '+files.length).setAttribute('aria-live','polite')
   flip(1,say('下一页','Next page'),'›')
  }
  if(androidActions(s,aside,index))return
  const singleOK=canShare([file]),allOK=multiple&&canShare(files)
  const guidance=singleOK||allOK?say('可直接保存，或点分享选择应用。','Save to your device or choose an app to share.'):
   say('长按图片存到相册，即可在微信等应用中发送。','Touch and hold the image to save it, then share from Photos or Files.')
  const hint=element(aside,'p','hint',guidance)
  hint.setAttribute('role','status')
  const actions=element(aside,'div','buttons')
  const save=element(actions,'a',singleOK||allOK?'minor':'primary',multiple?say('保存本页','Save page'):say('保存图片','Save image'))
  save.href=s.url
  save.download=s.names[index]
  save.onclick=e=>{
   if(!valid(s)||!save.isConnected){e.preventDefault();return}
   hint.textContent=say('若没看到保存选项，请长按图片存到相册。','No save prompt? Touch and hold the image to save it.')
  }
  function share(label,many){
   const btn=element(actions,'button','primary',label)
   btn.onclick=async()=>{
    if(!valid(s)||!btn.isConnected||s.sharing)return
    s.sharing=true
    try{
     // Keep the original user activation and share only the local files.
     await navigator.share({files:many?[...files]:[file]})
    }catch(err){
     if(valid(s)&&btn.isConnected)hint.textContent=err?.name==='AbortError'?guidance:
      say('系统分享不可用，请保存图片后发送。','Sharing is unavailable. Save the image and send it from Photos or Files.')
    }finally{s.sharing=false}
   }
  }
  if(singleOK)share(multiple?say('分享本页','Share page'):say('系统分享','Share'),false)
  if(allOK)share(say('全部分享','Share all'),true)
  if(!singleOK&&!allOK)element(aside,'span','fallback',say('此浏览器不支持直接分享文件','File sharing is unavailable in this browser.'))
 }
 function failed(s){
  if(!valid(s))return
  release(s)
  s.body.replaceChildren()
  s.node.dataset.step='offer'
  element(s.body,'p','hint',s.say('接收未完成。请检查连接或在电脑上重新发送。','Couldn’t receive this file. Check the connection or send it again from your PC.')).setAttribute('role','alert')
  const actions=element(s.body,'div','buttons')
  element(actions,'button','minor',s.say('关闭','Close')).onclick=()=>{if(valid(s))reset()}
  element(actions,'button','primary',s.say('重试','Retry')).onclick=()=>start(s)
 }
 async function start(s){
  if(!valid(s)||s.request)return
  const {items,say,body}=s
  const job=s.request=new AbortController()
  body.replaceChildren()
  const status=element(body,'p','hint')
  status.setAttribute('role','status')
  const progress=element(body,'progress','progress')
  progress.max=items.length
  progress.setAttribute('aria-label',say('接收进度','Transfer progress'))
  try{
   for(const [index,item]of items.entries()){
    status.textContent=say('接收中','Receiving')+'  '+(index+1)+' / '+items.length
    progress.value=index
    const blob=await receive(item,job.signal)
    if(!valid(s)||s.request!==job)return
    const name='Star-Latitude-'+s.kind+'-'+String(index+1).padStart(2,'0')+(item.type==='image/gif'?'.gif':'.png')
    s.names[index]=name
    s.files.push(typeof File==='function'?new File([blob],name,{type:item.type}):blob)
   }
   s.node.dataset.step='view'
   s.index=0
   showFile(s)
  }catch{if(valid(s)&&s.request===job)failed(s)}
 }
 function offer(packet,language={}){
  const data=validate(packet)
  if(!data||!document.body)return false
  if(active?.key===data.key)return false
  reset()
  const say=(zh,en)=>language?.both?zh+' / '+en:language?.en?en:zh
  const title=say(...kinds[data.kind])
  const parent=document.fullscreenElement||document.webkitFullscreenElement||document.body
  const dialog=typeof window.HTMLDialogElement?.prototype.showModal==='function'
  const node=document.createElement(dialog?'dialog':'div')
  const s=active={...data,node,focus:document.activeElement,files:[],names:[],say,title,
    until:Date.now()+data.ttlMs,end:performance.now()+data.ttlMs}
  node.id='sl-report-inbox'
  node.dataset.step='offer'
  node.dataset.both=language?.both?'yes':'no'
  node.setAttribute('role','dialog')
  node.setAttribute('aria-modal','true')
  node.setAttribute('aria-labelledby','sl-ri-title')
  const panel=element(node,'section','card')
  const bar=element(panel,'header','header')
  element(bar,'span','source',say('配对电脑','Paired PC'))
  const timer=element(bar,'span','timer')
  const close=element(bar,'button','close','×')
  close.setAttribute('aria-label',say('关闭','Close'))
  close.onclick=()=>{if(s===active)reset()}
  const heading=element(panel,'div','heading')
  element(heading,'h2','title',title).id='sl-ri-title'
  const count=data.items.length,size=data.bytes<MB?Math.max(1,Math.round(data.bytes/1024))+' KB':(data.bytes/MB).toFixed(1)+' MB'
  element(heading,'span','spec',(count>1?count+' × ':'')+(data.items[0].type==='image/gif'?'GIF':'PNG')+' · '+size)
  const body=s.body=element(panel,'div','body')
  element(body,'p','hint',say('接收后可预览、保存或分享。到期后需从电脑重新发送。','Receive to preview, save or share. After expiry, send again from your PC.'))
  const actions=element(body,'div','buttons')
  const decline=element(actions,'button','minor',say('不接收','Decline'))
  decline.onclick=close.onclick
  element(actions,'button','primary',say('接收并预览','Receive & preview')).onclick=()=>start(s)
  node.oncancel=e=>{e.preventDefault();close.onclick()}
  node.onkeydown=e=>{
   e.stopPropagation()
   if(e.key==='Escape'){e.preventDefault();close.onclick()}
   if(!dialog&&e.key==='Tab'){
    const targets=[...node.querySelectorAll('button:not(:disabled),a[href]')]
    const i=targets.indexOf(document.activeElement)
    e.preventDefault()
    targets[(i+(e.shiftKey?-1:1)+targets.length)%targets.length]?.focus()
   }
  }
  for(const type of ['pointerdown','pointerup','click','touchstart','touchend'])node.addEventListener(type,e=>e.stopPropagation())
  parent.append(node)
  if(dialog)node.showModal()
  decline.focus({preventScroll:true})
  function tick(){
   if(!valid(s))return
   const ms=Math.max(1,remaining(s)),t=Math.ceil(ms/1000)
   timer.textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
   timer.setAttribute('aria-label',say('剩余时间','Time left')+' '+timer.textContent)
   s.timer=setTimeout(tick,Math.min(ms,1000))
  }
  tick()
  return true
 }
 window.addEventListener('pagehide',reset)
 document.addEventListener('visibilitychange',()=>{if(active)valid(active)})
 window.SLReportInbox=Object.freeze({offer,reset})
})()
