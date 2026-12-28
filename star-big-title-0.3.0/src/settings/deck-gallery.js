// The same catalog and manufacturer art are used for the physical key preview.
// Picking an icon edits the local draft. It cannot run the selected command.
const topics=[
 ['pinned','常用','Favorites'],['meters','显示参数','Readouts'],['panel','仪表','Views'],['desktop','主程序','Desktop'],
 ['flight','飞行','Flight'],['systems','动力','Power'],['weapons','战斗','Combat'],
 ['jobs','工业','Industry'],['nav','导航','Navigation'],['deck','楼层','Decks'],
 ['pv','简报','Briefings'],['emote','表情','Emotes'],['all','全部','All']
]
const quick='voice.wake map.show gear.toggle atc.request coupled.toggle door.open door.close cargo.open panel.combat panel.mining medical.open none'.split(' ')
export function category(key){
 if(key.startsWith('read.'))return 'meters'
 if(/^tool\.(portlock|exitseat|transform|eject|turret1)$/.test(key))return 'flight'
 if(/^panel\.|^(view|page)\.|^(medical|armory|engineering|gunner|contract|cargo)\.open$/.test(key))return 'panel'
 if(/^app\.|^audio\.|^voice\.|^none$/.test(key))return 'desktop'
 if(/^deck\./.test(key))return 'deck'
 if(/^film\./.test(key))return 'pv'
 if(/^(power|engine|shield|weapon)\.|^tool\.(power|engine|shield|weapon|ready)$/.test(key))return 'systems'
 if(/^(mode\.(mining|salvage)|mineral\.|tool\.(mine|sal|cargo))/.test(key))return 'jobs'
 if(/^(map|drive|ship|walk|medical|qt)\.|^mode\.(nav|quantum|exitqt)$|^tool\.(map|nav|ping)$/.test(key))return 'nav'
 if(/^(stagger|gimbal|lag|amplify|lines|single|fade)\.|^mode\.(scm|weapons)$|^tool\.(fc|decoy|noise)/.test(key))return 'weapons'
 if(/^tool\./.test(key)&&!/^tool\.(door|lock|dock|atc|lights|vtol|gsafe|coupled|hud|mode|assist|scan|esp|mobiglas|doortoggle|wipe|gear)$/.test(key))return 'emote'
 return 'flight'
}
export function initGallery({root,z,draw,searchable,aliases,labels,descriptions}){
 const dialog=document.createElement('dialog')
 dialog.className='dk-catalog'
 dialog.setAttribute('aria-labelledby','dk-catalog-title')
 dialog.innerHTML='<div class="dk-head"><h2 id="dk-catalog-title"></h2><button class="quiet" data-close></button></div><div class="dk-cats"></div><div class="dk-pool"></div><div class="dk-head"><p class="dk-chosen"></p><div class="dk-tools"><button data-shift="-1">◀</button><output aria-live="polite"></output><button data-shift="1">▶</button></div></div>'
 root.append(dialog)
 const $=s=>dialog.querySelector(s)
 const keys=searchable.map(e=>e.key).filter(k=>!aliases.has(k))
 const rank=k=>k.startsWith('panel.')||k.startsWith('app.')?0:k.startsWith('tool.')?2:1
 const listFor=c=>c==='pinned'?quick.filter(k=>keys.includes(k)):c==='all'?keys:keys.filter(k=>category(k)===c).sort((a,b)=>rank(a)-rank(b))
 let topic='pinned',page=0,context
 function show(){
  const {action,brand,lang}=context
  const list=listFor(topic).filter(k=>context.accept(k)),count=Math.ceil(list.length/12)
  page=Math.max(0,Math.min(page,count-1))
  for(const b of $('.dk-cats').children)b.setAttribute('aria-pressed',String(b.dataset.dkTopic===topic))
  $('.dk-pool').replaceChildren(...list.slice(page*12,page*12+12).map(key=>{
   const el=document.createElement('button')
   el.type='button'
   el.dataset.choose=key
   el.title=descriptions[key][lang]
   el.ariaLabel=el.title
   el.setAttribute('aria-pressed',String(key===action))
   el.innerHTML=draw(key,brand)+'<b></b>'
   el.querySelector('b').textContent=labels[key][lang]
   return el
  }))
  $('output').textContent=(page+1)+' / '+count
  $('[data-shift="-1"]').disabled=page<=0
  $('[data-shift="1"]').disabled=page+1>=count
  $('.dk-chosen').textContent=z('当前 · ','Assigned · ')+descriptions[action][lang]
 }
 function hint(e){
  const key=e.target.closest('[data-choose]')?.dataset.choose
  if(key&&context)$('.dk-chosen').textContent=descriptions[key][context.lang]
 }
 dialog.onpointerover=hint
 dialog.onfocusin=hint
 dialog.addEventListener('close',()=>{if(!dialog.open)context=null})
 dialog.addEventListener('click',e=>{
  e.stopPropagation()
  const b=e.target.closest('button')
  if(!b||b.disabled||!context)return
  if(b.hasAttribute('data-close'))dialog.close()
  if(b.dataset.dkTopic){topic=b.dataset.dkTopic;page=0;show()}
  if(b.dataset.shift){page+=Number(b.dataset.shift);show()}
  if(b.dataset.choose&&keys.includes(b.dataset.choose)){
   const apply=context.apply
   dialog.close()
   apply(b.dataset.choose)
  }
 })
 return data=>{
  context={accept:()=>true,...data}
  const {action,slot}=data
  $('#dk-catalog-title').textContent=slot+z('　选择功能',' · Pick an action')
  $('[data-close]').textContent=z('取消','Cancel')
  $('[data-shift="-1"]').ariaLabel=z('上一页','Previous page')
  $('[data-shift="1"]').ariaLabel=z('下一页','Next page')
  topic=quick.includes(action)?'pinned':category(action)
  page=Math.floor(listFor(topic).indexOf(action)/12)
  $('.dk-cats').replaceChildren(...topics.filter(([id])=>id!=='meters'||context.accept('read.speed')).map(([id,zh,en])=>{
    const el=document.createElement('button')
    el.dataset.dkTopic=id
    el.textContent=z(zh,en)
    return el
  }))
  show()
  dialog.showModal()
 }
}
