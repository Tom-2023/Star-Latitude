import tones from '../../../MERIDIAN-1.2/app/src/renderer/v5/alert-tone.js'
export function warnings(root,prefs,z,flash){
 const groups=[
  ['飞行预警','Flight',[
   ['missile','导弹来袭','Missile','跟随来袭警示，解除即停。试听只播一遍。','Follows the missile indicator. Preview plays once.'],
   ['eject','紧急弹射','Ejection advisory','船体完整度 ≤ 10% 时提示，不会执行弹射。','Hull at or below 10%. Does not eject.'],
   ['terrain','低高度','Low terrain','离地 ≤ 120 米，下降 ≥ 12 米/秒。','At most 120 m AGL, descending at 12 m/s or faster.'],
   ['sink','下降过快','Sink rate','离地 ≤ 500 米，下降 ≥ 20 米/秒。','At most 500 m AGL, descending at 20 m/s or faster.'],
   ['pull','拉起','Pull up','离地 ≤ 65 米，按当前下降速率预计 3 秒内触地。仅作游戏提示。','Within 65 m, at least 12 m/s descent and 3 s to contact. Game estimate.'],
   ['traffic','碰撞提醒','Traffic','接近警示灯亮起时英文提醒，无目标识别或避让指令。优先于接近铃。','Proximity voice cue only, without object identification or directions. Supersedes the chime.'],
   ['proximity','接近提示铃','Proximity chime','游戏的接近警示灯亮起时响一次。','One chime when the proximity indicator lights.']
  ]],
  ['量子与广播','Travel & cabin',[
   ['qtDisconnect','退出前奏','Disconnect','预计剩余约 6.8 秒时播放。旅游船用空客提示，其余用运输机提示。','At about 6.8 s remaining. An Airbus cue for tourers, a transport cue for other ships.'],
   ['qtTicks','退出倒计时','Exit ticks','最后 3、2、1 秒各一响。可与前奏分别开启，漏过不补播。','One tick at 3, 2 and 1 s. Independent of disconnect. Missed ticks are skipped.'],
   ['atcCall','空管批准 · 仅试听','ATC clearance · preview','尚无批准回传，发送申请不响。小型及中型一声，大型两声，旗舰三声。','No clearance signal. Requests stay silent. Small and medium 1, large 2, capital 3.'],
   ['fire','火警 · 仅试听','Fire · preview','777 急铃。当前没有独立火警回传，系统离线不会触发。','777 bell. No dedicated fire signal. Never triggered by an offline system.']
  ]],
  ['机载开关','Controls',[
   ['gearUp','起落架收起','Gear up','确认收完后高音一声。','A higher bell after retraction.'],
   ['gearDown','起落架放下','Gear down','确认放完后低音一声。','A lower bell after deployment.'],
   ['doorOpen','舱门开启','Doors open','收到开启状态后，双音上行。','Rising pair after confirmation.'],
   ['doorShut','舱门关闭','Doors closed','收到关闭状态后，双音下行。','Falling pair after confirmation.'],
   ['lock','舱门上锁','Lock','回传已锁后短铃一声。','A short bell on confirmed lock.'],
   ['unlock','舱门解锁','Unlock','回传解锁后轻铃一声。','A softer bell on confirmed unlock.'],
   ['coupled','耦合模式','Coupled flight','收到耦合或解耦切换时响一次。','One cue after a change to coupled flight.'],
   ['vtol','垂直起降','VTOL','部署或收起完成后响一次。','After deployment or retraction finishes.']
  ]],
  ['系统故障','Systems',[
   ['system','全部故障','All systems','批量设置下方七项，可逐项调整。正常关机不响。','Set the seven outputs below together, then adjust individually. Normal shutdowns stay silent.'],
   ...[['powerAlarm','主电源','Power'],['weaponAlarm','武器','Weapons'],['engineAlarm','推进','Propulsion'],['shieldAlarm','护盾','Shields'],['coolAlarm','冷却','Cooling'],['driveAlarm','量子驱动','Quantum drive'],['radarAlarm','雷达','Radar']].map(([key,cn,en])=>[key,cn,en,'仅在该系统的严重告警灯亮起时提示。','Only on a major warning for this system.'])
  ]]
 ]
 const rows=groups.flatMap(r=>r[2])
 let section=0
 const options=[['off','关闭','Off'],['computer','电脑','PC'],['phone','手机','Phone']]
 const desk=tones.player(()=>flash(z('请点一次控制台，再试听。','Click the console to enable audio.')))
 let zh=null,states={},volume=55
 const play=async packet=>{
  if(!packet){desk.stop();return}
  try{await desk.hear(packet,true)}catch{}
 }
 prefs.onAlert?.(play)
 const pct=()=>{root.querySelector('output').textContent=volume+'%'}
 function selectGroup(i){
  section=i
  for(const b of root.querySelectorAll('[data-section]'))b.setAttribute('aria-pressed',String(+b.dataset.section===section))
  for(const r of root.querySelectorAll('[data-cue]'))r.hidden=!groups[i][2].some(c=>c[0]===r.dataset.cue)
  root.querySelector('.aw-size').hidden=section!==1
 }
 function fill(){
  for(const b of root.querySelectorAll('[data-route]'))b.setAttribute('aria-pressed',String(states[b.closest('[data-cue]').dataset.cue]===b.dataset.route))
  for(const b of root.querySelectorAll('[data-audition]')){
   const where=states[b.dataset.audition]==='phone'?z('手机','phone'):z('电脑','PC');
   b.title=z('通过'+where+'试听','Preview on '+where)
   b.setAttribute('aria-label',rows.find(r=>r[0]===b.dataset.audition)[z(1,2)]+' · '+b.title)
  }
  const results=new Set(groups[3][2].slice(1).map(r=>states[r[0]]))
  for(const b of root.querySelectorAll('[data-cue=system] [data-route]'))b.setAttribute('aria-pressed',String(results.size===1&&results.has(b.dataset.route)))
  root.querySelector('input').value=volume;pct()
 }
 function render(){
  root.innerHTML='<div class="aw-desc"><div><strong>'+z('声音输出','Sound output')+'</strong><p>'+z('逐项选择电脑或手机，声音跟随所选设备的系统输出。','Choose each output separately. PC follows the system audio device. Phone uses the paired phone layout.')+'</p></div>'+
   '<label>'+z('告警音量','Level')+'<input type="range" min="0" max="100" step="1"/><output></output></label></div>'+
   '<div class="aw-sample"><label for="aw-profile">'+z('试听音色','Audition bank')+'</label><select id="aw-profile"><option value="combat">'+z('战术','Tactical')+'</option><option value="civil">'+z('民航','Airliner')+'</option></select><small>'+z('实飞随船型切换。起源 300i、315p、400i、600i 等用民航提示。来袭声通用。','Automatic in flight. Origin tourers use airliner cues. Missile tone is shared.')+'</small></div>'+
   '<div class="aw-tabs">'+groups.map(([cn,en],i)=>'<button type="button" data-section="'+i+'">'+z(cn,en)+'</button>').join('')+'</div>'+
   '<div class="aw-size"><label for="aw-size">'+z('广播试听','ATC preview')+'</label><select id="aw-size">'+[['auto','当前船型','Current ship'],['short','单音 · 中小型','One · small/medium'],['double','双音 · 600i','Two · 600i'],['triple','三音 · 890 Jump','Three · 890 Jump']].map(([v,a,b])=>'<option value="'+v+'">'+z(a,b)+'</option>').join('')+'</select></div>'+
   '<div class="aw-list">'+rows.map(([key,cn,en,description,detail])=>'<section data-cue="'+key+'"><div><b>'+z(cn,en)+'</b><small>'+z(description,detail)+'</small></div><div role="group" aria-label="'+z(cn,en)+'">'+options.map(([id,c,a])=>'<button type="button" data-route="'+id+'">'+z(c,a)+'</button>').join('')+
     '</div><button type="button" data-audition="'+key+'">▷　'+z('试听','Test')+'</button></section>').join('')+'</div>'+
   '<p class="aw-footer">'+z('手机首次播放需在仪表内点「启用告警声音」并保持前台。项目关闭时仍可在电脑试听。民航音源来自 FlyByWire A32NX（CC BY-NC-SA 4.0），录音出处见来源说明。','Enable phone audio and keep it visible. Off cues can be tested on PC. Civil cues adapted from FlyByWire A32NX (CC BY-NC-SA 4.0). See Sources.')+'</p>'
  selectGroup(section)
  const range=root.querySelector('input')
  range.oninput=()=>{volume=Number(range.value);pct()}
  range.onchange=()=>{prefs.change('alertVolume',Number(range.value))}
 }
 root.addEventListener('click',async ev=>{
  const b=ev.target.closest('button');if(!b)return
  if(b.dataset.section!==undefined){selectGroup(+b.dataset.section);return}
  const key=b.closest('[data-cue]')?.dataset.cue;if(!key)return
  const choice=b.dataset.route
  if(choice){
   states={...states,[key]:choice};if(key==='system')for(const [k] of groups[3][2])states[k]=choice;fill()
   if(choice==='computer')void desk.enable()
   await prefs.change('alerts',states);return
  }
  if(!volume){flash(z('请先调高告警音量。','Raise the volume first.'));return}
  if(states[key]!=='phone')void desk.enable()
  const sent=await prefs.tryAlert?.(key,root.querySelector(key==='atcCall'?'#aw-size':'#aw-profile').value)
  if(!sent)flash(z('当前输出未连接。请先配对手机，再在手机仪表上点一下。','Output unavailable. Pair the phone and tap the dashboard first.'))
  else if(key==='atcCall')flash(({unknown:z('未读到船型，按单音试听','Unknown hull. Single chime preview.'),short:z('单音 · 中小型','One chime'),double:z('双音 · 大型','Two chimes'),triple:z('三音 · 旗舰级','Three chimes')})[sent]||z('仅试听','Preview only'))
  else if(states[key]==='phone')flash(z('试听已发到手机。没听到请点手机上的启用声音。','Test sent. Tap Enable sound on the phone if muted.'))
 })
 return view=>{
  const cn=view.ui==='zh'
  if(zh!==cn){zh=cn;render()}
  states=Object.fromEntries(tones.keys.map(k=>[k,view.alerts?.[k]||'off']))
  if(document.activeElement!==root.querySelector('input'))volume=view.alertVolume??55
  fill()
 }
}
