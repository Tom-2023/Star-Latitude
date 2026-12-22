// Star Latitude · Pilot 04b · added for the integrated build, 2026-12-22. See NOTICE.
'use strict';
const {stations,coords} = require('./service-catalog.cjs');
const bilingual={"ARC-L1 Wide Forest Station":"广袤森林站","ARC-L2 Lively Pathway Station":"活力通道站","ARC-L3 Modern Express Station":"现代快线站","ARC-L4 Faint Glen Station":"幽谷站","ARC-L5 Yellow Core Station":"黄色核心站","Baijini Point":"百吉尼站","CRU-L1 Ambitious Dream Station":"雄心之梦站","CRU-L4 Shallow Fields Station":"浅野站","CRU-L5 Beautiful Glen Station":"美丽峡谷站","Everus Harbor":"埃弗勒斯港","Green Imperial Housing Exchange":"格林工业交易所","HUR-L1 Green Glade Station":"绿林空地站","HUR-L2 Faithful Dream Station":"忠诚信念站","HUR-L3 Thundering Express Station":"雷鸣快线站","HUR-L4 Melodic Fields Station":"旋律原野站","HUR-L5 High Course Station":"高程站","MIC-L1 Shallow Frontier Station":"浅境前沿站","MIC-L2 Long Forest Station":"长林站","MIC-L3 Endless Odyssey Station":"无尽奥德赛站","MIC-L4 Red Crossroads Station":"红色十字路口站","MIC-L5 Modern Icarus Station":"现代伊卡洛斯站","Port Tressler":"特雷斯勒港","Pyro Gateway (Stanton)":"派罗星门空间站","Nyx Gateway (Stanton)":"尼克斯星门空间站","Terra Gateway (Stanton)":"泰拉星门空间站","Seraphim Station":"炽天使空间站","Checkmate Station":"死局空间站","Orbituary":"轨道讣闻站","Starlight Service Station":"星光服务站","Patch City":"拼凑城","Rod's Fuel 'N Supplies":"罗德燃料补给站","Rat's Nest":"鼠巢","Endgame":"终局站","Dudley & Daughters":"达德利父女站","Megumi Refueling":"惠美加油站","Ruin Station":"废墟空间站","Gaslight":"煤气灯站","Stanton Gateway (Pyro)":"斯坦顿星门空间站","Wikelo Emporium Kinga Station":"维克洛·金加站","Wikelo Emporium Dasi Station":"维克洛·达西站","Wikelo Emporium Selo Station":"维克洛·塞洛站","Stanton Gateway (Nyx)":"斯坦顿星门空间站","Pyro Gateway (Nyx)":"派罗星门空间站","People's Service Station Delta":"人民服务站 δ","People's Service Station Alpha":"人民服务站 α","People's Service Station Theta":"人民服务站 θ","People's Service Station Lambda":"人民服务站 λ","Area 18":"十八区","Levski":"列夫斯基","Lorville":"洛维尔","New Babbage":"新巴贝奇","Orison":"奥里森"};
function localized(ship,map,qt){const v=serviceNavigation(ship,map,qt);return v?{...v,nameZh:bilingual[v.name]||''}:v}
const norm = name => String(name || '').toLowerCase().replace(/[^a-z0-9]/g,'');
const ranks = ['','XS','S','M','L','XL'];
const sizes = {Snub:'XS',Small:'S',Medium:'M',Large:'L',Capital:'XL'};
function serviceNavigation(ship, map, quantum) {
    const pad = ranks.includes(ship?.padType)&&ship.padType ? ship.padType : sizes[ship?.size];
    if (!pad || !map?.system) return null;
    const compatible = stations.filter(s => norm(s.system)===map.system && (s.pads.some(p => ranks.indexOf(p)>=ranks.indexOf(pad)) || pad==='XL'&&s.docking));
    if (!compatible.length) return null;
    const originName = quantum?.state==='TRAVELING' ? quantum.dest : map.place;
    const origin = coords[norm(originName)];
    const body = origin?.body || map.body;
    const exactDestination = quantum?.state==='TRAVELING' && compatible.find(s=>norm(s.name)===norm(quantum.dest));
    if (exactDestination) return {...exactDestination,distanceM:Number.isFinite(quantum.remainingM)?quantum.remainingM:null,quality:'quantum'};
    const near = compatible.filter(s=>norm(s.body)===norm(body) || norm(s.coords?.body)===norm(body));
    if (!near.length) return null;
    const estimate = s => origin && s.coords && norm(origin.body)===norm(s.coords.body) ? Math.hypot(...origin.xyz.map((v,i)=>v-s.coords.xyz[i]))*1000 : null;
    const same = near.find(s=>norm(s.name)===norm(originName));
    const ranked = near.map(s=>({...s,distanceM:estimate(s)})).filter(s=>Number.isFinite(s.distanceM)).sort((a,b)=>a.distanceM-b.distanceM);
    if(same) return {...same,distanceM:null,quality:'region'};
    if(ranked.length) return {...ranked[0],quality:quantum?.state==='TRAVELING'?'destination-reference':'reference'};
    // Region match only; no exact location or relative distance is available.
    return {...near[0],distanceM:null,quality:'region'};
}
module.exports={serviceNavigation:localized};
