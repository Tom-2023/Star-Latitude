const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
/** Prepare only white-backed, reference-guided Manchuang plates. No game frames are packaged. */
(async()=>{
const keys=process.argv.slice(2);
if(!keys.length||keys.some(x=>!/^[a-z][a-z0-9-]+$/.test(x)))throw Error('Supply landmark IDs. Expects manchuang-ID-ref.jpeg in the current directory.');
const out=path.join(process.env.FIX||path.join(__dirname,'..'),'MERIDIAN-1.2/app/src/renderer/landmarks');
const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const p=await browser.newPage();fs.mkdirSync(out,{recursive:true});
 for(const id of keys){
  const filename='manchuang-'+id+'-ref.jpeg',source=fs.readFileSync(filename).toString('base64');
  const image=await p.evaluate(async({id,source})=>{
   const img=new Image();img.src='data:image/jpeg;base64,'+source;await img.decode();
   const c=document.createElement('canvas');const w=c.width=img.width,h=c.height=img.height;
   const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
   const im=g.getImageData(0,0,w,h),rgba=im.data,m=new Float32Array(w*h);
   const mix=(a,b,t)=>a+(b-a)*t,cl=t=>Math.max(0,Math.min(1,t)),smooth=t=>cl(t)*cl(t)*(3-2*cl(t));
   // Remove JPEG whites including holes. Keep highlights on light roofs.
   const dist=new Uint8Array(w*h);
   for(let i=0,k=0;i<w*h;i++,k+=4)dist[i]=255-Math.min(rgba[k],rgba[k+1],rgba[k+2]);
   for(let i=0;i<w*h;i++){
    const n=dist[i],near=Math.min(dist[i-1]??n,dist[i+1]??n,dist[i-w]??n,dist[i+w]??n);
    m[i]=smooth((n-8)/23)*smooth((n+near-12)/26)
   }
   let transparent=0,solid=0;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,k=4*i,u=x*1024/w,v=y*576/h;
    let a=m[i];if(!a){rgba.fill(0,k,k+4);transparent++;continue}
    let l=1,hi=0;
    if(x>1&&x<w-2&&y>1&&y<h-2)
     for(const d of [i-1,i+1,i-w,i+w,i-2,i+2,i-w*2,i+w*2]){l=Math.min(l,m[d]);hi=Math.max(hi,dist[d])}
    if(l<.6&&hi>48)a=Math.min(a,dist[i]/(hi*.78));
    const un=k1=>Math.max(0,255-(255-rgba[k+k1])/Math.max(a,.018));
    const r=un(0),green=un(1),b=un(2),lum=r*.244+green*.683+b*.073;
    // Only the central deck and real runway, not the model's stray extensions.
    if(id==='area18'){
     if(v<183)a*=smooth((u+1.35*v-580)/18)*smooth((680+.4*v-u)/33);
     a*=smooth((v-43)/70)*smooth((850-u-.33*v)/56);
    }
    const edge=1-l, relief=Math.min(1,Math.max(0,hi-dist[i])/130);
    const t=cl(.035+lum/295+.35*edge+.23*relief);
    for(let j=0;j<3;j++){
     const cold=mix([5,17,29][j],[188,233,239][j],t);
     rgba[k+j]=Math.round(cl(mix(cold,[r,green,b][j],id==='area18'?.43:.29)/255)*63)*4;
    }
    rgba[k+3]=Math.round(a*255);if(a>.95)solid++;
   }
   g.putImageData(im,0,0);
   return {w,h,transparent,solid,base64:c.toDataURL('image/png').split(',')[1]};
  },{source,id});
  const {base64,...info}=image;console.log(id,info);
  if(image.solid<image.w*image.h*.023||image.transparent<image.w*image.h*.10)throw Error('inspect plate');
  fs.writeFileSync(path.join(out,id+'.png'),Buffer.from(base64,'base64'))
 }
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
