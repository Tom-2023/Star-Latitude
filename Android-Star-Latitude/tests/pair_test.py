import os, pathlib,subprocess,tempfile
import numpy as np
import qrcode
p=pathlib.Path(__file__).resolve().parents[1]
base=p.parent
jdk=pathlib.Path(os.environ['JAVA_HOME'])/'bin'
src=p/'src/dev/starlatitude/companion'
z=pathlib.Path(os.environ['ZXING_CORE'])
tmp=pathlib.Path(tempfile.mkdtemp(prefix='qrtest-'))
subprocess.run([jdk/'javac','-encoding','UTF-8','-cp',z,'-d',tmp,src/'LocalPair.java',src/'ConnectLayout.java',src/'ScanFrame.java',p/'tests/PairTest.java'],check=True)
paths=[]
for suffix in ['', '&sl-device=phone', '&sl-device=desktop']:
 qr=qrcode.make('http://192.168.8.1:42880/#pair=abcdefghijklmnopqrstuv1234567890'+suffix).convert('L')
 for angle in range(4):
  for scale in [220,560]:
    m=np.rot90(np.asarray(qr.resize((scale,scale))),angle).astype('float32')
    m=np.clip(m*.66+29+np.random.default_rng(9+angle).normal(0,3,m.shape),0,255).astype('uint8')
    t=tmp/(str(len(paths))+'.gray');m.tofile(t);paths.append(t)
subprocess.run([jdk/'java','-cp',os.pathsep.join([str(tmp),str(z)]),'dev.starlatitude.companion.PairTest',*paths],check=True)
