
// A single survey grid for the castle. Paths for doors, labels and footsteps
// use the same units as the masonry, including on floors with few named rooms.
// What stands on the floor being drawn. The model in relief is raised from it.
let solid = { walls: [], turrets: [], doors: [] };
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const at = (x, y, art, angle = 0) => `<g transform="translate(${x} ${y}) rotate(${angle})">${art}</g>`;
const use = (id, x, y, angle = 0) => {
  if (id === 'door' || id === 'portal') solid.doors.push([x, y, id === 'door' ? 15 : 29]);
  return `<use href="#plan-${id}" transform="translate(${x} ${y}) rotate(${angle})"/>`;
};
const line = (d, cls = '') => `<path class="${cls}" d="${d}"/>`;
const rect = (x, y, w, h) => `M${x} ${y}h${w}v${h}h-${w}Z`;
const ring = (x, y, r) => `M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 -${2*r} 0Z`;
const row = (id, count, x, y, dx, dy, angle = 0) =>
  repeat(count, i => use(id, x + dx*i, y + dy*i, angle));

const masonry = `<defs>
  <pattern id="plan-stone" width="5" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
    <rect width="5" height="8" fill="#755033"/><path d="M1 0v8M3 0v4" stroke="#d8bc88" stroke-width=".85"/>
  </pattern>
  <pattern id="plan-tile" width="27" height="27" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="27" height="27" fill="#f9edd1"/><path d="M0 27V0H27" fill="none" stroke="#c4a977" stroke-width=".7"/>
    <path d="M0 0h2v2h-2Z" fill="#b99c6a"/>
  </pattern>
  <pattern id="plan-flag" width="31" height="18" patternUnits="userSpaceOnUse">
    <rect width="31" height="18" fill="#f7eacf"/><path d="M0 0H31M0 9H31M18 0V9M5 9v9" stroke="#d4b989" opacity=".57" stroke-width=".8"/>
  </pattern>
  <g id="plan-pier" fill="#e3c594" stroke-width="1.4">
    <path d="M-8 -6H8V6H-8Z"/><circle r="6"/><circle r="3" fill="#715134"/>
  </g>
  <g id="plan-window" fill="#fffdf6" stroke-width="1.3">
    <path d="M-14 -9H14V9H-14ZM-14 -3H14M-14 3H14M-11 -9V9M11 -9V9M0 -3V3"/>
  </g>
  <g id="plan-buttress" fill="url(#plan-stone)" stroke-width="1.8">
    <path d="M-9 5V-17H-6V-25H6V-17H9V5ZM-9 -14H9"/>
  </g>
  <g id="plan-door" stroke-width="1.5">
    <path d="M-15 -10H15V10H-15Z" fill="#f9efd8" stroke="none"/>
    <path d="M-15 -9V9M15 -9V9M-14 0V-29"/><path d="M-14 -29A29 29 0 0 1 15 0" stroke-dasharray="2 2"/>
  </g>
  <g id="plan-portal">
    <path d="M-29 -11H29V11H-29Z" fill="#f9efd8" stroke="none"/>
    <path d="M-29 -10V10M29 -10V10M-28 0V-28M28 0V-28" stroke-width="2.4"/>
    <path d="M-28 -28A28 28 0 0 1 0 0A28 28 0 0 1 28 -28" stroke-dasharray="2 2"/>
  </g>
  <g id="plan-seat" stroke-width="1.2" fill="#e4d0a9"><rect x="-7" y="-6" width="14" height="12" rx="2"/><path d="M-7 3H7"/></g>
  <g id="plan-desk" fill="#f1dfbc"><path d="M-22 -8H22V8H-22ZM-19 -5H19V5H-19Z"/>${row('seat',2,-12,18,24,0)}</g>
  <g id="plan-book" stroke-width="1.3" fill="#e4cf9e">
    <path d="M-8 -46H8V46H-8ZM0 -46V46"/>
    ${line(repeat(16,i => `M-8 ${i*5.5-43}h${i%3===1?16:8}m1 1h6`))}
  </g>
  <g id="plan-cask" fill="#f0dfb9"><circle r="12"/><circle r="9"/><path d="M-5 -7V7M5 -7V7"/></g>
  <g id="plan-bed" fill="#fff8e5">
    <path d="M-12 -25H12V25H-12ZM-9 -21H9V-11H-9ZM-12 -8H12M-12 -5H12"/>
  </g>
  <g id="plan-basin" fill="#fff8e5"><path d="M-12 -9H12V0a12 12 0 0 1 -24 0Z"/><ellipse rx="8" ry="5"/><circle cy="-7" r="1"/></g>
</defs>`;

function walls(d, outside = false) {
  const w = outside ? 16 : 10;
  solid.walls.push([d, w]);
  return `<g stroke-linejoin="round"><path d="${d}" stroke="#462a17" stroke-width="${w}"/>
    <path d="${d}" stroke="url(#plan-stone)" stroke-width="${w - 3}"/></g>`;
}

function stairs(x, y, w, h, angle = 0) {
  const n = Math.ceil(h / 7);
  return at(x, y, `<path d="${rect(-w/2,0,w,h)}" fill="#f6e6c2" stroke-width="2"/>
    ${line(repeat(n-1,i=>`M${-w/2} ${(i+1)*h/n}h${w}`))}
    <path d="M0 ${h-5}V5m-6 9 6-9 6 9" stroke-width="2.2"/>`, angle);
}

function turret(x, y, r, angle, spiral = true) {
  solid.turrets.push([x, y, r]);
  return at(x, y, `
    <circle r="${r}" fill="#f8e6c5" stroke="#492b17" stroke-width="14"/>
    <circle r="${r}" stroke="url(#plan-stone)" stroke-width="10"/>
    <circle r="${r-11}" stroke-width="1.4"/>
    ${repeat(7,i=>at(0,0,`<path d="M-7 -${r+5}h14v9l4 8h-22l4-8Z" fill="#fff4da" stroke-width="1.7"/>`,(i-3)*45))}
    ${spiral ? `<g stroke-width="1.3">
      <circle r="${r-20}"/><circle r="${r-24}"/>
      ${repeat(19,i=>`<path transform="rotate(${i*16})" d="M0 -8V-${r-24}"/>`)}
      <circle r="10" fill="#634427"/><circle r="5" fill="#fff2cf"/></g>` :
      `<circle r="${r-16}" stroke="#aa8150" stroke-width="2"/>${repeat(8,i=>at(0,0,use('pier',0,22-r),i*45))}`}
    ${use('door',0,r)}`, angle);
}

function quad(x, y, w, h) {
  const cx = w/2, cy = h/2;
  const arcade = (length, count) => repeat(count, i => {
    const start = length*i/count, end = length*(i+1)/count;
    return use('pier',start,0) + line(`M${start} 0Q${(start+end)/2} 15 ${end} 0`, 'etch');
  });
  return at(x,y,`<path d="${rect(0,0,w,h)}" fill="#e3e3bd" stroke-width="3"/>
    ${line(rect(7,7,w-14,h-14),'etch')}
    ${repeat(4,i=>`<g transform="translate(${cx} ${cy}) scale(${i%2?-1:1} ${i<2?-1:1})">
      <path d="M10 10H${cx-17}V${cy-17}H10V37Q33 33 37 10Z" fill="#c2cda3" stroke="#798162"/>
      <path d="M19 17H${cx-24}V${cy-24}H17V23" stroke="#869463" stroke-dasharray="2 4"/></g>`)}
    ${at(cx,cy,'<circle r="25" fill="#f8e8bf" stroke-width="2"/><circle r="19" fill="#aac7bc"/><circle r="7" fill="#f5d291"/><circle r="3"/>')}
    ${arcade(w,5)}${at(w,h,arcade(w,5),180)}${at(w,0,arcade(h,5),90)}${at(0,h,arcade(h,5),270)}`);
}

function refectory() {
  return `${repeat(4,i=>at(1043+i*56,325,`
    <path d="M-11 0H11V286H-11ZM-16 5H-21V280H-16ZM16 5H21V280H16Z" stroke-width="1.5" fill="#f1d7ac"/>
    ${repeat(16,j=>`<circle cx="-6" cy="${8+j*18}" r="2.3"/><circle cx="6" cy="${8+j*18}" r="2.3"/>`)}
    ${line('M0 8V280','etch')}`))}
    ${at(1127,269,line(rect(-94,-10,188,20))+row('seat',9,-80,-18,20,0,180))}
    ${line('M994 297H1260M994 301H1260')}
    ${[989,1268].map(x=>row('pier',6,x,318,0,62)).join('')}`;
}

function classroom(x,y,cols,rows) {
  return at(x,y,`${repeat(rows,j=>row('desk',cols,0,j*47,62,0))}`);
}

function study(x,y) {
  return at(x,y,`${row('book',2,-55,-28,110,0)}${line(rect(-34,-53,68,24))}
    ${use('seat',0,-66,180)}${use('seat',-17,-17)}${use('seat',17,-17)}
    ${line('M-41 50H41V-5H-41ZM-38 47H38V-2H-38Z','etch')}`);
}

// Enter from the south. The long east wall of the entrance hall is shared
// with the passage to the refectory. The four hourglasses sit in the hall.
export const outline = 'M148 148H311V114H578V102H784V145H904V224H986V210H1020V108L1050 78H1204L1234 108V210H1270V670H1190V697H986V682H914V702H804V738H648V702H548V714H364V670H226V636H148Z';
const forecourt = `${stairs(726,741,126,56)}
  ${line('M631 703V793H660M815 703V793H794M667 797L579 924M785 797L882 924','etch')}
  ${row('pier',2,648,782,156,0)}`;
const groundWalls = 'M148 245H903M330 148V245M578 111V245M290 308V568H148M148 308H914V682M587 308V701M364 575H587M364 575V670M548 575V702M986 211V683M986 211H1270M914 577H986';
const entries = [
  ['portal',726,738], ['portal',914,485,-90], ['portal',986,485,90], ['door',1127,210,180],
  ['door',914,638,90], ['door',587,481,-90], ['door',290,456,90], ['portal',436,575,180],
  ['door',236,245], ['door',444,245], ['door',686,245], ['door',726,308,180],
  ['door',314,308], ['door',562,308,180],
];
const grandStair = `${stairs(726,365,116,96)}${stairs(629,312,45,117,0)}${stairs(823,312,45,117,0)}
  ${line('M666 366H607M786 366H845M666 460V352H786V460','rail')}
  ${row('pier',2,664,463,124,0)}`;
// The tables in the kitchens line up with those in the hall above.
const tableAisle = [1007,636,1127,636];
const groundFit = `${classroom(185,338,2,4)}
  ${row('basin',3,222,168,40,0)}${line('M166 150V204H205V150M180 150V199')}
  ${at(445,172,line(rect(-70,-17,140,34))+row('seat',6,-58,28,23,0)+row('seat',6,-58,-28,23,0,180))}
  ${row('book',2,366,178,158,0)}${row('book',2,610,179,146,0)}${use('desk',682,145)}
  ${row('pier',3,621,500,0,72)}${row('pier',3,872,500,0,72)}
  ${row('seat',5,392,684,31,0)}${row('seat',5,392,614,31,0,180)}
  ${row('cask',3,1084,109,42,0)}
  ${repeat(4,i=>at(764+i*24,653,'<path d="M-7 -11H7L-7 11H7ZM-9 -13H9M-9 13H9" fill="#b37735" stroke-width="1.6"/>'))}
  ${line('M930 665l42-69M946 667l29-59M939 665l32-62')}
  ${row('window',6,148,302,0,51,90)}${row('window',3,395,114,50,0)}
  ${row('window',3,634,102,50,0)}${row('window',5,1270,312,0,63,90)}
  ${row('buttress',6,1270,281,0,63,90)}${row('buttress',5,150,281,0,58,-90)}
  ${row('window',4,1044,697,45,0)}${row('window',3,409,714,45,0)}`;

function groundFloor() {
  const lobby = [726,815, 726,540];
  const arch = [...lobby, 659,540, 649,481, 562,481];
  const west = [...arch, 562,550, 314,550];
  const north = [...arch, 562,276];
  const east = [...lobby, 815,540, 845,485, 1007,485];
  const pins = [
    ['doors',726,738,rect(649,702,155,96),[726,815]],
    ['entrance',726,540,'M587 308H914V702H587Z',lobby],
    ['stairs',726,395,rect(607,313,238,152),lobby],
    ['house-hourglasses',812,630,rect(760,589,133,99),[726,815,726,635]],
    ['hall',1127,453,rect(986,211,284,486),[...east,...tableAisle]],
    ['violet-rear-chamber',1127,155,'M1020 211V108L1050 78H1204L1234 108V211Z',[...east,1007,236,1127,236]],
    ['broom-cupboard',950,614,rect(914,577,72,105),[726,815,726,605,889,605,889,638,943,638]],
    ['waiting-chamber',456,642,rect(364,575,184,139),[...arch,562,550,436,550,436,610]],
    ['classroom-11',219,421,rect(148,308,142,260),[...west,314,456,260,456]],
    ['girls-bathroom-1f',248,206,rect(166,148,164,97),[...north,236,276]],
    ['staffroom',454,195,rect(330,114,248,131),[...north,444,276]],
    ['filchs-office',683,192,rect(578,102,222,143),[...north,686,276]],
  ];
  const drawing = `<path d="${outline}" fill="url(#plan-flag)"/>
    <path d="M588 310H913V702H588Z M989 211H1267V694H989Z" fill="url(#plan-tile)"/>
    ${forecourt}${quad(340,346,196,180)}${walls(outline,true)}${walls(groundWalls)}
    ${grandStair}${refectory()}${groundFit}
    ${turret(149,150,64,-35)}${turret(149,635,72,-135)}${turret(867,148,75,13,false)}
    ${turret(1270,210,49,50)}${turret(1271,669,62,135)}
    ${turret(608,710,47,-120)}${turret(844,710,47,120)}
    ${entries.map(args=>use(...args)).join('')}`;
  return { pins, drawing };
}

export function castlePlan(region) {
  solid = { walls: [], turrets: [], doors: [] };
  const { drawing, pins } = region === '1f' ? groundFloor() : upperFloor(region);
  const zones = pins.map(([key,,,shape]) =>
    `<g data-room="${key}"><path class="walls" d="${shape}"/></g>`).join('');
  return {
    width: 1440, height: 900,
    drawing: `${masonry}<g class="architecture" fill="none" stroke="#81583b" stroke-width="1.3">${drawing}</g>${zones}`,
    pins: pins.map(([key,x,y,,route]) => ({ key, x, y, route })),
    solid,
  };
}

// The landing and the two cloisters stay aligned as the reader changes floors.
const landing = [726,470];
const westArch = [...landing,562,481];
const northWalk = [...westArch,562,275];
const southWalk = [...westArch,562,550,436,550];
const eastWalk = [...landing,810,481,950,481];
const westWing = rect(148,308,142,260), southWing = rect(364,575,184,139);
const westRoute = [...westArch,562,550,314,550,314,456,260,456];
const northRooms = [rect(148,113,318,132),rect(466,113,318,132)];
const northLeft = [...northWalk,315,275], northRight = [...northWalk,637,275];
const eastRooms = [rect(986,210,284,211),rect(986,538,284,143)];
const teaching = {
  '2f': [
    ['dada-classroom',307,184,northRooms[0],northLeft],
    ['transfiguration-classroom',625,181,northRooms[1],northRight],
    ['history-of-magic-classroom',219,421,westWing,westRoute],
    ['muggle-studies-classroom',456,643,southWing,southWalk],
    ['hospital-wing',1125,313,eastRooms[0],[...eastWalk,950,350]],
    ['petrified-corridor',1094,481,rect(915,421,348,117),eastWalk],
    ['moaning-myrtle-bathroom',1126,610,eastRooms[1],[...eastWalk,1126,481]],
  ],
  '3f': [
    ['dada-office',312,185,northRooms[0],northLeft],
    ['mcgonagall-office',633,185,northRooms[1],northRight],
    ['headmaster-entrance',726,584,ring(726,596,87),landing],
  ],
  '4f': [
    ['charms-classroom',218,410,westWing,westRoute],
    ['trophy-room',372,275,rect(158,245,405,64),northWalk],
    ['umbridge-office',630,185,northRooms[1],northRight],
    ['forbidden-corridor-4f',1143,478,rect(986,421,284,117),eastWalk],
    ['one-eyed-witch',834,595,rect(779,533,124,142),[...landing,834,481]],
    ['gryffindor-shortcut-4f',443,649,southWing,southWalk],
  ],
  '5f': [
    ['library',1125,460,rect(986,210,284,487),eastWalk],
    ['mirror-of-erised-room',866,169,ring(866,169,76),[...northWalk,866,275]],
    ['student-bathroom-5f',310,186,northRooms[0],northLeft],
    ['tapestry-shortcut-5f',454,639,southWing,southWalk],
    ['collapsed-hogsmeade-passage',628,183,northRooms[1],northRight],
    ['gryffindor-shortcut-5f',221,417,westWing,westRoute],
  ],
  '6f': [
    ['prefects-bathroom',325,184,northRooms[0],northLeft],
    ['gregory-corridor',1104,480,rect(915,421,348,117),eastWalk],
  ],
  '7f': [
    ['slughorn-office',312,186,northRooms[0],northLeft],
    ['boys-bathroom-7f',1127,609,eastRooms[1],[...eastWalk,1127,481]],
  ],
  '8f': [
    ['gryffindor-common-room',219,425,westWing,westRoute],
    ['flitwick-office',307,190,northRooms[0],northLeft],
    ['headmaster-office',866,157,ring(866,157,90),[]],
    ['room',1121,314,eastRooms[0],[...eastWalk,1121,481]],
  ],
};

function stacks(x,y,cols,rows) {
  return repeat(rows,i=>row('book',cols,x,y+113*i,29,0));
}

function bath(x,y) {
  return at(x,y,`<path d="${rect(-96,-44,192,87)}" fill="#c5dcce" stroke-width="4"/>
    ${line(rect(-90,-38,180,75),'etch')}${row('basin',5,-68,-39,34,0)}
    ${row('pier',2,-89,36,178,0)}${line('M-49 43V28H49V43M-49 35H49')}`);
}

function library() {
  return [1022,1178].map(x=>stacks(x,293,3,1)+stacks(x,574,3,1)).join('') +
    row('desk',3,1054,382,72,0) + row('desk',3,1054,634,72,0) +
    row('pier',3,1004,257,0,73) + row('pier',2,1004,549,0,73) +
    row('pier',6,1251,257,0,73) + row('book',2,1090,105,76,0,90);
}

function upperFloor(region) {
  if (region === 'deep') return caverns();
  if (region === 'dungeon') return cellars();
  if (region === 'towers') return towers();
  const pins = teaching[region];
  const split = region !== '5f';
  // Each wing has a fixed stair core. Fixtures identify the use of a room.
  const left = {
    '2f': classroom(248,152,3,2),
    '5f': row('basin',6,233,171,36,0)+line('M365 244v-42h90M411 244v-42'),
    '6f': bath(328,185),
  }[region] ?? study(322,195);
  const right = {
    '2f': classroom(511,152,4,2),
    '4f': study(625,196),
    '5f': stairs(636,133,78,91)+line('M599 133l76 91m0-91-76 91'),
  }[region] ?? row('book',6,515,178,43,0);
  const classroomWing = {
    '2f': classroom(184,337,2,4),
    '4f': classroom(184,337,2,4),
    '5f': stairs(215,353,77,143),
    '8f': row('seat',6,184,351,0,35,90)+row('seat',6,260,351,0,35,-90)+
      line('M161 312v19h55v-19M212 331v23h-34v-23')+use('cask',219,430),
  }[region] ?? row('book',4,221,340,0,61,90);
  const south = region === '2f' ? classroom(394,603,3,2)
    : ['4f','5f'].includes(region) ? stairs(443,589,110,104) : use('desk',457,636)+row('book',2,394,648,123,0);
  const east = split ? `
    ${walls('M986 210V421H1270M986 538V682M986 538H1270M986 210H1271')}
    ${use('door',986,350,-90)}${use('door',1127,538,180)}${use('door',1127,210,180)}
    ${region === '2f' ? row('bed',5,1024,256,47,0)+row('bed',5,1047,385,44,0,180) :
      region === '8f' ? row('book',2,1014,317,228,0)+row('seat',4,1066,243,38,0,180) : quad(1030,251,192,130)}
    ${row('basin',6,1027,654,39,0,180)}${row('pier',4,1000,454,74,0)}
    ${region === '4f' ? line(rect(1215,471,34,36)+'M1215 471l34 36m0-36-34 36','rail') : ''}
    ${region === '6f' ? line('M1004 489q40-42 75-3t86-3t83 30q-34-16-80-6t-112 1Z','marsh') : ''}
    ${region === '8f' ? use('portal',1121,421)+line('M1060 538v-11h118v11','rail') : ''}`
    : walls('M986 211V683')+use('portal',986,485,-90)+library();
  const drawing = `<path d="${outline}" fill="url(#plan-flag)"/>
    <path d="${rect(587,308,327,394)}" fill="url(#plan-tile)"/>
    ${quad(340,346,196,180)}${walls(outline,true)}
    ${walls('M148 245H903M466 115V245M290 308V568H148M148 308H914V682M587 308V701M364 575H587M364 575V670M548 575V702')}
    ${left}${right}${classroomWing}${south}${east}${grandStair}
    ${row('window',5,148,310,0,56,90)}${row('window',3,352,114,46,0)}
    ${row('window',3,618,102,58,0)}${row('window',5,1270,286,0,68,90)}
    ${row('buttress',6,1270,252,0,68,90)}${row('window',4,644,702,51,0)}
    ${row('pier',6,628,499,0,33)}${row('pier',6,867,499,0,33)}
    ${turret(149,150,64,-52)}${turret(149,635,72,-135)}${turret(866,region==='8f'?157:169,region==='8f'?90:76,0,false)}
    ${turret(1270,210,51,65)}${turret(1271,669,61,124)}
    ${use('portal',914,481,90)}${use('door',587,481,-90)}${use('door',290,456,90)}
    ${use('door',436,575,180)}${use('door',315,245)}${use('door',637,245)}
    ${use('door',562,308,180)}${use('door',314,308)}${use('door',726,308,180)}
    ${region === '3f' ? turret(726,596,83,180) : ''}
    ${region === '4f' ? row('cask',7,213,257,44,0)+use('pier',834,580) : ''}
    ${region === '8f' ? turret(866,157,60,180) : ''}`;
  return { pins, drawing };
}

function cellars() {
  const left = [611,363,544,363,544,398];
  const right = [845,363,954,363,954,482];
  const d = 'M134 140H472L531 197V328H662V439H524V520H582V708H329L219 659V440H134Z' +
    'M791 309H913V203H1271V692H968V761H667V576H913V422H791Z';
  const pins = [
    ['potions-classroom',326,258,'M134 140H472L471 345H134Z',[...left,334,398]],
    ['snapes-office',307,492,rect(219,440,186,110),[...left,307,398]],
    ['slytherin-common-room',407,625,'M219 550H582V708H329L219 659Z',[...left,475,398,475,613]],
    ['kitchen',1127,453,rect(986,203,285,489),[...right,1007,482,...tableAisle]],
    ['hufflepuff-common-room',813,680,rect(667,621,301,140),[...right,954,596,807,596]],
  ];
  return { pins, drawing: `
    <path d="${d}" fill="url(#plan-flag)"/>${walls(d,true)}
    ${walls('M136 344H471V142M219 440H405V550H219M405 550H582M986 203V692M667 621H968')}
    ${stairs(572,379,67,80,-90)}${stairs(802,362,66,83,-90)}
    ${use('portal',334,344)}${use('door',307,440,180)}${use('door',475,550,180)}
    ${use('portal',986,482,-90)}${use('door',807,621,180)}
    ${repeat(3,i=>row('cask',4,192,184+i*56,70,0))}
    ${row('book',2,249,492,123,0)}${use('desk',308,474)}
    ${row('pier',4,283,585,66,0)}${row('seat',6,363,672,32,0)}
    ${row('cask',3,690,598,41,0)}${row('seat',5,739,734,38,0)}
    ${row('cask',4,935,248,0,37)}${refectory()}
    ${turret(134,140,58,-45)}${turret(327,676,55,-155,false)}
    ${turret(681,734,58,-125)}${turret(1257,211,67,58)}
    ${turret(1263,682,50,126)}${row('window',4,1030,692,51,0)}
    ${row('window',3,214,140,59,0)}${row('buttress',6,1271,282,0,60,90)}` };
}

function caverns() {
  const vaults = 'M132 143H317V208H381V127H576V279H497V366H603V502H438V585H571V757H195V622H126V476H212V338H131Z';
  const cistern = 'M865 648V354L952 285V185L1010 115H1161L1215 185V285L1294 354V648L1180 717H984Z';
  const pins = [
    ['philosophers-stone-chambers',365,681,vaults,[193,195,228,256,440,256,440,405,302,405,302,681]],
    ['chamber-of-secrets',1083,420,cistern,[1083,819,1083,652]],
  ];
  return { pins, drawing: `
    ${line('M484 88Q745 96 698 327T746 683T840 933 M511 61Q766 84 714 329T764 675T856 927','rift')}
    <path d="${vaults}" fill="url(#plan-flag)"/>${walls(vaults,true)}
    ${walls('M131 336H362V207M362 336H497M212 466H436V502M130 559H437M335 560V620H564')}
    ${use('door',362,256,90)}${use('door',440,336)}${use('door',302,466)}
    ${use('door',302,559)}${use('door',335,597,90)}
    ${stairs(200,160,66,71)}${row('pier',3,420,162,53,0)}${turret(521,674,55,59)}
    ${line(rect(442,387,115,91),'etch')}${repeat(6,i=>line(`M${458+i*17} 387v91M443 ${401+i*13}h114`,'etch'))}
    <path d="${cistern}" fill="#bfd4bd"/>${walls(cistern,true)}
    <path d="M1026 826V365L956 297V180H1210V297L1141 365V826" fill="url(#plan-tile)" stroke-width="4"/>
    ${[940,1220].map(x=>repeat(5,i=>at(x,367+i*60,'<circle r="19" stroke-width="5" fill="#dfd3ac"/><circle r="12"/>'))).join('')}
    ${stairs(1083,708,108,100)}${use('portal',1083,717,180)}${turret(1084,196,83,0,false)}
    ${line('M1050 648V374L989 306M1116 648V374L1177 306','etch')}` };
}

export const towerSites = [
  ['gryffindor-tower',149,635,97,-135], ['ravenclaw-tower',433,336,103,45],
  ['tower',1270,210,113,60], ['owlery',149,150,93,-40],
  ['north-tower-divination',867,148,102,12],
];

function towers() {
  const pins = towerSites.map(([key,x,y,r])=>[key,x,y,ring(x,y,r),[]]);
  const below = `<g opacity=".34">
    <path d="${outline}" fill="url(#plan-flag)" stroke-width="6"/>
    ${line(groundWalls,'rail')}${quad(340,346,196,180)}${grandStair}
    ${line('M986 210L1128 300L1270 210M986 670L1128 580L1270 670M1128 300V580M298 158L541 268L785 146M148 470L299 379M289 574L158 472')}
    ${turret(1271,669,62,135)}${turret(608,710,47,-120)}${turret(844,710,47,120)}
  </g>`;
  // The faint turrets end below this level.
  solid.turrets = [];
  const drawing = below + towerSites.map(([,x,y,r,a])=>turret(x,y,r,a,false)+turret(x+32,y+42,36,a)).join('');
  return { pins, drawing };
}

// x, y, length, depth and turn of each hipped roof, then x, y and radius of each spire.
export const roofs = [
  [290,148,510,142,90], [149,148,755,104], [311,114,270,131], [579,102,205,143],
  [150,575,438,95], [364,575,184,138], [914,145,556,327,90], [614,464,300,209],
  [889,225,128,390], [1020,104,215,108], [1270,210,480,284,90], [649,615,155,122],
];
export const spires = [
  [149,150,64], [149,635,72], [867,148,79], [1270,210,49],
  [1271,669,62], [608,710,47], [844,710,47], [730,374,104],
];

// Keep the same perimeter when the map crosses the indoor zoom threshold.
export function castleRoof() {
  const ridge = (x,y,w,h,turn=0) => {
    const e=Math.min(h/2,w/3);
    return at(x,y,`<path d="${rect(0,0,w,h)}" fill="url(#slates)"/>
      <path d="M0 ${h}L${e} ${h/2}H${w-e}L${w} ${h}Z" fill="#624029" opacity=".28"/>
      <path d="M0 0L${e} ${h/2}H${w-e}L${w} 0M0 ${h}L${e} ${h/2}M${w} ${h}L${w-e} ${h/2}"/>
      ${repeat(Math.max(0,Math.floor((w-2*e)/62)),i=>`<path d="M${e+i*62+13} ${h}v-17l11-10 11 10v17Z" fill="#f1dca3"/>`)}`,turn);
  };
  const cone = (x,y,r) => at(x,y,`<circle r="${r+7}" fill="#c9bc91"/>
    <circle r="${r}" fill="#89979a"/>
    <path d="M0 0L${-r} 0A${r} ${r} 0 0 0 ${r} 0Z" fill="#3e3732" opacity=".28"/>
    <path d="${repeat(16,i=>`M0 0L${Math.round(r*Math.cos(i*Math.PI/8))} ${Math.round(r*Math.sin(i*Math.PI/8))}`)}" stroke-width="1.8"/>
    <circle r="9" fill="#dfb36f"/>`);
  return `<defs><pattern id="slates" patternUnits="userSpaceOnUse" width="12" height="9">
    <rect width="12" height="9" fill="#b3b5a4"/><path d="M0 1H12M6 1V9" stroke="#747b6e" stroke-width="1.7"/>
    </pattern></defs>
    <path d="${outline}" fill="#ead9b3" stroke="#57391f" stroke-width="15"/>
    ${quad(339,346,196,180)}
    <g fill="none" stroke="#543a25" stroke-width="5" stroke-linejoin="round">
      ${roofs.map(args=>ridge(...args)).join('')}${spires.map(args=>cone(...args)).join('')}
      ${stairs(726,741,126,56)}
    </g>`;
}
