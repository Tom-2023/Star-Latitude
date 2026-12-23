'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const app=process.env.MERIDIAN_TEST_APP||path.resolve(__dirname,'../app');
const {portContext}=require(path.join(app,'src/telemetry/port-context.cjs'));
const {starMap}=require(path.join(app,'src/telemetry/star-map.cjs'));
const {gauges}=require(path.join(app,'src/mobile-model.cjs'));
const station='AsteroidClusterBase_Nyx_Social_Keeger_002';
function frame(id='',system='Nyx'){
 const hierarchy=[{id:system},...id?[{id}]:[]];
 return {flags:{hasVehicle:true,landed:true},ship:{className:'DRAK_Ironclad_Assault'},context:{role:'PILOT',landedKnown:true,game:'IN_GAME',motion:'SEATED'},location:{map:starMap(hierarchy)},quantum:{state:'OFF'},flight:{speedMps:0}};
}
test('Delta lobby to Ironclad Assault hangar: use a last-seen label without changing the map',()=>{
 const ctx=portContext(),first=frame(station),phone=gauges();
 first.flags={hasVehicle:false,onFoot:true};first.context.motion='ON_FOOT';ctx.update(first,100);
 assert.equal(first.location.port.source,'current');assert.equal(first.location.port.stationId,station);
 for(let i=1;i<=45;i++){
  const f=frame();ctx.update(f,i*1000);
  assert.match(f.location.port.name,/Service Station Delta/);assert.equal(f.location.port.source,'recent');
  assert.equal(f.location.map.level,'system');assert.equal(f.location.map.site,'');
  assert.equal(phone(f).location.port.source,'recent')
 }
 const pilot=frame();pilot.flags.landed=false;pilot.flight.speedMps=35;ctx.update(pilot,46000);assert.equal(pilot.location.port.source,'recent');
 const other=frame(station.slice(0,-1)+'1');ctx.update(other,46500);assert.match(other.location.port.name,/Alpha/);
});
test('do not carry station history across travel, location, character or telemetry breaks',()=>{
 for(const mutation of [f=>f.quantum.state='TRAVELING',f=>f.context.game='MENU',f=>f.context.motion='EVA',f=>f.location.map.system='pyro',f=>f.location.map.site='Different settlement',f=>{}]){
  const ctx=portContext();ctx.update(frame(station),100);
  const f=frame();mutation(f);ctx.update(f,mutation.toString()==='f=>{}'?6000:1500);assert.equal(f.location.port,undefined);
  const next=frame();ctx.update(next,6500);assert.equal(next.location.port,undefined)
 }
});

test('Walk cues distinguish public rooms and station exits from a cockpit, a hangar, an elevator or a station name',()=>{
 const {walkingArea}=require(path.join(app,'src/telemetry/flight-model.cjs'))._internals;
 const place=(...hierarchy)=>walkingArea({hierarchy});
 for(const p of [null,station,'Nyx','Orison','Crusader','Elevator','人民服务站 阿尔法','Landing Gear','Engine Room','Bridge','主电梯','地下机房']){
  assert.equal(place(p),undefined,String(p));
 }
 for(const p of ['Hangar_01','Hangar Elevator','Hangar Bay','Landing Pad','机库 02','停机坪']){
  assert.equal(place({id:station},{displayName:p}),'hangar',p);
 }
 for(const p of ['MainLobby','Hangar_Lobby','Main Concourse','Food Court','星球地表','ASOP Terminal','Bunker_lobby','TramPlatform','公共区域_主大厅','行星表面','争夺区','机库大厅']){
  assert.equal(place({id:station},{display_name:p}),'public',p);
 }
 assert.equal(place('Main Hall','Hangar 03'),'hangar');
 assert.equal(place('Hangar 03',{displayName:'Main Hall'}),'public');
 assert.equal(walkingArea({hierarchy:{}}),undefined);
});
