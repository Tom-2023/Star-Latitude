import csv
import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent/'local-inputs'
locs = list(csv.DictReader((root.parent / 'reference/VerseTime/data/locations.csv').open(encoding='utf-8-sig')))
def key(name):
    return ''.join(c.lower() for c in name if c.isalnum())

coords = {}
for row in locs:
    try:
        coords[key(row['name'])] = dict(body=row['parentBody'], xyz=[float(row[f'coordinate{a}']) for a in 'XYZ'])
    except ValueError:
        continue

stations = []
for source in ('space_stations', 'cities'):
    rows = json.loads((root / f'uex-{source}.json').read_text(encoding='utf-8'))['data']
    for row in rows:
        if not row.get('is_available_live') or not row.get('has_repair') or not row.get('is_landable'):
            continue
        pad = (row.get('pad_types') or '').split(',')
        if row['name'] in ('Area 18','Orison','New Babbage','Lorville'):
            pad = ['S','M','L','XL']  # Verified XL hangars at the four major city spaceports.
        elif row['name'] == 'Levski':
            pad = ['S','M','L']
        stations.append(dict(name=row['name'], system=row['star_system_name'], body='Delamar' if row['name']=='Levski' else row.get('planet_name'),
                             pads=[p for p in pad if p], docking=bool(row.get('has_docking_port')),
                             refuel=bool(row.get('has_refuel')), coords=coords.get(key(row['name']))))

dest = root.parent / 'MERIDIAN-1.2/app/src/telemetry/service-catalog.cjs'
dest.write_text('// UEX live landable repair facilities and VerseTime reference coordinates.\nmodule.exports = ' + json.dumps(dict(stations=stations,coords=coords),ensure_ascii=False,separators=(',',':')) + ';\n',encoding='utf-8')
print(f'{len(stations)} repair facilities; {len(coords)} reference locations')
