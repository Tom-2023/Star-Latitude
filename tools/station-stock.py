"""Rebuild the offline UEX store index from API 2.0 JSON exports. See SOURCES.md."""
import sys, json, re, html, unicodedata
from pathlib import Path

def build(db, v):
    def read(name):
        data = json.loads((db / (name + '.json')).read_bytes())
        if data.get('status') != 'ok' or not data.get('data'):
            raise ValueError(name)
        return data['data']
    def clean(s):
        return re.sub(r'\s+', ' ', html.unescape(s or '')).strip()
    def key(s):
        return re.sub('[^a-z0-9]', '', unicodedata.normalize('NFKD', s).lower())
    def js(name, marker):
        file = (v / name).read_text('utf-8')
        return json.JSONDecoder().raw_decode(file[file.index(marker):])[0]
    fleet = js('flight-roster.js', '[{"id"')
    # UEX names are English. Never collapse a translated search alias to its
    # model-number fragment (for example, P-72 翡翠绿 must not overwrite P-72).
    ships = {key(s):f['zh'] for f in fleet for s in [f['name'], *f.get('aliases',[])]
             if s and not re.search(r"[\u3400-\u9fff]",s) and key(s)}
    for f in fleet:
        if alt := f.get('classLabel'):
            ships[key(alt['name'])] = alt['zh']
    atlas = js('atlas-data.js', '{"points"')
    grid, kiosks, products, terminals, products_by_key = {},[],[],{}, {}
    for o in read('terminals'):
        if not (o['is_available_live'] and o['is_visible']) or o['is_player_owned']:
            continue
        site = o['space_station_name'] or o['city_name']
        if not site or not o['star_system_name']:
            continue
        site = re.sub(r' Gateway \((?:Nyx|Stanton|Pyro)\)$', ' Gateway', site)
        site = {'Green Imperial Housing Exchange':'Grim HEX','Checkmate Station':'Checkmate','Area 18':'Area18'}.get(site,site)
        sysname = o['star_system_name'].lower()
        if sysname not in ('nyx','pyro','stanton'):
            continue
        name = sysname + '/' + clean(site)
        if o.get('outpost_name'):
            continue
        terminals[o['id']] = (name,len(kiosks))
        kiosks.append(clean(o['name']))
    def add(t, cat, product, cost, stamp, zh='',qty=None):
        if t not in terminals or not product or not cost or not 0 < cost < 10**11:
            return
        place,shop = terminals[t]
        label = (clean(product), clean(zh))
        if label not in products_by_key:
            products_by_key[label]=len(products)
            products.append(list(label))
        row=[products_by_key[label], shop, cost, int(stamp or 0)//86400]
        if qty is not None and isinstance(qty,(float,int)) and 0 <= qty < 10**8:
            row.append(qty)
        grid.setdefault(place,{}).setdefault(cat,[]).append(row)
    for endpoint,cat,field in [('vehicles_purchases_prices_all','ships','price_buy'),('vehicles_rentals_prices_all','rent','price_rent')]:
        for q in read(endpoint):
            name = clean(q['vehicle_name'])
            add(q['id_terminal'],cat,name,q[field],q.get('date_modified'),ships.get(key(name)))
    for row in read('items_prices_all'):
        k=row['id_category']
        name=clean(row['item_name'])
        if k in (34,70) or (k==17 and re.search(r'\b(magazine|ammo|cartridge|rounds?|battery|mag|ammunition)\b', name, re.I)):
            cat='ammo'
        elif k in (18,32,35):
            cat='arms'
        elif k in (17,19,21,22,23,25,26,28,29,30,31,33,67,74,82,83,86,90,109,110):
            cat='parts'
        else:
            cat='more'
        add(row['id_terminal'],cat,name,row['price_buy'],row.get('date_modified'))
    for row in read('commodities_prices_all'):
        for mode in ('buy','sell'):
            n = clean(row['commodity_name'])
            add(row['id_terminal'],mode,n,row['price_'+mode],row.get('date_modified'),atlas['language'].get(n),row.get('scu_buy') if mode=='buy' else None)
    for site, cats in grid.items():
        for cat, rows in cats.items():
            rows.sort(key=lambda x:(products[x[0]][0].lower(),x[2],x[1]))
    required=('stanton/Orison','stanton/Lorville','stanton/Area18','stanton/New Babbage','nyx/Levski','stanton/Grim HEX','pyro/Checkmate')
    if not all(grid.get(n) for n in required) or len(grid)<35 or len(products)<1000:
        raise ValueError('Incomplete snapshot, keep previous copy')
    return dict(products=products,shops=kiosks,sites=grid)
if __name__=='__main__':
    base=Path(__file__).resolve().parents[1]/'MERIDIAN-1.2/app/src/renderer/v5'
    out=build(Path(sys.argv[1]),base)
    print(len(out['sites']),'locations;',len(out['products']),'named products')
    target=base/'station-stock.js'
    tmp=target.with_suffix('.tmp')
    tmp.write_text('// UEX Corp API 2.0 · offline reference, see SOURCES.md\nconst SLStationStock='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
    tmp.replace(target)
