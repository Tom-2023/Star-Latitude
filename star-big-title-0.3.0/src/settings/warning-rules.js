import flight from '../alert-rules.cjs'

// Keep unsaved numeric edits local to the row, even while a volume or device
// change refreshes the rest of the settings page.
export function ruleEditor(root,z,save){
 const defaults=flight.defaults
 const has=k=>Object.hasOwn(defaults,k)
 const speedSign=d=>d==='max'?'≤':'≥'
 const fieldLabels={
  height:['离地高度 ≤','Height AGL ≤'],ceiling:['离地上限','Max AGL'],
  descent:['下降速度 ≥','Descent ≥'],speed:['飞行速度','Flight speed'],
  lead:['预计触地前','Time to ground'],interval:['播报间隔','Repeat interval']
 }
 const units=k=>k==='speed'||k==='descent'?z('米/秒','m/s'):k==='height'||k==='ceiling'?z('米','m'):z('秒','s')
 const line=(k,r)=>{
  const words=[]
  if(k==='radarAlarm')words.push(z('RADR 红灯仅作参考，无法确认锁定','RADR warning only. Lock unconfirmed'))
  if(k==='gearCheck')words.push(z('起落架已收起','Gear confirmed up'))
  if(r.height||r.ceiling)words.push(z('离地','AGL')+(k==='terrain'?' < ':' ≤ ')+(r.height||r.ceiling)+' '+units('height'))
  if(r.descent)words.push(z('下降','Descent')+' ≥ '+r.descent+' '+units('descent'))
  if(r.speed)words.push(z('飞行速度','Speed')+' '+speedSign(r.direction)+' '+r.speed+' '+units('speed'))
  if('lead' in r)words.push(z('预计触地前约 ','Est. time to ground ')+(r.lead||z('11～20','11–20'))+' '+units('lead'))
  if(r.mode)words.push(r.mode==='repeat'?z('每 '+r.interval+' 秒提醒','Every '+r.interval+' s'):z('只播一次','Once'))
  return words
 }
 function button(k){
  return has(k)?'<button type="button" data-edit-rule="'+k+'" aria-expanded="false" aria-controls="aw-rule-'+k+'">'+(k==='radarAlarm'?z('播报方式','Playback'):z('触发条件','Triggers'))+'</button>':''
 }
 const panel=k=>has(k)?'<div class="aw-rule" id="aw-rule-'+k+'" hidden></div>':''
 function markup(k,r){
  const fields=Object.keys(r).filter(key=>Object.hasOwn(fieldLabels,key)).map(key=>{
   const [min,max,step]=flight.limits[key]
   const suffix=key==='speed'?'<button type="button" data-direction="'+r.direction+'" aria-label="'+z('切换速度上下限','Toggle minimum or maximum speed')+'">'+speedSign(r.direction)+'</button>':''
   return '<div class="aw-number"><label for="aw-'+k+'-'+key+'">'+(k==='terrain'&&key==='height'?z('离地高度 &lt;','Height AGL &lt;'):z(...fieldLabels[key]))+'</label><div>'+suffix+
    '<input id="aw-'+k+'-'+key+'" type="number" required inputmode="'+(step===1?'numeric':'decimal')+'" value="'+r[key]+'" min="'+min+'" max="'+max+'" step="'+step+'" data-field="'+key+'">'+
    '<span>'+units(key)+'</span></div></div>'
  })
  const modes=r.mode?'<div class="aw-modes">'+[['once','只播一次','Once'],['repeat','持续播报','Repeat']].map(([id,cn,en])=>'<button type="button" aria-pressed="'+(r.mode===id)+'" data-mode="'+id+'">'+z(cn,en)+'</button>').join('')+'</div>':''
  const hints=[]
  if(k!=='radarAlarm')hints.push(z('同时满足才提醒。飞行速度填 0 不限，点符号切换 ≥ 或 ≤。','All limits apply together. Set speed to 0 for any speed. Tap ≥ to switch to ≤.'))
  if(k==='pull')hints.push(z('离地上限填 0 不限，提前秒数填 0 自动估算 11～20 秒。急降或回传延迟可能缩短预警时间。','Max AGL 0 removes the limit. Time 0 uses an adaptive 11–20 s estimate. A steep dive or late data can shorten it.'))
  if(k==='gearCheck')hints.push(z('开始放下即停。收放到位提示在「机载开关」。','Only while descending near the ground. Deployment ends repeats. Find up/down calls under Controls.'))
  if(k==='radarAlarm')hints.push(z('红灯解除即停止重复。可在提示音里改用英文语音，导弹来袭单独设置。','Repeats end when the red light clears. Select an English voice under Sound. Missiles have a separate warning.'))
  if(r.mode)hints.push(z('间隔 2～60 秒，长音频播完再重复。','Set 2–60 s. Long clips finish before repeating.'))
  return '<div class="aw-rule-fields">'+fields.join('')+'</div><div class="aw-rule-actions">'+modes+
   '<button type="button" data-rule-default>'+z('恢复默认','Reset limits')+'</button>'+
   '<button type="button" data-rule-save>'+z('保存设置','Save')+'</button></div><small>'+hints.join(' ')+'</small><small class="aw-rule-note" role="status"></small>'
 }
 function interval(box){
  const el=box.querySelector('[data-field=interval]')
  if(el)el.disabled=box.querySelector('[data-mode=once]').getAttribute('aria-pressed')==='true'
 }
 function refresh(row,k,current,busy){
  if(!has(k))return
  const r=current?.rule||defaults[k],box=row.querySelector('.aw-rule')
  const summary=row.querySelector('.aw-summary')
  if(summary.dataset.rule!==JSON.stringify(r)){
   summary.dataset.rule=JSON.stringify(r)
   summary.replaceChildren(...line(k,r).map((w,i)=>{
    const el=document.createElement('span')
    el.textContent=(i?'·  ':'')+w
    return el
   }))
  }
  if(box.hidden)return
  if(!box.dataset.dirty&&!busy&&box.dataset.saved!==JSON.stringify(r)){
   box.innerHTML=markup(k,r)
   box.dataset.saved=JSON.stringify(r)
  }
  for(const el of box.querySelectorAll('input,button'))el.disabled=busy
  if(!busy)interval(box)
 }
 function note(box,message,error=false){
  const el=box.querySelector('.aw-rule-note')
  el.textContent=message;el.classList.toggle('invalid',error)
 }
 function dirty(box){
  box.dataset.dirty='1'
  note(box,z('更改尚未保存','Unsaved changes'))
 }
 root.addEventListener('input',e=>{
  if(!e.target.matches('.aw-rule input'))return
  e.target.removeAttribute('aria-invalid')
  dirty(e.target.closest('.aw-rule'))
 })
 root.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.matches('.aw-rule input')){
   e.preventDefault();e.target.closest('.aw-rule').querySelector('[data-rule-save]').click()
  }
 })
 async function click(b,k,current,busy){
  if(!has(k)||busy)return
  const row=b.closest('[data-cue]'),box=row.querySelector('.aw-rule')
  if(b.hasAttribute('data-edit-rule')){
   box.hidden=!box.hidden;b.setAttribute('aria-expanded',String(!box.hidden))
   refresh(row,k,current,false)
   return
  }
  if(b.dataset.mode){
   for(const other of box.querySelectorAll('[data-mode]'))other.setAttribute('aria-pressed',String(other===b))
   interval(box);dirty(box);return
  }
  if(b.dataset.direction){
   b.dataset.direction=b.dataset.direction==='min'?'max':'min'
   b.textContent=speedSign(b.dataset.direction);dirty(box);return
  }
  const reset=b.hasAttribute('data-rule-default')
  if(!reset&&!b.hasAttribute('data-rule-save'))return
  const value={...defaults[k]}
  if(!reset){
   const chosen=box.querySelector('[data-mode][aria-pressed=true]'),which=box.querySelector('[data-direction]')
   if(chosen)value.mode=chosen.dataset.mode
   if(which)value.direction=which.dataset.direction
   for(const input of box.querySelectorAll('[data-field]')){
    const field=input.dataset.field
    if(input.disabled){value[field]=current?.rule?.[field]??defaults[k][field];continue}
    if(!input.validity.valid||!Number.isFinite(input.valueAsNumber)){
     input.setAttribute('aria-invalid','true')
     note(box,z(...fieldLabels[field])+'  '+input.min+' – '+input.max+' '+units(field)+'  ·  '+z('步长 ','Step ')+input.step,true)
     input.focus();return
    }
    value[field]=input.valueAsNumber
   }
  }
  if(!flight.validate(k,value)){note(box,z('请检查填写的数字','Check the entered values'),true);return}
  note(box,z('保存中…','Saving…'))
  const ok=await save(k,'rule',()=>value)
  if(ok){
   delete box.dataset.dirty;delete box.dataset.saved
   refresh(row,k,{rule:value},false)
   note(box,reset?z('已恢复默认条件','Default limits restored'):z('已保存','Saved'))
  }else note(box,z('写入失败，保留上次设置','Save failed. Previous settings kept.'),true)
 }
 return {button,panel,refresh,click}
}