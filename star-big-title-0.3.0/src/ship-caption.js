'use strict'
const main=document.querySelector('main'),slots=main.querySelectorAll('span')
let timer
window.shipSpeech.on(line=>{
 clearTimeout(timer)
 let shown
 function tick(){
  const t=Date.now()-line.started
  const item=line.cues.find(c=>c.at<=t&&t<c.until)
  if(shown!==item){
   shown=item
   if(item){
    slots[0].textContent=item.zh;slots[1].textContent=item.en
    main.style.fontSize=''
    main.hidden=false
    const size=parseFloat(getComputedStyle(main).fontSize)
    for(let n=size;n>10&&(main.offsetHeight>innerHeight||[...slots].some(el=>el.getClientRects().length>1));n--)main.style.fontSize=(n-1)+'px'
   }
  }
  main.hidden=!item
  const next=item?.until??line.cues.find(c=>c.at>t)?.at
  if(Number.isFinite(next))timer=setTimeout(tick,Math.max(8,next-t))
 }
 if(line)tick();else main.hidden=true
})
