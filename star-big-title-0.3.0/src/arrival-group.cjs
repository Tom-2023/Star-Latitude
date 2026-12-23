'use strict'
// Planet and station frames often come together. A child supersedes its parent.
function groupArrival(){
 let pending=null,lastFlight
 return (frame,hit,now)=>{
  const path=frame?.hierarchy||[]
  if(!frame||frame.game!=='GAME_STATE_IN_GAME'||frame.menu||frame.availability==='NO_ACTOR')lastFlight=undefined
  else if(frame.quantum==='QUANTUM_TRAVEL_STATE_TRAVELING')lastFlight=now
  if(!path.length||frame.menu||frame.game!=='GAME_STATE_IN_GAME'||frame.quantum==='QUANTUM_TRAVEL_STATE_TRAVELING'||frame.game_events?.some(k=>/_ACTOR_(DEAD|RESPAWN|SPAWN)$/.test(k))){
   pending=null
   return hit
  }
  if(hit){
   pending=null
   if(/^(?:Stanton[1-4]|Pyro[1-6]|Nyx[1-3])$/i.test(hit.id)||/^(?:Crusader|Hurston|ArcCorp|microTech|Monox|Bloom|Terminus)$/i.test(hit.display_name)){
    pending={hit,at:now};return
   }
   return hit
  }
  if(!pending)return
  if(!path.some(p=>p.id===pending.hit.id)||path.at(-1).id!==pending.hit.id){pending=null;return}
  const wait=now>=lastFlight&&now-lastFlight<7000?115:1050
  if(now-pending.at>=wait){const p=pending.hit;pending=null;return p}
 }
}
module.exports={groupArrival}
