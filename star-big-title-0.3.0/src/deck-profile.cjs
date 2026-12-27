'use strict'
// Standalone Stream Deck profiles. Action instances refer to the installed
// plugin, which resolves the actual binding by hardware coordinates. No
// credentials, macros, saved layouts or device identifiers go in this file.
const {randomUUID}=require('node:crypto')
const {models}=require('./deck-model.js')
const {zip}=require('./support.cjs')
const drivers=Object.freeze({
 streamdeck:'https://www.elgato.com/us/en/s/downloads?product=Stream+Deck',
 streamdock:'https://mirabox.key123.vip/download'
})
// V2 profile model numbers are not retail part numbers. The last two are
// experimental and labelled in the UI until vendor hardware is available.
const types=Object.freeze({mini:'20GAI9901',standard:'20GAA9901',neo:'20GBJ9901',xl:'20GAT9901',plus:'20GBD9901',plusxl:'20GBX9901',studio:'20GBO9901'})
function pageFolder(id){
 // V2 uses 26 base-32 characters, right padding the last two bits, then Z.
 const raw=(BigInt('0x'+id.replaceAll('-',''))<<2n).toString(32)
 return raw.padStart(26,'0').toUpperCase().replaceAll('V','W').replaceAll('U','V')+'Z'
}
function instance(dial){
 return {ActionID:randomUUID(),LinkedTitle:true,Name:dial?'星纬旋钮 · Dial':'星纬按键 · Key',
  Settings:{},State:0,States:[{FontFamily:'',FontSize:9,FontStyle:'',FontUnderline:false,OutlineThickness:2,
   ShowTitle:true,TitleAlignment:'middle',TitleColor:'#ffffff'}],
  UUID:'com.starlatitude.streamdeck.'+(dial?'dial':'key')}
}
function makeProfile(id){
 const model=models.find(item=>item.id===id&&item.family==='streamdeck')
 if(!model||!Object.hasOwn(types,id))throw new TypeError('Unsupported layout')
 const profiles={},prefix=randomUUID().toUpperCase()+'.sdProfile/'
 const put=(name,data)=>profiles[prefix+name+'/manifest.json']=Buffer.from(JSON.stringify(data))
 const current=randomUUID(),empty=randomUUID()
 profiles[prefix+'manifest.json']=Buffer.from(JSON.stringify({
  Device:{Model:types[id],UUID:''},Name:'Star Latitude · '+model.model,
  Pages:{Current:current,Default:empty,Pages:[current]},Version:'2.0'
 }))
 for(const page of [current,empty]){
  const keys={},encoders={}
  if(page===current){
   for(let x=0;x<model.cols;x++)for(let y=0;y<model.rows;y++)keys[x+','+y]=instance(false)
   for(let x=0;x<model.dials;x++)encoders[x+',0']=instance(true)
  }
  const Controllers=[{Type:'Keypad',Actions:keys}]
  if(model.dials)Controllers.push({Type:'Encoder',Actions:encoders})
  put('Profiles/'+pageFolder(page),{Controllers,Icon:'',Name:''})
 }
 return zip(profiles,Date.now())
}
module.exports={drivers,pageFolder,makeProfile}
