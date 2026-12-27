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
// Match the same accelerator inside the settings window. The foreground
// game shortcut stays unregistered in every other desktop application.
function matches(e,combo){
 if(!valid(combo)||e.metaKey||e.repeat||e.isComposing||e.defaultPrevented)return false
 const named={NumpadAdd:'numadd',NumpadSubtract:'numsub',NumpadMultiply:'nummult',NumpadDivide:'numdiv',Equal:'='}
 const code=named[e.code]||(/^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|F[0-9]{1,2})$/.test(e.code)?e.code.replace(/^Key|^Digit/,'').replace(/^Numpad/,'num'):'')
 if(!code)return false
 const label=[e.ctrlKey&&'Ctrl',e.altKey&&'Alt',e.shiftKey&&'Shift',code].filter(Boolean).join('+')
 return combo==='both'?['numadd','Shift+='].includes(label):combo===label
}
module.exports={presets,modifiers,keys,valid,matches}
