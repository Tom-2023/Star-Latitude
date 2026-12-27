'use strict'
// Presentation only. Models are enumerated deliberately, never inferred from
// manufacturer, vehicle size, role, a personal ship name or a gear command.
const parts=Object.freeze({
 wheel:Object.freeze({
  AEGS:'Avenger Avenger_Stalker Avenger_Titan Avenger_Titan_Renegade Avenger_Warlock Redeemer',
  CNOU:'Mustang_Alpha Mustang_Alpha_Vindicator Mustang_Alpha_CitizenCon2018 Mustang_Beta Mustang_Delta Mustang_Gamma Mustang_Omega',
  KRIG:'S65_Stingray S65_Stingray_BALLISTIC',
  ORIG:'300i 315p 325a 350r'
 }),
 foot:Object.freeze({
  AEGS:'Reclaimer Reclaimer_Showdown',
  ANVL:'Arrow',
  ARGO:'RAFT RAFT_Collector_Indust MPUV MPUV_Transport MPUV_1T',
  CRUS:'Starlifter_C2 Starlifter_A2 Starlifter_A2_Collector_Military Starlifter_M2 C2_Hercules A2_Hercules M2_Hercules',
  DRAK:'Ironclad Ironclad_Assault Caterpillar Caterpillar_Pirate Corsair Corsair_Exec_Military Corsair_Exec_StealthIndustrial '+
   'Cutlass_Black Cutlass_Black_BIS2950 Cutlass_Black_Exec_Military Cutlass_Black_Exec_Stealth '+
   'Cutlass_Blue Cutlass_Blue_BIS2950 Cutlass_Red Cutlass_Red_BIS2950 Cutlass_Steel',
  MISC:'Freelancer_DUR',
  ORIG:'400i',
  RSI:'Polaris Polaris_Collector_Military Polaris_Standard '+
   'Constellation_Aquila Constellation_Aquila_GS Constellation_Mk_IV_Aquila '+
   'Constellation_Andromeda Constellation_Andromeda_GS Constellation_Mk_IV_Andromeda '+
   'Constellation_Phoenix Constellation_Phoenix_GS Constellation_Phoenix_Emerald Constellation_Mk_IV_Phoenix '+
   'Constellation_Taurus Constellation_Taurus_GS Constellation_Taurus_GS_Military Constellation_Taurus_Military Constellation_Mk_IV_Taurus'
 })
})
const alias=new Map()
const key=s=>typeof s==='string'&&s.length<=96&&/^[A-Za-z0-9 _-]+$/.test(s)?s.toLowerCase().replace(/[ _-]/g,''):''
for(const [kind,makers] of Object.entries(parts)){
 for(const [maker,list] of Object.entries(makers)){
  for(const name of list.split(' ')){
   alias.set(key(name),kind)
   alias.set(key(maker+'_'+name),kind)
  }
 }
}
function classify(ship){
 const id=typeof ship==='string'?ship:ship?.className||ship?.nameEn
 return alias.get(key(id))||'neutral'
}
module.exports={classify}
