"""Regenerate the station lookup's short, bilingual labels from a local LIVE install.

No network or game-process access. The optional QA report only contains keys of
selected entries, never full localization records. Run with --check during QA.
"""

from __future__ import annotations

import argparse
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

RENDERER = Path(__file__).resolve().parents[1] / "MERIDIAN-1.2/app/src/renderer/v5"


def norm(a):
    return "".join(x for x in a.casefold().replace("grey", "gray") if x.isalnum() or x == "+")


def has_cn(a):
    return re.search("[\u4e00-\u9fa5]", a) is not None


def names(ld):
    out = defaultdict(list)

    def add(en, cn, k, how):
        if not en or not cn or not has_cn(cn) or len(cn) > 45 or re.search(r"[\~@#<>{}\\]", cn) or has_cn(en):
            return
        out[norm(en)].append((cn, k, how))

    for k, vv in ld.items():
        if not k.lower().startswith(
            (
                "item_",
                "items_",
                "vehicle_name",
                "itemname",
                "itemdesc",
                "nozzle_fuelgiver_",
                "crafting_machinename_",
            )
        ):
            continue
        if not 1 < len(vv) < 190 or re.search(r"_Desc|_short|hologram", k, re.I):
            continue
        vals = vv.strip().split("\\n")
        c = vals[0].strip()
        if len(vals) > 1 and not vals[1].startswith("["):
            add(vals[1].strip(), c, k, "bilingual")
        if not has_cn(c):
            continue
        m = re.search(r'(?<=[\u4e00-\u9fff])([A-Za-z][a-zA-Z0-9\s.():&\/\-\'"_+–!,]+)(”?)$', c)
        if m:
            en, cn = m[1], c[: m.start()].strip() + m[2]
            if m[2] and "“" in cn:
                en = cn.split("“", 1)[0] + en
            add(en, cn, k, "suffix")
            if "MiningLaser" in k or "Mining_Head" in k:
                add(en + " Mining Laser", cn, k, "mining")
            if re.search(r"Scraper", k, re.I):
                add(en + " Scraper Module", cn, k, "scraper")
            if "模组" in cn and k.startswith("item_Mining_"):
                add(en + " Module", cn, k, "module")
            match = re.match(r"^((?:5CA|5SA|5MA|S0|S00)) ", cn)
            if match:
                add(match[1] + " " + en, cn, k, "suffix")
        if re.search("RADR_|COOL_|POWR_|item_NameDrink", k, re.I):
            for match in re.finditer(r" +(?=[A-Za-z])", c):
                en = c[match.end() :]
                if len(en) >= 3 and en.casefold() not in ("max", "pro", "ex", "xl", "go", "lite"):
                    add(en, c[: match.start()].strip(), k, "extension")
        if re.fullmatch(r"MSD-\d{3} 导弹架", c):
            add(c.split()[0] + " Missile Rack", c, k, "mount")
        if re.fullmatch(r"CF-\d{3} [^ ]+ 激光速射炮", c):
            add(c.split()[0] + " Repeater", c, k, "repeater")
        if re.match("item_Mining_Modules_", k) and c.endswith(" 模组"):
            add(c[:-3] + " Module", c, k, "module")
        if k.lower().startswith("items_commodities_"):
            add(k[18:], c, k, "commodity")
    return out


def lookup(name, out):
    candidates = out.get(norm(name), [])
    if not candidates and re.match("CF-\\d{3} .* Repeater$", name):
        candidates = out.get(norm(name[:6] + " Repeater"), [])
    for how in (
        ["bilingual"],
        ["suffix"],
        ["extension"],
        ["mining", "scraper", "mount", "module", "repeater"],
        ["commodity"],
    ):
        opts = {norm(cn): (cn, k, h) for cn, k, h in candidates if h in how}
        if len(opts) == 1:
            return next(iter(opts.values()))
    return "", None, "missing"


# UEX spelling can differ or omit the manufacturer's name. Pairs below are
# exact alias → LIVE identifier, never a proximity match or a translated SKU.
ALIASES = {
    "APX Fire Extinguisher": "item_Namekegr_fire_extinguisher_01",
    "Anvil F7C-M MK II Ball Turret": "item_NameANVL_Hornet_F7CM_Mk2_Ball_Turret",
    "Anvil Hornet F7C Nose Turret": "item_NameANVL_Hornet_F7C_Nose_Turret",
    "Anvil Hornet Mk II S2 Nose Turret": "item_NameANVL_Hornet_F7CM_Mk2_Nose_Turret",
    "Arclight Pistol": "item_Nameklwe_pistol_energy_01",
    "C4-160f S5 Hornet Ball Turret": "item_NameANVL_Hornet_F7C_Ball_Turret",
    "C5-173f S5 Hornet Mk II Ball Turret": "item_NameANVL_Hornet_F7A_Mk2_Ball_Turret",
    "CVSA Cannon": "item_NameBEHR_BallisticCannon_VNG_S2",
    "Drake Buccaneer Spinal Mount": "item_NameDRAK_Buccaneer_Dual_S2",
    "Reliant Gilroy Gimbal": "item_NameGMNT_MISC_S03_PL01",
    "Reliant Toshima Turret": "item_NameMISC_Reliant_Wing_Dual_Turret",
    "Sledge II Mass Driver Cannon": "item_NameKLWE_MassDriver_S2",
    "TMSB-5 Ball Turret": "item_NameANVL_Hornet_F7CM_Mk2_Ball_Turret_Bespoke",
    "WowBlast Desperado Toy Pistol Magazine (10 Cap)": "item_Namesasu_pistol_toy_01_mag",
    "Anvil Gladiator Quad S5 Missile Rack": "item_NameMRCK_S05_ANVL_Gladiator_Quad_S05",
    'CST-313 "Castillo"': "item_NameBEHR_BombRack_S3",
    "Cambio-Lite SRT Attachment": "item_Namegrin_multitool_01_salvage",
    "LifeGuard Medical Attachment": "item_Namegrin_multitool_01_healing",
    "OreBit Mining Attachment": "item_Namegrin_multitool_01_mining",
    "QuikCool": "item_NameCOOL_ACOM_S01_QuickCool",
    "Graupel": "item_Name_COOL_WCPR_S02_Graupel",
    "MPUV-1T PHB Flight Blade": "item_name_FLBL_ARGO_MPUV_1T_Handling",
    "MPUV-1T TSB Flight Blade": "item_name_FLBL_ARGO_MPUV_1T_Speed",
    "Fuse": "item_NameFuse_standard",
    "GEO Resource Pod": "item_NameStorAll_ATLS_inventory",
    "Protean Boots": "item_Name_R6P_Boots_01_01_01",
    "Sunset Berries": "items_commodities_sunsetberry",
    "Aurora MK I Green and Gold Livery": "item_NameAurora_Paint_2950Invictus_1",
    "Aurora MK I Light and Dark Grey Livery": "item_NameAurora_Paint_2950Invictus_3",
    "Constellation Dark Green Livery": "item_NameConstellation_Paint_2950Invictus_2",
    "Handmade Glazed Mug": "item_NameFlair_mug_frontier_stoneware_1_a",
    "Hello Sunshine Cheeky Planter": "item_NameFlair_plant_pot_1_a",
    "Hello Sunshine Happy Planter": "item_NameFlair_plant_pot_1_b",
    "Hello Sunshine Surprised Planter": "item_NameFlair_plant_pot_1_c",
    "Six-Sided Rotating Die Orange": "item_NameFlair_dice_1_c",
    "Six-Sided Rotating Die Red": "item_NameFlair_dice_1_b",
    "Twenty-Sided Plushie Red": "item_NameFlair_dice_1_d20_a",
}
for i in (1, 2, 3):
    ALIASES[f"SW16BR{i}"] = f"item_NameBEHR_BallisticRepeater_S{i}"
    ALIASES[f"Dominance-{i} Scattergun"] = f"item_NameHRST_LaserScattergun_S{i}"
for size, capacity in [(3, 20), (5, 4), (10, 1)]:
    ALIASES[f"Aegis Eclipse {capacity}xS{size} Bomb Rack"] = f"item_NameAEGS_Eclipse_BombRack_S{size:02}"
for size in (3, 5):
    ALIASES[f"Anvil Gladiator S{size} Bomb Rack"] = f"item_NameANVL_Gladiator_BombRack_S{size}"
    for side in ("Front", "Rear"):
        qty = 8 if size == 5 else 48 if side == "Rear" else 64
        ALIASES[f"Aegis Retaliator {qty}xS{size} {side} Bomb Rack"] = (
            f"item_NameAEGS_Retaliator_BombRack_S{size:02}_{side}"
        )
for i in range(1, 10):
    ALIASES[f"Ship Ammunition - Size {i}"] = f"items_commodities_shipammo_size_{i},P"
for i, paint in enumerate(
    "Original Crimson Apricot Lemon Emerald Aqua Sapphire Violet Blush Snow Steel Charcoal Maroon Amber Sand Woodland Ocean Azure Plum Cedar".split(),
    1,
):
    ALIASES[f"mobiGlas {paint} Casing"] = f"item_NameMobiGlas_paint_{i:02}"
for base, variants in [
    ("bar_busters_01", {"": "Buster's Chocolate Bar"}),
    (
        "bar_com_01",
        {
            "": 'Cal-O-Meal "Chocolate Deluxe" Protein Bar',
            "lunes": 'Cal-O-Meal "Lunes" Protein Bar',
            "vanilla": 'Cal-O-Meal "Vanilla" Protein Bar',
        },
    ),
    (
        "bar_onemeal_01",
        {
            "": "OneMeal Nutrition Bar (Roast Chicken)",
            "salmon": "OneMeal Nutrition Bar (Spicy Salmon)",
            "tofu": "OneMeal Nutrition Bar (Fried Tofu)",
            "steak": "OneMeal Nutrition Bar (Grilled Steak)",
        },
    ),
    (
        "bar_snaggle_01",
        {
            "": "Snaggle Stick (Original)",
            "newaustin": "Snaggle Stick (New Austin Bold)",
            "pepper": "Snaggle Protein Stick (Pepper^3)",
            "smoke": "Snaggle Stick (Smoke Daddy)",
            "tikoro": "Snaggle Stick (Tikoro Bite)",
        },
    ),
    (
        "bar_karoby_01",
        {"": "Karoby Energy Bar (Tahini & Carob)", "cranberry": "Karoby Energy Bar (Cranberry, Green Tea & Carob)"},
    ),
    (
        "burrito_01",
        {
            "": "Dak Galbi Chicken Burrito",
            "musaka": "Musaka Burrito",
            "beef": "Citrus Beef Burrito",
            "chile": "Chile Birria Burrito",
        },
    ),
    ("burrito_02", {"": "Tilapia Verde Burrito"}),
    ("burrito_torp_01", {"ham": "Cheddar Ham Burrito"}),
    ("burrito_torp_02", {"ppc": "PPC Burrito"}),
    (
        "burger_wham_01",
        {"": "Whamburger", "chicken": "Chicken Wham", "dlux": "Whamburger D-Lux", "veggie": "Veggie Wham"},
    ),
    (
        "icecream_eff_01",
        {
            key: "Ermer Family Farms " + s + " Ice Cream"
            for key, s in [
                ("", "Chibanzoo"),
                ("choc", "Chocolate"),
                ("coffee", "Coffee"),
                ("fatfree", "Fat Free"),
                ("lunes", "Lunes"),
            ]
        },
    ),
    (
        "hotdog_01",
        {
            key: ("Classic" if not key else key.capitalize()) + " Dog"
            for key in ("", "breakfast", "chili", "cruiser", "double", "melty", "veggie", "yakisoba")
        },
    ),
    (
        "sandwich_twyns_01",
        {
            "": "Godmother Sandwich",
            "avocado": "Avocado and Corn Sandwich",
            "bacon": "Bacon Club Sandwich",
            "bologna": "Bologna Sandwich",
            "merguez": "Merguez Sandwich",
            "pork": "Pork Katsu Sandwich",
            "turkey": "Turkey Sandwich",
        },
    ),
    (
        "sachet_mre_01",
        {"": "Ma's Ready to Eat Traveler's Day Dinner", "chicken": "Ma's Ready to Eat Chicken Patty Dinner"},
    ),
    (
        "sachet_readymeal_01",
        {
            "beef": "ReadyMeal (Beef Chunks)",
            "burrito": "ReadyMeal (Bean and Rice Burrito)",
            "meatball": "ReadyMeal (Meatball Marinara)",
            "vegetarian": "ReadyMeal (Vegetarian)",
        },
    ),
    ("fruit_apple_01", {"": "Vermillion Apple"}),
    ("fruit_watermelon_01", {"": "Watermelon (Slice)"}),
    ("tin_noodle_1", {"": "Carafi Noodles"}),
    ("Skewered_Rat_1", {"": "Aloprat Skewer"}),
    ("Skewered_Mystery_Meat_1", {"": "Meat Skewer"}),
    ("Sachet_Grub_Seanut_2", {"": "Nomo Grub Packet"}),
]:
    for suffix, name in variants.items():
        ALIASES[name] = "item_NameFood_" + base + ("_" + suffix if suffix else "") + "_a"
for name, flavor in [("Fried Seanut", "Plain"), ("Fried Seanut with Sauce", "Lemon"), ("Seanut", "Live")]:
    ALIASES[name] = "item_NameFood_Grub_Seanut_1_" + flavor
ALIASES.update({"Carafi Cube": "item_NameFood_Carafi_Plain", "Carafi Packet": "item_NameFood_Sachet_Carafi"})
ALIASES.update(
    {
        "2954 Luck's Favor Tankard": "Item_NameFlair_mug_stella_fortuna_1_b",
        "2954 Tempt Fate Tankard": "Item_NameFlair_mug_stella_fortuna_1_a",
        "Bravo Team Tank Action Figure": "item_NameFlair_Actn_Figure_SM_B_Team_Tank_Cen",
        "Small Artifact Fragment (Damaged)": "item_NameAlienAA_fragment_1_small_damaged_a",
        "UNE Gold Ingot (Damaged)": "item_NameCurrency_bar_1_damaged_a",
        "UNE Gold Ingot (Flawed)": "item_NameCurrency_bar_1_flawed_a",
        "UNE Silver Ingot (Damaged)": "item_NameCurrency_bar_1_damaged_b",
        "UNE Unification War Medal (Damaged)": "item_NameMedal_1_damaged_a",
        "UNE Unification War Medal (Worn)": "item_NameMedal_1_worn_a",
        "Vanduul Shipkiller Action Figure (Imperator Edition)": "item_NameFlair_Actn_Figure_Vncl_Shipkiller_Imp",
        "WK-8 Shoes": "item_Name_R6P_Shoes_01_01_01",
        "Year of the Rat Envelope": "items_commodities_special_lunar_envelope_1_rat_a",
        "Luminalia Gift": "items_commodities_special_holidaybox",
        'M2C "Swarm"': "item_NameBEHR_PDC_Turret",
        "Specialty Hornet S5 VariPuck Mount": "item_NameANVL_Fixed_Mount_Hornet_Ball_S4",
        "Oracle": "item_Name_outlaw_legacy_armor_light_helmet_01_01_01",
        "Duotone Duster": "item_Name_CBD_trenchcoat_01",
        "Heart of the Woods": "items_commodities_heartofthewoods",
        "Arbor MHV Mining Laser": "item_Mining_MiningLaser_Greycat_Default_S0",
        "Torrent": "item_Name_QDRV_ARCC_S02_Torrent",
    }
)


def named(name, ld, out):
    if name in ALIASES:
        k = ALIASES[name]
        c = ld.get(k, "").split("\\n")[0].strip()
        if k == "items_commodities_sunsetberry":
            c = c.removesuffix("Sunset Berry")
        if k in ("item_NameCOOL_ACOM_S01_QuickCool", "item_Name_COOL_WCPR_S02_Graupel"):
            c = re.sub("[A-Za-z]+$", "", c)
        if k == "item_Mining_MiningLaser_Greycat_Default_S0":
            c = c.removesuffix("Arbor MHV")
        if k == "item_Name_QDRV_ARCC_S02_Torrent":
            c = c.removesuffix("Torrent")
        if k == "items_commodities_heartofthewoods":
            c = c.removesuffix("Heart of the woods")
        if has_cn(c):
            return c, k, "identifier"
    return lookup(name, out)


# Preserve unmatched business names in English. Functional labels below are
# directions, not newly invented proper names. Full raw UEX paths stay visible.
SHOP_KEYS = {
    "Aparelli": "aparelli",
    "Armor": "armor",
    "Astro Armada": "astroarmada",
    "Cargo Services": "cargodepot",
    "Casaba Outlet": "casaba",
    "CenterMass": "centermass",
    "Clothing Shop": "clothing",
    "Conscientious Objects": "conscientousobjects",
    "Cordry's": "cordrys",
    "Cousin Crow's": "cousincrows",
    "Covalex Shipping": "covalex",
    "Cubby Blast": "cubbyblast",
    "Dumper's Depot": "dumpersdepot",
    "Factory Line": "factoryline",
    "Guns": "fpsweapons",
    "GrimHEX": "grimhex",
    "KC Trending": "kctrending",
    "Kel-To": "kelto",
    "Live Fire Weapons": "livefireweapons",
    "Makau": "makau",
    "New Deal": "newdeal",
    "Omega Pro": "omegapro",
    "Ore Sales": "oresales",
    "Pharmacy": "pharmacy",
    "Platinum Bay": "platinumbay",
    "Providence Surplus": "crusaderprovidencesurplus",
    "Regal Luxury Rentals": "regal",
    "Ship Weapons": "shipweapons",
    "Shubin Interstellar": "shubin",
    "Skutters": "skutters",
    "Tammany and Sons": "tammanyandsons",
    "TDD": "tdd",
    "Trade and Development Division": "tdd",
    "Teach's Ship Shop": "teachs",
    "Traveler Rentals": "traveler",
    "Vantage Rentals": "vantage",
}
SHOP_KEYS = {name: "shop_name_" + key for name, key in SHOP_KEYS.items()}
SHOP_KEYS.update(
    {
        "Admin": "area_name_shop_admin",
        "Burrito Bar": "area_name_fdcrt_gen_sml_brt",
        "Cargo Center Supplies": "area_name_cargo_shop",
        "Ellroy's": "area_name_fdcrt_ellroys",
        "Hot Dog": "area_name_fdcrt_gen_sml_htdg",
        "Hot Dogs": "area_name_fdcrt_gen_sml_htdg",
        "Hurston Dynamics Showcase": "area_map_pu_lorville_hurston_dynamics_showcase,P",
        "Juice Bar": "area_name_fdcrt_gen_sml_jce",
        "Medical Shop": "area_name_shop_med_a",
        "Noodle Bar": "area_name_fdcrt_gen_sml_ndle_b",
        "Noodles": "area_name_fdcrt_gen_sml_ndle_a",
        "Pizza": "area_name_fdcrt_gen_sml_pza",
        "Refinement Center": "refinery_ui_RefinementCenter",
        "Refinement Processing": "area_name_shop_refin_admin_lge_001",
        "Aspire Grand": "area_map_pu_newbab_the_aspire_grand",
        "August Dunlow Spaceport": "Orison_Destination_AugustDunlowSpaceport",
        "Bounty Office": "interiormap_common_bounty_office",
        "Cargo Center": "ui_dest_cargo",
        "Central Business District": "area_map_pu_lorville_cbd",
        "Cloudview Center": "Orison_Destination_CloudviewCenter",
        "Commons": "area_map_pu_newbab_common",
        "Crusader Showroom": "ui_interactor_ST2_CrusaderShowroom",
        "Green Circle": "area_map_pu_orison_green_circle_apartments",
        "L19 Residences": "area_map_pu_lorville_l19_residences",
        "Maria Pure of Heart": "area_map_pu_lorville_maria_pure_of_heart,P",
        "Metro Center": "area_map_pu_lorville_metro_center_metro_center",
        "NBIS": "Stanton4_NewBab_NBIS_ATC",
        "New Babbage Interstellar Spaceport": "Stanton4_NewBab_NBIS_ATC",
        "Orison General Hospital": "Stanton2_Orison_Hospital",
        "Providence Platform": "Orison_Destination_ProvidencePlatform",
        "Teasa Spaceport": "area_map_pu_lorville_commerce_line_teasa_spaceport",
    }
)


def merchants(ld, shops, renderer):
    names = {en: ld[key] for en, key in SHOP_KEYS.items() if key in ld and has_cn(ld[key])}
    shopnames = {name.split(" - ")[0] for name in shops}
    parts = {part for name in shops for part in name.split(" - ")}
    refs = {}
    for a in (renderer / "station-guide.js").read_text("utf-8-sig").splitlines():
        if a.lstrip().startswith('["'):
            try:
                _, _, zh, en, _ = json.loads(a.strip().rstrip(","))
                if has_cn(zh):
                    refs[en] = zh
            except (ValueError, TypeError):
                continue
    for row in re.finditer(
        r'\["(?:nyx|pyro|stanton)","[^"]*","([^"]+)","([^"]+)"', (renderer / "sites-5.js").read_text("utf-8-sig")
    ):
        if has_cn(row[2]):
            refs.setdefault(row[1], row[2])
    for segment in parts:
        if segment in refs:
            names.setdefault(segment, refs[segment])
    for short, full in [
        ("Seraphim", "Seraphim Station"),
        ("Starlight Service", "Starlight Service Station"),
        ("Area 18", "Area18"),
    ]:
        if full in refs:
            names[short] = refs[full]
    # All entries refer to verified words or phrases, not dialogue.
    if "温姆堡" in ld.get("PU_VENDOR01_M_VFO_Welcome_Whammers_IG_001_HelloAndWelcome", ""):
        names["Whammer's"] = "温姆堡"
    verified = shopnames & names.keys()
    direct = sum(shop.split(" - ")[0] in verified for shop in shops)
    # Do not translate unverified brands. Show a functional label and/or the
    # confirmed location instead. Original full names are always retained.
    for key, cn in {
        "Buy and Fly": "购船",
        "CBD": "货物交易",
        "Chuan": "小吃",
        "Feed The People": "餐饮",
        "Garcia's Greens": "鲜果与饮品",
        "Gear Up": "个人装备",
        "Laying Roots": "鲜果",
        "Near Beer": "食品与饮品",
        "Nyx Nax": "玩具与杂货",
        "Ready To Trade": "电子用品",
        "Ready to Trade": "电子用品",
        "Rust": "瓶装饮品",
        "Sharp Shooters": "武器与弹药",
        "Shelf Stable": "食品与饮品",
        "Technotic": "电子用品",
        "Unique Quality": "医疗用品",
        "Wake Up": "咖啡与饮品",
        "Wear & Tear": "服饰",
        "Aloprats": "烤串",
        "Brentworth Pharmacy": "布伦特沃斯医护中心 · 药店",
        "Carafi": "卡拉菲食品",
        "Coffee To Go": "外带咖啡",
        "Crusader Discovery Center Refreshments": "十字军探索中心 · 餐饮",
        "Empire Hospital Pharmacy": "帝国健康医院 · 药店",
        "Equipment Contested Zone Checkmate": "死局空间站 · 争夺区装备",
        "Filtered Water": "饮用水",
        "Fried Grubs": "炸虫",
        "Hats & More": "帽饰",
        "IO North Tower": "IO 北塔",
        "Landing Services": "起降服务",
        "Live Fire Weapons- Nyx Gateway (Pyro)": "荷枪实弹武器店 · 尼克斯星门站（派罗）",
        "Locker Room": "更衣室",
        "Maintenance Room": "维修间",
        "MicroTech Planetary Services": "微科 · 行星服务",
        "Orison Municipal Services": "市政服务",
        "Refinery Ore Sales": "精炼区 · 矿石销售",
        "Refinery Shop": "精炼区商店",
        "Seanuts": "海豆",
        "Ship Parts": "飞船配件",
        "Station Convenience": "空间站便利店",
        "Sundries": "杂货",
        "Teach's Item Shop": "蒂奇 · 物品店",
        "Teach's Rentals": "蒂奇 · 租赁",
        "Tech Shop": "科技商店",
        "Tools & Supplies": "工具与补给",
        "Twyn's Sandwiches": "三明治",
        "Weapons and Armor": "武器与护甲",
    }.items():
        names.setdefault(key, cn)
    systems = {"Pyro": "派罗", "Stanton": "斯坦顿", "Nyx": "尼克斯", "Terra": "泰拉"}
    for part in parts:
        gate = re.fullmatch(r"([A-Za-z]+) Gateway \(([A-Za-z]+)\)", part)
        if gate and gate[1] in systems and gate[2] in systems:
            names[part] = systems[gate[1]] + "星门站（" + systems[gate[2]] + "）"
        lagr = re.fullmatch(r"(ARC|HUR|CRU|MIC)-L(\d)", part)
        if lagr:
            full = next((n for en, n in refs.items() if en.startswith(part + " ")), None)
            if full:
                names[part] = full
    names = {en: cn for en, cn in names.items() if en in parts}

    def label(raw):
        return " · ".join(dict.fromkeys(names[part] for part in raw.split(" - ") if part in names))

    return names, {
        "segments": len(parts),
        "named": len(verified),
        "namedPaths": direct,
        "descriptive": len(shopnames - verified),
        "descriptivePaths": len(shops) - direct,
        "brands": len(shopnames),
        "addressed": sum(bool(label(shop)) for shop in shops),
        "unmatched": sorted(shopnames - names.keys()),
        "missing": [shop for shop in shops if not label(shop)],
    }


def typed(name, ld):
    # Localized types for models that LIVE names only by their identifiers.
    for k, v in ld.items():
        if len(v) > 100 or not k.lower().startswith(("item_name_radr_", "item_fuelpod_", "item_fuelnozzle_")):
            continue
        if norm(v.split("\\n", 1)[0]) != norm(name):
            continue
        typ = "Radar" if "RADR_" in k else "FuelPod" if "fuelpod_" in k else "FuelNozzle"
        if "item_Type" + typ in ld:
            return ld["item_Type" + typ], k, "type"
    if (
        name == "Hyun MiningSack"
        and "vehicle_NameGAMA_Hyun_Short" in ld
        and "矿袋" in ld.get("Salvage_Ship_Component_Ground_Vehicle_Ore_Pod_Name", "")
    ):
        return ld["vehicle_NameGAMA_Hyun_Short"] + " · 矿袋", "vehicle_NameGAMA_Hyun_Short", "type"
    if name == "DCSR2" and "双酰基酮" in ld.get("items_commodities_DCSR2_desc", ""):
        return "双酰基酮", "items_commodities_DCSR2_desc", "designation"
    if name == "Partillium" and "items_commodities_partillium" in ld and "RN_resource_Gas,P" in ld:
        return ld["RN_resource_Gas,P"], "RN_resource_Gas,P", "type"
    return "", None, "missing"


def generate(ld, stock):
    out = names(ld)
    products, shops, sites = [stock[key] for key in ("products", "shops", "sites")]
    indexed = {}
    for en, cn in products:
        if cn:
            continue
        resolved = named(en, ld, out)
        if not resolved[0]:
            resolved = typed(en, ld)
        if resolved[0] and (
            len(resolved[0]) > 45 or re.search(r"[\~@#<>{}\\\r\n]", resolved[0]) or not has_cn(resolved[0])
        ):
            raise ValueError("Not a short display name: " + en)
        indexed[en] = resolved
    labels = {en: c for en, (c, k, h) in indexed.items() if c}
    segments, shop_report = merchants(ld, shops, RENDERER)
    report = {
        "items": len(products),
        "existing": sum(bool(cn) for _, cn in products),
        "new": len(labels),
        "mode": dict(Counter(h for _, _, h in indexed.values())),
        "shops": len(shops),
        "shopReport": shop_report,
        "sample": {},
        "missing": [en for en, (c, _, _) in indexed.items() if not c],
        "ids": {en: [k, h] for en, (_, k, h) in indexed.items()},
    }
    for name, rows in sites["stanton/Orison"].items():
        report["sample"][name] = {
            "rows": len(rows),
            "before": sum(bool(products[row[0]][1]) for row in rows),
            "after": sum(bool(products[row[0]][1] or labels.get(products[row[0]][0])) for row in rows),
        }
    # Labels are looked up by the English spelling, never by price, location or
    # the volatile row order. Existing ship names must win over same-name parts.
    data = []
    for variable, table in [("products", labels), ("segments", segments)]:
        data.append(
            " const "
            + variable
            + "=new Map([\n"
            + ",\n".join(
                "  " + json.dumps([k, v], ensure_ascii=False, separators=(",", ":"))
                for k, v in sorted(table.items())
            )
            + "\n ]);"
        )
    header = """// Star Latitude · UEX identifiers, SC 汉化盒子 LIVE labels, built-in atlas names.
// Generated by tools/build-station-zh.py. Short names and category hints only.
// Keep original English IDs for prices, selection and matching.
'use strict';
window.SLStationZh=(()=>{
"""
    tail = """
 function product(en,cn){return cn||products.get(en)||''}
 function shop(raw){
  if(typeof raw!=='string'||raw.length>256)return '';
  const parts=raw.split(' - '),words=[];
  for(const part of parts){
   const label=segments.get(part);
   if(label&&!words.includes(label))words.push(label);
  }
  return words.join(' · ');
 }
 return Object.freeze({product,shop});
})();
"""
    return header + "\n".join(data) + tail, report


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--live", type=Path, required=True, help="Path to chinese_(simplified)/global.ini")
    p.add_argument("--check", action="store_true")
    p.add_argument("--report", type=Path)
    args = p.parse_args()
    ld = dict(x.split("=", 1) for x in args.live.read_text("utf-8-sig").splitlines() if "=" in x)
    if not has_cn(ld.get("shop_name_traveler", "")):
        p.error("Not the expected Chinese names table")
    src = (RENDERER / "station-stock.js").read_text("utf-8-sig")
    stock = json.loads(src[src.index("{") : src.rindex("}") + 1])
    content, report = generate(ld, stock)
    target = RENDERER / "station-zh.js"
    print(json.dumps({k: v for k, v in report.items() if k != "ids"}, ensure_ascii=False, sort_keys=True))
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    if report["missing"] or report["shopReport"]["missing"]:
        p.error("Unresolved labels need manual review. Existing file preserved.")
    if args.check:
        if not target.is_file() or content != target.read_text("utf-8-sig"):
            p.error("Labels out of date. Review before regenerating.")
    else:
        target.write_text(content, encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
