'use strict';
// The action is still chosen by the bridge. This is only the closed art index.
const {icons}=require('./actions.cjs');
const feature=id=>({
 'tool.gear':'gear','gear.toggle':'gear','door.open':'door','door.close':'door','tool.door':'door','tool.doortoggle':'door',
 'wings.open':'wings','wings.close':'wings','lock.toggle':'lock','tool.lock':'lock',
 'tool.fcstagger':'stagger','tool.fcgimbal':'gimbal','tool.fclight':'amplify',
 'tool.fclag':'lag','tool.fcline':'lines','tool.fcsingle':'single','tool.fcfade':'fade'
})[id]||id.replace(/^tool\./,'').split('.')[0];
const known=new Set('gear vtol lights lock coupled door wings ready power engine shield weapon gsafe esp assist hud stagger gimbal amplify lag lines single fade scan'.split(' '));
const keys=icons.filter(id=>known.has(feature(id)));
const states=['on','off','pending'];
// Append only the gear-specific rows. The first block retains its old layout.
const gearKeys=keys.filter(id=>feature(id)==='gear');
const kinds=['neutral','wheel','foot'];
const rows=[];
for(const gearKind of kinds)for(const enabled of [true,false])for(const status of states)
 for(const id of (gearKind==='neutral'?keys:gearKeys))rows.push({id,enabled,status,gearKind});
const baseSize=keys.length*states.length*2;
const nativeSize=rows.length
const english=new Map()
for(const [i,r] of rows.slice().entries()){
 if(gearKeys.includes(r.id)){
   english.set(i,rows.length)
   rows.push({...r,lang:'en'})
 }
}
const unknownEnglish=rows.length
for(const enabled of [true,false])for(const id of gearKeys)
 rows.push({id,enabled,status:'unknown',gearKind:'neutral',lang:'en'})
function index(id,enabled,status,style){
 const i=keys.indexOf(id),j=states.indexOf(status);
 if(status==='unknown'&&gearKeys.includes(id)&&style?.lang==='en')return unknownEnglish+(enabled?0:gearKeys.length)+gearKeys.indexOf(id);
 if(i<0||j<0)return -1;
 const row=(enabled?0:states.length)+j;
 const kind=kinds.indexOf(style?.gearKind),gear=gearKeys.indexOf(id);
 const at=gear>=0&&kind>0?baseSize+((kind-1)*states.length*2+row)*gearKeys.length+gear:row*keys.length+i;
 return gear>=0&&style?.lang==='en'?english.get(at):at;
}
module.exports={keys,feature,states,index,rows,baseSize,nativeSize};
