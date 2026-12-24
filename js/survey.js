
// Coordinates are in the same north-up survey at every zoom level. The castle
// is a half-scale architectural drawing inside the school grounds.
export const campus = { x: 1190, y: 510, scale: .5 };
export const bounds = {
  world: [0,0,3200,2000],
  grounds: [490,240,2000,1300],
  hogsmeade: [1950,974,1170,800],
  castle: [1190,510,720,450],
  film: [1030,428,1050,650],
};

// The last value is how far in a name first becomes legible on the survey.
export const sites = {
  lake: [1290,1330,0], 'forbidden-forest': [516,608,0],
  'hogsmeade-village': [2512,1457,0], 'quidditch-pitch': [2580,465,0],
  'hogsmeade-station': [1578,1811,0], 'hagrids-hut': [899,788,0],
  greenhouses: [2104,549,0], 'main-gates': [865,307,0],
  'black-lake-landing': [1448,1639,0], cove: [1533,1033,1],
  'carriage-road': [498,1192,0], 'great-lawn': [1518,386,1],
  'flying-lawn': [2411,776,1], 'vegetable-pumpkin-patch': [2113,809,1],
  'whomping-willow': [1127,559,1], 'dragon-pavilion': [347,287,1],
  'stables-paddock': [898,536,1], 'gatehouse-img02': [679,1467,1],
  'beauxbatons-carriage': [1057,898,1], 'durmstrang-ship': [966,1266,1],
  'event-snape-quirrell': [357,810,2], 'event-crouch-discovered': [606,722,2],
  'event-harry-patronus': [788,1067,2], 'event-dementors-kiss': [1792,1196,2],
  'event-lupin-transforms': [1184,397,2],
  'shrieking-shack': [2151,1182,0], 'sirius-cavern': [2615,1032,1],
  honeydukes: [2401,1378,2], zonkos: [2542,1378,2], 'madam-puddifoots': [2660,1383,2],
  'three-broomsticks': [2287,1410,2], scrivenshafts: [2393,1559,2],
  gladrags: [2605,1544,2], 'hogsmeade-post-office': [2501,1653,2],
  'hogs-head': [2152,1604,2], 'dervish-banges': [2781,1485,2], 'stile-end-road': [2942,1316,1],
};

// Buildings, bridges and courtyards drawn as a second interpretation of the site.
export const filmSites = {
  'movie-entrance-courtyard': [1549,886], 'movie-moving-staircases': [1561,699],
  'movie-quad-courtyard': [1717,720], 'movie-viaduct': [1741,934],
  'movie-stone-bridge': [1372,910], 'movie-clock-tower': [1278,817],
  'movie-covered-bridge': [1170,792], 'movie-stone-circle': [1065,779],
  'movie-central-tower': [1715,557], 'movie-long-gallery': [1380,653],
  'movie-bridge-24': [1506,535], 'movie-dark-tower': [1304,540],
};
const repeat = (n, draw) => Array.from({length:n}, (_,i)=>draw(i)).join('');
const at = (x,y,angle,art) => `<g transform="translate(${x} ${y}) rotate(${angle})">${art}</g>`;
const tau = Math.PI*2;
// The model in relief builds everything where the survey draws it.
// `record` lists what is drawn while a survey is made for it.
let record, origin = [0,0,0];
function mark(kind,x,y,angle,...rest) {
  const [ox,oy,turn] = origin, c = Math.cos(turn*tau/360), s = Math.sin(turn*tau/360);
  record?.[kind]?.push([ox+x*c-y*s,oy+x*s+y*c,turn+angle,...rest]);
}
// A group drawn about its own origin.
function group(x,y,angle,draw) {
  origin = [x,y,angle];
  const art = draw();
  origin = [0,0,0];
  return at(x,y,angle,art);
}
function stamp(name,x,y,s=1,angle=0) {
  mark(name,x,y,angle,+s);
  return `<use href="#land-${name}" transform="translate(${Math.round(x)} ${Math.round(y)}) rotate(${angle}) scale(${s})"/>`;
}

const legend = `<defs>
  <pattern id="land-roof" width="6" height="6" patternUnits="userSpaceOnUse">
    <rect width="6" height="6" fill="#d7b297"/><path d="M0 0H6M0 3H6M2 0V3M5 3V6" stroke="#8b5131" stroke-width=".7"/>
  </pattern>
  <pattern id="land-waves" width="90" height="40" patternUnits="userSpaceOnUse">
    <path d="M4 8q10-2 19 0t20 0m14 4h12M40 28q10-2 19 0t20 0M5 33h13" stroke="#537e78" stroke-width="1.1" fill="none"/>
  </pattern>
  <pattern id="land-field" width="12" height="42" patternUnits="userSpaceOnUse" patternTransform="rotate(27)">
    <path d="M2 0V42M6 0V42" stroke="#aa9055" stroke-width="1" fill="none"/>
  </pattern>
  <g id="land-oak" stroke-width="1.4" stroke="#45533c">
    <path d="M-4 18Q-23 17-19 1T-6-16Q3-24 13-14T17 6Q16 20 3 17Z" fill="#9aa881"/>
    <path d="M-12 -11Q-5 -22 5 -16Q17 -16 14 -2Q17 7 5 10Q-4 14 -7 8Q-18 8 -14 -2Z" fill="#cdd4a7"/>
    <path d="M-15 10l6 5m-1-9 9 10M5 10l3 5m-9-17 3 5m6-11 3 6" fill="none"/>
  </g>
  <g id="land-pine" stroke="#3e5341" stroke-linejoin="round">
    <path d="M-2 -26L-9 -10L-6 -11L-14 1L-9 0L-18 15L-1 11L16 16L9 2L13 3L4 -11L7 -10Z" fill="#8ca087" stroke-width="1.6"/>
    <path d="M-1 -21V22M-1 -10L-5 -6M-1 -3L-10 6M-1 4L-9 12M-1 -8L5 1M-1 0L9 10" fill="none" stroke-width="1.6"/>
  </g>
  <g id="land-reed" stroke="#526746" fill="none" stroke-width="1.2">
    <path d="M-9 4l-4-6m7 6-3-14M-3 3l1-11M0 4l4-6m2 6 5-11m-3 11 6-3"/>
  </g>
  <g id="land-peak" fill="none" stroke="#937a50">
    <path d="M-55 24L-29 3L-20 0L-3 -29L5 -21L8 -14L16 -11L32 12L41 15L55 26L12 14L-4 18L-24 14Z" fill="#f4edda" stroke-width="1.7"/>
    <path d="M-3 -29L-1 -16L-6 -9L5 -1L-2 8L0 14M-13 -13L-7 -12L-6 -7L4 -6L4 -13L10 -10M-23 3L-32 14M-15 -2L-22 9"/>
    ${repeat(10,i=>`<path d="M${i*3+2} ${i*3-12}l${15-i} ${24-i*2}"/>`)}
  </g>
  <g id="land-wheel" stroke="#714727" fill="#f1dfc2">
    <circle r="10" stroke-width="2"/><path d="M-10 0H10M0 -10V10M-7 -7L7 7M-7 7L7 -7"/><circle r="3"/>
  </g>
</defs>`;

function contours(cx,cy,rx,ry,angle,n) {
  const curve = (r) => 'M'+Array.from({length:100},(_,i)=>{
    const t = i*tau/100;
    const k = r*(1 + .105*Math.sin(3*t+cx) + .067*Math.cos(5*t+r) + .023*Math.sin(13*t+cy));
    return `${Math.round(Math.cos(t)*rx*k)} ${Math.round(Math.sin(t)*ry*k)}`;
  }).join('L')+'Z';
  return at(cx,cy,angle,`<path d="${repeat(n,i=>curve(.25+.75*i/n))}" fill="none" stroke="#ac8251" opacity=".43" stroke-width="1.45"/>`);
}

function house(x,y,w,h,a=0,kind) {
  const u=w/2, v=h/2, j=Math.min(v,u)*.75;
  mark('house',x,y,a,w,h,kind);
  return at(x,y,a,`<path d="M${-u+3} ${-v+4}h${w}v${h}h-${w}Z" fill="#654227" opacity=".27"/>
    <path d="M${-u} ${-v}h${w}v${h}h-${w}Z" stroke="#5e3821" stroke-width="2.8" fill="url(#land-roof)"/>
    <path d="M${-u} ${-v}L${j-u} 0H${u-j}L${u} ${-v}M${-u} ${v}L${j-u} 0H${u-j}L${u} ${v}" stroke-width="1.8" stroke="#754a30" fill="none"/>
    <path d="M${-u} ${v}L${j-u} 0H${u-j}L${u} ${v}Z" fill="#78402a" opacity=".32"/>`);
}

function roads(d, size=16, paved) {
  record?.road.push([d,size,paved]);
  return `<g stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="${d}" stroke="#92683e" stroke-width="${size+4}"/>
    <path d="${d}" stroke="#fff1d1" stroke-width="${size}"/>
    <path d="${d}" stroke="#b18758" stroke-width="1.5" stroke-dasharray="7 9"/>
  </g>`;
}

export const shore = `M692 1278C761 1207 829 1253 876 1192S838 1121 931 1104Q997 1092 1015 1049
  C1123 976 1165 1056 1252 1004S1395 930 1470 973Q1498 1001 1570 1018
  C1650 1030 1731 995 1799 1064S1711 1152 1838 1194Q1960 1241 1923 1302
  C1908 1340 1842 1353 1875 1396Q1896 1460 1799 1515C1713 1557 1692 1621 1591 1618
  S1487 1677 1375 1645Q1290 1609 1206 1636C1103 1679 1044 1598 969 1584S856 1578 821 1518
  Q797 1485 726 1460C641 1413 615 1344 692 1278Z`;
export const track = 'M-176 2210C222 2172 369 1952 660 1899S1103 1799 1592 1855S2158 1801 2438 1882S2821 2220 3388 1741';
export const lawns = 'M1108 287Q1484 181 1811 353L1784 505L1202 546Z M1937 620L2227 679L2398 921L2151 916Z';
export const crops = 'M1817 335L2000 355L2212 391L2198 474L1804 481Z M1900 610L1993 633L1957 779L1897 758Z';
export const bank = 'M958 941Q1060 879 1168 932Q1321 978 1396 937T1613 965Q1847 918 1928 991';
export const fence = 'M921 980Q1091 942 1188 981M1639 988Q1810 947 1901 996';
export const river = 'M-430 2080C-202 1840 13 1922 153 1669S489 1532 692 1399' +
  'M1870 1317Q1944 1395 1999 1384C2105 1353 2070 1482 2198 1498S2257 1691 2477 1736S2547 1838 2507 1951T2866 2290';

function lake() {
  const water = '#accccb';
  return `<g stroke="#4a7570" fill="none">
    <path d="${shore}" fill="${water}" stroke-width="4"/>
    <path d="${river}" stroke-width="32"/><path d="${river}" stroke="${water}" stroke-width="26"/>
    ${repeat(4,i=>`<path d="${shore}" stroke-width="${i<2?1.9:1.2}" opacity="${.91-.17*i}"
      transform="translate(1300 1300) scale(${.986-i*.014} ${.979-i*.023}) translate(-1300 -1300)"/>`)}
    <path d="${shore}" fill="url(#land-waves)" opacity=".54"/>
    <path d="M1430 1659L1448 1639Q1436 1598 1351 1562T1290 1330Q1300 1173 1533 1033"
      stroke-dasharray="4 13" stroke-linecap="round" stroke-width="4"/>
    ${[[1303,1472,-27],[1403,1127,54],[1137,1187,124]].map(([x,y,a])=>mark('boat',x,y,a) ?? at(x,y,a,
      '<path d="M0-25Q17-8 9 19H-9Q-17-8 0-25ZM-9-4H9M-10 5H10M0-18V14" fill="#f4dfb1" stroke="#735237" stroke-width="2.4"/>')).join('')}
    ${mark('ship',966,1266,34) ?? at(966,1266,34,'<path d="M0-73C36-54 33 14 23 62H-23C-33 14-36-54 0-73ZM-18-30H18M-22 40H22M0-74V63M-43-34H43M-52 3H52M-39 38H39" fill="#cdab87" stroke="#67412c" stroke-width="4"/>')}
  </g>`;
}

function highlands() {
  let seed = 327;
  const random = () => ((seed = seed*16807 % 2147483647) / 2147483647);
  const ridge = (x,y,w,tilt,n) => group(x,y,tilt,()=>repeat(n,i=>
    stamp('peak',i*w/n,Math.sin(i)*56+random()*64,(.7+random()*.95).toFixed(2))));
  function wood(x,y,w,h,n) {
    let trees = '';
    record?.wood.push([x,y,w,h]);
    origin = [x,y,0];
    for (let i=0;i<n;i++) {
      const angle=random()*tau, r=Math.sqrt(random());
      const dx=w*r*Math.cos(angle),dy=h*r*Math.sin(angle);
      trees+=stamp(random()<.4?'oak':'pine',dx,dy,(.58+.76*random()).toFixed(2), Math.round(random()*16-8));
    }
    origin = [0,0,0];
    return at(x,y,0,`<ellipse rx="${w}" ry="${h}" fill="#c6d4af" opacity=".55"/>${trees}`);
  }
  const trees = [
    [285,615,422,293,360],[481,546,310,231,210],[440,850,241,125,106],
    [161,998,185,358,158],[940,119,310,136,130],[1139,460,94,96,22],
    [2087,245,243,107,62],[3048,516,187,371,154],[2837,879,296,97,83],
    [1942,1087,98,145,41],[675,1016,110,141,25],[889,1666,205,51,28],
    [1266,1967,263,119,68],[3134,1732,315,301,157],[2360,2001,193,118,57],
  ];
  return [
    [-15,472,573,1093,12,15],[544,166,442,236,-20,14],[1277,90,489,130,20,13],
    [1934,-40,786,280,-9,18],[2844,163,423,259,-5,13],[3327,905,525,849,37,17],
    [2542,935,362,152,0,9],[2211,1128,223,192,-18,10],[18,1564,617,253,-38,15],
    [413,2104,606,414,-12,18],[2845,2110,636,474,28,14],[1733,2240,601,247,-10,11],
    [1096,690,190,318,26,7],[1772,911,240,102,4,6],[1463,915,220,82,-8,6],
  ].map(args=>contours(...args)).join('') +
    ridge(-130,240,960,-14,13)+ridge(1000,41,1420,-3,16)+ridge(2376,44,1000,13,16)+
    ridge(2527,982,520,-11,7)+ridge(78,1864,1036,4,14)+ridge(2549,2055,740,-16,13)+
    trees.map(args=>wood(...args)).join('')+
    repeat(385,i=>stamp('reed',random()*3330,random()*2025,(.45+random()*.68).toFixed(2)));
}

function woodlandEdge() {
  return `<g stroke="#896849" stroke-width="2" fill="none">
    <path d="${bank}"/><path d="${bank}" transform="translate(0 7)"/>
    <path d="M925 979Q1091 942 1188 981M1639 988Q1810 947 1901 996"/>
    <path d="${fence}" stroke-width="18" stroke-dasharray="2 6"/>
    ${repeat(18,i=>stamp('reed',782+i*17,1532+Math.sin(i*.4)*11,.9))}
    ${repeat(16,i=>stamp('reed',1567+i*17,1043+Math.sin(i*.7)*9,.72))}
  </g>`;
}

function pitch() {
  return group(2580,465,-21,()=>`<g stroke="#5a5136" fill="#e9d9b1" stroke-width="2.5">
    <ellipse rx="263" ry="155"/>${mark('pitch',0,0,0) ?? ''}
    <ellipse rx="240" ry="131" stroke-width="25" stroke="#9d8761" stroke-dasharray="2.8 4.4"/>
    ${repeat(12,i=>{
      const x = 242*Math.cos(tau*i/12), y = 133*Math.sin(tau*i/12);
      mark('stand',x,y,i*30,36,28);
      return at(x.toFixed(1),y.toFixed(1),i*30,'<path d="M-18-14H18V14H-18ZM-18-14L18 14M-18 14L18-14" fill="#b47754"/>');
    })}
    <ellipse rx="198" ry="103" fill="#b5c89b"/>
    <ellipse rx="187" ry="93" fill="none" stroke="#fdf9e3" stroke-width="4"/>
    <circle r="41" fill="none" stroke="#fffbe7" stroke-width="4"/>
    <path d="M0-92V92M-164 -27H-126V27H-164M164-27H126V27H164" stroke="#fffbe7" fill="none" stroke-width="4"/>
    ${repeat(3,i=>{
      for (const x of [-164,164]) mark('hoop',x,i*19-19,0,i%2 ? 62 : 48);
      return `<circle cx="-164" cy="${i*19-19}" r="6"/><circle cx="164" cy="${i*19-19}" r="6"/>`;
    })}
  </g>`);
}

function farms() {
  return `${pitch()}
    ${group(2104,549,18,()=>`<g fill="#cbd9b5" stroke="#516c50" stroke-width="2">
      ${repeat(4,i=>mark('glass',0,i*42-63,0,196,30) ?? at(0,i*42-63,0,`<path d="M-98 -15H98V15H-98ZM-98 0H98${repeat(12,j=>`M${j*16-88} -15v30`)}"/>`))}
    </g>`)}
    ${group(2113,809,17,()=>`<g stroke="#896e3d" stroke-width="2">
      <path d="M-114 -68H114V68H-114Z" fill="url(#land-field)"/>${mark('patch',0,0,0,228,136) ?? ''}
      ${repeat(6,i=>repeat(5,j=>mark('pumpkin',-84+i*33+j%2*9,-48+j*24,0,5+(i+j)%5) ??
        `<circle cx="${-84+i*33+j%2*9}" cy="${-48+j*24}" r="${5+(i+j)%5}" fill="#dfa969"/>`))}
    </g>`)}
    ${group(898,536,-12,()=>mark('paddock',3.5,0,0,163,128) ??
      '<path d="M-78 -64H85V64H-78ZM-78 32H85" stroke="#957349" stroke-width="5" stroke-dasharray="12 3" fill="#dfe1bc"/>')}
    ${house(871,481,108,36,-12,'stable')}
    ${house(899,788,79,57,19,'hut')}${house(862,796,37,30,-7,'hut')}${stamp('oak',846,742,1.42)}
    ${mark('arena',347,287,32,53) ?? at(347,287,32,'<path d="M-53 -18L-18 -53H18L53 -18V18L18 53H-18L-53 18ZM-53 -18L53 18M-18-53L18 53M-53 18L53-18M-18 53L18-53" stroke="#793729" stroke-width="3" fill="#e3b796"/>')}
    ${stamp('oak',1127,559,2.95,28)}
    ${group(1057,898,-5,()=>`${house(0,0,61,43,0,'coach')}${stamp('wheel',-16,-22)}${stamp('wheel',-16,22)}`)}
    ${house(661,1451,48,38,-31,'lodge')}${house(699,1484,48,38,-31,'lodge')}`;
}

function railway() {
  return `<g fill="none" stroke="#4f4333">
    <path d="${track}" stroke-width="25" stroke-dasharray="3 8"/>
    <path d="${track}" stroke-width="14"/><path d="${track}" stroke="#fff8dc" stroke-width="8"/>
    ${mark('platform',1581,1835.5,6.5,276,23) ?? ''}<path d="M1444 1820l274 31" stroke-width="23"/><path d="M1444 1820l274 31" stroke="#edce99" stroke-width="16"/>
  </g>${house(1578,1811,148,41,6,'station')}${house(1583,1802,47,52,6,'station')}
    ${repeat(4,i=>house(1254+i*61,1834+i*2,56,21,1,'train'))}`;
}

function village() {
  const street = 'M2015 1592C2224 1584 2296 1418 2478 1448S2771 1458 2942 1316Q3040 1250 3410 1306';
  const lanes = 'M2187 1544Q2137 1454 2138 1408T2151 1182M2274 1495L2197 1362Q2330 1284 2554 1308T2849 1381' +
    'M2377 1452L2341 1319M2486 1448L2511 1305M2603 1462L2627 1314M2736 1438L2671 1326' +
    'M2154 1556L2209 1686Q2390 1620 2471 1614T2792 1555L2865 1363' +
    'M2314 1476L2381 1634M2434 1448L2464 1616M2577 1464L2553 1603M2698 1449L2736 1572';
  const facades = [
    [2237,1348,-21],[2294,1348,-18],[2337,1412,-12],[2411,1328,-9],[2461,1340,0],[2460,1399,8],
    [2556,1340,13],[2584,1418,-2],[2647,1336,5],[2753,1365,-22],[2792,1382,-15],[2871,1312,-14],
    [2147,1653,-15],[2223,1581,-23],[2246,1630,-10],[2331,1595,-14],[2390,1501,-9],
    [2505,1500,3],[2500,1567,7],[2625,1507,0],[2674,1540,-9],[2770,1535,-13],[2873,1456,-10],
    [2842,1500,-25],[2338,1687,-12],[2425,1655,5],[2616,1640,-16],[2690,1628,-6],[2780,1613,-19],
  ];
  return `${roads(street,27,true)}${roads(lanes,11,true)}
    ${roads('M2942 1316Q2954 1180 2780 1166T2615 1032M2151 1182Q2062 1252 1989 1379',7)}
    ${facades.map(([x,y,a],i)=>house(x,y,30+i%3*6,21+i%4*3,a)).join('')}
    ${[['honeydukes',60,46,-9],['zonkos',54,47,12],['three-broomsticks',69,41,-29],
      ['madam-puddifoots',57,41,-12],['scrivenshafts',46,33,-26],['gladrags',56,31,-9],
      ['hogsmeade-post-office',68,35,-6],['hogs-head',57,37,-20],['dervish-banges',47,36,-27],
      ['shrieking-shack',82,44,18]].map(([key,w,h,a])=>house(sites[key][0],sites[key][1],w,h,a,key)).join('')}
    ${house(2179,1196,35,48,18,'shack')}${house(2261,1384,33,30,-29)}
    ${mark('cave',2610,1030,0) ?? ''}<path d="M2580 1044q18-60 60-6l-4 5q-32-34-47 4Z" fill="#573d2c" stroke="#362318"/>
    ${mark('bridge',2224,1525,-25,76,40) ?? at(2224,1525,-25,'<path d="M-38 -20H38V20H-38Z" fill="#ead7b7" stroke="#71472c" stroke-width="3"/><path d="M-36 -13h72M-36 13h72" stroke="#825839" stroke-width="2"/>')}
    ${repeat(16,i=>stamp('oak',2185+28*i,1298-Math.sin(i/6)*34,1.05))}
    ${repeat(10,i=>stamp('oak',2389+34*i,1712-Math.sin(i/5)*40,.9))}`;
}

export function renderSurvey() {
  const carriage = 'M1578 1811C1360 1778 792 1775 679 1467S487 1314 498 1192Q538 914 657 842T728 536Q720 413 865 307T1157 275C1377 264 1369 341 1518 386Q1632 421 1600 507L1595 582';
  const drive = 'M865 307Q1030 374 1037 537T1072 785Q1120 864 1258 900Q1338 939 1460 930L1553 910Q1710 949 1882 905T2120 922Q2215 1036 2138 1408';
  const path = 'M512 956Q661 841 899 788Q992 717 1072 785L1142 717L1251 708' +
    'M757 842Q779 691 866 638T897 527M1038 500L1127 559L1229 553M679 1467Q774 1522 800 1600' +
    'M1057 898Q1010 843 899 788M1555 908Q1462 955 1533 1033M1578 1811L1448 1639' +
    'M1900 901Q1935 779 1985 687T2104 549L2219 572Q2311 664 2411 776Q2534 838 2570 936' +
    'M1518 386Q1708 291 1975 341T2393 551M2081 572Q1938 745 1994 852T2120 922M1994 852Q2325 960 2411 776T2646 600';
  return `${legend}<g class="survey">${highlands()}
    <path d="${lawns}" fill="#d9dfb5" opacity=".65"/>
    <path d="${crops}" fill="url(#land-field)"/>
    ${lake()}${woodlandEdge()}
    ${roads(carriage,19)}${roads(drive,19)}
    ${roads('M1566 1782C1804 1720 1843 1619 2015 1592',18)}
    ${roads(path,9)}
    ${roads('M912 776Q808 650 606 722T357 810Q235 561 347 287M898 536Q720 556 600 551T341 472',6)}
    ${village()}${farms()}${railway()}
    ${group(865,307,-32,()=>house(-30,0,26,43,0,'gate')+house(30,0,26,43,0,'gate'))}
    ${group(1448,1639,20,()=>house(10,10,72,34,0,'boathouse')+house(-16,-12,12,50,0,'pier'))}
    ${group(1533,1033,20,()=>house(0,0,63,29,0,'boathouse')+house(15,17,12,40,0,'pier'))}
  </g>`;
}

// What the survey draws, or the film plan, in its own units:
// [x, y, turn, size] for trees, reeds, peaks and pumpkins, [x, y, turn, width,
// depth, kind] for buildings and likewise for the yards and beds, [x, y]
// for the cave, [x, y, turn, height] for hoops, [x, y, turn, radius] for towers and the pavilion,
// [x, y, 0, x, y, width] for the film bridges, [x, y, half width, half depth]
// for woods and [path, width, paved] for roads.
export function standing(film) {
  record = Object.fromEntries(('oak pine reed peak wood house stand hoop glass ship tower boat road pitch patch ' +
    'pumpkin paddock arena platform bridge cave span court stone').split(' ').map(kind => [kind,[]]));
  film ? filmPlan() : renderSurvey();
  const all = record;
  record = undefined;
  return all;
}

export function filmPlan() {
  const tower = (x,y,r) => mark('tower',x,y,0,r+3) ?? at(x,y,0,`<circle r="${r+3}" fill="#60442e"/>
    <circle r="${r-2}" fill="#b1b5a0" stroke="#efdfbe" stroke-width="3"/>
    <path d="${repeat(18,i=>`M0 0L${Math.cos(tau*i/18)*(r-4)} ${Math.sin(tau*i/18)*(r-4)}`)}"
      fill="none" stroke="#53594b" stroke-width="1.2"/><circle r="7" fill="#786343"/>`);
  const bridge = (from,to,wide) => {
    const d=`M${from}L${to}`;
    mark('span',...from.split(' ').map(Number),0,...to.split(' ').map(Number),wide);
    return `<g fill="none"><path d="${d}" stroke="#52341f" stroke-width="${wide+5}"/>
      <path d="${d}" stroke="#f4e5c3" stroke-width="${wide}"/>
      <path d="${d}" stroke="#957249" stroke-width="${wide-5}" stroke-dasharray="1 6"/></g>`;
  };
  const court = (x,y,w,h) => mark('court',x,y,0,w,h) ?? at(x,y,0,`<path d="M0 0H${w}V${h}H0Z" stroke="#ad8661" stroke-width="12" fill="#eddcbb"/>
    <path d="M0 0H${w}V${h}H0Z" fill="none" stroke="#5b311b" stroke-width="9" stroke-dasharray="5 11"/>
    <circle cx="${w/2}" cy="${h/2}" r="22" fill="#9dbdb4" stroke="#886140" stroke-width="4"/>`);
  return `${bridge('1313 539','1716 535',22)}${bridge('1281 817','1509 948',29)}
    ${bridge('1549 884','1853 956',39)}${bridge('1065 779','1278 817',24)}
    ${bridge('1278 818','1561 697',20)}
    ${court(1296,560,230,220)}${court(1580,588,269,246)}
    ${court(1468,824,161,112)}${court(1209,735,148,142)}
    ${house(1307,644,224,66,90)}${house(1410,570,199,54)}
    ${house(1407,676,171,43,-11)}${house(1539,643,212,53,90)}
    ${house(1463,782,242,62)}${house(1707,587,294,75)}
    ${house(1831,722,291,70,90)}${house(1585,749,167,48,90)}
    ${house(1721,825,261,47)}${house(1764,684,158,47,90)}
    ${house(1167,797,188,27,10)}
    ${tower(1304,540,51)}${tower(1278,817,46)}${tower(1561,699,67)}
    ${tower(1715,557,74)}${tower(1834,591,33)}${tower(1829,835,38)}
    ${tower(1468,818,31)}${tower(1628,818,29)}${tower(1849,955,20)}
    ${repeat(9,i=>mark('stone',1065+46*Math.cos(tau*i/9),779+46*Math.sin(tau*i/9),i*40) ??
      `<ellipse cx="${1065+46*Math.cos(tau*i/9)}" cy="${779+46*Math.sin(tau*i/9)}" rx="8" ry="5" stroke="#5c4c3d" stroke-width="1.7" fill="#9f9682"/>`)}`;
}
