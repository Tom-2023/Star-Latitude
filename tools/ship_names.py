"""Audit Chinese fleet names offline and apply only the reviewed display edits.

No calls to game memory, remote servers or packed assets. No edits to personal
settings. An optional local translation file is only used to compare short labels.
The project IDs, className values and shop indices are deliberately immutable.
"""
import argparse
import copy
import csv
import io
import json
from pathlib import Path
import re
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "MERIDIAN-1.2/app/src"
V5 = SRC / "renderer/v5"
ROSTER = V5 / "flight-roster.js"
CATALOG = SRC / "telemetry/ship-catalog.cjs"
STOCK = V5 / "station-stock.js"

# Only reviewed replacements, keyed by model id. A source update to an
# unfamiliar Chinese name must be reviewed instead of silently overwritten.
LABELS = {
    "f7cmsuperhornetheartseekermki": ("F7C-M 超级大黄蜂 追心者 Mk I", "F7C-M 超级大黄蜂 寻心者 Mk I"),
    "gladiuspirateedition": ("短剑 海盗版 版", "短剑 海盗版"),
    "khartual": ("卡图-al", "卡图"),
    "prowlerutility": ("徘徊者 工具", "徘徊者 多功能"),
    "c8rpisces": ("C8R 双鱼座", "C8R 双鱼座 救护"),
    "argomolecarbonedition": ("鼹鼠 碳黑", "鼹鼠 炭黑"),
    "cutterscout": ("小刀 侦察兵", "小刀 侦察"),
    "ironcladassault": ("铁甲突击型", "铁甲突袭"),
    "fortune": ("财富号", "财运"),
    "fortuneteachsspecial": ("财富号 蒂奇特装", "财运 蒂奇特装"),
    "l21wolf": ("L-21 狼", "L-21 狼式"),
    "shiv": ("匕首", "锈刃"),
    "salvation": ("救赎", "拯救"),
    "tyilui": ("泰鲁伊", "缇律"),
    "basher": ("猛击者", "重锤"),
    "s65stingray": ("S-65 黄貂鱼", "S-65 刺鳐"),
    "marauder": ("劫掠者", "掠袭者"),
    "hyun": ("海恩", "混元"),
    "caterpillarbestinshowedition": ("毛毛虫 年度展会版", "毛虫 年度展会版"),
    "caterpillarpirateedition": ("毛毛虫 海盗版", "毛虫 海盗版"),
    "hm6auxilia": ("辅助者医疗车", "HM6 辅助军"),
    "ballistadunestalker": ("弩炮 沙丘", "弩炮 沙丘追猎者"),
    "ursafortuna": ("大熊座 幸运版", "大熊座 福尔图娜"),
}

# Accepted names and reviewed special cases. Preserve distinctions when
# the translated short label omits a family or a variant code.
FIXED = {
    "polaris": "北极星", "idrisp": "伊德里斯-P", "idrism": "伊德里斯-M",
    "ironclad": "铁甲", "ironcladassault": "铁甲突袭", "tiburon": "激光鲨",
    "hammerhead": "锤头鲨", "galaxy": "银河", "carrack": "克拉克",
    "railen": "锐伦", "reclaimer": "回收者", "clipper": "快帆",
    "clipperwikelowarspecial": "快帆 维科洛战争版",
    "tiburonwikelowarspecial": "激光鲨 维科洛战争版",
    "ironcladassaultwikelowarspecial": "铁甲突袭 维科洛战争版",
    "ironcladwikeloworkspecial": "铁甲 维科洛工作版",
}
# Useful lookup terms for short labels omitted by game class names.
EXTRA = {
    "ironcladassault": ["铁甲突击"], "tiburon": ["狂鲨"], "tiburonwikelowarspecial": ["狂鲨 维科洛战争版"],
    "mercury": ["墨丘利","水星快跑"], "caterpillar": ["毛毛虫"],
    "caterpillarpirateedition": ["毛虫 海盗"], "caterpillarbestinshowedition": ["毛虫 '49 BIS"],
    "c8rpisces": ["C8R 双鱼座 医疗"], "c1spirit": ["C1 星灵"], "a1spirit": ["A1 星灵"],
    "f7ahornetmki": ["F7A Mk I"], "f7cmsuperhornetheartseekermki": ["F7C-M 寻心者 Mk I"],
    "l21wolf": ["狼式"], "l22alphawolf": ["头狼"], "mpuv": ["MPUV 牵引"],
    "mpuvcargo": ["MPUV 货运"], "mpuvpersonnel": ["MPUV 载人"],
    "600itouring": ["600i 旅行版"], "600iexplorer": ["600i 探索版"],
    "890jump": ["890J","起源 890"], "400i": ["400i"],
    "constellationmkvcentaurus": ["星座 Mk V 半人马座","半人马座 Mk V","星座 半人马","半人马座"],
    "ballistadunestalker": ["HM6 弩炮 沙丘追猎者"], "hm6auxilia": ["辅助军","辅助军医疗车"],
    "s65stingray": ["刺鳐","黄貂鱼"], "fortune": ["财富"], "commandmodule": ["指挥模块"],
    "ursamedivacwikelospecial": ["医疗大熊 维科洛版"],
    "dragonflystarkitten": ["蜻蜓 星空猫"],
}

# Search aliases checked against short labels in the 5.0 LIVE Chinese pack.
# These are deliberate, one-model synonyms; do not import all labels blindly.
SEARCH_SHORT = {
    "auroramki"+variant: "极光 "+variant.upper()+" Mk I" for variant in ("cl","es","lx","ln","mr")
}
SEARCH_SHORT.update({
    "f7chornetmki":"F7C Mk I", "f7chornetwildfiremki":"F7C 野火 Mk I",
    "f7cshornetghostmki":"F7C-S Mk I", "f7crhornettrackermki":"F7C-R Mk I",
    "f7cmsuperhornetmki":"F7C-M Mk I", "f7ahornetmkii":"F7A Mk II",
    "f7chornetmkii":"F7C Mk II","f7crhornettrackermkii":"F7C-R Mk II",
    "f7cshornetghostmkii":"F7C-S Mk II", "f7cmsuperhornetmkii":"F7C-M Mk II",
    "constellationmkivaquila":"天鹰座 Mk IV", "constellationmkivandromeda":"仙女座 Mk IV",
    "constellationmkivtaurus":"金牛座 Mk IV","constellationmkivphoenix":"凤凰座 Mk IV",
    "m50":"M50 截击机","p52merlin":"P-52","mustangalphavindicator":"野马 公民控 '48",
    "gladiuspirateedition":"短剑 海盗","vanguardhoplite":"先锋 重装","p72archimedes":"P-72",
    "p72archimedesemerald":"P-72 翡翠绿","dragonflyblack":"蜻蜓","prowler":"徘徊",
    "85x":"85X 限量版","valkyrieliberatoredition":"女武神 解放者","hm6ballista":"弩炮",
    "hm6spartan":"斯巴达","hm6centurion":"百夫长","atlsiktiakuma":"ATLS IKTI 恶魔",
    "meteor":"RSI 流星","stinger":"剜度 毒刺","constellationmkivphoenixemerald":"凤凰座 Mk IV 翡翠绿",
    "cutlassblackbestinshowedition":"黑弯刀 '49 BIS","hammerheadbestinshowedition":"锤头鲨 '49 BIS",
    "reclaimerbestinshowedition":"回收者 '49 BIS","retaliatorbomber":"报复者 轰炸",
    "molealliance":"鼹鼠 联盟","golemalliance":"魔像 联盟","hornetf7amkiipyamexec":"F7A Mk II 焰火联合",
    "l21wolfwikelosneakspecial":"狼式 维科洛鬼祟版","l21wolfwikelowarspecial":"狼式 维科洛战争版",
    "l22alphawolfwikelowarspecial":"头狼 维科洛战争版","miscprospectoralliance":"勘探者 联盟",
    "constellationmkivtauruswikelowarspecial":"金牛座 Mk IV 维科洛战争版",
    "m80wikelosneakspecial":"M80 维科洛鬼祟版","fortuneteachsspecial":"财运 蒂奇",
    "golemteachsspecial":"魔像 蒂奇","moleteachsspecial":"鼹鼠 蒂奇","nomadteachsspecial":"游牧者 蒂奇",
    "reclaimerteachsspecial":"回收者 蒂奇","starfarerteachsspecial":"星际远航者 蒂奇",
    "vultureteachsspecial":"秃鹫 蒂奇","gladiusdunlevy":"短剑 邓利维",
    "argoatlsgeoikti":"ATLS GEO IKTI","argoatlsiktirad":"ATLS IKTI Rad",
})
for _model, _alias in SEARCH_SHORT.items():
    EXTRA.setdefault(_model,[]).append(_alias)
# Display distinctions only. These still share the original base layout.
SPECIAL = {
    "polaris": ("rsi_polaris_collector_military","北极星 维科洛战争版","Polaris Wikelo War Special"),
    "zeusmkiicl": ("rsi_zeus_cl_collector_indust","宙斯 Mk II CL 维科洛工作版","Zeus Mk II CL Wikelo Work Special"),
    "f8clightning": ("anvl_lightning_f8","F8A 闪电","F8A Lightning"),
}
for _model, (_, _name, _en) in SPECIAL.items():
    EXTRA.setdefault(_model,[]).extend((_name,_en))

# A few localisation identifiers differ from the game's emitted vehicle class.
# This is a read-only match for auditing. Never add these as telemetry classes.
KEYS = {
    "auroramki"+variant: "rsi_aurora_"+variant for variant in ("cl","es","lx","ln","mr","se")
}
KEYS.update({
    "f7ahornetmki": "anvl_hornet_f7a", "scythe": "vncl_scythe_dogfight",
    "mpuv": "argo_mpuv_tractor", "valkyrieliberatoredition": "anvl_valkyrie_citizencon",
    "c8rpisces": "anvl_c8r_pisces_rescue", "railen": "xian_railen", "c1spirit": "crus_c1_spirit",
    "a1spirit": "crus_a1_spirit", "atlsgeo": "argo_atlsgeo", "l22alphawolf": "krig_l-22_alpha_wolf",
    "constellationmkvcentaurus": "rsi_constellation_mk5_andromeda",
    "hm6auxilia": "anvl_auxilia", "mfc": "grin_mfc", "pelican": "misc_raptor_cargo",
    "caterpillarbestinshowedition": "drak_caterpillar_shipshowdown",
    "cutlassblackbestinshowedition": "drak_cutlass_black_shipshowdown",
    "retaliatorbomber": "aegs_retaliator_bomber","600iexecutiveedition": "orig_600i_executive",
    "sabrefirebirdwikelowarspecial": "ages_firebird_collector_milt",
    "molealliance": "argo_mole_battaglia", "golemalliance": "drak_golem_battaglia",
    "miscprospectoralliance": "misc_prospector_battaglia", "c1spiritwikelospecial": "crus_spirit_c1_collector_civilian",
    "corsairpyamexec": "drak_corsair_pyam_exec","cutlassblackpyamexec": "drak_cutlass_black_pyam_exec",
    "f8clightningpyamexec": "anvl_lightning_f8c_pyam_exec","hornetf7amkiipyamexec": "anvl_hornet_f7a_mk2_pyam_exec",
    "l22alphawolfwikelowarspecial": "krig_l22_alpha_wolf_collector_military",
    "guardianwikelowarspecial": "mrai_guardian_collector_military",
    "constellationmkivtauruswikelowarspecial": "rsi_constellation_taurus_collector_military",
    "scorpiuswikelosneakspecial": "rsi_scorpius_collector_stealth","syulenpyamexec": "gama_syulen_pyam_exec",
    "tiburonwikelowarspecial": "aegs_tiburon_collector_military",
    "ironcladassaultwikelowarspecial": "drak_ironclad_assault_collector_military",
    "ironcladwikeloworkspecial": "drak_ironclad_collector_indust",
    "pitbullwikelosneakspecial": "drak_pitbull_collector_stealth",
    "starlitewikeloworkspecial": "misc_starlite_collector_indust",
    "m80wikelosneakspecial": "orig_m80_collector_stealth",
    "argoatlsgeoikti": "argo_atlsiktgeo","argoatlsiktirad": "argo_atls_ikti_rad",
})

VARIANTS = {
    "war": ("战斗", "战争版"), "work": ("作业", "工作版"), "sneak": ("潜行", "鬼祟版"),
    "speedy": ("竞速", "极速版"), "savior": ("特装", "拯救者版"), "": ("特装", "版"),
}

def read_data(path, marker):
    raw = path.read_text(encoding="utf-8")
    start = raw.index(marker) + len(marker)
    data, end = json.JSONDecoder().raw_decode(raw, start)
    return data, (raw, start, end)

def render(data, fmt):
    raw, start, end = fmt
    return raw[:start] + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + raw[end:]

def write(path, data):
    if not path.exists() or path.read_text(encoding="utf-8") != data:
        path.write_bytes(data.encode("utf-8"))

def norm(value):
    return re.sub(r"[^a-z0-9\u3400-\u9fff]", "", unicodedata.normalize("NFKD", value).lower())

def approved(rows):
    by_id = {r["id"]:r for r in rows}
    labels = dict(LABELS)
    for q in rows:
        ident = q["id"]
        if ident.startswith("clipper"):
            continue
        if not q.get("base"):
            continue
        base = q["base"]
        old, new = LABELS.get(base, (by_id[base]["zh"],)*2)
        if ident.endswith("pyamexec"):
            labels[ident] = (old+" PYAM 特装", new+" 焰火联合")
        elif "wikelo" in ident:
            variant = ident.split("wikelo")[1].replace("special", "")
            old_tag, tag = VARIANTS[variant]
            legacy = old+" 维克罗 "+old_tag
            if ident=="ursamedivacwikelospecial":
                legacy = "医疗大熊 维克罗特装"
            if ident=="noxwikelospecial":
                legacy = "诺克斯 维克罗特装"
            labels[ident] = (legacy, new+" 维科洛"+tag)
    return labels

def roster_labels():
    """Use this catalogue's display spelling during matrix regeneration."""
    rows,_ = read_data(ROSTER, "const FlightRoster=")
    labels = approved(rows)
    return {r["name"]:labels.get(r["id"], (None,r["zh"]))[1] for r in rows}

def local_labels(ini):
    if not ini:
        return {}
    index = {}
    for line in ini.read_text(encoding="utf-8-sig").splitlines():
        hit = re.fullmatch(r"(vehicle_Name(.+?))(_short)?(,P)?=(.+)", line, re.I)
        if not hit:
            continue
        key, k, suffix, plural, value = hit.groups()
        key += (suffix or "") + (plural or "")
        zh = value.split(r"\n",1)[0].strip()
        index[k.lower(),bool(suffix)] = (key,zh)
    return index

def comparison(row, index):
    """Never treat a display string as a genuine game class."""
    if not index:
        return ("", "", "未传入汉化文件")
    keys = [key.lower() for key in row.get("classes",[])]
    for key in keys:
        if key == SPECIAL.get(row["id"], ("",))[0]:
            continue
        if (key,True) in index:
            return (*index[key,True], "同类名短名")
    k = KEYS.get(row["id"])
    if k and (k,True) in index:
        return (*index[k,True], "人工比对短名")
    for key in keys:
        if (key,False) in index:
            return (*index[key,False], "同类名全称")
    return ("", "", "无独立短名")

def update_labels(rows):
    labels = approved(rows)
    ids = {row["id"] for row in rows}
    if (LABELS.keys() | EXTRA.keys() | FIXED.keys()) - ids:
        raise ValueError("Reviewed row missing: "+str((LABELS.keys() | EXTRA.keys() | FIXED.keys())-ids))
    for row in rows:
        k, zh = row["id"], row["zh"]
        old, new = labels.get(k, (zh,zh))
        if zh not in (old,new):
            raise ValueError(f"Unexpected label for {k}: {zh}")
        if k in FIXED and new != FIXED[k]:
            raise ValueError(f"Changed approved name for {k}: {new}")
        if k not in labels and k not in EXTRA:
            continue
        aliases = row.get("aliases",[])[:]
        if old!=new and old!="短剑 海盗版 版":
            aliases.append(old)
        aliases.extend(EXTRA.get(k,()))
        row["zh"] = new
        if k in SPECIAL:
            cls, zh_name, english = SPECIAL[k]
            if cls not in [code.lower() for code in row.get("classes",[])]:
                raise ValueError("No exact registered class "+cls)
            alt = dict(cls=cls,zh=zh_name,name=english)
            if row.get("classLabel",alt)!=alt:
                raise ValueError("Review changed class display "+k)
            row["classLabel"] = alt
        if aliases:
            keep = list(dict.fromkeys(a for a in aliases if a and a!=new))
            if keep:
                row["aliases"] = keep
            else:
                row.pop("aliases",None)
    index = {}
    for row in rows:
        for item in [row["name"],row["id"],row["zh"],*row.get("aliases",[]),*row.get("classes",[])]:
            k = norm(item)
            if index.setdefault(k,row["id"]) != row["id"]:
                raise ValueError(f"Ambiguous lookup {item}: {row['id']} vs {index[k]}")
    return labels

def update_catalog(catalog, rows, labels):
    lookup = {q["name"]:q for q in rows}
    count = 0
    for item in catalog:
        r = lookup.get(item["name"])
        if not r:
            continue
        key = r["id"]
        if item["nameZh"] != r["zh"] and (key not in labels or item["nameZh"]!=labels[key][0]):
            raise ValueError("Review matrix row "+item["name"])
        item["nameZh"] = r["zh"]
        count += 1
    return count

def update_shops(stock, rows, labels):
    # Restrict edits to UEX purchases and rentals. The separate weapon or
    # commodity called Shiv, for example, must keep its item translation.
    vehicles,other = set(),set()
    for site in stock["sites"].values():
        for category,prices in site.items():
            (vehicles if category in ("ships","rent") else other).update(p[0] for p in prices)
    by_label = {q["zh"]:q for q in rows}
    for q in rows:
        if (pair:=labels.get(q["id"])):
            by_label[pair[0]] = q
    for i in sorted(vehicles):
        item = stock["products"][i]
        r = by_label.get(item[1])
        if not r:
            raise ValueError("No exact display match for UEX "+str(item))
        if i in other and item[1]!=r["zh"]:
            raise ValueError("Shared shop entry: "+str(item))
        item[1] = r["zh"]
    return len(vehicles)

def update_docs(rows, labels):
    changes={}
    for f in ("VEHICLES.md", "STARTUP.md", "freight-grid-audit.md", "TOUR-COVERAGE.md"):
        path = ROOT/"docs"/f
        raw = path.read_text(encoding="utf-8")
        current = raw
        for r in rows:
            if r["id"] not in labels:
                continue
            old, new = labels[r["id"]]
            if f=="TOUR-COVERAGE.md":
                token = " | "+chr(96)+r["id"]+chr(96)+" |"
            else:
                token = " / "+r["name"]
            current = current.replace(old+token,new+token)
        if raw!=current:
            changes[path] = current
    return changes

def emit(directory, rows, labels, local, catalog_count, shop_count):
    directory.mkdir(parents=True,exist_ok=True)
    names = []
    diff = []
    no_source = []
    table = []
    for item in rows:
        k, zh = item["id"], item["zh"]
        source, label, how = comparison(item, local)
        if source and norm(label) not in {norm(s) for s in [zh,item["name"],k,*item.get("aliases",[])]}:
            diff.append((k,source,label))
        if not source:
            no_source.append(k)
        prev = labels.get(k, ("",zh))[0]
        state = "保留已定名" if k in FIXED else "校订" if k in labels else "保留"
        rec = dict(id=k,kind=item["kind"],en=item["name"],zh=zh,old=prev,source=source,
                   localLabel=label,result=how,status=state,base=item.get("base",""),aliases=item.get("aliases",[]))
        names.append(rec)
        table.append([k,item["kind"],zh,item["name"],prev,how,source,label,state,"、".join(rec["aliases"])])
    additional = []
    for k,(cls,name,en) in SPECIAL.items():
        source, label = local.get((cls,True),("",""))
        if local and norm(name)!=norm(label):
            diff.append((k,source,label))
        additional.append(dict(id=k,cls=cls,zh=name,en=en,source=source,localLabel=label))
    schema = ["型号 ID","类型","现用名称","英文名称","旧显示名","对应依据","本地字段","汉化名称","处理","同型搜索词"]
    buf=io.StringIO()
    report=csv.writer(buf)
    report.writerows([schema,*table])
    write(directory/"ship-names.csv", "\ufeff"+buf.getvalue().replace("\r\n","\n"))
    part = [f"# 星纬 · 舰名逐型核对","",f"{len(rows)} 条登记项。{sum(r['kind']=='ship' for r in rows)} 艘船或不同版本，余下为地面载具。校订 {len(labels)} 个名称，核对 {catalog_count} 个主机目录项、{shop_count} 个售租条目。",""]
    if local:
        part.extend([" · ".join(f"{key} {sum(k['result']==key for k in names)}" for key in ("同类名短名","人工比对短名","同类名全称","无独立短名")),"",
        "人工比对使用有依据的同款英文型号，并不把汉化键当作新遥测。没有独立短名时只保留已有车型区分。",""])
    part.extend(["## 同一张底图的不同上屏名称","","| 底图 ID | 具体类名 | 中文 | 英文 |","|---|---|---|---|"])
    for e in additional:
        part.append("| "+ " | ".join([e["id"],e["cls"],e["zh"],e["en"]])+" |")
    if no_source and local:
        part.extend(["","## 没有可单独对应的本地短名","", "、".join(q["zh"] for q in names if not q["source"])])
    part.extend(["","## 全部登记项","","| "+" | ".join(schema[:-1])+" |","|"+"---|"*(len(schema)-1)])
    part.extend("| "+" | ".join(x or "—" for x in rec[:-1])+" |" for rec in table)
    if diff:
        part.extend(["","## 新版本需要复核",""])
        part.extend("、".join(d) for d in diff)
    write(directory/"ship-names.md","\n".join(part)+"\n")
    write(directory/"ship-names.json",json.dumps(dict(names=names,additional=additional,review=diff),
                                                 ensure_ascii=False,indent=2)+"\n")
    print(f"{len(rows)} registrations, {len(labels)} reviewed labels, {len(additional)} shared models, "
          f"{catalog_count} ship profiles, {shop_count} UEX rows. "
          f"Source labels {len(rows)-len(no_source)}, review {len(diff)}.")
    if diff:
        print(diff)
        raise SystemExit("Review changed source terms first. No project file written.")

def run():
    opts=argparse.ArgumentParser(description=__doc__)
    opts.add_argument("--ini",type=Path,help="Optional Chinese live translation global.ini")
    opts.add_argument("--apply",action="store_true",help="Update only reviewed project labels and their index pages")
    opts.add_argument("--out",type=Path,help="Alternative audit output directory")
    args=opts.parse_args()
    rows,frmt=read_data(ROSTER,"const FlightRoster=")
    catalog,cfmt=read_data(CATALOG,"module.exports=")
    stock,sfmt=read_data(STOCK,"const SLStationStock=")
    before=copy.deepcopy(rows)
    labels=update_labels(rows)
    if [{k:v for k,v in r.items() if k not in ("zh","aliases","classLabel")} for r in before] != [
        {k:v for k,v in r.items() if k not in ("zh","aliases","classLabel")} for r in rows]:
        raise ValueError("A non-display roster entry would change")
    catalog_count=update_catalog(catalog,rows,labels)
    shop_count=update_shops(stock,rows,labels)
    changes=update_docs(rows,labels)
    for path,text in [(ROSTER,render(rows,frmt)),(CATALOG,render(catalog,cfmt)),(STOCK,render(stock,sfmt))]:
        if path.read_text(encoding="utf-8")!=text:
            changes[path]=text
    output=args.out or ROOT/"out/qa1226/tour-ship-names"/("" if args.ini else "offline")
    emit(output,rows,labels,local_labels(args.ini),catalog_count,shop_count)
    for path,text in changes.items():
        print("Updating" if args.apply else "Out of sync",path.name)
        if args.apply:
            write(path,text)
    if not args.apply and changes:
        raise SystemExit("Review above changes; use --apply to synchronise.")
if __name__=="__main__":
    run()
