# SPDX-License-Identifier: LicenseRef-MITNC-1.0
"""Offline APK metadata and signature compatibility checks. No adb, no key store, no installation."""
import hashlib, json, os, re, subprocess, zipfile
from pathlib import Path

base = Path(__file__).resolve().parents[1]
out = base/'out'
report = out/'qa1226'/'continuation'/'phone-mic'/'apk-verification-14.json'
build = Path(os.environ['ANDROID_TOOLS'])
java = Path(os.environ['JAVA_HOME'])/'bin'/('java.exe' if os.name=='nt' else 'java')
apk_id = 'dev.starlatitude.companion'
approved = {
 8:'9db131252e3f57052720de7e9fbcf243a0636385dfa0d37b26a00d94e6546c58',
 9:'888c0a61d049b11f473b96b634de8802659250d3c7858f06688274acdb0b9930',
 10:'47e6d067d910fcbb63b4abf468f42408f5d4a3379f01fe5d564be3fe97fa3df7',
 11:'6c33cbbd8dc1ae29191f13c64876e27bb3cedcdf78cb635273cf1116539cd212',
 12:'df0f69ba81db95eeb64a89bd08f8f4e06886a87412948968ea3baf85c97bfd15',
 13:'b4e85d727c71aa33dfbfb9e543227db58cb9e090b598661d64651f88a5bf1ca1',
 14:'5e8e146e92bee93337781c588dc4ff5f63d544a763c2fef83987d7835a6ccb93'
}
if not __debug__:
    raise SystemExit('Run with assertions enabled.')
def read(*cmd):
    return subprocess.run(list(map(str,cmd)),capture_output=True,check=True).stdout.decode('utf-8','replace').replace('\r\n','\n')
def exe(name):
    return build/(name+'.exe' if os.name=='nt' else name)
def check(v):
    path=out/f'星纬-安卓测试版-0.2.1-{v:02}.apk'
    assert path.is_file() and not path.is_symlink()
    sha=hashlib.sha256(path.read_bytes()).hexdigest()
    assert sha==approved[v]
    if v>=12:
        assert sha==path.with_suffix('.apk.sha256').read_text(encoding='utf-8-sig').split()[0]
    if v==14:
        assert path.name in (base/'tools/assemble.py').read_text(encoding='utf-8')
        source=(base/'MERIDIAN-1.2/app/src/companion-download.cjs').read_text(encoding='utf-8')
        assert all(s in source for s in (sha,path.name,'versionCode=34',"versionName='0.2.1-beta.14'",'Star-Latitude-14.apk'))
    meta=read(exe('aapt2'),'dump','badging',path)
    label=f'0.2.1-beta.{v}'
    assert f"package: name='{apk_id}' versionCode='{20+v}' versionName='{label}'" in meta
    assert re.search(r"^(?:minSdkVersion|sdkVersion):'26'",meta,re.M)
    assert "targetSdkVersion:'36'" in meta and f"launchable-activity: name='{apk_id}.MainActivity'" in meta
    perms=re.findall(r"^uses-permission[^:]*: name='([^']+)'",meta,re.M)
    assert sorted(perms)==['android.permission.'+x for x in (['CAMERA','INTERNET','RECORD_AUDIO'] if v>=9 else ['CAMERA','INTERNET'])]
    optional=re.findall(r"uses-feature-not-required: name='([^']+)'",meta)
    if v>=10:
        assert set(optional)=={'android.hardware.'+n for n in ['camera','camera.any','camera.autofocus','microphone']}
        assert 'application-debuggable' not in meta
    signed=read(java,'-jar',build/'lib/apksigner.jar','verify','--verbose','--print-certs',path)
    cert=re.findall(r'^Signer #\d+ certificate SHA-256 digest: ([0-9a-fA-F]{64})$',signed,re.M)
    assert len(cert)==1
    for version in ('2','3'):
        assert f'Verified using v{version} scheme (APK Signature Scheme v{version}): true' in signed
    read(exe('zipalign'),'-c','4',path)
    with zipfile.ZipFile(path) as z:
        names=z.namelist()
        assert z.testzip() is None and len(names)==len(set(names))
        assert set(names)>={'AndroidManifest.xml','assets/NOTICE.txt','assets/ZXing-Apache-2.0.txt','assets/Star-Latitude-LICENSE.txt','classes.dex'}
        assert not any(n.endswith(('.keystore','.key','.pem','.log','.jks','.p12','.apk','.wav','.pcm')) for n in names)
        dex=z.read('classes.dex')
        if v==14:
            assert all(s in dex for s in (b'StarLatitudeReports/1',b'ReportHandoff;',b'ReportFiles;',b'ReportImage;',
                b'/.well-known/sl-native-report',b'X-SL-Report-Path',b'android.intent.action.CREATE_DOCUMENT',
                b'android.intent.action.SEND',b'image/gif',b'image/png'))
            xml=read(exe('aapt2'),'dump','xmltree','--file','AndroidManifest.xml',path)
            provider=xml.split('E: provider ',1)[1].split('E: ',1)[0]
            assert apk_id+'.reports' in provider and 'ReportFiles' in provider
            assert re.search(r'android:exported\([^)]*\)=false',provider)
            assert re.search(r'android:grantUriPermissions\([^)]*\)=true',provider)
        else:
            assert b'StarLatitudeReports/1' not in dex
        if v>=13:
            assert all(s.encode('utf8') in dex for s in (
                'receiver.origin','receiver.seen','receiver.remember','layout.display',
                'StarLatitudeResume/1','StarLatitudeRemember/1','sl-resume=1','sl-saved=1',
                '继续上次连接','receiverState','reopen'))
        elif v==12:
            assert b'StarLatitudeRemember/1' not in dex and b'receiver.remember' not in dex
        if v>=12:
            assert all(s.encode('utf8') in dex for s in ('MicConsent;','voiceInputScopeV2','仅本次使用','始终允许（在使用手机仪表时）','取消授权'))
        if v>=10:
            assert all(s in dex for s in (b'PhoneMic;',b'MicTicket;',b'STAR-LATITUDE-MIC-V1',b'STAR-LATITUDE-MIC-V2',b'NativeMic;',b'SL-DASHBOARD-V2',b'AudioRecord;',b'AndroidKeyStore'))
            assert b'addJavascriptInterface' not in dex
            if v>=11:
                assert b'micBadge' not in dex and b'Resume standby' not in dex
                assert all(w in dex for w in [b'foregroundMic',b'holdNative',b'resumeStandby',b'markMic',b'nativeMenu'])
    return cert[0],dict(fileName=path.name,bytes=path.stat().st_size,sha256=sha,versionName=label,versionCode=20+v,permissions=perms,optional=optional)
c0,h=check(8)
c1,a=check(9)
c2,b=check(10)
c3,c=check(11)
c4,d=check(12)
c5,e=check(13)
c6,f=check(14)
assert c0==c1==c2==c3==c4==c5==c6 and h['versionCode']<a['versionCode']<b['versionCode']<c['versionCode']<d['versionCode']<e['versionCode']<f['versionCode']
report.parent.mkdir(parents=True,exist_ok=True)
report.write_text(json.dumps(dict(appId=apk_id,minSdk=26,targetSdk=36,prior=h,legacy=a,baseline=b,preConsent=c,preRemember=d,previous=e,candidate=f,reportHandoffDex=True,rememberDex=True,certMatches=True,signatureSchemes=['v2','v3'],zipalign4=True,hardwareTested=False,installed=False),ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('PASS package, previous signer, v2/v3 verification, versionCode 28 -> 29 -> 30 -> 31 -> 32 -> 33 -> 34, remembered receiver and report handoff DEX, 3 permissions, archive, app entry point, distribution hash. Static, no installation.')
