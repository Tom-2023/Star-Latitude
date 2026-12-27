import {draws} from './flight-draws.js'

// One optional draw per local calendar day. Never store names, balances or export choices here.
const key='flight.daily.v1'
const day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
export function dailyDraw({z,button,el}){
 let openSheet,include=false,session,lastDay=day()
 function ticket(){
  if(day()!==lastDay){lastDay=day();session=null;include=false}
  let data
  try{data=JSON.parse(localStorage.getItem(key))}catch{}
  if(data?.day===lastDay&&Number.isInteger(data.id)&&draws[data.id])session=data
  if(!session)return null
  const id=session.id,cn=z(true,false),n=Math.floor(id/25),record=draws[id]
  return {
   id,code:String(id+1).padStart(3,'0'),day:session.day,
   rank:cn?['下签','中签','上签','上上签'][n]:['Rough ride','Steady','Lucky','Stellar'][n],
   title:record[cn?0:2],line:record[cn?1:3]
  }
 }
 function compass(){
  const svg=(tag,attr)=>{
   const node=document.createElementNS('http://www.w3.org/2000/svg',tag)
   for(const [k,v] of Object.entries(attr))node.setAttribute(k,v)
   return node
  }
  const chart=svg('svg',{viewBox:'0 0 360 172','aria-hidden':'true',class:'fd-compass',fill:'none',stroke:'currentColor'})
  const w=svg('g',{transform:'translate(180 86)'}),ring=svg('g',{class:'fd-ring'}),core=svg('g',{class:'fd-star'})
  w.append(svg('path',{d:'M-178 0H-62 M62 0H178',opacity:.55}),svg('ellipse',{rx:139,ry:25,transform:'rotate(-14)',opacity:.58}),svg('ellipse',{rx:168,ry:43,transform:'rotate(10)',opacity:.19}))
  ring.append(svg('circle',{r:65,opacity:.34}),svg('circle',{r:49,opacity:.58,'stroke-dasharray':'44 4 6 4 15 4'}))
  for(let i=0;i<72;i++){
   const main=i%9===0
   ring.append(svg('path',{d:'M0 -71v'+(main?12:i%3===0?6:3),transform:'rotate('+i*5+')',opacity:main?1:.42}))
  }
  ring.append(svg('path',{d:'M0 -72l-5 -8h10z',fill:'currentColor'}))
  for(let i=0;i<15;i++){
   const a=i*2.4
   w.append(svg('circle',{class:'fd-glint',cx:Math.cos(a)*(82+i*5),cy:Math.sin(a)*(20+i*3),r:i%4===0?2:1,fill:'currentColor',stroke:'none',opacity:.84}))
  }
  core.append(svg('path',{d:'M-17 -17L17 17M-17 17L17 -17 M0 -38V38M-38 0H38',opacity:.85}),
   svg('path',{d:'M0 -34 Q3 -4 28 0 Q3 3 0 34 Q-3 3 -28 0 Q-4 -3 0 -34Z',fill:'currentColor',stroke:'none'}),
   svg('circle',{r:4,fill:'white',stroke:'none'}))
  w.append(ring,core);chart.append(w);return chart
 }
 function show(redraw){
  if(openSheet?.open)return
  const dlg=el('dialog',null,'fd-sheet'),prior=ticket()
  openSheet=dlg
  dlg.setAttribute('aria-labelledby','fd-heading')
  const top=el('div',null,'fd-top'),caption=el('strong',z('今日航签','Daily draw'))
  caption.id='fd-heading'
  top.append(caption,el('time',lastDay.replaceAll('-','  /  ')))
  const graphic=el('div',null,'fd-art'),body=el('div',null,'fd-result'),actions=el('div',null,'fd-foot')
  body.setAttribute('aria-live','polite')
  graphic.append(compass())
  const dismiss=button(z('关闭','Close'),()=>dlg.close())
  const accept=button(z('抽一签','Draw'),()=>reveal(true),'hot')
  accept.dataset.drawTicket=''
  function reveal(fresh){
   if(!ticket()){
    const random=crypto.getRandomValues(new Uint32Array(1))[0]
    session={day:lastDay,id:Math.floor(random/4294967296*draws.length)}
    try{localStorage.setItem(key,JSON.stringify(session))}catch{}
   }
   const item=ticket()
   dlg.classList.toggle('fd-turn',fresh)
   dlg.dataset.tier=String(Math.floor(item.id/25))
   body.replaceChildren(el('b',item.rank+'   /   '+item.code,'fd-level'),el('h2',item.title),el('p',item.line))
   const opt=el('label'),box=el('input')
   box.type='checkbox';box.checked=include;box.dataset.ticketOpt=''
   box.onchange=()=>{include=box.checked}
   opt.append(box,z('随报告和动图一起分享','Include on report and animation'))
   const ok=button(z('完成','Done'),()=>dlg.close(),'hot')
   actions.replaceChildren(opt,ok)
   if(fresh)ok.focus({preventScroll:true})
  }
  if(prior)reveal(false)
  else{
   body.append(el('b',z('星际公民　/　100 签','STAR CITIZEN   /   100'),'fd-level'),el('h2',z('今天谁开船','Who’s flying today?')),el('p',z('每天一签　不抽也能分享航程','One per day. Your journey is yours to share either way.')))
   actions.append(dismiss,accept)
  }
  dlg.append(top,graphic,body,actions)
  dlg.addEventListener('click',e=>{
   if(e.target!==dlg)return
   const r=dlg.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()
  })
  dlg.onclose=()=>{
   dlg.remove()
   if(openSheet===dlg){openSheet=null;redraw()}
  }
  document.body.append(dlg);dlg.showModal()
 }
 function entry(redraw){
  const t=ticket(),b=button(z('今日航签','Daily draw'),()=>show(redraw),'secondary fd-trigger')
  b.dataset.daily=''
  b.title=t?t.rank+'  '+t.title:z('每天可抽一次  完全自选','Optional once a day')
  return b
 }
 function field(redraw){
  const wrap=el('div',null,'fl-signature')
  if(ticket()){
   const holder=el('label'),box=el('input')
   box.type='checkbox';box.checked=include;box.dataset.ticket=''
   box.onchange=()=>{include=box.checked;redraw()}
   holder.append(box,z('附上今日航签','Include daily draw'));wrap.append(holder)
  }
  return wrap
 }
 return {entry,field,pick:()=>include?ticket():null,busy:()=>!!openSheet,reset(){
  include=false
  const dlg=openSheet;openSheet=null;dlg?.close()
 }}
}
