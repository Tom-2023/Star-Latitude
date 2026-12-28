// Calibration is visual only. The three destinations share one preference,
// but their appearance and reset controls stay independent.
const destinations=['home','phone','desktop']
const levels={text:[0,100],back:[-40,40],tint:[-100,100]}
function normalize(value){
 return Object.fromEntries(destinations.map(d=>[d,Object.fromEntries(Object.entries(levels).map(([k,[min,max]])=>{
  const x=value?.[d]?.[k]
  return [k,Number.isInteger(x)?Math.max(min,Math.min(max,x)):0]
 }))]))
}
const key=JSON.stringify
const blend=(base,amount,light)=>amount?'color-mix(in srgb,'+base+', '+(light?'black':'white')+' '+amount+'%)':base
// Composite two translucent fills into a single background color. No filters
// over content, screenshots, pairing or payment codes, or warning indicators.
function wash({back,tint},light){
 const alpha=Math.abs(back)/40*(back<0 ? .32-.18*light : .096+.264*light)
 const hue=Math.abs(tint)/100*(.082+.063*light)
 const sum=alpha+(1-alpha)*hue
 if(!sum)return 'transparent'
 const rgb=(tint<0?[62,166,255]:[255,148,50]).map(v=>Math.round((v*hue*(1-alpha)+(back>0?255:0)*alpha)/sum))
 return 'rgba('+rgb.join(',')+','+sum.toFixed(4)+')'
}
const illustration=`<svg class="dt-orbit" viewBox="0 0 320 250" fill="none" aria-hidden="true">
 <defs><linearGradient id="dt-horizon" x1="0" x2="1" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".37"/><stop offset=".46" stop-color="currentColor" stop-opacity=".12"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient><clipPath id="dt-disc"><circle cx="191" cy="118" r="71"/></clipPath></defs>
 <g stroke="currentColor" stroke-width=".8"><circle cx="191" cy="118" r="109" stroke-dasharray="1 10" opacity=".77"/><path d="M191 0v28m0 181v29M55 118h26m200 0h32" opacity=".65"/>
 <g transform="rotate(-26 191 118)">
 <ellipse cx="191" cy="118" rx="126" ry="30" opacity=".32"/>
 <circle cx="191" cy="118" r="71" fill="url(#dt-horizon)" stroke-opacity=".85"/>
 <g clip-path="url(#dt-disc)" opacity=".24">${Array.from({length:23},(_,i)=>'<path d="M110 '+(42+7*i)+'q73 '+(31-i*1.4)+' 159 0"/>').join('')}</g>
 <path d="M65 118a126 30 0 0 0 252 0M78 118a113 24 0 0 0 226 0"/><circle cx="272" cy="141" r="3" fill="currentColor"/>
 <circle cx="189" cy="9" r="2.6" fill="currentColor"/></g>
 <path d="M221 71h20l21-21h38m-7-5h7v7" opacity=".75"/></g></svg>`
const devices=[
 ['home','主程序','Main app','M3 4h18v16H3zM3 9h18M8 9v11'],
 ['phone','手机仪表','Phone instruments','M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2M10 18h4'],
 ['desktop','副屏','Second display','M2 4h20v13H2zM8 21h8m-4-4v4']
]
const params=[
 ['text','文字对比度','Text contrast','原样','Original','增强','Stronger'],
 ['back','背景明暗','Background','暗','Darker','亮','Brighter'],
 ['tint','背景色温','Color temperature','冷','Cooler','暖','Warmer']
]
const number=x=>x>0?'+'+x:String(x)
export function displayCalibration(node,prefs,z){
 const root=document.documentElement
 const $=s=>node.querySelector(s)
 let current='home',draft=normalize(),saved=key(draft),pending,echo,timer,drag,language,mode='',base,flow
 let note='',queued=false
 node.innerHTML=`<div role="group" class="dt-devices">${devices.map(([id,,,icon])=>`<button type="button" data-destination="${id}" aria-controls="dt-parameters" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icon}"/></svg><span></span></button>`).join('')}</div>
 <section class="dt-console">
  <div class="dt-stage">
   <div class="dt-frame" aria-hidden="true">${illustration}
    <header><b>SL</b><span></span></header>
    <div class="dt-readout"><span></span><b>12<span>:</span>48</b></div>
    <div class="dt-meta"><span></span><i></i><span>UTC</span></div>
   </div>
   <p class="dt-description" id="dt-description"></p>
  </div>
  <div id="dt-parameters" role="group" aria-describedby="dt-description">
   ${params.map(([k])=>`<div class="dt-control"><label for="dt-${k}"></label><output for="dt-${k}"></output><input type="range" id="dt-${k}" min="${levels[k][0]}" max="${levels[k][1]}" step="1" value="0"><span class="dt-min"></span><span class="dt-max"></span></div>`).join('')}
   <div class="dt-actions"><span role="status"></span><button type="button" class="secondary"></button></div>
  </div>
 </section>
 <div class="dt-saving">
  <div><b id="dt-low-label"></b><p id="dt-low-note"></p></div>
  <button type="button" id="dt-low" role="switch" aria-checked="false" aria-labelledby="dt-low-label" aria-describedby="dt-low-note"><i></i></button>
 </div>
 <dialog id="dt-full-dialog" aria-labelledby="dt-confirm-title" aria-describedby="dt-confirm-copy">
  <form method="dialog">
   <h2 id="dt-confirm-title"></h2><p id="dt-confirm-copy"></p>
   <footer><button type="submit" value="cancel" autofocus></button><button type="submit" value="full" class="hot"></button></footer>
  </form>
 </dialog>`
 const pad=$('#dt-parameters'),frame=$('.dt-frame'),reset=$('.dt-actions button'),message=$('.dt-actions [role=status]')
 const controls=params.map(([k])=>$('#dt-'+k))
 const buttons=devices.map(([d])=>$('[data-destination='+d+']'))
 const low=$('#dt-low')
 let lowActive=false
 function syncLow(v){
  lowActive=v===true
  const flag=lowActive?'on':'off'
  if(root.dataset.lowMemory!==flag)root.dataset.lowMemory=flag
  low.setAttribute('aria-checked',String(lowActive))
  low.setAttribute('aria-haspopup',lowActive?'dialog':'false')
 }
 const notice=$('#dt-full-dialog')
 function confirmFull(){
  return new Promise(resolve=>{
   notice.returnValue=''
   const done=()=>resolve(notice.returnValue==='full')
   notice.addEventListener('close',done,{once:true})
   try{notice.showModal()}catch{notice.removeEventListener('close',done);resolve(false)}
  })
 }
 low.onclick=async()=>{
  if(low.disabled||notice.open)return
  const previous=lowActive
  if(previous&&(!await confirmFull()||!lowActive||low.disabled||node.closest('[hidden]')))return
  low.disabled=true;syncLow(!previous)
  try{
   if(await prefs.change('lowMemory',!previous)===false)throw Error('save')
  }catch{
   syncLow(previous);say('error')
  }finally{low.disabled=false}
 }
 const screen=document.getElementById('console')
 // A dark/light glass switch changes the foreground before the WebGL backdrop
 // finishes interpolating. Use its existing daylight signal during the blend.
 const observer=new MutationObserver(veil)
 function veil(){
  const daylight=flow?.style.getPropertyValue('--sl-day')
  // Automatic glass has a continuous sky. Never flip a black overlay to
  // white at 07:00 or 19:00 when the user's calibration is non-zero.
  const auto=root.dataset.glassChoice==='auto'
  if(auto&&daylight&&(draft.home.back||draft.home.tint))
   root.style.setProperty('--dt-wash',wash(draft.home,Number(daylight)))
  const mismatch=!auto&&daylight?(base.light?1-Number(daylight):Number(daylight)):0
  const alpha=Math.max(0,Math.min(.73,mismatch*.79))
  if(alpha>.01){
   screen.style.setProperty('--dt-veil','rgba('+(base.light?'235,246,255':'9,15,22')+','+alpha.toFixed(3)+')')
   screen.toggleAttribute('data-dt-shift',true)
  }else if(screen.hasAttribute('data-dt-shift')){
   screen.removeAttribute('data-dt-shift');screen.style.removeProperty('--dt-veil')
  }
 }
 function palette(){
  const name=[root.dataset.skin,root.dataset.tone,root.dataset.glassChoice,root.classList.contains('sl-flow-on')].join('/')
  if(name===mode)return
  mode=name
  // Sample original theme tokens on the root. Calibrated foreground values
  // are scoped below it so auto day/night never re-samples its own changes.
  const style=getComputedStyle(root)
  const get=k=>style.getPropertyValue('--'+k).trim()
  base={light:root.dataset.skin==='glass'&&root.dataset.tone==='mist',ink:get('ink'),dim:get('dim'),panel:get('panel'),sheet:get('sheet-ink'),fine:get('sheet-muted')}
  show()
 }
 function paint(){
  if(!base)return
  const {light,ink,dim,sheet,fine}=base,home=draft.home,value=draft[current]
  const apply=(target,name,value)=>{if(target.style.getPropertyValue(name)!==value)target.style.setProperty(name,value)}
  const attr=(name,on)=>{if(root.hasAttribute(name)!==on)root.toggleAttribute(name,on)}
  attr('data-tune-surface',!!(home.back||home.tint))
  attr('data-tune-type',home.text>0)
  apply(root,'--dt-wash',wash(home,light))
  apply(root,'--dt-ink',blend(ink,home.text,light))
  apply(root,'--dt-dim',blend(dim,home.text,light))
  // Dawn's modal surfaces carry white lettering even though the surrounding
  // canvas is light. Extra contrast should lift that lettering toward white.
  apply(root,'--dt-sheet',blend(sheet||ink,home.text,false))
  apply(root,'--dt-fine',blend(fine||dim,home.text,false))
  const canvas=(home.back||home.tint||home.text)&&root.classList.contains('sl-flow-on')?document.querySelector('.sl-flow-field'):null
  if(canvas!==flow){
   observer.disconnect();flow=canvas
   if(flow)observer.observe(flow,{attributes:true,attributeFilter:['style']})
  }
  veil()
  const day=current==='home'&&light
  frame.classList.toggle('dt-day',day)
  apply(frame,'--dt-surface',wash(value,day))
  apply(frame,'--dt-readable',blend(current==='home'?ink:'#e4f4fa',value.text,day))
  apply(frame,'--dt-detail',blend(current==='home'?dim:'#a9c2cf',value.text,day))
 }
 function say(value){
  note=value
  message.textContent=({error:z('保存失败，请重试','Could not save. Try again.'),saved:z('已保存','Saved'),saving:z('正在保存','Saving…')})[value]||''
  message.classList.toggle('dt-error',value==='error')
 }
 function show(){
  if(!base)return
  const name=z(...devices.find(row=>row[0]===current).slice(1,3))
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.destination===current)))
  pad.ariaLabel=name
  frame.dataset.screen=current
  $('.dt-frame header span').textContent=z('效果预览','PREVIEW')
  $('.dt-readout>span').textContent=z('当地时间','Local time')
  $('.dt-meta span').textContent=z('奥里森 · 十字军','Orison · Crusader')
  $('.dt-description').textContent=current==='home'?z('直接在主程序上查看效果。调整只影响界面，不改变系统屏幕亮度。','Changes appear here as you adjust. System brightness stays the same.'):
   current==='desktop'?z('适用于副屏模式，包括用作副屏的手机。示意图仅供对照，以设备显示为准。','Includes phones in second display mode. Check the result on your device.'):
   z('适用于手机仪表模式。示意图仅供对照，以手机上的实际效果为准。','For phone instruments. Check the result on your phone.')
  $('#dt-low-label').textContent=z('轻量模式 · 所有屏幕','Lightweight mode · All displays')
  $('#dt-low-note').textContent=z('关闭流光、玻璃折射和持续扫描等装饰，保留皮肤配色、实时数据和告警。关掉此开关可切回全量模式。','Turns off animated backgrounds, refraction and decorative scans. Theme colors, live data and alerts stay on. Switch off to return to Full mode.')
  $('#dt-confirm-title').textContent=z('切换到全量模式？','Switch to Full mode?')
  $('#dt-confirm-copy').textContent=z('将按当前皮肤恢复动态背景、玻璃模糊与反光、仪表扫描和高分辨率动画。这些效果会增加 CPU、GPU 和内存开销。游戏帧率不稳或正在使用多块屏幕时，建议保持轻量。','Your theme’s moving background, blur, reflections, instrument scans and higher-resolution animations will return. These effects can increase CPU, GPU and memory use. For multiple displays or uneven frame rates, consider staying in Lightweight mode.')
  notice.querySelector('[value=cancel]').textContent=z('保持轻量','Stay in Lightweight mode')
  notice.querySelector('[value=full]').textContent=z('开启全量','Enable Full mode')
  reset.textContent=z('恢复本屏默认值','Reset this display')
  update()
 }
 function update(){
  for(let i=0;i<params.length;i++){
   const [k]=params[i],input=controls[i],v=draft[current][k]
   const value=k==='text'?v+'%':number(v)
   if(+input.value!==v)input.value=v
   if(input.getAttribute('aria-valuetext')===value)continue
   input.setAttribute('aria-valuetext',value)
   input.style.setProperty('--dt-progress',(v-levels[k][0])/(levels[k][1]-levels[k][0])*100+'%')
   input.parentElement.querySelector('output').value=value
  }
  reset.disabled=!Object.values(draft[current]).some(Boolean)
  paint()
 }
 function translate(){
  $('.dt-devices').ariaLabel=z('调整哪块显示','Select a display')
  buttons.forEach((b,i)=>b.querySelector('span').textContent=z(devices[i][1],devices[i][2]))
  controls.forEach((b,i)=>{
   const [,cn,en,min,minEn,max,maxEn]=params[i],row=b.parentElement
   row.querySelector('label').textContent=z(cn,en)
   row.querySelector('.dt-min').textContent=z(min,minEn)
   row.querySelector('.dt-max').textContent=z(max,maxEn)
  })
  say(note)
 }
 function schedule(){
  clearTimeout(timer)
  timer=setTimeout(flush,320)
 }
 async function flush(){
  clearTimeout(timer);timer=0
  if(pending){queued=true;return}
  const next=key(draft)
  if(next===saved){if(note==='saving')say('');return}
  const tx=pending={next,seen:false}
  let ok=false
  say('saving')
  try{ok=await prefs.change('displayTune',JSON.parse(next))!==false}catch{}
  pending=null
  if(ok){
   saved=next
   echo=tx.seen?null:{next,until:Date.now()+2000}
   if(!drag&&key(draft)===saved)say('saved')
  }else if(key(draft)===next&&!drag){
   draft=JSON.parse(saved);say('error');show()
  }
  if(queued){queued=false;if(!drag)void flush()}
 }
 function input(k,elem){
  draft[current][k]=Number(elem.value)
  if(note)say('')
  update()
  if(!drag)schedule()
 }
 controls.forEach((el,i)=>{
  const [k]=params[i]
  el.onpointerdown=ev=>{if(ev.button===0){drag=el;clearTimeout(timer);timer=0}}
  el.oninput=()=>input(k,el)
  el.onchange=()=>{if(drag===el){drag=null;void flush()}else schedule()}
 })
 function endDrag(){if(drag){drag=null;schedule()}}
 window.addEventListener('pointerup',endDrag)
 window.addEventListener('pointercancel',endDrag)
 window.addEventListener('blur',()=>{drag=null;void flush()})
 window.addEventListener('pagehide',()=>{drag=null;void flush()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){drag=null;void flush()}})
 buttons.forEach(b=>{b.onclick=()=>{
  if(current===b.dataset.destination)return
  current=b.dataset.destination
  say('');show()
 }})
 reset.onclick=()=>{draft[current]=normalize()[current];drag=null;show();void flush()}
 new MutationObserver(palette).observe(root,{attributes:true,attributeFilter:['data-tone','data-glass-choice','data-skin','class']})
 return {flush,render(state){
  if(!low.disabled)syncLow(state.lowMemory)
  let refresh=false
  if(language!==state.ui){language=state.ui;translate();refresh=true}
  const incoming=normalize(state.displayTune),id=key(incoming)
  if(pending&&pending.next===id)pending.seen=true
  if(echo&&(echo.next===id||Date.now()>=echo.until))echo=null
  if(!drag&&!timer&&!pending&&!echo&&id!==saved){
   draft=incoming;saved=id;refresh=true
  }
  palette()
  if(refresh)show()
 }}
}
