import {moments,clockwork} from './flight-moments.js'
import {routeArt,animate} from './flight-map.js'
import {chartLocale,hullName} from './flight-chart-layout.js'
import {palette} from './flight-poster.js'
import {usageSummary} from './flight-usage.js'
const ymd=t=>{const d=new Date(t);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)}
const when=(text,end=false)=>{if(!text)return NaN;const d=new Date(text+'T00:00:00');if(end)d.setDate(d.getDate()+1);return d.getTime()}
const duration=ms=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')
const stationTypes=['city','station','outpost']
const clock=t=>new Date(t).toTimeString().slice(0,5)
export function sites(visits){
 const grouped=new Map()
 for(const v of visits){
  if(!stationTypes.includes(v.category))continue
  const row=grouped.get(v.key)||{key:v.key,site:v,ms:0,items:[],out:0,ship:new Map(),picked:0}
  row.items.push(v);row.ms+=Math.max(0,v.end-v.at)
  row.out+=v.departures.length
  for(const d of [...v.departures.filter(x=>x.confirmed),...v.pickups]){
   row.ship.set(d.label,(row.ship.get(d.label)||0)+1);row.picked++
  }
  grouped.set(v.key,row)
 }
 return [...grouped.values()].sort((a,b)=>b.ms-a.ms||b.out-a.out)
}
export function journey({signature,oracle,sharing,root,z,el,button,select,list,date,block,flash,api,exit,initial}){
 const scope={contracts:true,changes:true,net:false,balance:false,page:0}
 let settings={...initial},mode='hop',style='theme',tab='path',selected='',series=0,stamp=0,closed=false,answer,visits=[]
 let start=ymd(Date.now()-604800000),end=ymd(Date.now()),skin,cn,release=()=>{},exporting=false,chunk=-1
 const container=document.getElementById('workspace')
 // Only the bilingual preference persists. Never remember a nickname, draw
 // or financial choices. UI language is independent of arrival title mode.
 const pref='flight.chart.bilingual.v1'
 let orientation='landscape',bilingual=false,carry,preview
 try{bilingual=localStorage.getItem(pref)==='1'}catch{}
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const name=v=>z(v.zh||v.name,v.name)
 const fail=()=>flash(z('无法读取或保存这段航程','Could not read or save this journey'))
 const move=()=>{if(container)container.scrollTop=0}
 const tabs=(choices,current,change,attr)=>{
  const a=el('div',null,'fl-tabs')
  for(const [key,text] of choices){
   const b=button(text,()=>{if(key!==current)change(key)})
   b.dataset[attr]=key;b.setAttribute('aria-pressed',String(key===current));a.append(b)
  }
  return a
 }
 async function refresh(top=false){
  const code=++series
  const res=await api.flightReports('atlas',settings).catch(()=>null)
  if(closed||code!==series)return
  if(!res?.ok){fail();if(!answer)exit();return}
  const position=container?.scrollTop||0
  answer=res;visits=res.rows.slice().reverse().flatMap(r=>r.visits.map(v=>({...v,id:r.id})))
  if(chunk*180>=visits.length)chunk=-1
  redraw()
  if(top)move();else if(container)container.scrollTop=position
 }
 function title(){
  const area=el('div',null,'fl-actions fa-header')
  const back=button(z('‹  飞行报告','‹  Reports'),exit);back.dataset.atlasClose=''
  const options=[['last',z('本次','Latest')],['1',z('近一天','24 hours')],['3',z('近三天','3 days')],['7',z('近七天','7 days')],['30',z('近一月','30 days')],['year',z('今年','This year')],['365',z('近一年','365 days')],['custom',z('自定日期','Custom dates')]]
  if(initial.range==='one')options.unshift(['one',z('所选记录','Selected flight')])
  const custom=el('div',null,'fl-pick fa-custom'),picker=select(z('航程时间','Period'),options,settings.range,range=>{
   custom.hidden=range!=='custom'
   if(!custom.hidden)return
   settings={range,id:initial.id};chunk=-1;void refresh(true)
  })
  picker.dataset.atlasRange=''
  const group=tabs([['path',z('航线星图','Chart')],['stations',z('站点统计','Locations')],['usage',z('操作习惯','Usage')]],tab,key=>{tab=key;redraw();move()},'atlasTab')
  area.append(back,group,picker)
  const a=el('input'),b=el('input')
  for(const [i,field]of [a,b].entries()){
   field.type='date';field.value=i?end:start;field.max=ymd(Date.now());field.required=true
   field.setAttribute('aria-label',i?z('截止日期','End date'):z('起始日期','Start date'))
  }
  const apply=button(z('应用','Apply'),()=>{
   if(!a.reportValidity()||!b.reportValidity())return
   if(a.value>b.value)return flash(z('截止日期应在起始日期之后或同一天','Check the date order'))
   start=a.value;end=b.value;chunk=-1
   settings={range:'custom',start:when(start),end:when(end,true)}
   void refresh(true)
  })
  custom.append(a,z('至','to'),b,apply);custom.hidden=settings.range!=='custom'
  root.append(area,custom,...oracle.after())
  if(answer.partial||answer.issue||answer.rows.some(r=>r.legacy||r.truncated||r.chartUnavailable))
   root.append(el('p',z('部分记录不可用或缺少地点信息　这里只显示已记录的片段','Some reports or locations are unavailable. Only recorded entries are shown.'),'fl-warn'))
 }
 function showPath(){
  if(!visits.length)return blank(z('这段时间还没有可绘制的地点','No charted locations in this period'))
  const actions=el('div',null,'fl-actions fa-tools')
  const group=tabs([['wave',z('足迹扩散','Ripple')],['hop',z('逐站跃迁','Jump')]],mode,m=>{mode=m;redraw()},'atlasMode')
  const tracks=chunk<0?visits:visits.slice(chunk*180,(chunk+1)*180)
  const count=tracks.length
  const locale=chartLocale(z,bilingual)
  const events=moments(answer.rows,tracks,visits,scope,z,bilingual)
  const options={signature,events,orientation,bilingual,fortune:oracle.pick(bilingual?(a=>a):z),
   fortuneEn:bilingual?oracle.pick((a,b)=>b):null}
  const art=routeArt(tracks,mode,z,style,visits,options)
  const timing=clockwork(count,events)
  let playing=!reduce.matches,frame=playing?0:count-.001,last=0,loop=0,hold=0,done=false
  let progress=playing?0:timing.duration
  if(carry){({playing,frame,progress,done}=carry);carry=null}
  const c=art.canvas
  c.dataset.orientation=orientation
  c.dataset.bilingual=String(bilingual)
  c.className='fa-art';c.setAttribute('role','img')
  c.setAttribute('aria-label',z('所经星系与地点','Systems and places visited'))
  const slider=el('input')
  slider.type='range';slider.min=0;slider.max=Math.max(1,count-1);slider.step=1;slider.ariaLabel=z('选择途经点','Select place')
  const play=button('',()=>{if(done){progress=0;frame=0;hold=0;done=false}playing=!playing;update()})
  play.dataset.atlasPlay=''
  const time=el('span'),row=el('div',null,'fl-actions fa-time')
  const jump=(target,num=-1)=>{
   playing=done=false;hold=0;progress=timing.seek(Math.min(count-1,Math.max(0,target)),num);frame=timing.at(progress);update()
  }
  const prev=button('‹',()=>jump(Math.floor(frame)-1)),next=button('›',()=>jump(Math.floor(frame)+1))
  prev.ariaLabel=z('上一站','Previous');next.ariaLabel=z('下一站','Next')
  c.onclick=e=>{
   const rect=c.getBoundingClientRect(),index=art.pick((e.clientX-rect.x)*c.width/rect.width,(e.clientY-rect.y)*c.height/rect.height,Math.floor(frame))
   if(index>=0)jump(index)
  }
  slider.oninput=()=>jump(Number(slider.value))
  row.append(play,prev,slider,next,time)
  const visible=()=>!closed&&c.isConnected&&!root.hidden&&!document.hidden
  function draw(){
   art.render(frame,progress)
   const i=Math.floor(frame)
   if(slider.value!==String(i)||time.dataset.place!==String(i)){
    time.dataset.place=String(i)
    slider.value=i;time.textContent=(i+1)+' / '+count
    slider.setAttribute('aria-valuetext',name(tracks[i])+' '+date(tracks[i].at))
    prev.disabled=i<=0;next.disabled=i>=count-1
   }
  }
  function step(now){
   if(!visible()||!playing)return
   loop=requestAnimationFrame(step)
   if(last&&now-last<15)return
   if(last)progress+=Math.min(now-last,85)
   frame=timing.at(progress)
   last=now
   if(progress>=timing.duration){
    frame=count-.001
    if(!hold)hold=now
    if(now-hold>=480){playing=false;done=true;update();return}
   }
   draw()
  }
  function update(){
   cancelAnimationFrame(loop);last=0
   play.textContent=done?z('重播','Replay'):playing?z('暂停','Pause'):z('播放','Play')
   draw()
   if(playing&&visible())loop=requestAnimationFrame(step)
  }
  const resume=()=>{cancelAnimationFrame(loop);last=0;if(playing&&visible())loop=requestAnimationFrame(step)}
  document.addEventListener('visibilitychange',resume)
  const snapshot=()=>{if(playing){playing=false;update()}return c}
  const saveFrame=button(z('保存航图','Save chart'),()=>sharing.save('chart',snapshot()))
  saveFrame.dataset.export='chart'
  const variants=[
   {key:'orientation',title:z('画幅','Layout'),value:orientation,
    choices:[['landscape',z('横版','Landscape')],['portrait',z('竖版','Portrait')]]},
   {key:'language',title:z('图中文字','Chart language'),value:bilingual?'both':'auto',
    choices:[['auto',z('跟随界面','Match app')],['both',z('中英双语','Bilingual')]]}
  ]
  function reflow(key,value){
   if(closed||exporting)return
   if(key==='orientation')orientation=value
   if(key==='language'){
    bilingual=value==='both'
    try{localStorage.setItem(pref,bilingual?'1':'0')}catch{}
   }
   // A format change rearranges the same stop and pulse phase.
   carry={playing,frame,progress,done}
   redraw()
  }
  preview=()=>{
   const credit=signature.name(),token=stamp
   return {canvas:snapshot(),variants,change:(key,value)=>{reflow(key,value);return preview()},
    makeGif:(step,alive)=>animate(tracks,mode,z,step,()=>alive()&&!closed&&token===stamp,style,visits,{...options,signature:{name:()=>credit}})}
  }
  const share=button(z('分享航图','Share chart'),()=>{
   sharing.open({kind:'chart',title:z('分享航图','Share chart'),...preview(),
    note:z('图片为当前画面，动图为所选航程。请先核对昵称和收支。','The PNG shows this frame. The GIF covers your trip. Check your name and balance.')})
  },'hot')
  share.dataset.share='chart'
  const encode=button(z('保存 GIF','Save GIF'),async()=>{
   if(exporting)return
   const token=stamp,alive=()=>!closed&&token===stamp&&c.isConnected&&!root.hidden
   const old=encode.textContent
   let cancel=false
   try{
    exporting=true;encode.disabled=share.disabled=saveFrame.disabled=true;stop.hidden=false
    const credit=signature.name()
    const gif=await animate(tracks,mode,z,p=>encode.textContent=Math.floor(p*100)+'%',()=>!cancel&&alive(),style,visits,{...options,signature:{name:()=>credit}})
    if(!gif||cancel||!alive())return
    const res=await api.flightReports('export',{gif,kind:'chart'})
    if(res?.canceled)flash(z('已取消保存','Save canceled.'))
    else if(res?.ok)flash(z('星图动图已保存','Animated chart saved'))
    else fail()
   }catch{if(alive())fail()}
   finally{encode.textContent=old;encode.disabled=share.disabled=saveFrame.disabled=false;stop.hidden=true;exporting=false}
  })
  encode.dataset.export='gif'
  const stop=button(z('取消导出','Cancel'),()=>{stamp++});stop.hidden=true
  const paint=select(z('预览与导出配色','Preview and export colours'),[
   ['theme',z('跟随主题','Use theme')],['ice',z('通透浅色','Light')],['dark',z('暗黑色','Dark')],['fleet',z('按船型配色','Hull colours')],['clear',z('透明背景','Transparent')]
  ],style,key=>{style=key;redraw()})
  paint.dataset.atlasColors=''
  if(style==='clear')c.style.backgroundColor='#102336'
  actions.append(group,paint)
  for(const {key,choices,title,value} of variants){
   const group=tabs(choices,value,next=>reflow(key,next),key==='orientation'?'atlasOrientation':'atlasLanguage')
   group.setAttribute('role','group');group.setAttribute('aria-label',title)
   actions.append(group)
  }
  if(visits.length>180){
   const choices=[['-1',z('全程概览','Full overview')]]
   for(let i=0;i<visits.length;i+=180)choices.push([String(i/180),(i+1)+' – '+Math.min(i+180,visits.length)])
   const parts=select(z('分段查看','Segments'),choices,chunk,n=>{chunk=Number(n);redraw()})
   actions.append(parts)
  }
  const tools=el('div',null,'fl-tabs');tools.append(stop,saveFrame,encode,share)
  actions.append(tools)
  const fields=el('div',null,'fa-scopes')
  fields.append(signature.field(z,draw),oracle.entry(redraw),oracle.field(redraw))
  for(const [id,label]of [['contracts',z('合约节点','Contracts')],['changes',z('逐笔收支','Transactions')],['net',z('区间净变化','Net change')],['balance',z('最近余额','Last balance')]]){
   const check=el('input'),holder=el('label')
   check.type='checkbox';check.dataset.journal=id;check.checked=scope[id]
   if(id==='balance'||id==='net')check.disabled=id==='balance'?!events.hasBalance:!events.measured
   check.onchange=()=>{scope[id]=check.checked;scope.page=0;redraw();root.querySelector('[data-journal='+id+']')?.focus({preventScroll:true})}
   holder.append(check,label);fields.append(holder)
  }
  if(events.pages>1){
   const slices=Array.from({length:events.pages},(_,i)=>[i,z('事件 ','Events ')+(i*24+1)+' – '+Math.min((i+1)*24,events.items.length)])
   fields.append(select(z('选择事件分段','Event excerpt'),slices,events.page,n=>{scope.page=Number(n);redraw()}))
  }
  root.append(actions,fields,c,row)
  if(events.pages>1)root.append(el('small',z('每段最多展示 24 条事件　净变化按所选时段统计','Up to 24 events per clip. Net change covers the selected interval.')))
  if(events.shown.length){
   const items=events.shown.map(e=>{
    const go=button(e.time,()=>{jump(e.visit,events.by.get(e.visit).indexOf(e));c.scrollIntoView({block:'center'})})
    go.dataset.moment=''
    return [go,e.type,e.title,...(scope.changes?[e.delta]:[])]
   })
   root.append(list(z('航程纪事','Journey log'),[z('时间','Time'),z('事件','Event'),z('内容','Details'),...(scope.changes?[z('变化','Amount')]:[])],items))
  }
  const key=el('p',locale('□ 空间站　△ 地面站　○ 城市或天体　·　点击站点可回看　·　按先后示意　断联处不连线','□ Station   △ Outpost   ○ City or body   ·   Select a stop to revisit it. Time ordered, not to scale. Gaps are left open.'),'fa-caption')
  root.append(key)
  const legs=tracks.flatMap((v,i)=>{
   if(!i||v.cut)return []
   const model=el('span',hullName(v.ship,locale)||locale('未记录','Unknown'),'fa-model')
   model.style.setProperty('--route-tint',art.color(v))
   const go=button(clock(v.at),()=>{jump(i);c.scrollIntoView({block:'center'})})
   go.title=date(v.at)
   return [[go,locale(tracks[i-1].zh||tracks[i-1].name,tracks[i-1].name),locale(v.zh||v.name,v.name),model]]
  })
  if(legs.length)root.append(list(z('分段航程','Legs'),[z('时间','Time'),z('起点','From'),z('到达','To'),z('乘坐舰船','Ship')],legs))
  if(count>180)root.append(el('small',z('全程动图会加速略过部分停留动画　可分段导出查看每一站','The overview accelerates stop animations. Export segments for every stop.')))
  release=()=>{cancelAnimationFrame(loop);document.removeEventListener('visibilitychange',resume)}
  update()
 }
 function blank(t){root.append(block(t,'fl-empty'))}
 async function amend(v,type,value){
  const res=await api.flightReports('amend',{id:v.id,index:v.index,type,value}).catch(()=>null)
  if(!res?.ok)return fail()
  await refresh()
 }
 function stations(){
  const groups=sites(visits)
  if(!groups.length)return blank(z('还没有在城市、空间站或地面站停留的记录','No recorded stops at cities, stations or outposts'))
  const max=groups[0],chosen=groups.find(v=>v.key===selected)||max
  const head=block(z('停留最久','Longest stop'),'fa-longest')
  head.append(el('strong',name(max.site)),el('b',duration(max.ms)),el('span',max.items.length+z(' 段停留',max.items.length===1?' visit':' visits')))
  root.append(head)
  const points=list(z('站点排行','Time at each location'),[z('站点','Location'),z('累计停留','Time here'),z('出港','Departures'),z('取船','Retrieved'),z('取船型号','Ships')],groups.map(g=>{
   const go=button(name(g.site),()=>{selected=g.key;redraw();root.querySelector('.fa-retrieve')?.scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'})})
   go.setAttribute('aria-pressed',String(chosen===g))
   return [go,duration(g.ms),g.out,g.picked,[...g.ship].map(([s,n])=>s+' ×'+n).join(' · ')||'—']
  }))
  points.classList.add('fa-stations')
  root.append(points)
  const verify=block(name(chosen.site)+z('　取船记录',' · Ship retrievals'),'fa-retrieve')
  verify.append(el('p',z('当前只能检测驾驶员出港。请确认哪次确实取了船，或按停留时段手动补记。换座、重复登舰不会计入。','Only pilot departures can be detected. Confirm retrievals or add one during a recorded stay. Seat changes do not count.')))
  const plan=chosen.items.slice().reverse()
  const pick=select(z('停留时段','Stay'),plan.map((v,i)=>[i,date(v.at)+' – '+clock(v.end)]),0,()=>{})
  const ship=el('input');ship.maxLength=64;ship.placeholder=ship.ariaLabel=z('舰船型号','Ship model')
  const choice=el('datalist');choice.id='fa-ships'
  for(const label of new Set(answer.rows.flatMap(r=>r.fleet.map(v=>v.label))))choice.append(new Option(label,label))
  ship.setAttribute('list',choice.id)
  const add=button(z('补记取船','Add retrieval'),async()=>{
   if(!ship.value.trim())return ship.focus()
   const v=plan[Number(pick.value)]
   add.disabled=true;await amend(v,'pickup',{label:ship.value.trim(),at:v.at});add.disabled=false
  })
  const form=el('div',null,'fl-fields');form.append(pick,ship,choice,add);verify.append(form)
  const entries=[]
  for(const v of plan){
   for(const d of v.departures)entries.push([d.at,d.label,d.confirmed?z('已确认取船','Confirmed'):z('驾驶员出港','Departure'),button(d.confirmed?z('撤销确认','Undo'):z('确认取船','Confirm'),()=>amend(v,'takeoff',{at:d.at,n:d.n,confirmed:!d.confirmed}))])
   for(const d of v.pickups)entries.push([d.at,d.label,z('手动补记','Manual'),button(z('撤销补记','Undo'),()=>amend(v,'forgetPickup',d))])
  }
  entries.sort((a,b)=>b[0]-a[0]);for(const e of entries)e[0]=date(e[0])
  root.append(verify,list('',[z('时间','When'),z('船型','Ship'),z('来源','Source'),z('操作','Action')],entries))
 }
 function redraw(){
  if(!answer||closed)return
  stamp++;release();release=()=>{};skin=palette();cn=z(true,false);root.replaceChildren();title()
  if(tab==='path')showPath()
  if(tab==='stations')stations()
  if(tab==='usage')usageSummary({z,root,rows:answer.rows,list,block,el})
 }
 void refresh(true)
 return {check(){
  // A clock-driven tint change must not cancel an in-flight GIF encoder.
  if(!exporting&&!sharing.busy()&&(skin!==palette()||cn!==z(true,false)))redraw()
 },close(){closed=true;release()}}
}
