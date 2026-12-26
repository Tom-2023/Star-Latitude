import json
from pathlib import Path
from ship_names import roster_labels

root = Path(__file__).resolve().parent.parent/'local-inputs'
matrix = json.loads((root / 'rsi-ship-matrix.json').read_text(encoding='utf-8'))['data']
names = json.loads((root / 'ship-terms.json').read_text(encoding='utf8'))['names']
catalog = []
# Canonical UI labels win, but never replace the matrix's measurement or model keys.
names.update(roster_labels())
for ship in matrix:
    if ship.get('production_status') != 'flight-ready' and ship['name'] not in ('Odin','Javelin','Arrastra'):
        continue
    maker = ship.get('manufacturer') or {}
    catalog.append(dict(name=ship['name'].strip(), nameZh=names.get(ship['name'].strip(), ''), status=ship.get('production_status'), manufacturer=maker.get('name', ''),
                        code=maker.get('code', '').lower(), role=ship.get('focus') or ship.get('type'),
                        cargoScu=ship.get('cargocapacity') if ship.get('production_status')=='flight-ready' else None, size=(ship.get('size') or '').title(), source=ship.get('url')))
dest = root.parent / 'MERIDIAN-1.2/app/src/telemetry/ship-catalog.cjs'
dest.write_text('// RSI Ship Matrix. Community names adapted from TheWanderingCitizen/SCCL and local aliases (see local-inputs/ship-terms.json). Cargo is rated capacity.\nmodule.exports = ' + json.dumps(catalog, ensure_ascii=False, indent=2) + ';\n', encoding='utf-8')
print(f'{len(catalog)} profiles, including three future models')
