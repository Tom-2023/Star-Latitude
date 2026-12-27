// An inline, non-interactive illustration. No real LAN address, QR or token
// is passed in. The install/download and pair buttons remain outside the frame.
export function illustrateConnection(aside,z,platform,step,web,installer){
 const desk=platform==='laptop',apple=platform==='ios',hm=platform==='harmony'
 const root=document.createElement('div')
 root.className='rc-guide'
 const qr='<svg viewBox="0 0 96 96" class="rc-qr" aria-hidden="true"><path d="M4 28V4H28M68 4H92V28M4 68V92H28M68 92H92V68" fill="none" stroke="currentColor" stroke-width="4"/><path fill="currentColor" fill-rule="evenodd" d="M13 13h26v26H13zM18 18v16h16V18zM23 23h6v6h-6zM57 13h26v26H57zM62 18v16h16V18zM67 23h6v6h-6zM13 57h26v26H13zM18 62v16h16V62zM23 67h6v6h-6zM53 52h11v9H53zm15 0h14v4H68zM48 71h12v12H48zM68 67h6v7h-6zM77 60h6v19h-6z"/></svg>'
 const phone=z('手机仪表盘','Phone panel'),display=z('作为副屏','As display')
 const os=hm?'HarmonyOS':apple?'Safari':desk?'Windows · Mac':'Android'
 const pc=z('游戏电脑','Gaming PC')
 const link=z('打开配对','Open pairing')
 const verify=z('确认连接','Approve')
 const select=(a,b,other=false)=>'<div class="rc-split"><span '+(!other?'class="selected"':'')+'>'+a+'</span><span '+(other?'class="selected"':'')+'>'+b+'</span></div>'
 const btn=v=>'<div class="rc-touch">'+v+'</div>'
 const label=v=>'<div class="rc-small">'+v+'</div>'
 const pair=select(z('手机布局','Phone'),z('副屏布局','Panel'),desk)
 const digits='<div class="rc-pin">3 6 0　2 1 4</div>'
 const check='<i class="rc-tick">✓</i>'
 const address='<div class="rc-address">http://192.0.2.8:XXXX</div>'
 const rows=[]
 function add(title,action,body,small=false){
  rows.push('<div class="rc-shot"><div class="rc-layout '+(small?'hand':'wide')+'"><div class="rc-id"><span></span>'+title+'</div>'+body+'</div></div><div class="rc-caption">'+action+'</div>')
 }
 if(installer){
  add(pc,z('点下载码　先把应用装到手机','Create the install code on your PC'),label('APK　·　Android')+btn(z('生成 APK 下载码','Create APK QR')))
  add(os,z('用系统相机扫码　下载 APK','Scan with Camera to download the APK'),qr+label('APK　↓'),true)
  add(os,z('核对来源　安装或覆盖更新','Verify the file, then install or update'),label('Star Latitude')+btn(z('安装  /  更新','Install / Update')),true)
  add(os,z('安装后点下一步　换配对码','Choose Next for the separate pairing code'),select(phone,display)+btn(z('扫描配对码','Scan pairing code')),true)
 }else if(step!==3){
  add(pc,desk?z('游戏电脑选副屏布局','Choose Panel on the gaming PC'):z('先在电脑选好布局','Pick a layout on the PC'),pair+(desk?address:qr))
  if(desk){
   add('Edge · Chrome · Safari',z('另一台电脑输入完整地址和端口','Enter the displayed address and port'),address+btn(z('连接并全屏','Connect full screen')))
   add(os,z('记住副屏显示的六位数','Note the six digits on the spare PC'),digits+label(z('等待确认','Waiting for confirmation')))
  }else{
   add(os,web||apple?z('系统相机扫码　用浏览器打开','Scan with Camera, then open the link'):z('打开星纬　选择和电脑相同的用途','Open Star Latitude and match the PC role'),
    web||apple?qr+label(z('打开网页 ↗','Open link ↗')):select(phone,display)+btn(hm?z('扫码配对','Scan to pair'):z('扫描配对码','Scan pairing code')),true)
   add(os,web||apple?z('选好用途　点击连接','Choose a role and connect'):z('扫电脑上的配对码','Scan the pairing code on the PC'),
    web||apple?select(phone,display)+btn(z('连接仪表盘','Connect dashboard')):qr+label(z('配对码','Pairing QR')),true)
  }
  add(pc,z('出现数字时　两端一致再确认','If prompted, check both codes before approving'),digits+btn(verify))
 }
 if(!installer){
  if(apple)add('iPhone · iPad',z('从主屏幕图标再次打开星纬','Reopen Star Latitude from Home Screen'),label('STAR LATITUDE')+btn(z('打开','Open')),true)
  add(pc,z('要跨天重连　勾选记住设备','Remember the device for future sessions'),'<div class="rc-choice">'+check+z('记住这台设备','Remember this device')+'</div>'+label(z('下次打开星纬自动连接','Reconnect on launch')))
  add(pc,z('设备验证通过后　保留触控「始终允许」并点「完成」','After verification, keep Always and press Done'),
   '<div class="rc-split rc-periods"><span>'+z('只读','Read only')+'</span><span>'+z('仅本次','Once')+'</span><span>'+z('30 天','30 days')+'</span><span class="selected">'+z('始终允许','Always')+'</span></div>'+btn(z('完成','Done')))
  add(os,z('下次先开电脑端　再打开原设备','Next time start the PC app first'),'<div class="rc-success">'+check+' STAR LATITUDE</div>'+label(z('已连接','Connected')))
 }
 root.innerHTML='<div class="rc-top"><b>'+z('操作示意','Walkthrough')+'</b><output></output></div><div class="rc-body" aria-live="off"></div>'+
  '<div class="rc-play"><button class="quiet" type="button">‹</button><button type="button" class="secondary"></button><button class="quiet" type="button">›</button></div>'
 const body=root.querySelector('.rc-body')
 const [back,play,next]=root.querySelectorAll('button')
 back.ariaLabel=z('上一幅示意','Previous step');next.ariaLabel=z('下一幅示意','Next step')
 const reduce=matchMedia('(prefers-reduced-motion:reduce)')
 let pos=0,timer=0,playing=!reduce.matches,active=true
 function present(){
  body.innerHTML=rows[pos]
  root.querySelector('output').textContent=String(pos+1).padStart(2,'0')+' / '+String(rows.length).padStart(2,'0')
  if(!reduce.matches)body.animate([{opacity:.48,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:350,easing:'ease-out'})
  update()
 }
 function update(){
  clearTimeout(timer)
  play.textContent=playing?z('暂停','Pause'):pos===rows.length-1?z('重播','Replay'):z('播放','Play')
  back.disabled=!pos;next.disabled=pos===rows.length-1
  root.classList.toggle('rc-paused',!playing)
  if(active&&playing&&!document.hidden)timer=setTimeout(()=>{
   if(pos===rows.length-1){playing=false;update()}else{pos++;present()}
  },3100)
 }
 back.onclick=()=>{playing=false;pos=Math.max(0,pos-1);present()}
 next.onclick=()=>{playing=false;pos=Math.min(rows.length-1,pos+1);present()}
 play.onclick=()=>{
  playing=!playing
  if(playing&&pos===rows.length-1){pos=0;present()}else update()
 }
 const previous=aside.querySelector('.walk-device,.walk-icon')
 if(previous)previous.hidden=true
 aside.classList.add('rc-aside');aside.prepend(root)
 document.addEventListener('visibilitychange',update)
 present()
 return ()=>{active=false;clearTimeout(timer);document.removeEventListener('visibilitychange',update);root.remove();aside.classList.remove('rc-aside');if(previous)previous.hidden=false}
}
