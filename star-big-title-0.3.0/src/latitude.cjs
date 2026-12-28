'use strict';
const fs=require('node:fs'),path=require('node:path');
const layoutKeys=['titleWidth','detailScale','titleX','titleY'];
const style=require('./style-options.cjs'),bounds=require('./title-options.cjs');
const audio=require('./alert-policy.cjs');
const normalizeWelcome=value=>{
 const clean=(t,n)=>Array.from(String(typeof t==='string'?t:'').normalize('NFC').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,n).join('');
 const lines=Array.isArray(value?.lines)?[...new Set(value.lines.slice(0,8).map(x=>clean(x,40)).filter(Boolean))]:[];
 return {mode:['seat','custom'].includes(value?.mode)?value.mode:'off',nickname:clean(value?.nickname,18),lines}
};
// The controls persist numbers, never raw CSS, arbitrary selectors or HTML.
// Normalize old or damaged profiles on load, reject invalid user edits whole.
const tuneScreens=['home','phone','desktop']
const tuneBounds={text:[0,100],back:[-40,40],tint:[-100,100]}
function normalizeTuning(input,strict=false){
 const shape=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&
  Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k))
 if(strict&&!shape(input,tuneScreens))return null
 const result={}
 for(const unit of tuneScreens){
  const row=input?.[unit],out=result[unit]={}
  if(strict&&!shape(row,Object.keys(tuneBounds)))return null
  for(const [name,[min,max]] of Object.entries(tuneBounds)){
   const n=row?.[name],ok=Number.isInteger(n)&&n>=min&&n<=max
   if(strict&&!ok)return null
   out[name]=ok?n:0
  }
 }
 return result
}
const links=Object.freeze(require('./links.json'));
function settings(dir,locale,prefs){
 const file=path.join(dir,'latitude.json'),sys=/^zh\b/i.test(locale)?'zh':'en';
 const lang=v=>['system','zh','en'].includes(v);
 const page=v=>['auto','cruise','quantum','combat','map','cargo','mining','salvage'].includes(v);
 const timing=n=>Number.isInteger(n)&&(n===0||n===-1||(n>=3&&n<=30));
 const valid=k=>Object.hasOwn(style,k);
 const layoutOk=(l,kind)=>l&&layoutKeys.every(k=>{const n=l[k],b=bounds[k];return Number.isInteger(n)&&n>=b.min&&n<=(kind==='engineering'?b.engineeringMax??b.max:b.max)&&(n-b.min)%b.step===0});
 const dWidth=n=>Number.isInteger(n)&&n>=bounds.titleWidth.min&&n<=bounds.titleWidth.engineeringMax;
 const layout=l=>Object.fromEntries(layoutKeys.map(k=>[k,l[k]]));
 const defaults=k=>({titleWidth:85,detailScale:100,...style[k]});
 // Detect upgrades before either settings file can be created by restore().
 let oldProfile=fs.existsSync(path.join(dir,'settings.json'));
 // A previous install can have just one settings file. Never infer a new
 // user from the current style, release number or a pending agreement.
 const pristine=!oldProfile&&!fs.existsSync(file);
 const idleMain=Object.freeze(['cpu','gpu','ram','vram','gpuPower'])
const idleFields=new Set([...idleMain,'gpuTemp','gpuFan','cpuTemp','cpuPower'])
function standbyPrefs(s={}){
 const a=Array.isArray(s.idleStatsFields)?[...new Set(s.idleStatsFields.slice(0,9).filter(k=>idleFields.has(k)))]:[]
 return {
  idleStats:s.idleStats===true,
  idleStatsLayout:['tiles','rings'].includes(s.idleStatsLayout)?s.idleStatsLayout:'strip',
  idleStatsPreset:['custom','all'].includes(s.idleStatsPreset)?s.idleStatsPreset:'main',
  idleStatsFields:a.length?a:[...idleMain]
 }
}
 let cfg={...standbyPrefs(),media060:true,arrivalAuto:true,systemAuto:true,arrivalMuted:[],lowMemory:false,easonEnabled:true,displayTune:normalizeTuning(),briefingOutput:'computer',captainOutput:'follow',pilotOutput:'follow',easonPlace:'header',audioEnabled:true,briefingVoice:true,originBoot:'classic',pilotControls:'classic',tourVoice:true,tourCaptions:true,pilotTour:true,phoneBriefings:false,nyxBriefing:true,missionBriefings:true,idleNews:true,qvTrigger:'contract',captainTour:true,instruments:'plus',greeting:normalizeWelcome(),titlesEnabled:true,entrances:null,alerts:audio.factory(),alertVolume:55,speechVolume:100,language:'system',desktopPage:'auto',phonePage:'auto',boot:-1,pixelShift:true,first:0,custom:{},sides:{engineering:'right'},theme:'orbit',glassTone:'mist'};
 try{
  const s=JSON.parse(fs.readFileSync(file,'utf8'));
  if(s.first===1)oldProfile=true;
  cfg.displayTune=normalizeTuning(s.displayTune)
  cfg.arrivalAuto=s.arrivalAuto!==false
  cfg.systemAuto=s.systemAuto!==false
  if(require('./arrival-watch.cjs').validMuted(s.arrivalMuted))cfg.arrivalMuted=[...new Set(s.arrivalMuted)]
  cfg.titlesEnabled=s.titlesEnabled!==false;
  if(['hero','header','sill'].includes(s.easonPlace))cfg.easonPlace=s.easonPlace;
  cfg.pilotControls=s.pilotControls==='independent'?'independent':'classic';
  cfg.originBoot=s.originBoot==='carry'?'carry':'classic';
  cfg.instruments=s.instruments==='simple'?'simple':'plus';cfg.greeting=normalizeWelcome(s.greeting);
  if(s.entrances==='offer'||s.entrances==='seen')cfg.entrances=s.entrances;
  if(!s.custom&&oldProfile){
   const k=prefs.value.titleStyle,l=layout(prefs.value);
   if(layoutOk(l,k)&&layoutKeys.some(f=>l[f]!==defaults(k)[f]))cfg.custom[k]=l;
  }
  for(const k of ['briefingOutput','captainOutput','pilotOutput'])if(['follow','phone','computer','off'].includes(s[k]))cfg[k]=s[k];
  if(['orbit','glass','briefing'].includes(s.theme))cfg.theme=s.theme;
  if(['mist','graphite','auto','planet','violet'].includes(s.glassTone))cfg.glassTone=s.glassTone;
  Object.assign(cfg,standbyPrefs(s));
  if(typeof s.idleNews==='boolean')cfg.idleNews=s.idleNews;
  if(['arrival','contract','off'].includes(s.qvTrigger))cfg.qvTrigger=s.qvTrigger;
  for(const k of ['lowMemory','easonEnabled','audioEnabled','briefingVoice','tourVoice','tourCaptions','pilotTour', 'phoneBriefings', 'nyxBriefing', 'missionBriefings'])if(typeof s[k]==='boolean')cfg[k]=s[k];
  if(typeof s.captainTour==='boolean')cfg.captainTour=s.captainTour;
  if(page(s.desktopPage))cfg.desktopPage=s.desktopPage;
  if(page(s.phonePage))cfg.phonePage=s.phonePage;
  // Explicit prior choices, including Off and per-device routes, win.
  cfg.alerts=audio.sanitize(s.alerts,audio.factory());
  for(const key of ['alertVolume','speechVolume'])if(Number.isInteger(s[key])&&s[key]>=0&&s[key]<=100)cfg[key]=s[key];
  // A saved route, explicit mute or mobile permission always wins. Defaults
  // apply only where the profile has never supplied the corresponding key.
  if(lang(s.language))cfg.language=s.language;
  if(timing(s.boot))cfg.boot=s.boot;
  cfg.pixelShift=s.pixelShift!==false;
  if(s.first===1)cfg.first=1;
  for(const k of Object.keys(style))if(k!=='original'&&['left','right'].includes(s.sides?.[k]))cfg.sides[k]=s.sides[k];
  for(const k of Object.keys(style))if(layoutOk(s.custom?.[k],k))cfg.custom[k]=layout(s.custom[k])
  if(dWidth(s.dPreviousWidth))cfg.dPreviousWidth=s.dPreviousWidth;
  if(dWidth(s.dAutoWidth)&&!cfg.custom.engineering)cfg.dAutoWidth=s.dAutoWidth;
 }catch{
  const k=prefs.value.titleStyle,l=layout(prefs.value);
  if(layoutOk(l,k)&&layoutKeys.some(f=>l[f]!==defaults(k)[f]))cfg.custom[k]=l;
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
   if(k==='engineering'&&dWidth(cfg.dAutoWidth))next.titleWidth=cfg.dAutoWidth;
   const margin=k==='engineering'?2:7;
   next.titleX=cfg.sides[k]==='right'?100-margin:margin;
  }
  return prefs.patch(next)
 }
 function change(key,value){
  if(key==='idleStats')return typeof value==='boolean'&&save({idleStats:value})
  if(key==='idleStatsLayout')return ['strip','tiles','rings'].includes(value)&&save({idleStatsLayout:value})
  if(key==='idleStatsPreset')return ['main','all','custom'].includes(value)&&save({idleStatsPreset:value})
  if(key==='idleStatsFields')return Array.isArray(value)&&value.length>0&&value.length<=idleFields.size&&
   value.every(k=>idleFields.has(k))&&save({idleStatsFields:[...new Set(value)]})
  if(key==='arrivalMuted')return require('./arrival-watch.cjs').validMuted(value)&&save({arrivalMuted:[...new Set(value)]})
  if(key==='arrivalAuto'||key==='systemAuto')return typeof value==='boolean'&&save({[key]:value})

  const k=prefs.value.titleStyle;
  if(key==='language'||key==='ui'){
   if(!lang(value)||!save({language:value}))return false;
   return prefs.patch({ui:language(),...(language()==='en'?{mode:'en'}:prefs.value.ui==='en'?{mode:'both'}:{})})
  }
  if(key==='instruments')return ['simple','plus'].includes(value)&&save({instruments:value});
  if(key==='easonPlace')return ['hero','header','sill'].includes(value)&&save({easonPlace:value});
  if(['briefingOutput','captainOutput','pilotOutput'].includes(key))return ['follow','phone','computer','off'].includes(value)&&save({[key]:value});
  if(key==='pilotControls')return ['classic','independent'].includes(value)&&save({pilotControls:value});
  if(key==='originBoot')return ['classic','carry'].includes(value)&&save({originBoot:value});
  if(key==='greeting'){
   const greeting=normalizeWelcome(value);
   return ['off','seat','custom'].includes(value?.mode)&&(greeting.mode!=='custom'||greeting.lines.length>0)&&save({greeting})
  }
  if(['lowMemory','easonEnabled','audioEnabled','briefingVoice','idleNews', 'captainTour', 'tourVoice','tourCaptions', 'pilotTour', 'phoneBriefings', 'nyxBriefing', 'missionBriefings'].includes(key))return typeof value==='boolean'&&save({[key]:value});
  if(key==='qvTrigger')return ['arrival','contract','off'].includes(value)&&save({qvTrigger:value});
  if(key==='displayTune'){
   const displayTune=normalizeTuning(value,true)
   return !!displayTune&&(JSON.stringify(displayTune)===JSON.stringify(cfg.displayTune)||save({displayTune}))
  }
  if(key==='glassTone')return ['mist','graphite','auto','planet','violet'].includes(value)&&save({glassTone:value});
  if(key==='theme')return ['orbit','glass','briefing'].includes(value)&&save({theme:value});
  if(key==='titlesEnabled')return typeof value==='boolean'&&save({titlesEnabled:value});
  if(key==='entranceChoice'){
   if(value!=='both'&&value!=='keep'&&value!=='seen')return false;
   if(value==='both'&&!prefs.patch({motionB:'new',motionC:'new'}))return false;
   return cfg.entrances==='seen'||save({entrances:'seen'})
  }
  if(key==='alerts')return !!audio.valid(value)&&save({alerts:audio.sanitize(value)});
  if(key==='alertVolume'||key==='speechVolume')return Number.isInteger(value)&&value>=0&&value<=100&&save({[key]:value});
  if(key==='desktopPage'||key==='phonePage')return page(value)&&save({[key]:value});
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
   // Keep the automatic margin until the user actually moves the card.
   // A size preset recalls just the width, even after moving or switching styles.
   const extra={}
   if(k==='engineering'){
    if(key==='automatic')Object.assign(extra,{dPreviousWidth:null,dAutoWidth:null})
    else if(key==='titleWidth'){
     if(value==='previous'&&dWidth(cfg.dPreviousWidth)){
      value=cfg.dPreviousWidth;extra.dPreviousWidth=null
     }else if(value===bounds.titleWidth.engineeringMax&&prefs.value.titleWidth!==value){
      extra.dPreviousWidth=prefs.value.titleWidth
     }
     if(!dWidth(value))return false
     if(!cfg.custom[k])return save({...extra,dAutoWidth:value})&&prefs.patch({titleWidth:value})
    }else extra.dAutoWidth=null
   }
   const l=key==='automatic'?defaults(k):key==='layout'?value:{...layout(prefs.value),[key]:value};
   if(!layoutOk(l,k))return false;
   const next={...cfg.custom};
   if(key==='automatic')delete next[k];else next[k]=layout(l);
   if(!save({custom:next,...extra}))return false;
   return key==='automatic'?restore(k):prefs.patch(layout(l))
  }
  return prefs.set(key,value)
 }
 function confirm(value){
  if(cfg.first===1)return true;
  const match=language()==='zh'?'本软件完全免费':'This software is free';
  return typeof value==='string'&&value.trim()===match&&save({first:1})
 }
 // The old styles remain the defaults for every existing profile. A preview
 // never touches the active style, language, scale, corner or sound.
 if(!cfg.entrances){
  const seed=oldProfile?'classic':'new';
  const choices={motionB:prefs.value.motionB||seed,motionC:prefs.value.motionC||seed};
  if(pristine)Object.assign(choices,{titleStyle:'cinematic',...defaults('cinematic')});
  if(prefs.patch(choices))cfg.entrances=oldProfile?'offer':'seen';
 }
 const read=()=>({...standbyPrefs(cfg),arrivalMuted:[...cfg.arrivalMuted],arrivalAuto:cfg.arrivalAuto,systemAuto:cfg.systemAuto,lowMemory:cfg.lowMemory,easonEnabled:cfg.easonEnabled,displayTune:normalizeTuning(cfg.displayTune),briefingOutput:cfg.briefingOutput,captainOutput:cfg.captainOutput,pilotOutput:cfg.pilotOutput,easonPlace:cfg.easonPlace,audioEnabled:cfg.audioEnabled,briefingVoice:cfg.briefingVoice,originBoot:cfg.originBoot,pilotControls:cfg.pilotControls,tourVoice:cfg.tourVoice,tourCaptions:cfg.tourCaptions,idleNews:cfg.idleNews,pilotTour:cfg.pilotTour,phoneBriefings:cfg.phoneBriefings,nyxBriefing:cfg.nyxBriefing,missionBriefings:cfg.missionBriefings,qvTrigger:cfg.qvTrigger,captainTour:cfg.captainTour,instruments:cfg.instruments,greeting:normalizeWelcome(cfg.greeting),theme:cfg.theme,glassTone:cfg.glassTone,titlesEnabled:cfg.titlesEnabled,offerEntrances:cfg.entrances==='offer',alerts:{...cfg.alerts},alertVolume:cfg.alertVolume,speechVolume:cfg.speechVolume,language:cfg.language,desktopPage:cfg.desktopPage,phonePage:cfg.phonePage,boot:cfg.boot,pixelShift:cfg.pixelShift,first:cfg.first!==1,custom:Object.keys(cfg.custom),titleSide:prefs.value.titleStyle==='original'?'center':cfg.sides[prefs.value.titleStyle]||'left',hasContact:!!links.report});
 save({});if(language()!==prefs.value.ui)prefs.patch({ui:language(),...(language()==='en'?{mode:'en'}:{})});restore(prefs.value.titleStyle);
 return {read:()=>({...read(),dPreviousWidth:cfg.dPreviousWidth??null}),change,confirm,titlesEnabled:()=>cfg.titlesEnabled};
}
const args={stopRight:['--stop-right'],stopPhone:['--stop-phone'],stopDual:['--stop-dual'],demo:['--desktop-only','--windowed','--demo','--tour'],dual:['--right','--dual','--screen','--live'],right:['--add-right','--right','--screen','--live'],phone:['--add-phone','--live'],configure:['--configure'],demoPair:['--right','--dual','--screen','--demo','--tour']};
function panelArgs(which){
 return typeof which==='string'&&Object.hasOwn(args,which)?args[which].slice():null;
}
function panelEntry(packaged){
 const folder=packaged?path.join(path.dirname(process.execPath),'Instruments','runtime','resources','app'):path.resolve(__dirname,'../../MERIDIAN-1.2/app');
 return path.join(folder,'src','panel-session.cjs');
}
function panelModule(packaged){return require(panelEntry(packaged))}
module.exports={settings,links,panelArgs,panelEntry,panelModule};
