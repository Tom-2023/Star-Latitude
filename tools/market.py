import html
import csv
import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent/'local-inputs'
target = root.parent / 'star-big-title-0.3.0/src/data'
reference = root.parent / 'reference/VerseTime/data'

def read(name):
    return json.loads((root / f'uex-{name}.json').read_text(encoding='utf-8'))['data']

def csv_read(name):
    return list(csv.DictReader((reference / name).open(encoding='utf-8-sig')))

def norm(name):
    return ''.join(c.lower() for c in str(name or '') if c.isalnum())

vehicles = {v['id']:v for v in read('vehicles')}
terminals = {t['id']:t for t in read('terminals') if t.get('is_available_live')}
dealers = {}
for sale in read('vehicles_purchases_prices_all'):
    t = terminals.get(sale['id_terminal'])
    v = vehicles.get(sale['id_vehicle'])
    if not t or not v or not v.get('is_spaceship') or not sale.get('price_buy'):
        continue
    d = dealers.setdefault(t['id'],dict(name=t['name'],site=t['city_name'] or t['space_station_name'],
        system=t['star_system_name'],planet=t['planet_name'],version=t.get('game_version'),brands={},ships=[]))
    brand = html.unescape(v.get('company_name') or 'Unknown')
    d['brands'][brand] = d['brands'].get(brand,0)+1
    d['ships'].append(dict(name=html.unescape(v['name_full']),brand=brand))
for terminal_id,dealer in dealers.items():
    version_file=root/f'uex-terminal-{terminal_id}.json'
    if version_file.exists():
        rows=json.loads(version_file.read_text(encoding='utf-8'))['data']
        dealer['version']=', '.join(sorted({r['game_version'] for r in rows if r.get('game_version')}))

owners={'hurston':'Hurston Dynamics','crusader':'Crusader Industries','arccorp':'ArcCorp','microtech':'microTech'}
index = []
for category in ['star_systems','planets','moons','cities','space_stations','outposts','poi']:
    for x in read(category):
        if not x.get('is_available_live'):
            continue
        planet = x.get('planet_name') or (x['name'] if category=='planets' else None)
        sys = x.get('star_system_name') or (x['name'] if category=='star_systems' else None)
        matches = [d for d in dealers.values() if (category=='planets' and norm(d['planet'])==norm(planet) and norm(d['system'])==norm(sys)) or (category in ('cities','space_stations') and norm(d['site'])==norm(x['name']) and norm(d['system'])==norm(sys))]
        index.append(dict(name=x['name'],category=category,system=sys,planet=planet,moon=x.get('moon_name'),
          owner=owners.get(norm(planet)) if norm(sys)=='stanton' else None,faction=x.get('faction_name'),
          dealers=[d['name']+' ('+str(d['version'] or '版本未知')+')' for d in matches],brands=sorted({b for d in matches for b in d['brands']})))
if not any(norm(x['name'])=='nyxi' for x in index):
    index.append(dict(name='Nyx I',category='planets',system='Nyx',planet='Nyx I',moon=None,owner=None,faction=None,dealers=[],brands=[]))
(target/'location-industry-data.json').write_text(json.dumps(dict(owners=owners,sites=index,dealers=list(dealers.values())),ensure_ascii=False,separators=(',',':')),encoding='utf-8')
with (root/'地点归属与售船点.csv').open('w',encoding='utf-8-sig',newline='') as f:
    writer=csv.DictWriter(f,fieldnames=['name','category','system','planet','moon','owner','faction','dealers','brands'])
    writer.writeheader()
    for row in index:
        writer.writerow({**row,'dealers':' | '.join(row['dealers']) or '暂无核验记录','brands':' | '.join(row['brands']) or '暂无核验记录'})
print(f'{len(bodies)} bodies, {sum(map(len,places.values()))} clock sites, {len(index)} location entries, {len(dealers)} dealers')
