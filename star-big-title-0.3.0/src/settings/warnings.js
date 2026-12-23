import tones from '../../../MERIDIAN-1.2/app/src/renderer/v5/alert-tone.js'
export function warnings(root,prefs,z,flash){
 const rows=[
  ['missile','导弹来袭','Incoming missile','收到游戏的导弹来袭信号时提示一次。','Uses the incoming missile warning only.'],
  ['eject','紧急弹射提示','Ejection advisory','船体 ≤ 10% 时与画面同步提示，不会执行弹射。','Matches the hull alert at 10% or less. Never ejects.'],
  ['terrain','近地告警','Terrain closure','飞行时离地 ≤ 120 米、下降 ≥ 12 米/秒。缺少高度数据时静音。','Airborne, at most 120 m AGL and descending at 12 m/s or faster.'],
  ['proximity','接近障碍物','Proximity','游戏的接近警示灯亮起时提示。','Uses the in-game proximity warning.'],
  ['system','系统故障','System fault','电源、武器、推进、护盾、冷却、量子或雷达严重故障。','Major power, weapons, propulsion, shield, cooling, drive or radar fault.']
 ]
 const options=[['off','关闭','Off'],['computer','电脑','PC'],['phone','手机','Phone']]
 const desk=tones.player(()=>flash(z('请点一次控制台，再试听。','Click the console to enable audio.')))
 let zh=null,states={},volume=55
 const play=async packet=>{
  if(!packet){desk.stop();return}
  try{await desk.play(packet.key,packet.volume,true)}catch{}
 }
 prefs.onAlert?.(play)
 const pct=()=>{root.querySelector('output').textContent=volume+'%'}
 function fill(){
  for(const b of root.querySelectorAll('[data-route]'))b.setAttribute('aria-pressed',String(states[b.closest('[data-cue]').dataset.cue]===b.dataset.route))
  for(const b of root.querySelectorAll('[data-audition]')){
   const where=states[b.dataset.audition]==='phone'?z('手机','phone'):z('电脑','PC');
   b.title=z('通过'+where+'试听','Preview on '+where)
   b.setAttribute('aria-label',rows.find(r=>r[0]===b.dataset.audition)[z(1,2)]+' · '+b.title)
  }
  root.querySelector('input').value=volume;pct()
 }
 function render(){
  root.innerHTML='<div class="aw-desc"><div><strong>'+z('声音输出','Sound output')+'</strong><p>'+z('逐项选择电脑或手机，声音跟随所选设备的系统输出。','Choose each output separately. PC follows the system audio device. Phone uses the paired phone layout.')+'</p></div>'+
   '<label>'+z('告警音量','Level')+'<input type="range" min="0" max="100" step="1"/><output></output></label></div>'+
   '<div class="aw-list">'+rows.map(([key,cn,en,description,detail])=>'<section data-cue="'+key+'"><div><b>'+z(cn,en)+'</b><small>'+z(description,detail)+'</small></div><div role="group" aria-label="'+z(cn,en)+'">'+options.map(([id,c,a])=>'<button type="button" data-route="'+id+'">'+z(c,a)+'</button>').join('')+
     '</div><button type="button" data-audition="'+key+'">▷　'+z('试听','Test')+'</button></section>').join('')+'</div>'+
   '<p class="aw-footer">'+z('第一次使用手机播放，请在手机仪表上点一下启用声音，保持前台并检查媒体音量。手机断开时保持静音。关闭的项目仍可用电脑试听。','Tap the phone dashboard once to enable audio. Keep it visible and check media volume. A disconnected phone stays silent. Test uses PC when off.')+'</p>'
  const range=root.querySelector('input')
  range.oninput=()=>{volume=Number(range.value);pct()}
  range.onchange=()=>{prefs.change('alertVolume',Number(range.value))}
 }
 root.addEventListener('click',async ev=>{
  const b=ev.target.closest('button');if(!b)return
  const key=b.closest('[data-cue]')?.dataset.cue;if(!key)return
  const choice=b.dataset.route
  if(choice){
   states={...states,[key]:choice};fill()
   if(choice==='computer')void desk.enable()
   await prefs.change('alerts',states);return
  }
  if(!volume){flash(z('请先调高告警音量。','Raise the volume first.'));return}
  if(states[key]!=='phone')void desk.enable()
  const sent=await prefs.tryAlert?.(key)
  if(!sent)flash(z('当前输出未连接。请先配对手机，再在手机仪表上点一下。','Output unavailable. Pair the phone and tap the dashboard first.'))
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
