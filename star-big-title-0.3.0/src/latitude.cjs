'use strict';
const fs=require('node:fs'),path=require('node:path');
const layoutKeys=['titleWidth','detailScale','titleX','titleY'];
const style=require('./style-options.cjs'),bounds=require('./title-options.cjs');
const audio=require('./alert-policy.cjs');
const links=Object.freeze(require('./links.json'));
function settings(dir,locale,prefs){
 const file=path.join(dir,'latitude.json'),sys=/^zh\b/i.test(locale)?'zh':'en';
 const lang=v=>['system','zh','en'].includes(v);
 const page=v=>['auto','quantum','cruise','combat','map'].includes(v);
 const timing=n=>Number.isInteger(n)&&(n===0||n===-1||(n>=3&&n<=30));
 const valid=k=>Object.hasOwn(style,k);
 const layoutOk=l=>l&&layoutKeys.every(k=>{const n=l[k],b=bounds[k];return Number.isInteger(n)&&n>=b.min&&n<=b.max&&(n-b.min)%b.step===0});
 const layout=l=>Object.fromEntries(layoutKeys.map(k=>[k,l[k]]));
 const defaults=k=>({titleWidth:85,detailScale:100,...style[k]});
 let cfg={alerts:audio.blank(),alertVolume:55,language:'system',desktopPage:'auto',boot:-1,pixelShift:true,first:0,custom:{},sides:{engineering:'right'},theme:'orbit'};
 try{
  const s=JSON.parse(fs.readFileSync(file,'utf8'));
  if(page(s.desktopPage))cfg.desktopPage=s.desktopPage;
  cfg.alerts=audio.sanitize(s.alerts);
  if(Number.isInteger(s.alertVolume)&&s.alertVolume>=0&&s.alertVolume<=100)cfg.alertVolume=s.alertVolume;
  if(lang(s.language))cfg.language=s.language;
  if(timing(s.boot))cfg.boot=s.boot;
  cfg.pixelShift=s.pixelShift!==false;
  if(s.first===1)cfg.first=1;
  for(const k of Object.keys(style))if(k!=='original'&&['left','right'].includes(s.sides?.[k]))cfg.sides[k]=s.sides[k];
  for(const k of Object.keys(style))if(layoutOk(s.custom?.[k]))cfg.custom[k]=layout(s.custom[k])
 }catch{
  const k=prefs.value.titleStyle,l=layout(prefs.value);
  if(layoutOk(l)&&layoutKeys.some(f=>l[f]!==defaults(k)[f]))cfg.custom[k]=l;
  if(fs.existsSync(path.join(dir,'settings.json')))cfg.language=prefs.value.ui
 }
 function save(patch){
   const next={...cfg,...patch};
   try{fs.writeFileSync(file+'.tmp',JSON.stringify(next,null,2)+'\n',{mode:0o600});fs.renameSync(file+'.tmp',file);cfg=next;return true}catch{return false}
 }
 const language=()=>cfg.language==='system'?sys:cfg.language;
 function restore(k){
  const next={titleStyle:k,...(cfg.custom[k]||defaults(k))};
  if(k!=='original'&&!cfg.custom[k]){
   const margin=k==='engineering'?2:7;
   next.titleX=cfg.sides[k]==='right'?100-margin:margin;
  }
  return prefs.patch(next)
 }
 function change(key,value){
  const k=prefs.value.titleStyle;
  if(key==='language'||key==='ui'){
   if(!lang(value)||!save({language:value}))return false;
   return prefs.patch({ui:language(),...(language()==='en'?{mode:'en'}:prefs.value.ui==='en'?{mode:'both'}:{})})
  }
  if(key==='alerts')return !!audio.valid(value)&&save({alerts:audio.sanitize(value)});
  if(key==='alertVolume')return Number.isInteger(value)&&value>=0&&value<=100&&save({alertVolume:value});
  if(key==='desktopPage')return page(value)&&save({desktopPage:value});
  if(key==='pixelShift')return typeof value==='boolean'&&save({pixelShift:value});
  if(key==='boot')return timing(value)&&save({boot:value});
  if(key==='titleStyle')return valid(value)&&restore(value);
  if(key==='titleSide'){
   if(k==='original'||!['left','right'].includes(value))return false;
   const custom={...cfg.custom},sides={...cfg.sides,[k]:value};
   if(custom[k]){
    const gap=Math.min(custom[k].titleX,100-custom[k].titleX,10);
    custom[k]={...custom[k],titleX:value==='right'?100-gap:gap};
   }
   return save({sides,custom})&&restore(k)
  }
  if(key==='layout'||layoutKeys.includes(key)||key==='automatic'){
   const l=key==='automatic'?defaults(k):key==='layout'?value:{...layout(prefs.value),[key]:value};
   if(!layoutOk(l))return false;
   const next={...cfg.custom};
   if(key==='automatic')delete next[k];else next[k]=layout(l);
   if(!save({custom:next}))return false;
   return key==='automatic'?restore(k):prefs.patch(layout(l))
  }
  return prefs.set(key,value)
 }
 function confirm(value){
  if(cfg.first===1)return true;
  const match=language()==='zh'?'本软件完全免费':'This software is free';
  return typeof value==='string'&&value.trim()===match&&save({first:1})
 }
 const read=()=>({alerts:{...cfg.alerts},alertVolume:cfg.alertVolume,language:cfg.language,desktopPage:cfg.desktopPage,boot:cfg.boot,pixelShift:cfg.pixelShift,first:cfg.first!==1,custom:Object.keys(cfg.custom),titleSide:prefs.value.titleStyle==='original'?'center':cfg.sides[prefs.value.titleStyle]||'left',hasContact:!!links.report});
 save({});if(language()!==prefs.value.ui)prefs.patch({ui:language(),...(language()==='en'?{mode:'en'}:{})});restore(prefs.value.titleStyle);
 return {read,change,confirm};
}
const args={stopRight:['--stop-right'],stopPhone:['--stop-phone'],stopDual:['--stop-dual'],demo:['--desktop-only','--windowed','--demo','--tour'],dual:['--right','--dual','--screen','--live'],right:['--add-right','--right','--screen','--live'],phone:['--add-phone','--live'],configure:['--configure'],demoPair:['--right','--dual','--screen','--demo','--tour']};
function panelArgs(which){
 return typeof which==='string'&&Object.hasOwn(args,which)?args[which].slice():null;
}
function panelModule(packaged){
 const folder=packaged?path.join(path.dirname(process.execPath),'Instruments','runtime','resources','app'):path.resolve(__dirname,'../../MERIDIAN-1.2/app');
 return require(path.join(folder,'src','panel-session.cjs'));
}
module.exports={settings,links,panelArgs,panelModule};