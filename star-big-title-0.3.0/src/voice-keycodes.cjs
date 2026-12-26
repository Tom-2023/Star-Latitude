'use strict'
// One accelerator. No arbitrary text is converted to a shortcut, no key hooks.
const presets=['both','numadd','Shift+=']
const modifiers=['Ctrl','Alt','Shift','Ctrl+Alt','Ctrl+Shift','Alt+Shift']
const keys=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', ...Array.from({length:12},(_,i)=>'F'+(i+1)),
 ...Array.from({length:10},(_,i)=>'num'+i),'numadd','numsub','nummult','numdiv']
const reserved=new Set(['Ctrl+Alt+F8','Alt+F4','Ctrl+W','Ctrl+Q','Ctrl+R','Ctrl+Shift+Q','Ctrl+Shift+W','Ctrl+Shift+R'])
function valid(value){
 if(typeof value!=='string'||value.length>22||reserved.has(value))return false
 if(presets.includes(value))return true
 const parts=value.split('+'),key=parts.pop()
 return keys.includes(key)&&modifiers.includes(parts.join('+'))&&!(parts.length===1&&parts[0]==='Shift'&&/^[A-Z0-9]$/.test(key))
}
module.exports={presets,modifiers,keys,valid}
