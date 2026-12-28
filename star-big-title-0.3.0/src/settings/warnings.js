import zhFighter from '../fighter-zh.json'
import tones from '../../../MERIDIAN-1.2/app/src/renderer/v5/alert-tone.js'
import { ruleEditor } from './warning-rules.js'
export function warnings(root,prefs,z,flash){
 const triggers=ruleEditor(root,z,saveSound)
 const groups=[
  ['飞行预警','Flight',[
   ['missile','导弹来袭','Missile','跟随来袭警示，解除即停。试听只播一遍。','Follows the missile indicator. Preview plays once.'],
   ['eject','紧急弹射 · 循环警铃','Ejection · loop','船体 ≤ 10% 响，修复至 15% 停。点全屏只收画面，本次静音可点喇叭或右键托盘。不会代你弹射。','Starts at 10%, clears at 15%. Dismiss to keep the alarm, or mute from the speaker or tray. No auto-eject.'],
   ['ejectVoice','全员撤离 · 口令','Abandon ship · voice','各席位共用，默认连播三遍，随后只响警铃。口令和警铃可分别选择输出、调音量或换音。','All seats. Three calls by default, then the alarm alone. Set voice and alarm levels, routes and samples independently.'],
   ['mamba','Mamba Out · 严重受损','Mamba Out · critical','自选音频。完整度从 1% 以上降至 1% 及以下时单独响一次。不能据此判定爆炸。','Import audio. Once on crossing 1% hull from above. Not a confirmed explosion.'],
   ['terrain','低高度','Low terrain','离地低于 500 米，下降速度达到 12 米/秒。','Below 500 m AGL, descending at 12 m/s or faster.'],
   ['sink','下降过快','Sink rate','离地 ≤ 5,000 米，下降速度达到 20 米/秒。','At or below 5,000 m AGL, descending at 20 m/s or faster.'],
   ['pull','拉起','Pull up','下降 ≥ 12 米/秒时按离地高度推算，预计触地前约 11～20 秒提醒。急降或晚收到数据时可能更晚。','Estimated 11–20 s to ground when descending at least 12 m/s. Sudden dives or late data shorten the warning.'],
   ['gearCheck','近地未放起落架','Gear up near ground','仅近地下降时提醒。','Only while descending near the ground.'],
   ['traffic','接近警示 · 语音','Traffic','跟随游戏接近灯，无法判断前方障碍物距离或方向。语音优先于铃声。','Proximity voice cue only, without object identification or directions. Supersedes the chime.'],
   ['proximity','接近提示铃','Proximity chime','可自选铃声。未选音频时只保留接近语音。','Optional audio file. Traffic voice has priority.']
  ]],
  ['量子与广播','Travel & cabin',[
   ['easonAck','伊森 · 唤醒应答','Eason · wake reply','液态玻璃沿用专属提示音。经典和战术简报保留原唤醒声，执行后回应「Copy that」。游戏内应答跟随舰长导览音色。','Liquid Glass uses its own chimes. Classic and Tactical Briefing keep their original wake sound and reply “Copy that” after a command. In flight, Eason uses the captain’s tour voice.'],
   ['cabinPA','登舰 30 秒 · 客舱广播','Cabin announcement · 30 s','仅旅游客运船。落座满 30 秒且主电稳定后播放，前后双铃。警报优先。','Touring and passenger ships. 30 s seated with stable main power. Bookended by chimes. Alerts take priority.'],
   ...[['Pilot','驾驶员','Pilot'],['Captain','舰长','Captain'],['Gunner','炮手','Gunner'],['Engineer','工程师','Engineer'],['Torpedo','鱼雷操控员','Torpedo officer']].map(([id,cn,en])=>['welcome'+id,'登舰 · '+cn,'Welcome · '+en,'落座且主电开启 3 秒后播报，昵称不读。','After 3 seconds seated with main power on. No nickname spoken.']),
   ['qtDisconnect','退出前奏','Disconnect','预计剩余约 6.8 秒时播放。旅游船用空客提示，其余用运输机提示。','At about 6.8 s remaining. An Airbus cue for tourers, a transport cue for other ships.'],
   ['qtTicks','退出倒计时','Exit ticks','最后 3、2、1 秒各一响。可与前奏分别开启，漏过不补播。','One tick at 3, 2 and 1 s. Independent of disconnect. Missed ticks are skipped.'],
   ['atcCall','空管批准 · 仅试听','ATC clearance · preview','尚无批准回传，发送申请不响。小型及中型一声，大型两声，旗舰三声。','No clearance signal. Requests stay silent. Small and medium 1, large 2, capital 3.'],
   ['fire','火警 · 仅试听','Fire · preview','777 急铃。当前没有独立火警回传，系统离线不会触发。','777 bell. No dedicated fire signal. Never triggered by an offline system.']
  ]],
  ['机载开关','Controls',[
   ['gearUp','起落架收起','Gear up','回传确认收起到位时播报一次。','One call when fully retracted.'],
   ['gearDown','起落架放下','Gear down','回传确认放下到位时播报一次。','One call when fully deployed.'],
   ['doorOpen','舱门开启','Doors open','收到开启状态后，双音上行。','Rising pair after confirmation.'],
   ['doorShut','舱门关闭','Doors closed','收到关闭状态后，双音下行。','Falling pair after confirmation.'],
   ['lock','舱门上锁','Lock','回传已锁后短铃一声。','A short bell on confirmed lock.'],
   ['unlock','舱门解锁','Unlock','回传解锁后轻铃一声。','A softer bell on confirmed unlock.'],
   ['coupled','耦合模式','Coupled flight','收到耦合或解耦切换时响一次。','One cue after a change to coupled flight.'],
   ['vtol','垂直起降','VTOL','部署或收起完成后响一次。','After deployment or retraction finishes.']
  ]],
  ['系统故障','Systems',[
   ['system','全部故障','All systems','默认按系统分声。可统一改成航空双响，也可逐项换音。同一时间只响一声，正常关机不响。','Distinct cues by system or one sound for all. Individual overrides take priority. Normal shutdown is silent.'],
   ...[['powerAlarm','主电源','Power'],['weaponAlarm','武器','Weapons'],['engineAlarm','推进','Propulsion'],['shieldAlarm','护盾','Shields'],['coolAlarm','冷却','Cooling'],['driveAlarm','量子驱动','Quantum drive'],['radarAlarm','雷达 · 疑似被锁定','Radar · possible lock']].map(([key,cn,en])=>[key,cn,en,'仅在该系统的严重告警灯亮起时提示。','Only on a major warning for this system.'])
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
 let outputs={audioEnabled:true,briefingVoice:true,tourVoice:true}
 const rows=groups.flatMap(r=>r[2])
 let section=0
 const options=[['off','关闭','Off'],['computer','电脑','PC'],['phone','手机','Phone']]
 const desk=tones.player(()=>flash(z('请点一次控制台，再试听。','Click the console to enable audio.')))
 let zh=null,states={},volume=55
 const play=async packet=>{
  stopMix()
  if(!packet||!outputs.audioEnabled){desk.hear(null);return}
  try{await desk.hear(packet,true)}catch{}
 }
 prefs.onAlert?.(play)
 const pct=()=>{root.querySelector('.aw-desc output').textContent=volume+'%'}
 // Decode inside the sandboxed renderer. Only bounded, uncompressed samples
 // cross IPC. A picker cancellation, write failure or bad file keeps the old cue.
 let soundBank={},revision=0
 const editing=new Set()
 const customOnly=k=>k==='mamba'||k==='proximity'
 const faultPresets=[['warning','航空双响','Aviation chime'],['navy-a','低音总警铃','Low pulse'],['navy-c','动力双音','Two tones'],['navy-d','甲板缓扫','Deck sweep'],['navy-e','电子短波','Electronic pulse']]
 const englishPresets=(id)=>[[id,'本机英文 · 女声','English · female'],[id+'-male','本机英文 · 男声','English · male']]
 const gearSounds=[['too-low-gear','737 · 近地警告','737 · GPWS'],['fbw-too-low-gear','A32NX · 近地警告','A32NX · GPWS'],['777-too-low-gear','777 · 近地警告','777 · GPWS'],...englishPresets('gear-check'),faultPresets[0]]
 const gearSwitch=id=>[...englishPresets(id),['original','原版提示铃','Original bell']]
 const presets=[...gearSounds,...gearSwitch('gear-up'),...gearSwitch('gear-down'),...englishPresets('radar-lock')].filter(([k])=>k!=='original')
 const presetNames={...Object.fromEntries(presets.map(([k,a,b])=>[k,[a,b]])),...Object.fromEntries(faultPresets.map(([k,a,b])=>[k,[a,b]])),'navy-b':['舰内脉冲','Ship pulse'],'evac-cabin':['客舱双铃','Cabin chime'],'evac-general':['连续起伏','Rising siren'],factory:['跟随舰型','By ship'],modules:['按系统分声','By system']}
 const describe=k=>{
  const slot=soundBank[k]
  if(slot?.voice==='fighter-zh')return k==='ejectVoice'?z('小型战机 · 中文','Small fighter · ZH'):z('战机中文','Fighter · ZH')
  const id=slot?.voice==='group'?slot.resolved:slot?.voice
  if(id&&Object.hasOwn(presetNames,id))return z(...presetNames[id])
  if(slot?.voice==='group'&&id==='custom')return z('随故障组','Group sound')
  if(slot?.voice==='evac')return z('航空撤离','Evacuation')
  if(slot?.voice==='original'&&(k==='gearUp'||k==='gearDown'))return z('原版提示铃','Original bell')
  if(slot?.voice==='original')return z('原声','Original')
  return slot?.custom?z('自定义','Imported'):slot?.group?z('随故障组','Group'):customOnly(k)?z('待选音频','Choose audio'):z('原声','Original')
 }
 function clipRow(k){
  let choices=k.endsWith('Alarm')?[['group','跟随故障组','Group setting'],...(k==='radarAlarm'?englishPresets('radar-lock'):[]),...faultPresets]:{gearCheck:gearSounds,gearUp:gearSwitch('gear-up'),gearDown:gearSwitch('gear-down'),eject:[['factory','跟随舰型','By ship'],['evac-cabin','客舱双铃 · 旅游和客船','Passenger cabin'],['evac-general','连续起伏 · 通用','Rising siren'],['navy-b','B · 舰内脉冲','B · Ship pulse'],['original','旧版原声','Legacy alarm'],['evac','航空撤离铃','Evacuation horn']],system:[['modules','按系统分声','By system'],...faultPresets],traffic:[['original','Traffic · 语音','Traffic voice'],['warning','接近 · 双响','Proximity beeps']]}[k]
  if(Object.hasOwn(zhFighter,k))choices=[...(choices||[['original','原有设置','Original']]),['fighter-zh','中文战机报警声音','Chinese fighter alerts']]
  const preset=choices?'<label class="aw-choice">'+z('提示音','Sound')+'<select data-voice="'+k+'">'+choices.concat([['custom','自选音频','Imported']]).map(([id,cn,en])=>'<option value="'+id+'">'+z(cn,en)+'</option>').join('')+'</select></label>':''
  return '<div class="aw-clip" hidden>'+preset+(Object.hasOwn(zhFighter,k)?'<small data-zh-clip hidden></small>':'')+'<label>'+z('单项音量','Level')+'<input type="range" min="0" max="100" step="1" data-level="'+k+'"><output></output></label>'+
   '<input type="file" hidden accept="audio/*,.wav,.ogg,.mp3,.opus,.m4a,.flac,.aac" data-file="'+k+'">'+
   '<button type="button" data-import>'+z('选择音频','Choose audio')+'</button><button type="button" data-reset>'+z('恢复默认音源','Reset sound')+'</button>'+
   '<small>'+z('支持本机可解码的 WAV、MP3 等。','Use a decodable WAV, MP3 or similar file. ')+
   (k==='qtTicks'?z('选一声，最长 0.9 秒，倒计时自动响三次。','One tick up to 0.9 s. The countdown repeats it three times.'):k==='cabinPA'?z('干声最长 5.55 秒。','Dry voice up to 5.55 s. '):z('最长 10 秒。','Up to 10 seconds. '))+
   (titleKeys.has(k)?z('仅在电脑播放。','Plays on PC only.'):z('保存到本机。仅选手机输出时传给已配对手机。','Stored locally. Sent to the paired phone only for phone output.'))+'</small><small class="aw-result" role="status"></small></div>'
 }
 const defaultVoice={evacMode:'three',evacBalance:50,voice:'factory',effect:'auto',subtitles:true,tour:false}
 function speechMenu(){
  const select=(id,label,values)=>'<label><span>'+label+'</span><select '+(id==='hull'?'id="aw-hull"':'data-speech="'+id+'"')+'>'+values.map(([k,a,b])=>'<option value="'+k+'">'+z(a,b)+'</option>').join('')+'</select></label>'
  return '<div class="aw-bridge" hidden><div><b>'+z('舰内广播','Ship announcements')+'</b><small>'+z('小型战机用对讲，中大型船用广播。专用工业和海盗声线保持男声。自选音频优先。','Radio on small fighters, PA on larger ships. Dedicated industrial and pirate voices stay male. Imports override presets.')+'</small></div><div class="aw-bank">'+
    select('voice',z('声音','Voice'),[['factory','跟随船厂','By manufacturer'],['male','自动 · 男声','Auto · male'],['female','自动 · 女声','Auto · female'],['anchor','Anchor · 军用男','Anchor'],['precision','Precision · 军用女','Precision'],['horizon','Horizon · 民用男','Horizon'],['nourish','Nourish · 民用女','Nourish']])+
    select('effect',z('通道','Effect'),[['auto','跟随船型','By ship size'],['radio','对讲机','Radio'],['pa','舰内广播','PA']])+
    select('hull',z('试听舰型','Audition ship'),[['rsi','RSI 北极星','RSI Polaris'],['combat','短剑 · 单座','Gladius'],['aegis','伊德里斯','Idris'],['drake','德雷克 铁甲','Drake Ironclad'],['heavy','回收者','Reclaimer'],['hauler','货 C','Hull C'],['civil','起源 600i','Origin 600i'],['liner','起源 890 Jump','Origin 890 Jump'],['carrack','克拉克','Carrack'],['galaxy','银河','Galaxy']])+
    '<label class="aw-check"><input type="checkbox" data-speech="subtitles" role="switch"><span>'+z('主屏欢迎字幕','Welcome captions')+'</span></label></div>'+
    '<small class="aw-caption-help">'+z('主屏欢迎字幕默认开启。关闭后，游戏主屏不再显示登舰欢迎语、客舱广播和撤离口令的中英字幕，声音不变。安全提醒字幕请在「船厂播报」中设置。','Welcome captions are on by default. Turn them off to hide bilingual captions for greetings, cabin announcements and evacuation calls on the game screen. Audio stays on. For safety captions, see Flight announcements.')+'</small>'+
    '<div class="aw-incident"><label>'+z('撤离播放','Evacuation')+'<select data-speech="evacMode">'+
     [['three','口令三遍，警铃持续','Three calls, continuous alarm'],['loop','口令和警铃都循环','Loop voice and alarm'],['40s','口令三遍，警铃共 40 秒','Three calls, stop at 40 seconds']].map(([id,cn,en])=>'<option value="'+id+'">'+z(cn,en)+'</option>').join('')+'</select></label>'+
     '<small>'+z('跟随舰型时，旅游和客运船用客舱双铃，北极星用 B 型脉冲，其他船用连续起伏声。离舰、切换场景或丢失船只状态时停止。','By ship uses a chime on passenger ships, the B pulse on Polaris and a rising siren elsewhere. Stops on exit, scene change or signal loss.')+'</small>'+
     '<div class="aw-mix"><label><span class="aw-mix-ticks"><span>'+z('人声更清楚','Clearer voice')+'</span><span data-mix-label></span><span>'+z('警铃更明显','Stronger alarm')+'</span></span>'+
     '<input type="range" min="0" max="100" step="1" value="50" data-speech="evacBalance" aria-label="'+z('撤离人声与警铃平衡','Evacuation voice and alarm balance')+'"></label>'+
     '<button type="button" data-mix-reset>'+z('恢复原版','Reset')+'</button><button type="button" data-mix-play aria-pressed="false">'+z('试听混音','Test mix')+'</button></div>'+
     '<small class="aw-mix-help">'+z('只调整口令播放时的比例。说完后警铃恢复原音量。试听在电脑上播放一遍。','Adjusts the mix while speaking. The alarm returns to its own level afterwards. Preview once on this computer.')+'</small></div><small data-speech-status role="status"></small></div>'
 }
 // An audition gets a separate, short-lived player. It never broadcasts a
 // game event to other screens and cannot displace an incoming warning.
 let audition=null,mixToken=0,mixPlayer,speechVolume=100
 function setSpeechVolume(value){
  speechVolume=value
  desk.setSpeechVolume(value)
  mixPlayer?.setSpeechVolume(value)
 }
 const slider=()=>root.querySelector('[data-speech="evacBalance"]')
 function showMix(){
  const f=slider()
  if(!f)return
  const offset=Number(f.value)-50
  const label=!offset?z('原版','Original'):offset<0?z('偏人声 ','Voice ')+Math.abs(offset):z('偏警铃 ','Alarm ')+offset
  root.querySelector('[data-mix-label]').textContent=label
  f.setAttribute('aria-valuetext',label)
  const btn=root.querySelector('[data-mix-play]')
  btn.textContent=audition?z('停止试听','Stop test'):z('试听混音','Test mix')
  btn.setAttribute('aria-pressed',String(!!audition))
  const reset=root.querySelector('[data-mix-reset]')
  reset.disabled=offset===0||editing.has('welcomeCaptain')
 }
 function stopMix(){
  mixToken++
  if(!audition)return
  clearInterval(audition.loop);clearTimeout(audition.end)
  mixPlayer.hear(null);audition=null;showMix()
 }
 function renewMix(){
  const item=audition
  if(!item?.ready)return
  if(!slider()?.getClientRects().length||document.hidden)return stopMix()
  void mixPlayer.hear({...item.alarm,pcm:true,evacBalance:Number(slider().value)},true)
 }
 async function previewMix(){
  if(audition)return stopMix()
  if(!volume){flash(z('请先调高告警音量。','Raise the volume first.'));return}
  const id=++mixToken
  if(!mixPlayer){mixPlayer=tones.player();mixPlayer.setSpeechVolume(speechVolume)}
  if(!await mixPlayer.enable()||id!==mixToken)return
  try{
   const parts=await prefs.tryAlert('evacMix',root.querySelector('#aw-hull').value)
   if(id!==mixToken)return
   if(!Array.isArray(parts)||parts.length!==2){flash(z('请检查两项音量，或等本次警报结束后再试听。','Check both levels or wait for the active alert to end.'));return}
   const [alarm,call]=parts
   const item=audition={alarm:{...alarm,live:'keep',id,evacBalance:Number(slider().value)}}
   showMix()
   if(!await mixPlayer.hear(item.alarm,true)||id!==mixToken)throw Error('interrupted')
   item.ready=true
   item.loop=setInterval(renewMix,350)
   if(!await mixPlayer.hear(call,true)||id!==mixToken)throw Error('interrupted')
   const duration=Math.min(14000,Math.ceil(atob(call.pcm).length/32)+1050)
   item.end=setTimeout(()=>{if(id===mixToken)stopMix()},duration)
  }catch{if(id===mixToken){stopMix();flash(z('混音试听未能启动','Could not play the mix'))}}
 }
 window.addEventListener('pagehide',stopMix)
 function fighterCredit(){
  return '<div class="aw-airbank"><span>'+z('点单项旁的 ＋，可单独选用「中文战机报警声音」。','Use + on each alert to select Chinese fighter alerts.')+'</span>'+
   '<span>'+z('感谢 ','Sounds by ')+'<button class="ref" type="button" data-open="fighterCredit">PinkNekoPunch ↗</button>'+z(' 提供音效','')+'</span></div>'
 }
 function refreshAudio(){
  const config=soundBank.welcomeCaptain?.presentation||defaultVoice
  for(const field of root.querySelectorAll('[data-speech]')){
   if(field.type==='checkbox')field.checked=config[field.dataset.speech]
   else field.value=config[field.dataset.speech]??defaultVoice[field.dataset.speech]
   field.disabled=editing.has('welcomeCaptain')
  }
  showMix()
  for(const e of root.querySelectorAll('[data-edit-sound]')){
   const k=e.dataset.editSound,s=e.closest('[data-cue]'),info=soundBank[k],range=s.querySelector('[data-level]')
   if(titleKeys.has(k)){
    const button=s.querySelector('[data-title-on]')
    button.setAttribute('aria-checked',String(info?.enabled!==false))
    button.disabled=editing.has(k)
    button.querySelector('span').textContent=info?.enabled===false?z('关闭','Off'):z('开启','On')
   }
   triggers.refresh(s,k,info,editing.has(k))
   e.title=z('调节音量或替换音频','Set level or replace file')
   const current=info?.level??100
   e.textContent=describe(k)+' · '+current+'% '+(e.getAttribute('aria-expanded')==='true'?'−':'+')
   if(document.activeElement!==range){range.value=current;range.nextElementSibling.textContent=current+'%'}
   s.querySelector('[data-reset]').disabled=!info?.custom||editing.has(k)
   const picker=s.querySelector('[data-voice]')
   const tip=s.querySelector('[data-zh-clip]')
   if(tip){
    tip.hidden=info?.voice!=='fighter-zh'
    tip.textContent=z('录音　','Recording　')+z(...zhFighter[k])+(k==='ejectVoice'?z('　仅小型战机，其他舰船仍播放撤离广播。','　Small fighters only. Other ships keep the evacuation call.'):['coolAlarm','engineAlarm','powerAlarm'].includes(k)?z('　由本项故障灯触发，具体故障原因以游戏为准。','　Based on the warning lamp. Check the game for the cause.'):'')
   }
   if(picker){
    picker.disabled=editing.has(k)
    picker.querySelector('option[value=custom]').disabled=!info?.custom
    picker.value=info?.voice||picker.options[0].value
   }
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
  const feedback=row.querySelector(field==='rule'?'.aw-rule-note':'.aw-result')
  editing.add(k);refreshAudio()
  feedback.textContent=z('保存中…','Saving…')
  try{
   const payload=await make()
   const current=await prefs.setAlertClip(k,field,payload)
   if(!current)throw Error('save')
   revision++
   soundBank=current
   feedback.textContent=z('已保存','Saved')
   return true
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
  if(decoded.length<640||decoded.length>(k==='qtTicks'?14400:k==='cabinPA'?88800:160000))throw Error('duration')
  const ctx=new OfflineAudioContext(1,decoded.length,rate),input=ctx.createBufferSource()
  input.buffer=decoded;input.connect(ctx.destination);input.start()
  const mono=(await ctx.startRendering()).getChannelData(0)
  const n=mono.length,bytes=new DataView(new ArrayBuffer(n*2)),smooth=u=>u>=1?1:u*u*(3-2*u)
  for(let i=0;i<n;i++){
   const t=i/rate,remaining=(n-1-i)/rate
   const rise=k==='qtTicks'||k==='missile'?1:.35+.65*smooth(t/Math.min(k==='pull'?.08:.5,n/rate*.45))
   const fade=rise*smooth(t/Math.min(.012,n/rate*.16))*smooth(remaining/Math.min(.125,n/rate*.23))
   bytes.setInt16(i*2,Math.round(32767*fade*Math.max(-1,Math.min(1,mono[i]))),true)
  }
  const raw=new Uint8Array(bytes.buffer)
  let encoded=''
  for(let i=0;i<raw.length;i+=8192)encoded+=String.fromCharCode(...raw.subarray(i,i+8192))
  return btoa(encoded)
 }
 root.addEventListener('input',ev=>{
  if(ev.target===slider()){showMix();renewMix();return}
  if(ev.target.matches('[data-level]'))ev.target.nextElementSibling.textContent=ev.target.value+'%'
 })
 root.addEventListener('change',ev=>{
  const e=ev.target
  if(e!==slider()&&(e.id==='aw-hull'||e.matches('[data-speech],[data-voice],[data-level]')))stopMix()
  if(e.matches('[data-speech]')){
   const field=e.dataset.speech
   const config={...defaultVoice,...soundBank.welcomeCaptain?.presentation,[field]:e.type==='checkbox'?e.checked:e.type==='range'?Number(e.value):e.value}
   const status=root.querySelector('[data-speech-status]')
   status.textContent=z('保存中…','Saving…')
   void saveSound('welcomeCaptain','presentation',()=>config).then(()=>{
    status.textContent=soundBank.welcomeCaptain?.presentation?.[field]===config[field]?z('已保存','Saved'):z('保存失败，请重试','Save failed')
   })
   return
  }
  if(e.matches('[data-voice]')){const selected=e.value;void saveSound(e.dataset.voice,'voice',()=>selected)}else if(e.matches('[data-level]')){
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
  root.querySelector('.aw-airbank').hidden=i===4||!groups[i][2].some(([key])=>Object.hasOwn(zhFighter,key))
  root.querySelector('.aw-size').hidden=section!==1
  root.querySelector('.aw-bridge').hidden=section>1
  root.querySelector('.aw-incident').hidden=section!==0
  for(const node of root.querySelectorAll('.aw-sample,.aw-desc,.aw-footer'))node.hidden=i===4
  root.querySelector('.aw-title-master').hidden=i!==4
  root.classList.toggle('title-audio',i===4)
 }
 function globalControls(){
  const toggles=[['audioEnabled','声音总开关','Master audio'],['briefingVoice','任务简报旁白','Mission narration'],['tourVoice','舰船导览语音','Ship tour narration']]
  return '<div class="aw-global">'+toggles.map(([key,cn,en])=>'<button type="button" role="switch" data-output="'+key+'" aria-label="'+z(cn,en)+'"><b>'+z(cn,en)+'</b><span></span><i></i></button>').join('')+'<p role="status"></p><div id="aw-master"></div></div>'
 }
 function fill(){
  const muted=!outputs.audioEnabled
  for(const b of root.querySelectorAll('[data-output]')){
   const on=outputs[b.dataset.output]
   b.setAttribute('aria-checked',String(on))
   b.querySelector('span').textContent=on?z('开启','On'):z('关闭','Off')
  }
  const note=root.querySelector('.aw-global p')
  const message=muted?z('已全部静音，含试听。打开总开关即可按下方设置恢复声音。','All audio, including tests, is muted. Turn on master audio to resume with these settings.'):z('新安装时告警和欢迎语从电脑播放。关闭总开关会静音所有设备，保留分项设置和音量。','Alerts and greetings start on PC for new installs. Master audio mutes all displays without changing individual settings or levels.')
  if(note.textContent!==message)note.textContent=message
  root.querySelector('[data-mix-play]').disabled=muted

  for(const b of root.querySelectorAll('[data-route]'))b.setAttribute('aria-pressed',String(states[b.closest('[data-cue]').dataset.cue]===b.dataset.route))
  for(const b of root.querySelectorAll('[data-audition]')){
   const where=states[b.dataset.audition]==='phone'?z('手机','phone'):z('电脑','PC');
   b.disabled=muted
   b.title=muted?z('请先打开声音总开关','Enable master audio first'):z('通过'+where+'试听','Preview on '+where)
   b.setAttribute('aria-label',rows.find(r=>r[0]===b.dataset.audition)[z(1,2)]+' · '+b.title)
  }
  const results=new Set(groups[3][2].slice(1).map(r=>states[r[0]]))
  for(const b of root.querySelectorAll('[data-cue=system] [data-route]'))b.setAttribute('aria-pressed',String(results.size===1&&results.has(b.dataset.route)))
  root.querySelector('.aw-desc input').value=volume;pct()
  const all=root.querySelector('[data-title-master]'),fader=root.querySelector('[data-title-level]')
  all.setAttribute('aria-checked',String(titleOn));all.querySelector('span').textContent=titleOn?z('开启','On'):z('关闭','Off')
  if(document.activeElement!==fader)fader.value=titleLevel
  fader.nextElementSibling.textContent=fader.value+'%'
 }
 function render(){
  root.innerHTML=globalControls()+'<section id="aw-routing" hidden></section><div class="aw-desc"><div><strong>'+z('声音输出','Sound output')+'</strong><p>'+z('iPad 也选「手机」。用「手机仪表盘」连接后，点顶部「启用告警声音」，或点仪表上的「•••」查看声音状态。','For iPad choose Phone. Connect as Phone dashboard. Tap Enable alert sounds at the top or check audio in the ••• menu.')+'</p></div>'+
   '<label>'+z('告警音量','Level')+'<input type="range" min="0" max="100" step="1"/><output></output></label></div>'+
   fighterCredit()+'<div class="aw-sample"><label for="aw-profile">'+z('试听音色','Audition bank')+'</label><select id="aw-profile"><option value="combat">'+z('战术','Tactical')+'</option><option value="civil">'+z('民航','Airliner')+'</option></select><small>'+z('实飞随船型切换。起源 300i、315p、400i、600i 等用民航提示。来袭声通用。','Automatic in flight. Origin tourers use airliner cues. Missile tone is shared.')+'</small></div>'+
   '<div class="aw-tabs">'+groups.map(([cn,en],i)=>'<button type="button" data-section="'+i+'">'+z(cn,en)+'</button>').join('')+'</div>'+
   '<button type="button" class="aw-help" data-topic="audio">'+z('点 ＋ 换音调音量　点触发条件设阈值　·　查看教程 ↗','Use + for sound or Triggers for limits　·　View guide ↗')+'</button>'+
   speechMenu()+'<div class="aw-title-master"><div><b>'+z('标题音效总开关','All title sounds')+'</b><small>'+z('和「地点大字」页同步。关掉声音仍显示标题，四款可分别设置。','Shared with the Titles page. Muting sound keeps each animation visible.')+'</small></div>'+
   '<label>'+z('总音量','Master')+'<input type="range" min="0" max="100" data-title-level><output></output></label>'+
   '<button type="button" role="switch" data-title-master aria-label="'+z('标题音效','Title sounds')+'"><span></span><i></i></button></div>'+
   '<div class="aw-size"><label for="aw-size">'+z('广播试听','ATC preview')+'</label><select id="aw-size">'+[['auto','当前船型','Current ship'],['short','单音 · 中小型','One · small/medium'],['double','双音 · 600i','Two · 600i'],['triple','三音 · 890 Jump','Three · 890 Jump']].map(([v,a,b])=>'<option value="'+v+'">'+z(a,b)+'</option>').join('')+'</select></div>'+
   '<div class="aw-list">'+rows.map(([key,cn,en,description,detail])=>'<section data-cue="'+key+'"><div><b>'+z(cn,en)+'</b><button type="button" aria-expanded="false" data-edit-sound="'+key+'"></button>'+triggers.button(key)+'<small class="aw-summary">'+z(description,detail)+'</small></div>'+(titleKeys.has(key)?'<button type="button" role="switch" aria-checked="true" data-title-on="'+key+'" aria-label="'+z(cn,en)+'"><span></span><i></i></button>':'<div role="group" aria-label="'+z(cn,en)+'">'+options.map(([id,c,a])=>'<button type="button" data-route="'+id+'">'+z(c,a)+'</button>').join('')+
     '</div>')+'<button type="button" data-audition="'+key+'">▷　'+z('试听','Test')+'</button>'+triggers.panel(key)+clipRow(key)+'</section>').join('')+'</div>'+
   '<p class="aw-footer">'+z('手机首次播放需在仪表内点「启用告警声音」并保持前台。项目关闭时仍可在电脑试听。民航音源来自 FlyByWire A32NX（CC BY-NC-SA 4.0），录音出处见来源说明。','Enable phone audio and keep it visible. Off cues can be tested on PC. Civil cues adapted from FlyByWire A32NX (CC BY-NC-SA 4.0). See Sources.')+'</p>'
  selectGroup(section)
  refreshAudio()
  const token=++revision
  prefs.alertClips?.().then(map=>{if(token===revision&&map){soundBank=map;refreshAudio()}}).catch(()=>{})
  const range=root.querySelector('.aw-desc input')
  range.oninput=()=>{volume=Number(range.value);pct()}
  range.onchange=()=>{prefs.change('alertVolume',Number(range.value))}
  const titles=root.querySelector('[data-title-level]')
  titles.oninput=()=>{titles.nextElementSibling.textContent=titles.value+'%';prefs.adjustVolume?.(Number(titles.value))}
  titles.onchange=()=>prefs.change('volume',Number(titles.value))
 }
 root.addEventListener('click',async ev=>{
  const b=ev.target.closest('button');if(!b)return
  if(b.dataset.output){await prefs.change(b.dataset.output,!outputs[b.dataset.output]);return}
  if(!outputs.audioEnabled&&(b.hasAttribute('data-mix-play')||b.hasAttribute('data-audition')))return
  if(b.hasAttribute('data-mix-play')){await previewMix();return}
  if(b.hasAttribute('data-mix-reset')){
   const f=slider();f.value='50';showMix();renewMix()
   f.dispatchEvent(new Event('change',{bubbles:true}));return
  }
  if(b.dataset.section!==undefined){stopMix();selectGroup(+b.dataset.section);return}
  if(b.hasAttribute('data-title-master')){await prefs.change('sound',!titleOn);return}
  const key=b.closest('[data-cue]')?.dataset.cue;if(!key)return
  if(b.hasAttribute('data-edit-rule')||b.closest('.aw-rule')){await triggers.click(b,key,soundBank[key],editing.has(key));return}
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
   if(choice==='computer'&&outputs.audioEnabled)void desk.enable()
   await prefs.change('alerts',states);return
  }
  if(!b.hasAttribute('data-audition'))return
  if(soundBank[key]?.enabled===false){flash(pickNote(key));return}
  if(soundBank[key]?.level===0||key.endsWith('Alarm')&&soundBank.system?.level===0){flash(z('请调高单项或故障组音量。','Raise the cue or group volume.'));return}
  if(!volume){flash(z('请先调高告警音量。','Raise the volume first.'));return}
  if(states[key]!=='phone')void desk.enable()
  const sent=await prefs.tryAlert?.(key,root.querySelector(key==='atcCall'?'#aw-size':key.startsWith('welcome')||key==='easonAck'||key==='ejectVoice'||key==='eject'?'#aw-hull':'#aw-profile').value)
  if(!sent)flash(z('当前输出未连接。请先配对手机，再在手机仪表上点一下。','Output unavailable. Pair the phone and tap the dashboard first.'))
  else if(key==='atcCall'&&!soundBank[key]?.custom)flash(({unknown:z('未读到船型，按单音试听','Unknown hull. Single chime preview.'),short:z('单音 · 中小型','One chime'),double:z('双音 · 大型','Two chimes'),triple:z('三音 · 旗舰级','Three chimes')})[sent]||z('仅试听','Preview only'))
  else if(states[key]==='phone')flash(z('已发至仪表盘。没听到时点仪表上的「•••」检查声音状态。','Sent. Check audio in the dashboard ••• menu if silent.'))
 })
 function update(view){
  const cn=view.ui==='zh'
  if(outputs.audioEnabled&&view.audioEnabled===false){stopMix();desk.hear(null)}
  outputs={audioEnabled:view.audioEnabled!==false,briefingVoice:view.briefingVoice!==false,tourVoice:view.tourVoice!==false}
  if(zh!==cn){zh=cn;render()}
  titleOn=view.sound!==false;titleLevel=view.volume??35
  states=Object.fromEntries(tones.keys.map(k=>[k,view.alerts?.[k]||'off']))
  if(document.activeElement!==root.querySelector('.aw-desc input'))volume=view.alertVolume??55
  fill()
 }
 update.setSpeechVolume=setSpeechVolume
 return update
}
