#!/usr/bin/env python3
"""Build/inspect optional receivers offline. Never install, log in or connect to a device."""
from __future__ import annotations
import argparse
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import shutil
import stat
import struct
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
TOOLS = ROOT / 'tools'
SRC = ROOT / 'receivers'
OUT = ROOT / 'out' / 'qa1226' / 'receivers'
SAVED = ROOT / 'out' / '跨端副屏核对'
ICON = SRC / 'harmony/AppScope/resources/base/media/app_icon.png'
HARMONY = (
    '.gitignore', 'README.md', 'build-profile.json5', 'hvigorfile.ts', 'oh-package.json5',
    'hvigor/hvigor-config.json5', 'AppScope/app.json5', 'AppScope/resources/base/element/string.json',
    'AppScope/resources/base/media/app_icon.png', 'AppScope/resources/base/media/layered_image.json',
    'AppScope/resources/base/media/latitude_foreground.png', 'AppScope/resources/base/media/latitude_background.png',
    'entry/build-profile.json5', 'entry/hvigorfile.ts',
    'entry/oh-package.json5', 'entry/src/main/module.json5', 'entry/src/main/ets/entryability/EntryAbility.ets',
    'entry/src/main/ets/pages/Index.ets', 'entry/src/main/ets/receiver/Origin.ets',
    'entry/src/main/ets/receiver/Security.ets', 'entry/src/main/ets/receiver/Identity.ets',
    'entry/src/main/ets/receiver/Peer.ets', 'entry/src/main/ets/receiver/Wire.ets',
    'entry/src/main/ets/receiver/PhoneMic.ets', 'entry/src/main/ets/receiver/Capture.ets',
    'entry/src/main/resources/base/element/string.json',
    'entry/src/main/resources/base/element/color.json', 'entry/src/main/resources/base/profile/main_pages.json'
)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def report(name, value):
    (OUT / (name + '.json')).write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(name, json.dumps(value, ensure_ascii=False))


def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def run(args, cwd, env=None, limit=180):
    proc = subprocess.run(args, cwd=cwd, env=env, timeout=limit, capture_output=True,
                          creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    if proc.returncode:
        details = proc.stderr or proc.stdout
        print(details.decode('utf-8','replace')[-2600:], file=sys.stderr)
        proc.check_returncode()
    return proc.stdout


def source_pack(project, files, name):
    path = OUT / name
    base = SRC / project
    with zipfile.ZipFile(path, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for relative in sorted(files):
            file = base / relative
            if file.is_symlink() or not file.resolve().is_relative_to(base.resolve()) or not file.is_file():
                raise ValueError('Missing or unsafe input ' + relative)
            item = zipfile.ZipInfo('receivers/' + project + '/' + relative, date_time=(2026, 12, 26, 0, 0, 0))
            item.create_system = 3
            item.external_attr = (stat.S_IFREG | 0o644) << 16
            archive.writestr(item, file.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(path) as archive:
        assert archive.testzip() is None
        assert len(archive.namelist()) == len(files)
        for item in archive.namelist():
            assert archive.read(item) == (ROOT / item).read_bytes()
    return path


def sources():
    base = SRC / 'harmony'
    application = read(base / 'AppScope/app.json5')['app']
    profile = read(base / 'build-profile.json5')['app']
    assert 'signingConfigs' not in profile and 'signingConfig' not in profile['products'][0]
    assert profile['products'][0]['compatibleSdkVersion'] == '6.0.0(20)'
    assert application['bundleName'] == 'app.starlatitude.receiver'
    assert application['versionName'] == '0.1.8' and application['versionCode'] == 9
    assert application['icon'] == '$media:layered_image'
    assert read(base / 'entry/src/main/module.json5')['module']['abilities'][0]['icon'] == application['icon']
    layers = read(ICON.parent / 'layered_image.json')['layered-image']
    assert layers == {'background': '$media:latitude_background', 'foreground': '$media:latitude_foreground'}
    for layer in layers.keys():
        png = ICON.with_name('latitude_' + layer + '.png').read_bytes()
        assert struct.unpack('>II', png[16:24]) == (1024, 1024)
    for relative in HARMONY:
        if relative.endswith(('.ts', '.ets', '.json5', '.json')):
            code = (base / relative).read_text(encoding='utf-8').lower()
            assert not any(x in code for x in ('127.0.0.1', 'localhost', 'signingconfigs', 'storepassword', 'keypassword'))
    assert ICON.read_bytes() == (SRC / 'macOS/Display.icns').read_bytes()[16:]
    harmony = source_pack('harmony', HARMONY, 'StarLatitude-Dashboard-Harmony-0.1.8-source.zip')
    report('source-release', {'file': harmony.name, 'files': len(HARMONY), 'sha256': digest(harmony),
                              'debugPackageIncluded': False, 'credentialsIncluded': False, 'icon': digest(ICON)})
    return harmony


def module(name):
    spec = importlib.util.spec_from_file_location(name, TOOLS / (name + '.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def compare_mac_archives(saved, rebuilt):
    # Both archives already passed independent page-by-page integrity checks.
    # lld embeds a per-build UUID per slice. Account for that identity and its
    # 4 KiB header-page digest. Any other byte difference fails this comparison.
    diff = {}
    with zipfile.ZipFile(saved) as first, zipfile.ZipFile(rebuilt) as second:
        assert first.namelist() == second.namelist()
        for name in first.namelist():
            a, b = first.read(name), second.read(name)
            if not name.endswith('/MacOS/Display'):
                assert a == b, name
                continue
            assert len(a) == len(b)
            expected = set()
            changed = {i for i, (x, y) in enumerate(zip(a, b)) if x != y}
            for i, arch in enumerate(('x86_64', 'arm64')):
                offset, = struct.unpack_from('>I', a, 16 + i * 20)
                count, = struct.unpack_from('<I', a, offset + 16)
                pos = offset + 32
                ids, digests = set(), set()
                for _ in range(count):
                    command, length = struct.unpack_from('<II', a, pos)
                    if command == 0x1b:
                        assert length == 24 and pos + length <= offset + 4096
                        ids.update(range(pos + 8, pos + 24))
                    if command == 0x1d:
                        start = offset + struct.unpack_from('<I', a, pos + 8)[0]
                        entries, = struct.unpack_from('>I', a, start + 8)
                        for n in range(entries):
                            tag, rel = struct.unpack_from('>II', a, start + 12 + n * 8)
                            if tag == 0:
                                slot = start + rel + struct.unpack_from('>I', a, start + rel + 16)[0]
                                digests.update(range(slot, slot + 32))
                    pos += length
                assert len(ids) == 16 and len(digests) == 32
                diff[arch] = {'uuidBytes':len(changed & ids), 'headerDigestBytes':len(changed & digests)}
                expected.update(ids | digests)
            assert not (changed - expected), 'Other Mach-O image bytes changed'
    return diff


def mac():
    # Reuse the project tool cache. All generated archives go to a new QA directory.
    original = OUT / 'mac-original'
    rebuilt = OUT / 'mac-rebuilt'
    build, verify = module('build-mac-receiver'), module('test-mac-receiver')
    names = [build.TEST, build.SOURCE, 'macOS-SHA256.txt']
    rebuilt.mkdir(exist_ok=True)
    (rebuilt / 'mac-cache').mkdir(exist_ok=True)
    verify.OUT = rebuilt
    verify.test_core()
    build.OUT = rebuilt
    build.main()
    verify.package()
    data = read(rebuilt / 'macOS-validation.json')
    if all((SAVED / file).is_file() for file in names):
        original.mkdir(exist_ok=True)
        for file in names:
            shutil.copyfile(SAVED / file, original / file)
        verify.OUT = original
        verify.package()
        data['sameBytesAsSaved'] = {name: digest(original / name) == digest(rebuilt / name) for name in names}
        data['savedFiles'] = read(original / 'macOS-validation.json')['files']
        assert data['sameBytesAsSaved'][build.SOURCE], 'Source capsule differs from archived version'
        data['identityDifferences'] = compare_mac_archives(original / build.TEST, rebuilt / build.TEST)
    report('mac-verified', data)


def windows():
    # Exercise the actual clean build order using a private temporary copy.
    # The Node snippet resolves dependencies in the existing package, writes
    # the icon into the copy and only then runs its copied build-updater.cjs.
    pkg = ROOT / 'star-big-title-0.3.0'
    build_script = (pkg / 'build/prepare.mjs').read_text(encoding='utf-8')
    assert build_script.index("fs.writeFileSync(dir+'app.ico',") < build_script.index("import('./build-updater.cjs')")
    with tempfile.TemporaryDirectory(prefix='win-test-', dir=OUT) as temp:
        tree = Path(temp)
        app = tree / pkg.name
        build = app / 'build'
        build.mkdir(parents=True)
        (app / 'src/settings').mkdir(parents=True)
        (tree / 'receivers/windows').mkdir(parents=True)
        for file in ['build-updater.cjs', 'build-voice.cjs', 'UpdateRunner.cs', 'LanAccess.cs', 'VoiceInput.cs']:
            shutil.copyfile(pkg / 'build' / file, build / file)
        shutil.copyfile(SRC / 'windows/Display.cs', tree / 'receivers/windows/Display.cs')
        setup = """
import { Resvg } from '@resvg/resvg-js'
import pngToIco from 'png-to-ico'
import fs from 'node:fs'
import path from 'node:path'
const svg=fs.readFileSync('build/prepare.mjs','utf8').match(/const svg = `([^`]+)`/)[1]
const images=[16,24,32,48,64,128,256].map(width=>new Resvg(svg,{font:{loadSystemFonts:false},fitTo:{mode:'width',value:width}}).render().asPng())
fs.writeFileSync(path.join(process.argv[1],'src/settings/app.ico'),await pngToIco(images))
if(!images.at(-1).equals(fs.readFileSync('../receivers/harmony/AppScope/resources/base/media/app_icon.png')))throw Error('Icon identity')
"""
        run(['node', '--input-type=module', '-e', setup, app], pkg)
        run(['node', build / 'build-updater.cjs'], app)
        manifest = read(build / 'generated/runner.json')
        exe = build / 'generated/StarLatitude.Display.exe'
        assert digest(exe) == manifest['displaySha256']
        assert exe.read_bytes()[:2] == b'MZ'
        run(['node', '-e', "const fs=require('node:fs');require('./build/verify-display.cjs')(fs.readFileSync(process.argv[1]),fs.readFileSync(process.argv[2]))", exe, app / 'src/settings/app.ico'], pkg)
        # Inspect an optional archived viewer without starting it. The legacy
        # .NET compiler embeds build timestamps and a new module version ID.
        saved = SAVED / exe.name
        data = {'generatedSha256': digest(exe), 'size': exe.stat().st_size, 'manifestVerified': True,
                'viewerLaunched': False, 'iconMatches256': True, 'embeddedSizes':7}
        if saved.exists():
            data.update(savedSha256=digest(saved), savedBytes=saved.stat().st_size)
        report('windows-verified', data)


def build_harmony(archive, deveco):
    # No signing profiles, USB tools or credentials. Build only source allowlisted above.
    home = ROOT / "out/harmony-tools"
    node = deveco / 'tools/node/node.exe'
    cli = deveco / 'tools/hvigor/bin/hvigorw.js'
    # hvigor rejects non-ASCII project roots, even for a valid source tree.
    # Only the allowlisted unsigned files go to a fresh temporary directory.
    work_parent = OUT if str(OUT).isascii() else Path(tempfile.gettempdir())
    if not str(work_parent).isascii():
        raise ValueError('Set TEMP and TMP to an ASCII-only local temporary directory for hvigor')
    with tempfile.TemporaryDirectory(prefix='star-latitude-harmony-', dir=work_parent) as temp:
        tree = Path(temp)
        with zipfile.ZipFile(archive) as src:
            for rel in HARMONY:
                dst = tree / rel
                dst.parent.mkdir(parents=True, exist_ok=True)
                dst.write_bytes(src.read('receivers/harmony/' + rel))
        sdk = deveco / 'sdk'
        if not str(sdk).isascii():
            # DevEco's restool accepts ASCII-only SDK paths. A temp link to
            # the verified local SDK avoids overwriting or copying the SDK.
            alias = tree / 'local-sdk'
            alias.symlink_to(sdk, target_is_directory=True)
            assert alias.is_symlink() and alias.resolve() == sdk.resolve()
            sdk = alias
        env = {k: v for k, v in os.environ.items() if k.upper() in
               ('SYSTEMROOT','WINDIR','COMSPEC','SYSTEMDRIVE','PATHEXT','PATH','NUMBER_OF_PROCESSORS','PROCESSOR_ARCHITECTURE')}
        env.update(HOME=temp, USERPROFILE=temp, TEMP=temp, TMP=temp, LOCALAPPDATA=temp, APPDATA=temp,
                   HVIGOR_USER_HOME=str(home / '.hvigor'), DEVECO_SDK_HOME=str(sdk),
                   DEVECO_JAVA_HOME=str(deveco / 'jbr'), JAVA_HOME=str(deveco / 'jbr'),
                   npm_config_offline='true', npm_config_cache=str(home / 'npm-cache'),
                   PATH=os.pathsep.join([str(node.parent), str(deveco / 'jbr/bin'),
                                         str(deveco / 'tools/ohpm/bin'), env['PATH']]))
        run([node, cli, '--mode', 'module', '-p', 'product=default', '-p', 'module=entry@default',
             '-p', 'buildMode=debug', 'assembleHap', '--no-daemon'], tree, env)
        files = list((tree / 'entry/build').rglob('*.hap'))
        if len(files) != 1 or 'unsigned' not in files[0].name:
            raise ValueError('Expected one unsigned, non-deployable verification artifact')
        with zipfile.ZipFile(files[0]) as hap:
            assert hap.testzip() is None
            data = json.loads(hap.read('module.json'))
            app = data['app']
            assert app['versionName'] == '0.1.8' and app['versionCode'] == 9
            assert app['bundleName'] == 'app.starlatitude.receiver'
            assert app['minAPIVersion'] == 60000020
            assert [perm['name'] for perm in data['module']['requestPermissions']] == ['ohos.permission.INTERNET', 'ohos.permission.MICROPHONE']
            mic = data['module']['requestPermissions'][1]
            assert mic['usedScene']['abilities'] == ['EntryAbility'] and mic['usedScene']['when'] == 'inuse'
            assert mic.get('reason') or mic.get('reasonId')
        report('harmony-verified', {'sourceSha256': digest(archive), 'signed': False, 'installed': False,
              'devEco':read(deveco/'product-info.json')['version'],
              'sdk':read(deveco/'sdk/default/sdk-pkg.json')['data']['version'],
              **{k: app[k] for k in ['versionName','versionCode','minAPIVersion','targetAPIVersion']}})


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('Do not use -O')
    sys.dont_write_bytecode = True
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--windows', action='store_true')
    parser.add_argument('--mac', action='store_true')
    parser.add_argument('--harmony', action='store_true')
    parser.add_argument('--deveco', type=Path, default=ROOT/'out/harmony-tools/DevEco')
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    if args.mac:
        mac()
    if args.windows:
        windows()
    if args.harmony or not (args.mac or args.windows):
        source = sources()
        if args.harmony:
            build_harmony(source, args.deveco.resolve())
