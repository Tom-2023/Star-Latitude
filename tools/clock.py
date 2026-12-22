"""Convert the bundled VerseTime CSV data for both displays. GPLv3, see reference/VerseTime/LICENSE."""
import csv
import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
target = root / 'star-big-title-0.3.0/src/data'
reference = root / 'reference/VerseTime/data'

def csv_read(name):
    return list(csv.DictReader((reference / name).open(encoding='utf-8-sig')))

def norm(name):
    return ''.join(c.lower() for c in str(name or '') if c.isalnum())

bodies = {}
for row in csv_read('bodies.csv'):
    try:
        bodies[norm(row['name'])] = dict(name=row['name'], star=norm(row['parentStar']),
            coordinates=[float(row['coordinate'+a]) for a in 'XYZ'],
            quaternion=[float(row['quaternion'+a]) for a in 'WXYZ'],
            radius=float(row['bodyRadius']), rate=float(row['rotationRate']), correction=float(row['rotationCorrection']))
    except ValueError:
        continue
places = {}
for row in csv_read('locations.csv'):
    try:
        places.setdefault(norm(row['name']),[]).append(dict(name=row['name'],type=row['type'],body=norm(row['parentBody']),
            coordinates=[float(row['coordinate'+a]) for a in 'XYZ']))
    except ValueError:
        continue
(target/'verse-time-data.json').write_text(json.dumps(dict(bodies=bodies,places=places),ensure_ascii=False,separators=(',',':')),encoding='utf-8')

sky = root/'MERIDIAN-1.2/app/src/telemetry'
(sky/'clock-table.cjs').write_text('// Converted 2026-12-22 by Star Latitude from VerseTime. See VERSE-TIME-LICENSE.txt\nmodule.exports='+ (target/'verse-time-data.json').read_text(encoding='utf-8')+';\n',encoding='utf-8',newline='\n')
