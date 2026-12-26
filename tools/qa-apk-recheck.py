# Independently read back both local QR downloads, no URL or address key logged.
from pathlib import Path
import hashlib, cv2, numpy as np, urllib.request, urllib.parse, concurrent.futures
home=Path(__file__).resolve().parents[1]
def test(p):
  url,_,_=cv2.QRCodeDetector().detectAndDecode(cv2.imdecode(np.fromfile(str(p),dtype='uint8'),0))
  u=urllib.parse.urlsplit(url)
  if u.scheme!='http' or u.hostname not in ('192.168.5.232','192.168.5.123') or u.port not in range(42886,42890) or not url.endswith('/Star-Latitude-12.apk'):return
  try:
    with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(url,timeout=3) as res:
      b=res.read(700000)
      print(u.netloc,res.status,len(b),hashlib.sha256(b).hexdigest()=='df0f69ba81db95eeb64a89bd08f8f4e06886a87412948968ea3baf85c97bfd15',res.headers.get('Content-Type'))
  except Exception as e:print(u.netloc,type(e).__name__,str(getattr(e,'reason',''))[:88])
with concurrent.futures.ThreadPoolExecutor(2) as pool:list(pool.map(test,sorted((home/'out/qa1226/android-session').glob('01-*.png'))[-3:]))