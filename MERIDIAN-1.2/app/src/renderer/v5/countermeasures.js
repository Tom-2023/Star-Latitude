'use strict';
// One tap requests one action. A named SDK action, a live warning and local
// permission are all mandatory. Never substitute "panic", a hold or a macro.
const StarCountermeasures=(()=>{
 const types={decoy:'DECOY',noise:'NOISE'};
 const actions={decoy:'v_weapon_countermeasure_decoy_launch',noise:'v_weapon_countermeasure_noise_launch'};
 const threat=m=>/^(MINOR|MAJOR)_(ON|FLASHING)$/.test(m?.context?.lamps?.misl||'');
 function remaining(m,key){
  if(!Object.hasOwn(types,key))return null;
  const pods=m?.weapons?.countermeasures;
  const banks=Array.isArray(pods)?pods.filter(b=>String(b?.type||'').replace(/^COUNTERMEASURE_TYPE_/,'')===types[key]):[];
  if(!banks.length||banks.some(b=>!Number.isSafeInteger(b.amount)||b.amount<0))return null;
  return banks.reduce((n,p)=>n+p.amount,0)
 }
 function eligible(m){
  const x=m?.context;
  return !!(m?.flags?.hasVehicle&&!m.flags.onFoot&&x?.role==='PILOT'&&x.game==='IN_GAME'&&x.menuOpen===false&&
    m.quantum?.state!=='TRAVELING'&&(!Number.isFinite(m.defense?.hull)||m.defense.hull>10)&&threat(m))
 }
 function allowed(m,index){
  if(!eligible(m))return {};
  const out={};
  for(const [k,v] of Object.entries(actions))if(index?.has(v)&&remaining(m,k)>0)out[k]=v;
  return out
 }
 function mount(banner){
  const box=document.createElement('div');box.className='sl-counter-controls';box.hidden=true;
  const zh=(a,b)=>window.StarDisplay?.en?b:a;
  const buttons=new Map();
  const write=(elem,value)=>{if(elem.textContent!==value)elem.textContent=value};
  let live=null,seq=0,waiting=false,heldUntil=0,id='',feedback=null;
  const can=(m,k)=>!m?.control?.locked&&!!m?.control?.token&&m?.control?.keys?.includes(k)&&remaining(m,k)>0;
  function paint(m){
   for(const [k,ui] of buttons){
    const count=remaining(m,k);
    const hint=feedback?.key===k&&performance.now()<feedback.until;
    const label=k==='decoy'?zh('热诱弹','DECOY'):zh('噪声场','NOISE');
    const enabled=can(m,k);
    write(ui.b,hint?feedback.text:label);
    write(ui.n,count==null?'—':String(count));
    const reason=enabled?'':m?.control?.locked?zh('请在电脑端授权触控','Enable phone control on PC'):
     count===0?zh('已用尽','Empty'):zh('未收到可用指令或余量','Action or quantity unavailable');
    const title=label+' '+(count??'—')+(reason?' · '+reason:'');
    if(ui.btn.title!==title){ui.btn.title=title;ui.btn.setAttribute('aria-label',title)}
    const disabled=!enabled||waiting||performance.now()<heldUntil;
    if(ui.btn.disabled!==disabled)ui.btn.disabled=disabled;
    const state=hint?feedback.state:enabled?'live':'disabled';
    if(ui.btn.dataset.state!==state)ui.btn.dataset.state=state
   }
  }
  for(const k of Object.keys(types)){
   const btn=document.createElement('button'),b=document.createElement('b'),n=document.createElement('strong');
   btn.type='button';btn.dataset.counter=k;
   const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
   icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');
   const path=document.createElementNS(icon.namespaceURI,'path');
   path.setAttribute('d',k==='decoy'?'M5 19 9 9m3 10 2-7m5 7v-6M10 3v4M8 5h4m2.7 2v3m-1.5-1.5h3m3.5.5v2m-1-1h2':'M11 6v12M8 9a4 4 0 0 0 0 6M15 8a5 5 0 0 1 0 8M5 5a10 10 0 0 0 0 14M18 4a11 11 0 0 1 0 16');
   icon.append(path);btn.append(icon,b,n);box.append(btn);buttons.set(k,{btn,b,n});
   let latch;
   btn.onpointerdown=()=>{latch={seq,stamp:live?.control?.token}};
   btn.onpointercancel=()=>{latch=null};
   btn.onclick=async e=>{
    e.stopPropagation();
    const press=e.detail?latch:{seq,stamp:live?.control?.token};latch=null;
    if(!press?.stamp||press.seq!==seq||waiting||performance.now()<heldUntil||!can(live,k)||document.hidden||!window.monitor?.press)return;
    const before=remaining(live,k);
    waiting=true;heldUntil=performance.now()+425;
    feedback={key:k,until:performance.now()+1850,text:zh('发送中','WAIT'),state:'wait'};paint(live);
    let code;
    try{code=await window.monitor.press(k,press.stamp)}catch{}
    if(seq!==press.seq)return;
    waiting=false;
    feedback={key:k,until:performance.now()+950,before,state:code==='OK'?'sent':'failed',
     text:code==='OK'?zh('已请求','SENT'):code==='RATE_LIMITED'?zh('稍候','BUSY'):zh('未发送','FAILED')};
    paint(live)
   }
  }
  let lastPanel=null,motions=[]
  function reflow(next){
   if(next===lastPanel)return null
   const old=lastPanel,target=next||old;lastPanel=next
   for(const motion of motions)motion.cancel()
   motions=[]
   if(!target?.offsetWidth||banner.dataset.steady==='true'||matchMedia('(prefers-reduced-motion: reduce)').matches)return null
   const items=[...target.querySelectorAll('.battle-low>span,.shield-scan')]
   const ammo=Array.from(target.querySelectorAll('.battle-ammo>div'))
   const counts=Array.from(target.querySelectorAll('.battle-ammo b'))
   const origin=(next?counts:[...box.querySelectorAll('strong')]).map(e=>e.getBoundingClientRect())
   const before=items.map(e=>e.getBoundingClientRect())
   return ()=>{
    if(!target.offsetWidth)return
    const k=target.closest('.cockpit').dataset.maker,
      sharp=['drak','cnou','argo','aegs','anvl'].includes(k),
      ms=k==='orig'?492:sharp?350:414
    const ease='cubic-bezier(.16,.72,.24,1)'
    const run=(e,keys,duration,delay=0)=>{
      if(e&&e.animate)motions.push(e.animate(keys,{id:'sl-ammo-transition',duration,delay,fill:'backwards',easing:ease}))
    }
    const after=items.map(e=>e.getBoundingClientRect())
    items.forEach((e,i)=>{
     const r=after[i],p=before[i]
     if(!p.height||!r.height)return
     const dy=p.top-r.top,dx=p.left-r.left,s=i===items.length-1?Math.max(.87,Math.min(1.13,p.height/r.height)):1
     if(Math.abs(dx)+Math.abs(dy)+Math.abs(s-1)>.03)
      run(e,{transform:['translate('+dx+'px,'+dy+'px) scale('+s+')','none']},ms+60,i*11)
     else run(e,{opacity:[1,.82,1]},ms+105,i*38)
    })
    // Carry the last known quantity with the control face in both directions.
    // No ghost buttons, focus changes or delayed authorisation revocation on exit.
    function carry(e,i){
     const r=e?.getBoundingClientRect(),p=origin[i]
     if(r?.width&&p?.width)run(e,{transform:['translate('+(p.right-r.right)+'px,'+(p.top-r.top)+'px)','none']},ms+38,i*34)
    }
    const service=target.closest('.cockpit').querySelector('.repair')
    if(service)Array.from(service.children).filter(e=>e.offsetWidth).forEach((el,i)=>{
     if(!el.classList.contains('port-actions'))run(el,{opacity:[1,.85,1]},ms+70,41+i*16)
    })
    if(next){
     Array.from(box.children).forEach((button,i)=>{
      const delay=58+i*(sharp?49:66)
      // Only the paint layer animates. Pointer geometry is always the real button.
      run(button,[{opacity:.07},{opacity:.88,offset:.67},{opacity:1}],ms+98,delay)
      run(button.querySelector('svg'),{opacity:[.16,1],transform:[sharp?'translateX(-.53em)':'scale(.58)','none']},ms*.87,delay+12)
      run(button.querySelector('b'),{opacity:[0,1],transform:['translateY(.38em)','none']},ms*.78,delay+32)
      carry(button.querySelector('strong'),i)
     })
    }else{
     ammo.forEach((e,i)=>{
      const tint='color-mix(in srgb,var(--accent) '+(i?16:36)+'%,transparent)'
      run(e,{backgroundColor:[tint,'transparent'],opacity:[.62,1]},ms+63,i*46)
      run(e.querySelector('span'),{opacity:[.18,1],transform:['translateX(1.6em)','none']},ms,i*46)
      carry(counts[i],i)
     })
    }
   }
  }
  banner.append(box);
  return m=>{
   const current=m?.ship?.name||m?.ship?.nameEn||'';
   const simple=document.documentElement?.dataset?.instruments==='simple';
   const show=!simple&&window.latitudeUnit==='phone'&&!window.mobileMode?.demo&&!banner.hidden&&eligible(m);
   const panel=!simple&&!banner.hidden&&document.querySelector('.cockpit[data-page="combat"]:not([hidden]) .battle-data:not([hidden])');
   const top=panel&&panel.closest('.cockpit')?.inert===false&&panel.querySelector('.battle-top');
   const parent=top||document.body, holder=top?panel:banner;
   const finish=reflow(show&&top?panel:null);
   if(banner.parentElement!==parent)parent.append(banner);
   if(box.parentElement!==holder)holder.append(box);
   if(!show||id!==current){
    if(live){seq++;live=null;waiting=false;heldUntil=0;feedback=null}
    if(!show){box.hidden=true;finish?.();return}
   }
   box.hidden=false;live=m;id=current;
   if(feedback?.state==='sent'&&feedback.before>remaining(m,feedback.key)&&remaining(m,feedback.key)!=null){
    feedback.state='changed';feedback.text=zh('余量↓','USED')
   }
   paint(m);finish?.()
  }
 }
 return {allowed,remaining,eligible,threat,mount}
})();
if(typeof module!=='undefined')module.exports=StarCountermeasures;
