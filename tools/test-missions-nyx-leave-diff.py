"""Compare synthetic on-foot transitions and parse existing Android QA logs offline."""
from pathlib import Path
from statistics import median
import sys,json,re
import numpy as np
from PIL import Image, ImageDraw, ImageChops
base=Path(__file__).resolve().parents[1]/'out/qa1226/nyx-perf'
def read(f):
    return json.loads(f.read_text('utf-8'))
def describe(samples):
    def stats(vals):return [round(min(vals),2),round(median(vals),2),round(max(vals),2)]
    return dict(n=len(samples),peakMs=stats([r['peak'] for r in samples]),blockMs=stats([r['block'] for r in samples]),over50=sum(r['peak']>50 for r in samples),layoutCount=stats([r['times']['LayoutCount'] for r in samples]),stylesMs=stats([r['times']['RecalcStyleDuration'] for r in samples]))
def mobile(log):
    assert re.fullmatch('android-[0-9]+[.]jsonl',log)
    samples=[]
    page=None
    for line in (base.parent/'android-session'/log).read_text('utf8').splitlines():
        if not line.endswith('}'):continue
        row=json.loads(line)
        if row['event']=='segment':
            if row['page']=='leave':samples.append(dict(source=page,at=row['sec'],peak=[],task=[],fps=[],errors=[]))
            page=row['page']
        if row['event']=='frame' and row['page']==page=='leave':
            item=samples[-1]
            for k,field in [('peak','peak'),('task','blockpeak'),('fps','fps'),('errors','errors')]:item[k].append(row[field])
    # Ignore truncated final segments; do not interpret the absence of samples as a success.
    return [r for r in samples if len(r['peak'])>=3]
tags=sys.argv[1:3]
assert len(tags)==2 and all(re.fullmatch('[-0-9a-zA-Z_]+',tag) for tag in tags)
a,b=(base/('leave-'+tag) for tag in tags)
old,new=(read(root/'summary.json') for root in (a,b))
assert old['env']==new['env'] and old['rate']==new['rate']
keys=['name','nodes','svg','label','first']
for i,(p,q) in enumerate(zip(old['results'],new['results'],strict=True)):
    for k in keys:assert p[k]==q[k],(i,k,p[k],q[k])
    assert not q['errs']
report=dict(env=old['env'],rate=old['rate'],summaryKey='min / median / max',before=describe(old['results']),after=describe(new['results']),visual={},sessions={})
for log in sys.argv[3:]:
    report['sessions'][log]=mobile(log)
print(report['before'],report['after'])
w=585;h=round(w*365/800)
photo=Image.new('RGB',(w*3,(h+22)*4),'#06101c')
draw=ImageDraw.Draw(photo)
for j,name in enumerate(['cruise','quantum','origin','polaris']):
    pre,post=[Image.open(root/(name+'.png')).convert('RGB') for root in (a,b)]
    assert pre.size==post.size
    diff=ImageChops.difference(pre,post)
    x=np.array(diff)
    data={'size':list(pre.size),'mean':round(float(x.mean()),5),'max':int(x.max()),'over20Pct':round(float((x.max(axis=2)>20).mean()*100),5)}
    print(name,data)
    report['visual'][name]=data
    for i,(image,label) in enumerate([(pre,'BEFORE'),(post,'AFTER'),(diff.point(lambda z:z*7),'DIFF x7')]):
        y=j*(h+22)
        photo.paste(image.resize((w,h),Image.Resampling.LANCZOS),(i*w,y+22))
        draw.text((i*w+7,y+4),name.upper()+'    '+label,fill='#9ddaef')
for log,rows in report['sessions'].items():
    print(log,'first-second peak ms',[r['peak'][0] for r in rows])
photo.save(b/'evidence.png')
(b/'diff.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),'utf-8')
