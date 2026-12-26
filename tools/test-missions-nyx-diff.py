"""Read native-resolution lossless A/B frames written by test-missions-nyx-perf.cjs."""
from pathlib import Path
import sys, json
import numpy as np
from PIL import Image, ImageDraw,ImageChops
root=Path(__file__).resolve().parents[1]/'out/qa1226/nyx-perf'
before=root/sys.argv[1]
after=root/sys.argv[2]
for variant in ('phone','desktop','inner','portrait'):
    current=after/(variant+'.json')
    if not current.exists():continue
    old=json.loads((before/current.name).read_text('utf8'));new=json.loads(current.read_text('utf8'))
    assert [old[k] for k in ('engine','width','height','dpr','meta')]==[new[k] for k in ('engine','width','height','dpr','meta')]
    rows=[]
    for f in sorted(after.glob(variant+'-*.png')):
        a=np.asarray(Image.open(before/f.name).convert('RGB'),np.int16)
        b=np.asarray(Image.open(f).convert('RGB'),np.int16)
        x=np.abs(a-b);diff=x.max(axis=2)
        rows.append(dict(t=int(f.stem.split('-')[-1])/1000,mae=round(float(x.mean()),5),rms=round(float(np.sqrt(np.mean(np.square(x,dtype=np.float64)))),4),changedPct=round(float((diff>0).mean()*100),4),over5Pct=round(float((diff>5).mean()*100),4),over20Pct=round(float((diff>20).mean()*100),4),peak=int(x.max())))
    if not rows:continue
    data=dict(frames=len(rows),exact=sum(1 for r in rows if r['mae']==0),mean=round(float(np.mean([r['mae'] for r in rows])),5),worst=max(rows,key=lambda r:r['mae']))
    print(variant,data)
    data['frames']=sorted(rows,key=lambda r:r['t'])
    (after/(variant+'-diff.json')).write_text(json.dumps(data,indent=2),'utf8')
    if variant=='phone':
        shots=[]
        for a,b in old['windows'][:4]:
            r=max([r for r in rows if a-.15<=r['t']<=b+.3],key=lambda r:r['mae'])
            shots.append(round(1000*r['t']))
        w=600;h=round(w*365/800)
        out=Image.new('RGB',(w*3,h*4+25*4),'#071827')
        text=ImageDraw.Draw(out)
        for j,t in enumerate(shots):
            a,b=[Image.open(d/(variant+'-'+str(t)+'.png')).convert('RGB') for d in (before,after)]
            for i,(im,label) in enumerate([(a,'ORIGINAL'),(b,'BATCHED'),(ImageChops.difference(a,b).point(lambda v:v*7),'DIFFERENCE x7')]):
                text.text((w*i+8,j*(h+25)+4),label+'   '+str(t/1000)+'s',fill='#adecfa')
                out.paste(im.resize((w,h),Image.Resampling.LANCZOS),(w*i,j*(h+25)+25))
        out.save(after/'transition-check.png')
