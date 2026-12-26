# Rebuild the user-reviewed, edited onboard alarm samples from local recordings.
# Review sources and licence status in docs/ALARM-LAB.md before distributing.
# This file never fetches audio or calls an AI service.
from pathlib import Path as P
import numpy as np,soundfile as sf,json,base64,math
from scipy.signal import resample_poly
s=P('star-big-title-0.3.0/src')
out=P('out/试听-1226')
d=out/'11-舰内'
d.mkdir(exist_ok=True)
n=lambda t:round(t*16000)
def taper(a,r=.015,f=.075):
 a=a.copy()
 for b,t in [(a,r),(a[::-1],f)]:
  h=min(len(a)//2,n(t));b[:h]*=.5-.5*np.cos(np.linspace(0,np.pi,h))
 return a
def level(a,l):
 k=n(.05);r=(a[:len(a)//k*k].reshape(-1,k)**2).mean(1)
 return a*min(.7/max(abs(a)),l/np.sqrt(r[r>max(r)*.02].mean()))
def read(p):
 if type(p)==int:p=next(P('G:/音效').glob(f'dayu-{p}-*'))
 a,h=sf.read(p,always_2d=True);g=math.gcd(16000,h);return resample_poly(a.mean(1),16000//g,h//g)
def mono(a):return np.frombuffer(base64.b64decode(a),'<i2')/32768
def save(name,a):
 if type(name)==str:name=d/(name+'.wav')
 sf.write(name,a,16000)
from scipy.signal import butter, sosfiltfilt
from functools import lru_cache
@lru_cache
def src(name):
 if isinstance(name,int):return read(name)
 return read(next(P('out/sources').glob('navy-'+name+'*.wav')))
def edit(name,start,length,blend=.06,rate=1.0,high=2400,vol=.042,low=260):
 a=src(name)[n(start):n(start+length+blend+.035)]
 a=sosfiltfilt(butter(3,[low,high],fs=16000,btype='bandpass',output='sos'),a)
 # equal power overlap at the seam. Small shift to match the cycle.
 width=n(blend)
 head=a[:width]
 scores=[np.dot(head,a[i:i+width]) for i in range(n(length)-260,n(length)+261)]
 p=n(length)-260+np.argmax(scores)
 out=a[:p].copy()
 t=np.linspace(0,np.pi/2,width)
 out[:width]=(head*np.sin(t)+a[p:p+width]*np.cos(t))/np.sqrt(1+np.sin(2*t)*.74)
 if rate!=1:out=resample_poly(np.tile(out,3),100,round(rate*100)); out=out[len(out)//3:2*len(out)//3]
 return level(out,vol)
def tile(a,length):return np.tile(a,math.ceil(n(length)/len(a)))[:n(length)]
setA=[
 ('A-低音总警铃', edit('newgq1',.59,3.68,.105,high=2080,vol=.052)),
 ('B-福特号舱内脉冲', edit('cvn78',1.75,3.39,.074,high=2300,vol=.047)),
 ('C-动力事故双音', edit('cvn77',21.38,2.498,.066,high=1840,low=605,vol=.028)),
 ('D-飞行甲板缓扫', edit('LPD27',2.75,3.22,.104,.65,high=1880,low=692,vol=.031)),
 ('E-舰内电子短波', edit(25876,.13,2.01,.045,.69,high=2320,low=223,vol=.032)),
]

for idx,(tag,a) in enumerate(setA):
 key='abcde'[idx]
 sound=s/'voices'/('navy-'+key+'.wav')
 if key!='b':
  # Alert lamps give a single short burst, not an indefinitely repeating alarm.
  excerpt={'a':1.24,'c':1.54,'d':2.32,'e':1.08}[key]
  a=taper(tile(a,excerpt),.030,.145)
 else:
  # Roll onto a quiet phase without altering the 13B cycle or the join.
  a=np.roll(a,-n(.74))
 assert 1<=len(a)/16000<=5 and abs(a).max()<.9
 if key=='b':assert abs(a[0]-a[-1])<.082
 save(sound,a)
 print(sound.name,len(a)/16000,round(max(abs(a)),2))
