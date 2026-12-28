import layout from '../deck-model.js'

// Unpaired templates stay local and keyed by model. A paired device gets its
// own host-owned snapshots. Never copy a live descriptor or pairing token.
export const followStates=[
 ['','仅手动翻页','Manual only'],['idle','待机','Standby'],['flight','飞行','Flight'],
 ['combat','战斗','Combat'],['quantum','量子','Quantum'],['landing','着陆','Landing'],
 ['foot','步行 / 舱外','On foot / EVA'],['crew','船员','Crew'],['mining','采矿','Mining'],
 ['salvage','打捞','Salvage'],['scan','扫描','Scanning']
]
const cap=24,bytes=384*1024
const keyFor=m=>'sl.deck-presets.v1.'+m.family+'.'+m.id
const label=s=>typeof s==='string'?s.normalize('NFKC').trim().replace(/\s+/g,' '):''
const valid=s=>typeof s==='string'&&s.length>0&&s.length<=32&&s===label(s)&&!/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/u.test(s)
export {valid as validPresetName}
// The browser's default base-select button centres long text over its arrow.
// Constrain only the closed caption. The native picker retains complete names.
export function replaceOptions(el,options){
 if(!window.HTMLSelectedContentElement){
  el.replaceChildren(...options);return
 }
 const caption=document.createElement('button')
 caption.type='button';caption.className='dk-caption'
 caption.append(document.createElement('selectedcontent'))
 el.replaceChildren(caption,...options)
}
const exact=(a,keys)=>a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).length===keys.length&&keys.every(k=>Object.hasOwn(a,k))
function modelFor(device){
 return layout.models.find(m=>m.family===device.family&&m.model===device.model&&m.rows===device.rows&&m.cols===device.cols&&m.dials===device.dials)
}
function copyPages(m,pages,dialOnly){
 if(dialOnly!==undefined&&typeof dialOnly!=='boolean')throw Error('invalid')
 if(dialOnly){
  if(!['n4pro','n4'].includes(m.id))throw Error('invalid')
  m=layout.deckModel(m,'auto',true)
 }
 if(!Array.isArray(pages)||!pages.length||pages.length>layout.MAX_PAGES)throw Error('invalid')
 const used=new Set()
 return pages.map(page=>{
  const health=page&&Object.hasOwn(page,'stripMode')
  if(health&&(!layout.n4Pro(m)||page.stripMode!=='health'&&!(dialOnly&&layout.flightStrip(page.stripMode))))throw Error('invalid')
  const tracked=page&&Object.hasOwn(page,'follow')
  if(tracked&&(!followStates.some(item=>item[0]===page.follow)||page.follow&&used.has(page.follow)))throw Error('invalid')
  if(tracked)used.add(page.follow)
  if(!exact(page,['keys','knobs',...(tracked?['follow']:[]),...(health?['stripMode']:[])])||!Array.isArray(page.keys)||page.keys.length!==m.rows*m.cols||
   !Array.isArray(page.knobs)||page.knobs.length!==m.dials)throw Error('invalid')
  const keys=page.keys.map((key,i)=>{
   const locked=layout.locked(m,'key',i)
   if(!layout.actions.includes(key)||(locked&&locked!==key))throw Error('invalid')
   return key
  })
  const knobs=page.knobs.map((knob,i)=>{
   const locked=layout.locked(m,'dial',i,'turn')
   if(!exact(knob,['turn','press'])||!layout.actions.includes(knob.press)||layout.guardKey(knob.press)||!layout.turns.includes(knob.turn)||
    (locked&&locked!==knob.turn))throw Error('invalid')
   return {press:knob.press,turn:knob.turn}
  })
  return {keys,knobs,...(page.follow?{follow:page.follow}:{}),...(health?{stripMode:page.stripMode}:{})}
 })
}
function parse(m,raw){
 if(raw===null)return []
 if(raw.length>bytes)throw Error('size')
 const box=JSON.parse(raw),seen=new Set()
 if(!exact(box,['version','model','items'])||box.version!==1||box.model!==m.id||!Array.isArray(box.items)||box.items.length>cap)throw Error('invalid')
 return box.items.map(item=>{
  if(!exact(item,item?.dialOnly===true?['name','pages','dialOnly']:['name','pages'])||!valid(item.name)||seen.has(item.name.toLowerCase()))throw Error('invalid')
  seen.add(item.name.toLowerCase())
  return {name:item.name,pages:copyPages(m,item.pages,item.dialOnly),...(item.dialOnly?{dialOnly:true}:{})}
 })
}
function n4Example(model){
 const all=layout.defaultProfile(model)
 const pages=[
  ['tool.fcstagger','tool.fcgimbal','atc.request','tool.door','coupled.toggle','tool.shield','tool.engine','tool.weapon','tool.ready','gear.toggle'],
  ['voice.wake','map.show','tool.ping','lock.toggle','vtol.toggle','lights.toggle','tool.power','tool.scan','cargo.open','view.back']
 ].map((keys,i)=>({keys,knobs:all.pages[i]?.knobs||structuredClone(all.pages[0].knobs)}))
 // Keep Eason reachable without changing the ten front-page buttons.
 pages[0].knobs[0].press='voice.wake'
 return {pages,dialOnly:true}
}
export function initPresets({host,z,flash,get,load,onStored,run}){
 host.innerHTML=`
  <div class="dk-stash-row">
   <label><span id="dk-preset-title"></span><select id="dk-preset"></select></label>
   <button type="button" class="secondary" data-preset="load" data-dt="预览|Preview"></button>
   <button type="button" class="hot" data-preset="apply" hidden data-dt="应用到本台|Apply to device"></button>
   <button type="button" class="secondary" data-preset="meters" data-dt="参数看板|Flight gauges" hidden></button>
   <button type="button" class="secondary" data-preset="flight" data-dt="N4 Pro 飞行双页|N4 Pro · Flight pair" hidden></button>
   <button type="button" class="secondary" data-preset="example" data-dt="N4 Pro 常用|N4 Pro example" hidden></button>
   <button type="button" class="secondary" data-preset="new" data-dt="＋ 新建预设|＋ New preset"></button>
   <button type="button" class="secondary" data-preset="update" data-dt="保存到预设|Update preset"></button>
   <button type="button" class="quiet" data-preset="rename" data-dt="改名|Rename"></button>
   <button type="button" class="quiet" data-preset="delete" data-dt="删除|Delete"></button>
  </div>
  <p id="dk-preset-tip"></p>
  <div class="dk-stash-confirm" role="group" aria-labelledby="dk-preset-prompt" hidden>
   <span id="dk-preset-prompt"></span>
   <input id="dk-preset-name" maxlength="32" spellcheck="false" autocomplete="off" aria-labelledby="dk-preset-prompt">
   <button type="button" class="hot" data-preset="ok"></button>
   <button type="button" class="secondary" data-preset="cancel" data-dt="取消|Cancel"></button>
   <span role="alert"></span>
  </div>`
 const $=s=>host.querySelector(s),select=$('#dk-preset'),tip=$('#dk-preset-tip'),form=$('.dk-stash-confirm')
 const text=$('#dk-preset-name'),prompt=$('#dk-preset-prompt'),alert=$('[role=alert]')
 const button=k=>$('[data-preset="'+k+'"]')
 let active,language,raw=null,items=[],problem='',op='',source='',entry=-1,unit='',signature=''
 const imports=new Map(),selected=new Map()
 const slot=()=>unit||'local:'+active?.id
 const verb=()=>({
  meters:z('预览看板','Preview gauges'),flight:z('预览双页','Preview pages'),example:z('载入示例','Load example'),new:z('新建预设','New preset'),rename:z('改名','Rename'),update:z('确认覆盖','Replace'),
  load:z('放弃改动并预览','Discard and preview'),apply:z('放弃改动并应用','Discard and apply'),delete:z('确认删除','Delete preset')
 })
 function controls(){
  const locked=!!problem||!!op
  button('meters').hidden=button('flight').hidden=button('example').hidden=active?.id!=='n4pro'
  button('meters').disabled=button('flight').disabled=button('example').disabled=locked
  select.disabled=locked||!items.length
  button('apply').hidden=!unit
  button('load').textContent=unit?z('预览','Preview'):z('载入','Load')
  for(const cmd of ['load','apply','update','rename','delete'])button(cmd).disabled=select.disabled
  button('new').disabled=locked||items.length>=cap
  const full=items.length===cap?z('已存满 24 套。','All 24 slots are full. '):''
  $('#dk-preset-title').textContent=unit?z('本台预设','Device presets'):z('本机预设','Local presets')
  tip.textContent=problem||full+(unit?
   z('预览只改编辑区。应用到本台会立即切换所选设备的布局。','Preview changes the editor only. Apply to device switches this keypad to the selected layout.'):
   z('按型号保存在本机，包含全部页面、旋钮和跟随设置。','Templates on this PC include all pages, dials and follow rules for this model.'))
 }
 function close(){
  op='';source='';form.hidden=true;text.value='';alert.textContent=''
  controls()
 }
 function refresh(m,preferred=''){
  const d=get().unit
  active=m;language=z('zh','en');raw=null;items=[];problem=''
  unit=d?.id||''
  signature=JSON.stringify(d?.presets)
  if(unit)items=(d.presets||[]).map(name=>({name}))
  else if(!m)problem=z('请选择已列出的布局型号，再使用预设。','Choose a supported layout model to use presets.')
  else{
   try{
    raw=localStorage.getItem(keyFor(m))
    items=parse(m,raw)
   }catch{
    problem=z('无法安全读取本机预设，已保留原内容。设备布局仍可编辑。','Cannot read local presets. Existing data is untouched. You can still edit the layout.')
   }
  }
  replaceOptions(select,items.length?items.map((i,n)=>new Option(i.name+(unit?'':' · '+z(i.pages.length+' 页',i.pages.length+(i.pages.length===1?' page':' pages'))),String(n))):[new Option(z('暂无预设','No presets'),'')])
  const wanted=preferred||selected.get(slot())||d?.activePreset
  select.selectedIndex=Math.max(0,items.findIndex(i=>i.name===wanted))
  select.onchange()
  close()
 }
 select.onchange=()=>{
  const name=items[select.selectedIndex]?.name
  if(name)selected.set(slot(),name)
  else selected.delete(slot())
  select.title=name||''
 }
 function importOld(m,context){
  const d=context.unit
  // Only the confirmed model is eligible. A preview or an unsaved override
  // must not migrate another model's templates into this device.
  if(!m||!d||context.busy||op||!Array.isArray(d.importedModels)||d.importedModels.includes(m.id)||
   modelFor(layout.deckModel(d,d.profile.modelId))!==m)return
  const key=d.id+':'+m.id
  if(imports.has(key))return
  imports.set(key,true)
  try{
   const legacy=parse(m,localStorage.getItem(keyFor(m)))
   if(legacy.length)void run('importPresets',{id:d.id,modelId:m.id,items:legacy})
  }catch{flash(z('本机旧预设无法读取，原文件已保留。','Old presets could not be read. The originals are unchanged.'))}
 }
 function render(m){
  const next=modelFor(m),ctx=get()
  if(active!==next||language!==z('zh','en')||unit!==ctx.device||signature!==JSON.stringify(ctx.unit?.presets))refresh(next)
  importOld(next,ctx)
 }
 function changed(){
  refresh(active)
  flash(z('预设或正在编辑的布局已变化，请重新选择。','Presets or edits changed. Select again.'))
 }
 async function apply(){
  const context=get()
  if(context.busy){alert.textContent=z('请等上一步完成','Please wait for the current operation.');return}
  if((!active&&!unit)||!op||modelFor(context.model)!==active||context.profile!==source.profile||context.device!==source.device||
    context.dirty!==source.dirty||JSON.stringify(context.profile.pages)!==source.pages){changed();return}
  try{
   if(!unit&&localStorage.getItem(keyFor(active))!==raw){changed();return}
   const next=items.slice(),current=items[entry],action=op,request=source
   if(op==='load'||op==='example'||op==='flight'||op==='meters'){
    let which=op==='meters'?layout.n4ParameterProfile(active):op==='flight'?layout.n4FlightProfile(active):op==='example'?n4Example(active):current,m=active
    if(op==='load'&&unit){
     const res=await run('previewPreset',{id:unit,name:current.name})
     if(source!==request||get().device!==request.device)return
     if(!res?.ok){close();return}
     which=res.profile
     const target=layout.deckModel(context.unit,which.modelId)
     m=modelFor(target)||target
    }
    const pages=copyPages(m,which.pages,which.dialOnly)
    close()
    load(pages,which.dialOnly===true,which.modelId)
    flash(context.device?z('正在预览。保存布局后才会更新设备。','Preview loaded. Save layout to update the keypad.'):z('已载入预设预览','Loaded for preview'))
    return
   }
   const editing=op==='new'||op==='rename'
   const name=editing?label(text.value):current.name
   if(!valid(name)){alert.textContent=z('请输入 1 到 32 个可见字符。','Enter 1 to 32 visible characters.');text.focus();return}
   if(editing&&next.some((item,i)=>(op==='new'||i!==entry)&&item.name.toLowerCase()===name.toLowerCase())){
    alert.textContent=z('已有同名预设，请换个名称。','A preset already has this name. Choose another.');text.focus();return
   }
   if(unit){
    const id=unit
    const [command,payload]={
     new:['savePreset',{id,name,profile:context.profile}],
     update:['savePreset',{id,name,profile:context.profile,replace:true}],
     rename:['renamePreset',{id,name:current?.name,newName:name}],
     delete:['deletePreset',{id,name}],
     apply:['loadPreset',{id,name}]
    }[action]
    const result=await run(command,payload)
    if(id!==get().device)return
    if(!result?.ok){if(form.hidden)close();return}
    refresh(modelFor(get().model),action==='delete'?'':name)
    if(action==='apply')flash(z('已切换本台布局','Layout applied to this device'))
    else if(action==='delete')flash(z('预设已删除，设备布局未变。','Preset deleted. Device layout unchanged.'))
    else flash(z('预设已保存到本台，使用中的布局未变。','Preset saved for this device. The active layout stays the same.'))
    return
   }
   if(op==='new')next.push({name,pages:copyPages(active,context.profile.pages,context.profile.dialOnly),...(context.profile.dialOnly?{dialOnly:true}:{})})
   if(op==='rename')next[entry]={...current,name}
   if(op==='update')next[entry]={name,pages:copyPages(active,context.profile.pages,context.profile.dialOnly),...(context.profile.dialOnly?{dialOnly:true}:{})}
   if(op==='delete')next.splice(entry,1)
   const data=JSON.stringify({version:1,model:active.id,items:next})
   parse(active,data)
   localStorage.setItem(keyFor(active),data)
   refresh(active,name)
   if(action==='new'||action==='update')onStored()
   flash(action==='delete'?z('已删除本机预设，设备布局未变。','Preset deleted. Device layout unchanged.'):z('预设已保存在本机','Preset saved locally'))
  }catch{
   if(form.hidden){close();flash(z('无法读取预设，当前布局未变。','Cannot read presets. Layout unchanged.'));return}
   alert.textContent=z('无法保存或读取预设。请检查本机存储和布局，原预设未被覆盖。','Cannot access presets. Check storage and bindings. Existing presets were not overwritten.')
  }
 }
 function open(cmd){
  if(cmd==='ok'){apply();return}
  if(cmd==='cancel'){close();return}
  if((!active&&!unit)||op||problem)return
  const context=get()
  if(context.busy){flash(z('请等上一步完成','Please wait for the current operation.'));return}
  entry=select.selectedIndex
  const name=items[entry]?.name
  if(cmd!=='new'&&cmd!=='example'&&cmd!=='flight'&&cmd!=='meters'&&!name)return
  source={...context,pages:JSON.stringify(context.profile.pages)}
  op=cmd
  if((cmd==='load'||cmd==='apply')&&!context.dirty){void apply();return}
  prompt.textContent={
   meters:z('预览两页参数看板？上排只读，按下不发送指令。用右下角按键或最右旋钮翻页。仅替换未保存的编辑。','Preview two pages of gauges? The top row is read-only. Use the bottom right key or turn the last dial to change pages. Unsaved edits will be replaced.'),
   flight:z('预览 20 键与 4 格仪表？旋转最右旋钮翻页。离席和弹射需按住 2 秒后松开。仅替换未保存的编辑。','Preview 20 keys and four readouts? Turn the last dial to switch pages. Hold Exit or Eject for 2 seconds, then release. Unsaved edits will be replaced.'),
   example:z('载入两页常用布局，改用最右旋钮翻页？未保存的编辑会被替换。','Load two pages with the rightmost dial for paging? Unsaved edits will be replaced.'),
   new:z('用当前全部页面新建预设','Name this set of pages'),
   rename:z('重命名「'+name+'」','Rename “'+name+'”'),
   update:z('用当前全部页面覆盖「'+name+'」？','Overwrite “'+name+'” with all current pages?'),
   load:z('放弃未保存的编辑并预览「'+name+'」？','Discard unsaved edits and preview “'+name+'”?'),
   apply:z('放弃未保存的编辑并将「'+name+'」应用到本台？','Discard unsaved edits and apply “'+name+'” to this device?'),
   delete:z('删除「'+name+'」？已保存到设备的布局不会改变。','Delete “'+name+'”? This does not change the device layout.')
  }[op]
  form.hidden=false;alert.textContent=''
  text.hidden=cmd!=='new'&&cmd!=='rename'
  text.value=cmd==='rename'?name:''
  button('ok').textContent=verb()[op]
  controls()
  if(text.hidden)button('cancel').focus()
  else{text.focus();text.select()}
 }
 host.addEventListener('click',e=>{
  const b=e.target.closest('button[data-preset]')
  if(b&&!b.disabled){e.stopPropagation();open(b.dataset.preset)}
 })
 form.addEventListener('keydown',e=>{
  if(e.isComposing)return
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}
  if(e.target===text&&e.key==='Enter'){e.preventDefault();e.stopPropagation();apply()}
 })
 window.addEventListener('storage',e=>{
  if(!unit&&active&&(e.key===null||e.key===keyFor(active)))changed()
 })
 return render
}
