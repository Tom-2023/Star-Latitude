'use strict'
// One-way adapter for the actual title renderer. All timing and type come from overlay.js.
;(()=>{
 const key=location.hash.slice(1),dialog=document.getElementById('obs-sub'),lines=dialog.querySelectorAll('span')
 const cb={}
 window.titles={silent:true,listen:f=>cb.show=f,onZoomTime:f=>cb.zoom=f,onClear:f=>cb.clear=f,onAppearance:f=>cb.look=f,onVolume(){},onTitleMix(){},onPreview(){},ready(){}}
 let refresh,closing
 function fit(){
  if(dialog.hidden)return
  dialog.style.fontSize=''
  const limit=Math.max(70,Math.round(innerHeight*.154))
  const size=parseFloat(getComputedStyle(dialog).fontSize)
  for(let n=size;n>10&&(dialog.offsetHeight>limit||[...lines].some(el=>el.getClientRects().length>1));n--)dialog.style.fontSize=(n-1)+'px'
 }
 addEventListener('resize',fit)
 document.fonts?.ready.then(fit)
 function caption(c){
  clearTimeout(refresh)
  const run=()=>{
   const t=Date.now()-c?.started, row=c?.cues.find(q=>t<q.until)
   if(row&&t>=row.at){lines[0].textContent=row.zh;lines[1].textContent=row.en;dialog.hidden=false;fit()}
   else dialog.hidden=true
   if(row)refresh=setTimeout(run,Math.max(8,(t<row.at?row.at:row.until)-t))
  }
  run()
 }
 function packet([type,data]){
  switch(type){
   case 'ready': case 'appearance': if(data)cb.look?.(data);break
   case 'caption':caption(data);break
   case 'title':cb.show?.(data);break
   case 'zoom': cb.zoom?.(data[0],data[1]);break
   case 'reset':caption(null)
   case 'clear':cb.clear?.(true);break
  }
 }
 async function connect(){
  if(!/^[\da-f]{48}$/.test(key)||closing)return
  let timeout
  try{
   const abort=new AbortController()
   const reset=()=>{clearTimeout(timeout);timeout=setTimeout(()=>abort.abort(),11500)}
   reset()
   const res=await fetch('/events',{headers:{Authorization:'Bearer '+key},cache:'no-store',redirect:'error',credentials:'omit',signal:abort.signal})
   if(res.status===403){closing=true;return}
   if(!res.ok)return
   const reader=res.body.getReader(),decoder=new TextDecoder()
   let buffer=''
   while(!closing){
    const data=await reader.read()
    if(data.done)break
    reset()
    buffer+=decoder.decode(data.value,{stream:true})
    const rows=buffer.split('\n')
    buffer=rows.pop()
    for(const row of rows)if(row)packet(JSON.parse(row))
   }
  }catch{}finally{
   clearTimeout(timeout);packet(['reset'])
   if(!closing)setTimeout(connect,2200)
  }
 }
 addEventListener('pagehide',()=>{closing=true})
 addEventListener('DOMContentLoaded',connect,{once:true})
})()
