"""Read-only mission payload and translation checks for sources, staging or zip.

Run with Python 3.10+, Node 20+, and ffmpeg/ffprobe on PATH. No credentials, game files,
network, package extraction or execution of packaged code are needed.
"""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'MERIDIAN-1.2/app/src'
RUNTIME = 'Instruments/runtime/resources/app/src/'
RENDER = 'renderer/'
MEDIA = {
    'strike-voice.mp3': ('7e52790f0cbd68fbb8ea103a44988ede494c6e42269708b35bb084611c96cd95', 83.4),
    'nyx-mira.mp3': ('4e87995413110b90d4af020aad7a9fe0e117a81f77ce4f10d5ae9b3eac48c1ab', 45.2),
}
# Freeze approved audio independently from the source tree and from staging.
# Keep the two historical fingerprints above meaningful even if the list changes.
ORIGINAL = MEDIA


def release_media():
    # Version follows the signed-notes source. No inventory may seed its own hashes.
    notes = json.loads((ROOT / 'star-big-title-0.3.0/src/update-notes.json').read_text(encoding='utf-8-sig'))
    version = notes['version']
    if version not in ('0.5.1', '0.5.2') or version != notes['history'][0]['version']:
        raise ValueError('unexpected release notes version')
    return version


VERSION = release_media()
FLEET = VERSION == '0.5.2'


def approved():
    doc = json.loads(subprocess.check_output(
        ['node', str(ROOT / 'tools/mission-media.cjs'), '--catalog', VERSION], timeout=12))
    if (doc['version'], doc['approvedIn'], doc['codec']) != (VERSION, '0.5.2' if FLEET else '0.5.0', 'mp3'):
        raise ValueError('invalid media catalog')
    files = doc['files']
    if len(files) != (92 if FLEET else 78):
        raise ValueError('wrong number of approved tracks')
    for name, track in files.items():
        if not (re.fullmatch(r'[a-z0-9-]+\.mp3', name)
                and re.fullmatch(r'[a-f0-9]{64}', track['sha256'])
                and track['sampleRate'] == 48000 and track['channels'] == 1
                and track['duration'] > 0 and track['bytes'] > 0):
            raise ValueError('invalid reference track ' + name)
    for name, historical in ORIGINAL.items():
        if (files[name]['sha256'], files[name]['duration']) != historical:
            raise ValueError('historical mix changed ' + name)
    return files


APPROVED = approved()
MEDIA = {name: (item['sha256'], item['duration']) for name, item in APPROVED.items()}

# The package must include live and demonstration dependencies. The phone host
# resolves the client-side visual modules from the demo manifest.
REQUIRED = set('''
    coordinates system-space landmark-relief port-scenes sector atlas-data atlas-ui
    sites-5 station-zh station-guide station-stock station-market field-index
    field-plans field-guides field-tours field-atlas ground ground-data
    story-player strike-hulls strike-scene strike-lines strike-brief
    mission-film mission-film-nyx mission-film-onyx mission-film-hathor
    mission-film-orison command-tour command-tour-spec command-tour-lines
    crew-station ship-presence ship-boot contract-card
'''.split())
WORDS = {
    'coordinates': ['Delamar', '德拉玛'],
    'sites-5': ['Delamar', '德拉玛'],
    'atlas-data': ['列夫斯基', '六角湾', '炽天使', '奥里森'],
    'port-scenes': ['列夫斯基', '德拉玛', 'levski'],
    'station-zh': ['列夫斯基', '六角湾', '炽天使', '奥里森', '武器'],
    'system-space': ['Delamar', 'LandmarkRelief.asteroid', 'belt.heading', 'tau*2.1/360'],
    'strike-brief': ['默瑟将军', '士兵们', 'General Eli Mercer', 'Squad:', '战术打击群', 'v5/strike-voice.mp3'],
    'strike-lines': ['加布 温德尔这个人', '就算剜度把重拳都派来了', '好运 士兵', 'Yes, sir!'],
    'mission-film-nyx': ['尼克斯一', '米拉·凯德', 'Mira Kade', '日落浆果', '海盗', '第一军团', 'v5/nyx-mira.mp3'],
    'mission-film-onyx': ['玛瑙设施', 'onyx'],
    'mission-film-orison': ['奥里森之围', 'Siege of Orison'],
    'mission-film-hathor': ['哈索尔激光平台', 'Hathor orbital laser'],
}


def check(condition, message):
    if not condition:
        raise ValueError(message)


def text(path):
    return path.read_text(encoding='utf-8-sig')


def manifest():
    files = {'mobile-host.cjs', 'panel-session.cjs', 'renderer/v5/mobile-player.js'}
    r = SOURCE / RENDER
    if FLEET:
        files.add('narration.cjs')
    for name in ('index', 'demo', 'mobile'):
        html = text(r / (name + '.html'))
        files.add(RENDER + name + '.html')
        modules = re.findall(r'<script src="(v5/[A-Za-z0-9_-]+\.js)"', html)
        if name != 'mobile':
            for key in REQUIRED:
                check(modules.count('v5/' + key + '.js') == 1, f'{name} missing or duplicate module {key}')
            if FLEET:
                ordered = ['command-tour-fleet', 'command-tour-spec', 'command-tour-lines',
                           'narration-route', 'command-tour']
                modules_052 = ['v5/' + asset + '.js' for asset in ordered]
                check(all(modules.count(k) == 1 for k in modules_052), name + ' missing fleet or narration route')
                positions = [modules.index(k) for k in modules_052]
                check(positions == sorted(positions), name + ' tour or narration order')
            for film in ('nyx', 'onyx', 'orison', 'hathor'):
                check(modules.index('v5/mission-film.js') < modules.index('v5/mission-film-' + film + '.js'),
                      f'{name} bad registration order {film}')
            check('workshop-player.js' not in html and 'workshop-display.js' not in html, 'paused module')
        for asset in re.findall(r'<(?:script|link)\b[^>]*?(?:src|href)="([^"]+)"', html):
            if not asset.startswith('/'):
                check(not asset.startswith(('http:', 'https:', 'file:')), 'nonlocal dependency ' + asset)
                files.add(RENDER + asset)
        for key in ('v5/mission-film.css', 'navigation-motion.css', 'ship-presence.css', 'field-atlas.css'):
            check(f'href="{key}"' in html, f'{name} missing {key}')
    for folder in ('logos', 'fonts', 'landmarks'):
        for item in (r / folder).iterdir():
            if item.is_file() and item.suffix in {'.svg', '.ttf', '.woff2', '.png'}:
                files.add(RENDER + folder + '/' + item.name)
    files.update(RENDER + name for name in ('idle-nyx.webp', 'landmarks/orison.png', 'landmarks/area18.png'))
    check({p.name for p in (r / 'v5').glob('*.mp3')} == set(MEDIA), 'source media list mismatch')
    files.update(RENDER + 'v5/' + name for name in MEDIA)
    for f in files:
        p = SOURCE / f
        check(p.is_file() and p.stat().st_size, 'empty or missing ' + f)
    return sorted(files)


def bilingual(title, rows, count, duration, max_tail=.5):
    cjk = re.compile(r'[一-龥]')
    check(len(rows) == count, title + ' count mismatch')
    previous = 0
    for i, (start, end, zh, en) in enumerate(rows, 1):
        check(previous <= start < end <= duration, f'{title} overlap or range issue {i}')
        check(cjk.search(zh) and re.search('[A-Za-z]', en), f'{title} incomplete subtitle {i}')
        previous = end
    check(0 <= duration - previous < max_tail, title + ' missing end cue')
    return len(rows)


def compiled_captions():
    # Call the same local script generators used by the renderer. Never load JS
    # from the ZIP or staging folder. Their byte hashes are compared separately.
    source = r"""
const assert=require('node:assert/strict'),path=require('node:path')
const dir=process.argv[1],rows={},films={}
const tours=require(path.join(dir,'command-tour-lines.js'))
const current=process.argv[2]==='0.5.2'
assert.equal(tours.ships.length,current?34:27)
if(current){
 const {media,declared}=require(path.join(dir,'../../narration.cjs'))
 const names=require('node:fs').readdirSync(dir).filter(f=>f.endsWith('.mp3')).map(n=>'/v5/'+n).sort()
 assert.equal(names.length,92)
 assert.deepEqual(declared.slice().sort(),names,'mobile media inventory')
 assert.deepEqual([...media].sort(),names,'unavailable mobile narration')
}
for(const ship of tours.ships)for(const role of ['pilot','captain']){
 const times=tours.recording(ship,role),script=tours.script(ship,role)
 assert(times&&script.length===times.length&&times.length>3)
 const key='command-tour-'+ship+(role==='captain'?'':'-pilot')+'.mp3'
 rows[key]={cues:times.map(({startMs,endMs},i)=>[startMs/1000,endMs/1000,script[i].zh,script[i].en])}
}
global.window={SLMissionFilm:{register:(id,film)=>{films[id]=film}}}
for(const id of ['onyx','nyx','orison','hathor'])require(path.join(dir,'mission-film-'+id+'.js'))
function add(film,voice){
 assert.equal(film.voice,'v5/'+voice)
 assert(!rows[voice])
 assert.equal(film.beats[0],0)
 assert(film.beats.every((t,i,a)=>i===0||t>a[i-1]))
 rows[voice]={cues:film.cues,end:film.beats.at(-1)}
}
add(films.nyx,'nyx-mira.mp3')
add(films.orison,'orison-voice.mp3')
add(films.hathor,'hathor-voice.mp3')
assert.equal(window.SLOnyx.scenarios().length,20)
for(const {id} of window.SLOnyx.scenarios()){
 const film=films.onyx.variant(id)
 assert.equal(film.key,id)
 assert.match(film.voice,/^v5\/onyx-[0-9]{2}\.mp3$/)
 add(film,film.voice.slice(3))
}
process.stdout.write(JSON.stringify(rows))
"""
    return json.loads(subprocess.check_output(
        ['node', '-e', source, str(SOURCE / RENDER / 'v5'), VERSION], timeout=10))


def audit_text():
    r = SOURCE / RENDER / 'v5'
    for key, tokens in WORDS.items():
        source = text(r / (key + '.js'))
        for token in tokens:
            check(token in source, key + ' missing marker ' + token)
        check('\ufffd' not in source, key + ' invalid UTF-8 substitution')
    # The host expands tours and Onyx routes at startup. Check explicit paths
    # here, then exercise every route with test-mobile-voice-media.cjs.
    host = text(SOURCE / 'mobile-host.cjs')
    if FLEET:
        check("require('./narration.cjs')" in host and 'media.has(req.url)' in host, 'missing media allowlist gate')
        host = text(SOURCE / 'narration.cjs')
    for name in ('nyx-mira.mp3', 'strike-voice.mp3', 'orison-voice.mp3', 'hathor-voice.mp3'):
        check('/v5/' + name in host, 'mobile voice endpoint missing ' + name)
    qv = json.loads(text(r / 'strike-lines.js').split('SLBriefLines=', 1)[1].strip().removesuffix(';'))
    check({line[2] for line in qv} == {'M', 'S'}, 'missing player response or general')
    rows = [(a / 1000, b / 1000, zh, en) for a, b, speaker, en, zh in qv]
    result = {'QV': bilingual('QV', rows, 33, MEDIA['strike-voice.mp3'][1])}
    captions = compiled_captions()
    check(set(captions) == set(MEDIA) - {'strike-voice.mp3'}, 'subtitle / audio manifest mismatch')
    singles = {'nyx-mira.mp3': ('Nyx I', 13, 0), 'orison-voice.mp3': ('Orison', 32, .27),
               'hathor-voice.mp3': ('Hathor', 20, 1.14)}
    for name, track in captions.items():
        duration, cues = MEDIA[name][1], track['cues']
        if name.startswith('command-tour-'):
            label, count, tail = 'Ship tours', len(cues), .18
        else:
            check(abs(track['end'] - duration) < .002, 'scene / sound length ' + name)
            label, count, tail = singles.get(name, ('Onyx', len(cues), .54))
        check(cues and abs(duration - cues[-1][1] - tail) < .002, 'subtitle trailing gap ' + name)
        n = bilingual(name, cues, count, duration, tail + .002)
        result[label] = result.get(label, 0) + n
    check(result['Ship tours'] == (1022 if FLEET else 800) and result['Onyx'] == 349, 'unexpected route cue counts')
    return result


def decode(path):
    def run(*args):
        return subprocess.check_output([*args, str(path)], stderr=subprocess.PIPE, timeout=30)
    data = json.loads(run('ffprobe', '-v', 'error', '-show_entries',
                           'stream=codec_name,sample_rate,channels,duration', '-of', 'json'))
    check(len(data['streams']) == 1, 'not a single audio stream ' + path.name)
    stream = data['streams'][0]
    check(stream['codec_name'] == 'mp3', 'invalid codec ' + path.name)
    check(int(stream['sample_rate']) == 48000 and stream['channels'] == 1, 'audio format ' + path.name)
    check(abs(float(stream['duration']) - MEDIA[path.name][1]) < .002, 'audio length ' + path.name)
    return float(stream['duration'])


def media():
    result = {}
    for name, (digest, _) in MEDIA.items():
        p = SOURCE / RENDER / 'v5' / name
        check(p.stat().st_size == APPROVED[name]['bytes'], 'track size ' + name)
        check(sha256(p.read_bytes()).hexdigest() == digest, 'unapproved voice mix ' + name)
        result[name] = decode(p)
    for p in [SOURCE / RENDER / 'v5' / name for name in MEDIA] + [SOURCE / RENDER / 'landmarks' / (name + '.png') for name in ('orison', 'area18')]:
        subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-xerror', '-i', str(p), '-f', 'null', '-'],
                       check=True, timeout=30, stderr=subprocess.PIPE)
    return result


def compare_directory(folder, digests):
    check({p.name for p in (folder / RUNTIME / 'renderer/v5').glob('*.mp3')} == set(MEDIA),
          'stage media list mismatch')
    for key, digest in digests.items():
        path = folder / RUNTIME / key
        check(path.is_file(), 'stage missing ' + key)
        check(sha256(path.read_bytes()).hexdigest() == digest, 'stage drift ' + key)
    return len(digests)


def compare_zip(path, digests):
    with ZipFile(path) as archive:
        names = archive.namelist()
        check(len(names) == len(set(names)), 'duplicate archive filename')
        roots = [key.removesuffix('SHA256.txt') for key in names
                 if key.endswith('/SHA256.txt') and key.count('/') == 1]
        check(len(roots) == 1, 'expected one top-level SHA256.txt')
        root = roots[0]
        prefix = root + RUNTIME + 'renderer/v5/'
        check({n[len(prefix):] for n in names if n.startswith(prefix) and n.endswith('.mp3')} == set(MEDIA),
              'zip media list mismatch')
        sums = dict()
        for line in archive.read(root + 'SHA256.txt').decode('utf-8-sig').splitlines():
            expected, key = line.split('  ', 1)
            check(key not in sums, 'duplicate digest row ' + key)
            sums[key] = expected
        for key, digest in digests.items():
            rel = RUNTIME + key
            check(sums.get(rel) == digest, 'digest list mismatch ' + key)
            info = archive.getinfo(root + rel)
            check(info.file_size == (SOURCE / key).stat().st_size, 'size mismatch ' + key)
            check(sha256(archive.read(info)).hexdigest() == digest, 'zip drift ' + key)
    return len(digests)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path)
    parser.add_argument('--zip', type=Path)
    parser.add_argument('--json', action='store_true')
    args = parser.parse_args()
    files = manifest()
    report = dict(version=VERSION, files=len(files), media=media(), bilingual=audit_text())
    digests = {key: sha256((SOURCE / key).read_bytes()).hexdigest() for key in files}
    if args.dist:
        report['staged'] = compare_directory(args.dist, digests)
    if args.zip:
        report['zipped'] = compare_zip(args.zip, digests)
    if args.json:
        report['sha256'] = digests
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
