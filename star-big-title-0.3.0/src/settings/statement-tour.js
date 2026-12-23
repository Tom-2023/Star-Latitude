import Statements from '../../../MERIDIAN-1.2/app/src/renderer/v5/statement.js'

// A fixed local sample uses the same exporter as the phone and the PC.
// Practising never reads a real account or overwrites the clipboard.
export function statementTour(root,z,btn,track){
 const time=m=>new Date(2026,11,20,19,m).getTime()
 const view=Statements.select([{start:time(0),at:time(30),rows:[
  [time(22),'-3500','128500'],[time(8),'12000','132000']
 ]}],{key:'session'})
 const example=details=>Statements.exportText(view,details,true,z(false,true))
 const line=(i,s)=>'<div class="walk-step"><b>'+i+'</b><p>'+s+'</p></div>'
 root.innerHTML=track+'<div class="walk-stage statement-tour"><section><small>06　/　aUEC　·　'+z('手机与副屏','PHONE & DISPLAY')+'</small>'+
  '<h2>'+z('从帧数看到账单','From FPS to aUEC')+'</h2>'+
  line(1,z('有余额数据时，在步行或非战斗页面点「服务器 FPS」或「延迟 PING」，就会显示当前余额。','With wallet data available, tap server FPS or ping on foot or outside combat to show your balance.'))+
  line(2,z('点余额旁的「明细」看账单。点余额数字会切回 FPS。要查之前的收支，点「历史记录」选时间。','Tap Details beside your balance. Tap the amount to return to FPS. For past changes, open History and choose a period.'))+
  line(3,z('「复制明细」含每笔时间和金额。「复制变动汇总」只列笔数、收支和净变化。两种都不带账号和余额。','Copy details includes times and amounts. Copy summary gives counts, money in and out, and the net change. Both omit your account and balance.'))+
  '<p class="statement-paste">'+z('复制到当前设备的剪贴板后，去群聊或分享平台粘贴。手机长按输入框，电脑按 Ctrl + V，再自己发送。','Paste from this device’s clipboard into a chat or post. Press and hold on mobile or use Ctrl + V on PC. You choose when to send.')+'</p></section>'+
  '<section class="statement-demo"><small>'+z('点按练习 · 演示数据','TRY IT · SAMPLE ONLY')+'</small>'+
  '<div class="statement-strip"></div><p class="statement-hint" role="status"></p>'+
  '<div class="statement-choices">'+btn('stmt-full',z('明细示例','Details'))+btn('stmt-sum',z('汇总示例','Summary'))+'</div>'+
  '<pre class="statement-example" tabindex="0"></pre><small>'+z('这里只预览，不改动剪贴板。','Preview only. Your clipboard stays unchanged.')+'</small></section></div>'+
  '<footer>'+btn('home',z('稍后再看','Maybe later'),'quiet')+btn('back',z('上一步','Back'))+btn('next',z('下一步','Next'),'hot')+'</footer>'
 const q=key=>root.querySelector('.statement-'+key)
 const button=(key,label,value)=>btn('stmt-'+key,'<span>'+label+'</span><strong>'+value+'</strong>')
 const showBalance=on=>{
  q('strip').innerHTML=on?button('amount',z('余额 aUEC','Balance aUEC'),'128,500')+btn('stmt-open',z('明细 ↗','Details ↗'),'hot'):
   button('fps',z('服务器 FPS','Server FPS'),'30.0')+button('ping',z('延迟 PING','PING'),'42 ms')
  q('hint').textContent=on?z('试试点「明细」。点 128,500 切回帧数。','Try Details. Tap 128,500 to switch back.'):z('试试点上面的 FPS 或 PING。','Try tapping FPS or PING above.')
 }
 const select=details=>{
  q('example').textContent=example(details)
  q('choices').firstElementChild.setAttribute('aria-pressed',String(details))
  q('choices').lastElementChild.setAttribute('aria-pressed',String(!details))
 }
 showBalance(false)
 select(true)
 root.querySelector('.statement-demo').onclick=e=>{
  const key=e.target.closest('[data-walk]')?.dataset.walk
  if(['stmt-fps','stmt-ping','stmt-amount'].includes(key)){
   showBalance(key!=='stmt-amount')
   if(!e.detail)q('strip').firstElementChild.focus()
  }else if(['stmt-full','stmt-sum','stmt-open'].includes(key)){
   select(key!=='stmt-sum')
   q('hint').textContent=z('下方是粘贴后的样子，可切换明细和汇总。','Switch between details and summary below to see the pasted text.')
   if(key==='stmt-open')q('choices').firstElementChild.focus({preventScroll:true})
  }
 }
}
