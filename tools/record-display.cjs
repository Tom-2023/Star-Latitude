'use strict'
// Only record this isolated Playwright page. Never capture the OS or its audio.
const path=require('node:path'),fs=require('node:fs'),{execFileSync}=require('node:child_process')
module.exports=async function record(page,name,exercise){
 const base=process.env.SL_QA_CAPTURE||path.resolve('out/qa1226')
 const tmp=path.join(base,'capture',name);fs.mkdirSync(tmp,{recursive:true})
 const client=await page.context().newCDPSession(page)
 const frames=[]
 client.on('Page.screencastFrame',e=>{
  void client.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})
  const f=frames.length+'.jpg'
  fs.writeFileSync(path.join(tmp,f),Buffer.from(e.data,'base64'))
  frames.push({f,t:e.metadata.timestamp??Date.now()/1000})
 })
 await client.send('Page.startScreencast',{format:'jpeg',quality:93,everyNthFrame:1})
 try{await exercise()}finally{await client.send('Page.stopScreencast');await client.detach()}
 const end=Date.now()/1000
 if(frames.length<2)throw Error('no screencast frames')
 const out=path.join(base,name+'.mp4')
 fs.writeFileSync(path.join(tmp,'frames.txt'),frames.map(({f,t},i)=>"file '"+f+"'\noption framerate 60\nduration "+Math.max(0,(frames[i+1]?.t??end)-t).toFixed(5)).join('\n')+"\nfile '"+frames.at(-1).f+"'\noption framerate 60\n")
 execFileSync('ffmpeg',['-loglevel','error','-nostdin','-y','-f','concat','-safe','0','-i','frames.txt','-an','-vf','fps=30,pad=ceil(iw/2)*2:ceil(ih/2)*2','-vcodec','libx264','-threads','4','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',out],{cwd:tmp})
 console.log(name,frames.length,'frames',Math.round((end-frames[0].t)*10)/10,'s')
}
