'use strict'
const fs=require('fs'),path=require('path'),src=path.resolve(__dirname,'../MERIDIAN-1.2/app/src'),v=path.join(src,'renderer/v5'),get=k=>require(path.join(v,k))
global.DeckIndex=get('ship-layouts')
global.DeckSurface=get('deck-surface')
global.SLDeckPoints=get('deck-points')
global.SLDeckPlans=get('deck-reference')
global.SLArms=get('arms-core')
const fr=get('freight-grids'),spec=get('command-tour-spec'),out=path.resolve(__dirname,'../out/qa1226')

fs.mkdirSync(out,{recursive:true})
// Internal review only. This file is not a runtime template and cannot infer the current seat.
const tourist=new Map([
 ['300i','Luxury Touring'],['85x','Touring'],['600itouring','Luxury Touring'],['890jump','Luxury Touring'],
 ['constellationmkivphoenix','Luxury Touring'],['mpuvpersonnel','Passenger pod'],
 ['400i','用户指定 · Expedition'],['600iexplorer','用户指定 · Expedition']
])
const omit=new Map([
 ['300i','只有主舱与腹部货仓'],['315p','只有主舱与腹部货仓'],['325a','只有主舱与腹部货仓'],['350r','只有主舱与腹部货仓'],
 ['auroramkii','第二项为腹部与尾段'],['constellationmkivphoenix','第一层当前只标一个卧铺，缺独立走道与楼梯依据'],
 ['commandmodule','可分离指挥舱，保守排除单独模块']
])
const cautious=new Map([['constellationmkivandromeda','工程层只有梯道，不当第二主甲板'],['asgard','第二层为上层走道，不报整层人数']])
const all=[]
for(const row of DeckIndex.rows.filter(q=>q.kind==='ship')){
 const base=row.base||row.id,p=DeckIndex.profile(row),plan=p?.decks||[],transit=SLDeckPlans.data[base]?.levels||[],specification=spec.resolve(base)
 const passenger=tourist.get(base)||null
 if(plan.length<2&&!passenger)continue
 const vertical=transit.filter(([title,list])=>list.some(pt=>['lift','stairs','ladder'].includes(pt[0]))).length
 const review=omit.get(base)||cautious.get(base)||''
 const verified=plan.length>=2&&!review&&(specification?.decks.length>=2||vertical>=2)
 const status=plan.length<2?'单层':omit.has(base)?'排除':verified?'本地分层支持':'待核'
 all.push({id:row.id,base,classes:row.classes||[],name:row.name,zh:row.zh,passenger,status,
  details:review||[specification?.decks.length>1?'导览分层':'',vertical?'含升降梯或梯道的层数 '+vertical:''].filter(Boolean).join(' · '),
  layers:plan.map(q=>q.zh)})
}
const b={source:'flight-roster.js, ship-layouts.js, deck-reference.js, command-tour-spec.js',reason:'只判断本地分层支持，不能报告真实可达层数。图页含夹层、货梯、炮位等。客运/旅游判定与多层判定分开。',eligible:all.filter(q=>q.status==='本地分层支持').map(q=>q.id),base:[...new Set(all.filter(q=>q.status==='本地分层支持').map(q=>q.base))],passenger:all.filter(q=>q.passenger).map(q=>q.id),rows:all}
fs.writeFileSync(path.join(out,'tour-broadcast-scope.json'),JSON.stringify(b,null,2)+'\n')
fs.writeFileSync(path.join(out,'tour-broadcast-scope.md'),'# 舰船广播分组核对\n\n'+b.reason+'\n\n| 舰船 | 型号 ID | 遥测 Class | 本地依据 | 旅游与客运 | 状态 |\n|---|---|---|---|---|---|\n'+all.map(q=>[q.zh,q.id,q.classes.join(' / ')||'无独立代码',q.details||'—',q.passenger||'—',q.status].join(' | ')).map(x=>'| '+x+' |').join('\n')+'\n')
console.log({approved:b.eligible.length,base:b.base.length,passengers:b.passenger,pending:all.filter(q=>q.status==='待核').map(q=>q.id),total:all.length})
