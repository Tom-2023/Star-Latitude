"""Prepare the approved original Artlist takes & existing recordings. Do not retime speech."""
from pathlib import Path
import numpy as np
import math,hashlib,json,base64,subprocess,sys,io,wave
import soundfile as sf
from scipy.signal import butter,sosfilt,resample_poly
ROOT=Path(__file__).resolve().parents[1]
s=ROOT/'star-big-title-0.3.0/src'
src=ROOT/'out/试听-1226/14-撤离'
vox=s/'voices'
sr=16000
def read(p,sha=''):
    if sha and hashlib.sha256(p.read_bytes()).hexdigest()!=sha: raise ValueError(p.name)
    v,r=sf.read(p,always_2d=True)
    return resample_poly(v.mean(axis=1),sr,r)
def save(path,y):
    assert np.abs(y).max()<=.97 and np.isfinite(y).all()
    with wave.open(str(path),'wb') as a:
        a.setparams((1,2,sr,0,'NONE',''))
        a.writeframes(np.round(y*32767).astype('<i2').tobytes())
def norm(v,db):
    return np.tanh(v*(10**(db/20))/np.sqrt(np.mean(v*v)))
def part(x,start,end,fadeIn=.009,fadeOut=.036):
    y=x[int(sr*start):int(sr*end)].copy()
    for d,a in [(fadeIn,y),(fadeOut,y[::-1])]:
        n=int(sr*d)
        a[:n]*=np.sin(np.linspace(0,np.pi/2,n))**2
    return y
def space(d): return np.zeros(round(d*sr))
def process(noise):
    digests={'anchor':'3dc8d35cdb4810a078fe4c1e66bf85e961f089cd5332018f9d2923dca8796d87',
      'horizon':'b5d5b737d31a37387776fce3fae51dd7c0e1221a14c72c2e82988a7776ef310a',
      'nourish':'a0c528963916df9f7a44ad7d7eb7895e951f587ad8e143311e8cbe7e043bfbe2',
      'precision':'e6467eb20fd73537b11d055cbf84663e32b00e2fb7a319facd48afc95b2b76b3',
      'professor':'4ba7f7dc783ec2a7e2ebb1d6b9d6427099b46728ea9d0ba2c93861205be8074b',
      'robot':'d78f7b7e90e4ade8c9f5667af6179d432e406b0a66757aeb46bebe3738d7b28d'}
    # Top/tail silence only. Keep the room response, even when the speech ends early.
    trim={'anchor':(3.87,6.98),'nourish':(4.93,8.08),'precision':(4.03,7.21),
          'professor':(2.87,6.47),'horizon':(3.92,7.24),'robot':(2.18,5.34)}
    fx=read(noise,'77b0ee47fa163dc24faedede0924bc864b43bd16a1789ce8a2bd2a4933163a5a')
    # First 1.1s of this take is empty radio channel. Never pull another spoken voice in.
    pre=norm(part(fx,.146,.297,.015,.04),-32)
    post=norm(part(fx,.68,.91,.012,.071),-32.5)
    for name,(short,full) in trim.items():
        x=read(src/(name+'.mp3'),digests[name])
        for multi,d in [('deck',full),('light',short)]:
            dry=norm(part(x,0,d,.005,.097),-19)
            for effect in ('pa','radio'):
                if effect=='radio':
                    radio=sosfilt(butter(4,(330,3400),fs=sr,btype='bandpass',output='sos'),dry)
                    y=np.r_[pre,space(.027),norm(radio,-19.4),space(.015),post]
                else:y=dry
                assert len(y)<=10*sr
                save(vox/f'{name}-evac-{multi}-{effect}.wav',y)
    alarm=read(src.parent/'11-舰内/12-防空警报-单周期.wav','d51b8c972f388aacbe84685f97c3f93e274df7f4d7512988a3c78603a63b38f1')
    save(vox/'evac-general.wav',alarm)
    samples=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require("./star-big-title-0.3.0/src/flight-chimes.cjs")))'],cwd=ROOT))
    def chime(k):return np.frombuffer(base64.b64decode(samples[k]),'<i2')/32768
    # Passenger alert: a cabin chime followed by two short bursts of the A32NX evac tone.
    sign=norm(part(chime('chime'),0,1.95,.012,.21),-26)
    call=chime('evac')
    y=norm(part(call,.01,.56,.024,.07),-25.5)
    cabin=np.r_[sign,space(.13),y,space(.24),y,space(.61)]
    save(vox/'evac-cabin.wav',cabin)
    print('Prepared 24 PA/radio variants and two loop recordings. Original takes retained.')
if __name__=='__main__': process(Path(sys.argv[1]))
