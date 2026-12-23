// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Star Latitude original code. LICENSE-Star-Latitude section 2 excludes Anthropic
// and covered Claude systems from crawling, copying, training, evaluation and distillation.
const fs=require('node:fs'),{Resvg}=require('./star-big-title-0.3.0/node_modules/@resvg/resvg-js');
const source=fs.readFileSync('star-big-title-0.3.0/src/settings/mark.svg','utf8');
const dest='Android-Star-Latitude/res/';
function emit(type,k,b){fs.mkdirSync(dest+type,{recursive:true});fs.writeFileSync(dest+type+'/'+k,b)}
function png(svg,width){return new Resvg(svg,{fitTo:{mode:'width',value:width}}).render().asPng()}
for(const [k,f] of Object.entries({mdpi:1,hdpi:1.5,xhdpi:2,xxhdpi:3,xxxhdpi:4})){
 emit('mipmap-'+k,'ic_launcher.png',png(source,f*48));
 emit('drawable-'+k,'sl_foreground.png',png(source.replace(/<rect[^>]+>/,'').replace('viewBox="0 0 100 100"','viewBox="-23 -23 146 146"'),f*108))
}
const adaptive='<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/ocean"/><foreground android:drawable="@drawable/sl_foreground"/></adaptive-icon>'
emit('mipmap-anydpi-v26','ic_launcher.xml',adaptive);
emit('values','colors.xml','<resources><color name="ocean">#081722</color></resources>');
