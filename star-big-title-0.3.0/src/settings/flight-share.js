import {chartLook,insignia} from './flight-poster.js'

// Standalone PNG. Only the visible ticket and date go in, even if the
// player has not flown or the open flight report contains account data.
export function ticketImage(item,z){
 const canvas=document.createElement('canvas')
 const W=1080,H=1080,c=canvas.getContext('2d')
 canvas.width=W;canvas.height=H
 const [base,deep,ink,dim,accent,fire]=chartLook('theme')
 const bg=c.createLinearGradient(0,0,W,H)
 bg.addColorStop(0,deep);bg.addColorStop(.65,base);bg.addColorStop(1,deep)
 c.fillStyle=bg;c.fillRect(0,0,W,H)
 const light=c.createRadialGradient(540,326,4,540,326,550)
 light.addColorStop(0,accent+'42');light.addColorStop(.68,accent+'09');light.addColorStop(1,accent+'00')
 c.fillStyle=light;c.fillRect(0,0,W,H)
 const font=(size,bold)=>{c.font=bold+' '+size+'px "Google Sans Variable","Segoe UI","Microsoft YaHei UI",sans-serif'}
 const text=(s,x,y,size,color=ink,bold=570,w=934,align='center')=>{
  font(size,bold);c.textAlign=align;c.fillStyle=color;c.fillText(s,x,y,w)
 }
 const ray=(x,y,u,v,color,width=2)=>{
  c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 for(let i=1;i<=88;i++){
  const x=60+960*(i*.618%1),y=148+332*(i*.357%1)
  c.beginPath();c.fillStyle=ink+(i%3?'64':'b6');c.arc(x,y,i%3===2?2:1,0,2*Math.PI);c.fill()
 }
 c.save();c.translate(540,316)
 for(const [a,b,r] of [[296,46,-.26],[377,79,.135],[128,128,0],[150,150,0]]){
  c.strokeStyle=accent+'90';c.lineWidth=2;c.beginPath();c.ellipse(0,0,a,b,r,0,2*Math.PI);c.stroke()
 }
 for(let i=0;i<72;i++){
  c.rotate(Math.PI/36)
  ray(0,-159,0,i%6?-165:-182,i%6?accent+'8e':ink,i%6?2:4)
 }
 c.fillStyle=fire;c.beginPath();c.arc(277,-86,9,0,Math.PI*2);c.fill()
 c.fillStyle=ink;c.beginPath()
 for(let i=0;i<8;i++){
  const r=i%2?20:i%4?67:113
  c.lineTo(r*Math.sin(i*Math.PI/4),-r*Math.cos(i*Math.PI/4))
 }
 c.fill();c.restore()
 insignia(c,54,37,71,accent,ink,fire)
 text(z('星纬　/　今日航签','STAR LATITUDE   /   DAILY DRAW'),142,84,31,ink,650,560,'left')
 text(item.day,1016,84,28,dim,570,255,'right')
 text('Nº '+item.code+'    /    '+item.rank,540,551,35,accent,630)
 text(item.title,540,659,77,ink,670)
 const words=z(true,false)?Array.from(item.line):item.line.split(/(?<=\s)/)
 function wrap(size){
  font(size,515)
  if(c.measureText(item.line).width>890){
   const pairs=[]
   for(let i=1;i<words.length;i++){
    const left=words.slice(0,i).join('').trim(),right=words.slice(i).join('').trim()
    if(/^[，。！？；：、」…]/.test(right))continue
    const a=c.measureText(left).width,b=c.measureText(right).width
    if(Math.max(a,b)<890)pairs.push({lines:[left,right],score:Math.abs(a-b)-(/[。！？；」.!?”]/.test(left.slice(-1))?236:0)})
   }
   if(pairs.length)return pairs.sort((a,b)=>a.score-b.score)[0].lines
  }
  const lines=[]
  let line=''
  for(const word of words){
   if(line&&c.measureText(line+word).width>889&&!/^[，。！？；：、」…]/.test(word)){lines.push(line.trim());line=''}
   line+=word
  }
  lines.push(line.trim());return lines
 }
 let size=40,lines=wrap(size)
 while(lines.length>4&&size>24)lines=wrap(--size)
 lines.forEach((line,i)=>text(line,540,813+(i-(lines.length-1)/2)*size*1.48,size,ink,515))
 ray(66,963,1014,963,dim+'69')
 text(z('星际公民','STAR CITIZEN'),66,1025,28,ink,645,276,'left')
 text('github.com/Tom-2023/Star-Latitude',1014,1025,25,dim,560,651,'right')
 return canvas
}

const png=async canvas=>{
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 if(!blob)throw Error('PNG')
 return new Uint8Array(await blob.arrayBuffer())
}

// These are explicit, local actions. No automatic clipboard, network or
// external program calls when the user previews a card or finishes a draw.
export function flightShare({api,z,el,button,flash}){
 let dialog,saving=false
 const failed=()=>z('未能保存  请检查可用空间和保存位置后重试','Could not save. Check the location and available space, then try again.')
 const saved=(r,gif=false)=>r?.canceled?z('已取消保存','Save canceled.'):!r?.ok?failed():
  r.revealed===false?z('已保存到所选位置','Saved to the selected folder.'):gif?z('动图已保存  可把 GIF 文件拖入聊天窗口','GIF saved. Drag the file into a chat to share it.'):z('图片已保存到所选位置','Image saved to the selected folder.')
 async function save(kind,canvas,notice=flash){
  if(saving)return
  saving=true
  try{
   const bytes=await png(canvas)
   const reply=await api.flightReports('export',{kind,sheets:[bytes]})
   notice(saved(reply))
  }catch{notice(failed())}finally{saving=false}
 }
 function open({kind,title,canvas,note,makeGif,variants,change}){
  if(dialog)return
  const dlg=el('dialog',null,'fd-sheet fs-sheet')
  dialog=dlg
  const frame=el('canvas'),header=el('div',null,'fd-top')
  let snapshot
  function refresh(source){
   frame.width=source.width;frame.height=source.height
   frame.getContext('2d').drawImage(source,0,0)
   // Snapshot the original canvas. A second GPU surface can change translucent pixels.
   snapshot=png(source).catch(()=>null)
  }
  refresh(canvas)
  frame.setAttribute('role','img');frame.setAttribute('aria-label',title)
  const heading=el('strong',title)
  heading.id='fs-heading';dlg.setAttribute('aria-labelledby',heading.id)
  const close=button(z('关闭','Close'),()=>dlg.close())
  close.dataset.shareClose=''
  header.append(heading,close)
  const view=el('div',null,'fs-preview')
  view.append(frame)
  const intro=el('p',note,'fs-note')
  const status=el('p','','fs-status')
  status.setAttribute('role','status');status.setAttribute('aria-live','polite')
  const primary=el('div',null,'fs-actions'),extra=el('div',null,'fs-actions fs-extras')
  const prompt=el('p',z('点击平台会复制图片并尝试打开应用或网页。请自行粘贴或选图发布。','Choose a platform to copy the image and open the app or site. Paste it or select a saved file.'),'fs-directions')
  status.textContent=z('仅预览，未发送任何内容。','Preview only. Nothing has been sent.')
  let busy=false,bytes,gif
  const controls=[]
  if(variants&&change){
   const bar=el('div',null,'fs-options')
   for(const {key,title,choices,value} of variants){
    const group=el('div',null,'fs-choice')
    group.setAttribute('role','group');group.setAttribute('aria-label',title)
    for(const [id,text] of choices){
     const item=el('label'),input=el('input')
     input.type='radio';input.name='share-'+key;input.value=id;input.checked=value===id
     input.dataset.shareFormat=key
     input.onchange=()=>{
      if(busy||!input.checked)return
      const info=change(key,id)
      gif=bytes=null;makeGif=info.makeGif
      refresh(info.canvas)
      status.textContent=z('预览已更新  图片与动图均使用此版式','Preview updated. This layout applies to the PNG and GIF.')
     }
     item.append(input,el('span',text));group.append(item);controls.push(input)
    }
    bar.append(group)
   }
   view.append(bar)
  }
  function action(box,id,label,css='secondary'){
   const b=button(label,()=>run(id),css);b.dataset.shareAction=id
   controls.push(b);box.append(b);return b
  }
  action(primary,'save',z('保存到本地','Save locally'),'hot')
  action(primary,'copy',z('复制图片','Copy image'))
  action(primary,'phone',z('转到手机','Send to phone'))
  const platforms=el('div',null,'fs-actions fs-platforms')
  const apps={qq:'QQ',wechat:z('微信','WeChat'),xhs:z('小红书','Xiaohongshu'),x:'X',bilibili:z('哔哩哔哩','Bilibili'),douyin:z('抖音','Douyin'),facebook:'Facebook',reddit:'Reddit'}
  for(const [id,label] of Object.entries(apps))action(platforms,id,label)
  const videos=el('div',null,'fs-actions fs-video')
  const videoNote=el('p',z('视频投稿需另选视频文件。可先保存素材制作视频，或转手机使用应用。','For video posts, turn this image into a video first or use the app on your phone.'),'fs-directions')
  action(videos,'youtube','YouTube Studio ↗')
  action(videos,'tiktok','TikTok Studio ↗')
  if(makeGif){
   extra.append(el('b',z('完整动图','Full animation')))
   action(extra,'saveGif',z('保存 GIF','Save GIF'))
   action(extra,'phoneGif',z('动图转手机','Send GIF to phone'))
  }
  const live=()=>dialog===dlg&&dlg.open
  const tell=msg=>{if(live())status.textContent=msg}
  const phoneError=reason=>({
   offline:z('手机未连接  请在「连接与启动 → 设备配对」连接手机仪表后重试','Phone offline. Open Connect → Pair devices and connect the phone dashboard.'),
   busy:z('连接正忙  请稍后重试','The connection is busy. Try again shortly.'),
   size:z('文件超过传输上限  请保存到本地或选择较短的航程','File too large. Save locally or choose a shorter journey.'),
   expired:z('传送已过期  请重新发送','Transfer expired. Try sending again.'),
   unsupported:z('手机端暂不支持此格式  请先保存到本地','The phone can’t receive this format. Save it locally instead.'),
   format:z('无法读取文件  请重新生成','Could not read the file. Generate it again.')
  })[reason]||z('未能传到手机  请检查连接或保存到本地','Transfer failed. Check your phone connection or save locally.')
  const copyFail=()=>z('复制失败  请保存到本地后将图片拖入聊天窗口','Could not copy. Save locally and drag the file into a chat.')
  async function run(id){
   if(busy||!live())return
   busy=true;for(const b of controls)b.disabled=true
   const animated=id==='saveGif'||id==='phoneGif',phone=id==='phone'||id==='phoneGif'
   const client=apps[id]
   const video=id==='youtube'?'YouTube Studio':id==='tiktok'?'TikTok Studio':''
   const videoFail=()=>z('未能打开 '+video+'  请从浏览器手动进入','Could not open '+video+'. Please open it in your browser.')
   try{
    if(video){
     const r=await api.flightReports('export',{shareTo:id})
     return tell(r?.ok?z('已请求打开 '+video+'  请自行选择视频  没有上传任何文件','Opening '+video+'. Choose a video there. Nothing was uploaded.'):videoFail())
    }
    if(animated){
     if(!gif){
      const progress=p=>tell(z('正在生成动图  ','Creating GIF  ')+Math.round(p*100)+'%')
      progress(0);gif=await makeGif(progress,live)
      if(!gif)return tell(z('动图未生成  请重试','Could not create the GIF. Try again.'))
     }
    }else{
     bytes??=await snapshot
     if(!bytes)throw Error('PNG')
    }
    if(!live())return
    const payload=animated?{kind,gif}:{kind,sheets:[bytes]}
    if(phone){
     tell(z('等待已配对的手机响应','Waiting for the paired phone…'))
     const r=await api.flightReports('sendPhone',payload)
     return tell(r?.ok?z('已发起传送  请在手机仪表上于 2 分钟内确认保存或分享','Transfer started. Confirm on your phone within 2 minutes to save or share.'):phoneError(r?.reason))
    }
    if(id==='save'||id==='saveGif')return tell(saved(await api.flightReports('export',payload),animated))
    const r=await api.flightReports('export',{copyImage:bytes,...(client?{shareTo:id}:{})})
    if(!r?.ok||!r.copied)return tell(copyFail())
    if(!client)return tell(z('图片已复制。在聊天窗口按 Ctrl + V 粘贴。','Image copied. Press Ctrl + V in a chat to paste.'))
    if(!['qq','wechat'].includes(id))return tell(r.opened?
     z('图片已复制。请在 '+client+' 粘贴。若不支持粘贴，请保存到本地再选图。','Image copied. Paste it on '+client+' or save locally and select the file.'):
     z('图片已复制。未能打开 '+client+'，请手动进入或保存到本地。','Image copied. Could not open '+client+'. Open it manually or save locally.'))
    tell(r.opened?z('图片已复制。请在'+client+'聊天中按 Ctrl + V 粘贴发送。','Image copied. Press Ctrl + V in a '+client+' chat to paste it, then send.'):
     z('图片已复制。未能自动打开'+client+'，请手动打开聊天窗口粘贴或保存到本地。','Image copied. Could not launch '+client+'. Open a chat to paste it, or save locally.'))
   }catch{
    tell(video?videoFail():client||id==='copy'?copyFail():phone?phoneError():failed())
   }finally{
    busy=false;for(const b of controls)b.disabled=false
   }
  }
  const body=el('div',null,'fs-body'),panel=el('div',null,'fs-controls')
  panel.append(intro,primary)
  if(makeGif)panel.append(extra)
  panel.append(prompt,platforms,videoNote,videos,status)
  body.append(view,panel);dlg.append(header,body)
  dlg.onclose=()=>{
   if(dialog===dlg)dialog=null
   frame.width=1;bytes=gif=null;dlg.remove()
  }
  document.body.append(dlg);dlg.showModal()
 }
 return {open,save,busy:()=>!!dialog||saving,close:()=>dialog?.close()}
}
