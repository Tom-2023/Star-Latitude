'use strict';
// Stable build and peer allowlist. Neither a serial number nor a path comes
// from the live ship. Unknown or missing manufacturers use Star Latitude.
const ids=Object.freeze(['default','rsi','drak','orig','aegs','anvl','crus','misc','argo',
 'gama','cnou','mrai','banu','espr','grin','krig','tmbl','xnaa','grey','vncl']);
const aliases=Object.freeze({drake:'drak',origin:'orig',aegis:'aegs',anvil:'anvl',
 crusader:'crus',mirai:'mrai',tumbril:'tmbl',kruger:'krig',krug:'krig',gatac:'gama',
 vanduul:'vncl',xian:'xnaa',espria:'espr',aopo:'xnaa',esperia:'espr',drai:'drak'});
function resolve(value){
 const key=typeof value==='string'?value.toLowerCase():'';
 return ids.includes(key)?key:Object.hasOwn(aliases,key)?aliases[key]:'default';
}
module.exports={ids,resolve};
