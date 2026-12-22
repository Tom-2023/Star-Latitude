"""Package the reviewed Windows distribution. This tool cannot sign or publish it."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
from zipfile import ZipFile, ZIP_DEFLATED

from assemble import BASE, OUT, assemble, digest

FILES = (
    'Star Latitude.exe', 'StarLatitude.release', 'resources/app.asar',
    'resources/StarLatitude.Update.exe',
    'Instruments/runtime/resources/app/src/panel-session.cjs',
    'Instruments/runtime/resources/app/src/renderer/v5/arms-core.js',
    'Instruments/runtime/resources/app/src/renderer/v5/field-index.js',
    'Instruments/runtime/resources/app/src/renderer/v5/field-guides.js',
    'Instruments/runtime/resources/app/src/renderer/v5/field-tours.js',
    'Notices/MERIDIAN-1.2/NOTICE', 'Notices/NOTICE', 'Notices/SOURCES.md',
    'Notices/docs/UPDATES.md', 'Notices/docs/TESTING.md', 'Notices/CHANGELOG.md',
    'Notices/star-big-title-0.3.0/sdk/LICENSE', 'Notices/star-big-title-0.3.0/sdk/NOTICE'
)


def inventory(folder):
    names = {}
    for p in sorted(folder.rglob('*')):
        link = p.is_symlink() or (hasattr(p, 'is_junction') and p.is_junction())
        if link or not p.resolve().is_relative_to(folder.resolve()):
            raise ValueError('Linked file in distribution')
        if p.is_dir():
            continue
        name = p.relative_to(folder).as_posix()
        if not p.is_file() or p.stat().st_size >= 768 * 1024 * 1024:
            raise ValueError('Unsupported file: ' + name)
        if re.search(r'(?:^|/)(?:\.git|\.env(?:\..*)?|\.npmrc|research|local-inputs)(?:$|/)|\.(?:tmp|log|jsonl|db|apk|p12|pfx|keystore|jks|key|dmp|dpapi|pem|bak|zip|sqlite)$', name, re.I):
            raise ValueError('Unexpected local file: ' + name)
        if name.casefold() in names or any(x.endswith((' ', '.', '~')) for x in name.split('/')):
            raise ValueError('Unsafe name: ' + name)
        names[name.casefold()] = name
    if len(names) >= 29999 or not set(FILES).issubset(names.values()):
        raise ValueError('Incomplete or oversized distribution')
    renderer = folder/'Instruments/runtime/resources/app/src/renderer'
    placeholder = (renderer/'v5/field-plans.js').read_text(encoding='utf8')
    body = [line.strip() for line in placeholder.splitlines() if line and not line.startswith('//')]
    if body != ['window.FieldPlans={};']:
        raise ValueError('Distribute only hand-authored wayfinding layers')
    for page in ('index.html', 'demo.html'):
        scripts = re.findall(r'<script src="(v5/[a-zA-Z0-9_-]+\.js)"', (renderer/page).read_text(encoding='utf8'))
        if 'v5/field-guides.js' not in scripts or any(not (renderer/s).is_file() for s in scripts):
            raise ValueError('Missing panel asset in ' + page)
    return sorted(names.values())


def bundle(revision):
    if not re.fullmatch('[a-f0-9]{40}', revision):
        raise ValueError('Source revision must be a full git commit')
    subprocess.run(['node', 'tools/notes.cjs', '--check'], cwd=BASE, check=True)
    cfg = json.loads((BASE/'star-big-title-0.3.0/src/update-notes.json').read_text(encoding='utf8'))
    version = cfg['version']
    base = 'Star-Latitude-' + version + '-win-x64'
    folder = OUT/base
    archive = OUT/(base+'.zip')
    if archive.exists() or archive.is_symlink():
        raise FileExistsError(archive)
    assemble(base, False)
    (folder/'StarLatitude.release').write_bytes(
        (cfg['project']+'\n'+version+'\n'+revision+'\n').encode('ascii'))
    entries = inventory(folder)
    sums = {name: digest(folder/name) for name in entries}
    with (folder/'SHA256.txt').open('x', encoding='utf8', newline='\n') as stream:
        for name, sha in sums.items():
            stream.write(sha+'  '+name+'\n')
    sums['SHA256.txt'] = digest(folder/'SHA256.txt')
    with ZipFile(archive, 'x', ZIP_DEFLATED, compresslevel=5, allowZip64=False) as z:
        for name in sorted(sums):
            z.write(folder/name, base+'/'+name)
    with ZipFile(archive) as z:
        if len(z.infolist()) != len(sums):
            raise ValueError('Incomplete archive')
        for name, expected in sums.items():
            with z.open(base+'/'+name) as stream:
                if hashlib.file_digest(stream, 'sha256').hexdigest() != expected:
                    raise ValueError('Zip mismatch: ' + name)
    print(archive.name, len(sums), 'verified files', digest(archive))


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('commit')
    bundle(args.parse_args().commit)
