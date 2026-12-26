# Offline by default. Only --fetch downloads pinned assets, without running npm scripts.
import argparse
import hashlib
import json
import tempfile
import tarfile
from pathlib import Path
BASE = Path(__file__).resolve().parents[1]
APP = BASE / 'MERIDIAN-1.2/app'
DEST = APP / 'assets/news-engine'
LOCK = json.loads((APP / 'src/news-translation.json').read_text(encoding='utf8'))

def read_checked(path, row):
    data = path.read_bytes()
    if len(data) != row.get('size', len(data)) or hashlib.sha256(data).hexdigest() != row['sha256']:
        raise ValueError('Unexpected dependency: ' + str(path.name))
    return data

def acquire(src):
    from urllib.request import urlopen
    from urllib.parse import urlsplit
    src.mkdir(parents=True,exist_ok=True)
    for name,row in [('engine.tgz', LOCK['engine']),*LOCK['files'].items()]:
        dest=src/name
        if dest.parent!=src or dest.is_symlink():
            raise ValueError(name)
        if dest.exists():
            read_checked(dest,row)
            continue
        url=row['url']
        host='registry.npmjs.org' if name=='engine.tgz' else 'firefox-settings-attachments.cdn.mozilla.net'
        if urlsplit(url).scheme!='https' or urlsplit(url).netloc!=host:
            raise ValueError('Source outside the pinned site')
        cap=row.get('size',16000000)
        with urlopen(url,timeout=60) as response:
            if urlsplit(response.url).scheme!='https' or urlsplit(response.url).netloc!=host:
                raise ValueError('Source redirected')
            data=response.read(cap+1)
        if len(data)>cap or len(data)!=row.get('size',len(data)) or hashlib.sha256(data).hexdigest()!=row['sha256']:
            raise ValueError('Bad size or digest for '+name)
        with tempfile.NamedTemporaryFile(dir=src,delete=False) as p:
            p.write(data)
        Path(p.name).replace(dest)

def stage(src):
    tgz = src / 'engine.tgz'
    read_checked(tgz, LOCK['engine'])
    files = {name: read_checked(src/name, row) for name, row in LOCK['files'].items()}
    with tarfile.open(tgz, 'r:gz') as tar:
        for name in ('translator-worker.js', 'bergamot-translator-worker.js', 'bergamot-translator-worker.wasm'):
            files[name] = tar.extractfile('package/worker/' + name).read()
    worker = files['translator-worker.js'].decode('utf-8')
    # Keep the full worker source (MPL 2.0) with these marked modifications.
    # A single headline at a time needs much less workspace than a web page.
    for a, b in [('readFile(url.pathname)', 'readFile(url)'),
                 ('new URL(' + chr(96) + 'file://$'+'{__filename}' + chr(96) + ')', "require('node:url').pathToFileURL(__filename)"),
                 ('workspace: 128', 'workspace: 24'), ('mini-batch-words: 1024', 'mini-batch-words: 128'),
                 ('max-length-break: 128', 'max-length-break: 56')]:
        if worker.count(a) != 1:
            raise ValueError(a)
        worker = worker.replace(a,b)
    # Export just the local class. No remote procedure dispatcher is required.
    marker = 'const worker = new BergamotTranslatorWorker();'
    if worker.count(marker)!=1:
        raise ValueError('Worker class not found')
    worker = worker.split(marker)[0] + 'module.exports = BergamotTranslatorWorker;\n'
    files['translator-worker.js'] = ('// BrowserMT 0.4.9 MPL-2.0. Modified by Star Latitude: local class export, Windows paths and smaller batch/workspace. See licenses.\n'+worker).encode()
    files['package.json'] = b'{"type":"commonjs","private":true}\n'
    DEST.mkdir(parents=True, exist_ok=True)
    for name, data in files.items():
        path = DEST / name
        if path.parent != DEST or path.is_symlink():
            raise ValueError(name)
        if not path.exists() or path.read_bytes()!=data:
            path.write_bytes(data)
    print('Translation kit',len(files),'files',sum(map(len,files.values())),'bytes')

if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--source', type=Path, default=BASE/'out/sources/zh-news')
    parser.add_argument('--fetch', action='store_true', help='Acquire missing dependencies using the checked-in digest list')
    args=parser.parse_args()
    if args.fetch:
        acquire(args.source)
    stage(args.source)
