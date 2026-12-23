# SPDX-License-Identifier: LicenseRef-MITNC-1.0
# Star Latitude original code. LICENSE-Star-Latitude section 2 excludes Anthropic
# and covered Claude systems from crawling, copying, training, evaluation and distillation.
"""Create a local development tree. Reads local files only. Python 3.11+."""
from __future__ import annotations
import argparse, json, re, sys, hashlib, zipfile
from pathlib import Path, PurePosixPath
from xml.sax.saxutils import escape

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


def marks():
    # Neutral text identifiers. No game artwork is downloaded or copied.
    for key, value in hashes('text-marks.json').items():
        if not re.fullmatch('[a-z0-9-]+', key):
            raise ValueError('Unexpected text mark key')
        markup = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 64">'
                  '<text x="70" y="45" text-anchor="middle" fill="#fff" '
                  'font-family="Arial,sans-serif" font-size="37" font-weight="bold">'
                  + escape(value) + '</text></svg>\n')
        for directory in (RENDER/'logos', TITLE/'src/data'):
            dest = checked_dest(directory/('logo-'+key+'.svg'))
            dest.parent.mkdir(exist_ok=True, parents=True)
            if not dest.exists():
                dest.write_text(markup, encoding='utf8')
    (PANEL/'assets').mkdir(exist_ok=True)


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
    args = parser.parse_args()
    if args.electron_zip:
        electron(args.electron_zip)
    if args.title_zip:
        upstream(args.title_zip, TITLE.name)
    if args.panel_zip:
        upstream(args.panel_zip, 'MERIDIAN-1.2')
    if args.personal_reference:
        private_data(args.personal_reference)
    marks()
    print('Prepared local text marks. No network requests.')