'use strict'
;(()=>{
 const $=id=>document.getElementById(id),units=['phone','desktop'],panes=$('panes'),timeline=$('time'),memo=new Map(),displays=[null,null]
 const clock=window.ReplayTimeline.clock
 const pct=x=>String(Math.round(x*10000)/100)+'%'
 let editor,info,zh=true,unit='both',stack=false,t=0,playing=false,rate=1,base=0,run=0,block=-1,cursor=0,moving=false,lastSent=-Infinity,trackData=[null,null],mask=0,attached=0,link=null,model={},events=[]
 const say=(a,b)=>zh?a:b
 function failed(){
  play(false)
  $('opening').hidden=false
  $('opening').textContent=say('这段记录无法还原，请检查文件','Unable to read this recording')
 }
 async function data(url){
  const res=await fetch(url,{credentials:'omit',redirect:'error',cache:'no-store'})
  if(!res.ok)throw Error('Archive unavailable')
  return res.json()
 }
 function chunk(index){
  if(!memo.has(index)){
   while(memo.size>=3)memo.delete(memo.keys().next().value)
   memo.set(index,data('/chunk/'+index+'.json'))
  }
  return memo.get(index)
 }
 function indexFor(ms){
  let lo=0,hi=info.starts.length
  while(lo+1<hi){const mid=(lo+hi)>>1;if(info.starts[mid]<=ms)lo=mid;else hi=mid}
  return lo
 }
 function configureLanguage(){
  document.documentElement.lang=zh?'zh-CN':'en'
  document.title=say('星纬 · 仪表回放','Star Latitude · Instrument replay')
  for(const n of document.querySelectorAll('[data-t]'))n.textContent=say(...n.dataset.t.split('|'))
 }
 const pages={home:['飞行总览','Flight overview'],flight:['飞行控制','Flight controls'],combat:['战斗','Combat'],cargo:['货运','Cargo'],work:['作业','Operations'],mining:['采矿','Mining'],salvage:['打捞','Salvage'],captain:['舰长','Captain'],engineer:['工程','Engineering'],gunner:['炮手','Gunner'],torpedo:['鱼雷','Torpedo'],plan:['舰内导览','Deck plan'],arms:['武备','Armory'],pick:['舰船目录','Ships'],walking:['步行导航','On foot'],map:['星图','Star map'],quantum:['量子导航','Quantum travel'],idle:['待机','Standby']}
 const presses={gear:['起落架','Gear'],lock:['舱门锁','Door lock'],atc:['起降申请','ATC'],power:['供电','Power'],engine:['引擎','Engine'],doorclose:['关闭舱门','Close doors'],dooropen:['开启舱门','Open doors'],vtol:['垂直起降','VTOL'],cabin:['甲板','Decks'],measure:['切换距离','Travel units'],menu:['菜单','Menu'],map:['星图','Map'],panel:['切页','View'],ready:['启动','Flight ready'],coupled:['耦合','Coupled'],weapon:['武器','Weapons'],shield:['护盾','Shield']}
 function describe(d){
  if(!d)return '—'
  const which=d.atlas||(d.fullMap?'map':d.mine?'mining':d.crew||(
   d.walking?'walking':d.idle?'idle':d.page==='work'&&['mining','salvage'].includes(d.pin)?d.pin:
    d.page==='home'&&(d.pin==='quantum'||model?.quantum?.state==='TRAVELING')?'quantum':d.page))
  return pages[which]?say(...pages[which]):'—'
 }
 function setup(i){
  const n=$('panel').content.firstElementChild.cloneNode(true)
  const get=s=>n.querySelector(s)
  const mat=get('.mat'),screen=get('.screen'),iframe=get('iframe'),blank=get('.gap'),marker=get('.pulse'),flag=get('.operation')
  const name=i===0?say('手机','Phone'):say('副屏','Secondary display')
  iframe.title=name;get('strong').textContent=name
  n.dataset.track=units[i]
  iframe.setAttribute('inert','')
  panes.append(n)
  let w=0,h=0,path='',ready=false,onScreen=false,last,identity='',pulse
  function resize(){
   if(n.hidden||!mat.clientWidth||!w||!h)return
   const ratio=Math.min(mat.clientWidth/w,mat.clientHeight/h)
   screen.style.width=Math.floor(w*ratio)+'px';screen.style.height=Math.floor(h*ratio)+'px'
   iframe.style.width=w+'px';iframe.style.height=h+'px';iframe.style.transform='scale('+ratio+')'
  }
  const ro=new ResizeObserver(resize);ro.observe(mat)
  function attach(view){
   const portrait=i===0
   const next=view?.form==='phone'?(portrait?'phone':'laptop'):'desktop'
   if(next!==path){
    ready=false;path=next
    iframe.src='/instrument/'+path+'.html'
   }
   const x=view?.w||(portrait?884:1366),y=view?.h||(portrait?414:768)
   const fit=Math.min(1,2560/x,1800/y)
   const nw=Math.max(260,Math.round(x*fit)),nh=Math.max(160,Math.round(y*fit))
   if(nw!==w||nh!==h){w=nw;h=nh;get('small').textContent=x+' × '+y;resize()}
  }
  function show(force){
   const v=trackData[i]||info.initial[i]||{form:units[i]}
   attach(v)
   const fresh=!!(mask&(1<<i))&&!!model.flags
   const standby=!fresh&&(attached&(1<<i))?link:null,visible=fresh||!!standby
   if(!visible){
    blank.hidden=false
    blank.textContent=(info.available||info.seen)&(1<<i)?say('本段未收到仪表信号','No instrument signal here'):say('这条轨道未收到数据','No data on this track')
   }else blank.hidden=ready
   const title=get('em')
   const label=standby||fresh&&v.idle?say('待机 · 本机时间','Standby · local time'):fresh?describe(v):'—'
   if(title.textContent!==label)title.textContent=label
   const ui=ready&&iframe.contentWindow.SLReview
   if(!ui)return
   const current=(model.ship?.nameEn||'')+'-'+v.lang
   if(visible||onScreen){
    ui.present(fresh?model:null,v,force||(!onScreen&&visible)||current!==identity,standby)
    ui.pause(!playing)
   }
   identity=current;onScreen=visible
  }
  iframe.addEventListener('load',()=>{
   if(!iframe.contentWindow?.SLReview)return
   ready=true
   show(true)
  })
  function mark(action){
   if(!$('marks').checked||n.hidden)return
   marker.hidden=false;marker.style.left=pct(action.x/1000);marker.style.top=pct(action.y/1000)
   marker.getAnimations().forEach(a=>a.cancel())
   marker.animate([{opacity:1,scale:.55},{opacity:.92,offset:.36,scale:1.12},{opacity:0,scale:1.8}],{duration:600,fill:'forwards'})
   flag.textContent=say(...(presses[action.key]||['操作','Input']))
   clearTimeout(pulse);pulse=setTimeout(()=>{flag.textContent='';marker.hidden=true},780)
  }
  attach(info.initial[i]||{form:units[i]})
  displays[i]={n,show,mark,resize,pause:p=>ready&&iframe.contentWindow.SLReview?.pause(p)}
 }
 function choose(which){
  unit=which
  for(const b of document.querySelectorAll('#units button')){
   const id=b.dataset.unit
   b.hidden=info.mode!=='both'&&id!==info.mode
   b.setAttribute('aria-pressed',String(id===unit))
  }
  $('units').hidden=info.mode!=='both'
  $('layout').hidden=which!=='both'
  $('layout').textContent=stack?say('左右排列','Side by side'):say('上下排列','Stack')
  panes.dataset.axis=stack?'stack':'side'
  for(const [i,d]of displays.entries())if(d){d.n.hidden=unit!==units[i]&&unit!=='both';if(!d.n.hidden)d.resize()}
 }
 function flip(){
  if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{})
  else void document.documentElement.requestFullscreen().catch(()=>{})
 }
 function play(on){
  playing=!!on;base=performance.now()
  $('play-icon').setAttribute('d',playing?'M6 4H10V20H6zM14 4H18V20H14z':'M7 4L20 12L7 20z')
  for(const d of displays)d?.pause(!playing)
 }
 function advance(row,seek){
  const k=row[1]
  if(k==='k'){
   mask=row[2];trackData=row.slice(3,5);model={};link=null;attached=0
   for(let i=5;i<row.length;i++)model[info.keys[i-5]]=row[i]
  }else if(k==='d'){
   mask=row[2]
   for(let i=3;i<row.length;i+=2)model[info.keys[row[i]]]=row[i+1]
  }else if(k==='s'){attached=row[2];link=row[3]}
  else if(k==='z'){mask=0;model={}}
  else if(k==='v')trackData[row[2]]=row[3]
  else if(k==='p'&&!seek)displays[row[2]]?.mark(row[3])
 }
 function draw(ms,force){
  const start=cursor
  while(cursor<events.length&&events[cursor][0]<=ms)advance(events[cursor++],force)
  if(force||cursor!==start||ms-lastSent>=185*Math.min(1,rate)){
   displays.forEach(d=>d?.show(force));lastSent=ms
   $('vessel').textContent=zh?model.ship?.nameZh||model.ship?.nameEn||'—':model.ship?.nameEn||'—'
   const place=model.location?.map
   $('where').textContent=(zh?place?.zh:'')||place?.place||place?.site||place?.body||''
   const f=model.flight
   $('flight').textContent=mask?[Number.isFinite(f?.speedMps)?Math.round(f.speedMps)+' m/s':'',Number.isFinite(f?.heading)?'HDG '+String(Math.round(f.heading)).padStart(3,'0')+'°':''].filter(Boolean).join('  ·  '):''
  }
  t=ms;timeline.value=t;timeline.style.setProperty('--progress',pct(t/(info.length||1)))
  const value=clock(t)+'  /  '+clock(info.length)
  if($('timer').textContent!==value)$('timer').textContent=value
  editor?.move(ms)
 }
 async function seek(target,advanceOnly=false){
  if(!info)return
  const ms=Math.min(info.length,Math.max(0,target)),token=++run,index=indexFor(ms)
  moving=true
  try{
   const rows=await chunk(index)
   if(run!==token)return
   events=rows;block=index;cursor=0
   draw(ms,!advanceOnly)
   if(index+1<info.starts.length)chunk(index+1).catch(()=>{})
   if(ms>=info.length)play(false)
  }catch{failed()}
  finally{if(run===token){moving=false;base=performance.now()}}
 }
 function animate(now){
  if(playing&&!moving&&info){
   const ms=Math.max(t,Math.min(info.length,t+Math.max(0,now-base)*rate))
   base=now
   if(indexFor(ms)!==block)void seek(ms,true)
   else{draw(ms,false);if(ms>=info.length)play(false)}
  }
  requestAnimationFrame(animate)
 }
 function toggle(){
  if(t>=info.length){void seek(0);play(true)}else play(!playing)
 }
 async function start(){
  info=await data('/archive.json');zh=info.zh
  configureLanguage()
  stack=innerWidth<820&&innerHeight>innerWidth
  timeline.max=Math.max(1,info.length)
  for(let i=0;i<2;i++)if(info.mode==='both'||info.mode===units[i])setup(i)
  for(const b of document.querySelectorAll('#units button'))b.onclick=()=>choose(b.dataset.unit)
  choose(info.mode)
  editor=window.ReplayTimeline.mount({info,data,seek,play,say,time:()=>t})
  $('note').textContent=info.complete?say('状态还原 · 不含画面与音频','Reconstructed · No video or sound'):say('记录意外中断 · 已恢复有效片段','Recovered an interrupted session')
  $('play').onclick=toggle;$('back').onclick=()=>seek(t-5000);$('ahead').onclick=()=>seek(t+5000)
  $('rate').onchange=()=>{rate=Number($('rate').value)}
  $('marks').onchange=()=>{$('markers').hidden=!$('marks').checked}
  $('layout').onclick=()=>{stack=!stack;choose('both')}
  $('full').onclick=flip
  timeline.oninput=()=>{void seek(Number(timeline.value))}
  document.addEventListener('keydown',e=>{
   if(e.target.matches('input:not([type=range]),select')||e.ctrlKey||e.metaKey||editor?.key(e))return
   if(e.key===' '){e.preventDefault();toggle()}
   else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();void seek(t+(e.key==='ArrowLeft'?-5000:5000))}
   else if(e.key.toLowerCase()==='f')flip()
  })
  await seek(0)
  if(block<0)return
  window.SLClips?.onSeek?.(packet=>editor.byVoice(packet))
  $('opening').hidden=true
  requestAnimationFrame(animate)
  if(info.length>0)play(true)
 }
 start().catch(failed)
})()
