'use strict';

// Run from the repository root. All generated files remain under dist/.
// This build never discovers, installs, starts or controls a vendor app.
const path=require('node:path');
const fs=require('node:fs');
const {spawnSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const {manifest}=require('./manifest.cjs');
const {hardware}=require('./adapter.cjs');
const {icons}=require('./actions.cjs');
const {svg,draw,artwork,hardware:keycap,catalog,writeIcons}=require('./make-icons.cjs');

const dist=path.join(__dirname,'dist');
const app=path.resolve(__dirname,'../../MERIDIAN-1.2/app');
const ws=path.dirname(require.resolve('ws/package.json',{paths:[app]}));
const mark=fs.readFileSync(path.resolve(__dirname,'../../star-big-title-0.3.0/src/settings/mark.svg'),'utf8');
const read=name=>fs.readFileSync(path.join(__dirname,name));
const sized=(doc,n)=>doc.replace(/(<svg [^>]*?)width="\d+" height="\d+"/,'$1width="'+n+'" height="'+n+'"');
const {ids}=require('./brand-list.cjs');
const {face}=require('./brand-art.cjs');
const live=require('./state-keys.cjs');
// Both adapters use the same small per-brand atlas. No dynamic file paths.
function stateAtlas(name){
 const head=Buffer.alloc(4*(1+live.rows.length)),chunks=[head];
 let i=0,end=head.length;
 for(const {enabled,status,id,gearKind,lang} of live.rows){
   const pic=draw(svg(144,144,face(id,name,false,enabled,status,{gearKind,lang})));
   head.writeUInt32LE(end,i++*4);end+=pic.length;chunks.push(pic);
 }
 head.writeUInt32LE(end,i*4);
 return Buffer.concat(chunks);
}
function graphics() {
  const data=new Map();
  const doubles=(name,src,size)=>{
    data.set('art/'+name+'.png',draw(sized(src,size)));
    data.set('art/'+name+'@2x.png',draw(sized(src,size*2)));
  };
  doubles('mark',mark,256);
  doubles('category',svg(28,28,artwork('map.show','#ffffff')),28);
  for (const [kind,shape] of [['key','voice.wake'],['dial','page.turn']]) {
    doubles(kind,svg(20,20,artwork(shape,'#ffffff')),20);
    doubles(kind+'-state',keycap(shape,'#92e8fa',false,false),72);
  }
  for(const name of ids) {
    data.set('keys/'+name+'-live.bin',stateAtlas(name));
    for(const state of ['','-on','-dim']) {
      for(const id of icons) {
        const image=svg(144,144,face(id,name,state==='-on',state!=='-dim'));
        data.set('keys/'+name+state+'/'+id+'.png',draw(image));
      }
    }
  }
  return data;
}
// Stream Dock extracts every archive entry on its UI thread. Keep all
// originals, but index the 3 x 20 sets as 60 files rather than 13k files.
// The offset table follows the bundled whitelist exactly (no path lookup).
function compactCaps(files) {
  for(const id of ids)for(const state of ['','-on','-dim']){
    const name='keys/'+id+state;
    const index=Buffer.alloc(4*(icons.length+1)),chunks=[index];
    let end=index.length;
    for(const [i,icon] of icons.entries()){
      const key=name+'/'+icon+'.png',data=files.get(key);
      if(!data)throw new Error('Missing key graphic '+key);
      index.writeUInt32LE(end,i*4);
      end+=data.length;chunks.push(data);files.delete(key);
    }
    index.writeUInt32LE(end,4*icons.length);
    files.set(name+'.bin',Buffer.concat(chunks));
  }
}
function writeBundle(family,graphics) {
  const files=new Map(graphics);
  const name=hardware(family)+'.sdPlugin';
  const folder=path.join(dist,family==='streamdock'?'packed':'styled',name);
  if(family==='streamdock') compactCaps(files);
  const json=manifest(family);
  files.set('manifest.json',Buffer.from(JSON.stringify(json,null,2)+'\n','utf8'));
  for(const f of ['inspector.html','inspector.css','inspector.js']) files.set(f,read(f));
  for(const f of ['state-keys.cjs','shield-health.cjs','shield-paint.cjs','actions.cjs','brand-list.cjs','devices.cjs','client.cjs','adapter.cjs','readouts.cjs','plugin.cjs']) files.set('plugin/'+f,read(f));
  files.set('plugin/brand-art.cjs',read('brand-art.cjs'));
  files.set('plugin/eason.cjs',Buffer.from("'use strict';\nmodule.exports=Object.freeze("+JSON.stringify(require('./eason.cjs'))+");\n"));
  if(family==='streamdock'){
    files.set('plugin/n4-strip.cjs',read('n4-strip.cjs'));
    // No runtime dependency on the desktop app or its installation path.
    files.set('plugin/strip-labels.cjs',Buffer.from("'use strict';\nmodule.exports=Object.freeze("+JSON.stringify(require('./strip-labels.cjs'))+");\n"));
  }
  files.set('plugin/index.js',Buffer.from("'use strict';\nrequire('./plugin.cjs').launch('"+family+"');\n"));
  for(const f of ['package.json','index.js','LICENSE',...fs.readdirSync(path.join(ws,'lib')).filter(n=>n.endsWith('.js')).map(n=>'lib/'+n)]) {
    files.set('plugin/ws/'+f,fs.readFileSync(path.join(ws,f)));
  }
  // Only files explicitly selected above enter the distribution.
  for (const [name,data] of files) {
    const target=path.join(folder,name);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.writeFileSync(target,data);
  }
  const output=path.join(dist,name+(family==='streamdeck'?'.zip':''));
  const py=[
    'import json, pathlib, sys, zipfile',
    'base = pathlib.Path(sys.argv[1])',
    'files = json.load(sys.stdin)',
    'with zipfile.ZipFile(sys.argv[2],"w") as pack:',
    '    for name in sorted(files):',
    '        info=zipfile.ZipInfo(base.name+"/"+name,(2026,12,26,0,0,0))',
    '        info.compress_type=zipfile.ZIP_DEFLATED',
    '        info.external_attr=0o100644<<16',
    '        pack.writestr(info,(base/name).read_bytes())',
    'with zipfile.ZipFile(sys.argv[2]) as pack:',
    '    assert pack.testzip() is None',
    '    assert sorted(pack.namelist()) == sorted(base.name+"/"+f for f in files)'
  ].join('\n');
  const zip=spawnSync('python',['-I','-X','utf8','-c',py,folder,output],
    {windowsHide:true,input:JSON.stringify([...files.keys()]),encoding:'utf8'});
  if (zip.status!==0) throw new Error(zip.error?.message||zip.stderr||'Cannot package plugin');
  const hash=createHash('sha256').update(fs.readFileSync(output)).digest('hex');
  console.log(path.basename(output),files.size,'files, SHA256',hash);
}
if (require.main===module) {
  writeIcons();
  const assets=graphics();
  for(const family of ['streamdock','streamdeck']) writeBundle(family,assets);
  fs.writeFileSync(path.join(dist,'line-icons.png'),draw(catalog()));
}
module.exports={graphics,writeBundle,stateAtlas};
