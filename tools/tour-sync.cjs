// Verify the reviewed base hulls against one reviewed release snapshot.
// Only update the named fields. Never recalculate packing, costs, crews or combat stats here.
'use strict'
const fs=require('node:fs'),path=require('node:path')
const app=path.resolve(__dirname,'../MERIDIAN-1.2/app/src')
const src=path.join(app,'renderer/v5')
const {catalog,revision}=require(path.join(src,'command-tour-spec.js'))
const check=!process.argv.includes('--write')
const sources=[
 [path.join(app,'telemetry/ship-catalog.cjs'),'module.exports=',(id,n,length,cargo,list)=>{
   const row=list.find(x=>x.name===n)
   if (!row) throw Error(n)
   row.lengthM=length;row.cargoScu=cargo
 }],
 [path.join(src,'flight-roster.js'),'const FlightRoster=',(id,n,length,cargo,list)=>{
   const row=list.find(x=>x.id===id)
   if(!row)throw Error(n)
   row.length=length;row.capacity=cargo
   for(const variant of list.filter(x=>x.base===id)){
    variant.length=length
    if(variant.capacity!=null)variant.capacity=cargo
   }
 }]
]
let stale=0
for(const [file,marker,edit] of sources){
 const orig=fs.readFileSync(file,'utf8')
 const start=orig.indexOf(marker)
 if(start<0||!orig.startsWith('[',start+marker.length))throw Error('Check generation format in '+path.basename(file))
 const end=orig.indexOf('];',start)
 const list=JSON.parse(orig.slice(start+marker.length,end+1))
 for(const [id,[name,,,,,length,,,cargo]] of Object.entries(catalog))edit(id,name,length,cargo,list)
 const result=orig.slice(0,start+marker.length)+JSON.stringify(list)+orig.slice(end+1)
 if(orig!==result){stale++;console.log((check?'Out of date ':'Refresh ')+path.basename(file));if(!check)fs.writeFileSync(file,result)}
}
const file=path.join(src,'freight-grids.js')
const orig=fs.readFileSync(file,'utf8')
const grids=require(file)
let result=orig
for(const [id,[,,,,,,,,cargo]] of Object.entries(catalog)){
 const row=grids[id]
 const sum=row.rows.reduce((n,[,l,w,h])=>n+l*w*h,0)
 if(sum!==cargo)throw Error('Grid sum differs, inspect sources '+id+' '+sum+'/'+cargo)
 if(row.nominal===cargo)continue
 const prefix=JSON.stringify(id)+':{"ref":'+JSON.stringify(row.ref)+',"nominal":'
 const old=prefix+row.nominal+','
 if(!orig.includes(old))throw Error('Check grid format '+id)
 result=result.replace(old,prefix+cargo+',')
}
if(result!==orig){stale++;console.log((check?'Out of date ':'Refresh ')+path.basename(file));if(!check)fs.writeFileSync(file,result)}
console.log('Review',revision,Object.keys(catalog).length,'base hulls')
if(check&&stale)process.exitCode=1
