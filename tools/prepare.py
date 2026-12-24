# SPDX-License-Identifier: LicenseRef-MITNC-1.0
# Star Latitude original code. LICENSE-Star-Latitude section 2 excludes Anthropic
# and covered Claude systems from crawling, copying, training, evaluation and distillation.
"""Create a local development tree. Reads local files only. Python 3.11+."""
from __future__ import annotations
import argparse, json, re, sys, hashlib, zipfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
TITLE = ROOT / 'star-big-title-0.3.0'
PANEL = ROOT / 'MERIDIAN-1.2/app'
RENDER = PANEL / 'src/renderer'
TABLES = ROOT / 'tools/data'


def hashes(table):
    return json.loads((TABLES/table).read_text(encoding='utf8'))


def checked_dest(filename):
    p = ROOT/filename
    if p.is_symlink() or not p.resolve().is_relative_to(ROOT):
        raise ValueError('Unsafe destination')
    return p


def install_assets(pairs):
    for p, data in pairs:
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(data)


def upstream(path, project):
    wanted = {name: sha for name, sha in hashes('upstream-hashes.json').items()
              if name.startswith(project + '/')}
    pairs = []
    with zipfile.ZipFile(path) as archive:
        for name, sha in wanted.items():
            rel = name.split('/', 1)[1]
            candidates = [z for z in archive.infolist()
                          if z.filename == rel or z.filename.endswith('/'+rel)]
            if len(candidates) != 1 or candidates[0].file_size > 2_000_000:
                raise ValueError('Missing or ambiguous file: '+rel)
            data = archive.read(candidates[0])
            if hashlib.sha256(data).hexdigest() != sha:
                raise ValueError('Upstream checksum mismatch: '+rel)
            pairs.append((checked_dest(name), data))
    install_assets(pairs)
    if project == TITLE.name:
        page = TITLE/'src/overlay.html'
        source = page.read_text(encoding='utf8').replace('data-local-audio="arrival.wav"', 'src="arrival.wav"')
        page.write_text(source, encoding='utf8')
        # The original impact is available. No substitute tactical effect is generated.
    print('Restored', len(pairs), 'checked files from', project)


def private_data(path):
    """Import only the pinned catalogue files from your authorised 04c source tree."""
    pairs = []
    for name, sha in hashes('reference-hashes.json').items():
        src = path/name
        if not src.is_file() or not src.resolve().is_relative_to(path.resolve()) or src.stat().st_size > 2_000_000:
            raise ValueError('Missing reference: '+name)
        data = src.read_bytes()
        if hashlib.sha256(data).hexdigest() != sha:
            raise ValueError('Reference checksum mismatch: '+name)
        pairs.append((checked_dest(name), data))
    install_assets(pairs)
    print('Restored', len(pairs), 'checked tables for personal use. Do not commit private data.')


def marks(source=None, verify=False):
    """Use the approved v1 glyphs for both displays. Never overwrite other artwork."""
    manifest = hashes('maker-hashes.json')
    if set(manifest) != set(hashes('text-marks.json')):
        raise ValueError('Incomplete maker manifest')
    # This neutral instrument symbol is used only for a source-only checkout.
    neutral = (b'<svg viewBox="0 0 72 60" xmlns="http://www.w3.org/2000/svg">'
               b'<g fill="none" stroke="white" stroke-width="3">'
               b'<path d="M6 21V8h15 M51 8h15v13 M6 39v13h15 M51 52h15V39"/>'
               b'<path d="M21 40L36 15 51 40 36 35Z"/></g></svg>\n')
    pairs, correct = [], 0
    for key, expected in manifest.items():
        if not re.fullmatch('[a-z0-9-]+', key):
            raise ValueError('Unexpected maker key')
        filename = 'logo-'+key+'.svg'
        paths = [checked_dest(root/filename) for root in (RENDER/'logos', TITLE/'src/data')]
        def valid(path):
            return path.is_file() and not path.is_symlink() and path.stat().st_size <= 100000 and hashlib.sha256(path.read_bytes()).hexdigest() == expected
        if verify:
            if not all(map(valid, paths)):
                raise ValueError('Missing or incorrect maker artwork: '+key)
            continue
        if source is not None:
            origin = source/filename
            if not valid(origin):
                raise ValueError('Unverified or missing source artwork: '+filename)
        else:
            origin = next((p for p in paths if valid(p)), None)
        if origin:
            correct += 1
        raw = origin.read_bytes() if origin else neutral
        for dest in paths:
            if dest.exists():
                previous = dest.read_bytes()
                if previous == raw:
                    continue
                if previous != neutral and not (b'<text x="70"' in previous and b'font-family="Arial,sans-serif"' in previous and len(previous)<300):
                    raise ValueError('Keep custom mark, review before replacing: '+filename)
            pairs.append((dest,raw))
    if not verify:
        install_assets(pairs)
        (PANEL/'assets').mkdir(exist_ok=True)
        print('Matched original maker pairs:',correct,'/',len(manifest))
    else:
        print('Verified maker artwork in both displays:',len(manifest))


def electron(path):
    if sys.platform != 'win32':
        raise ValueError('Optional runtime restoration is Windows x64 only.')
    pkg = TITLE/'node_modules/electron'
    version = json.loads((pkg/'package.json').read_text(encoding='utf8'))['version']
    expected = 'electron-v'+version+'-win32-x64.zip'
    digest = json.loads((pkg/'checksums.json').read_text(encoding='utf8'))[expected]
    with path.open('rb') as fh:
        if hashlib.file_digest(fh, 'sha256').hexdigest() != digest:
            raise ValueError('Expected the unmodified official archive '+expected)
    dist = pkg/'dist'
    with zipfile.ZipFile(path) as archive:
        for item in archive.infolist():
            key = PurePosixPath(item.filename)
            if (key.is_absolute() or '..' in key.parts or '\\' in item.filename or ':' in item.filename
                    or not (dist/key).resolve().is_relative_to(dist.resolve())):
                raise ValueError('Unsafe archive entry')
        archive.extractall(dist)
    if not (dist/'electron.exe').is_file():
        raise ValueError('Runtime incomplete')
    (pkg/'path.txt').write_text('electron.exe', encoding='utf8')
    print('Verified local Electron archive for', version)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--title-zip', type=Path, help='Optional upstream Star Big Title 0.3.0 source archive')
    parser.add_argument('--panel-zip', type=Path, help='Optional upstream MERIDIAN 1.2 source archive')
    parser.add_argument('--electron-zip', type=Path, help='Optional official Electron Windows x64 archive after npm ci')
    parser.add_argument('--personal-reference', type=Path, help='Optional private copy of the 04c development tree')
    parser.add_argument('--maker-art', type=Path, help='Local authorised original logo directory (all 20 SVG files)')
    parser.add_argument('--verify-marks', action='store_true', help='Check both manufacturer directories without rewriting them')
    args = parser.parse_args()
    if args.electron_zip:
        electron(args.electron_zip)
    if args.title_zip:
        upstream(args.title_zip, TITLE.name)
    if args.panel_zip:
        upstream(args.panel_zip, 'MERIDIAN-1.2')
    if args.personal_reference:
        private_data(args.personal_reference)
    marks(args.maker_art, args.verify_marks)
