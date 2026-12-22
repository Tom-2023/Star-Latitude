'use strict';
// The main process owns a single official subscription. No authentication
// material, raw frames or RPC handles are sent to a renderer or a phone.
function flightSession(){
 let phase='waiting_auth',listener=null,revision,contract;
 function clear(){revision=undefined;contract=undefined}
 function status(kind){
   if(kind!=='connected')clear()
   if(kind===phase)return
   phase=kind
   if(listener){
    if(kind!=='connected')listener.transport=null
    listener.options.onStatus({kind})
   }
 }
 function attach(options){
   if(listener)throw Error('Duplicate instrument session')
   const slot={options,transport:null}
   listener=slot
   const link={
    get stream(){return slot.transport?.stream},
    get client(){return slot.transport?.client},
    get actionMetadata(){return slot.transport?.actionMetadata},
    get stopped(){return listener!==slot},
    close(){slot.transport=null;if(listener===slot)listener=null}
   }
   options.onStatus({kind:phase})
   return link
 }
 function publish(raw,transport){
   const actor=raw.actor?.state,tc=actor?.trackedContract
   if(tc){
    if(tc.revision!==revision)contract=undefined
    revision=tc.revision
    if(tc.details)contract=tc.details
   }else clear()
   status('connected')
   if(!listener)return
   listener.transport=transport
   if(tc&&contract)actor._contract=contract
   listener.options.onData(raw)
 }
 function tracked(){
  if(!contract)return null
  return {title:contract.title||'',objective:contract.currentObjective?.text||''}
 }
 return {attach,publish,status,tracked}
}
module.exports={flightSession}