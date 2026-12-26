"""Check ship catalogue and station generator names using in-memory UEX-shaped fixtures."""
from pathlib import Path
from runpy import run_path
import json
import ship_names as names

def run():
    rows, _ = names.read_data(names.ROSTER, 'const FlightRoster=')
    catalog, _ = names.read_data(names.CATALOG, 'module.exports=')
    stock, _ = names.read_data(names.STOCK, 'const SLStationStock=')
    labels = names.roster_labels()
    assert len(labels) == len(rows)
    assert all(labels[s["name"]] == s["nameZh"] for s in catalog if s['name'] in labels)
    vehicles={tuple(stock["products"][r[0]]) for site in stock["sites"].values()
              for kind in ("rent","ships") for r in site.get(kind,[])}
    # Model and class identity outside the vehicle records must stay separate.
    extras = {(q["name"],q["zh"]) for q in rows}
    extras.update((q['classLabel']['name'],q['classLabel']['zh']) for q in rows if q.get('classLabel'))
    cases=sorted(vehicles|extras)
    data={}
    for i,site in enumerate(stock["sites"]):
        system, place = site.split("/", 1)
        data.setdefault("terminals",[]).append(dict(id=i, name="Fixture shop",space_station_name=place,
            star_system_name=system,is_available_live=True,is_visible=True,is_player_owned=False))
    data["vehicles_purchases_prices_all"]=[dict(id_terminal=0,vehicle_name=name,price_buy=1)for name,_ in cases]
    data["vehicles_rentals_prices_all"]=[dict(id_terminal=0,vehicle_name=name,price_rent=1)for name,_ in cases]
    data["items_prices_all"]=[dict(id_terminal=i % len(stock["sites"]),id_category=18,
                                  item_name=f"item_{i}" if i else "Shiv",price_buy=1)for i in range(1024)]
    data["commodities_prices_all"]=[dict(id_terminal=0,commodity_name="Hydrogen",price_buy=1,price_sell=1)]
    class Entry:
        def __init__(self,key):
            self.key=key
        def read_bytes(self):
            return json.dumps(dict(status="ok",data=data[self.key])).encode()
    class Fixture:
        def __truediv__(self,file):
            return Entry(Path(file).stem)
    build=run_path(str(Path(__file__).with_name('station-stock.py')))["build"]
    output=build(Fixture(),names.V5)
    bag=set(map(tuple,output["products"]))
    diff=set(cases)-bag
    assert not diff, [(en,zh,[v for k,v in bag if k==en]) for en,zh in sorted(diff)]
    assert ("Shiv","")in bag and ("Shiv","锈刃")in bag
    print(len(vehicles),"UEX products,",len(cases),"English identifiers,",len(labels),"roster labels")
if __name__=="__main__":
    run()
