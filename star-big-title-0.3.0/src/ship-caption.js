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
    // Keep the spoken script intact. Only the game overlay uses silent pauses.
    slots[0].textContent=item.zh.replace(/[，。！？、；：,…!?;]+/gu,'　').trim()
    slots[1].textContent=item.en
    main.style.fontSize=''
    main.hidden=false
    const size=parseFloat(getComputedStyle(main).fontSize)
    for(let n=size;n>10&&(main.offsetHeight>innerHeight||[...main.children].some(el=>el.scrollWidth>el.clientWidth+1)||[...slots].some(el=>el.getClientRects().length>1));n--)main.style.fontSize=(n-1)+'px'
   }
  }
  main.hidden=!item
  const next=item?.until??line.cues.find(c=>c.at>t)?.at
  if(Number.isFinite(next))timer=setTimeout(tick,Math.max(8,next-t))
 }
 if(!line){main.hidden=true;return}
 const b=main.querySelectorAll('b')
 b[0].textContent=(line.nameZh||'伊森')+(line.maker?'：':'')
 b[1].textContent=(line.nameEn||'Eason')+(line.maker?':':'')
 main.style.setProperty('--speaker',line.color||'#ffda83')
 main.classList.toggle('fleet',!!line.maker)
 tick()
})
