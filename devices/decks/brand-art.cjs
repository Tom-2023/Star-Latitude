'use strict';
// Shared deck artwork. Unit coordinates 96×96. Every pictogram is drawn once
// in the settings preview and pre-rasterised at build time for the two plugins.
const {icons}=require('./actions.cjs');
const {ids,resolve}=require('./brand-list.cjs');
// label, case, cap, type, highlight, key radius, corner cut, stroke, lean,
// voice cylinder width, wheel, notch and an original manufacturer edge motif.
const catalogue={
 default:['Star Latitude','#071622','#102D3C','#ECF8FA','#86ECE1',8,0,4,0,12,12,6,'M5 22V6H23M73 6H91V22'],
 rsi:['RSI','#0A1119','#132D40','#EAF7F9','#6EDBEE',1,11,4,0,13,10,8,'M3 22L18 5H38M58 5H92V12M79 12H89M7 29V43'],
 drak:['Drake','#1C150C','#3B2715','#F9ECB2','#FFC251',2,0,5.6,0,15,11,1,'M4 5H92M5 10V22M91 10V22M9 19L15 10M16 19L22 10M23 19L29 10M76 14H85'],
 orig:['Origin','#C6DAE4','#EAF4F7','#1D3444','#176585',22,0,3.5,0,11,13,18,'M4 34C4 -3 50 11 61 5M35 6Q82 -2 92 31'],
 aegs:['Aegis','#101723','#223043','#EBF3FC','#ADCEFD',3,6,4.65,0,11,12,4,'M6 20V10L13 4H30M90 20V10L83 4H66M38 4H58M42 8H54M48 4V12'],
 anvl:['Anvil','#102117','#1D3926','#DAF8E2','#8FE4A4',2,8,5,0,14,10,6,'M4 22L4 14L13 5H83L92 14V22M9 20V15M15 20V12M21 20V12M75 20V12M81 20V12M87 20V15'],
 crus:['Crusader','#BCCFD9','#E6EEF5','#1D2730','#295781',8,5,4,-5,12,11,9,'M4 9H32L48 3L64 9H92M11 14H31L48 8L65 14H85'],
 misc:['MISC','#23372E','#314D3C','#E9F6DB','#D0F3AC',13,0,4.75,0,13,13,13,'M5 26V17Q5 5 17 5H79Q91 5 91 17V26M12 23V15M17 23V12M22 23V12'],
 argo:['ARGO','#271C14','#4D301B','#FFE9D1','#FFB568',1,0,5.7,0,14,9,2,'M4 24V5H30V10H66V5H92V24M10 10H24M72 10H86M10 16H24M72 16H86'],
 gama:['Gatac','#1A1233','#33254F','#EEE4FF','#D7ABFF',3,15,4.35,0,14,13,12,'M6 29L24 5H36L15 28M60 5H72L90 29M72 16L81 28M43 8L48 3L53 8L48 13Z'],
 cnou:['Consolidated Outland','#24251C','#3B402A','#EDF0D7','#DCE490',4,6,4,4,15,12,10,'M6 24L18 7H37M59 7H78L90 24M37 6L48 14L59 6M48 4V14'],
 mrai:['Mirai','#14232E','#233F49','#E8F2F1','#96E1CD',6,12,4.2,-11,10,10,7,'M6 23L18 5H53M16 23L24 10H43M62 7H89L82 18M70 7L64 16'],
 banu:['Banu','#281B16','#412D28','#F1EBD4','#F7CF96',19,0,4.55,0,15,13,20,'M5 25Q16 -7 48 11Q80 -7 91 25M27 13Q48 -5 69 13'],
 espr:['Esperia','#25162B','#45294B','#FAE0F9','#F9B3DA',8,9,4,-6,10,11,8,'M3 20Q18 -4 43 9L16 10M53 9Q78 -4 93 20L80 10'],
 grin:['Greycat','#221F17','#423A24','#FAF2DA','#FFD16C',2,4,5.3,0,12,10,5,'M5 15H91M5 5H91M15 5V15M25 5V15M35 5V15M45 5V15M55 5V15M65 5V15M75 5V15M85 5V15'],
 krig:['Kruger','#182534','#2C414E','#F0F9FF','#B4E7FF',4,13,4.5,-14,11,12,5,'M3 22L20 5H85M13 22L25 10H56M62 10H81M71 15H76'],
 tmbl:['Tumbril','#292623','#403A30','#F6EEDC','#F1C397',1,7,5.2,0,14,9,4,'M6 10L14 16L22 10L30 16L38 10L46 16L54 10L62 16L70 10L78 16L86 10'],
 xnaa:['Aopoa','#102831','#1C414A','#DCF9F5','#83FCE7',20,0,3.9,3,12,13,15,'M4 34Q8 -6 48 10Q88 -6 92 34M27 6Q48 27 69 6M41 5Q48 0 55 5'],
 grey:['Grey’s Market','#291E1D','#442C2D','#F9E7D5','#FF9B7E',1,5,5.1,-4,11,12,3,'M4 26V15H11V6H39M48 5H91V26M14 12H30M66 13H75M80 13H84'],
 vncl:['Vanduul','#250F14','#421C21','#FFE2D8','#FF8C70',2,14,5.25,6,15,10,11,'M7 24L20 4L33 12L47 4L62 12L76 4L89 24M18 12L24 22L29 14M67 14L72 22L78 12']
};
const themes=Object.freeze(Object.fromEntries(ids.map((id,index)=>{
 const [name,base,surface,ink,accent,radius,cut,width,lean,mic,wheel,notch,rail]=catalogue[id];
 return [id,Object.freeze({id,name,base,surface,ink,accent,radius,cut,width,lean,mic,wheel,notch,rail,index,light:id==='orig'||id==='crus'})];
})));
const get=value=>themes[resolve(value)];
const p=d=>'<path d="'+d+'"/>';
const c=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
const box=(x,y,w,h,n,round)=>{
 n=Math.min(w/2,h/2,n);
 return round?'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+n+'"/>':
 p(`M${x+n} ${y}h${w-n*2}l${n} ${n}v${h-n*2}l-${n} ${n}h-${w-n*2}l-${n} -${n}v-${h-n*2}Z`);
};
// Extra bindings use a compact emblem and a consistent state marker. No fonts
// are required by either host, including numbers on individual deck keys.
const systemSigns={
 power:'M48 8V44M28 19A35 35 0 1 0 68 19',
 engine:'M20 10H76L68 35L78 53H18L28 35ZM28 35H68M30 64V77M48 64V88M66 64V77',
 shield:'M48 9L83 23V47L75 67L48 88L21 67L13 47V23ZM48 23L69 31V48L62 61L48 71Z',
 weapon:'M31 75H64V54L55 10H40L31 54ZM31 54H64M24 85H72M9 35H23M16 28V42M73 35H88',
 gsafe:'M19 72A38 38 0 1 1 77 72M48 49L72 27M20 35L29 40M48 13V25M48 68V84M33 76H63',
 esp:'M15 37V15H37M59 15H81V37M15 59V81H37M59 81H81V59M33 49L48 24L63 49H53V68H43V49Z',
 assist:'M48 18L29 61L48 51L67 61ZM18 23Q-2 45 17 70M78 23Q98 45 79 70M23 79H73',
 hud:'M11 71V31L27 15H69L85 31V71L70 81H26ZM17 44H34L48 56L62 44H79M40 29H56M41 69H55',
 stagger:'M18 68V32L28 16L38 32V68ZM58 82V46L68 30L78 46V82ZM9 80H47M49 14H87',
 gimbal:'M18 45A30 30 0 1 1 78 45M48 7V27M10 45H29M67 45H86M26 51H70V85H26ZM35 51V41A13 13 0 0 1 61 41V51M48 63V74',
 lag:'M10 47L28 29L46 47L28 65ZM46 47H85M69 31L85 47L69 63M10 79H48',
 amplify:'M10 49L25 29L48 21L71 29L86 49L71 69L48 77L25 69ZM48 32A17 17 0 1 0 48 66ZM76 10V26M68 18H84',
 lines:'M48 10V31M48 65V86M9 48H30M66 48H87M27 27L69 69M69 27L27 69M48 31L65 48L48 65L31 48Z',
 single:'M15 36Q27 10 53 15M81 60Q69 86 43 81M36 81Q10 69 15 43M60 15Q86 27 81 53M37 48H59M48 37V59',
 fade:'M8 48H20M14 26L24 32M14 70L24 64M33 16A35 35 0 0 1 75 70L61 83M34 48H64M49 33V63'
};
const gunTools={fcstagger:'stagger',fcgimbal:'gimbal',fclag:'lag',fclight:'amplify',fcline:'lines',fcsingle:'single',fcfade:'fade'};
const related={gear:'gear.toggle',lock:'lock.toggle',atc:'atc.request',lights:'lights.toggle',vtol:'vtol.toggle',coupled:'coupled.toggle',scan:'mode.scan',nav:'mode.nav',scm:'mode.scm'};
const specials={
 'map.open':'M12 42A30 30 0 0 1 72 42M12 42A30 30 0 0 0 51 71M26 58L36 36L58 26L48 48ZM60 73H88M74 59V87',
 'map.close':'M12 42A30 30 0 0 1 72 42M12 42A30 30 0 0 0 51 71M26 58L36 36L58 26L48 48ZM60 73H88',
 'qt.time':'M34 9H62M48 9V20M20 19L29 28M76 19L67 28M48 20A33 33 0 1 1 47.9 20M48 32V54L63 63',
 'qt.distance':'M10 59V35H86V59ZM24 35V48M40 35V54M56 35V48M72 35V54M9 73H87M9 67V80M87 67V80M35 22L48 11L61 22',
 'medical.range':'M11 36V18H29M67 18H85V36M11 60V78H29M67 78H85V60M42 25H54V41H71V54H54V71H42V54H25V41H42Z',
 'deck.next':'M10 34L38 19L68 34L38 49ZM10 49L38 64L58 54M10 64L38 79L58 68M68 46L85 62L68 78',
 'deck.previous':'M86 34L58 19L28 34L58 49ZM86 49L58 64L38 54M86 64L58 79L38 68M28 46L11 62L28 78',
 'mode.flight':'M43 11H53L58 38L85 52V62L55 56V71L66 80V86L48 82L30 86V80L41 71V56L11 62V52L38 38Z',
 'mode.mining':'M19 10L43 26L32 41L8 26ZM33 40L67 72M43 27L75 61M45 76H72L85 50L88 78L64 87ZM58 42L83 16M50 34L64 12',
 'mode.salvage':'M8 21H28L37 36L28 49H8ZM88 21H68L59 36L68 49H88ZM30 56L44 82M66 56L52 82M41 46H55M47 15V29',
 'mode.scan':'M49 10A38 38 0 1 1 47 10M48 48L78 25M48 48V10M22 49A26 26 0 0 0 48 74M24 30H35M30 24V36M61 58H72M67 52V64',
 'tool.door':'M10 11H86V85H10ZM48 11V33M48 63V85M26 37L15 48L26 59M70 37L81 48L70 59M15 48H81',
 'tool.doortoggle':'M10 10H86V86H10ZM48 10V38M48 58V86M21 59V36L33 24H67M75 37V60L63 72H29M57 14L67 24L57 34M39 62L29 72L39 82',
 'tool.cargo':'M13 69V85H83V69M23 36H73V71H23ZM43 36V71M53 36V71M48 7V25M36 12L48 25L60 12',
 'tool.dock':'M11 14H27L33 27V69L27 82H11ZM85 14H69L63 27V69L69 82H85ZM33 33H63M33 63H63M40 48H56',
 'tool.ready':'M13 76L48 14L83 76L48 62ZM27 74L48 87L70 74M64 24L70 31L86 12',
 'tool.map':'M9 23L34 10L60 22L87 10V73L60 86L34 74L9 86ZM34 10V74M60 22V86M15 51L26 41M43 51L51 34M70 53H81M75 47V59',
 'tool.mode':'M10 43A38 38 0 0 1 78 25M78 9V25H61M86 53A38 38 0 0 1 18 71M18 87V71H35M34 49L48 35L62 49L48 63Z',
 'tool.ping':'M48 51L48 52M35 39A18 18 0 0 0 35 65M61 39A18 18 0 0 1 61 65M24 26A34 34 0 0 0 24 78M72 26A34 34 0 0 1 72 78M48 8V33',
 'tool.minetype':'M11 14L30 14L42 30L28 44L11 31ZM42 30L64 54M29 44L51 68M68 47L84 30M68 70H89M59 76V89M36 10H80L69 21',
 'tool.salfrac':'M14 31L35 12H54L41 36L52 50L36 84L11 62ZM68 15L87 33L82 61L52 84L67 53L55 36Z',
 'tool.saldiss':'M9 28L29 13L43 28L29 44ZM51 17H75V39H51ZM23 58H42V77H23ZM60 66L72 53L85 66L72 79ZM51 48V55M12 48V55M49 84V89',
 'tool.salcycle':'M11 45L24 18H69L83 33M83 13V33H64M85 51L72 78H27L13 63M13 83V63H32M34 48H62M41 35V61M55 35V61',
 'tool.salleft':'M9 22H38V65H9ZM58 22H87V65H58ZM9 44H38M23 31V56M18 78H37',
 'tool.salright':'M9 22H38V65H9ZM58 22H87V65H58ZM58 44H87M73 31V56M59 78H78',
 'tool.salboth':'M9 22H38V65H9ZM58 22H87V65H58ZM58 44H87M73 31V56M9 44H38M23 31V56M18 78H78',
 'tool.salplus':'M39 11L21 86M57 11L75 86M10 38L4 48L10 58M4 48H21M86 38L92 48L86 58M75 48H92M41 65H55M48 58V72',
 'tool.salminus':'M24 11L42 86M72 11L54 86M14 38L22 48L14 58M4 48H22M82 38L74 48L82 58M74 48H92M41 31H55',
 'tool.salreset':'M11 46A37 37 0 1 1 21 73M11 20V46H35M38 57L48 37L58 57ZM48 62V73',
 'tool.decoy':'M46 12V40M32 26H60M14 40V60M4 50H24M77 34V56M66 45H88M17 69L12 85M45 52L36 85M71 65L64 85',
 'tool.noise':'M37 27V69M59 27V69M25 18Q3 48 25 78M71 18Q93 48 71 78M29 34Q19 48 29 62M67 34Q77 48 67 62M48 13V83',
 'tool.mobiglas':'M32 8H64L70 25H26ZM26 72H70L64 88H32ZM17 25H79V72H17ZM29 56L39 42L48 54L57 38L67 54'
};
const briefArt={
 tsg:'M10 31L31 10L61 14L83 40L65 68L36 75L11 56ZM33 29L56 25L63 47L42 58L27 49ZM34 10L37 29M65 19L55 30M12 53L30 47',
 orison:'M7 24H79L61 39H25ZM31 39L41 64H50L56 39M16 54H27M35 15V7M61 15V6M10 69H49M19 82H46',
 onyx:'M7 62V31L45 11L82 31V46M45 11V63M7 31L45 51L82 31M7 62L38 79L50 72M19 28L54 46M70 25L32 45',
 nyx:'M55 77A34 34 0 1 1 79 44M20 26L46 39L63 23L53 16M12 48L32 52L46 76M30 44L42 50L60 45',
 hathor:'M11 17H75L62 34H24ZM31 34L36 50H50L55 34M43 50V81M21 59L32 70M10 82H53M27 9H61'
};
// Gestures can share a body. Arm silhouettes, posture and expression are per action.
const poses={
 atease:'M29 33L14 52L32 60M67 33L82 52L64 60M25 87L42 58H54L71 87',
 attention:'M29 33V61M67 33V61M38 87L43 59H53L58 87',
 bow:'M29 33L19 45L9 66M67 33L50 53M23 78L42 58H54L70 87M4 18L16 30L28 18',
 cheer:'M29 33L10 9M67 33L86 9M20 86L42 58H54L76 86M8 24V38M88 24V38',
 clap:'M29 33L13 52L43 44M67 33L83 52L53 44M31 87L42 58H54L65 87M20 10L25 20M76 10L71 20',
 come:'M29 33L11 57M67 33L85 42L77 16M62 15H76L67 25M25 87L42 58H54L71 87',
 dance:'M29 33L9 19L17 9M67 33L85 50L72 58M16 72L26 53L44 59L57 57L73 86M15 37H7M78 14L87 22',
 flex:'M29 33L11 42V19H23M67 33L85 42V19H73M21 87L42 58H54L75 87',
 greet:'M29 33L12 52L24 64M67 33L80 43L86 17M27 87L42 58H54L69 87',
 launch:'M29 33L11 50M67 33L86 12M16 70L42 58H54L73 84M12 9H24V21M8 25L24 9',
 point:'M29 33L16 58M67 33L87 33M79 25L87 33L79 41M25 87L42 58H54L71 87',
 salute:'M29 33V62M67 33L85 25L63 11M38 87L43 59H53L58 87',
 sit:'M29 33L24 51H43M67 33L73 56M34 58H62L82 74V85M13 26V68H56V85M13 68V85',
 wait:'M29 33L17 53M67 33L83 51V20M73 21H91M25 87L42 58H54L71 87',
 wave:'M29 33L12 55M67 33L81 45L73 11M63 20L66 27M85 12L88 21M25 87L42 58H54L71 87'
};
const expressions={
 wipe:'M14 41H82M12 52L79 64M28 20H68L82 34H14ZM13 78L79 8',
 agree:'M27 34H40M56 34H69M29 55L42 68L69 46',
 angry:'M22 28L40 39M74 28L56 39M28 67L40 55H56L68 67',
 blah:'M27 32H38M56 32H67M25 56L35 48L44 62L53 48L62 62L72 54M56 75H74',
 bored:'M22 36H40M55 36H73M32 62H64',
 burp:'M22 34H39M56 34H73M32 51H52V67H32ZM59 57H70M71 47H84M73 66H85',
 chicken:'M24 35H37M30 29V41M59 35H72M65 29V41M31 52H65L48 69ZM33 17L41 7L49 16L55 6L64 17',
 cry:'M25 36L39 29M57 29L71 36M28 65Q48 46 68 65M25 44V54M70 44V54M37 45V49',
 disagree:'M23 33H35M61 33H73M36 46L60 70M60 46L36 70',
 failure:'M23 30L39 42M39 30L23 42M57 30L73 42M73 30L57 42M27 66L67 56',
 flirt:'M23 31H33V41H23ZM55 36L66 30L74 36M33 53L40 48L48 54L56 48L63 53L48 69Z',
 gasp:'M26 28H36V40H26ZM60 28H70V40H60ZM39 51H57V71H39Z',
 gloat:'M23 32L38 41M56 41L71 32M23 54Q40 78 72 48',
 laugh:'M20 36L30 27L40 36M56 36L66 27L76 36M23 49H73Q48 87 23 49Z',
 rude:'M24 27L39 37M57 37L72 27M24 50H72M38 50V67Q48 78 58 67V50',
 sleep:'M21 43H40M57 43H76M38 61H58M55 11H78L55 28H78',
 smell:'M20 31H36M60 31H76M46 31L35 54H57M37 68H59M63 53L70 47L77 53',
 taunt:'M23 31L37 42M60 36H73M23 53Q48 69 73 53M44 60V69H57V60',
 threaten:'M23 28L40 41M56 41L73 28M26 52H70V66H26ZM40 52V66M56 52V66',
 whistle:'M24 29H39M56 29H71M37 47H52V62H37ZM60 54L80 44M67 54H85M60 57L80 67'
};
const digits=['M0 0H16V32H0Z','M2 6L13 0V32','M0 0H16V16H0V32H16','M0 0H16V32H0M3 16H16',
 'M0 0V16H16M16 0V32','M16 0H0V16H16V32H0','M16 0H0V32H16V16H0','M0 0H16L4 32','M0 0H16V32H0ZM0 16H16','M16 16H0V0H16V32H0'];
function numerals(number,x,y){
 const s=String(number);
 return Array.from(s,(v,i)=>'<g transform="translate('+(x+(i-(s.length-1)/2)*26-8)+' '+y+')">'+p(digits[v])+'</g>').join('');
}
function extended(id,maker,col,panel,ring){
 const [base,flag,value]=id.split('.');
 if(specials[id])return p(specials[id]);
 if(base==='film'&&briefArt[value])return p(briefArt[value])+p('M63 55L86 69L63 84Z');
 if(base==='deck'&&flag==='level'){
  const under=value.startsWith('b');
  return panel(10,11,76,55,8)+numerals(under?value.slice(1):value,48,22)+
   p(under?'M13 74L48 88L83 74':'M13 87L48 73L83 87');
 }
 if(base==='drive')return p('M14 31V17H32M64 17H82V31M14 57V71H32M64 71H82V57M38 12H58M38 80H58')+numerals(value.slice(1),48,28);
 if(base==='tool'&&poses[flag]){
  const bending=flag==='bow';
  return ring(bending?26:48,bending?21:16,9)+p('M29 33H67M48 33V58'+poses[flag]);
 }
 if(base==='tool'&&expressions[flag])return ring(48,48,36)+p(expressions[flag]);
 if(base==='tool'&&related[flag]){
  return '<g transform="translate(0 8) scale(.78)">'+glyph(related[flag],maker,col)+'</g>'+p('M66 15H87L80 9M87 28H66L73 34');
 }
 const sub=base==='tool'?gunTools[flag]||flag:base;
 if(systemSigns[sub]){
  const state=base==='tool'?p('M61 61H87L79 53M87 79H61L69 87'):
   ring(73,71,15)+p(flag==='on'?'M64 71H82M73 62V80':'M64 71H82');
  return '<g transform="translate(0 0) scale(.69)">'+p(systemSigns[sub])+'</g>'+state;
 }
 throw new RangeError('Missing action symbol '+id);
}
function glyph(id,maker,col='currentColor'){
 if(!icons.includes(id))throw new Error('Unknown deck icon');
 const b=get(maker),i=b.index,n=b.notch,w=b.mic,a=b.wheel;
 const round=b.radius>=8,classic=b.width>=5;
 const h=i%4+3,wide=b.cut>8,visor=i%3;
 const panel=(x,y,width,height,corner=n)=>box(x,y,width,height,corner,round);
 const ring=(x,y,r)=>round||i===4?c(x,y,r):panel(x-r,y-r,r*2,r*2,Math.max(2,Math.round(r*(wide?.68:.39))));
 const hinge=(a,b,d)=>p(`M${a} ${b-h-1}l${d} ${h+1}l${-d} ${h+1}`);
 const arrow=dir=>p(`M${48-18*dir} 48H${48+16*dir}M${48+3*dir} 35L${48+16*dir} 48L${48+3*dir} 61`);
 let art='';
 switch(id){
 case 'voice.wake':{
   const pickup=round?'M22 44V46A26 26 0 0 0 74 46V44':wide?'M18 40V52L35 69H61L78 52V40':'M22 39V55L33 68H63L74 55V39';
   art=panel(48-w,10,w*2,49,n)+p(pickup+`M48 71V84M${34+h} 84H${62-h}`);
   art+=b.id==='drak'||b.id==='grin'?p('M41 26H55M41 34H55M41 42H55'):
    round?p(`M13 28Q3 42 13 56M83 28Q93 42 83 56`):p(`M10 ${23+h}V${49-h}M86 ${23+h}V${49-h}`);
   break;
 }
 case 'gear.toggle':
   art=p(`M${8+h} 12H${88-h}M${22+visor*4} 24H${74-visor*4}M48 24V65M27 65H69`)+
    (round?p('M34 24Q35 37 48 51Q61 37 62 24'):p(`M30 ${27+h}L48 ${41+h}L66 ${27+h}`))+
    ring(24,68,a)+ring(72,68,a)+(classic?'':c(24,68,2)+c(72,68,2));
   break;
 case 'coupled.toggle':{
   const shift=visor*3;
   art='<g transform="rotate('+(-45+shift)+' 48 48)">'+panel(3,31+h/2,39,34-h,n)+panel(54,31+h/2,39,34-h,n)+p('M27 48H69')+'</g>';break;
 }
 case 'lock.toggle':
   art=panel(16,38,64,44,n)+p(round?'M30 38V30A18 18 0 0 1 66 30V38':`M30 38V21L${36+h} 12H${60-h}L66 21V38`)+ring(48,55,4.5)+p('M48 60V71');break;
 case 'door.open':
 case 'door.close':{
   const dir=id==='door.open'?-1:1;
   art=panel(10,11,76,73,n)+p(`M48 11V${30+h}M48 ${66-h}V84`)+hinge(30-4*dir,48,8*dir)+hinge(66+4*dir,48,-8*dir)+p('M22 48H38M58 48H74');
   break;
 }
 case 'atc.request':{
   const run=20+visor*2;
   art=ring(48,23,5)+p(`M${48-run} 43H${48+run}L61 57H35ZM48 43V29M38 58L${32-h} 84H${64+h}L58 58`)+
    p(round?'M34 14Q22 23 34 33M62 14Q74 23 62 33M24 7Q5 23 24 38M72 7Q91 23 72 38':
     `M34 14L${30-h} 23L34 32M62 14L${66+h} 23L62 32M23 8L${15-h} 23L23 38M73 8L${81+h} 23L73 38`);
   break;
 }
 case 'vtol.toggle':
   art=p(`M${20+h} 31L48 10L${76-h} 31M48 13V49M10 59L${31+h} 51L48 60L${65-h} 51L86 59M24 65V${83-h}M48 72V86M72 65V${83-h}`);
   break;
 case 'lights.toggle':
   art=(round?p('M52 20Q83 20 83 48Q83 76 52 76Q38 48 52 20Z'):panel(46,19,35,57,n))+
    p([25,39,53,67].map(y=>`M34 ${y}L10 ${y+h+1}`).join(''));break;
 case 'wings.open':art=p('M8 18L35 38V69L8 46ZM88 18L61 38V69L88 46ZM48 20V77M26 79H9V62M70 79H87V62');break;
 case 'wings.close':art=p('M24 14L38 36V81L24 60ZM72 14L58 36V81L72 60ZM8 58L19 69L8 80M88 58L77 69L88 80');break;
 case 'qt.toggle':art=p('M9 28H81L66 13M87 68H15L30 83M40 48H58M49 39V57');break;
 case 'ship.open':art=p('M47 7L72 32V77L61 88H35L24 77V32ZM24 40H72M24 61H72M48 40V88M24 55L9 70V79H24M72 55L87 70V79H72');break;
 case 'cargo.open':art=p('M48 8L84 28V68L48 88L12 68V28ZM12 28L48 48L84 28M48 48V88M30 18L66 38V54');break;
 case 'medical.open':art=p('M36 10H60V36H86V60H60V86H36V60H10V36H36Z');break;
 case 'mode.nav':art=p('M13 68L48 10L83 68L48 50ZM22 83L48 69L74 83');break;
 case 'mode.scm':art=p('M26 10H10V26M70 10H86V26M26 86H10V70M70 86H86V70M48 23L73 48L48 73L23 48ZM42 48H54');break;
 case 'mode.quantum':art=p('M9 43L31 22H66L88 43L66 74H31ZM24 46H60L49 35M60 46L49 57M73 41V51');break;
 case 'mode.weapons':art=p('M18 70V31L29 12L40 31V70ZM56 70V31L67 12L78 31V70ZM17 82H41M55 82H79M18 38H40M56 38H78');break;
 case 'engineering.open':art=p('M83 31L63 49L49 46L20 81L9 70L42 38L41 22L56 9L74 10L57 25L68 36L84 20ZM9 22L28 41M55 58L79 82L87 74L64 49');break;
 case 'armory.open':art=p('M48 7L82 20V53L72 70L48 88L24 70L14 53V20ZM48 21V70M31 48H65M38 36L48 21L58 36');break;
 case 'contract.open':art=p('M31 16H16V86H80V16H65M32 9H64V27H32ZM31 50L41 60L63 38M31 73H62');break;
 case 'mineral.list':art=p('M10 42L24 18H52L66 42L38 78ZM10 42H66M38 78L28 42L38 18L48 42L38 78M70 17H88M74 31H88M74 50H88M68 68H88');break;
 case 'view.back':art=p('M33 12L9 36L33 60M11 36H63L84 55V63L67 80H39');break;
 case 'gunner.open':art=p('M17 60L28 40H68L79 60V76H17ZM34 40V11H43V40M53 40V11H62V40M8 85H88M40 58H56');break;
 case 'walk.open':art=p('M12 20L36 9L60 20L84 9V76L60 87L36 76L12 87ZM36 9V76M60 20V87');break;
 case 'deck.up':art=p('M13 50L48 70L83 50M13 66L48 86L83 66M48 9V53M29 28L48 9L67 28');break;
 case 'deck.down':art=p('M13 46L48 26L83 46M13 30L48 10L83 30M48 87V43M29 68L48 87L67 68');break;
 case 'film.play.recent':art=p('M16 33A35 35 0 1 1 18 67M13 12V35H36M42 32L64 48L42 64Z');break;
 case 'map.show':
   art=ring(48,48,32)+p(`M48 8V20M48 76V88M8 48H20M76 48H88M26 69L${38+h} 35L69 26L${58-h} 61ZM26 69L69 26`);break;
 case 'view.next':
 case 'view.prev':
   art=panel(8,19,80,58,n)+p(`M${22+h} 20V76`)+'<g transform="translate(10 0)">'+arrow(id==='view.next'?1:-1)+'</g>';break;
 case 'page.next':
 case 'page.prev':{
   const tail=25+visor*3,tip=84-h,y=10+2*visor;
   const tri=round?`M${tail} ${y+5}Q${tail} ${y-3} ${tail+7} ${y+1}L${tip-1} 44Q${tip+6} 48 ${tip-1} 52L${tail+7} ${95-y}Q${tail} ${99-y} ${tail} ${91-y}Z`:
    `M${tail} ${y}L${tip} 48L${tail} ${96-y}Z`;
   art='<g transform="'+(id==='page.next'?'translate(0 0)':'translate(96 0) scale(-1 1)')+'"><path fill="'+col+'" stroke-width="2" d="'+tri+'"/>'+
    (classic?p(`M${tail-11} ${y+5}V${91-y}`):wide?p(`M${tail-12} 26V70`):'')+'</g>';break;
 }
 case 'audio.down':
 case 'audio.up':
 case 'audio.mute':
   art=p(`M10 ${35+h/2}H25L46 ${12+h}V${84-h}L25 ${61-h/2}H10Z`)+
    p(id==='audio.mute'?'M59 37L81 59M59 59L81 37':id==='audio.up'?'M57 48H83M70 35V61':'M57 48H83');break;
 case 'audio.turn':
 case 'view.turn':
 case 'page.turn':
   art=p(round?'M15 42A34 34 0 0 1 77 31M82 17L78 34L61 30M81 54A34 34 0 0 1 19 65M14 79L18 62L35 66':
    `M15 42V30L30 14H61L78 31M78 16V31H63M81 54V66L66 82H35L18 65M18 80V65H33`)+
    (id==='audio.turn'?p('M32 43H39L49 35V61L39 53H32ZM57 41Q64 48 57 55'):
      panel(31,35,34,26,Math.min(5,n))+p(id==='page.turn'?'M40 44H54M40 52H49':'M44 35V61'));break;
 default:art=extended(id,maker,col,panel,ring);break;
 case 'none':
   art=round?c(48,48,14)+p('M42 48H54'):p(`M${35-h} 48H${61+h}`);break;
 }
 const ends=round?'round':classic?'square':'butt';
 const skew=id.startsWith('page.')?0:b.lean;
 return `<g fill="none" stroke="${col}" stroke-width="${b.width}" stroke-linejoin="${round?'round':'bevel'}" stroke-linecap="${ends}" transform="translate(48 48) skewX(${skew}) translate(-48 -48)">${art}</g>`;
}
function face(id,maker,active=false,enabled=true) {
 const b=get(maker),on=active&&enabled,ink=on?b.surface:b.accent;
 // Most vendor apps render white titles near y=82. Reserve a dark sill, even
 // on Origin and Crusader's light consoles. Use a dot plus fill for "on".
 const base=b.light?'#173042':b.base;
 const cap=on?b.accent:b.surface;
 const rail=`<path d="${b.rail}" fill="none" stroke="${ink}" opacity=".75" stroke-width="1.6"/>`;
 const d=b.cut,shape=d?`<path d="M1 ${d}L${d} 1H95V${70-d/2}L${95-d} 70H1Z" fill="${cap}"/>`:
  `<rect x="1" y="1" width="94" height="69" rx="${b.radius*.58}" fill="${cap}"/>`;
 return `<rect width="96" height="96" fill="${base}"/>${shape}${rail}<g opacity="${enabled?'1':'.43'}" transform="translate(16 6) scale(.665)">${glyph(id,b.id,ink)}</g>${on?'<circle cx="87" cy="61" r="3.5" fill="'+ink+'"/>':''}`;
}
module.exports={get,themes,glyph,face};
