// Community submissions are data. Never turn author text into markup or URLs into links.
const shots={system:['星球与航线','Route'],arrival:['落点坐标','Arrival'],squad:['小队推进','Squad'],target:['敌情标记','Contact'],station:['任务区域','Station'],return:['撤离','Return']}
const palettes={atlas:['星图蓝','Atlas'],amber:['琥珀橙','Amber'],pearl:['珍珠灰','Pearl']}
const occasions={manual:['手动播放','Manual'],arrival:['到达地点','On arrival'],contract:['新追踪合约','Newly tracked contract'],boarding:['入座','Take a seat']}
const sounds={
 gearUp:['收起起落架','Gear up'],gearDown:['放下起落架','Gear down'],doorOpen:['开启舱门','Open doors'],doorShut:['关闭舱门','Close doors'],fire:['火警','Fire'],atcCall:['塔台','ATC'],mamba:['严重损毁','Critical damage'],lock:['上锁','Lock'],unlock:['解锁','Unlock'],coupled:['耦合','Coupled'],vtol:['垂直起降','VTOL'],eject:['紧急弹射','Eject'],ejectVoice:['弹射语音','Ejection voice'],pull:['拉起','Pull up'],missile:['导弹来袭','Missile'],sink:['下降过快','Sink rate'],terrain:['近地','Terrain'],traffic:['交通提醒','Traffic'],system:['系统故障','System fault'],proximity:['接近提示','Proximity'],qtDisconnect:['退出自动驾驶','Autopilot off'],qtTicks:['量子倒计时','Quantum ticks'],cabinPA:['客舱广播','Cabin PA'],welcomePilot:['驾驶员欢迎语','Pilot welcome'],welcomeCaptain:['舰长欢迎语','Captain welcome'],welcomeGunner:['炮手欢迎语','Gunner welcome'],welcomeEngineer:['工程师欢迎语','Engineer welcome'],welcomeTorpedo:['鱼雷操控员欢迎语','Torpedo operator welcome'],powerAlarm:['电源故障','Power alarm'],engineAlarm:['引擎故障','Engine alarm'],shieldAlarm:['护盾故障','Shield alarm'],coolAlarm:['散热故障','Cooling alarm'],driveAlarm:['驱动故障','Drive alarm'],weaponAlarm:['武器故障','Weapon alarm'],radarAlarm:['雷达故障','Radar alarm'],original:['大字 A','Title A'],cinematic:['大字 B','Title B'],military:['大字 C','Title C'],engineering:['大字 D','Title D']
}
const supportedSponsors=['space.bilibili.com','b23.tv','qr.alipay.com','pay.weixin.qq.com','ko-fi.com','www.patreon.com','patreon.com','afdian.com','afdian.net']
const emptyShot=()=>({asset:'system',zh:'',en:'',seconds:4})
function blank(kind){
 const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
 return {schema:1,id,kind,title:'',author:'',description:'',theme:'atlas',allowRemix:false,trigger:{event:'manual'},
  ...(kind==='story'?{scenes:[emptyShot()]}:{audio:{alert:'gearUp',pcm:''}})}
}
const lengthLimit=key=>key==='qtTicks'?0.9:key==='cabinPA'?5.55:10
function pcmView(pcm){
 const data=atob(pcm),view=new DataView(Uint8Array.from(data,x=>x.charCodeAt(0)).buffer)
 return Float32Array.from({length:view.byteLength/2},(_,i)=>view.getInt16(i*2,true)/32768)
}
function encode(samples){
 const buf=new Uint8Array(samples.length*2),v=new DataView(buf.buffer)
 samples.forEach((x,i)=>v.setInt16(i*2,Math.max(-32768,Math.min(32767,Math.round(x*32768))),true))
 let s=''
 for(let i=0;i<buf.length;i+=8192)s+=String.fromCharCode(...buf.subarray(i,i+8192))
 return btoa(s)
}
async function readClip(file){
 if(!file||!file.size||file.size>12*1024*1024)throw Error('clip')
 const buf=await new OfflineAudioContext(1,1,16000).decodeAudioData(await file.arrayBuffer()).catch(()=>null)
 if(!buf||buf.sampleRate!==16000||buf.length<640||buf.duration>120||buf.numberOfChannels>8)throw Error('clip')
 const mono=new Float32Array(buf.length)
 for(let i=0;i<buf.numberOfChannels;i++){
  const src=buf.getChannelData(i)
  for(let k=0;k<mono.length;k++)mono[k]+=src[k]/buf.numberOfChannels
 }
 return mono
}
const node=(tag,cls='',value)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(value!==undefined)x.textContent=value;return x}
const box=(cls,...els)=>{const d=node('div',cls);d.append(...els.filter(Boolean));return d}
const row=(...els)=>box('wk-row',...els)
const note=s=>node('p','wk-note',s)
const tag=s=>node('span','wk-tag',s)
const label=(name,input)=>{const x=node('label','wk-field');x.append(node('span','',name),input);return x}
const group=(name,...children)=>box('wk-sheet',node('h3','',name),...children)
const total=rows=>rows.reduce((a,x)=>a+x.seconds,0)
const int2=n=>String(n).padStart(2,'0')
function trace(samples){
 const canvas=node('canvas','wk-wave')
 canvas.width=920;canvas.height=190
 const g=canvas.getContext('2d')
 g.fillStyle='#0b1925';g.fillRect(0,0,920,190)
 g.fillStyle='#345564';g.fillRect(0,94,920,1);for(let x=0;x<=920;x+=46)g.fillRect(x,8,1,174)
 g.fillStyle='#77e4dd'
 for(let x=0;x<920;x+=4){
  let p=0
  for(let k=Math.floor(x/920*samples.length);k<(x+4)/920*samples.length;k++)p=Math.max(p,Math.abs(samples[k]||0))
  g.fillRect(x,94-p*82,2,1+p*164)
 }
 return canvas
}
export function workshopControls({api,z,flash}){
 const root=document.getElementById('workshop')
 if(!root||!api?.workshop)return ()=>{}
 const en=()=>z(false,true)
 const names=x=>z(...x)
 const kind=x=>x.kind==='story'?z('剧情','Story'):z('音效','Sound')
 const title=x=>x.title.trim()||z('未命名作品','Untitled')
 const author=x=>x.author.trim()||z('待署名','No byline yet')
 let draft=blank('story'),dirty=false,selected=0,page='edit',local={items:[],connected:false},remote=null
 let player,playTimer,watchTimer,ctx,pop,started=false,locale,libraryFilter=false,server='',clip,offset=0,refreshing=false,generation=0,busy=false
 const errors=()=>({
  storage:z('本地库不可写或文件校验失败','Storage unavailable or damaged'),
  auth:z('请核对社区口令并重新连接','Check your token and reconnect'),
  offline:z('请先在社区页连接服务器','Connect a server under Community first'),
  id:z('作品编号无效','Invalid work ID'),format:z('请检查必填项、字数和特殊字符','Check required fields, length and special characters'),
  https:z('请使用完整 HTTPS 地址，本机可用 HTTP','Use HTTPS. Loopback servers also allow HTTP.'),
  duplicate:z('同一编号已发布。更新前可先撤稿','Already published. Withdraw before replacing.'),
  forbidden:z('没有操作权限，请检查来源的二创许可','Permission denied. Check the original licence.'),
  readonly:z('原作者未开放二创，仅可在本地使用','The author allows local use only'),
  missing:z('作品已移除，请刷新列表','Removed. Refresh the list.'),rate:z('请求较多，稍后再试','Try again shortly'),
  quota:z('作品库已满，请先导出备份','Storage full. Export a backup first.'),
  timeout:z('网络超时，请核对列表后再试','Timed out. Check the list before retrying.'),
  clip:z('请选择可解码的音频，40 毫秒至 2 分钟，最大 12 MB','Choose playable audio, 40 ms to 2 min and up to 12 MB'),
  sponsor:z('请检查赞助地址的域名与 HTTPS 格式','Check the HTTPS sponsor URL and domain'),
  scenes:z('每镜至少写一种字幕，时长 2–15 秒，合计最多 120 秒','Each shot needs a caption and 2–15 seconds. Total ≤120 s.'),
  identity:z('请填写作品名和作者名','Add a title and author'),audio:z('请先选择音频','Choose audio first'),
  match:z('请填写匹配内容，匹配任意可填 *','Add a match or use * for any'),
  file:z('请选用本地 .slwork 或 .json 文件。导出格式为 .slwork。','Select a local .slwork or .json file. Exports use .slwork.'),
  apply:z('应用失败，原来的提示音未变。','Could not apply this sound.'),
  aiAuth:z('模型服务拒绝了密钥，请检查权限。','The model provider rejected the supplied key.'),
  aiReply:z('模型未返回合规分镜，保留原稿。','No valid storyboard returned. Your draft is intact.'),
  busy:z('请等待上一次操作结束','Please wait for the previous operation'),
  size:z('内容超过大小限制','Size limit exceeded'),
  changed:z('文件已被修改，先核对内容再保存。','The file changed. Check it before saving.'),
  connection:z('请核对社区地址、协议和口令','Check server URL, protocol and token'),
  ai:z('请填写完整 HTTPS 接口、模型、密钥和提示词','Complete the HTTPS endpoint, model, key and prompt'),
  network:z('连接失败，请核对地址与服务状态','Check the address and server status')
 })
 function report(e){flash(errors()[e?.message]||z('操作未完成，请检查设置后重试','Could not complete the action. Check your settings.'))}
 async function call(op,args={}){
  const res=await api.workshop(op,args)
  if(!res||res.error)throw Error(res?.error||'operation')
  return res
 }
 const button=(id,text,fn,style='')=>{
  const b=node('button',style,text);b.type='button';b.dataset.wk=id
  b.onclick=async()=>{
   if(busy||b.disabled)return
   busy=true;b.setAttribute('aria-busy','true')
   try{await fn(b)}catch(e){report(e)}finally{busy=false;b.removeAttribute('aria-busy')}
  }
  return b
 }
 const text=(key,value,max,fn,hint='',type='text')=>{
  const t=node('input');t.type=type;t.value=value||'';t.maxLength=max;t.placeholder=hint;t.autocomplete='off';t.spellcheck=false;t.dataset.wk=key
  t.oninput=()=>fn?.(t.value)
  return t
 }
 const select=(key,list,value,fn)=>{
  const sel=node('select');sel.dataset.wk=key
  for(const [k,v] of Object.entries(list)){const x=node('option','',names(v));x.value=k;sel.append(x)}
  sel.value=value;sel.onchange=()=>fn(sel.value);return sel
 }
 function check(id,name,value,fn){
  const x=node('input');x.type='checkbox';x.dataset.wk=id;x.checked=value;x.onchange=()=>fn(x.checked)
  const l=node('label','wk-check');l.append(x,node('span','',name));return l
 }
 function details(id,name,...els){const v=node('details','wk-fold');v.dataset.wk=id;v.append(node('summary','',name),box('wk-form',...els));return v}
 function stopSound(){if(ctx){const old=ctx;ctx=null;old.close().catch(()=>{})}}
 function listen(pcm,b){
  const prev=ctx;stopSound()
  if(prev?.button){prev.button.textContent=prev.initial;if(prev.button===b)return}
  if(!pcm)throw Error('audio')
  const samples=pcmView(pcm),a=new AudioContext(),buffer=a.createBuffer(1,samples.length,16000),source=a.createBufferSource(),gain=a.createGain()
  a.button=b;a.initial=b.textContent;ctx=a
  buffer.copyToChannel(samples,0);source.buffer=buffer;gain.gain.value=0.33;source.connect(gain);gain.connect(a.destination)
  b.textContent=z('停止','Stop')
  source.onended=()=>{if(ctx===a){b.textContent=a.initial;stopSound()}}
  source.start()
 }
 function clearPlay(){clearTimeout(playTimer);player?.stop();player=null;stopSound()}
 function popup(cls){
  const d=node('dialog','wk-pop '+cls);root.append(d);pop=d
  d.addEventListener('close',()=>{if(pop===d)pop=null;d.remove()},{once:true});return d
 }
 // Confirmation uses direct dialog buttons so an in-progress action can be cancelled.
 function confirmAction(question,why,verb){
  if(root.hidden||pop?.open)return Promise.resolve(false)
  return new Promise(resolve=>{
   const d=popup('wk-confirm'),yes=node('button','wk-primary',verb),no=node('button','',z('取消','Cancel'))
   d.append(node('h3','',question),note(why),row(no,yes));no.onclick=()=>d.close();yes.onclick=()=>d.close('yes')
   d.addEventListener('close',()=>resolve(d.returnValue==='yes'),{once:true})
   d.showModal();no.focus()
  })
 }
 async function swap(next,mark=false){
  if(dirty&&!await confirmAction(z('放弃尚未保存的修改？','Discard unsaved changes?'),title(draft),z('放弃修改','Discard')))return
  draft=next;selected=0;offset=0;clip=null;dirty=mark;page='edit';draw()
 }
 const loadLocal=async()=>{local=await call('list')}
 async function copy(work,favorite=false){
  const result=await call('save',{work,asCopy:true})
  if(favorite)await call('flag',{id:result.work.id,favorite:true})
  await loadLocal();libraryFilter=false;page='local';draw()
  flash(z('已另存到本机，默认停用','Saved a separate local copy, off by default'))
 }
 const stamp=doc=>doc.sourceAuthor?z('原作 · ','Original by ')+doc.sourceAuthor:''
 function verifySponsor(url){
  if(!url)return
  try{
   const v=new URL(url)
   if(v.protocol==='https:'&&!v.username&&!v.password&&!v.port&&supportedSponsors.includes(v.hostname)&&v.href.length<=320)return v.hostname
  }catch{}
  throw Error('sponsor')
 }
 function checked(){
  const w=structuredClone(draft)
  if(!w.author.trim()||!w.title.trim())throw Error('identity')
  if(w.sponsor)verifySponsor(w.sponsor)
  if(w.kind==='sound'){w.trigger={event:'manual'};if(!w.audio?.pcm)throw Error('audio')}
  else{
   if(w.trigger.event!=='manual'&&!w.trigger.match?.trim())throw Error('match')
   if(total(w.scenes)>120||w.scenes.some(v=>!v.zh.trim()&&!v.en.trim()||!Number.isFinite(v.seconds)||v.seconds<2||v.seconds>15))throw Error('scenes')
  }
  return w
 }
 async function save(){
  const w=checked(),before=JSON.stringify(draft),item=local.items.find(x=>x.id===w.id)
  if(item?.enabled&&!await confirmAction(z('保存后需要重新启用','Saving switches this work off'),title(w),z('保存并停用','Save and disable')))return
  const result=await call('save',{work:w})
  if(before===JSON.stringify(draft)){draft=result.work;dirty=false;clip=null;offset=0}
  await loadLocal();page='local';libraryFilter=false;draw();flash(z('已保存在本机','Saved locally'))
 }
 function qrButton(url){
  const holder=box('wk-qr')
  const btn=button('qr',z('显示赞助码','Show sponsor QR'),async()=>{
   if(holder.childElementCount){holder.replaceChildren();btn.textContent=z('显示赞助码','Show sponsor QR');return}
   const target=typeof url==='function'?url():url
   if(!target)throw Error('sponsor')
   const host=verifySponsor(target),{svg}=await call('qr',{url:target})
   if(!/^data:image\/svg\+xml;base64,[a-z0-9+/]+=*$/i.test(svg))throw Error('sponsor')
   const img=node('img');img.alt=z('作者赞助码','Sponsor QR');img.src=svg
   holder.append(img,box('wk-form',tag(host),note(target),note(z('扫码前请确认收款方，赞助完全自愿','Verify the recipient. Support is optional.'))));btn.textContent=z('收起二维码','Hide QR')
  })
  return box('wk-qr-wrap',btn,holder)
 }
 function preview(work){
  if(root.hidden)return
  const d=popup('wk-preview'),stage=box('wk-stage')
  const close=node('button','',z('关闭','Close'));close.onclick=()=>d.close();close.dataset.wk='close'
  d.append(box('wk-between',node('h3','',title(work)),close),row(tag(kind(work)),node('strong','',author(work)),stamp(work)&&tag(stamp(work))),stage)
  if(work.description)d.append(note(work.description))
  if(work.sponsor)d.append(qrButton(work.sponsor))
  d.showModal();let film
  d.addEventListener('close',()=>{film?.stop();stopSound()},{once:true})
  if(work.kind==='story')film=window.SLWorkshopPlayer.mount(stage,work,{en:en()})
  else {
   stage.className='wk-sound';stage.append(trace(pcmView(work.audio.pcm)),row(tag(names(sounds[work.audio.alert])),button('listen',z('试听','Listen'),b=>listen(work.audio.pcm,b),'wk-primary')))
  }
 }
 function invalidate(refresh=true){
  dirty=true
  const status=root.querySelector('.wk-status')
  if(status)status.textContent=z('尚未保存','Unsaved')
  if(!refresh||draft.kind!=='story')return
  clearTimeout(playTimer)
  const flag=generation
  playTimer=setTimeout(()=>{if(!root.hidden&&flag===generation&&page==='edit'&&!pop?.open)still()},180)
 }
 function still(){
  const stage=root.querySelector('.wk-edit-stage')
  if(!stage||root.hidden)return
  player?.stop()
  const w={...draft,title:title(draft),author:author(draft),scenes:draft.scenes.map(x=>({...x,...(!x.zh.trim()&&!x.en.trim()?{zh:'在下方填写字幕',en:'Add captions below'}:{}),seconds:Math.min(15,Math.max(2,Number(x.seconds)||4))}))}
  if(total(w.scenes)>120){stage.replaceChildren(note(z('时长超出 120 秒，请缩短镜头','Over 120 s. Shorten a shot.')));return}
  stage.replaceChildren()
  let initialized=false
  player=window.SLWorkshopPlayer.mount(stage,w,{en:en(),paused:true,onScene:n=>{
   if(initialized&&n!==selected)stage.dispatchEvent(new CustomEvent('wk-scene',{detail:n}))
  }})
  player?.seek(total(w.scenes.slice(0,selected))+Math.min(1.7,w.scenes[selected].seconds*0.6))
  initialized=true
 }
 function storyOptions(){
  const events=select('event',occasions,draft.trigger.event,v=>{draft.trigger=v==='manual'?{event:v}:{event:v,match:''};invalidate(false);fillMatch()})
  const holder=box('wk-form')
  function fillMatch(){
   holder.replaceChildren()
   const {event,match}=draft.trigger
   if(event==='manual'){holder.append(note(z('可在本机预览，不会自动播出。','Preview locally. No automatic playback.')));return}
   if(event==='contract')holder.append(note(z('依据游戏回传的新追踪项。切换到别的合约也可能触发。','Uses newly tracked contracts. Switching to another one may trigger it.')))
   const hints={arrival:['中英文地名或 ID','Location name or ID'],contract:['合约标题或 ID','Title or ID'],boarding:['舰型或舰名','Ship model or name']}
   holder.append(label(names(hints[event]),text('match',match,80,x=>{draft.trigger.match=x;invalidate(false)})),note(z('完整匹配，不区分大小写。填 * 匹配任意。启用后仅在副屏自动播放。','Exact match, ignoring case. * matches any. Once enabled, plays on the secondary display only.')))
  }
  fillMatch()
  return box('wk-form',label(z('主题','Theme'),select('theme',palettes,draft.theme,v=>{draft.theme=v;invalidate()})),label(z('播放时机','Playback'),events),holder)
 }
 function metadata(){
  const bind=(field,max,hint='')=>text(field,draft[field],max,x=>{draft[field]=x;invalidate(field==='author'||field==='title')},hint)
  const extra=details('more',z('简介与自愿赞助','Description & support'),label(z('一句话简介','Summary'),bind('description',240)),label(z('赞助地址 · 选填','Optional sponsor URL'),bind('sponsor',320,'https://…')),note(z('可用哔哩哔哩、支付宝、微信支付、爱发电、Ko-fi 或 Patreon 的 HTTPS 链接。','Use Bilibili, Alipay, WeChat Pay, Afdian, Ko-fi or Patreon HTTPS links.')),qrButton(()=>draft.sponsor))
  const sponsor=extra.querySelector('input[data-wk=sponsor]')
  sponsor.addEventListener('input',()=>extra.querySelector('.wk-qr-wrap').replaceWith(qrButton(()=>draft.sponsor)))
  return group(z('作品信息','Work details'),
   label(z('作品名称','Title'),bind('title',64,z('给作品起个名','Name your work'))),
   label(z('作者署名','Byline'),bind('author',32,z('昵称即可','Your screen name'))),
   stamp(draft)&&note(stamp(draft)),
   draft.kind==='story'&&storyOptions(),
   check('remix',z('允许他人署名二创','Allow credited remixes'),draft.allowRemix,x=>{draft.allowRemix=x;invalidate(false)}),extra,
   note(z('默认只存在这台电脑。发布和启用分别确认。','Private to this computer. Publishing and enabling are separate.')),
   row(button('save',z('保存到本地','Save locally'),save,'wk-primary'),button('export-draft',z('导出','Export'),()=>call('export',{work:checked()})))
  )
 }
 function aiForm(){
  const url=text('ai-url','',500,null,'https://…/v1/chat/completions')
  const key=text('ai-token','',4096,null,'','password')
  const model=text('ai-model','',128),prompt=node('textarea')
  prompt.rows=3;prompt.maxLength=1200;prompt.dataset.wk='ai-prompt'
  const send=button('ai-send',z('请求分镜','Generate shots'),async()=>{
   const args={url:url.value.trim(),token:key.value.trim(),model:model.value.trim(),prompt:prompt.value.trim()}
   let endpoint
   try{endpoint=new URL(args.url)}catch{}
   if(!endpoint||endpoint.protocol!=='https:'||endpoint.username||endpoint.password||!args.token||!args.model||!args.prompt)throw Error('ai')
   if(!await confirmAction(z('向外部模型发送提示词？','Send prompt to external model?'),endpoint.origin+' · '+args.model+' · '+z('将发送你输入的提示词与密钥，服务商可能收费。请勿在提示词里填写私人信息。','Your prompt and API key go to this provider. Charges may apply. Exclude private information.'),z('发送一次','Send once')))return
   key.value=''
   const response=await call('ai',{...args,confirmed:true})
   const scenes=response.scenes
   if(!send.isConnected||root.hidden)return
   if(!Array.isArray(scenes)||!scenes.length||scenes.length>16||scenes.some(v=>!Object.hasOwn(shots,v.asset)||typeof v.zh!=='string'||typeof v.en!=='string'||!Number.isFinite(v.seconds)||v.seconds<2||v.seconds>15)||total(scenes)>120)throw Error('scenes')
   if(!await confirmAction(z('替换当前分镜？','Replace current shots?'),scenes.length+z(' 镜 · ',' shots · ')+total(scenes)+' s\n'+scenes.map(v=>v.zh||v.en).join('\n'),z('采用分镜','Use these shots')))return
   draft.scenes=scenes;selected=0;dirty=true;draw()
  })
  return details('ai',z('可选 · 用自己的 AI 生成分镜','Optional · Bring your own AI'),
   note(z('填写兼容 OpenAI 的完整接口地址。只发送本次提示词，不上传游戏数据或作品。密钥不会保存。','Use a full OpenAI-compatible endpoint. Only your prompt is submitted, never gameplay or the project. Key is not saved.')),
   label(z('接口地址','Endpoint'),url),box('wk-grid2',label(z('模型','Model'),model),label(z('密钥','API key'),key)),
   label(z('希望讲一个怎样的故事？','Describe your story'),prompt),send)
 }
 function sceneEditor(){
  const rows=draft.scenes,list=box('wk-scenes'),panel=box('wk-form'),badge=tag('')
  const stage=box('wk-stage wk-edit-stage')
  const all=button('preview-draft',z('▶  播放全片','▶  Play story'),()=>{
   if(total(rows)>120||rows.some(v=>!v.zh.trim()&&!v.en.trim()||!Number.isFinite(v.seconds)||v.seconds<2||v.seconds>15))throw Error('scenes')
   preview({...draft,title:title(draft),author:author(draft),sponsor:''})
  })
  function updateBadge(){
   const dur=+total(rows).toFixed(2)
   badge.textContent=rows.length+'/16   ·   '+dur+' / 120 s'
   badge.classList.toggle('wk-danger',dur>120)
  }
  function updateLabel(idx){
   const x=rows[idx];list.children[idx].replaceChildren(node('small','',int2(idx+1)+'  /  '+(+x.seconds.toFixed(2))+' s'),node('b','',names(shots[x.asset])))
  }
  function move(delta){
   const k=selected+delta
   if(k>=0&&k<rows.length){[rows[k],rows[selected]]=[rows[selected],rows[k]];selected=k;invalidate(false);edit()}
  }
  stage.addEventListener('wk-scene',e=>{selected=e.detail;edit(false)})
  panel.addEventListener('focusin',()=>player?.pause())
  function edit(updatePlayer=true){
   updateBadge();list.replaceChildren()
   rows.forEach((_,i)=>{
    const item=button('shot-'+i,'',()=>{selected=i;edit()})
    item.setAttribute('aria-pressed',String(i===selected));list.append(item);updateLabel(i)
   })
   const index=selected,b=list.children[index],r=rows[index]
   requestAnimationFrame(()=>{if(b.isConnected)list.scrollLeft=Math.max(0,b.offsetLeft-list.clientWidth/2+b.offsetWidth/2)})
   const asset=select('asset',shots,r.asset,x=>{r.asset=x;updateLabel(index);invalidate()})
   const sec=text('seconds',String(r.seconds),5,null,'','number')
   sec.min=2;sec.max=15;sec.step=0.1
   sec.oninput=()=>{r.seconds=+sec.value||0;updateLabel(index);updateBadge();invalidate()}
   sec.onchange=()=>{sec.value=String(Math.max(2,Math.min(15,Number(sec.value)||2)));sec.oninput()}
   const line=(lang,max)=>text('line-'+lang,r[lang],max,x=>{r[lang]=x;invalidate()},lang==='zh'?'中文字幕 · 42 字以内':'English · up to 110 characters')
   const left=button('earlier',z('← 前移','← Earlier'),()=>move(-1)),right=button('later',z('后移 →','Later →'),()=>move(1))
   const remove=button('remove-shot',z('删镜','Remove'),()=>{
    rows.splice(index,1);selected=Math.min(index,rows.length-1);invalidate(false);edit()
   })
   const insert=button('add-shot',z('＋ 新增分镜','＋ Add shot'),()=>{
    rows.splice(index+1,0,{...emptyShot(),asset:Object.keys(shots)[(index+1)%6]});selected++;invalidate(false);edit();panel.querySelector('[data-wk=line-zh]').focus()
   })
   left.disabled=!index;right.disabled=index===rows.length-1;remove.disabled=rows.length===1;insert.disabled=rows.length>=16
   panel.replaceChildren(box('wk-between',row(left,right,remove),insert),box('wk-grid2',label(z('画面','Scene'),asset),label(z('时长 · 秒','Duration · s'),sec)),
    label(z('中文','Chinese'),line('zh',42)),label(z('英文','English'),line('en',110)))
   if(updatePlayer&&stage.isConnected)still()
  }
  const card=box('wk-sheet',box('wk-between',row(node('h3','',z('剧情分镜','Storyboard')),badge),all),stage,list,panel,aiForm())
  edit();return card
 }
 function soundEditor(){
  const d=draft.audio,holder=box('wk-form')
  const picker=node('input');picker.type='file';picker.accept='audio/*';picker.dataset.wk='file'
  picker.onchange=async()=>{
   const file=picker.files?.[0];if(!file)return
   picker.disabled=true
   try{
    const data=await readClip(file)
    if(!picker.isConnected||draft.audio!==d)return
    stopSound();clip=data;offset=0;render();invalidate(false)
   }catch(e){picker.value='';report(e)}finally{picker.disabled=false}
  }
  function render(){
   const cap=lengthLimit(d.alert)
   holder.replaceChildren(note(z('仅在本机解码为 16 kHz 单声道，当前提示最长 ','Local 16 kHz mono. Current cue limit ')+cap+' s.'))
   if(!clip&&!d.pcm){holder.append(trace(new Float32Array(1)));return}
   if(!clip)clip=pcmView(d.pcm)
   const limit=Math.round(cap*16000),start=text('trim','0',12,null,'','range'),wave=box('wk-wave-wrap'),timing=tag('')
   const hear=button('listen-draft',z('试听','Listen'),b=>listen(d.pcm,b),'wk-primary')
   function trim(){
    stopSound();hear.textContent=z('试听','Listen')
    const t=clip.subarray(offset,offset+limit)
    d.pcm=encode(t);wave.replaceChildren(trace(t))
    timing.textContent=(offset/16000).toFixed(2)+' – '+((offset+t.length)/16000).toFixed(2)+' s'
   }
   if(clip.length>limit){
    start.min=0;start.max=clip.length-limit;start.step=1;offset=Math.min(offset,clip.length-limit);start.value=offset
    start.oninput=()=>{offset=+start.value;trim();invalidate(false)}
    holder.append(label(z('已截取片段，拖动选择起点','Clip trimmed. Drag to choose start'),start))
   }else offset=0
   trim();holder.append(wave,box('wk-between',timing,hear))
  }
  render()
  return group(z('提示声音','Alert cue'),label(z('选择本地音频','Choose audio'),picker),
   label(z('应用位置','Target sound'),select('alert',sounds,d.alert,v=>{d.alert=v;render();invalidate(false)})),
   holder,note(z('保存后，在本地作品中点击「应用音效」并确认。不会自动替换原来的提示音或开关。','After saving, choose Apply sound in your library. Nothing is applied automatically.')))
 }
 async function remix(w){
  if(!w.allowRemix)throw Error('readonly')
  await swap({...w,id:blank(w.kind).id,author:'',sponsor:'',sourceAuthor:w.sourceAuthor||w.author,sourceId:w.sourceId||w.id},true)
 }
 async function publish(item){
  if(!local.connected||!server){page='community';draw();flash(z('连接社区后，回到本地作品选择发布','Connect, then publish from your library'));return}
  const {work}=await call('get',{id:item.id})
  if(draft.id===item.id&&dirty){flash(z('请先保存当前修改','Save your current changes first'));return}
  if(!await confirmAction(z('向社区公开这份作品？','Publish this work?'),
   server+'\n'+title(work)+' · '+author(work)+'\n'+(work.allowRemix?z('允许署名二创','Credited remix allowed'):z('不允许二创','No remix'))+
   (work.sponsor?'\n'+work.sponsor:'')+'\n'+z('其他人可以下载完整作品。请确认你有分享权限，撤稿不会移除他人已保存的副本。','Others may download the entire work. Confirm sharing rights. Withdrawal cannot remove downloaded copies.'),z('确认发布','Publish')))return
  await call('publish',{id:item.id});remote=null;flash(z('已发布','Published'))
 }
 async function localAction(op,args){
  await call(op,args);await loadLocal();draw()
 }
 function localCard(item){
  const {id,enabled,favorite,readOnly}=item
  const get=async()=>(await call('get',{id})).work
  const previewItem=button('preview',z('预览','Preview'),async()=>preview(await get()),'wk-primary')
  const star=button('favorite',favorite?z('★ 已收藏','★ Saved'):z('☆ 收藏','☆ Favorite'),()=>localAction('flag',{id,favorite:!favorite}))
  star.setAttribute('aria-pressed',String(favorite))
  const state=item.kind==='story'?button('enable',enabled?z('已启用 · 停用','On · Disable'):z('启用','Enable'),async()=>{
   if(!enabled&&item.trigger.event!=='manual'&&!await confirmAction(z('允许副屏自动播放？','Allow automatic playback?'),title(item)+'\n'+names(occasions[item.trigger.event])+' · '+item.trigger.match,z('启用','Enable')))return
   await localAction('flag',{id,enabled:!enabled})
  }):button('apply-sound',z('应用音效','Apply sound'),async()=>{
   const {audio}=await get()
   if(!await confirmAction(z('替换本机提示音？','Replace this sound on this computer?'),title(item)+' → '+names(sounds[audio.alert])+'\n'+z('会覆盖该项现有的自定义音频，保留开关。可在音效设置恢复默认。','Overwrites this cue’s custom audio, keeping its switch. Restore defaults in sound settings.'),z('应用','Apply')))return
   await call('applySound',{id});flash(z('已应用，原开关保持不变','Applied. Switch unchanged.'))
  })
  const edit=!readOnly&&button('edit',z('编辑','Edit'),async()=>swap(await get()))
  const share=!readOnly&&button('publish',local.connected?z('发布','Publish'):z('连接后发布','Connect to publish'),()=>publish(item))
  const ops=details('actions',z('更多操作','More actions'),
   row(!readOnly&&item.allowRemix&&button('remix-local',z('另作二创','Remix'),async()=>remix(await get())),
    button('export',z('导出','Export'),async()=>call('export',{work:await get()})),
    button('delete',z('删除','Delete'),async()=>{
     if(!await confirmAction(z('删除本机作品？','Delete this local work?'),title(item)+'\n'+z('无法撤销。不会撤回已发布的作品。','This is permanent. Published copies remain available.'),z('删除','Delete')))return
     await call('remove',{id})
     if(draft.id===id){draft=blank('story');clip=null;dirty=false;selected=0}
     await loadLocal();draw()
    },'wk-danger')))
  return box('wk-card',box('wk-identity',row(tag(kind(item)),readOnly&&tag(z('只读','Read only')),enabled&&tag(z('启用中','Enabled'))),
   node('strong','',title(item)),note(author(item)+'  ·  '+(item.kind==='sound'?z('手动应用','Manual'):names(occasions[item.trigger.event])+(item.trigger.match?' · '+item.trigger.match:'')))),
   row(previewItem,edit,state,star,share),ops)
 }
 function library(){
  const items=local.items.filter(x=>!libraryFilter||x.favorite)
  const filter=check('favorites',z('只看收藏','Favorites only'),libraryFilter,x=>{libraryFilter=x;draw()})
  return box('wk-sheet',box('wk-between',node('h3','',z('本地作品','My library')+'  /  '+items.length),filter),
   note(z('本机存储。导入与下载均另存为新副本。未开放二创的作品只能在本地使用。','Imports and downloads are separate copies. Restricted works can only be used locally.')),
   ...(items.length?items.map(localCard):[box('wk-empty',note(libraryFilter?z('还没有收藏','No favorites yet'):z('还没有本地作品，从第一段简报开始吧。','Create your first briefing or import a work.')),button('start',z('打开编辑器','Open editor'),()=>{page='edit';draw()}))]))
 }
 function remoteCard(item){
  const {id}=item
  const read=async()=>(await call('fetch',{id})).work
  const vote=button('like',(item.liked?'♥ ':'♡ ')+z('赞 ','Like ')+item.likes,async b=>{
   const result=await call('like',{id,liked:!item.liked});Object.assign(item,result)
   b.textContent=(item.liked?'♥ ':'♡ ')+z('赞 ','Like ')+item.likes;b.setAttribute('aria-pressed',String(item.liked))
  })
  vote.setAttribute('aria-pressed',String(item.liked))
  return box('wk-card',box('wk-identity',row(tag(kind(item)),item.mine&&tag(z('我的发布','Mine'))),node('strong','',title(item)),note(author(item))),
   row(button('remote-preview',z('预览','Preview'),async()=>preview(await read()),'wk-primary'),
    button('download',z('下载','Download'),async()=>copy(await read())),
    button('collect',z('收藏到本机','Save favorite'),async()=>copy(await read(),true)),vote,
    button('remix-remote',z('二创','Remix'),async()=>remix(await read())),
    item.mine&&button('withdraw',z('撤稿','Withdraw'),async()=>{
     if(!await confirmAction(z('从社区撤下作品？','Withdraw this work?'),title(item)+'\n'+z('本机副本不受影响。','Local copies stay available.'),z('撤稿','Withdraw')))return
     await call('unpublish',{id});remote=null;await refreshCommunity()
    },'wk-danger')))
 }
 function displayFeed(feed){
  if(remote)feed.replaceChildren(...(remote.items.length?remote.items.map(remoteCard):[note(z('还没有人发布作品。','No publications yet.'))]))
 }
 async function refreshCommunity(){
  const feed=root.querySelector('.wk-feed')
  if(!local.connected||refreshing||!feed||root.hidden||document.hidden)return
  refreshing=true
  try{
   const next=await call('browse')
   if(feed.isConnected&&!root.hidden&&(!remote||remote.revision!==next.revision)){
    remote=next;displayFeed(feed)
   }
  }catch(e){
   if(feed.isConnected){clearInterval(watchTimer);feed.replaceChildren(note(errors()[e.message]||z('刷新失败，请手动重试。','Refresh failed. Retry manually.')));remote=null}
  }finally{refreshing=false}
 }
 function community(){
  if(!local.connected){
   const addr=text('server-url',server||'http://127.0.0.1:42907',500)
   const token=text('server-token','',2048,null,'','password')
   const connect=button('connect',z('连接并查看','Connect and browse'),async()=>{
    const url=addr.value.trim(),secret=token.value.trim()
    token.value=''
    if(!secret)throw Error('auth')
    await call('connect',{url,token:secret})
    server=new URL(url).origin;remote=null;await loadLocal();draw()
   },'wk-primary')
   return group(z('连接社区','Connect a community'),note(z('需要你或社区管理员提供的服务。仅本机服务器可用 HTTP，其他地址须使用 HTTPS。口令只留在当前会话。','Use a server supplied by you or your community. HTTPS required except on loopback. The token lasts only for this session.')),
    box('wk-grid2',label(z('服务地址','Server URL'),addr),label(z('社区口令','Community token'),token)),
    row(connect),note(z('连接只读取公开列表。在「本地作品」中单独选择要发布的作品。','Connecting only reads the public list. Choose individual works to publish in My library.')))
  }
  const feed=box('wk-feed',note(z('正在读取…','Loading…')))
  displayFeed(feed)
  return box('wk-sheet',box('wk-between',row(node('h3','',z('社区作品','Community')),tag(server||z('已连接','Connected'))),
   row(button('refresh',z('刷新','Refresh'),async()=>{remote=null;await refreshCommunity()}),button('disconnect',z('断开','Disconnect'),async()=>{
    await call('disconnect');remote=null;server='';await loadLocal();draw()
   }))),note(z('仅此页可见时每 30 秒更新。预览不会保存，收藏会下载一份本地副本。','Updates every 30 seconds while visible. Previews are temporary. Favorites save a local copy.')),feed)
 }
 function draw(){
  clearInterval(watchTimer);clearPlay();generation++
  if(root.hidden)return
  const tabs=row()
  for(const [id,caption] of [['edit',z('创作','Create')],['local',z('本地作品','My library')+' '+local.items.length],['community',z('社区','Community')]]){
   const b=button('tab-'+id,caption,async()=>{if(id==='local'||id==='community')await loadLocal();page=id;draw()})
   b.setAttribute('aria-pressed',String(page===id));tabs.append(b)
  }
  const tools=row(button('new-story',z('＋ 剧情','＋ Story'),()=>swap(blank('story'))),button('new-sound',z('＋ 音效','＋ Sound'),()=>swap(blank('sound'))),
   button('import',z('导入作品','Import'),async()=>{
    const {work}=await call('import');if(work)await copy(work)
   }))
  const status=page==='edit'?node('span','wk-status',dirty?z('尚未保存','Unsaved'):local.items.some(v=>v.id===draft.id)?z('已保存在本机','Saved locally'):z('新建草稿','New draft')):null
  const head=box('wk-head',box('wk-between',tabs,tools),
   row(tag(local.connected?z('社区已连接','Connected'):z('仅本机','Local only')),status))
  root.replaceChildren(head,page==='edit'?box('wk-split',draft.kind==='story'?sceneEditor():soundEditor(),metadata()):page==='local'?library():community())
  if(page==='edit'&&draft.kind==='story')still()
  if(page==='community'&&local.connected){
   refreshCommunity();watchTimer=setInterval(()=>{if(!busy&&!pop?.open)refreshCommunity()},30000)
  }
 }
 function update(){
  if(root.hidden||document.hidden){
   if(started){clearPlay();clearInterval(watchTimer);pop?.close();root.querySelectorAll('input[type=password]').forEach(v=>v.value='');started=false;generation++}
   return
  }
  if(started&&locale===en())return
  locale=en();started=true;pop?.close();draw()
  const run=generation
  loadLocal().then(()=>{
   if(!started||generation!==run||root.hidden)return
   if(page!=='edit')draw()
   else{
    const b=root.querySelector('[data-wk=tab-local]')
    if(b)b.textContent=z('本地作品','My library')+' '+local.items.length
    const tag=root.querySelector('.wk-head .wk-tag')
    if(tag)tag.textContent=local.connected?z('社区已连接','Connected'):z('仅本机','Local only')
   }
  }).catch(report)
 }
 new MutationObserver(update).observe(root,{attributes:true,attributeFilter:['hidden']})
 document.addEventListener('visibilitychange',update)
 window.addEventListener('pagehide',()=>{clearPlay();clearInterval(watchTimer)})
 update();return update
}
