'use strict';

// Seed drawings are 96-unit paths. Hardware variants leave the lower edge
// clear for the vendor's localized title renderer. No font or network required.
const fs = require('node:fs');
const path = require('node:path');
const { icons } = require('./actions.cjs');
const { Resvg } = require(require.resolve('@resvg/resvg-js', {
  paths: [path.resolve(__dirname, '../../star-big-title-0.3.0'), __dirname]
}));

const { artwork } = require('./icon-shapes.cjs');
function svg(width, height, body, viewBox = '0 0 96 96') {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="' + viewBox + '">' + body + '</svg>\n';
}
function draw(document) {
  const font = { loadSystemFonts:document.includes('<text') };
  return new Resvg(document,{font}).render().asPng();
}
function writeIcons() {
  const dir = path.join(__dirname,'icons');
  fs.mkdirSync(dir, {recursive:true});
  for (const name of icons) {
    const file = svg(144,144,artwork(name));
    fs.writeFileSync(path.join(dir,name+'.svg'),file);
    fs.writeFileSync(path.join(dir,name+'.png'),draw(file));
  }
}
function hardware(name, ink, active, disabled) {
  const stroke = disabled ? '#456370' : active ? '#071923' : ink;
  const bg = disabled ? '#07131a' : active ? ink : '#0b202d';
  return svg(144, 144, '<rect x="0" y="0" width="96" height="96" rx="8" fill="'+bg+'"/>' +
    '<path fill="none" stroke="'+stroke+'" stroke-width="1.7" opacity=".65" d="M7 19V11L11 7H23M73 7H85L89 11V19"/>' +
    '<g transform="translate(12 1) scale(.75)">' + artwork(name,stroke) + '</g>' +
    (active?'<rect x="0" y="71" width="96" height="25" fill="#071923"/>':''));
}
function catalog() {
  let body='<rect width="100%" height="100%" fill="#071421"/>';
  icons.forEach((id,i) => {
    const x=18+(i%12)*142, y=18+Math.floor(i/12)*158;
    const col = ['#77edd3','#9be7ff','#f9c66f'][Math.floor(i/12)%3];
    body += '<g transform="translate('+x+' '+y+')"><rect width="132" height="146" rx="12" fill="#0c2635"/>' +
       '<path stroke="'+col+'" stroke-width="2" fill="none" d="M14 26V16L18 12H32M100 12H114L118 16V26"/>' +
       '<g transform="translate(18 15)">'+artwork(id,col)+'</g><text fill="#e0effa" text-anchor="middle" x="66" y="129" font-size="11" font-family="Consolas, monospace">'+id+'</text></g>';
  });
  const width=12*142+24,height=Math.ceil(icons.length/12)*158+24;
  return svg(width,height,body,'0 0 '+width+' '+height);
}
if (require.main === module) {
  writeIcons();
  fs.mkdirSync(path.join(__dirname,'dist'), {recursive:true});
  fs.writeFileSync(path.join(__dirname,'dist','line-icons.png'), draw(catalog()));
  console.log('Wrote',icons.length,'pairs');
}
module.exports = { svg, draw, artwork, hardware, catalog, writeIcons };
