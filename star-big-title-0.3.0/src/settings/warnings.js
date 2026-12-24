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
   ['proximity','接近提示铃','Proximity chime','可自选铃声。未选音频时只保留接近语音。','Optional audio file. Traffic voice has priority.']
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
   ['system','全部故障','All systems','下方七项共用这里的音频，可逐项替换。未选音频或正常关机时静音。','Set a shared file and route for seven systems. Individual files take priority. Silent without a file and on normal shutdown.'],
   ...[['powerAlarm','主电源','Power'],['weaponAlarm','武器','Weapons'],['engineAlarm','推进','Propulsion'],['shieldAlarm','护盾','Shields'],['coolAlarm','冷却','Cooling'],['driveAlarm','量子驱动','Quantum drive'],['radarAlarm','雷达','Radar']].map(([key,cn,en])=>[key,cn,en,'仅在该系统的严重告警灯亮起时提示。','Only on a major warning for this system.'])
  ]],
  ['地点标题','Titles',[
   ['original','A · 原版','A · Original','经典抵达提示','Original arrival cue'],
   ['cinematic','B · 地点大字','B · Cinematic','先重音，后逐字铺开','Impact, then a gentle type-in'],
   ['military','C · 战术简报','C · Tactical','轻颗粒与末行提示','Soft grain and final line accents'],
   ['engineering','D · 危机字卡','D · Emergency','短促的抵达提示','Single arrival cue']
  ]]
 ]
 const titleKeys=new Set(groups[4][2].map(([k])=>k))
 let titleOn=true,titleLevel=35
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
 // Decode inside the sandboxed renderer. Only bounded, uncompressed samples
 // cross IPC. A picker cancellation, write failure or bad file keeps the old cue.
 let soundBank={},revision=0
 const editing=new Set()
 const customOnly=k=>k==='proximity'||k==='system'||k.endsWith('Alarm')
 const describe=k=>{
  const slot=soundBank[k]
  return slot?.custom?z('自定义','Imported'):slot?.group?z('随故障组','Group'):customOnly(k)?z('待选音频','Choose audio'):z('原声','Original')
 }
 function clipRow(k){
  return '<div class="aw-clip" hidden><label>'+z('单项音量','Level')+'<input type="range" min="0" max="100" step="1" data-level="'+k+'"><output></output></label>'+
   '<input type="file" hidden accept="audio/*,.wav,.ogg,.mp3,.opus,.m4a,.flac,.aac" data-file="'+k+'">'+
   '<button type="button" data-import>'+z('选择音频','Choose audio')+'</button><button type="button" data-reset>'+z('恢复默认音源','Reset sound')+'</button>'+
   '<small>'+z('支持本机可解码的 WAV、MP3 等。','Use a decodable WAV, MP3 or similar file. ')+
   (k==='qtTicks'?z('选一声，最长 0.9 秒，倒计时自动响三次。','One tick up to 0.9 s. The countdown repeats it three times.'):z('最长 10 秒。','Up to 10 seconds. '))+
   (titleKeys.has(k)?z('仅在电脑播放。','Plays on PC only.'):z('保存到本机。仅选手机输出时传给已配对手机。','Stored locally. Sent to the paired phone only for phone output.'))+'</small><small class="aw-result" role="status"></small></div>'
 }
 function refreshAudio(){
  for(const e of root.querySelectorAll('[data-edit-sound]')){
   const k=e.dataset.editSound,s=e.closest('[data-cue]'),info=soundBank[k],range=s.querySelector('[data-level]')
   if(titleKeys.has(k)){
    const button=s.querySelector('[data-title-on]')
    button.setAttribute('aria-checked',String(info?.enabled!==false))
    button.disabled=editing.has(k)
    button.querySelector('span').textContent=info?.enabled===false?z('关闭','Off'):z('开启','On')
   }
   e.title=z('调节音量或替换音频','Set level or replace file')
   const current=info?.level??100
   e.textContent=describe(k)+' · '+current+'% '+(e.getAttribute('aria-expanded')==='true'?'−':'+')
   if(document.activeElement!==range){range.value=current;range.nextElementSibling.textContent=current+'%'}
   s.querySelector('[data-reset]').disabled=!info?.custom||editing.has(k)
   s.querySelector('[data-import]').disabled=editing.has(k)
   range.disabled=editing.has(k)
  }
 }
 function pickNote(k){
  return k.endsWith('Alarm')?z('请先在本项或全部故障中选择音频。','Choose an audio file here or under All systems.'):z('请先选择音频。','Choose an audio file first.')
 }
 async function saveSound(k,field,make){
  const row=root.querySelector('[data-cue="'+k+'"]')
  if(editing.has(k)||!row)return
  const feedback=row.querySelector('.aw-result')
  editing.add(k);refreshAudio()
  feedback.textContent=z('保存中…','Saving…')
  try{
   const payload=await make()
   const current=await prefs.setAlertClip(k,field,payload)
   if(!current)throw Error('save')
   revision++
   soundBank=current
   feedback.textContent=z('已保存','Saved')
  }catch(e){
   feedback.textContent=e.message==='duration'?z('时长不符，请选 0.04 秒至 '+(k==='qtTicks'?'0.9':'10')+' 秒的音频。','Choose a clip from 0.04 to '+(k==='qtTicks'?'0.9':'10')+' seconds.'):
    e.message==='size'?z('请使用不超过 30 MB 的文件。','Use a file up to 30 MB.'):
    e.message==='save'?z('写入失败，保留上次设置。','Save failed. Previous setting kept.'):z('此文件无法解码，请换一段音频。','Cannot decode file. Try another clip.')
  }finally{
   editing.delete(k)
   const range=row.querySelector('[data-level]')
   range.value=soundBank[k]?.level??100;range.nextElementSibling.textContent=range.value+'%'
   refreshAudio()
  }
 }
 async function importSample(k,file){
  if(!file.size||file.size>30*1024*1024)throw Error('size')
  const rate=16000
  const decoded=await new OfflineAudioContext(1,1,rate).decodeAudioData(await file.arrayBuffer())
  if(decoded.length<640||decoded.length>(k==='qtTicks'?14400:160000))throw Error('duration')
  const ctx=new OfflineAudioContext(1,decoded.length,rate),input=ctx.createBufferSource()
  input.buffer=decoded;input.connect(ctx.destination);input.start()
  const mono=(await ctx.startRendering()).getChannelData(0)
  const n=mono.length,bytes=new DataView(new ArrayBuffer(n*2)),smooth=u=>u>=1?1:u*u*(3-2*u)
  for(let i=0;i<n;i++){
   const t=i/rate,remaining=(n-1-i)/rate
   const rise=k==='qtTicks'||k==='missile'?1:.35+.65*smooth(t/Math.min(.5,n/rate*.45))
   const fade=rise*smooth(t/Math.min(.012,n/rate*.16))*smooth(remaining/Math.min(.125,n/rate*.23))
   bytes.setInt16(i*2,Math.round(32767*fade*Math.max(-1,Math.min(1,mono[i]))),true)
  }
  const raw=new Uint8Array(bytes.buffer)
  let encoded=''
  for(let i=0;i<raw.length;i+=8192)encoded+=String.fromCharCode(...raw.subarray(i,i+8192))
  return btoa(encoded)
 }
 root.addEventListener('input',ev=>{
  if(ev.target.matches('[data-level]'))ev.target.nextElementSibling.textContent=ev.target.value+'%'
 })
 root.addEventListener('change',ev=>{
  const e=ev.target
  if(e.matches('[data-level]')){
   const n=Number(e.value)
   void saveSound(e.dataset.level,'level',()=>n)
  }else if(e.matches('[data-file]')){
   const file=e.files?.[0];e.value=''
   if(file)void saveSound(e.dataset.file,'clip',()=>importSample(e.dataset.file,file))
  }
 })
 function selectGroup(i){
  section=i
  for(const b of root.querySelectorAll('[data-section]'))b.setAttribute('aria-pressed',String(+b.dataset.section===section))
  for(const r of root.querySelectorAll('[data-cue]'))r.hidden=!groups[i][2].some(c=>c[0]===r.dataset.cue)
  root.querySelector('.aw-size').hidden=section!==1
  for(const node of root.querySelectorAll('.aw-sample,.aw-desc,.aw-footer'))node.hidden=i===4
  root.querySelector('.aw-title-master').hidden=i!==4
  root.classList.toggle('title-audio',i===4)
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
  const all=root.querySelector('[data-title-master]'),fader=root.querySelector('[data-title-level]')
  all.setAttribute('aria-checked',String(titleOn));all.querySelector('span').textContent=titleOn?z('开启','On'):z('关闭','Off')
  if(document.activeElement!==fader)fader.value=titleLevel
  fader.nextElementSibling.textContent=fader.value+'%'
 }
 function render(){
  root.innerHTML='<div class="aw-desc"><div><strong>'+z('声音输出','Sound output')+'</strong><p>'+z('逐项选择电脑或手机，声音跟随所选设备的系统输出。','Choose each output separately. PC follows the system audio device. Phone uses the paired phone layout.')+'</p></div>'+
   '<label>'+z('告警音量','Level')+'<input type="range" min="0" max="100" step="1"/><output></output></label></div>'+
   '<div class="aw-sample"><label for="aw-profile">'+z('试听音色','Audition bank')+'</label><select id="aw-profile"><option value="combat">'+z('战术','Tactical')+'</option><option value="civil">'+z('民航','Airliner')+'</option></select><small>'+z('实飞随船型切换。起源 300i、315p、400i、600i 等用民航提示。来袭声通用。','Automatic in flight. Origin tourers use airliner cues. Missile tone is shared.')+'</small></div>'+
   '<div class="aw-tabs">'+groups.map(([cn,en],i)=>'<button type="button" data-section="'+i+'">'+z(cn,en)+'</button>').join('')+'</div>'+
   '<button type="button" class="aw-help" data-topic="audio">'+z('点百分比旁的 ＋ 换音或调音量　·　查看教程 ↗','Use + beside a level to change a sound　·　View guide ↗')+'</button>'+
   '<div class="aw-title-master"><div><b>'+z('标题音效总开关','All title sounds')+'</b><small>'+z('和「地点大字」页同步。关掉声音仍显示标题，四款可分别设置。','Shared with the Titles page. Muting sound keeps each animation visible.')+'</small></div>'+
   '<label>'+z('总音量','Master')+'<input type="range" min="0" max="100" data-title-level><output></output></label>'+
   '<button type="button" role="switch" data-title-master aria-label="'+z('标题音效','Title sounds')+'"><span></span><i></i></button></div>'+
   '<div class="aw-size"><label for="aw-size">'+z('广播试听','ATC preview')+'</label><select id="aw-size">'+[['auto','当前船型','Current ship'],['short','单音 · 中小型','One · small/medium'],['double','双音 · 600i','Two · 600i'],['triple','三音 · 890 Jump','Three · 890 Jump']].map(([v,a,b])=>'<option value="'+v+'">'+z(a,b)+'</option>').join('')+'</select></div>'+
   '<div class="aw-list">'+rows.map(([key,cn,en,description,detail])=>'<section data-cue="'+key+'"><div><b>'+z(cn,en)+'</b><button type="button" aria-expanded="false" data-edit-sound="'+key+'"></button><small>'+z(description,detail)+'</small></div>'+(titleKeys.has(key)?'<button type="button" role="switch" aria-checked="true" data-title-on="'+key+'" aria-label="'+z(cn,en)+'"><span></span><i></i></button>':'<div role="group" aria-label="'+z(cn,en)+'">'+options.map(([id,c,a])=>'<button type="button" data-route="'+id+'">'+z(c,a)+'</button>').join('')+
     '</div>')+'<button type="button" data-audition="'+key+'">▷　'+z('试听','Test')+'</button>'+clipRow(key)+'</section>').join('')+'</div>'+
   '<p class="aw-footer">'+z('手机首次播放需在仪表内点「启用告警声音」并保持前台。项目关闭时仍可在电脑试听。民航音源来自 FlyByWire A32NX（CC BY-NC-SA 4.0），录音出处见来源说明。','Enable phone audio and keep it visible. Off cues can be tested on PC. Civil cues adapted from FlyByWire A32NX (CC BY-NC-SA 4.0). See Sources.')+'</p>'
  selectGroup(section)
  refreshAudio()
  const token=++revision
  prefs.alertClips?.().then(map=>{if(token===revision&&map){soundBank=map;refreshAudio()}}).catch(()=>{})
  const range=root.querySelector('input')
  range.oninput=()=>{volume=Number(range.value);pct()}
  range.onchange=()=>{prefs.change('alertVolume',Number(range.value))}
  const titles=root.querySelector('[data-title-level]')
  titles.oninput=()=>{titles.nextElementSibling.textContent=titles.value+'%';prefs.adjustVolume?.(Number(titles.value))}
  titles.onchange=()=>prefs.change('volume',Number(titles.value))
 }
 root.addEventListener('click',async ev=>{
  const b=ev.target.closest('button');if(!b)return
  if(b.dataset.section!==undefined){selectGroup(+b.dataset.section);return}
  if(b.hasAttribute('data-title-master')){await prefs.change('sound',!titleOn);return}
  const key=b.closest('[data-cue]')?.dataset.cue;if(!key)return
  const panel=b.closest('[data-cue]').querySelector('.aw-clip')
  if(b.hasAttribute('data-edit-sound')){
   panel.hidden=!panel.hidden;b.setAttribute('aria-expanded',String(!panel.hidden));refreshAudio();return
  }
  if(b.hasAttribute('data-import')){panel.querySelector('input[type=file]').click();return}
  if(b.hasAttribute('data-reset')){await saveSound(key,'clip',()=>null);return}
  if(titleKeys.has(key)){
   if(b.hasAttribute('data-title-on')){
    await saveSound(key,'on',()=>soundBank[key]?.enabled===false)
    if(!panel.hidden)return
    const status=panel.querySelector('.aw-result').textContent
    if(status!==z('已保存','Saved'))flash(status)
    return
   }
   if(!b.hasAttribute('data-audition'))return
   if(!titleOn||titleLevel===0){flash(z('请先打开标题音效并调高总音量。','Enable title sound and raise its master volume.'));return}
   if(soundBank[key]?.enabled===false||soundBank[key]?.level===0){flash(z('请先开启此款并调高单项音量。','Enable this style and raise its level before previewing.'));return}
   await prefs.previewSound?.(key);return
  }
  if(soundBank[key]?.enabled===false&&b.dataset.route!=='off'&&key!=='system'){
   panel.hidden=false;b.closest('[data-cue]').querySelector('[data-edit-sound]').setAttribute('aria-expanded','true');refreshAudio()
   panel.querySelector('.aw-result').textContent=pickNote(key);return
  }
  const choice=b.dataset.route
  if(choice){
   states={...states,[key]:choice};if(key==='system')for(const [k] of groups[3][2])states[k]=choice;fill()
   if(choice==='computer')void desk.enable()
   await prefs.change('alerts',states);return
  }
  if(!b.hasAttribute('data-audition'))return
  if(soundBank[key]?.enabled===false){flash(pickNote(key));return}
  if(soundBank[key]?.level===0||key.endsWith('Alarm')&&soundBank.system?.level===0){flash(z('请调高单项或故障组音量。','Raise the cue or group volume.'));return}
  if(!volume){flash(z('请先调高告警音量。','Raise the volume first.'));return}
  if(states[key]!=='phone')void desk.enable()
  const sent=await prefs.tryAlert?.(key,root.querySelector(key==='atcCall'?'#aw-size':'#aw-profile').value)
  if(!sent)flash(z('当前输出未连接。请先配对手机，再在手机仪表上点一下。','Output unavailable. Pair the phone and tap the dashboard first.'))
  else if(key==='atcCall'&&!soundBank[key]?.custom)flash(({unknown:z('未读到船型，按单音试听','Unknown hull. Single chime preview.'),short:z('单音 · 中小型','One chime'),double:z('双音 · 大型','Two chimes'),triple:z('三音 · 旗舰级','Three chimes')})[sent]||z('仅试听','Preview only'))
  else if(states[key]==='phone')flash(z('试听已发到手机。没听到请点手机上的启用声音。','Test sent. Tap Enable sound on the phone if muted.'))
 })
 return view=>{
  const cn=view.ui==='zh'
  if(zh!==cn){zh=cn;render()}
  titleOn=view.sound!==false;titleLevel=view.volume??35
  states=Object.fromEntries(tones.keys.map(k=>[k,view.alerts?.[k]||'off']))
  if(document.activeElement!==root.querySelector('input'))volume=view.alertVolume??55
  fill()
 }
}
