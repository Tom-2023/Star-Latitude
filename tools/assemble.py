# SPDX-License-Identifier: LicenseRef-MITNC-1.0
# Star Latitude original code. LICENSE-Star-Latitude section 2 excludes Anthropic
# and covered Claude systems from crawling, copying, training, evaluation and distillation.
"""Assemble a new local Windows folder from the two independently built components."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess

BASE = Path(__file__).resolve().parents[1]
WIN = BASE/'star-big-title-0.3.0/dist/win-unpacked'
APP = BASE/'MERIDIAN-1.2/app'
OUT = BASE/'out'
APK = '星纬-安卓测试版-0.2.1-14.apk'


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def checked_apk():
    apk = OUT/APK
    if apk.is_symlink() or not apk.is_file():
        raise ValueError('Build the Android companion first.')
    expected = apk.with_suffix('.apk.sha256').read_text(encoding='utf8').split()[0]
    if digest(apk) != expected:
        raise ValueError('Local APK checksum mismatch')
    java = Path(os.environ['JAVA_HOME'])/'bin/java.exe'
    sdk = Path(os.environ['ANDROID_HOME'])
    tools = Path(os.environ.get('ANDROID_TOOLS', sdk/'build-tools/36.0.0'))
    subprocess.run([java, '-jar', tools/'lib/apksigner.jar', 'verify', '--verbose', apk], check=True)
    return expected


def assemble(name, android):
    if not re.fullmatch(r'[A-Za-z0-9](?:[A-Za-z0-9-]|\.(?=[A-Za-z0-9])){0,63}', name):
        raise ValueError('Use a new name with letters, numbers, dots or hyphens.')
    dist = OUT/name
    if OUT.is_symlink() or not dist.resolve().is_relative_to(BASE) or dist.exists():
        raise FileExistsError('Select a fresh directory inside out/ with --name')
    for f in (WIN/'Star Latitude.exe', WIN/'resources/app.asar', WIN/'resources/StarLatitude.Update.exe',
              APP/'assets/icon.png', APP/'src/panel-session.cjs',
              APP/'node_modules/qrcode-terminal/package.json', APP/'node_modules/ws/package.json'):
        if not f.is_file():
            raise FileNotFoundError(f)
    verified = checked_apk() if android else None
    shutil.copytree(WIN, dist)
    target = dist/'Instruments/runtime/resources/app'
    target.mkdir(parents=True)
    for manifest in ('package.json','package-lock.json'):
        shutil.copy2(APP/manifest, target/manifest)
    pkg = json.loads((target/'package.json').read_text(encoding='utf8'))
    pkg.update(name='star-latitude-instruments', productName='Star Latitude Panels', description='Instrument displays based on MERIDIAN 1.2')
    pkg.pop('scripts', None)
    (target/'package.json').write_text(json.dumps(pkg,indent=2)+'\n',encoding='utf8')
    ignored = shutil.ignore_patterns('.git', '.env*', '.npmrc', '*.log', '*.key', '*.keystore',
                                    '*.p12', '*.jks', '*.keypass', '.cache', '.bin', 'workshop-player.js', 'workshop-display.js')
    for name in ('src', 'assets', 'licenses'):
        shutil.copytree(APP/name, target/name, ignore=ignored)
    # The panel has only runtime dependencies. Include only locked package directories.
    packages = json.loads((APP/'package-lock.json').read_text(encoding='utf8'))['packages']
    for name, meta in packages.items():
        if not name.startswith('node_modules/') or meta.get('dev'):
            continue
        src = APP/name
        if not src.is_dir() and meta.get('optional'):
            continue
        if not src.resolve().is_relative_to((APP/'node_modules').resolve()) or src.is_symlink():
            raise ValueError('Unexpected dependency location')
        if not (src/'package.json').is_file():
            raise FileNotFoundError(src)
        shutil.copytree(src, target/name, ignore=shutil.ignore_patterns('node_modules','.npmrc','.git','*.log'))
    notes = dist/'Notices'
    for filename in ('LICENSE', 'LICENSE-Star-Latitude', 'NOTICE', 'SOURCES.md', 'CHANGELOG.md', 'reference/Quantum-LICENSE.txt', 'docs/MODIFICATIONS.md', 'docs/USAGE.md', 'docs/VEHICLES.md', 'docs/UPDATES.md', 'docs/0.5.1-hotfix.zh-CN.md', 'docs/0.5.2-beta.zh-CN.md', 'docs/TESTING.md',
                     'docs/system-visual-audit.md', 'docs/freight-grid-audit.md', 'tools/title-cc0.json',
                     'star-big-title-0.3.0/sdk/LICENSE', 'star-big-title-0.3.0/sdk/NOTICE',
                     'star-big-title-0.3.0/LICENSE', 'star-big-title-0.3.0/THIRD_PARTY_NOTICES.txt',
                     'star-big-title-0.3.0/src/settings/LICENSES.txt',
                     'MERIDIAN-1.2/LICENSE', 'MERIDIAN-1.2/NOTICE', 'MERIDIAN-1.2/TRADEMARK.md',
                     'MERIDIAN-1.2/THIRD_PARTY.md', 'tools/clock.py'):
        (notes/filename).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(BASE/filename, notes/filename)
    shutil.copy2(BASE/'docs/READ-FIRST.txt', dist/'先读我 - Read me.txt')
    shutil.copytree(BASE/'reference/VerseTime', notes/'reference/VerseTime')
    if verified:
        shutil.copy2(OUT/APK, dist/APK)
        if digest(dist/APK) != verified:
            raise ValueError('APK changed during copy')
        code = target/'src/companion-download.cjs'
        js, n = re.subn(r"const apkHash='[a-f0-9]{64}';", "const apkHash='"+verified+"';",
                        code.read_bytes().decode('utf8'))
        if n != 1 or APK not in js:
            raise ValueError('Unexpected companion download module')
        # Preserve the source newlines when injecting the locally verified digest.
        code.write_bytes(js.encode('utf8'))
        shutil.copytree(BASE/'Android-Star-Latitude/assets', notes/'Android')
    print(dist/'Star Latitude.exe')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--android', action='store_true', help='Include your locally built and signed APK')
    parser.add_argument('--name', default='Star-Latitude', help='Fresh folder name inside out/')
    args = parser.parse_args()
    assemble(args.name, args.android)
