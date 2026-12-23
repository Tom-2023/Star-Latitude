// Editable local-only fields. Open Issue uses a separately constructed public summary.
export function deviceFields($,api,z){
 const root=$('device-fields'),tabs=$('device-sources'),read=$('device-read'),out=$('device-msg'),box=$('include-hardware')
 let target='pc',generation=0,pending=false,values={},touched=new Set(),rev=0,candidates=['pc',0,1]
 const entries=()=>target==='pc'?[
  ['pcModel','整机型号 / 主板','PC model or board'],['pcOS','系统与版本','Operating system'],
  ['pcCPU','处理器','CPU'],['pcGPU','显卡','GPU'],['pcDriver','显卡驱动','Graphics driver'],
  ['ramTotal','总内存','Installed RAM'],['ramUsed','已用内存','Memory in use'],
  ['appRam','星纬进程占用','App working set'],['cpuLoad','CPU 总占用','CPU load']
 ]:[['m'+target+'Model','品牌与型号','Make and model'],['m'+target+'OS','系统与版本','Operating system'],['m'+target+'Chip','手机芯片','Chipset']]
 function cancel(){
  generation++
  if(pending&&target!=='pc')void api.cancelDevice?.()
  pending=false;read.disabled=false
 }
 function show(){
  root.replaceChildren();tabs.replaceChildren()
  for(const item of candidates){
   const b=document.createElement('button')
   b.type='button';b.textContent=item==='pc'?z('电脑','Computer'):z('设备 0','Device 0')+(item+1)
   b.setAttribute('aria-pressed',String(item===target));b.dataset.which=String(item)
   b.onclick=()=>{if(item===target)return;cancel();target=item;show()}
   tabs.append(b)
  }
  read.textContent=target==='pc'?z('读取电脑配置','Read PC details'):z('向设备请求','Ask device')
  for(const [key,cn,en] of entries()){
   const tag=document.createElement('label'),name=document.createElement('span'),input=document.createElement('input')
   name.textContent=z(cn,en);input.type='text';input.autocomplete='off';input.spellcheck=false
   input.maxLength=key==='pcGPU'||key==='pcDriver'?384:128;input.value=values[key]||''
   input.id='hw-'+key;input.placeholder=z('可选填','Optional')
   input.oninput=()=>{values[key]=input.value;touched.add(key);box.checked=true;rev++}
   tag.append(name,input);root.append(tag)
  }
  out.textContent=target==='pc'?z('可逐项修改。占用为读取时的快照。','Edit any field. Usage is a snapshot.'):z('手机或平板同意后读取。iOS 具体机型、芯片和版本请手填。','Allow once on the paired device. Enter exact iOS model, version and chip manually.')
 }
 read.onclick=async()=>{
  if(pending)return
  pending=true;read.disabled=true
  const g=++generation
  out.textContent=target==='pc'?z('正在本机读取…','Reading locally…'):z('请在对应手机或平板上确认…','Check the corresponding device…')
  const data=await api.readDevice(target).catch(()=>null)
  if(g!==generation)return
  pending=false;read.disabled=false
  let received=0
  for(const [key] of entries()){
   if(!data?.[key]||touched.has(key))continue
   const input=$('hw-'+key)
   values[key]=input.value=String(data[key]).slice(0,input.maxLength)
   received++
  }
  if(received){box.checked=true;rev++}
  out.textContent=received?z('已读取 '+received+' 项。请核对并补填空项，手填内容已保留。','Read '+received+' fields. Review and fill gaps. Manual entries kept.'):z('未取得新资料，可直接手填。','No new details available. You may enter them manually.')
 }
 box.onchange=()=>{rev++;if(!box.checked)cancel()}
 $('device-clear').onclick=()=>{cancel();for(const [key] of entries()){delete values[key];touched.delete(key)}rev++;if(!Object.values(values).some(Boolean))box.checked=false;show()}
 function reset(){
  cancel();target='pc';values={};touched.clear();box.checked=false;rev=0
  $('device-options').open=false;show()
 }
 return {reset,revision:()=>rev,waiting:()=>pending,read:()=>box.checked?{...values}:{}}
}
