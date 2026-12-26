"""Cut the approved Artlist takes. Never time-stretch a role or resynthesize its voice."""
from pathlib import Path
import json, math, base64
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
home=Path(__file__).resolve().parents[1]
out=home/'out'/'试听-1226'
src=home/'star-big-title-0.3.0'/'src'
dest=src/'voices'
review=out/'09-登舰分轨'
dest.mkdir(parents=True,exist_ok=True)
review.mkdir(parents=True,exist_ok=True)
rate=16000
def n(t):return round(t*rate)
def read(series,i):
    f,=(out/f'{series:02}-Artlist').glob(f'{i:02}-*.mp3')
    raw,hz=sf.read(f,always_2d=True)
    d=math.gcd(hz,rate)
    return resample_poly(raw.mean(axis=1),rate//d,hz//d)
def norm(x):
    # 20 ms active frames, trim silence but preserve the native PA decay.
    a=x[:(len(x)//320)*320].reshape(-1,320)
    power=(a*a).mean(axis=1)
    active=power>max(power)*0.001
    rms=np.sqrt(power[active].mean())
    return x*min(0.107/rms,0.69/max(abs(x)))
def edges(a,fade=.09):
    a=a.copy()
    a[:n(.012)]*=np.sin(np.linspace(0,np.pi/2,n(.012)))**2
    a[-n(fade):]*=np.cos(np.linspace(0,np.pi/2,n(fade)))**2
    return a
def trim(a):
    aa=np.nonzero(np.abs(a)>np.max(np.abs(a))*.0035)[0]
    return a[max(0,aa[0]-n(.055)):min(len(a),aa[-1]+n(.16))]
manifest=[]
def save(k,x,source,start,stop):
    assert .4<len(x)/rate<=10 and abs(x).max()<.76,k
    sf.write(dest/(k+'.wav'),x,rate,subtype='PCM_16')
    manifest.append(dict(key=k,source=source,cut=[start,stop],duration=len(x)/rate,peakDb=round(20*np.log10(max(abs(x))),2)))
names=['Anchor','Precision','Horizon','Nourish']
markers=[[1.99,4.36,6.97],[2.08,4.69,7.38],[1.84,3.278,4.93],[1.724,3.105,4.71],[2.20,4.85,7.69],[1.87,3.85,5.99],[2.38,5.08,7.79],[1.84,3.87,6.58]]
sets={}
for i,cuts in enumerate(markers,1):
    name=names[(i-1)//2]
    effect='pa' if i%2 else 'radio'
    a=read(8,i)
    parts=[('Captain',read(7,i),0,None)]
    for role,start,end in zip(('Pilot','Gunner','Engineer','Torpedo'),[0]+cuts,cuts+[len(a)/rate]):
        parts.append((role,a[n(start):n(end)],start,end))
    result=[]
    for role,raw,b,e in parts:
        x=edges(norm(trim(raw)))
        save(f'{name.lower()}-{effect}-{role}',x,f'0{7 if role=="Captain" else 8}/{i:02}',b,e)
        result.extend([x,np.zeros(n(.34))])
        sets.setdefault(role,[]).extend([x,np.zeros(n(.25))])
    sf.write(review/f'{i:02}-{name}-{effect}.wav',np.concatenate(result),rate)
for key,arr in sets.items():
    sf.write(review/f'{key}.wav',np.concatenate(arr),rate)
samples=json.loads((src/'flight-chimes.cjs').read_text('utf-8').split('module.exports=')[1].strip().rstrip(';'))
chime=edges(np.frombuffer(base64.b64decode(samples['chime']),'<i2')/32768.)
chime=norm(chime)*.73
pa=edges(norm(trim(read(8,9))[:n(6.88)]),.42)
# Keep the second chime away from the last voiced syllable.
end=n(9.98)-len(chime)
start=min(n(1.64),end-len(pa)+n(.45))
assert start>n(1.28),(start,len(pa))
def mono(q):
    y,hz=sf.read(q,always_2d=True);d=math.gcd(hz,rate)
    return resample_poly(y.mean(axis=1),rate//d,hz//d)
def add(a,b,t):
    y=np.zeros(max(len(a),len(b)+n(t)))
    y[:len(a)]+=a;y[n(t):n(t)+len(b)]+=b
    return y
for name in ['mil-in','mil-out']:
    hi=edges(chime[:n(.49)],.23)
    lo=edges(chime[n(1):n(1.5)],.25)
    pair=add(hi,lo,.204) if name=='mil-in' else add(lo,hi,.25)
    save(name,pair,'A32NX/dual',0,None)
for k,file in [('robot-pa-Captain','rob-1'),('professor-pa-Captain','drake-evac-1'),('anchor-evac','drake-evac-2')]:
    y=edges(norm(mono(out/'10-Artlist'/(file+'.mp3'))),.15)
    save(k,y,'10/'+file,0,None)
x=np.zeros(end+len(chime))
x[:len(chime)]+=chime
x[start:start+len(pa)]+=pa
x[end:]+=chime
save('cabin',x,'08/09',0,None)
sf.write(review/'客舱广播-前后双铃.wav',x,rate)
(review/'分轨.json').write_text(json.dumps(dict(rate=rate,paStart=start/rate,chimeEndStart=end/rate,clips=manifest),indent=1),encoding='utf-8')
print(len(manifest),'verified; PA',start/rate,len(pa)/rate,end/rate,'peak',max(d['peakDb'] for d in manifest))
