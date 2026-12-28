'use strict';

const {hardware}=require('./adapter.cjs');

function manifest(family) {
  if (family!=='streamdeck' && family!=='streamdock') throw new TypeError('Vendor');
  const dock=family==='streamdock';
  const uuid=hardware(family);
  const icon=s=>'art/'+s+(dock?'.png':'');
  const actions=['key','dial'].map(kind=>{
    const dial=kind==='dial';
    return {
      UUID:uuid+'.'+kind,
      Name:dial?'星纬旋钮 · Dial':'星纬按键 · Key',
      Icon:icon(kind),
      Tooltip:dial?'旋钮按位置分配，最右旋钮翻页。 Turn the last dial to switch pages.':
        '按键按位置分配，在星纬主程序中编辑。 Edit key positions in Star Latitude.',
      PropertyInspectorPath:'inspector.html',
      Controllers:[dial?(dock?'Knob':'Encoder'):'Keypad'],
      UserTitleEnabled:false,
      SupportedInMultiActions:false,
      States:[{
        Image:icon(kind+'-state'), TitleAlignment:'bottom',
        FontSize:dock?'10':10, TitleColor:'#ffffff', ShowTitle:true
      }],
      ...(dock?{state:0,Settings:{}}:{SupportedInKeyLogicActions:false,DisableAutomaticStates:true}),
      ...(dial&&!dock?{Encoder:{layout:'$A1',Icon:icon('dial-state'),TriggerDescription:{
        Push:'Activate the assigned control',Rotate:'Rotate the assigned control'
      }}}:{})
    };
  });
  return {
    ...(dock?{UUID:uuid}:{$schema:'https://schemas.elgato.com/streamdeck/plugins/manifest.json',UUID:uuid}),
    Name:'星纬 · Star Latitude', Category:'星纬 · Star Latitude',
    Author:'Star Latitude',Description:'每台独立配对和保存预设。支持起落架、护盾状态和自动翻页。 Pair each device for its own presets, gear and shield status and optional auto paging.',
    Version:dock?'1.0.6':'1.0.4.0',SDKVersion:dock?3:2,
    Icon:icon('mark'), CategoryIcon:icon('category'),
    ...(dock?{CodePathWin:'plugin/index.js'}:{CodePath:'plugin/index.js'}),
    Nodejs:{Version:dock?'20':'24'},
    OS:[{Platform:'windows',MinimumVersion:'10'}],
    Software:{MinimumVersion:dock?'3.10.188.226':'7.1'},
    Actions:actions
  };
}
module.exports={manifest};
