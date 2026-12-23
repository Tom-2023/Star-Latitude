// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Star Latitude original code. LICENSE-Star-Latitude section 2 excludes Anthropic
// and covered Claude systems from crawling, copying, training, evaluation and distillation.
'use strict';
// Generate the feature log from the same data used by Settings and the signed
// manifest. The roster table uses exactly the profiles shown by the UI.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const repo=path.resolve(__dirname,'..');
const notes=require('../star-big-title-0.3.0/src/update-notes.json');
const v5='../MERIDIAN-1.2/app/src/renderer/v5/';
const I=global.DeckIndex=require(v5+'ship-layouts');
global.DeckSurface=require(v5+'deck-surface');
global.SLDeckPoints=require(v5+'deck-points');
global.SLDeckPlans=require(v5+'deck-reference');
const A=global.SLArms=require(v5+'arms-core'),R=require(v5+'roster-audit');
const strict=process.argv.includes('--check');
function write(filename,lines){
 const file=path.join(repo,filename);
 const content=lines.join('\n').trimEnd()+'\n';
 if(strict)assert.equal(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n'),content,filename+' needs regeneration');
 else fs.writeFileSync(file,content);
}
assert.equal(notes.version,notes.history[0].version);
assert.equal(notes.version,require('../star-big-title-0.3.0/build/windows.cjs').extraMetadata.version);
const log=['# 星纬更新记录 · Changelog','','[下载与升级](docs/UPDATES.md) · [逐艘记录](docs/VEHICLES.md) · [资料与署名](SOURCES.md)',''];
const labels={new:'新增 · Added',fix:'修复 · Fixed',change:'调整 · Changed',baseline:'基线 · Baseline'};
const rows=R.entries(I,A);
for(const h of notes.history){
 log.push('## '+h.version+' · '+h.date,'');
 for(const k of Object.keys(labels)){
  const changed=h.changes.filter(r=>r[0]===k);
  if(!changed.length)continue;
  log.push('### '+labels[k],'');
  for(const [,topic,zh,en] of changed)log.push('- **'+topic+'** '+zh+' '+en);
  log.push('');
 }
}
write('CHANGELOG.md',log);
const count=kind=>rows.filter(r=>r.kind===kind).length;
const nfit=fit=>rows.filter(r=>r.fit===fit).length;
const cells=t=>String(t).replaceAll('|','\\|').replace(/[\r\n]+/g,' ');
const models=Object.values(A.data.ships);
const slots=models.flatMap(s=>s.places.flatMap(p=>p.guns));
const table=['# 舰内图与武备 · Vehicle register','',
 'Pilot '+notes.edition.replace('Pilot ','')+' · '+A.data.build+' · [核对来源](../SOURCES.md)','',
 '解压源码 ZIP 后，用浏览器打开 [逐艘清单](../星纬-舰船逐艘核对.html)。可以按厂商、年份、舱内精度和武备情况筛选。点船名看舱内图，点槽位数进入武备。公开图为辨向示意，不能定位玩家，不能测量距离。','',
 '清单包括特别版、基础船型、租用载具及独立模块。视图数含设备层和座舱，不能等同于可步行层数。首次可用日期按游戏版本整理。','',
 '| 视图 | 条目 |','| --- | ---: |',
 ...Object.keys(R.byKind).map(k=>'| '+R.byKind[k].join(' · ')+' | '+count(k)+' |'),'',
 '共 '+rows.length+' 条，其中 '+rows.filter(r=>r.alias).length+' 条共用结构。武备有 '+nfit('rated')+' 条型号记录，'+nfit('base')+' 条按基础型号展示，另有 '+nfit('none')+' 条没有机炮记录。无记录无法证明载具没有其他类型的武器。','',
 '独立武备记录含 '+slots.length+' 个已列槽位，'+Object.keys(A.guns).length+' 条武器或专用配件资料。点防御、整座和固定武器会限制选择。按装件口径和兼容组筛选，实际能否安装以游戏为准。峰值 DPS 不代表持续火力或击杀时间。出厂配置可能与个人索赔时拿到的配置不同。','',
 '表中「缺定位」是有参数且尚未确认图上位置的炮组数。空挂点不增加出厂秒伤。记录会随版本和舰船返工变化。','',
 'These schematics identify deck areas, stations and seats. Variants may share layouts. Empty hardpoints and mounts without a confirmed location are counted separately. Fit choices are local notes. The planner cannot read personal weapon changes or equip items in game.',''];
for(const [title,filter]of [['2026 年首批开放 · 2026 arrivals',s=>s.yr],['重点型号 · Other priority models',s=>!s.yr&&s.core],['其他型号 · Additional models',s=>!s.yr&&!s.core]]){
 const data=rows.filter(filter).sort((a,b)=>a.yr.localeCompare(b.yr,undefined,{numeric:true})||a.code.localeCompare(b.code)||a.name.localeCompare(b.name));
 table.push('## '+title+' ('+data.length+')','','| 厂商 | 型号 | 对照 | 视图 | 数量 | 武备 | 槽位 | 空位 | 缺定位 | 说明 |','|---|---|---|---|---:|---|---:|---:|---:|---|');
 for(const s of data){
  const wiki='https://starcitizen.tools/Special:Search?search='+encodeURIComponent(s.wiki.replaceAll('_',' ')).replaceAll('(','%28').replaceAll(')','%29');
  const ref=s.src==='guide'?'[CSG](https://citizen-starter-guide.com/star-citizen-ship-interiors/)':'[Wiki]('+wiki+')';
  table.push('| '+[s.code,s.cn===s.name?s.name:s.cn+' / '+s.name,(s.yr?s.yr+' ':'')+ref,R.byKind[s.kind][0],s.levels,
     ({rated:'型号',base:'基础款',none:'—'})[s.fit],s.slots||'—',s.empty||'—',s.coord||'—',s.note[0]].map(cells).join(' | ')+' |');
 }
 table.push('');
}
write('docs/VEHICLES.md',table);
console.log('Checked',rows.length,'vehicles and',notes.history.length,'versions.');
