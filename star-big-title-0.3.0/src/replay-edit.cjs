'use strict'
// Source archives expose just info + decoded reads. Filesystem destinations never come from a renderer.
const path=require('node:path'),fs=require('node:fs/promises'),{randomBytes}=require('node:crypto')
const {header,version,sampleMs,maxSize,maxLine}=require('./replay-store.cjs')

function checkedRanges(ranges,length){
 if(!Array.isArray(ranges)||!ranges.length||ranges.length>64)throw Error('select')
 const values=[]
 for(const r of ranges){
  if(!Array.isArray(r)||r.length!==2||!r.every(Number.isSafeInteger)||r[0]<0||r[0]>=r[1]||r[1]>length)throw Error('range')
  values.push([r[0],r[1]])
 }
 values.sort((a,b)=>a[0]-b[0])
 for(let i=1;i<values.length;i++)if(values[i][0]<values[i-1][1])throw Error('overlap')
 return values
}
function blockFor(starts,time){
 let l=0,r=starts.length
 while(l+1<r){const m=(l+r)>>1;if(starts[m]<=time)l=m;else r=m}
 return l
}
function apply(s,row){
 const [,k,n]=row
 if(k==='k'){s.mask=n;s.track=row.slice(3,5);s.data=row.slice(5);s.link=null}
 else if(k==='s')s.link=row.slice(2)
 else if(k==='v')s.track[n]=row[3]
 else if(k==='d'){
  s.mask=n
  for(let j=3;j<row.length;j+=2)s.data[row[j]]=row[j+1]
 }else if(k==='z'){s.mask=0;s.data=[]}
}
// Ranges are half-open. At the in-point restore both views and the most recent valid gauge state.
// Never replay the preceding keypresses or carry an invented transition across the cut.
async function* cut(archive,ranges){
 const {info}=archive
 yield [header,version,info.mode,sampleMs]
 let shift=0
 for(const [a,b]of ranges){
  let block=blockFor(info.starts,a)
  const first=await archive.get(block),snapshot={}
  const pulses=[]
  let j=0
  while(j<first.length&&first[j][0]<=a){
   const row=first[j++]
   apply(snapshot,row)
   if(row[0]===a&&row[1]==='p')pulses.push(row)
  }
  if(snapshot.mask&&snapshot.data.length!==info.keys.length)throw Error('state')
  yield [shift,'k',snapshot.mask,...snapshot.track,...snapshot.data]
  if(snapshot.link)yield [shift,'s',...snapshot.link]
  if(shift)yield [shift,'j']
  for(const pulse of pulses)yield [shift,...pulse.slice(1)]
  for(let i=block;i<info.starts.length&&info.starts[i]<b;i++){
   const rows=i===block?first:await archive.get(i)
   for(let r=i===block?j:0;r<rows.length;r++){
    const row=rows[r]
    if(row[0]>=b||row[1]==='x')break
    yield [row[0]-a+shift,...row.slice(1)]
   }
  }
  shift+=b-a
 }
 yield [shift,'x']
}
async function create(archive,folder,ranges,name,alive){
 const file=path.join(folder,name)
 const output=await fs.open(file,'wx',0o600)
 let completed=false,size=0,buf='',rows=0
 try{
  for await(const row of cut(archive,ranges)){
   if(!alive())throw Error('closed')
   const line=JSON.stringify(row)+'\n',bytes=Buffer.byteLength(line)
   size+=bytes
   if(bytes>maxLine||size>maxSize||++rows>3000000)throw Error('limit')
   buf+=line
   if(buf.length>=32768){await output.writeFile(buf);buf=''}
  }
  if(buf)await output.writeFile(buf)
  await output.sync()
  completed=true
  return size
 }finally{
  await output.close()
  // Unlink only our own failed, exclusively-created output file. Never modify the open archive.
  if(!completed)await fs.unlink(file).catch(()=>{})
 }
}
async function save({archive,folder,ranges,mode,alive=()=>true}){
 const saved=[]
 try{
  if(!['join','split'].includes(mode)||!path.isAbsolute(folder)||!alive())throw Error('invalid')
  const intervals=checkedRanges(ranges,archive.info.length)
  await fs.mkdir(folder,{recursive:true})
  if(!(await fs.lstat(folder)).isDirectory())throw Error('folder')
  const stamp=new Date().toISOString().slice(0,19).replace(/[^\d]/g,'')
  const basename='SL-clip-'+stamp+'-'+randomBytes(4).toString('hex')
  for(const group of mode==='join'?[intervals]:intervals.map(i=>[i])){
   const name=basename+(mode==='join'?'':'-'+String(saved.length+1).padStart(2,'0'))+'.slrec'
   const bytes=await create(archive,folder,group,name,alive)
   saved.push({name,bytes,length:group.reduce((total,[a,b])=>total+b-a,0)})
  }
  return {ok:true,saved}
 }catch(err){
  const reason=err?.message
  return {ok:false,saved,problem:['select','range','overlap','limit','closed'].includes(reason)?reason:'disk'}
 }
}
module.exports={checkedRanges,cut,save}
