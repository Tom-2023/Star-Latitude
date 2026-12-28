'use strict'
// Inert, self-contained HTML for the N4 lab. Generate with n4-lab.cjs --html.
// All images come from the app's own artwork. The page has no bridge to the app.
const {frames,decode}=require('./n4-lab.cjs')
const makers=[['drak','Drake'],['rsi','RSI'],['orig','Origin']]
function simulation(options){
  const f=frames(options)
  const label=(code,value)=>{const hit=decode(code,value)
    return '0x'+code.toString(16).padStart(2,'0').toUpperCase()+
      (hit.slot?' → LCD '+String(hit.slot).padStart(2,'0'):' → DIAL '+(hit.index+1))}
  const data=svg=>'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
  return {keys:f.keys.map(k=>({label:k.label,svg:data(k.svg),info:label(k.code,1)+' · '+k.action})),
    cells:f.cells.map(c=>({label:c.label,svg:data(c.svg),info:label(c.code,0),
      press:label(c.press,1)+' · '+c.onPress,turn:[label(c.left,0),label(c.right,0)],func:c.onTurn}))}
}
function render(){
  const all={}
  for(const [maker] of makers){
    all[maker]=[simulation({maker}),simulation({maker,page:1}),simulation({maker,gear:'off',health:true})]
  }
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<title>星纬 · N4 Pro 离线模拟</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 50% 25%,#172e42,#0a1520 67%,#080f17);color:#ecf7ff;font:15px 'Segoe UI','Microsoft YaHei UI',sans-serif}
main{width:min(840px,94%);margin:auto;padding:34px 0}
header,nav,footer,.dials,.bar,.row,.dial{display:flex;align-items:center;justify-content:space-between;gap:9px}
header,nav,footer{flex-wrap:wrap}small{letter-spacing:.15em;color:#8adce5;font:600 12px Consolas,monospace}
h1{font-size:29px;letter-spacing:.02em;margin:3px 0 6px;font-weight:600}#flag{color:#9ef5e0;border:1px solid #48868168;background:#22545144;border-radius:20px;padding:6px 12px}
nav{margin:15px 0 13px;gap:8px}
button{font:inherit;color:inherit;cursor:pointer;border:0;background:transparent;padding:0}
nav button{padding:7px 13px;color:#b6cad8;white-space:nowrap;border:1px solid #587a9745;border-radius:8px;background:#1c344950}
nav button[aria-pressed=true]{background:#c5e7f5;color:#0c2332}
button:hover,button:focus-visible{outline:2px solid #8bd8ee;outline-offset:2px}button:active{transform:scale(.96)}
#deck{padding:3.8% 5% 2%;border:1px solid #899bab75;border-radius:38px;background:linear-gradient(145deg,#3a4048 0,#151a20 29%,#101115 85%,#252a2f);box-shadow:inset 0 3px 4px #ffffff25,0 24px 42px #010609aa}
#keys{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:clamp(7px,2.3vw,20px);margin:0 2% 3%}
#keys button{border-radius:18%;background:#030407;box-shadow:0 4px 2px #000,0 -2px 1px #4f5257,inset 0 0 5px #000;padding:6%}
button img{display:block;width:100%;height:auto}
#keys img{border-radius:14%}
#strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;border:6px solid #060809;background:#030405;border-radius:14px;overflow:hidden}
#strip button:focus-visible,#strip button:hover{outline-offset:-3px}
.dial{flex:1;justify-content:center;padding:2% 0 0;gap:6%}
.dial button{color:#8aa2b7;font:24px Consolas}
.dial .push{width:min(7.5vw,65px);aspect-ratio:1;position:relative;border-radius:50%;border:3px solid #1c2027;background:linear-gradient(140deg,#626972,#2f333b 46%,#24292e);box-shadow:inset 0 3px 2px #abb2ba30,0 4px 6px #000}
.push:after{content:'';position:absolute;top:3px;height:15%;width:3px;border-radius:2px;background:#bbdfed}
output{display:block;padding:13px 17px;margin:21px 0 11px;background:#102632;border:1px solid #2e495c;border-radius:10px;font-size:15px;min-height:48px;line-height:1.45;color:#b2f1ed}
footer{font-size:13px;line-height:1.7;color:#92abbe}
@media(max-width:550px){main{padding-top:15px}h1{font-size:23px}#flag,nav button{font-size:13px;padding:5px 7px}#deck{padding:5% 3%;border-radius:23px}.bar,.row{gap:5px}.dial{gap:2%}.dial button{font-size:18px}.dials{gap:0}#strip{border-width:3px;gap:2px}output{font-size:12px;padding:10px;overflow-wrap:anywhere}}
</style></head><body><main><header><div><small>STAR LATITUDE / 设备实验室</small><h1>MiraBox N4 Pro</h1></div>
<div id="flag">离线模拟 · 未连接实体</div></header>
<nav aria-label="模拟选项"><div class="bar">@MAKERS@</div><div class="row"><button data-page="0">常用</button><button data-page="1">辅助</button><button data-page="2">收起 · 盾量</button></div></nav>
<section id="deck" aria-label="布局演示"><div id="keys"></div><div id="strip"></div><div class="dials"></div></section>
<output id="log" aria-live="polite">点按键查看位置映射，点小屏识别分区。转动右侧旋钮可切页。</output>
<footer><span>全部数值为模拟数据，不操作设备或游戏。</span><span>10 键　4 旋钮　4 触控区</span></footer></main>
<script>
'use strict'
const screens=@SCREENS@
let maker='drak',page=0
const el=id=>document.getElementById(id),note=s=>{el('log').textContent=s}
function make(area,label,handler,img){
 const b=document.createElement('button')
 b.type='button';b.title=label;b.setAttribute('aria-label',label);b.onclick=handler
 if(img){const i=document.createElement('img');i.src=img;i.alt='';b.append(i)}
 else b.textContent=label
 area.append(b);return b
}
function draw(){
 const {keys,cells}=screens[maker][page]
 for(const b of document.querySelectorAll('[data-page]'))b.setAttribute('aria-pressed',String(Number(b.dataset.page)===page))
 for(const b of document.querySelectorAll('[data-maker]'))b.setAttribute('aria-pressed',String(b.dataset.maker===maker))
 const dials=document.querySelector('.dials')
 for(const area of [el('keys'),el('strip'),dials])area.replaceChildren()
 keys.forEach((k,i)=>make(el('keys'),k.label,()=>note('按键 '+(i+1)+' / '+k.label+'　'+k.info),k.svg))
 cells.forEach((c,i)=>{
  make(el('strip'),c.label,()=>note('触控区 '+(i+1)+'　'+c.info+'　仅查看，不触发旋钮按压'),c.svg)
  const d=document.createElement('div');d.className='dial';dials.append(d)
  function turn(n){
   note((n?'顺时针':'逆时针')+'　'+c.turn[n]+' · '+c.func)
   if(c.func==='page.turn'){page=page===1?0:1;draw();document.querySelectorAll('.dial')[i].children[n?2:0].focus({preventScroll:true})}
  }
  const prev=make(d,'‹',()=>turn(0)),push=make(d,'',()=>note('按下　'+c.press)),next=make(d,'›',()=>turn(1))
  push.className='push'
  ;[prev,push,next].forEach((b,j)=>b.setAttribute('aria-label','旋钮 '+(i+1)+' '+['左转','按下','右转'][j]))
  push.onwheel=e=>{if(e.deltaY){e.preventDefault();turn(e.deltaY>0?1:0)}}
 })
}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>{
 if(b.dataset.maker)maker=b.dataset.maker
 else page=Number(b.dataset.page)
 note('模拟样式　'+b.textContent+'　仅刷新预览');draw()
}
draw()
</script></body></html>`.replace('@MAKERS@',makers.map(([id,name])=>'<button data-maker="'+id+'">'+name+'</button>').join('')).replace('@SCREENS@',JSON.stringify(all).replaceAll('<','\\u003c'))
}
module.exports={render}
