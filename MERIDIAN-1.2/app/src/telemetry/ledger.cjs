// Star Latitude · Pilot 04b · added for the integrated build, 2026-12-22. See NOTICE.
'use strict';
// In-memory observation window. No name or balance history is persisted.
function ledger(){
 let owner,rows,last,at,start,stamp;
 function reset(){owner=null;rows=[];last=undefined;at=0;start=0;stamp=0}
 reset();
 function sample(raw,model,now){
  const a=raw.actor?.state,b=a?.uecBalance;
  if(!a||model?.context?.game!=='IN_GAME'||b==null||!/^-?\d+$/.test(String(b))){reset();return}
  const name=a.playerName||'';
  if(name!==owner||now<stamp||now-stamp>2400){reset();owner=name;start=now}
  const amount=BigInt(String(b));
  if(last!==undefined&&last!==amount)rows=[[now,String(amount-last),String(amount)],...rows].slice(0,100);
  if(last!==amount)at=now;
  stamp=now;last=amount;
  return {total:String(amount),at,start,rows};
 }
 return {sample,reset};
}
module.exports={ledger};
