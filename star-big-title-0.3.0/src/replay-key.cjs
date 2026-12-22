const { globalShortcut } = require('electron')
const { gameRect } = require('./game-window.cjs')
// Register only when the game has focus. The tray also supports on-foot replay.
function watchReplayKey(repeat,mark=()=>{}) {
  const key='Ctrl+Alt+F8'
  let active=false,busy=false
  function stop(){
    if(active){globalShortcut.unregister(key);mark('replay-hook','lost')}
    active=busy=false
  }
  function check(){
    if(!gameRect())return stop()
    if(active)return
    try{active=globalShortcut.register(key,()=>{if(gameRect())repeat('shortcut')})}catch{active=false}
    if(active||!busy)mark('replay-hook',active?'active':'busy')
    busy=!active
  }
  check()
  const timer=setInterval(check,300)
  return ()=>{clearInterval(timer);stop()}
}
module.exports={watchReplayKey}