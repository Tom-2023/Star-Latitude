'use strict'
const {setup,ready,chromiumPath}=require('./test-tour-media.cjs')
const {chromium}=require('../star-big-title-0.3.0/node_modules/playwright-core')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const V=path.resolve(__dirname,'../MERIDIAN-1.2/app/src/renderer/v5')
const below=process.argv.includes('--underside')
const dest=path.resolve(__dirname,'../out/qa1226/galaxy-review/',below?'r3-underside':'r3')
fs.mkdirSync(dest,{recursive:true})
async function main(){
 const browser=await chromium.launch({headless:true,executablePath:chromiumPath,args:['--mute-audio']})
 try{
  const {page,errors}=await setup(browser)
  let source=fs.readFileSync(path.join(V,'command-tour.js'),'utf8')
  if(below)source=source.replace('guns?50+4*cos(t*.35)','guns?galaxy?-29-8*ease(u):50+4*cos(t*.35)').replace('end?41-8*u','end?galaxy?22+7*u:41-8*u').replace(/scene\.galaxyOrder\?\?=/g,'')
  await page.route(/\/v5\/command-tour\.js$/,r=>r.fulfill({contentType:'application/javascript',body:source.replace('const api=Object.freeze({available','const api=Object.freeze({drawSkin,drawWeapons,moment,available')}))
  await page.reload()
  await ready(page,'galaxy')
  const shots=await page.evaluate(()=>{
   const shots={}
   const {compile,draw,drawSkin,drawWeapons,moment}=CommandTour
   const c=canvas.getContext('2d',{alpha:false})
   const photo=key=>shots[key]=canvas.toDataURL().split(',')[1]
   const view=(cx,cy,s,pitch,angle,title)=>{
    const tilt=pitch*Math.PI/180,az=angle*Math.PI/180,cos=Math.cos,sin=Math.sin
    const P=(x,y,z)=>[cx+s*((x-55)*cos(az)-y*sin(az)),cy+s*((y*cos(az)+(x-55)*sin(az))*sin(tilt)-(z-12.5)*cos(tilt))]
    const C={P,point:p=>P(...p),hull:1,s,dim:1,pitch,guns:0,depth:([x,y,z])=>y*cos(tilt)+z*sin(tilt)}
    c.save();c.translate(0,0)
    const sc=compile('galaxy')
    drawSkin(c,sc,C,6)
    drawWeapons(c,sc,C,moment(sc,6500),6)
    c.font='bold 17px Microsoft YaHei UI';c.fillStyle='#d5eaf0';c.fillText(title,cx-55*s,cy-(pitch===0?16:34)*s)
    c.restore()
   }
   canvas.width=1536;canvas.height=886
   c.fillStyle='#061422';c.fillRect(0,0,canvas.width,canvas.height)
   c.fillStyle='#123043'
   for(let i=0;i<canvas.width;i+=30)c.fillRect(i,0,.5,canvas.height)
   for(let j=0;j<canvas.height;j+=30)c.fillRect(0,j,canvas.width,.5)
   c.fillStyle='#dbf7ff';c.font='bold 24px Microsoft YaHei UI';c.fillText('RSI   /   银河   GALAXY      ·      外观示意',46,42)
   c.font='16px Consolas';c.fillStyle='#89c9dc';c.fillText('110 × 60 × 25 m     /     SCHEMATIC    ·    01',1041,41)
   view(395,300,6,90,0,'01   /   俯视    TOP')
   view(1135,300,6,-90,0,'02   /   仰视    UNDERSIDE')
   view(760,692,11.69,0,0,'03   /   左舷    PORT')
   photo('galaxy-three-views')
   canvas.width=1280;canvas.height=720
   for(const n of [1.9,4.5,7,10.1,14.25,15.7,16.6,25,32.3,36,43.7,48,49.9,50.6,52,55.8,57.6]){
    draw(canvas,scene,n*1000,{logo:icon,live:true})
    photo('chapter-'+n)
   }
   canvas.width=1500;canvas.height=1040
   c.fillStyle='#061422';c.fillRect(0,0,canvas.width,canvas.height)
   c.fillStyle='#123043'
   for(let i=0;i<canvas.width;i+=32)c.fillRect(i,0,.5,canvas.height)
   for(let j=0;j<canvas.height;j+=32)c.fillRect(0,j,canvas.width,.5)
   for(const [i,id] of ['polaris','ironcladassault','galaxy'].entries()){
    const sc=compile(id),h=sc.hull
    const tilt=.54,az=-.26,cs=Math.cos,sn=Math.sin,r=670/h.length,y=186+i*330
    const P=(x,b,z)=>[408+r*((x-h.length*.5)*cs(az)-b*sn(az)),y+r*((b*cs(az)+(x-h.length*.5)*sn(az))*sn(tilt)-(z-h.height*.5)*cs(tilt))]
    const C={P,point:p=>P(...p),hull:1,s:r,dim:1,pitch:31,guns:0,depth:([x,b,z])=>(x*sn(az)+b*cs(az))*cs(tilt)+z*sn(tilt)}
    drawSkin(c,sc,C,6);drawWeapons(c,sc,C,moment(sc,6500),6)
    const Q=(x,b,z)=>[800+x*r,y-r*(z-h.height*.5)]
    const D={P:Q,point:p=>Q(...p),hull:1,s:r,dim:1,pitch:0,guns:0,depth:([_,b])=>b}
    drawSkin(c,compile(id),D,6)
    c.font='bold 19px Microsoft YaHei UI';c.fillStyle='#d5eaf0';c.fillText(h.zh+'   /   '+h.name.toUpperCase(),46,y-139)
    c.font='16px Consolas';c.fillStyle='#89c9dc';c.fillText([h.edge.length+' stations',sc.body.faces.length+' faces',sc.body.edges.length+' seam lines'].join('     /     '),803,y-130)
   }
   photo('mesh-compare')
   return shots
  })
  for(const [key,b]of Object.entries(shots))fs.writeFileSync(path.join(dest,key+'.png'),Buffer.from(b,'base64'))
  assert.deepEqual(errors,[])
  console.log('PASS',Object.keys(shots).length,'angles and stages')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
