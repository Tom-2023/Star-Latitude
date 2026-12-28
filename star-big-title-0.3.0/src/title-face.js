'use strict';
// Shared typography for the in-game overlay, the settings view and the offline review.
const TitleFace=(()=>{
 const base=document.currentScript.src;
 const brands=[
  [/roberts|\brsi\b|罗伯茨/i,'rsi','罗伯茨太空工业','RSI'],[/crusader|十字军/i,'crusader','十字军工业','CRUSADER'],
  [/aegis|圣盾/i,'aegis','圣盾动力','AEGIS'],[/anvil|铁砧/i,'anvil-aerospace','铁砧航天','ANVIL'],[/drake|德雷克/i,'drake','德雷克星际','DRAKE'],
  [/misc|武藏|musashi/i,'misc','武藏工业','MISC'],[/origin|起源/i,'origin','起源跃动','ORIGIN'],[/argo|阿尔戈/i,'argo-astronautics','阿尔戈航天','ARGO'],
  [/mirai|未来/i,'mirai','未来','MIRAI'],[/aopoa/i,'aopoa','奥波阿','AOPOA'],[/banu/i,'banu','巴努','BANU'],
  [/consolidated outland/i,'consolidated-outland','联合外域','CNOU'],[/esperia/i,'esperia','埃斯佩里亚','ESPERIA'],[/gatac/i,'gatac','盖塔克','GATAC'],
  [/greycat/i,'greycat','灰猫工业','GREYCAT'],[/grey.s market/i,'greys-market','格雷市场','GREY’S MARKET'],[/kruger/i,'kruger-intergalactic','克鲁格星际','KRUGER'],
  [/tumbril/i,'tumbril','图姆布里尔','TUMBRIL'],[/hurston/i,'','赫斯顿动力','HURSTON DYNAMICS'],[/arccorp/i,'','弧光集团','ARCCORP'],[/microtech/i,'','微科集团','MICROTECH']
 ];
 const brand=v=>brands.find(([pattern])=>pattern.test(v));
 const el=(tag,cls,text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
 function logo(label){
  const file=brand(label)?.[1];
  if(!file)return null;
  const img=el('img','maker-logo');img.src=new URL('data/logo-'+file+'.svg',base).href;img.alt=label;
  img.addEventListener('error',()=>img.replaceWith(el('span','text-brand',brand(label)?.[3]||label)),{once:true});
  return img;
 }
 function line(zh,en,v,mode,motto){
  const b=brand(v);
  const row=el('div','intel-row');
  const label=el('span','intel-label',mode==='en'?en:mode==='zh'?zh:zh+' / '+en);
  const icon=logo(v);row.append(label);if(icon)row.append(icon);
  row.append(el('strong','intel-name',b?(mode==='en'?b[3]:mode==='zh'?b[2]:b[2]+'  '+b[3]):v));
  if(motto&&mode!=='zh')row.append(el('i','motto',motto));
  return row;
 }
 function renderClock(when){
  const digits=el('b','clock-digits');
  for(const part of when.split(/(:)/g)){
    if(part!==':'){digits.append(part);continue}
    const sep=el('span','time-sep',':');sep.style.animationDelay=-(Date.now()%1000)+'ms';digits.append(sep);
  }
  return digits;
 }
 // The short cut is the same in the overlay and the settings preview.
 // Only compact names can share the route line with the local clock.
 function shortName(data){
  if(data.missionStep)return false;
  const lines=[data.title,data.subtitle].filter(Boolean);
  return lines.length>0&&lines.every(value=>{
    const s=String(value).trim();
    return /[\u3400-\u9fff]/.test(s)?Array.from(s.replace(/\s/g,'')).length<=4:Array.from(s).length<=11;
  });
 }
 function apply(root,data,settings){
  const style=settings.titleStyle,lang=settings.mode||'both';
  const both=(zh,en)=>lang==='zh'?zh:lang==='en'?en:zh+' / '+en;
  root.dataset.style=style;
  const compact=style==='cinematic'&&shortName(data);
  root.toggleAttribute('data-compact-b',compact);
  root.removeAttribute('data-no-badge');
  root.removeAttribute('data-one-line');
  root.style.removeProperty('--b-roster');
  root.dataset.side=style==='original'?'center':style!=='engineering'&&settings.titleSide==='right'?'right':'left';
  root.dataset.bilingual=String(!!data.subtitle);
  root.dataset.timing=settings.titleTiming==='long'?'long':'short';
  root.style.setProperty('--details',String((settings.detailScale??100)/100));
  let meta=root.querySelector('.title-meta');
  if(!meta){
   meta=el('div','title-meta');root.append(meta,el('div','title-stamp'));
  }
  let intel=root.querySelector('.title-intel');
  if(!intel){intel=el('div','title-intel');root.append(intel)}
  const clock=root.querySelector('.title-clock'),stamp=root.querySelector('.title-stamp');
  if(clock.parentElement===meta)root.append(clock);
  meta.replaceChildren();stamp.replaceChildren();intel.replaceChildren();clock.replaceChildren();
  const owner=data.owner||data.faction||'',maker=data.maker||'';
  const area=data.gateStep?data.system||'':'';
  const trail=(data.trail||[]).map(v=>lang==='en'?v.en:v.zh||v.en).filter(Boolean).slice(-3);
  const site=(trail.length?trail:[area,data.body]).filter((x,i,a)=>x&&a.indexOf(x)===i&&x.toUpperCase()!==data.title&&x!==data.subtitle&&(data.gateStep||!(/^(?:nyx|pyro|stanton)(?: system)?$|^(?:尼克斯|派罗|斯坦顿)(?:星系)?$/i.test(x)))).join('  /  ').toUpperCase();
  const pc=data.timeBasis==='deviceLocal';
  const reference=data.timeBasis==='reference'||data.timeLabel?.startsWith('参考');
  const system=data.gateStep==='system',stampTime=system||data.gateStep==='station';
  const eventZh=system?'出闸时刻':'抵达时间',eventEn=system?'JUMP EXIT':'ARRIVAL TIME';
  const universal=['deviceUTC','gameUTC'].includes(data.timeBasis);
  const zone=data.timeBasis==='deviceUTC'?both('本机 UTC','PC UTC'):data.timeBasis==='gameUTC'?both('游戏 UTC','GAME UTC'):'UTC';
  root.dataset.mission=data.missionStep||'';
  if(data.missionStep==='site'&&data.mission){
   const task=data.mission, row=el('div','task-line');
   const title=task.title||both(task.zh,task.en);
   const tag=task.kind==='tracked'?both('当前任务','TRACKED'):task.kind==='related'?both('关联任务','MISSION'):both('任务区域','SITE');
   row.append(el('span','task-label',tag),el('strong','task-copy',title));
   intel.append(row);
   if(task.kind==='tracked'&&task.objective&&task.objective!==title){
    const target=el('div','task-line');target.append(el('span','task-label',both('目标','OBJECTIVE')),el('strong','task-copy',task.objective));intel.append(target);
   }
  }
  root.dataset.gate=data.gateStep||'';
  const timeLabel=stampTime?both(eventZh,eventEn)+' · '+zone:universal?zone:pc?both('本机时间','PC TIME'):data.time?(reference?both('参考时间','REFERENCE TIME'):both('当地时间','LOCAL TIME')):both('当地时间未知','TIME UNAVAILABLE');
  if(style==='engineering'){
   const cn=lang==='en'?'':stampTime?eventZh:pc?'本机时间':universal?(data.timeBasis==='deviceUTC'?'本机 UTC':'游戏 UTC'):(data.time?reference?'参考时间':'当地时间':'时间未知');
   const en=lang==='zh'?'':stampTime?eventEn:pc?'PC TIME':universal?(data.timeBasis==='deviceUTC'?'PC UTC':'GAME UTC'):(data.time?reference?'REFERENCE TIME':'LOCAL TIME':'TIME UNAVAILABLE');
   const caption=el('span','clock-caption',cn||en);
   clock.append(caption,renderClock(data.time||'––:––'));
   if(stampTime) {
    clock.querySelector('.clock-digits').append(el('small','gate-zone',data.timeBasis==='deviceUTC'?(lang==='zh'?'本机 UTC':'PC UTC'):'UTC'));
    const kicker=el('span','gate-kicker',both('跃迁完成','JUMP COMPLETE'));
    if(!system){kicker.style.visibility='hidden';kicker.setAttribute('aria-hidden','true')}
    meta.append(kicker);
   }
   if(lang==='both'&&data.subtitle)clock.append(el('span','clock-gloss',en));
   const target=root.querySelector(data.subtitle?'.location-sub':'.location-main');
   target.dataset.prefix=system?'':lang==='en'?'ARRIVAL  /  ':'抵达';
   root.dataset.locale=lang;
   root.dataset.label=cn||en;
   queueMicrotask(()=>align(root));
   return;
  }
  clock.append(el('span','clock-caption',timeLabel));if(data.time)clock.append(renderClock(data.time));
  if(style==='original')return;
  const icon=(data.missionStep||style==='military')?null:logo(owner)||logo(maker);
  if(icon){
   stamp.append(icon,el('span','stamp-text',logo(owner)?both('属地','LOCAL'):both('本船','VESSEL')));
  }
  meta.append(el('i','title-notch'),el('span','title-channel',style==='military'?both('区域简报','SECTOR BRIEF'):both('抵达','ARRIVAL')),el('span','title-route',site),el('i','title-scale'));
  if(compact){
    root.dataset.locale=lang;
    meta.append(clock);
    root.toggleAttribute('data-no-badge',!icon);
    root.toggleAttribute('data-one-line',!data.subtitle);
  }
  if(style==='military'){
    root.dataset.locale=lang;
    meta.replaceChildren();
    if(site)meta.append(el('span','title-route',site));
    meta.append(clock);

  }
  if(data.missionStep)return;
  const sameBrand=style==='military'&&owner&&maker&&((brand(owner)?.[3]||owner.trim().toLowerCase())===(brand(maker)?.[3]||maker.trim().toLowerCase()));
  if(sameBrand)intel.append(line(data.owner?'属地与本船':'阵营与本船',data.owner?'LOCAL + VESSEL':'FACTION + VESSEL',maker,lang,data.slogan||data.ownerSlogan));
  else if(owner)intel.append(line(data.owner?'属地企业':'当地阵营',data.owner?(style==='military'?'OPERATOR':'TERRITORY'):'FACTION',owner,lang,data.ownerSlogan));
  if(maker&&!sameBrand)intel.append(style==='military'?line('舰船制造商','SHIPBUILDER',maker,lang,data.slogan):line('本船制造','VESSEL',maker,lang,data.slogan));
  const names=(data.brands||[]).map(v=>v.replaceAll('&apos;',"'"));
  if(names.length){
   const sale=el('div','intel-row ship-sales');
   const legacy=data.dealers?.some(d=>/\(4\./.test(d));
   sale.append(el('span','intel-label',legacy?both('往期售船','ARCHIVE'):both('当地售船','SHOWROOM')));
   for(const v of names.slice(0,6)){
    const icon=logo(v);sale.append(icon||el('small','text-brand',v));
   }
   if(names.length>6)sale.append(el('span','more-brands','+'+(names.length-6)));
   const ref=data.dealers?.[0];
   if(ref)sale.append(el('small','market-version',ref.split(' - ')[0]+'  '+(ref.match(/\(([\d.]+)\)/)?.[1]||'')));
   intel.append(sale);
  }
 }
 function align(root){
  if(root.dataset.style!=='engineering'||root.dataset.bilingual!=='true')return;
  const caption=root.querySelector('.clock-caption');
  if(caption)root.style.setProperty('--film-indent',Math.max(0,caption.offsetLeft)+'px');
 }
 // Align visible ink, including side bearings of Chinese fallback glyphs.
 // CSS translate stays independent of the entry keyframes' transform.
 let ruler;
 function alignInk(root){
  if(!ruler)ruler=document.createElement('canvas').getContext('2d');
  if(!ruler)return;
  for(const el of root.querySelectorAll('.location-main,.location-sub,.intel-label,.task-label')){
   const right=root.dataset.side==='right',first=Array.from(el.textContent).at(right?-1:0);if(!first)continue;
   const c=getComputedStyle(el);
   ruler.font=c.fontWeight+' '+c.fontSize+' '+c.fontFamily;
   const ink=ruler.measureText(first);
   const bearing=right?ink.width-ink.actualBoundingBoxRight+(parseFloat(c.letterSpacing)||0):ink.actualBoundingBoxLeft;
   const limit=parseFloat(c.fontSize)*.21;
   el.style.setProperty('--ink-align',(Number.isFinite(bearing)?Math.max(-limit,Math.min(limit,bearing)):0)+'px');
  }
 }
 return {apply,align,alignInk};
})();
