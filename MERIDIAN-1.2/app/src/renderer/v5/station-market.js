// Star Latitude · local lookup only. UEX Corp prices and dates are community observations.
'use strict';
window.SLStationMarket=(()=>{
 const types=[['ships','购船','Ships'],['rent','租船','Rental'],['arms','武器','Weapons'],['ammo','弹药','Ammo'],['parts','配件','Parts'],['buy','买货','Buy goods'],['sell','卖货','Sell goods'],['more','其他','Other']];
 // Only explicitly reported exterior elevators. A generic freight terminal is not sufficient.
 const lifts=new Map([
  ...['Seraphim Station','Everus Harbor','Baijini Point','Port Tressler'].map(n=>['stanton/'+n,true]),
  ...['Ruin Station','Checkmate','Orbituary','Stanton Gateway','Nyx Gateway','Gaslight'].map(n=>['pyro/'+n,true]),
  ...['Starlight Service Station','Dudley & Daughters','Patch City','Endgame',"Rod's Fuel 'N Supplies"].map(n=>['pyro/'+n,false])
 ]);
 const has=(s,n)=>typeof SLStationStock!=='undefined'&&Object.hasOwn(SLStationStock.sites,s+'/'+n);
 function mount(root,s,n,{item,button,bilingual:z}){
  if(!has(s,n))return false;
  const key=s+'/'+n,{sites,shops,products}=SLStationStock,stock=sites[key];
  const lift=lifts.get(key);
  const box=item('div',root,'stock-sheet');
  item('small',box,'atlas-fine',z('外部货梯','External lift')+' · '+(lift===undefined?z('未核实','Unknown'):lift?z('有 · 玩家记录','Yes · reported'):z('无 · 玩家记录','No · reported')));
  const fields=item('div',box,'stock-pick'),type=item('select',fields),input=item('input',fields);
  type.setAttribute('aria-label',z('商品类别','Category'));
  for(const [k,cn,en] of types){
   const option=item('option',type,'',z(cn,en)+' ('+(stock[k]?.length||0)+')');
   option.value=k;option.disabled=!stock[k]?.length;
  }
  type.value=types.find(([k])=>stock[k]?.length)[0];
  input.type='search';input.maxLength=68;input.placeholder=z('商品或店名','Item or shop');input.setAttribute('aria-label',input.placeholder);
  const note=item('small',box,'atlas-fine'),list=item('div',box,'stock-items');
  function show(){
   const k=type.value,q=input.value.trim().toLowerCase();
   const data=stock[k].filter(([id,j])=>!q||[...products[id],shops[j]].some(t=>t.toLowerCase().includes(q)));
   list.replaceChildren();
   note.textContent='UEX Corp · '+z('历史报价','Past quotes')+' · aUEC'+(['buy','sell'].includes(k)?' / SCU':'')+' · '+data.length;
   if(!data.length)item('p',list,'',z('没有匹配的记录','No matching reports'));
   let i=0;
   function batch(){
    for(const end=Math.min(i+18,data.length);i<end;i++){
     const [id,j,price,day,qty]=data[i], [en,cn]=products[id],tile=item('div',list,'atlas-quote');
     item('b',tile,'',z(cn,en));item('strong',tile,'',price.toLocaleString('en-US',{maximumFractionDigits:4}));
     item('small',tile,'',[shops[j],day>0?new Date(day*86400000).toISOString().slice(0,10):'',qty>0?z('记录库存','Reported')+' '+qty+' SCU':''].filter(Boolean).join(' · '));
    }
    if(i<data.length){const more=button(list,'nav-row',z('更多记录','More')+' · '+i+' / '+data.length,()=>{more.remove();batch()})}
   }
   batch();
  }
  type.onchange=input.oninput=show;show();return true;
 }
 return {has,mount};
})();
