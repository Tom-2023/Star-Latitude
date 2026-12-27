// A signature lives only for the current report view. No account lookup or storage.
export function signatureState(){
 let show=false,draft=''
 const name=()=>show?draft.trim():''
 function field(z,redraw){
  const section=document.createElement('div'),label=document.createElement('label')
  section.className='fl-signature'
  const box=document.createElement('input'),input=document.createElement('input')
  box.type='checkbox';box.checked=show;box.dataset.sign=''
  label.append(box,z('署上游戏昵称','Sign with game name'))
  input.maxLength=32;input.type='text';input.autocomplete='off';input.spellcheck=false;input.hidden=!show
  input.value=draft;input.placeholder=z('输入游戏昵称','Enter game name')
  input.setAttribute('aria-label',input.placeholder)
  input.dataset.pilot=''
  input.oninput=()=>{
   if(input.matches(':invalid'))return
   draft=input.value.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,32).replace(/[\uD800-\uDBFF]$/,'')
   if(input.value!==draft)input.value=draft
   redraw()
  }
  box.onchange=()=>{show=box.checked;input.hidden=!show;if(show)input.focus({preventScroll:true});redraw()}
  section.append(label,input)
  return section
 }
 return {field,name,reset(){draft='';show=false}}
}
