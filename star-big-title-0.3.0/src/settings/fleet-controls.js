// These controls are scoped to PA speech. They never remap an existing alert.
import script from '../crew-lines.cjs'
export function fleetControls(host,z,submit){
 const root=document.createElement('section')
 root.id='fleet-radio'
 const buttons={
  fleetControls:['操作回应','Control feedback'],fleetSafety:['席位安全提醒','Safety message'],
  fleetDamage:['护盾余量','Shield strength'],fleetHull:['船体完整度','Hull integrity'],
  fleetCaution:['低于 35% 追加提醒','Extra warning below 35%'],
  fleetGate:['星门全舰广播','Jump point announcement'],fleetSubtitles:['主屏播报字幕','Game captions']
 }
 const seats={pilot:['驾驶员','Pilot'],captain:['舰长','Captain'],gunner:['炮手','Gunner'],engineer:['工程师','Engineer'],
  torpedo:['鱼雷手','Torpedo officer'],driver:['车辆驾驶员','Driver'],mech:['机甲操作员','Suit operator']}
 let lang='',state
 const sw=(key,label)=>'<button type="button" role="switch" aria-checked="false" data-fleet="'+key+'"><span>'+label+'</span><i></i></button>'
 const select=(field,label,choices)=>'<label><span>'+label+'</span><select data-fleet="'+field+'">'+choices.map(([v,a,b])=>'<option value="'+v+'">'+z(a,b)+'</option>').join('')+'</select></label>'
 const checks=(key,items)=>'<div class="fl-check">'+items.map(([v,text])=>'<label><input type="checkbox" data-list="'+key+'" value="'+v+'"><span>'+text+'</span></label>').join('')+'</div>'
 const makers=Object.keys(script.makers).map(m=>[m,...script.makers[m].slice(0,2)])
 const box=(name,content)=>'<details><summary>'+name+'</summary>'+content+'</details>'
 function paint(){
  lang=z('zh','en')
  const expanded=root.querySelector('details')?.open
  root.innerHTML='<details'+(expanded?' open':'')+'><summary><strong>'+z('船厂播报','Flight announcements')+'</strong><small></small></summary>'+
   '<p>'+z('欢迎语结束后播报安全提醒，再开始导览。所有厂商共用一种语言。下方的原提示音与自选广播可以单独开关。','Safety messages follow the welcome and precede the tour. One language applies to every manufacturer. Alert sounds and custom audio below have separate controls.')+'</p>'+
   '<div class="fl-options">'+select('fleetVoice',z('播报语言','Spoken language'),[['en','英语','English'],['zh','普通话','Mandarin Chinese']])+
   select('fleetEffect',z('播报效果','Voice effect'),[['auto','跟随登舰欢迎语','Match the welcome'],['dry','干声','Dry voice'],['pa','舰内广播','Ship PA'],['radio','对讲机','Radio']])+
   '<label class="fl-tempo"><span>'+z('中文语速','Mandarin speed')+' <output></output></span><input data-fleet="fleetTempo" type="range" min="100" max="145" step="15" value="115"><span class="fl-ticks" aria-hidden="true"><i>1.00</i><i>1.15</i><i>1.30</i><i>1.45</i></span></label>'+
   select('fleetFrequency',z('受损播报频率','Damage updates'),[['all','每个所选档位','Every selected level'],['balanced','精简','Fewer updates'],['urgent','仅紧急','Critical only']])+'</div>'+
   '<div class="fl-options">'+Object.entries(buttons).map(([k,v])=>sw(k,z(...v))).join('')+'</div>'+
   '<p class="fl-caption-help">'+z('主屏播报字幕默认开启。关闭后，游戏主屏隐藏安全提醒、护盾等船厂播报的中英字幕，声音不变。登舰欢迎语的字幕可在「舰内广播」中单独关闭。','Game captions are on by default. Turn them off to hide bilingual safety messages, shield updates and other flight announcements on the game screen. Audio stays on. For welcome captions, see Ship announcements.')+'</p>'+
   box(z('安全提醒 · 厂商与岗位','Safety message by maker and role'),'<div class="fl-options">'+select('fleetMaker',z('提醒来自','Announcer'),[['auto','跟随载具厂商','Use current manufacturer'],...makers])+
    select('fleetWording',z('提醒内容','Wording'),[['auto','按岗位变化','Match the role'],['pilot','全部用行船不规范','Pilot wording for all']])+'</div>'+
    checks('fleetSeats',script.classes.map(k=>[k,z(...seats[k])]))+'<p>'+z('剜度和无法识别的岗位不自动播报。固定厂商只影响安全提醒。','No automatic message for Vanduul craft or an unconfirmed seat. A fixed maker changes only the safety message.')+'</p>')+
   box(z('护盾与船体 · 播报档位','Shield and hull thresholds'),checks('fleetSteps',script.percentages.slice().sort((a,b)=>b-a).map(n=>[n,n+'%']))+
    '<p>'+z('小型船只用 100%、75%、35%、0%。100% 表示恢复满值。其余船用另外 11 档。精简模式保留 70%、50%、35%、15%、5%、0% 和小船档位，仅紧急模式从 35% 开始。快速掉血只报最紧急的一档。','Small ships use 100%, 75%, 35% and 0%. Full strength is announced only on recovery. Other ships use 11 levels. Fewer updates keeps 70%, 50%, 35%, 15%, 5%, 0% and the small-ship levels. Critical only starts at 35%. Rapid losses trigger just the most urgent call.')+'</p>')+
   box(z('操作回应 · 逐条选择','Choose individual responses'),checks('fleetKeys',Object.entries(script.actions).map(([k,v])=>[k,z(...v).replace(/[。.]+$/,'')]))+
    '<p>'+z('开关以回传状态为准。冷却仅在确认状态变化时回应。空管及对接只确认发送，不代表获批。','System responses require confirmed telemetry. Cooling is announced on a verified change. ATC and docking calls confirm a request, not clearance.')+'</p>')+
   box(z('试听船厂播报','Preview a callout'),'<div class="fl-options">'+select('previewMaker',z('模拟厂商','Sample maker'),makers)+select('previewSeat',z('模拟岗位','Sample role'),script.classes.map(k=>[k,...seats[k]]))+
    select('previewLine',z('示例','Sample'),[['safety','安全提醒','Safety message'],['gate','星门广播','Jump point'],['hull','船体 35%','Hull 35%'],['shields','护盾 35%','Shields 35%'],['weakShields','低护盾警告','Low shields'],['weakHull','低船体警告','Hull warning'],...Object.entries(script.actions).map(([k,v])=>[k,...v])])+
    '<button type="button" data-sample></button></div>')+
   '<p role="status"></p></details>'
 }
 const pick=k=>root.querySelector('[data-fleet="'+k+'"]')
 function update(s,disabled,busy,message){
  state=s
  if(lang!==z('zh','en'))paint()
  root.hidden=!s?.fleetSeats
  if(root.hidden)return
  const playing=s.preview==='fleet'
  root.querySelector('summary small').textContent=z(s.fleetVoice==='zh'?'中文':'英语',s.fleetVoice==='zh'?'Mandarin':'English')+'  ·  '+Object.keys(buttons).filter(k=>s[k]).length+'/'+Object.keys(buttons).length
  for(const el of root.querySelectorAll('[data-fleet]')){
   const k=el.dataset.fleet
   if(k.startsWith('preview'))continue
   if(el.tagName==='BUTTON')el.setAttribute('aria-checked',String(!!s[k]))
   else if(k==='fleetTempo'){
    if(!el.matches(':active'))el.value=s[k]??115
    showTempo(el)
   }else el.value=s[k]
  }
  for(const e of root.querySelectorAll('[data-list]'))e.checked=s[e.dataset.list]?.includes(e.dataset.list==='fleetSteps'?Number(e.value):e.value)
  const b=root.querySelector('[data-sample]')
  b.disabled=(!playing&&(disabled||s.volume===0||busy))
  b.textContent=playing?z('停止','Stop'):z('试听','Play sample')
  const status=root.querySelector('[role=status]')
  status.textContent=message||(playing&&s.previewSource==='system'?z('系统语音试听 · 正式录音未装入','System voice preview · recording not installed'):'')
  status.hidden=!status.textContent
 }
 function showTempo(el){
  const display=(Number(el.value)/100).toFixed(2)+'×'
  el.setAttribute('aria-valuetext',display)
  el.parentElement.querySelector('output').textContent=display
 }
 root.addEventListener('input',({target:el})=>{if(el.dataset.fleet==='fleetTempo')showTempo(el)})
 function save(field,value){submit('set',{key:'general',field,value})}
 root.addEventListener('click',ev=>{
  const b=ev.target.closest('button')
  if(!b||!state)return
  if(b.hasAttribute('data-sample'))submit(state.preview==='fleet'?'stop':'audition',{maker:pick('previewMaker').value,role:pick('previewSeat').value,line:pick('previewLine').value})
  else if(Object.hasOwn(buttons,b.dataset.fleet))save(b.dataset.fleet,!state[b.dataset.fleet])
 })
 root.addEventListener('change',({target:el})=>{
  const {fleet:k,list}=el.dataset
  if(k?.startsWith('fleet'))save(k,k==='fleetTempo'?Number(el.value):el.value)
  if(list)save(list,[...root.querySelectorAll('[data-list="'+list+'"]:checked')].map(e=>list==='fleetSteps'?+e.value:e.value))
 })
 return {update,attach(){if(!root.isConnected)host.before(root)}}
}
