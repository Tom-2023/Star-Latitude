'use strict'
window.ReplayTimeline=(()=>{
 const $=id=>document.getElementById(id)
 const pad=x=>String(x).padStart(2,'0')
 function clock(ms,detail=false){
  const n=Math.max(0,Math.floor(ms)),s=Math.floor(n/1000),m=Math.floor(s/60)
  return (m>=60?pad(Math.floor(m/60))+':':'')+pad(m%60)+':'+pad(s%60)+(detail?'.'+String(n%1000).padStart(3,'0'):'')
 }
 function parse(s){
  const fields=s.trim().replace(/：/g,':').split(':')
  if(fields.length>3||!fields.every((f,i)=>i===fields.length-1?/^\d{1,5}(?:\.\d{1,3})?$/.test(f):/^\d{1,4}$/.test(f)))return
  if(fields.slice(1).some(n=>Number(n)>=60))return
  return Math.round(fields.reduce((t,n)=>t*60+Number(n),0)*1000)
 }
 const categories={
  seat:['座席与离舰','Crew & ship','#91e5bb'],fault:['故障灯','Fault lights','#ff937a'],
  shield:['护盾与受击','Shields & hits','#82c7ff'],missile:['导弹告警','Missile warning','#ff7077'],
  nav:['地点','Location','#baa1ff'],qt:['量子','Quantum','#67e4db'],
  state:['舰船状态','Ship status','#ffc475'],touch:['按键','Input','#b3cfda'],clip:['记录节点','Recording','#d4d6df']
 }
 function mount({info,data,seek,play,say:z,time}){
  const total=info.length,all=[],indices=$('indices'),list=indices.firstElementChild
  const ribbon=$('ribbon'),ctx=ribbon.getContext('2d')
  const tags={calc:z('推算','Estimate'),read:z('回传','Readout'),tap:z('操作','Input'),note:z('记录','Log')}
  let rows=[],busy=true,capped=false,error=false,segments=[],entry=null,end=null,saving=false,focus=-1,picked=-1
  let lastDraw=-1,lastSlice='',timeout=0,manual=0,writePending=false,sourceActive=false
  const maxEvents=50000,step=57
  const max=n=>Math.min(total,Math.max(0,Math.round(n)))
  const percent=t=>t/(total||1)
  const marker=t=>clock(t,true)
  function message(text,ms=3000){
   $('hint').textContent=text;$('hint').hidden=false
   clearTimeout(timeout);timeout=setTimeout(()=>{$('hint').hidden=true},ms)
  }
  function panel(open,clips=false){
   $('log').hidden=!open
   $('journal').setAttribute('aria-expanded',String(open))
   if(!open)return
   $('log-view').hidden=clips;$('clip-view').hidden=!clips
   $('events-tab').setAttribute('aria-pressed',String(!clips))
   $('clips-tab').setAttribute('aria-pressed',String(clips))
   if(!clips){lastSlice='';follow(true);paintList()}
  }
  $('events-tab').onclick=()=>panel(true)
  $('clips-tab').onclick=()=>panel(true,true)
  $('collapse').onclick=()=>panel(false)
  $('journal').onclick=()=>panel($('log').hidden)
  $('filter').placeholder=z('搜地点、灯号…','Search…')
  $('prev').title=z('上一处事件  [','Previous event  [')
  $('next').title=z('下一处事件  ]','Next event  ]')
  $('category').append(new Option(z('全部事件','All events'),''))
  for(const [k,v]of Object.entries(categories))$('category').append(new Option(z(...v),k))
  const color=x=>categories[x?.[1]]?.[2]||'#bbdee2'
  const line=x=>[marker(x[0])+'   '+x[2],x[3],[z(...categories[x[1]]),tags[x[4]]].join(' · ')].filter(Boolean).join('\n')
  const lower=(t,after=false)=>{
   let lo=0,hi=rows.length
   while(lo<hi){
    const mid=(lo+hi)>>1
    if(rows[mid][0]<t||(after&&rows[mid][0]===t))lo=mid+1
    else hi=mid
   }
   return lo
  }
  function highlight(t){
   const i=lower(t,true)-1
   return picked>=0&&rows[picked]?.[0]===t?picked:i
  }
  function go(t,id=-1){
   play(false);picked=id;manual=0
   void seek(max(t))
  }
  function jump(direction){
   const now=Math.round(time()),current=picked>=0&&rows[picked]?.[0]===now
   const id=current?picked+direction:direction<0?lower(now)-1:lower(now,true)
   if(rows[id]){
    go(rows[id][0],id)
    if($('log').hidden||$('log-view').hidden)message(line(rows[id]),1800)
   }
  }
  $('next').onclick=()=>jump(1)
  $('prev').onclick=()=>jump(-1)
  function follow(force){
   if($('log').hidden||$('log-view').hidden||!force&&performance.now()<manual)return
   const p=Math.max(0,focus)*step,n=indices.clientHeight
   if(force||p<indices.scrollTop||p+step>indices.scrollTop+n)indices.scrollTop=Math.max(0,p-Math.floor(n/step/2)*step)
  }
  function paintList(){
   if($('log').hidden||$('log-view').hidden)return
   const at=Math.max(0,Math.floor(indices.scrollTop/step)-2),until=Math.min(rows.length,at+Math.ceil(indices.clientHeight/step)+5)
   const signature=[at,until,focus].join('/')
   if(signature===lastSlice)return
   lastSlice=signature
   const batch=document.createDocumentFragment()
   for(let i=at;i<until;i++){
    const evt=rows[i],b=document.createElement('button')
    b.className='event'+(i===focus?' chosen':'')
    b.style.top=i*step+'px'
    b.style.setProperty('--category',color(evt))
    b.title=line(evt)
    b.innerHTML='<time class="at"></time><strong></strong><small></small><span></span>'
    const c=b.children
    c[0].textContent=marker(evt[0]);c[1].textContent=evt[2]
    c[2].textContent=tags[evt[4]];c[2].dataset.via=evt[4];c[3].textContent=evt[3]||z(...categories[evt[1]])
    b.onclick=()=>go(evt[0],i)
    batch.append(b)
   }
   list.replaceChildren(batch)
  }
  indices.addEventListener('wheel',()=>{manual=performance.now()+4000},{passive:true})
  indices.addEventListener('pointerdown',()=>{manual=performance.now()+4000})
  indices.addEventListener('scroll',paintList,{passive:true})
  function move(ms){
   const tick=Math.floor(ms)
   const nextFocus=highlight(tick)
   if(nextFocus!==focus){focus=nextFocus;follow();paintList()}
   if(tick!==lastDraw){
    $('ruler').style.setProperty('--pos',(100*percent(ms)).toFixed(5)+'%')
    lastDraw=tick
   }
   const precise=picked>=0&&rows[picked]?.[0]===tick
   const before=!rows.length||(precise?picked<=0:rows[0][0]>=tick)
   const after=!rows.length||(precise?picked>=rows.length-1:rows[rows.length-1][0]<=tick)
   if($('prev').disabled!==before)$('prev').disabled=before
   if($('next').disabled!==after)$('next').disabled=after
  }
  function model(reset=false){
   const cat=$('category').value,query=$('filter').value.trim().toLowerCase()
   rows=cat||query?all.filter(e=>(!cat||e[1]===cat)&&(!query||[e[2],e[3],tags[e[4]],z(...categories[e[1]])].join(' ').toLowerCase().includes(query))):all
   if(reset){picked=-1;focus=-1;manual=0}
   list.style.height=rows.length*step+'px'
   $('event-count').textContent=String(all.length)
   $('log-status').textContent=error?z('部分事件无法读取','Some events are unavailable'):capped?z('事件过多，仅显示前段','Index limited, later events omitted'):busy?z('正在索引… ','Indexing… ')+all.length:rows.length?z('匹配 ','Showing ')+rows.length+' / '+all.length+z(' 项',' events'):z('没有匹配的事件','No matching events')
   lastSlice='';move(time());paintList();paintRibbon()
  }
  $('category').onchange=$('filter').oninput=()=>model(true)
  async function scan(){
   let page=0,painted=0
   try{
    while(page!==null){
     const packet=await data('/events/'+page+'.json')
     if(!Array.isArray(packet.rows)||packet.next!==null&&(!Number.isSafeInteger(packet.next)||packet.next<=page))throw Error()
     const count=Math.min(maxEvents-all.length,packet.rows.length)
     for(let i=0;i<count;i++)all.push(packet.rows[i])
     if(packet.truncated||all.length>=maxEvents){capped=true;break}
     if(!page||performance.now()-painted>220){model();painted=performance.now()}
     page=packet.next
    }
   }catch{error=true}
   busy=false;model()
  }
  function paintRibbon(){
   const w=ribbon.clientWidth,h=ribbon.clientHeight,scale=Math.min(2,devicePixelRatio||1)
   if(!w||!h)return
   ribbon.width=w*scale;ribbon.height=h*scale;ctx.scale(scale,scale)
   const unit=[250,500,1000,2000,5000,10000,15000,30000,60000,120000,300000,600000,900000,1800000,3600000,7200000,14400000].find(v=>v*w/(total||1)>90)||14400000
   ctx.font='10px Consolas, monospace';ctx.textBaseline='top'
   for(let n=0;n<=total;n+=unit){
    const left=Math.round(percent(n)*w)
    ctx.fillStyle='#385c69';ctx.fillRect(left,0,1,8)
    if(left+55<w){ctx.fillStyle='#8fabb8';ctx.fillText(unit<1000?marker(n):clock(n),left+5,0)}
   }
   const left=12
   for(const [a,b]of segments){
    const x=w*percent(a),span=Math.max(1,w*percent(b-a))
    ctx.fillStyle='#6ef3ca24';ctx.fillRect(x,left,span,h-left)
    ctx.fillStyle='#60d6c4';ctx.fillRect(x,h-3,span,3)
   }
   for(const event of rows){
    ctx.fillStyle=color(event)
    const key=event[1]
    const y=key==='touch'?h-8:key==='qt'||key==='nav'?left+3:left
    const ht=key==='touch'?4:key==='missile'||key==='fault'?h-left-5:Math.max(4,h-left-9)
    ctx.fillRect(Math.round(w*percent(event[0])),y,2,ht)
   }
   for(const [x,dir]of [[entry,1],[end,-1]])if(x!==null){
    const a=Math.round(w*percent(x))
    ctx.fillStyle='#ffc673';ctx.fillRect(a,1,2,h);ctx.fillRect(a,1,dir*7,2);ctx.fillRect(a,h-2,dir*7,2)
   }
  }
  const locate=e=>{
   const w=ribbon.clientWidth,x=e.clientX-ribbon.getBoundingClientRect().left,pos=max(total*x/w)
   const next=lower(pos),prev=next-1
   const best=rows[prev]&&(!rows[next]||pos-rows[prev][0]<rows[next][0]-pos)?prev:next
   const event=rows[best]
   const snap=event&&!e.altKey&&Math.abs(w*percent(event[0])-x)<=7
   return {x,pos:snap?event[0]:pos,id:snap?best:-1}
  }
  ribbon.onpointermove=e=>{
   const p=locate(e),tip=$('tip')
   tip.hidden=false;tip.textContent=p.id<0?marker(p.pos):line(rows[p.id])
   tip.style.left=Math.max(0,Math.min(ribbon.clientWidth-tip.offsetWidth,p.x+8))+'px'
  }
  ribbon.onpointerleave=()=>$('tip').hidden=true
  ribbon.onclick=e=>{const p=locate(e);go(p.pos,p.id)}
  const resize=new ResizeObserver(()=>{paintRibbon();lastSlice='';paintList()})
  resize.observe(ribbon);resize.observe(indices)
  function goInput(){
   play(false)
   $('timer').hidden=true;$('go').hidden=false;$('go').value=marker(time())
   $('go').focus();$('go').select()
  }
  function hideInput(){$('go').hidden=true;$('timer').hidden=false}
  $('timer').onclick=goInput
  $('go').onblur=hideInput
  $('go').onkeydown=e=>{
   if(e.key==='Escape')hideInput()
   if(e.key!=='Enter')return
   const v=parse($('go').value)
   if(v===undefined||v>total){message(z('请输入有效的分秒或时分秒','Use a time within this recording'));return}
   hideInput();go(v)
  }
  function mark(type){
   play(false)
   if(type==='in'){entry=max(time());if(end!==null&&end<=entry)end=null}
   else{end=max(time());if(entry===null)entry=0}
   if(end!==null&&entry>=end){end=null;message(z('出点要晚于入点','Out must follow In'))}
   updateSelection()
  }
  function updateSelection(){
   for(const [id,v] of [['in',entry],['out',end]]){
    const b=$(id)
    b.classList.toggle('set',v!==null)
    b.querySelector('span').textContent=v===null?id==='in'?z('入点','In'):z('出点','Out'):marker(v)
    b.title=id==='in'?z('设为入点  I','Set In  I'):z('设为出点  O','Set Out  O')
   }
   $('add').disabled=entry===null||end===null||end<=entry||saving
   $('clear').disabled=entry===null&&end===null
   $('clip-count').textContent=segments.length
   $('summary').textContent=segments.length?z('已选 ','Selected ')+segments.length+z(' 段  ·  ',' clips  ·  ')+marker(segments.reduce((s,[a,b])=>s+b-a,0)):z('还没有片段','No clips selected')
   $('export').disabled=!segments.length||saving
   $('save-mode').disabled=saving
   $('segments').replaceChildren()
   segments.forEach(([a,b],i)=>{
    const pick=document.createElement('div');pick.className='pick'
    const start=document.createElement('button'),remove=document.createElement('button')
    const detail=document.createElement('small')
    detail.textContent=pad(i+1)+'  /  '+marker(b-a)
    start.append(document.createTextNode(marker(a)+'  →  '+marker(b)),detail)
    start.title=z('定位到片段开头','Go to clip start')
    start.onclick=()=>go(a)
    remove.textContent='×';remove.disabled=saving;remove.title=z('移除此段','Remove clip')
    remove.onclick=()=>{segments.splice(i,1);updateSelection()}
    pick.append(start,remove);$('segments').append(pick)
   })
   paintRibbon()
  }
  function add(){
   if($('add').disabled)return
   if(segments.length>=64){message(z('一份最多可选 64 段','Up to 64 clips per save'));return}
   if(segments.some(([a,b])=>a<end&&entry<b)){message(z('时间与已选片段重叠','The new interval overlaps an existing selection'));return}
   segments.push([entry,end]);segments.sort((a,b)=>a[0]-b[0])
   entry=end=null
   updateSelection();panel(true,true)
  }
  $('in').onclick=()=>mark('in')
  $('out').onclick=()=>mark('out')
  $('clear').onclick=()=>{entry=end=null;updateSelection()}
  $('add').onclick=add
  $('export').onclick=async()=>{
   if(saving||!segments.length)return
   if(!window.SLClips?.save){message(z('请使用桌面程序保存片段','Save clips in the desktop app'));return}
   saving=true;play(false);updateSelection()
   $('export').textContent=z('正在保存…','Saving…')
   try{
    const v=await window.SLClips.save(segments.map(r=>r.slice()),$('save-mode').value)
    const n=v.saved?.length||0
    if(v.ok&&n){
     $('save-note').textContent=v.saved[0].name+(n>1?z(' 等 ',' + ')+(n>1?n-1:0)+z(' 份',' more'):'')
     message(z('已另存 ','Saved ')+n+z(' 份，回到首页的「记录文件夹」查看',' file(s). Open Recordings on the dashboard.'),4100)
    }else if(n)message(z('已保存前 ','Saved ')+n+z(' 份。其余未完成，请检查磁盘',' files. Check disk space for the remainder.'))
    else throw Error()
   }catch{message(z('保存未完成，请检查磁盘空间和文件夹权限','Could not save. Check available space and folder permissions.'))}
   finally{saving=false;$('export').textContent=z('另存所选片段','Save selected clips');updateSelection()}
  }
  function key(e){
   if(e.altKey||e.metaKey||e.ctrlKey)return false
   const k=e.key.toLowerCase()
   if(k==='i'||k==='o')mark(k==='i'?'in':'out')
   else if(k==='['||k===']')jump(k==='['?-1:1)
   else if(k==='j')panel($('log').hidden)
   else if(k==='g')goInput()
   else if(k==='escape')panel(false)
   else if(k==='enter'&&e.target===document.body&&!$('add').disabled)add()
   else return false
   e.preventDefault();return true
  }
  // Voice and the marker list share the same read-only index. Match the kind
  // of the event, not a search result in a ship name or an arbitrary tap.
  const indexed=scan()
  function eventMatch([at,type,title,detail],what){
   const rising=!/解除|cleared|状态变化|changed/i.test(title)
   switch(what){
    case 'any':return true
    case 'shield0':return type==='shield'&&/^(护盾归零|Shields depleted)$/i.test(title)
    case 'shieldHit':return type==='shield'&&/^(疑似护盾受击|Possible shield hit|受击告警|Impact warning)/i.test(title)&&rising
    case 'missile':return type==='missile'&&rising
    case 'fault':return type==='fault'&&rising
    case 'radar':return type==='fault'&&rising&&/\bRADR\b/i.test(detail)
    case 'seatIn':return type==='seat'&&/^(入座|Entered seat)$/i.test(title)
    case 'seatOut':return type==='seat'&&/^(离座|Left seat)$/i.test(title)
    case 'leave':return type==='seat'&&/^(离舰迹象|Probable disembarkation)$/i.test(title)
    case 'nav':return type==='nav'&&/^(位置更新|Location changed)$/i.test(title)
    case 'gear':return type==='state'&&/^(起落架|Landing gear)/i.test(title)
    case 'qtEnd':return type==='qt'&&/^(退出量子|Quantum exit)$/i.test(title)
    case 'jump':return type==='qt'&&/^(量子目标|Jump target)$/i.test(title)
    default:return false
   }
  }
  async function byVoice({id,value,deadline}){
   const [what,dir]=String(value).split('/')
   const refuse=(reason,cn,en)=>{message(z(cn,en));return {reason}}
   const ok=()=>({ok:true,ms:Math.round(time())})
   if(saving||Date.now()>deadline)return {reason:'busy'}
   if(id==='desk.mark'){
    if(what==='pause')play(false)
    else if(what==='play')play(true)
    else if(what==='list')panel(true)
    else if(['in','out'].includes(what)){
     play(false)
     if(what==='out'&&time()<=(entry??0))return refuse('order','出点要晚于入点','Out must be after in')
     mark(what);panel(true,true)
     message((what==='in'?z('入点  ','In  '):z('出点  ','Out  '))+marker(time()))
    }else return {reason:'blocked'}
    return ok()
   }
   const point=Math.round(time())
   let seekTo,row
   if(id==='desk.seek'&&/^\d{1,6}$/.test(dir)){
    const ms=Number(dir)*1000
    if(what==='time')seekTo=ms
    if(what==='forward')seekTo=point+ms
    if(what==='back')seekTo=point-ms
   }else if(id==='desk.event'){
    if(busy)message(z('正在查找回放标记…','Looking for markers…'))
    await indexed
    if(Date.now()>deadline)return {reason:'busy'}
    if(error||capped)return refuse('partial','事件索引不完整，请用时间定位','Index incomplete. Try a time instead.')
    const check=r=>eventMatch(r,what)
    if(dir==='first')row=all.find(check)
    if(dir==='last')row=all.findLast(check)
    if(dir==='prev')row=all.findLast(r=>r[0]<point&&check(r))
    if(dir==='next')row=all.find(r=>r[0]>point&&check(r))
    if(!row)return refuse('noevent','这个方向没有匹配的标记','No matching marker in that direction')
    seekTo=row[0]
   }
   if(!Number.isSafeInteger(seekTo)||seekTo<0||seekTo>total)
    return refuse('bounds','超出这段回放的时间范围','Outside this recording')
   play(false)
   const index=row?rows.indexOf(row):-1
   picked=index;manual=0
   await seek(seekTo)
   if(Math.abs(time()-seekTo)>1)return {reason:'busy'}
   message(row?line(row):marker(seekTo))
   return ok()
  }
  updateSelection();model(true)
  return {move,key,byVoice}
 }
 return {clock,mount}
})()
