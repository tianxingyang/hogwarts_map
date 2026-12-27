export const harbour = {
  mouth: [1355,461], beach: [1366,546], exit: [1463,898],
};
export const forecourt = [[1460,917],[1497,911],[1509,906],[1580,906],[1603,917],
  [1599,931],[1576,939],[1553,957],[1532,957],[1514,939],[1474,935]];

// Shared junctions of the two approaches. A route follows the bends of
// the drive and the high street, not the names floating over the buildings.
export const approaches = {
  landing: 'M2804 305Q2748 302 2714 288T2606 256L2582 259L2576 291',
  crossing: 'M2576 291C2480 372 2265 393 1990 390',
  inlet: 'M1990 390C1720 388 1434 372 1355 461',
  tunnel: 'M1355 461Q1347 503 1366 546',
  climb: 'M1366 546C1413 601 1374 688 1412 764S1463 849 1463 898',
  grass: 'M1463 898Q1461 931 1492 927T1544 915L1544 908.5',
  road: 'M2804 305C2960 330 3020 430 3015 600S3080 1000 3000 1180Q2966 1252 2942 1316',
  street: 'M2942 1316C2771 1458 2660 1478 2478 1448S2224 1584 2015 1592',
  wall: 'M2015 1592C1900 1612 1750 1615 1640 1590S1410 1570 1400 1505',
  drive: 'M1400 1505C1400 1380 1450 1250 1500 1130S1544 1010 1544 945',
  apron: 'M1544 945L1544 908.5',
};

// The shore below the school is a cliff, from the inlet round to the lawns.
export const cliff = [[1160,512],[1191,505],[1224,493],[1260,482],[1300,472],[1322,470],
  [1355,468],[1385,466],[1420,468],[1470,465],[1518,466],[1580,463],[1650,464],
  [1700,468],[1750,470],[1784,474],[1820,480],[1846,492],[1862,507],[1880,530],
  [1897,560],[1910,590],[1925,620],[1954,666],[1990,720],
  [2018,766],[2060,840],[2088,907],[2120,960]];
const cliffPath = cliff.slice(0,-1).reverse().map(p=>'L'+p.join(' ')).join('');

// Long overlapping ridges, with a pass behind the station and a gap for
// the river. The SVG draws hachures along these same spines.
export const ridges = [
  [-200,68,950,-12,124,206], [650,-86,980,6,93,159],
  [1460,-64,1170,-4,125,168], [2170,-207,670,12,110,138],
  [-175,1920,1120,-3,132,188], [580,2070,1300,3,103,181],
  [2310,2170,1280,-15,127,163], [3300,295,865,88,92,156],
  [2370,1060,520,-5,41,78],
];

// Coordinates are in the same survey at every zoom level. The castle is a
// half-scale architectural drawing inside the school grounds. The grounds are
// laid out after the map by LukeGki (hogwartslukegki.wordpress.com) with north
// to the left: the oak doors face west down the page, the lake lies under the
// cliff behind the castle and to the south, and the station is across the water.
export const campus = { x: 1190, y: 510, scale: .5 };
export const bounds = {
  world: [0,0,3200,2000],
  grounds: [520,240,2420,1370],
  hogsmeade: [1950,974,1170,800],
  castle: [1190,510,720,450],
  film: [1030,428,1050,650],
};

// The last value is how far in a name first becomes legible on the survey.
// The lake is named near its west shore, which a phone's overview still shows.
export const sites = {
  lake: [2160,680,0], 'forbidden-forest': [560,640,0],
  'hogsmeade-village': [2512,1457,0], 'quidditch-pitch': [1760,1340,0],
  'hogsmeade-station': [2798,279,0], 'hagrids-hut': [845,1217,0],
  greenhouses: [1090,950,0], 'main-gates': [1400,1505,0],
  'black-lake-landing': [2566,268,0], cove: [...harbour.mouth,1],
  'carriage-road': [1690,1600,0], 'great-lawn': [1690,1010,1],
  'flying-lawn': [1838,1100,1], 'vegetable-pumpkin-patch': [1310,1090,1],
  'whomping-willow': [1070,1180,1], 'dragon-pavilion': [640,1560,1],
  'stables-paddock': [1040,1400,1], 'gatehouse-img02': [1924,1667,1],
  'beauxbatons-carriage': [1330,1390,1], 'durmstrang-ship': [2300,960,1],
  'event-snape-quirrell': [610,1005,2], 'event-crouch-discovered': [880,1340,2],
  'event-harry-patronus': [2690,876,2], 'event-dementors-kiss': [1972,742,2],
  'event-lupin-transforms': [1150,1120,2],
  'shrieking-shack': [2151,1182,0], 'sirius-cavern': [2615,1032,1],
  honeydukes: [2401,1378,2], zonkos: [2542,1378,2], 'madam-puddifoots': [2660,1383,2],
  'three-broomsticks': [2287,1410,2], scrivenshafts: [2393,1559,2],
  gladrags: [2605,1544,2], 'hogsmeade-post-office': [2501,1653,2],
  'hogs-head': [2152,1604,2], 'dervish-banges': [2781,1485,2], 'stile-end-road': [2942,1316,1],
};

// Buildings, bridges and courtyards drawn as a second interpretation of
// the site. The third coordinate anchors labels to the 3D architecture.
export const filmSites = {
  'movie-entrance-courtyard': [1549,886,49], 'movie-moving-staircases': [1561,699,291],
  'movie-quad-courtyard': [1717,720,4], 'movie-viaduct': [1741,934,37],
  'movie-stone-bridge': [1372,910,43], 'movie-clock-tower': [1278,817,224],
  'movie-covered-bridge': [1170,792,72], 'movie-stone-circle': [1065,779,12],
  'movie-central-tower': [1715,557,333], 'movie-long-gallery': [1380,653,93],
  'movie-bridge-24': [1498,512,101], 'movie-dark-tower': [1304,540,268],
};
// Steps from the film jetty, in survey coordinates, rising to the door
// of the cliff wing. The book route still enters the rock below them.
export const shoreSteps = [
  [1370,425,-128],[1418,425,-101],[1478,432,-68],[1494,458,-57],
  [1542,465,-30],[1586,482,-5],[1586,513,2],[1586,550,2],
];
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
  <radialGradient id="land-deep" cx=".58" cy=".49" r=".64">
    <stop stop-color="#87afae"/><stop offset=".75" stop-color="#aecac3"/><stop offset="1" stop-color="#c1d2bf"/>
  </radialGradient>
  <pattern id="land-shingle" width="28" height="19" patternUnits="userSpaceOnUse">
    <rect width="28" height="19" fill="#f1e2c4"/>
    <path d="M3 2h2m7 4h2m-3 7h1m9 3h3m-5-7h3M3 17h1" stroke="#ac8859" stroke-linecap="round" stroke-width="1.4"/>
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

function house(x,y,w,h,a=0,kind,wing) {
  const u=w/2, v=h/2, j=Math.min(v,u)*.75;
  mark('house',x,y,a,w,h,kind,wing);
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

// The castle stands at the head of a cliff. The water runs under it and opens out to the south.
export const shore = `M1160 512C1131 512 1128 487 1128 470C1128 417 1133 382 1160 354C1192 321 1245 288 1290 274C1343 255 1412 236 1480 231
  C1548 224 1630 249 1700 246C1770 243 1833 218 1900 214C1967 210 2028 222 2100 220C2172 218 2253 241 2330 240
  C2407 239 2488 240 2560 255C2632 270 2707 294 2760 330C2813 366 2852 417 2880 470C2908 523 2923 597 2930 650
  C2937 703 2928 757 2920 790C2912 823 2913 840 2880 850C2847 860 2773 845 2720 850C2667 855 2608 862 2560 880
  C2512 898 2473 932 2430 960C2387 988 2340 1037 2300 1050C2260 1063 2220 1055 2190 1040C2160 1025 2142 993 2120 960
  ${cliffPath}Z`;
// The line ends at the station.
export const track = 'M2565 196.9L2960 258C3140 286 3270 130 3300 -460';
export const lawns = 'M1575 965L1880 950Q2040 1020 2080 1150L1560 1280Q1500 1110 1575 965Z M1740 1040L1935 1048L1950 1150L1730 1158Z';
export const crops = 'M1196 1168L1420 1162L1424 1215L1200 1225Z M1002 1066L1178 1066L1170 1108L1010 1112Z';
// The wall of the grounds, open at the gates.
export const bank = 'M905 1490Q1130 1462 1368 1506M1432 1506Q1620 1548 1800 1568T2045 1562';
export const fence = 'M772 1171Q890 1150 968 1128M1195 1012Q1183 1090 1196 1160';
export const river = 'M-430 60C-150 180 100 80 330 240S720 330 880 420S1060 470 1140 492' +
  'M2170 1040C2056 1092 2054 1149 2079 1290C2099 1390 2190 1451 2224 1525C2251 1583 2293 1592 2275 1665S2385 1759 2477 1740S2547 1838 2507 1951T2866 2290';

function lake() {
  const water = '#accccb';
  return `<g stroke="#4a7570" fill="none">
    <path d="${shore}" fill="url(#land-deep)" stroke-width="4"/>
    <path d="${river}" stroke-width="32"/><path d="${river}" stroke="${water}" stroke-width="26"/>
    ${repeat(4,i=>`<path d="${shore}" stroke-width="${i<2?1.9:1.2}" opacity="${.91-.17*i}"
      transform="translate(2250 560) scale(${.986-i*.014} ${.979-i*.023}) translate(-2250 -560)"/>`)}
    <path d="${shore}" fill="url(#land-waves)" opacity=".54"/>
    <path d="${approaches.crossing} ${approaches.inlet}"
      stroke-dasharray="4 13" stroke-linecap="round" stroke-width="4"/>
    ${[[2440,352,-111],[1930,389,-90],[1490,410,-104]].map(([x,y,a])=>mark('boat',x,y,a) ?? at(x,y,a,
      '<path d="M0-25Q17-8 9 19H-9Q-17-8 0-25ZM-9-4H9M-10 5H10M0-18V14" fill="#f4dfb1" stroke="#735237" stroke-width="2.4"/>')).join('')}
    ${mark('ship',2300,960,-25) ?? at(2300,960,-25,'<path d="M0-73C36-54 33 14 23 62H-23C-33 14-36-54 0-73ZM-18-30H18M-22 40H22M0-74V63M-43-34H43M-52 3H52M-39 38H39" fill="#cdab87" stroke="#67412c" stroke-width="4"/>')}
  </g>`;
}

// Short strokes run up the steep bank. The narrow end of each stroke
// points inland, to distinguish a cliff from the rings in the water.
function lakeside() {
  const lip = (distance) => cliff.map(([x,y],i)=>{
    const a = cliff[Math.max(0,i-1)], b = cliff[Math.min(i+1,cliff.length-1)];
    const reach = distance*Math.min(1,i/3,(cliff.length-1-i)/4)/Math.hypot(b[0]-a[0],b[1]-a[1]);
    return [Math.round(x+(a[1]-b[1])*reach),Math.round(y+(b[0]-a[0])*reach)];
  });
  const strokes = cliff.slice(1).map(([x,y],i)=>{
    const [ax,ay] = cliff[i], dx=x-ax, dy=y-ay, length=Math.hypot(dx,dy);
    const count=Math.round(length/5);
    return repeat(count,j=>{
      const h = (18+9*Math.cos(i*3+j*11)+3*(j%4))*Math.min(1,(i+1)/4,(cliff.length-i-1)/4);
      const u = Math.round(ax+dx*j/count), v = Math.round(ay+dy*j/count);
      return `M${u} ${v}l${Math.round(-dy*h/length+2)} ${Math.round(dx*h/length+2)}`;
    });
  }).join('');
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="#85613e">
    <path d="M${cliff.join('L')}L${lip(32).reverse().join('L')}Z" fill="#ac936f" opacity=".35"/>
    ${[9,20,34,50].map((d,i)=>`<path d="M${lip(d).join('L')}" stroke-width="1.6" opacity="${.65-i*.12}"/>`).join('')}
    <path d="${strokes}" stroke-width="1.6"/>
    <path d="M${cliff.join('L')}" stroke="#664e39" stroke-width="3.3"/>
    <path d="M${lip(-7).join('L')}" stroke="#3f6967" stroke-width="2" opacity=".7"/>
    ${at(...harbour.mouth,0,`<path d="M-37 10Q-30-12 0-14T37 8L27 19Q0 6-29 20Z" fill="#907255" stroke-width="2"/>
      <path d="M-28 11Q-22-5 0-6Q22-6 28 11Q0 7-28 11" fill="#343d32" stroke="#3a3021" stroke-width="3"/>
      <path d="M-17 5l10-1M-27 -5l16-2M5-1l9 1M-14-11H11" stroke="#c8e0cc" stroke-width="1.4"/>
      ${repeat(13,i=>`<path d="M${i*5-30} 13q-5-4 1-${7+(i*7)%17}" stroke="#506034" stroke-width="3"/>`)}`)}
  </g>`;
}

function approach() {
  return `<g stroke="#97754f" stroke-width="2">
    <path d="M${forecourt.join('L')}Z" fill="url(#land-shingle)"/>
    <path d="${approaches.grass}" fill="none" stroke="#937450" stroke-dasharray="2 6" stroke-width="3"/>
    ${at(...harbour.exit,0,`<path d="M-24 2Q-22-14-1-16T24 2Z" fill="#b9aa86"/>
      <path d="M-16 2Q0-19 16 2Z" fill="#453627" stroke="#6b563d"/>`)}
  </g>`;
}

function highlands() {
  let seed = 327;
  const random = () => ((seed = seed*16807 % 2147483647) / 2147483647);
  const ridge = (x,y,w,tilt,height,r) => {
    const crest = u => r*(.22*Math.sin(u/88)+.13*Math.sin(u/39+y));
    const spine = repeat(Math.ceil(w/12),i=>`${i?'L':'M'}${12*i} ${Math.round(crest(12*i))}`);
    const strokes = repeat(Math.ceil(w/7),i=>{
      const u=i*7, length=Math.round(r*(.15+.23*random())*Math.sin(Math.PI*u/w));
      return `M${u} ${Math.round(crest(u))}l${Math.round(length*.55)} ${length}`;
    });
    return at(x,y,tilt,`<g fill="none" stroke="#907448" opacity=".64">
      <path d="${spine}" stroke-width="2"/><path d="${strokes}" stroke-width="1.3"/>
      ${repeat(Math.ceil(w/245),i=>stamp('peak',i*245+42,crest(i*245+42),(.56+height/210+random()*.29).toFixed(2)))}
    </g>`);
  };
  function wood(x,y,w,h,n) {
    let trees = '';
    record?.wood.push([x,y,w,h]);
    origin = [x,y,0];
    for (let i=0;i<n;i++) {
      const angle=random()*tau, r=Math.sqrt(random());
      const dx=w*r*Math.cos(angle),dy=h*r*Math.sin(angle);
      const species=random()<.4?'oak':'pine', size=(.58+.76*random()).toFixed(2), tilt=Math.round(random()*16-8);
      const [hx,hy]=sites['hagrids-hut'];
      if (Math.hypot(x+dx-hx,y+dy-hy)>76) trees+=stamp(species,dx,dy,size,tilt);
    }
    origin = [0,0,0];
    return at(x,y,0,`<ellipse rx="${w}" ry="${h}" fill="#c6d4af" opacity=".55"/>${trees}`);
  }
  const trees = [
    [285,615,422,293,360],[481,546,310,231,210],[440,850,241,125,106],
    [161,998,185,358,158],[940,119,310,136,130],[910,790,100,240,75],
    [960,335,150,100,55],[3140,620,95,330,110],[3090,1130,110,100,45],
    [850,1100,115,150,45],[675,1016,110,141,25],[889,1666,205,51,28],
    [1266,1967,263,119,68],[3134,1732,315,301,157],[2360,2001,193,118,57],
  ];
  return [
    [-15,472,573,1093,12,15],[544,166,442,236,-20,14],[1277,90,489,130,20,13],
    [1934,-40,786,280,-9,18],[2844,163,423,259,-5,13],[3327,905,525,849,37,17],
    [2542,935,362,152,0,9],[2211,1128,223,192,-18,10],[18,1564,617,253,-38,15],
    [413,2104,606,414,-12,18],[2845,2110,636,474,28,14],[1733,2240,601,247,-10,11],
    [1096,690,190,318,26,7],[1772,911,240,102,4,6],[1463,915,220,82,-8,6],
  ].map(args=>contours(...args)).join('') +
    ridges.map(args=>ridge(...args)).join('')+
    trees.map(args=>wood(...args)).join('')+
    repeat(385,i=>stamp('reed',random()*3330,random()*2025,(.45+random()*.68).toFixed(2)));
}

function woodlandEdge() {
  return `<g stroke="#896849" stroke-width="2" fill="none">
    <path d="${bank}"/><path d="${bank}" transform="translate(0 7)"/>
    <path d="${fence}"/>
    <path d="${fence}" stroke-width="18" stroke-dasharray="2 6"/>
    ${repeat(18,i=>stamp('reed',2195+i*13,1068+Math.sin(i*.4)*8,.9))}
    ${repeat(16,i=>stamp('reed',1948+i*8.5,702+i*16,.72))}
  </g>`;
}

function pitch() {
  return group(1760,1340,-15,()=>`<g stroke="#5a5136" fill="#e9d9b1" stroke-width="2.5">
    <ellipse rx="263" ry="155"/>${mark('pitch',0,0,0) ?? ''}
    <ellipse rx="240" ry="131" stroke-width="25" stroke="#9d8761" stroke-dasharray="2.8 4.4"/>
    ${repeat(12,i=>{
      const angle=tau*(i+.5)/12, x=242*Math.cos(angle), y=133*Math.sin(angle);
      mark('stand',x,y,i*30+15,36,28);
      return at(x.toFixed(1),y.toFixed(1),i*30+15,'<path d="M-18-14H18V14H-18ZM-18-14L18 14M-18 14L18-14" fill="#b47754"/>');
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
    ${group(1090,950,96,()=>`<g fill="#cbd9b5" stroke="#516c50" stroke-width="2">
      ${repeat(4,i=>mark('glass',0,i*42-63,0,196,30) ?? at(0,i*42-63,0,`<path d="M-98 -15H98V15H-98ZM-98 0H98${repeat(12,j=>`M${j*16-88} -15v30`)}"/>`))}
    </g>`)}
    ${group(1310,1090,6,()=>`<g stroke="#896e3d" stroke-width="2">
      <path d="M-114 -68H114V68H-114Z" fill="url(#land-field)"/>${mark('patch',0,0,0,228,136) ?? ''}
      ${repeat(6,i=>repeat(5,j=>mark('pumpkin',-84+i*33+j%2*9,-48+j*24,0,5+(i+j)%5) ??
        `<circle cx="${-84+i*33+j%2*9}" cy="${-48+j*24}" r="${5+(i+j)%5}" fill="#dfa969"/>`))}
    </g>`)}
    ${group(1040,1400,-8,()=>mark('paddock',3.5,0,0,163,128) ??
      '<path d="M-78 -64H85V64H-78ZM-78 32H85" stroke="#957349" stroke-width="5" stroke-dasharray="12 3" fill="#dfe1bc"/>')}
    ${house(1017,1344,108,36,-8,'stable')}
    ${house(...sites['hagrids-hut'].slice(0,2),79,57,19,'hut')}${house(808,1225,37,30,-7,'hut')}${stamp('oak',772,1207,1.18)}
    ${mark('arena',640,1560,32,53) ?? at(640,1560,32,'<path d="M-53 -18L-18 -53H18L53 -18V18L18 53H-18L-53 18ZM-53 -18L53 18M-18-53L18 53M-53 18L53-18M-18 53L18-53" stroke="#793729" stroke-width="3" fill="#e3b796"/>')}
    ${stamp('oak',1070,1180,2.95,28)}
    ${group(1330,1390,-5,()=>`${house(0,0,61,43,0,'coach')}${stamp('wheel',-16,-22)}${stamp('wheel',-16,22)}`)}
    ${house(1905,1650,48,38,-31,'lodge')}${house(1943,1683,48,38,-31,'lodge')}`;
}

function railway() {
  return `<g fill="none" stroke="#4f4333">
    <path d="${track}" stroke-width="25" stroke-dasharray="3 8"/>
    <path d="${track}" stroke-width="14"/><path d="${track}" stroke="#fff8dc" stroke-width="8"/>
    ${mark('platform',2800,253,8.8,276,23) ?? ''}<path d="M2664 232l272 42" stroke-width="23"/><path d="M2664 232l272 42" stroke="#edce99" stroke-width="16"/>
  </g>${house(2798,279,148,41,8.8,'station')}${house(2804,270,47,52,8.8,'station')}
    ${repeat(4,i=>house(2600+i*61,202.3+i*9.44,56,21,8.8,'train'))}`;
}

// These paths need a graded shoulder as well as a centreline. Keep the
// bends in one place for the drawing, the terrain and the strips of gravel.
export const paths = {
  pitch: 'M1518 1085Q1650 1080 1740 1100T1790 1180',
  hut: 'M1512 1100Q1300 1200 1150 1230T850 1238',
  forest: 'M835 1215Q794 1104 610 1005T380 860Q300 700 420 520',
  arena: 'M850 1238Q820 1400 650 1545',
  shack: 'M2280 1493Q2193 1434 2167 1339T2151 1182',
  cave: 'M2942 1316Q2954 1180 2780 1166T2615 1032',
  lanes: 'M2274 1495L2207 1364Q2330 1284 2554 1308T2849 1381' +
    'M2377 1452L2341 1319M2486 1448L2489 1305M2603 1462L2627 1314M2736 1438L2671 1326' +
    'M2154 1556L2209 1686M2327 1644Q2390 1620 2471 1614T2792 1555L2865 1363' +
    'M2314 1476L2381 1634M2434 1448L2464 1616M2577 1464L2553 1603M2698 1449L2736 1572',
  village: 'M2942 1316Q3040 1250 3410 1306',
  gallery: 'M1524 952Q1300 982 1198 905Q1188 805 1198 650L1236 595Q1271 556 1335 531',
};

export const villageBridge = [2224,1525,-29,76,44];
function village() {
  const street = approaches.street+paths.village;
  const lanes = paths.shack+paths.lanes;
  const facades = [
    [2237,1348,-21],[2294,1348,-18],[2337,1412,-12],[2411,1328,-9],[2461,1340,0],[2460,1399,8],
    [2556,1340,13],[2584,1418,-2],[2647,1336,5],[2753,1365,-22],[2792,1382,-15],[2871,1312,-14],
    [2147,1653,-15],[2204,1668,-23],[2211,1625,-10],[2331,1595,-14],[2390,1501,-9],
    [2505,1500,3],[2500,1567,7],[2625,1507,0],[2674,1540,-9],[2770,1535,-13],[2873,1456,-10],
    [2842,1500,-25],[2347,1681,-12],[2425,1655,5],[2616,1640,-16],[2690,1628,-6],[2780,1613,-19],
  ];
  return `${roads(street,27,true)}${roads(lanes,11,true)}
    ${roads(paths.cave,7)}
    ${facades.map(([x,y,a],i)=>house(x,y,30+i%3*6,21+i%4*3,a)).join('')}
    ${[['honeydukes',60,46,-9],['zonkos',54,47,12],['three-broomsticks',69,41,-29],
      ['madam-puddifoots',57,41,-12],['scrivenshafts',46,33,-26],['gladrags',56,31,-9],
      ['hogsmeade-post-office',68,35,-6],['hogs-head',57,37,-20],['dervish-banges',47,36,-27],
      ['shrieking-shack',82,44,18]].map(([key,w,h,a])=>house(sites[key][0],sites[key][1],w,h,a,key)).join('')}
    ${house(2179,1196,35,48,18,'shack')}${house(2261,1384,33,30,-29)}
    ${mark('cave',2610,1030,0) ?? ''}<path d="M2580 1044q18-60 60-6l-4 5q-32-34-47 4Z" fill="#573d2c" stroke="#362318"/>
    ${mark('bridge',...villageBridge) ?? at(...villageBridge.slice(0,3),'<path d="M-38 -22H38V22H-38Z" fill="#ead7b7" stroke="#71472c" stroke-width="3"/><path d="M-36 -13h72M-36 13h72" stroke="#825839" stroke-width="2"/>')}
    ${repeat(16,i=>stamp('oak',2185+28*i,1298-Math.sin(i/6)*34,1.05))}
    ${repeat(10,i=>stamp('oak',2389+34*i,1712-Math.sin(i/5)*40,.9))}`;
}

export function renderSurvey() {
  // The carriages come round the lake from the station, through the village and along the wall to the gates.
  const path = 'M1543 996Q1400 962 1250 968L1180 955'+paths.hut+
    'M887 1249Q974 1315 1035 1370'+paths.pitch+'M1540 1020Q1850 990 1976 971' +
    paths.gallery+'M1411 1390L1350 1390'+approaches.landing;
  return `${legend}<g class="survey">${highlands()}
    <path d="${lawns}" fill="#d9dfb5" opacity=".65"/>
    <path d="${crops}" fill="url(#land-field)"/>
    ${lake()}${lakeside()}${woodlandEdge()}
    ${roads(approaches.wall,19)}${roads(approaches.drive,19)}
    ${roads(approaches.road,18)}
    ${roads(path,9)}
    ${roads(paths.forest+paths.arena,6)}
    ${approach()}${village()}${farms()}${railway()}
    ${group(1400,1505,6,()=>house(-30,0,26,43,0,'gate')+house(30,0,26,43,0,'gate'))}
    ${group(2566,262,196,()=>house(10,10,72,34,0,'boathouse')+house(-16,-12,12,50,0,'pier'))}
  </g>`;
}

// Cache only the fixed ink. Re-tessellating thousands of SVG paths in
// separate compositor tiles during a zoom can leave fragments of another
// tile in the lake. Keep a small overview for motion and redraw the visible
// rectangle from the source vectors at rest, never a 5x bitmap of the world.
export function cacheSurvey(image) {
  const base=document.createElement('canvas'), detail=document.createElement('canvas');
  const raster=canvas=>canvas.getContext('2d',{willReadFrequently:true});
  const ctx=raster(base), fine=raster(detail);
  if (!ctx || !fine) return null;
  const density=Math.min(.8,.55*devicePixelRatio);
  base.className='survey-base';
  detail.className='survey-detail';
  base.width=Math.round(image.width*density);
  base.height=Math.round(image.height*density);
  ctx.drawImage(image,0,0,base.width,base.height);
  detail.hidden=true;
  image.after(base,detail);
  image.hidden=true;
  let previous;
  return (x,y,scale,width,height,rest)=>{
    const resolution=Math.min(2,devicePixelRatio,2560/width,2048/height);
    const refine=rest && (scale*resolution>density*1.1 || scale*resolution<density*.5);
    base.hidden=refine;
    detail.hidden=!refine;
    if (!refine) return;
    const key=[x,y,scale,width,height,resolution].join(',');
    if (previous===key) return;
    previous=key;
    const sx=-x/scale, sy=-y/scale;
    detail.width=Math.ceil(width*resolution);
    detail.height=Math.ceil(height*resolution);
    detail.style.left=sx+'px';
    detail.style.top=sy+'px';
    detail.style.width=width/scale+'px';
    detail.style.height=height/scale+'px';
    fine.scale(detail.width/width,detail.height/height);
    fine.translate(x,y);
    fine.scale(scale,scale);
    fine.drawImage(image,-440,-440,image.width,image.height);
  };
}

// What the survey draws, or the film plan, in its own units:
// [x, y, turn, size] for trees, reeds, peaks and pumpkins, [x, y, turn, width,
// depth, kind] for buildings and likewise for the yards and beds, [x, y]
// for the cave, [x, y, turn, height] for hoops, [x, y, turn, radius] for towers and the pavilion,
// Film records end with the architectural role of each wing, tower or court.
// [x, y, 0, x, y, width, role] for the film bridges, [x, y, half width, half depth]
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
  const wing = (role,x,y,w,h,turn=0) => {
    const roof=house(x,y,w,h,turn,undefined,role);
    if (role!=='hall' && role!=='bridge') return roof;
    const hall=role==='hall';
    return at(x,y,turn,`<rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" fill="#8ca1a2" stroke="#5c4231" stroke-width="3"/>
      <path d="M${-w/2} 0h${w}v${h/2}h${-w}Z" fill="#334956" opacity=".53"/>
      <path d="M${-w/2} 0h${w}" stroke="#f6d897" stroke-width="2"/>
      ${hall ? repeat(8,i=>`<path d="M${-82+i*24} 23v23h6V23Z" fill="#e7cc95" stroke="#745332" stroke-width="2"/>`)
        : repeat(3,i=>`<circle cx="${i*62-62}" r="6" fill="#46545a" stroke="#edce8e" stroke-width="2"/>`)}`);
  };
  const tower = (role,x,y,r) => {
    mark('tower',x,y,0,r+3,role);
    const square=role==='clock' || role==='dark' || role==='central';
    const a=r*(role==='dark' ? .61 : .8);
    const turret=(x,y)=>`<circle cx="${x}" cy="${y}" r="10" fill="#506773" stroke="#ead3a2" stroke-width="3"/>`;
    return at(x,y,0,`<circle r="${r+3}" fill="#60442e"/>
      <circle r="${r-2}" fill="#819697" stroke="#efdfbe" stroke-width="3"/>
      <path d="${repeat(16,i=>`M0 0L${Math.cos(tau*i/16)*(r-4)} ${Math.sin(tau*i/16)*(r-4)}`)}"
        fill="none" stroke="#354955" stroke-width="1.3"/>
      ${square ? `<path d="M${-a} ${-a}h${a*2}v${a*2}h${-a*2}Z" fill="#708390" stroke="#684929" stroke-width="3"/>
        <path d="M${-a} ${-a}l${2*a} ${2*a}h${-2*a}l${2*a} ${-2*a}" fill="#405868" stroke="#785c42" stroke-width="2"/>
        ${repeat(4,i=>at(0,0,i*90,turret(a,a)))}` : ''}
      ${role==='stairs' ? repeat(3,i=>at(0,0,i*120,turret(0,r*.73))) : ''}
      <circle r="6" fill="#e3b466" stroke="#61452a" stroke-width="2"/>`);
  };
  const bridge = (role,from,to,wide) => {
    const d=`M${from}L${to}`;
    mark('span',...from.split(' ').map(Number),0,...to.split(' ').map(Number),wide,role);
    return `<g fill="none"><path d="${d}" stroke="#52341f" stroke-width="${wide+5}"/>
      <path d="${d}" stroke="#f4e5c3" stroke-width="${wide}"/>
      <path d="${d}" stroke="#957249" stroke-width="${wide-5}" stroke-dasharray="1 6"/></g>`;
  };
  const court = (role,x,y,w,h) => mark('court',x,y,0,w,h,role) ?? at(x,y,0,`<path d="M0 0H${w}V${h}H0Z" stroke="#ad8661" stroke-width="12" fill="#eddcbb"/>
    <path d="M0 0H${w}V${h}H0Z" fill="none" stroke="#5b311b" stroke-width="9" stroke-dasharray="5 11"/>
    <circle cx="${w/2}" cy="${h/2}" r="22" fill="#9dbdb4" stroke="#886140" stroke-width="4"/>`);
  const climb='M'+shoreSteps.map(([x,y])=>x+' '+y).join('L');
  return `<g fill="none" stroke-linejoin="round">
      <path d="${climb}" stroke="#754a30" stroke-width="15"/>
      <path d="${climb}" stroke="#f0dfa9" stroke-width="11"/>
      <path d="${climb}" stroke="#866344" stroke-width="10" stroke-dasharray="1 4"/>
    </g>
    ${group(1355,430,180,()=>house(16,30,12,39,0,'pier')+house(0,0,45,56,0,'boathouse')+
      '<circle cy="13" r="10" fill="#465968" stroke="#dfbd7b" stroke-width="2"/>')}
    ${bridge('suspension','1332 510','1665 514',16)}${bridge('stone','1281 817','1509 948',29)}
    ${bridge('viaduct','1549 884','1853 956',39)}${bridge('timber','1065 779','1278 817',24)}
    ${bridge('crossing','1278 818','1561 697',20)}
    ${court('garden',1296,560,230,220)}${court('quad',1580,588,269,246)}
    ${court('entrance',1468,824,161,112)}${court('clock',1209,735,148,142)}
    ${wing('abbey',1307,644,224,66,90)}${wing('north',1410,570,199,54)}
    ${wing('gallery',1407,676,171,43,-11)}${wing('library',1539,643,212,53,90)}
    ${wing('chapter',1463,782,242,62)}${wing('cliff',1707,587,294,75)}
    ${wing('east',1831,722,291,70,90)}${wing('gate',1585,749,167,48,90)}
    ${wing('hall',1721,825,261,47)}${wing('cloister',1764,684,158,47,90)}
    ${wing('bridge',1167,797,188,27,10)}
    ${tower('dark',1304,540,51)}${tower('clock',1278,817,46)}${tower('stairs',1561,699,67)}
    ${tower('central',1715,557,74)}${tower('spire',1834,591,33)}${tower('belfry',1829,835,38)}
    ${tower('south',1468,818,31)}${tower('east',1628,818,29)}${tower('watch',1849,955,20)}
    ${repeat(9,i=>mark('stone',1065+46*Math.cos(tau*i/9),779+46*Math.sin(tau*i/9),i*40) ??
      `<ellipse cx="${1065+46*Math.cos(tau*i/9)}" cy="${779+46*Math.sin(tau*i/9)}" rx="8" ry="5" stroke="#5c4c3d" stroke-width="1.7" fill="#9f9682"/>`)}`;
}
