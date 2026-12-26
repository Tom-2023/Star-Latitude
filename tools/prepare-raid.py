"""Non-musical wail recording. CC0 Freesound 51909 by guitarguy1985.
T-128 and Federal Signal 2001 attack, one cycle with matched wave edges.
Run from worktree. No network and no changes to source unless --approve.
"""
import argparse, math
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly, butter, sosfiltfilt
ap=argparse.ArgumentParser()
ap.add_argument('--approve',action='store_true')
opt=ap.parse_args()
src=Path('out/sources/siren51909.mp3')
folder=Path('out/试听-1226/11-舰内')
folder.mkdir(exist_ok=True,parents=True)
live=Path('star-big-title-0.3.0/src/voices')
fs=16000
n=lambda s: int(round(s*fs))
def load(p):
 y,sr=sf.read(p,always_2d=True)
 g=math.gcd(fs,sr)
 return resample_poly(y.mean(axis=1),fs//g,sr//g)
raw=load(src)
raw=sosfiltfilt(butter(4,[205,3650],fs=fs, btype='bandpass',output='sos'),raw)
# choose a crest with the same direction; join the noisy peak with an equal-power crossfade
a,b=n(24.92),n(34.72)
seg=raw[a:b].copy()
k=n(.82)
ramp=np.linspace(0,np.pi*.5,k)
seg[:k]=seg[:k]*np.sin(ramp)+raw[b:b+k]*np.cos(ramp)
seg*=min(.66/np.max(abs(seg)),.061/np.sqrt(np.mean(seg**2)))
t=np.arange(len(seg))/fs
z=np.roll(seg,-n(5.25))
clip=live/'raid.wav' if opt.approve else folder/'12-防空警报-单周期.wav'
sf.write(clip,z,fs,subtype='PCM_16')
voice=load(live/'anchor-evac.wav')
loop=np.tile(z,2)
p=np.arange(len(loop))/fs
# Duck on instruction, leave time to hear the unbroken cycle after it.
gain=np.interp(p,[0,.16,.32,len(voice)/fs-.3,len(voice)/fs+.4,len(p)/fs-.9,len(p)/fs],[0,.16,.33,.33,1,1,0])
mix=loop*gain
mix[n(.2):n(.2)+len(voice)]+=voice
assert np.max(abs(mix))<.96
sf.write(folder/'12-防空警报-撤离与连续起伏.wav',mix,fs)
print('Length',round(len(z)/fs,3),'wrap delta',round(abs(z[-1]-z[0]),6),'95th diff',round(np.quantile(abs(np.diff(z)),.95),5),'peak',round(max(abs(mix)),3))
