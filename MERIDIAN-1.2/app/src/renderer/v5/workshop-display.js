// Isolated community playback on local and paired secondary displays only.
// The existing cockpit remains mounted, so closing does not reset the HUD.
;(()=>{
'use strict'
let active=null,pending=null,watch=0,last=0
const live=()=>!document.hidden&&document.body?.dataset.mode==='live'&&!window.mobileMode?.demo&&
 window.latitudeUnit!=='phone'&&(document.body.dataset.device!=='mobile'||window.latitudeUnit==='desktop')
function stop(){
 clearInterval(watch);watch=0;pending=null
 if(!active)return
 const previous=active
 active=null
 previous.movie?.stop()
 previous.root.remove()
}
function receive(packet){
 if(packet?.op==='stop'){stop();return}
 if(packet?.op==='disable'){
  if(packet.ids?.includes(active?.id||pending?.work?.id))stop()
  return
 }
 if(!live()||active||pending||packet?.op!=='play'||
    !['arrival','boarding','contract'].includes(packet.event)||
    packet.work?.kind!=='story'||!/^[0-9a-f]{32}$/.test(packet.work.id))return
 const since=performance.now()
 pending={since,work:packet.work,event:packet.event,reserved:packet.reserved}
 last=since
 watch=setInterval(()=>{
  if(!live()||performance.now()-last>2600||active&&performance.now()-active.since>150000)stop()
 },650)
}
function show(work,still){
 const en=!!window.StarDisplay?.en
 const el=(name,style,value)=>{
  const item=document.createElement(name)
  item.style.cssText=style
  if(value)item.textContent=value
  return item
 }
 const color=work.theme==='pearl'?['#f0f4f5','#122b40','#005a87']:work.theme==='amber'?['#180f0c','#fff3df','#ffc06b']:['#04121f','#ecf9ff','#78e2ff']
 const root=el('section','position:fixed;z-index:760;inset:0;display:grid;grid-template-rows:auto minmax(0,1fr);isolation:isolate;box-sizing:border-box;overflow:hidden;pointer-events:auto;touch-action:manipulation;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)')
 root.className='sl-workshop-film'
 root.setAttribute('role','region')
 root.setAttribute('aria-label',en?'Community briefing':'共创简报')
 root.style.background=color[0];root.style.color=color[1]
 const bar=el('div','display:flex;align-items:center;justify-content:space-between;padding:3px clamp(10px,2vw,38px);gap:8px;font:600 clamp(11px,1.5vmin,17px) B,"Microsoft YaHei UI",sans-serif;border-bottom:1px solid '+color[2]+'55')
 const info=el('span','letter-spacing:.08em;color:'+color[2],en?'WORKSHOP   /   SIMULATION':'共创剧情  /  场景示意')
 const close=el('button','position:static;display:block;flex:none;width:auto;height:auto;min-height:34px;min-width:64px;padding:6px 15px;border:1px solid '+color[2]+'88;background:'+color[2]+'13;color:'+color[2]+';font:inherit;white-space:nowrap;cursor:pointer;border-radius:5px',en?'Close  ×':'关闭  ×')
 const stage=el('div','min-width:0;min-height:0;width:100%;height:100%;overflow:hidden')
 close.type='button'
 close.setAttribute('data-workshop-close','')
 close.onclick=e=>{e.stopPropagation();stop()}
 for(const name of ['click','pointerdown','touchstart'])root.addEventListener(name,e=>e.stopPropagation())
 bar.append(info,close);root.append(bar,stage)
 document.body.append(root)
 pending=null
 const state={root,id:work.id,since:performance.now()}
 active=state
 try{
  state.movie=window.SLWorkshopPlayer?.mount(stage,work,{en,still,onEnd:()=>{if(active===state)stop()}})
  if(!state.movie){stop();return}
  if(!still&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)root.animate?.([
   {opacity:.08,transform:'scale(.98)'},{opacity:1,transform:'scale(1)'}
  ],{duration:280,easing:'cubic-bezier(.2,.75,.33,1)'})
 }catch{stop()}
}
function tick(m,{still,urgent,travel,hold=false}={}){
 if(!active&&!pending)return
 last=performance.now()
 if(!live()||!m?.ship||!m?.flags?.hasVehicle||m?.source!=='live'||m.context?.menuOpen||urgent||travel||
    Number.isFinite(m.defense?.hull)&&m.defense.hull<=10||window.SLMissionFilm?.current||
    window.StrikeBrief?.current||window.CommandTour?.state?.()?.active||document.querySelector('dialog[open]')){
  stop();return
 }
 const intro=typeof ShipBoot!=='undefined'&&ShipBoot.presenting
 if(active){if(intro||hold)stop();return}
 if(pending.reserved&&window.SLStories?.eligible(pending.reserved,m)){stop();return}
 if(last-pending.since>20000||pending.event==='boarding'&&m.context?.motion!=='SEATED'){stop();return}
 if(!intro&&!hold)show(pending.work,still)
}
window.addEventListener('keydown',e=>{
 if(active&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();stop()}
},true)
window.addEventListener('pagehide',stop)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
window.SLWorkshopDisplay=Object.freeze({tick,stop,receive})
})()
