// Sound settings are separate from the flight warnings and the cruise player.
// Render only the selected category. Do not send panel/phone clients local paths.
import {fleetControls} from './fleet-controls.js'
export function radioControls(root,prefs,z){
 if(typeof prefs.shipRadio!=='function')return
 const card=document.createElement('section')
 card.id='ship-radio';card.setAttribute('aria-labelledby','sr-title')
 const fleet=fleetControls(card,z,(op,v)=>void run(op,v))
 const groups=[
  ['home','常用','Essentials',['income','eason','startup']],
  ['shield','护盾','Shields',[50,40,30,20,10].map(n=>'shield'+n)],
  ['hull','船体','Hull',['hullMusic','hullLow','hullFinal']],
  ['system','系统关闭','Power off',['powerplants','engines','weapons','shieldGenerators','shieldEmitters','sensors','coolers','lifeSupport','gravityGenerators','lightsEnabled']]
 ]
 const labels={
  income:['aUEC 到账','aUEC received'],eason:['桌面伊森','Desktop Eason'],startup:['开船提醒','Startup reminder'],
  hullMusic:['受损音乐','Damage music'],hullLow:['低船体提醒','Low hull'],hullFinal:['最后提醒','Final cue'],
  powerplants:['主电源','Main power'],engines:['引擎','Engines'],weapons:['武器电源','Weapons'],
  coolers:['冷却系统','Cooling'],lifeSupport:['生命维持','Life support'],gravityGenerators:['重力发生器','Gravity generators'],
  sensors:['雷达与传感器','Radar and sensors'],shieldGenerators:['护盾发生器','Shield generators'],
  shieldEmitters:['护盾发射器','Shield emitters'],lightsEnabled:['外灯','Exterior lights']
 }
 const name=k=>labels[k]?z(...labels[k]):z('总护盾','Shields')+' ≤ '+k.slice(6)+'%'
 let active=false,open=false,section='home',state=null,lastLayout='',busy=false,loading=false
 let muted=false,voiceRequest=0,route='computer',asked=false,lang='',error='',target=''
 const $=sel=>card.querySelector(sel)
 const all=sel=>card.querySelectorAll(sel)
 const option=(v,text)=>new Option(text,v)
 const button=(op,text)=>'<button type="button" data-sr="'+op+'">'+text+'</button>'
 const select=(field,aria)=>'<span class="sr-choice"><select data-sr-field="'+field+'" aria-label="'+aria+'"></select></span>'
 function note(){
  if(!state)return ''
  const messages={
   format:z('请选择支持的音频格式并检查数值。','Check the file format and values.'),
   order:z('船体阈值须从高到低排列，范围为 1% 至 99%。','Enter descending hull thresholds between 1% and 99%.'),
   size:z('文件不能超过 256 MiB。','Choose a file up to 256 MiB.'),
   missing:z('请先选择本机音频。原文件移动后需重选。','Select local audio first. If you moved a file, select it again.'),
   language:z('缺少对应的 Windows 语音包。可改选已有语言或本机音频。','A Windows voice is missing. Choose an installed language or a local file.'),
   helper:z('本机语音暂时不可用，请检查 Windows 语音与星纬安装。','Local speech is unavailable. Check Windows voices and the Star Latitude installation.'),
   muted:z('检查声音总开关、告警音量和广播音量。','Check master audio, alert volume and announcement volume.'),
   busy:z('正在播报或选择文件，请稍后再试。','Wait for the announcement or file picker to finish.'),
   read:z('音频无法读取，请重新选择。','Cannot read the sound. Select it again.'),
   save:z('保存失败，已保留原设置。','Could not save. Previous settings kept.')
  }
  if(error&&Object.hasOwn(messages,error))return (labels[target]||/^shield\d+$/.test(target)?name(target)+' · ':'')+messages[error]
  if(muted||state.volume===0)return messages.muted
  return ''
 }
 function copy(){
  return {
   home:z('到账只报增加的金额。伊森只替换电脑端的桌面唤醒应答，超时音与登舰语音保持原样。','Receipts announce only the increase. Eason changes the desktop wake reply on PC, leaving timeouts and boarding voices intact.'),
   shield:z('按总盾量选择一个或多个档位。一次跨过多档只报最低一档，缺失总盾数据时保持安静。','Pick one or more total shield levels. A sudden drop calls only the lowest crossed level. No total reading means no alert.'),
   hull:z('按剩余完整度触发。音乐从第一档开始，经过第二档不断播。启用最后提醒会在第三档停歌。原有撤离警报始终优先。','Music starts at the first threshold and continues past the second. An enabled final cue ends the music. Evacuation alarms always take priority.'),
   system:z('只在游戏确认系统由开变关时播报。关闭引擎不等于切断主电源。全船断电时只报主电源。','Only confirmed changes trigger a call. Engines and main power are separate. A full shutdown gives one main power call.')
  }[section]
 }
 function details(k){
  if(k==='income'&&state.rows[k].mode==='file')return z('播放所选文件，不朗读金额。首次同步和支出不响。','Plays the selected sound without reading the amount. Opening balances and spending stay silent.')
  if(k==='income')return z('试听金额为 2,500 aUEC。首次同步和支出不响。','Preview uses 2,500 aUEC. Opening balances and spending stay silent.')
  if(k==='eason')return route==='computer'?z('单独唤醒时回应「我在听」。','Replies “I’m listening” on a standalone wake.'):
   z('请把下方「伊森 · 唤醒应答」设为电脑。','Set Eason · wake reply below to PC.')
  if(k==='startup')return z('UEE 联合政府提醒您，开船不规范，亲人两行泪。','A reminder from the UEE. Fly responsibly. Your family wants you home.')
  if(k==='hullFinal')return z('可自选 Mamba out 短音。未收到本舰爆炸确认，不以断线、零血或离席代替。','Choose your own short Mamba out clip. No explosion signal is available. Disconnects, zero hull and leaving a seat never count.')
  return ''
 }
 function options(el,items){
  el.replaceChildren(...items.map(([value,text])=>option(value,text)))
 }
 function voiceOptions(key){
  return [
   ...(key!=='general'&&key!=='eason'?[['',z('随默认声线','Default voice')]]:[]),
   [key==='general'||key==='eason'?'':'auto',z('系统原声','System voice')],
   ['warm',z('低沉','Warm')],['clear',z('清亮','Clear')],
   ...state.voices.map(({name,locale})=>['sys:'+name,name.replace(/^Microsoft /,'').replace(/ Desktop$/,'')+' · '+locale])
  ]
 }
 function mount(){
  card.innerHTML='<header><svg viewBox="0 0 36 36" width="36" height="36" fill="none" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-width="1.8"><path d="M14 13a7 7 0 0 0 0 10m8 0a7 7 0 0 0 0-10M10 9a13 13 0 0 0 0 18m16 0a13 13 0 0 0 0-18M18 21v8"/><circle cx="18" cy="18" r="2.6"/></svg>'+
   '<div><h3 id="sr-title">'+z('自选广播','Custom announcements')+'</h3><p>'+z('到账 · 伊森 · 开船 · 护盾 · 船体 · 系统关闭','Receipts, Eason, startup, shields, hull and power')+'</p></div>'+
   '<span id="sr-count"></span>'+button('open','')+'</header>'+
   '<div id="sr-body" hidden><div data-sr-key="general" class="sr-global">'+
   '<label>'+z('播报语言','Language')+select('language',z('播报语言','Announcement language'))+'</label>'+
   '<label>'+z('默认声线','Voice')+select('voice',z('默认声线','Default voice'))+'</label>'+
   '<label>'+z('语音效果','Effect')+select('effect',z('语音效果','Speech effect'))+'</label>'+
   '<label>'+z('广播音量','Volume')+'<span><input type="range" min="0" max="100" step="1" data-sr-field="volume" aria-label="'+z('广播音量','Announcement volume')+'"><output></output></span></label></div>'+
   '<div class="sr-categories" role="group" aria-label="'+z('广播分类','Announcement category')+'">'+
   groups.map(([key,cn,en])=>button(key,z(cn,en))).join('')+'</div>'+
   '<p class="sr-explain"></p><p id="sr-status" role="status" aria-live="polite"></p><div id="sr-rows"></div>'+
   '<p class="sr-foot">'+z('仅电脑播放。广播效果与声线只处理系统语音。自选文件保留原声，支持 MP3、WAV、FLAC、OGG、AAC 和 M4A，单个不超过 256 MiB。','PC only. Voices and effects apply to local speech. Your files keep their sound. MP3, WAV, FLAC, OGG, AAC and M4A up to 256 MiB each.')+'</p></div>'
  $('[data-sr="open"]').setAttribute('aria-controls','sr-body')
  options($('[data-sr-field="language"]'),[['auto',z('跟随界面','Follow app')],['zh','中文'],['en','English'],['both',z('中英双语','Chinese + English')]])
  options($('[data-sr-field="effect"]'),[['radio',z('舰内广播','Ship PA')],['dry',z('原声','Natural')]])
  lastLayout=''
 }
 function mountRows(){
  const rows=groups.find(g=>g[0]===section)[3]
  $('#sr-rows').innerHTML=rows.map(k=>{
   const row=state.rows[k],label=name(k)
   const at=row.at===undefined?'':'<label class="sr-threshold">≤ <input type="number" min="1" max="99" step="1" data-sr-field="at" aria-label="'+label+z('百分比',' percent')+'"> %</label>'
   const mode=k==='hullMusic'?'':select('mode',label+' · '+z('音源','Source'))
   const detail=row.mode==='file'?'<div class="sr-file">'+button('pick',z('选择文件','Choose file'))+button('remove',z('移除','Unlink'))+'</div>':
    row.mode==='speech'?select('voice',label+' · '+z('声线','Voice')):''
   const extra=k==='hullMusic'?'<label class="sr-minutes">'+z('时限','Limit')+' <input type="number" min="0" max="60" step="1" data-sr-field="minutes" aria-label="'+z('播放分钟数','Minutes')+'"> '+z('分钟，0 为循环至恢复','min · 0 loops until recovery')+'</label>':
    k==='hullFinal'&&row.mode==='file'?'<label class="sr-speed">'+z('播放速度','Playback speed')+select('slow',z('播放速度','Playback speed'))+'</label>':''
   return '<div class="sr-item" data-sr-key="'+k+'"><div class="sr-top"><div class="sr-heading"><strong>'+label+'</strong>'+at+'</div>'+
    '<div class="sr-inputs">'+mode+detail+'</div><div class="sr-actions">'+button('preview','')+
    '<button type="button" role="switch" data-sr="toggle" aria-label="'+label+'"><span></span><i aria-hidden="true"></i></button></div></div>'+
    '<div class="sr-extra">'+extra+'<bdi></bdi></div><p class="sr-description"></p></div>'
  }).join('')
  for(const el of all('select[data-sr-field="mode"]')){
   const key=el.closest('[data-sr-key]').dataset.srKey
   options(el,key==='income'?[['ding',z('轻铜铃','Soft bell')],['speech',z('播报金额','Say amount')],['file',z('本机音频','Local file')]]:
    [['speech',z('系统语音','Speech')],['file',z('本机音频','Local file')]])
  }
  for(const el of all('select[data-sr-field="voice"]'))options(el,voiceOptions(el.closest('[data-sr-key]').dataset.srKey))
  for(const el of all('select[data-sr-field="slow"]'))options(el,[['false',z('原速','Normal')],['true',z('慢速','Slow')]])
 }
 function paint(){
  if(!lang)return
  fleet.update(state,muted,busy,error?note():'')
  const expand=$('[data-sr="open"]')
  expand.textContent=open?z('收起','Collapse'):z('设置广播','Configure')
  expand.setAttribute('aria-expanded',String(open))
  $('#sr-body').hidden=!open
  if(!state){
   $('#sr-count').textContent=error?z('读取失败','Unavailable'):z('正在读取','Loading')
   $('#sr-body').hidden=true
   return
  }
  const count=Object.values(state.rows).filter(r=>r.enabled).length
  $('#sr-count').textContent=count?count+z(' 项开启',' enabled'):z('未开启','Off')
  if(!open)return
  const layout=JSON.stringify([section,state.voices,groups.find(g=>g[0]===section)[3].map(k=>state.rows[k].mode)])
  if(lastLayout!==layout){lastLayout=layout;mountRows()}
  for(const btn of all('.sr-categories button'))btn.setAttribute('aria-pressed',String(btn.dataset.sr===section))
  $('.sr-explain').textContent=copy()
  const message=$('#sr-status')
  message.textContent=note();message.hidden=!message.textContent
  for(const box of all('[data-sr-key]')){
   const key=box.dataset.srKey,row=key==='general'?state:state.rows[key]
   for(const el of box.querySelectorAll('[data-sr-field]')){
    const field=el.dataset.srField
    if(field==='voice'&&row.voice.startsWith('sys:')&&![...el.options].some(o=>o.value===row.voice))el.add(option(row.voice,z('未安装 · 用系统原声','Unavailable · system voice')))
    if(document.activeElement!==el||el.type!=='number'||!busy)el.value=String(row[field])
    if(field==='volume'){el.nextElementSibling.textContent=row.volume+'%';el.style.setProperty('--level',row.volume+'%')}
   }
   if(key==='general')continue
   const preview=box.querySelector('[data-sr="preview"]'),toggle=box.querySelector('[data-sr="toggle"]')
   const isPlaying=state.preview===key
   preview.textContent=isPlaying?z('停止','Stop'):z('试听','Preview')
   preview.setAttribute('aria-label',name(key)+' · '+preview.textContent)
   preview.disabled=!isPlaying&&(muted||state.volume===0||row.mode==='file'&&!row.name)
   toggle.setAttribute('aria-checked',String(row.enabled))
   toggle.querySelector('span').textContent=row.enabled?z('开启','On'):z('关闭','Off')
   const file=box.querySelector('bdi')
   file.textContent=row.mode==='file'?row.name||z('未选择文件','No file selected'):''
   file.hidden=!file.textContent
   const extra=box.querySelector('.sr-extra')
   extra.hidden=!extra.querySelector(':scope > :not([hidden])')
   const remove=box.querySelector('[data-sr="remove"]')
   if(remove){remove.hidden=!row.name;remove.title=z('只取消关联，保留原文件。','Unlink only. Keeps the original file.')}
   const text=box.querySelector('.sr-description')
   text.textContent=details(key);text.hidden=!text.textContent
  }
 }
 function update(next){
  if(!next?.rows)return
  state=next;error=next.error||'';target=next.key||''
  if(state.preview&&(!active||(!open&&state.preview!=='fleet')||document.hidden||muted))void run('stop')
  paint()
 }
 let ticket=0
 async function run(op,value){
  if(busy&&op!=='stop'){paint();return}
  const request=++ticket;busy=true
  try{
   const next=await prefs.shipRadio(op,value)
   if(request!==ticket)return
   if(!next?.rows)throw Error()
   update(next)
  }catch{if(request===ticket)error=op==='set'?'save':'read'}
  finally{if(request===ticket){busy=false;paint()}}
 }
 async function discover(){
  if(asked||loading||!active||!open)return
  const seq=++voiceRequest
  loading=true
  try{
   const next=await prefs.shipRadio('voices')
   if(seq===voiceRequest&&next&&state){
    asked=true;state={...state,voices:next.voices||[]}
    if(!state.voices.length)error=next.error||'language'
    paint()
   }
  }catch{}finally{loading=false}
 }
 function stop(){if(state?.preview||busy)void run('stop')}
 card.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-sr]')
  if(!b)return
  const op=b.dataset.sr
  if(op==='open'){
   open=!open
   if(open){if(!state)void run('get');void discover()}else stop()
   paint();return
  }
  if(groups.some(g=>g[0]===op)){stop();section=op;error='';paint();return}
  const key=b.closest('[data-sr-key]')?.dataset.srKey
  if(!state?.rows[key])return
  if(op==='preview'){void run(state.preview===key?'stop':'preview',{key});return}
  if(op==='pick'||op==='remove'){void run(op,{key});return}
  if(op==='toggle'){
   const row=state.rows[key]
   if(!row.enabled&&row.mode==='file'&&!row.name){void run('pick',{key});return}
   void run('set',{key,field:'enabled',value:!row.enabled})
  }
 })
 card.addEventListener('input',ev=>{
  if(ev.target.dataset.srField==='volume'){
   ev.target.nextElementSibling.textContent=ev.target.value+'%'
   ev.target.style.setProperty('--level',ev.target.value+'%')
  }
 })
 card.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.type==='number')ev.target.blur()})
 card.addEventListener('change',ev=>{
  const input=ev.target,field=input.dataset.srField,key=input.closest('[data-sr-key]')?.dataset.srKey
  if(!field||!key)return
  if(field==='mode'&&input.value==='file'&&!state.rows[key].name){void run('pick',{key});return}
  const value=field==='slow'?input.value==='true':['number','range'].includes(input.type)?input.valueAsNumber:input.value
  void run('set',{key,field,value})
 })
 prefs.onRadioStatus?.(update)
 root.addEventListener('click',ev=>{if(ev.target.closest('[data-audition],[data-mix-play],[data-qm="preview"]'))stop()},true)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 window.addEventListener('pagehide',stop)
 return {
  enter(){active=true;void run('get');void discover()},
  leave(){active=false;stop()},
  render(view){
   const language=z('zh','en'),master=view.audioEnabled===false||view.alertVolume===0
   const dest=view.alerts?.easonAck||'computer'
   if(card.isConnected&&language===lang&&master===muted&&dest===route)return
   if(!card.isConnected)(root.querySelector('#quantum-music')||root.querySelector('.aw-global'))?.after(card)
   fleet.attach()
   if(lang!==language){lang=language;mount()}
   muted=master;route=dest
   if(muted)stop()
   paint()
  }
 }
}
