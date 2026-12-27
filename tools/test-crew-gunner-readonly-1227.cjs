'use strict'
// Local serializer roundtrip. No subscription, current game or credential.
const {test}=require('node:test'),assert=require('node:assert/strict')
const {createRequire}=require('node:module'),path=require('node:path')
const src=path.resolve(__dirname,'../MERIDIAN-1.2/app/src')
const local=createRequire(path.join(src,'panel-session.cjs'))
const {gauges}=local('./mobile-model.cjs'),crew=local('./renderer/v5/crew-station.js')
const fire=local('./renderer/v5/fire-control.js'),find=fire.lookup(local('./renderer/v5/arms-data.js').guns)
const {withContext}=local('./telemetry/context.cjs'),{buildLiveModel}=local('./telemetry/flight-model.cjs')
const {commandMap}=local('./telemetry/commands.cjs')
const packet=local('@grpc/proto-loader').loadSync('sc/game/telemetry/v1/api.proto',{
 keepCase:false,longs:String,enums:String,defaults:true,oneofs:true,includeDirs:[path.join(src,'telemetry/proto')]
})['sc.game.telemetry.v1.TelemetryStreamResponse']
const rawName='M7A 激光加农炮\\nM7A Cannon'
function sample({seat='Turret Seat',role='CREW',op='INACTIVE',motion='SEATED',weapon=rawName,aboard=true}={}){
 const data={game:{state:'GAME_STATE_IN_GAME',menuOpen:false},
  actor:{state:{crewRole:'ACTOR_CREW_ROLE_'+role,operatorMode:'ACTOR_OPERATOR_MODE_'+op,seatName:seat,locomotion:'ACTOR_LOCOMOTION_STATE_'+motion}},
  vehicle:aboard?{state:{className:'DRAK_Ironclad_Assault',name:'Ironclad Assault',health:0.76,shields:{level:0.67,faces:[0.95,0.06]},
    quantumTravel:{state:'QUANTUM_TRAVEL_STATE_TRAVELING',remainingDistanceM:1789,etaSeconds:13,destination:{displayName:'Nyx I'}}}}:null,
  weapons:weapon?{weapons:[{name:weapon,isPowered:true,readyToFire:true}],settings:{gimbalsLocked:true,useLagPips:true}}:null}
 const raw=packet.deserialize(packet.serialize(data))
 return withContext(buildLiveModel(raw),raw)
}
test('explicit waiting seat shows current M7A, but grants no fire control or command',()=>{
 const project=gauges()
 for(const seat of ['Turret Seat','hardpoint_seat_assault_remote_turret_left']){
  const m=sample({seat}),view=project(m)
  for(const x of [m,view]){
   assert.equal(crew.role(x),'gunner')
   assert.equal(fire.active(x),false)
   assert.equal(find(x.weapons.list[0].name)?.name,'M7A Cannon')
   x.quantum.state='IDLE' // The seat itself must still deny commands.
   assert.deepEqual(commandMap(x,new Set(['v_toggle_landing_system','v_weapon_staggered_fire_on'])),{})
  }
  assert.equal(view.weapons.gimbalsLocked,undefined)
  assert.equal(view.weapons.useLagPips,undefined)
  assert.equal(view.control,undefined)
 }
})
test('same projector clears the weapon on exit, seat ambiguity, missing frames and ship loss',()=>{
 const project=gauges()
 for(const next of [{motion:'ON_FOOT'},{motion:'EVA'},{seat:'Passenger'},{seat:'CoPilot'},{seat:''},{op:'FLIGHT'},{role:'PILOT'},{weapon:null},{aboard:false}]){
  assert.equal(project(sample()).weapons.list[0].name,rawName)
  const projected=project(sample(next))
  assert.equal(projected.weapons.list[0]?.name,undefined)
  assert.ok(!JSON.stringify(projected).includes('M7A'))
 }
})
test('live turret seat preserves current marker, defense and quantum fields and static mount has no invented ship data',()=>{
 const project=gauges()
 for(const role of ['GUNNER','CREW']){
  const p=project(sample({role,op:'TURRET'}))
  assert.ok(fire.active(p));assert.equal(p.weapons.list[0].name,rawName)
  assert.equal(p.weapons.gimbalsLocked,true)
  assert.equal(p.quantum.dest,'Nyx I')
  assert.equal(p.quantum.etaSeconds,13)
  assert.equal(p.quantum.remainingM,1789)
  assert.equal(Math.round(p.defense.shield),67)
  assert.equal(Math.round(p.defense.hull),76)
  assert.deepEqual(p.defense.faces.map(Math.round),[95,6])
 }
 const mount=project(sample({role:'GUNNER',op:'TURRET',aboard:false}))
 assert.equal(mount.quantum.dest,undefined)
 assert.equal(mount.defense.hull,undefined)
 assert.equal(mount.defense.shield,undefined)
})
