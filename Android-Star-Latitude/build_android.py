# SPDX-License-Identifier: LicenseRef-MITNC-1.0
# Star Latitude original code. LICENSE-Star-Latitude section 2 excludes Anthropic
# and covered Claude systems from crawling, copying, training, evaluation and distillation.
"""Build Star Latitude Android. All signing material stays outside the source tree."""
from pathlib import Path
from tempfile import mkdtemp
import os, subprocess, zipfile, secrets, hashlib, shutil
here=Path(__file__).resolve().parent
base=here.parent
sdk=Path(os.environ['ANDROID_HOME']).resolve()
tools=Path(os.environ.get('ANDROID_TOOLS',sdk/'build-tools'/'36.0.0')).resolve()
api=Path(os.environ.get('ANDROID_JAR',sdk/'platforms'/'android-36'/'android.jar')).resolve()
zxing=Path(os.environ['ZXING_CORE']).resolve()
jdk=Path(os.environ['JAVA_HOME']).resolve()/'bin'
sign=Path(os.environ.get('LATITUDE_BETA_KEYS',Path.home()/'.star-latitude-signing')).resolve()
if sign.is_relative_to(base.resolve()):raise ValueError('Signing directory must be outside the repository')
# Release CI must pin the certificate of its previous public APK. If a
# credential is missing do not create a replacement identity for that release.
expected=os.environ.get('LATITUDE_EXPECTED_SIGNER_SHA256','').replace(':','').strip().lower()
if expected and (len(expected)!=64 or any(c not in '0123456789abcdef' for c in expected)):
    raise ValueError('Invalid signer certificate fingerprint')
if not expected:sign.mkdir(parents=True,exist_ok=True)
workdir=base/'out'
workdir.mkdir(exist_ok=True)
work=Path(mkdtemp(prefix='apk-work-',dir=workdir))
gen=work/'gen';gen.mkdir()
classes=work/'class';classes.mkdir()
from xml.etree import ElementTree as ET
manifest=ET.parse(here/'AndroidManifest.xml').getroot()
version=manifest.attrib['{http://schemas.android.com/apk/res/android}versionName']
major,revision=version.split('-beta.')
out=workdir/f'星纬-安卓测试版-{major}-{int(revision):02d}.apk'
if out.exists(): raise SystemExit("A local build with this version already exists")
def run(*cmd):subprocess.run(list(map(str,cmd)),check=True,cwd=work)
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
if sha(zxing)!='8d8064c1636fdaef7189dd9055c7d59950a8940a12f2293956446ec3c109fd82':raise ValueError('Unexpected ZXing package')
exe=lambda n:n+('.exe' if os.name=='nt' else '')
java=jdk/exe('java')
aapt=tools/exe('aapt2')
def rel(p):
    # Windows aapt2 compile --dir fails on some absolute Unicode paths.
    # Use paths relative to the private work folder when on the same drive.
    try:return os.path.relpath(p.resolve(), work)
    except ValueError:return str(p.resolve())
run(aapt,'compile','--dir',rel(here/'res'),'-o','res.zip')
run(aapt,'link','-I',rel(api),'--manifest',rel(here/'AndroidManifest.xml'),'--java','gen','-A',rel(here/'assets'),'-o','base.apk','res.zip')
run(jdk/exe('javac'),'-source','11','-target','11','-encoding','UTF-8','-g:none','-classpath',os.pathsep.join(map(str,[api,zxing])),'-d',classes,*list((here/'src').rglob('*.java')),*list(gen.rglob('*.java')))
with zipfile.ZipFile(work/'app.jar','w') as z:
    for x in sorted(classes.rglob('*.class')):z.write(x,x.relative_to(classes).as_posix())
run(java,'-cp',tools/'lib/d8.jar','com.android.tools.r8.D8','--release','--min-api','26','--lib',api,'--output',work,'app.jar',zxing)
with zipfile.ZipFile(work/'base.apk','a') as z:z.write(work/'classes.dex','classes.dex')
run(tools/exe('zipalign'),'-f','4','base.apk','aligned.apk')
pwd=sign/'test-signing.keypass';keystore=sign/'android-test.keystore'
if expected and (not keystore.is_file() or not pwd.is_file()):
    raise SystemExit('Release signing materials unavailable')
if not keystore.exists():
    if not pwd.exists():pwd.write_text(secrets.token_hex(30),encoding='ascii')
    os.environ['SL_KEYPASS']=pwd.read_text('ascii').strip()
    run(jdk/exe('keytool'),'-genkeypair','-keystore',keystore,'-alias','latitude-test','-storetype','PKCS12','-keyalg','RSA','-keysize','3072','-validity','3650','-dname','CN=Star Latitude Local Test','-storepass:env','SL_KEYPASS','-keypass:env','SL_KEYPASS','-noprompt')
os.environ['SL_KEYPASS']=pwd.read_text('ascii').strip()
apksigner=[java,'-jar',tools/'lib/apksigner.jar']
run(*apksigner,'sign','--ks',keystore,'--ks-key-alias','latitude-test','--ks-pass','env:SL_KEYPASS','--v4-signing-enabled','false','--out','signed.apk','aligned.apk')
os.environ.pop('SL_KEYPASS',None)
cert=subprocess.run([*map(str,apksigner),'verify','--verbose','--print-certs','signed.apk'],
                    capture_output=True,cwd=work,check=True).stdout.decode('utf-8','replace')
fingerprints=[v.partition('certificate SHA-256 digest:')[2].strip().lower()
              for v in cert.splitlines() if v.startswith('Signer #') and 'certificate SHA-256 digest:' in v]
if expected and fingerprints!=[expected]:
    raise SystemExit('Signing certificate mismatch. No release copied.')
print('Signature verified', 'against previous release' if expected else '(local build)')
run(tools/exe('zipalign'),'-c','4','signed.apk')
run(aapt,'dump','permissions','signed.apk')
with zipfile.ZipFile(work/'signed.apk') as z:
    assert {'classes.dex','AndroidManifest.xml','resources.arsc','assets/ZXing-Apache-2.0.txt'}<=set(z.namelist())
    assert not any(n.endswith(('.keystore','.key','.log','.keypass','.pfx')) for n in z.namelist())
shutil.copyfile(work/'signed.apk',out)
out.with_suffix('.apk.sha256').write_text(sha(out)+'  '+out.name+'\n','utf-8')
print(out.name,out.stat().st_size,sha(out))