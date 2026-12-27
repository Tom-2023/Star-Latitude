'use strict'
// SL_LOCAL_SUITE=contracts node tools/test-live-display.cjs
// The desktop is the real local index page. The phone pairs through loopback.
// No connection to the game. SL_MISSION_INI optionally enables the host's own
// pre-existing Simplified Chinese installation for reference-only testing.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {build,index}=require('../star-big-title-0.3.0/src/contract-reference.cjs')
const source=process.env.SL_MISSION_INI
const data=source?index(build(fs.readFileSync(source,'utf8'),fs.statSync(source).mtimeMs)):null
const base={state:'pool',rows:['\t任务地点位于斯坦顿时',...Array.from({length:9},(_,i)=>'模拟蓝图  '+(i+1)), '测试模块  KEPLER'],credit:true,fields:[['region','尼克斯星系'],['hostile','碎刃帮'],['loadout','打击群']]}
const item=(id,title,objective,extra={})=>{
 const c={id,title,objective,completed:2,total:5,giver:'互安防务',endsAt:Date.now()+2628000}
 c.reference=data?data(c):base
 return {...c,...extra}
}
module.exports=async args=>{
 if(process.env.SL_CONTRACT_REPLAY==='1')return require('./check-contract-replay.cjs')(args)
 const {page,phone,host,flight,walk,set,wait,tap,visible,snap,pin}=args
 const kind=phone?'phone':'desktop',view=page.viewportSize(),active='.sl-ct-host:visible'
 const copy=()=>page.locator(active).first().innerText()
 const panel=sel=>page.locator(active+' '+sel).first()
 const change=async where=>{
  if(phone)host.send('display-prefs',{phonePage:where,boot:0,language:'zh',phoneBriefings:false})
  else await pin(where)
  await wait(210)
 }
 const frame=async(label,m,dims)=>{
  for(const [width,height] of dims){
   await page.setViewportSize({width,height});await wait(110)
   const issue=await panel('.sl-ct-card').evaluate(box=>{
    const section=box.closest('section'),main=box.parentNode,t=section.getBoundingClientRect()
    const clippings=[...box.querySelectorAll('.sl-ct-item,.sl-ct-title,.sl-ct-act,.sl-ct-summary,.sl-ct-caption,.sl-ct-data,.sl-ct-what')].filter(n=>n.offsetWidth>0&&n.scrollWidth-n.clientWidth>2)
    return [Math.round(Math.min(0,t.left,t.top,innerWidth-t.right,innerHeight-t.bottom)),main.scrollWidth-main.clientWidth,clippings.map(n=>n.className)]
   })
   assert.ok(issue[0]>=-1&&issue[1]<=2&&!issue[2].length,[kind,label,width,height,JSON.stringify(issue)].join(' '))
   if(m&&m.includes(width))await snap('mission-contract-'+kind+'-'+label+'-'+width)
  }
  await page.setViewportSize(view)
 }
 await change('cargo')
 let m=flight()
 m.contract=item('test-qv','需要战术打击群','掩护宁静号  击退来袭炮艇')
 await set(m);await visible('.cargo-job').waitFor();await tap('.cargo-job')
 await visible('.sl-ct-card').waitFor()
 assert.ok((await copy()).includes('当前目标'))
 assert.ok((await copy()).includes('scmdb.net'))
 assert.equal(await panel('.sl-ct-deadline').isVisible(),true)
 assert.equal(await panel('.sl-ct-progress').innerText(),'2 / 5')
 assert.equal(await page.locator(active+' .sl-ct-act').count(),phone?1:2)
 await frame('qv',phone?[926,390,717]:[1366],phone?[[926,428],[390,844],[320,568],[717,721],[920,360]]:[[1366,768],[1920,1080],[640,960],[800,600],[900,900]])
 const first=await panel('.sl-ct-item').innerText()
 await panel('.sl-ct-filter').fill(first)
 await wait(240)
 assert.ok(await page.locator(active+' .sl-ct-item').count()>=1)
 m.contract={...m.contract,objective:'继续掩护宁静号',completed:3}
 await set(m)
 assert.equal(await panel('.sl-ct-filter').inputValue(),first)
 assert.equal(await panel('.sl-ct-progress').innerText(),'3 / 5')
 assert.equal(await panel('.sl-ct-what').innerText(),'继续掩护宁静号')
 await wait(3650)
 assert.equal(await panel('.sl-ct-filter').inputValue(),first)
 m.contract=item('test-new','小批量采购订单：手工开采矿石100 REP[蓝图]','请查看本局合约中的交付地点，核对需要交付的物资和数量。',{giver:'舒宾工业'})
 if(!data)m.contract.reference={state:'related',credit:true,variants:[{where:'',rows:['模拟物件 A']},{where:'尼克斯',rows:['模拟物件 B']}]}
 await set(m)
 assert.ok(await panel('.sl-ct-variants').isVisible())
 assert.ok(!(await copy()).includes('互安防务'))
 await panel('.sl-ct-variants').selectOption({index:1})
 await frame('related',phone?[926]:[1366],[[view.width,view.height]])
 m.contract={...m.contract,id:'test-long',title:'说明'.repeat(70),objective:'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.repeat(5),reference:{state:'marked'},endsAt:Date.now()-1100}
 await set(m)
 assert.equal(await panel('.sl-ct-deadline').innerText(),'已到时')
 assert.ok((await copy()).includes('未找到'))
 await frame('long',null,[[320,568],[398,302],[890,368]])
 m.contract={};await set(m)
 assert.ok((await copy()).includes('先在游戏里追踪'))
 assert.equal(await panel('.sl-ct-filter').count(),0)
 await tap(active+' header button')
 await change('auto')
 const foot=walk('Main Lobby')
 foot.contract=item('test-onyx','约里特卷宗：海伯利安项目','前往玛瑙设施  核对两翼代码',{giver:'霍克罗事务所'})
 await set(foot);await wait(1850)
 await page.evaluate(()=>{if(document.querySelector('.sl-atlas:not([hidden])'))window.ShipAtlas?.close?.()})
 await visible('.ground-nav').waitFor();await tap('.walk-quest')
 assert.ok((await copy()).includes('海伯利安'))
 assert.ok((await copy()).includes('所在地点'))
 assert.equal(await page.locator(active+' .sl-ct-act').count(),phone?1:2)
 await frame('walk',phone?[926,430]:[1366],phone?[[926,428],[430,932]]:[[1366,768]])
 foot.contract={...foot.contract,completed:4,objective:'前往站点 B'}
 await set(foot)
 assert.equal(await panel('.sl-ct-progress').innerText(),'4 / 5')
 await panel('.sl-ct-act').first().click()
 await visible('.sl-field').waitFor()
 assert.equal(await page.locator('.sl-field select[data-pick=area]').inputValue(),'onyx')
 await page.evaluate(()=>FieldAtlas.close())
 console.log('PASS '+kind+' cargo + walking contract, data origin, branch map, expiry, reconnect cache and responsive bounds.')
}
