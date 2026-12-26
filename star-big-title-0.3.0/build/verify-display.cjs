'use strict'
// The .NET compiler embeds each image payload separately, not the ICO
// directory. Verify all seven sizes in the actual Windows viewer.
function verifyDisplay(exe,ico){
 const sizes=[16,24,32,48,64,128,256]
 if(!Buffer.isBuffer(exe)||exe.length<64||exe.readUInt16LE()!==0x5a4d)throw Error('Invalid display launcher')
 if(!Buffer.isBuffer(ico)||ico.length<6+sizes.length*16||ico.readUInt32LE()!==0x10000||
    ico.readUInt16LE(4)!==sizes.length)throw Error('Invalid display icon directory')
 const seen=new Set()
 for(let i=0;i<sizes.length;i++){
  const p=6+i*16,w=ico[p]||256,h=ico[p+1]||256
  const length=ico.readUInt32LE(p+8),start=ico.readUInt32LE(p+12)
  if(w!==h||!sizes.includes(w)||seen.has(w)||length<40||start<6+sizes.length*16||start+length>ico.length)
   throw Error('Invalid display icon entry '+i)
  if(!exe.includes(ico.subarray(start,start+length)))throw Error('Missing display icon '+w+' px')
  seen.add(w)
 }
 return seen.size
}
module.exports=verifyDisplay
