import { campus, sites } from './survey.js';
import { steps, surface } from './relief.js';

// A single survey grid for the castle. Paths for doors, labels and footsteps
// use the same units as the masonry, including on floors with few named rooms.
// What stands on the floor being drawn. The model in relief is raised from it.
let solid;
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const at = (x, y, art, angle = 0) => `<g transform="translate(${x} ${y}) rotate(${angle})">${art}</g>`;
const use = (id, x, y, angle = 0) => {
  if (id === 'door' || id === 'portal') solid.doors.push([x, y, id === 'door' ? 15 : 29, angle]);
  if (id === 'window') solid.windows.push([x,y,angle]);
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

function stairs(x, y, w, h, angle = 0, outside = false) {
  if (!outside) solid.flights.push({x,y,w,h,angle,kind:x===708 ? 'grand' : 'stone'});
  const n = Math.ceil(h / 7);
  return at(x, y, `<path d="${rect(-w/2,0,w,h)}" fill="#f6e6c2" stroke-width="2"/>
    ${line(repeat(n-1,i=>`M${-w/2} ${(i+1)*h/n}h${w}`))}
    <path d="M0 ${h-5}V5m-6 9 6-9 6 9" stroke-width="2.2"/>`, angle);
}

function outsideStairs() {
  return stairs((steps.x-campus.x)/campus.scale,(steps.top-campus.y)/campus.scale,
    steps.width/campus.scale,(steps.foot-steps.top)/campus.scale,0,true);
}

function turret(x, y, r, angle, spiral = true) {
  solid.turrets.push([x, y, r, angle, spiral]);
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
    <use href="#plan-door" transform="translate(0 ${r})"/>`, angle);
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

// Rooms are placed after the floor plans by LukeGki (hogwartslukegki.wordpress.com):
// the oak doors face down the page, with north to the left. The walls are our own.
const box = (x, y, w, h) => `M${x} ${y}H${x+w}V${y+h}H${x}Z`;
// Retire a range only above its highest occupied floor. In particular the
// prefects' bath needs six floors over the hall, the common room eight over
// the entrance. The same perimeter is used to build the outer wall.
export function outlineAt(level) {
  const north = level<=4 ? 'H439V72H570V185' : '';
  const east = level<=4 ? 'V123H1321V303H1105' : '';
  const chamber = level<=3 ? 'H1321V750H1215' : 'H1215';
  const hall = level<=6 ? 'V501H1290V620'+chamber+'V840H830V735' : 'V735';
  const west = level<=5 ? 'H457V843H118' : 'H530V652H118';
  return 'M118 185'+north+'H882V72H1105'+east+'V407H882'+hall+west+'Z';
}
export const outline = outlineAt(1);
// The garth inside the cloister, and the middle of the oak doors.
export const court = [[261,298],[530,298],[530,612],[261,612]];
export const doors = [708,735];
const hallShape = 'M882 620H1215V840H830V735H882Z';
export const openings = {
  entrance:[577,620,262,107],
  hall:[950,656,257,176],
  library:[648,349,108,78],
};
// Matched stair ends, not guesses based on two rooms sharing a plan cell.
// A and B distinguish the two inferred staff stairs in this drawing.
export const stairPairs = [
  {from:'dada-classroom',to:'dada-office',mark:'A',ends:[[375,698],[935,756]]},
  {from:'transfiguration-classroom',to:'mcgonagall-office',mark:'B',ends:[[850,823],[1231,241]]},
  {from:'headmaster-entrance',to:'headmaster-office'},
  {from:'gryffindor-common-room',to:'gryffindor-tower'},
];
function stairEnd(key) {
  const pair=stairPairs.find(s=>s.mark && (s.from===key || s.to===key));
  if (!pair) return '';
  const [x,y]=pair.ends[Number(key===pair.to)];
  solid.flights.push({x,y:y-15,w:20,h:30,kind:'staff',mark:pair.mark});
  return at(x,y,`<g data-stair="${pair.mark}" stroke="#713d27">
    <rect x="-10" y="-15" width="20" height="30" fill="#f1deac" stroke-width="1.8"/>
    <path d="M-10-11H10M-10-7H10M-10 8H10M-10 12H10"/>
    <text x="0" y="5" font-size="14" font-weight="700" text-anchor="middle" fill="#682d22" stroke="none">${pair.mark}</text>
  </g>`);
}
// The tables in the kitchens line up with those in the hall above.
const tableAisle = [900,730];
export const tableRows = [662,704,756,798];

function refectory() {
  return `${tableRows.map(y=>at(925,y,`
    <path d="M-11 0H11V212H-11ZM-16 5H-21V207H-16ZM16 5H21V207H16Z" stroke-width="1.5" fill="#f1d7ac"/>
    ${repeat(12,j=>`<circle cx="-6" cy="${8+j*18}" r="2.3"/><circle cx="6" cy="${8+j*18}" r="2.3"/>`)}
    ${line('M0 8V205','etch')}`,-90)).join('')}
    ${at(1180,730,line(rect(-84,-10,168,20))+row('seat',8,-70,-18,20,0,180),90)}
    ${line('M1152 628V832M1156 628V832')}
    ${[628,832].map(y=>row('pier',5,905,y,58,0)).join('')}`;
}

// Keep distant furniture inside the opening, especially beside the two
// classrooms which overhang the short end of the Great Hall.
function gallery(id,x,y,w,h,below) {
  const edge=rect(x,y,w,h);
  return `<g data-void="${id}">
    <clipPath id="over-${id}"><path d="${edge}"/></clipPath>
    <path d="${edge}" fill="#d3b88e"/>
    <path d="${rect(x+10,y+11,w-10,h-11)}" fill="#ebd7b4"/>
    <g clip-path="url(#over-${id})" opacity=".33">${below}</g>
    ${line(edge+rect(x+4,y+4,w-8,h-8),'rail')}
    ${row('pier',Math.floor(w/52)+1,x,y,w/Math.floor(w/52),0)}
    ${row('pier',Math.floor(h/48),x,y+48,0,48)}
  </g>`;
}

function library(level) {
  const stacks=row('book',3,594,384,28,0)+row('book',3,764,384,28,0);
  const shelves=row('book',2,690,384,36,0);
  return level===4 ? stacks+shelves+stairs(816,312,26,74) :
    row('book',2,594,384,28,0)+row('book',2,778,384,28,0)+
    gallery('library',...openings.library,shelves)+row('desk',2,672,320,64,0)+stairs(816,312,26,74);
}

function classroom(x,y,cols,rows) {
  return at(x,y,`${repeat(rows,j=>row('desk',cols,0,j*42,54,0))}`);
}

// What a room is for shows in its furniture, set against the wall that faces the door.
function fit(kind, x, y, w, h, side) {
  const cx = x+w/2, cy = y+h/2, low = side === 'N', far = low ? y+h-15 : y+15, turn = low ? 180 : 0;
  const count = gap => Math.floor((w-24)/gap);
  const along = (id, gap) => row(id,count(gap),cx-(count(gap)-1)*gap/2,far,gap,0,turn);
  const flat = side === 'N' || side === 'S', cols = Math.floor((w-10)/54), rows = Math.floor((h-20)/42);
  return {
    class: () => classroom(cx-(cols-1)*27,cy-(rows-1)*21-8,cols,rows),
    study: () => use('desk',cx,cy-6)+(flat ? w >= 110 ? use('book',cx,far,90) : '' : h >= 110 ? use('book',side === 'E' ? x+15 : x+w-15,cy) : ''),
    store: () => repeat(Math.min(2,Math.floor((h-16)/34)),j=>row('cask',count(32),cx-(count(32)-1)*16,y+22+j*34,32,0)),
    wash: () => along('basin',36)+line(`M${x+8} ${far+(low ? -14 : 14)}H${x+w-8}`,'etch'),
    ward: () => repeat(h > 130 ? 2 : 1,j=>row('bed',count(42),cx-(count(42)-1)*21,j ? y+h-32 : y+32,42,0,j*180)),
    pool: () => `<path d="${rect(x+18,y+38,w-36,h-58)}" fill="#c5dcce" stroke-width="4"/>
      ${line(rect(x+25,y+45,w-50,h-72),'etch')}${along('basin',34)}${row('pier',2,x+26,y+h-28,w-52,0)}`,
    lounge: () => at(cx,cy,line(rect(-70,-15,140,30))+row('seat',6,-58,25,23,0)+row('seat',6,-58,-25,23,0,180))+
      row('book',2,x+16,cy,w-32,0),
    common: () => row('seat',5,cx-70,y+26,35,0,180)+row('seat',5,cx-70,y+h-22,35,0)+use('cask',cx+96,cy)+
      line(`M${x+12} ${cy-22}v44h14v-44`,'rail'),
    trophy: () => row('cask',Math.floor(h/42),x+24,y+24,0,42)+row('pier',Math.floor(h/60),x+w-22,y+34,0,60),
    mirror: () => `<path d="${rect(cx-17,far-4,34,8)}" fill="#cfe0dc" stroke-width="2"/>`+use('desk',cx,cy),
    stair: () => stairs(cx,y+9,Math.min(w-22,70),h-18),
    statue: () => use('pier',cx,cy)+`<circle cx="${cx}" cy="${cy}" r="15"/>`,
    trapdoor: () => line(rect(cx-17,cy-18,34,36)+`M${cx-17} ${cy-18}l34 36m0-36-34 36`,'rail')+row('pier',2,cx-28,y+26,56,0),
    bench: () => row('seat',3,cx-26,y+18,26,0,180)+row('seat',3,cx-26,y+h-16,26,0),
    room: () => line(rect(x+12,y+12,w-24,h-24),'etch'),
    bare: () => '',
  }[kind]();
}

// The rooms that stand in the same place on every floor: x, y, width, depth,
// the wall with the door, and how far along it the door is if not half way.
const cells = {
  N0:[118,185,152,73,'S',123], N1:[270,185,90,73,'S'], N2:[360,185,79,73,'S'], L0:[439,185,70,73,'E'], NB:[439,72,131,113,'S',101],
  W0:[118,258,103,102,'E'], W1:[118,360,103,95,'E'], W2:[118,455,103,100,'E'], W3:[118,555,103,97,'E'],
  S0:[118,652,144,191,'N',123], S1:[262,652,98,191,'N'], S2:[360,652,97,191,'N'], G:[457,652,113,83,'N',83],
  T0:[570,185,80,73,'S'], T1:[650,185,75,73,'S'], T2:[725,185,78,73,'S'], T3:[803,185,79,73,'S'],
  M0:[570,298,138,86,'N'], M1:[708,298,138,86,'N'], M2:[570,384,138,86,'S'], M3:[708,384,138,86,'S'],
  A0:[882,72,93,186,'S'], A1:[975,72,130,186,'S'], A2:[1105,123,108,135,'S'], A3:[1213,123,108,180,'W',155],
  B0:[882,298,58,109,'N'], B1:[1058,298,47,109,'N'],
  E0:[882,537,58,83,'N'], E1:[940,537,90,83,'N'], E2:[1030,537,90,83,'N'], E3:[1120,537,85,83,'N'], E4:[1205,537,85,83,'N'],
  F:[570,620,276,115,'N',41], X:[830,735,120,105,'N',34],
  H0:[882,656,68,79,'N'], H1:[950,656,200,184,'N'], H2:[1150,656,65,184,'N'], H3:[1215,620,106,130,'W',18],
};
// The rooms each named place takes up, floor by floor, and how it is furnished.
const named = {
  '1f': [['NB','classroom-11','class'],['T1','girls-bathroom-1f','wash'],['M2+M3','staffroom','lounge'],['S2','filchs-office','study']],
  '2f': [['NB','muggle-studies-classroom','class'],['S1','history-of-magic-classroom','class'],['S2','dada-classroom','class'],
    ['X','transfiguration-classroom','class'],['A3','hospital-wing','ward'],['E1','moaning-myrtle-bathroom','wash']],
  '3f': [['A3','mcgonagall-office','study'],['X','dada-office','study']],
  '4f': [['F','charms-classroom','class'],['E0','one-eyed-witch','statue'],['T2','gryffindor-shortcut-4f','stair'],
    ['W0+W1','trophy-room','trophy'],['X','umbridge-office','study'],['A0','forbidden-corridor-4f','trapdoor']],
  '5f': [['M0+M1+M2+M3','library','bare'],['G','tapestry-shortcut-5f','stair'],['L0','gryffindor-shortcut-5f','stair'],
    ['N0','mirror-of-erised-room','mirror'],['T1','student-bathroom-5f','wash'],['S0','collapsed-hogsmeade-passage','mirror']],
  '6f': [['H1','prefects-bathroom','pool']],
  '7f': [['N1','slughorn-office','study'],['L0','boys-bathroom-7f','wash']],
  '8f': [['F','gryffindor-common-room','common'],['M0','flitwick-office','study'],['W0','room','room']],
};
// Lengths of corridor that are places in their own right, and the gargoyle's tower:
// name, x, y, outline, the walk that leads there and where to leave it.
const passages = {
  '2f': [['petrified-corridor',1001,519,rect(882,501,238,36),'E']],
  '3f': [['headmaster-entrance',1000,352,ring(1000,352,52),'A',1000,278]],
  '6f': [['gregory-corridor',993,278,rect(882,258,223,40),'A']],
  '8f': [['headmaster-office',1000,352,ring(1000,352,52)]],
};

// Every walk starts on the landing corridor over the stair. A room opens on the
// cloister, the north walk, the east corridor or one of the two walks beyond it.
// The keys are the first letters of the rooms that open there.
function walks(start) {
  const west = [...start,550,490], north = [...west,550,278], east = [...start,864,490];
  return { N:north, L:north, T:north, M:north, W:[...north,241,278], S:[...west,550,632], G:[...west,550,632],
    A:[...east,864,278], B:[...east,864,278], E:[...east,864,517], H:[...east,864,636], X:east,
    F:[...start,611,490], landing:start };
}

function storeyPlan(region) {
  const level = +region[0], ground = level === 1;
  const shell = outlineAt(level);
  const way = walks(ground ? [708,815,708,678,611,678,611,490] : [708,490]);
  const pins = [], taken = new Set(), rooms = [];
  for (const [ids, key, kind] of named[region]) {
    const parts = ids.split('+').map(id => cells[id]), [x,y,,,side,along] = parts[0];
    const w = Math.max(...parts.map(c => c[0]+c[2]))-x, h = Math.max(...parts.map(c => c[1]+c[3]))-y;
    for (const id of ids.split('+')) taken.add(id);
    rooms.push([ids,x,y,w,h,side,along,key,kind]);
  }
  // Galleries look down into the entrance and great halls. The lower
  // stacks below the library are part of that place, not a second pin.
  Object.entries(cells).forEach(([id, cell], i) => {
    if (taken.has(id) || ground && /^[FXHG]/.test(id) || level === 2 && id==='F' ||
        level < 4 && /^H[12]/.test(id) || level === 4 && id.startsWith('M') ||
        level > 3 && id==='H3' || level > 4 && /^(NB|A[23])$/.test(id) ||
        level > 5 && /^[SG]/.test(id) || level > 6 && /^[EHX]/.test(id)) return;
    const small = cell[2] < 86 || cell[3] < 73;
    const kinds = small ? ['store','bare','store'] : ['class','study','bare','class','study'];
    rooms.push([id,...cell.slice(0,5),cell[5],null,kinds[(i+level*3)%kinds.length]]);
  });
  let d = '', gates = '', art = '';
  for (const [id,x,y,w,h,side,along,key,kind] of rooms) {
    solid.rooms.push({id,x,y,w,h,side,along,key,kind});
    const flat = side === 'N' || side === 'S', t = along ?? (flat ? w : h)/2;
    const [dx,dy,turn] = flat ? [x+t, side === 'N' ? y : y+h, side === 'N' ? 180 : 0]
      : [side === 'W' ? x : x+w, y+t, side === 'W' ? 90 : -90];
    d += box(x,y,w,h);
    gates += use(w*h > 30000 ? 'portal' : 'door',dx,dy,turn);
    art += fit(kind,x,y,w,h,side)+stairEnd(key);
    if (!key) continue;
    // Leave the walk opposite the door, a step out from it.
    const out = flat ? [dx, dy+(side === 'N' ? -20 : 20)] : [dx+(side === 'W' ? -20 : 20), dy];
    // Two names side by side in the south range are set at different heights so both can be read.
    pins.push([key,x+w/2,y+h*({ S1: .32, S2: .68 }[id] ?? .5),rect(x,y,w,h),[...(id[0] === 'M' && side === 'S' ? way.landing : way[id[0]]),...out,dx,dy]]);
  }
  for (const [key,x,y,shape,walk,...last] of passages[region] ?? []) pins.push([key,x,y,shape,walk ? [...way[walk],...last] : []]);

  let hall;
  if (ground) {
    const east = [708,815,708,678,900,678];
    pins.push(
      ['doors',708,738,rect(630,700,156,98),[708,815]],
      ['entrance',646,662,'M570 506H846V620H882V735H570Z',[708,815]],
      ['stairs',708,560,rect(653,512,110,100),[708,815,708,640]],
      ['house-hourglasses',800,640,rect(748,622,104,62),[708,815,708,640]],
      ['hall',1022.5,730,hallShape,[...east,...tableAisle]],
      ['violet-rear-chamber',1268,685,rect(1215,620,106,130),[...east,900,638,1196,638,1196,690,1215,690]],
      ['broom-cupboard',864,580,rect(846,540,36,80),[708,815,708,686,864,686,864,620]],
      ['waiting-chamber',513,694,rect(457,652,113,83),[708,815,708,694,570,694]]);
    d += 'M570 506H846V540M570 506V735M882 620V735M830 735H882'+box(846,540,36,80)+box(1215,620,106,130)+box(457,652,113,83);
    hall = `<path d="M570 506H846V620H882V735H570Z ${hallShape}" fill="url(#plan-tile)"/>
      ${stairs(708,516,110,94)}${stairs(590,524,30,70)}${stairs(826,524,30,70)}
      ${line('M653 516V610M763 516V610','rail')}${row('pier',2,653,614,110,0)}
      ${row('pier',3,600,640,0,36)}
      ${repeat(4,i=>at(764+i*24,658,'<path d="M-7 -11H7L-7 11H7ZM-9 -13H9M-9 13H9" fill="#b37735" stroke-width="1.6"/>'))}
      ${line('M852 606l24-52M852 588l24-40M860 612l16-34')}${fit('bench',457,652,113,83)}
      ${row('cask',3,1247,640,21,0)}${refectory()}
      ${outsideStairs()}${line('M613 741V797H642M803 741V797H774M649 801L561 928M767 801L864 928','etch')}
      ${row('pier',2,630,786,156,0)}${row('window',2,610,735,40,0)}${row('window',2,766,735,40,0)}
      <path d="${rect(578,80,296,97)}" fill="url(#plan-flag)" opacity=".6"/>${line(rect(578,80,296,97),'rail')}${row('pier',6,598,80,51,0)}`;
    gates += use('door',611,506)+use('door',805,506)+use('door',864,620)+use('door',570,694,90)+
      use('portal',708,735)+use('portal',882,678,90)+use('door',1215,690,90);
  } else {
    d += 'M570 506V620M846 506V620';
    if (level===4) {
      d += box(570,298,276,172);
      gates += use('portal',708,470);
      solid.rooms.push({id:'M',key:'library-stacks',kind:'bare',x:570,y:298,w:276,h:172,side:'S'});
    }
    hall = `${stairs(708,516,110,94)}${line('M653 516V610M763 516V610','rail')}${row('pier',2,653,614,110,0)}
      ${level===2 ? gallery('entrance',...openings.entrance,
        row('pier',3,600,640,0,36)+row('pier',4,760,660,21,0)+line('M680 724v-26M736 724v-26')) : ''}
      ${level<4 ? gallery('hall',...openings.hall,refectory()) : ''}
      ${level===4 || level===5 ? library(level) : ''}
      ${level === 6 ? line('M900 266q40 26 75 3t76 5t40 16q-34 6-70 2t-121 0Z','marsh') : ''}
      ${row('window',5,300,298,50,0)}${row('window',5,300,612,50,0)}${row('window',5,261,340,0,56,90)}${row('window',5,530,340,0,56,90)}
      ${row('window',4,618,735,60,0)}${row('window',4,614,185,72,0)}`;
  }
  const drawing = `${level>3 ? `<g opacity=".36" class="lower-roofs">${roofs.filter(r=>r[5]<level).map(([x,y,w,h,a])=>
    at(x,y,`<path d="${rect(0,0,w,h)}" fill="#93a19b"/>${line(`M0 0L${h/3} ${h/2}H${w-h/3}L${w} 0M0 ${h}L${h/3} ${h/2}M${w} ${h}L${w-h/3} ${h/2}`)}`,a)).join('')}</g>` : ''}
    <path d="${shell}" fill="url(#plan-flag)"/>
    ${quad(261,298,269,314)}
    <path d="${rect(890,415,215,86)}" fill="#c2cda3" stroke="#798162"/>${line('M900 458H1095M962 425V491M1030 425V491','etch')}
    ${hall}${art}${walls(shell,true)}${walls(d)}${gates}
    ${row('window',6,118,300,0,62,90)}${row('window',3,300,185,50,0)}${row('window',3,930,72,60,0)}
    ${level<=4 ? row('window',2,480,72,50,0)+row('window',3,1140,123,60,0)+row('window',3,1140,303,60,0)+
      row('window',2,1321,170,0,80,90)+turret(1321,123,48,45) : ''}
    ${level<=6 ? row('window',5,930,501,75,0)+row('window',4,977,840,54,0)+
      (level<=3 ? row('buttress',5,950,840,54,0,180) : '')+turret(1215,840,48,135) : ''}
    ${level<=3 ? row('window',2,1321,655,0,60,90)+turret(1321,750,48,135) : ''}
    ${level<=5 ? row('window',4,160,843,62,0)+turret(128,833,62,-135)+turret(457,843,48,135) : ''}
    ${turret(128,195,58,-45)}${turret(1000,352,52,180,level !== 8)}`;
  return { pins, drawing };
}

export function castlePlan(region) {
  solid = { id:region, walls:[], turrets:[], doors:[], windows:[], flights:[], rooms:[] };
  const { drawing, pins } = ({ deep: caverns, dungeon: cellars, towers: towerPlan }[region] ?? storeyPlan)(region);
  const zones = pins.map(([key,,,shape]) =>
    `<g data-room="${key}"><path class="walls" d="${shape}"/></g>`).join('');
  return {
    width: 1440, height: 900,
    drawing: `${masonry}<g class="architecture" fill="none" stroke="#81583b" stroke-width="1.3">${drawing}</g>${zones}`,
    pins: pins.map(([key,x,y,,route]) => ({ key, x, y, route })),
    solid,
  };
}

// The dungeons lie under the lake side and the cloister, the basement under the
// hall. Each has its own stair from the entrance hall and there is no way between them.
function cellars() {
  const dungeon = 'M330 506H570V72H882V236H708V735H330Z';
  const basement = 'M708 236H882V407H1290V620H1321V750H1215V840H830V735H708Z';
  const down = [590,600,590,526], below = [826,600,826,526,864,526];
  const pins = [
    ['potions-classroom',495,640,rect(420,545,150,190),[...down,495,526,495,545]],
    ['snapes-office',375,640,rect(330,545,90,190),[...down,375,526,375,545]],
    ['slytherin-common-room',720,136,rect(640,72,160,128),[...down,588,218,720,218,720,200]],
    ['kitchen',1022.5,730,hallShape,[...below,864,678,900,678,...tableAisle]],
    ['hufflepuff-common-room',1000,500,ring(1000,500,78),[...below,864,500,925,500]],
  ];
  const rooms = box(420,545,150,190)+box(330,545,90,190)+box(570,72,70,128)+box(640,72,160,128)+box(800,72,82,128)+
    repeat(3,i=>box(606,236+i*90,102,90)+box(708,236+i*78,138,78))+box(1100,440,95,120)+box(1195,440,95,120)+
    box(1215,620,106,130)+'M882 620V735M830 735H882M882 620H1215';
  return { pins, drawing: `
    <path d="${dungeon}${basement}" fill="url(#plan-flag)"/><path d="${hallShape}" fill="url(#plan-tile)"/>
    ${stairs(590,524,30,70)}${stairs(826,524,30,70)}
    ${repeat(3,i=>row('cask',4,444,584+i*52,34,0))}${fit('study',330,545,90,190,'N')}
    ${row('seat',4,672,96,32,0,180)}${row('seat',4,672,176,32,0)}${use('cask',720,136)}
    ${row('bed',2,592,112,26,0)}${row('bed',2,828,112,26,0)}
    ${repeat(3,i=>fit('store',606,236+i*90,102,90)+fit(i%2 ? 'bare' : 'store',708,236+i*78,138,78))}
    ${row('bed',3,1123,476,24,0)}${row('bed',3,1218,476,24,0)}${row('cask',4,902,596,36,0)}${row('cask',3,1247,640,21,0)}
    ${refectory()}${walls(dungeon,true)}${walls(basement,true)}${walls(rooms)}
    ${use('portal',495,545,180)}${use('door',375,545,180)}${use('portal',720,200)}${use('door',640,136,-90)}${use('door',800,136,90)}
    ${repeat(3,i=>use('door',606,281+i*90,90)+use('door',846,275+i*78,-90))}
    ${use('portal',882,678,90)}${use('door',882,500,90)}${use('door',1100,500,90)}${use('door',1195,500,90)}${use('door',1215,690,90)}
    ${turret(1000,500,78,90,false)}
    ${turret(330,735,48,-135)}${turret(1215,840,48,135)}${turret(1321,750,48,135)}
    ${row('window',4,620,72,62,0)}` };
}

// The chamber lies out under the lake. The guarded vaults are below the forbidden corridor.
function caverns() {
  const move = (d, dx) => d.replace(/([MHL])(-?[\d.]+)/g, (_, c, x) => c+(+x+dx));
  const v = 740, c = -600;
  const vaults = move('M132 143H317V208H381V127H576V279H497V366H603V502H438V585H571V757H195V622H126V476H212V338H131Z',v);
  const cistern = move('M865 648V354L952 285V185L1010 115H1161L1215 185V285L1294 354V648L1180 717H984Z',c);
  const pins = [
    ['philosophers-stone-chambers',365+v,681,vaults,[193+v,195,228+v,256,440+v,256,440+v,405,302+v,405,302+v,681]],
    ['chamber-of-secrets',1083+c,420,cistern,[1083+c,819,1083+c,652]],
  ];
  return { pins, drawing: `
    ${line('M734 88Q795 296 748 427T776 683T820 933 M761 61Q816 284 764 429T794 675T836 927','rift')}
    <path d="${vaults}" fill="url(#plan-flag)"/>${walls(vaults,true)}
    ${walls(move('M131 336H362V207M362 336H497M212 466H436V502M130 559H437M335 560V620H564',v))}
    ${use('door',362+v,256,90)}${use('door',440+v,336)}${use('door',302+v,466)}
    ${use('door',302+v,559)}${use('door',335+v,597,90)}
    ${stairs(200+v,160,66,71)}${row('pier',3,420+v,162,53,0)}${turret(521+v,674,55,59)}
    ${line(rect(442+v,387,115,91),'etch')}${repeat(6,i=>line(`M${458+v+i*17} 387v91M${443+v} ${401+i*13}h114`,'etch'))}
    <path d="${cistern}" fill="#bfd4bd"/>${walls(cistern,true)}
    <path d="${move('M1026 826V365L956 297V180H1210V297L1141 365V826',c)}" fill="url(#plan-tile)" stroke-width="4"/>
    ${[940,1220].map(x=>repeat(5,i=>at(x+c,367+i*60,'<circle r="19" stroke-width="5" fill="#dfd3ac"/><circle r="12"/>'))).join('')}
    ${stairs(1083+c,708,108,100)}${use('portal',1083+c,717,180)}${turret(1084+c,196,83,0,false)}
    ${line(move('M1050 648V374L989 306M1116 648V374L1177 306',c),'etch')}` };
}

// The radius is for the unfolded room, not the exterior shaft.
export const towerSites = [
  ['gryffindor-tower',690,640,97,-135], ['ravenclaw-tower',392,690,103,45],
  ['tower',866,806,113,60], ['owlery',128,833,93,-40],
  ['north-tower-divination',128,195,102,12],
];

function towerPlan() {
  const pins = towerSites.map(([key,x,y,r])=>[key,x,y,ring(x,y,r),[]]);
  const below = `<g opacity=".34">
    <path d="${outline}" fill="url(#plan-flag)" stroke-width="6"/>${quad(261,298,269,314)}
    ${line('M261 185V843M118 241H882M261 612H570V735M570 185V735M882 185V735M882 240H1321M993 72V407M882 560H1290M830 730H1215','rail')}
    ${turret(1321,123,48,45)}${turret(1215,840,48,135)}${turret(457,843,48,135)}${turret(1000,352,52,180)}
  </g>`;
  // The faint turrets end below this level.
  solid.turrets = [];
  const drawing = below + towerSites.map(([,x,y,r,a])=>turret(x,y,r,a,false)+turret(x+32,y+42,36,143)).join('');
  return { pins, drawing };
}

// x, y, length, depth, turn, last occupied storey, ridge rise and optional hip inset (0 for gables).
export const roofs = [
  [261,185,467,143,90,8,89], [261,185,309,113,0,8,68], [570,72,113,131,90,4,74],
  [261,612,269,40,0,8,18], [118,652,339,191,0,5,118,0], [457,652,73,83,0,5,36],
  [882,185,550,352,90,8,119], [1105,72,335,223,90,8,134,0], [1105,123,216,180,0,4,98],
  [882,501,408,119,0,6,54], [882,620,333,220,0,6,143,0], [830,735,120,105,0,6,46],
  [1215,620,106,130,0,3,48],
];
// Projecting stair turrets: centre, foot, eaves, radius and roof height.
export const oriels = [[572,183,192,357,24,87],[880,181,175,362,24,86],
    [882,72,142,350,26,116],[1105,72,139,350,26,116],[567,733,135,346,26,93],[812,734,174,347,19,75]];
export const spires = [
  [128,195,58], [128,833,62], [1321,123,48], [1321,750,48], [1215,840,48], [457,843,48],
  [1000,352,52], [690,640,56], [392,690,60], [866,806,64],
];

// The diameter of the unfolded tower plan is not a measure of its height.
// Set the occupied drum, then give each summit its own profile.
export const storey = 42;
const crowns = { tower:14, 'gryffindor-tower':12, 'ravenclaw-tower':11, owlery:11, 'north-tower-divination':11 };
export const towers = spires.map(([x,y,r]) => {
  const key = towerSites.find(([,tx,ty])=>x===tx && y===ty)?.[0];
  const courses = crowns[key] ?? (x===457 ? 5 : x===1000 ? 9 : x===1215 ? 7 : y===123 ? 6 : 4);
  return [x,y,r,courses*storey,key];
});
export const towerTops=towers.filter(t=>t[4]).map(([x,y,,top,key])=>({
  key,x:campus.x+(x-(key==='tower'?17:0))*campus.scale,y:campus.y+(y-(key==='tower'?14:0))*campus.scale,
  altitude:(top+({tower:175,'gryffindor-tower':255,'ravenclaw-tower':161,owlery:97,'north-tower-divination':212})[key])*campus.scale,
}));

// The camera pivots on z=0. Intersect the window-to-subject ray with
// that plane to recover the pivot and the lens distance, even when the
// playing field is well below the sill. Coordinates returned in survey units.
export function windowView(key) {
  const office=key==='office';
  const [u,v,r,h]=towers.find(t=>t[4]==='gryffindor-tower');
  const angle=157.5*Math.PI/180;
  const eye=office ? [940,842,storey*2.5] :
    [u+(r+1)*Math.cos(angle),v+(r+1)*Math.sin(angle),h-storey/2];
  const [x,y,z]=[campus.x+eye[0]*campus.scale,campus.y+eye[1]*campus.scale,eye[2]*campus.scale];
  const [tx,ty]=sites[office?'quidditch-pitch':'whomping-willow'];
  const focus=office ? [tx,ty,surface(tx,ty)+8] : [tx-100,ty+8,0];
  const k=z/(z-focus[2]), dx=k*(x-focus[0]), dy=k*(y-focus[1]);
  return {eye,x:x-dx,y:y-dy,distance:Math.hypot(dx,dy,z),
    tilt:Math.atan2(Math.hypot(dx,dy),z)*180/Math.PI,bearing:Math.atan2(dx,dy)*180/Math.PI};
}

// An oblique ink drawing for the paper map. The foot of each tower,
// the court and the threshold stay on the floor grid. Only the masonry
// above them is foreshortened to keep the valley visible behind it.
export function castleRoof() {
  const ridge=(x,y,w,h,turn=0,last,rise,hips)=>{
    const e=hips ?? Math.min(h/2,w/3), count=rise<40 ? 0 : Math.floor((w-1.3*e-24)/62);
    const dormers=repeat(count,i=>{
      const u=e*.65+12+(w-1.3*e-24)*(i+.5)/count;
      return at(u,0,`<path d="M-12 0V13L0 26 12 13V0Z" fill="#ebd4a1"/>
        <path d="M-6 0V10H6V0" fill="#604630" stroke-width="2"/>`);
    });
    return at(x,y,`<path d="${rect(0,0,w,h)}" fill="${last===4?'#91a092':'#8a9d9d'}"/>
      <path d="M0 ${h}L${e} ${h/2}H${w-e}L${w} ${h}Z" fill="#40515b" opacity=".58"/>
      <path d="${rect(0,0,w,h)}" fill="url(#slates)" stroke-width="3"/>
      <path d="M0 0L${e} ${h/2}H${w-e}L${w} 0M0 ${h}L${e} ${h/2}M${w} ${h}L${w-e} ${h/2}"/>
      <path d="M${e} ${h/2-3}h${w-2*e}" stroke="#ebd09a" stroke-width="3"/>
      ${dormers}<g transform="translate(0 ${h}) scale(1 -1)">${dormers}</g>`,turn);
  };
  const cap=(x,y,r,h,patina=false)=>`<use href="#ink-spire"
    transform="translate(${x} ${y}) scale(${r/50} ${h/100})" color="${patina?'#43847c':'#435c6c'}"/>`;
  const small=(x,y,r)=>at(x,y,`<path d="M${-r} 0V-42h${r*2}V0Q0 22 ${-r} 0Z" fill="url(#ink-wall)"/>
    <path d="M0-30v23" stroke-width="8"/>${cap(0,-45,r+6,2.45*r)}`);
  const cone=(x,y,r,top,key)=>{
    const elevated=key==='gryffindor-tower';
    const h=Math.round(top*.29+(elevated ? -15 : 20)), rows=Math.max(1,Math.floor(h/42));
    const rim=(y,w=r+6)=>`<path d="M${-w} ${y}q${w} 38 ${2*w} 0v11q${-w} 38 ${-2*w} 0Z" fill="#e1bd7e" stroke-width="4"/>`;
    const wall=`<ellipse rx="${r+16}" ry="29" cx="15" cy="7" fill="#3b251f" opacity=".27" stroke="none"/>
      <path d="M${-r} -${h}H${r}V0Q0 40 ${-r} 0Z" fill="url(#ink-wall)"/>
      ${repeat(rows,i=>repeat(4,j=>`<use href="#ink-light" x="${(j-1.5)*r*.47}" y="${-h+60+i*(h-48)/rows-(j%3===0?8:0)}"/>`))}
      ${rim(-10,r+2)}${rim(1-h)}`;
    let crown;
    if (key==='tower' || key==='owlery') {
      crown=`<ellipse rx="${r+6}" ry="20" fill="#a68b65"/>
        <ellipse rx="${r+5}" ry="20" stroke="#ecce8a" stroke-dasharray="10 8" stroke-width="9"/>
        ${key==='tower' ? small(-23,-8,25)+
          '<path d="M0-6L55-34" stroke-width="16"/><path d="M0-6L55-34" stroke="#e8b34d" stroke-width="8"/>' :
          '<use href="#ink-loft"/>'+cap(0,-37,r*.92,53,true)}`;
    } else if (x===1321 && y===750) {
      crown=cap(0,-42,r+6,78,true)+
        '<path d="M-41-40h82v74h-82Z" fill="url(#ink-wall)"/><circle r="27" fill="#353f44" stroke="#f4cd73"/>'+
        '<path d="M-14-12L0 0 17-9" stroke="#f4cd73" stroke-linecap="round"/>';
    } else {
      const rise=key==='gryffindor-tower'?155 : key==='north-tower-divination'?134 : Math.round(1.72*r);
      const flag=key==='gryffindor-tower' || key==='north-tower-divination';
      crown=cap(0,0,r+10,rise,key==='ravenclaw-tower' || x===1000)+
        (flag || x===1000 ? small(-r+6,2,15)+small(r-4,14,16) : '')+
        (flag ? at(0,-rise,'<path d="M0 4V-50M0-48Q21-58 36-49T73-48L47-32L58-19Q32-31 0-24Z" fill="#a53c31"/>') : '');
    }
    return at(x,elevated?y-89:y,wall+at(0,-h,crown));
  };
  const frontage=(x,y,w,n)=>at(x,y,`<path d="M0 0v-76h${w}V0Z" fill="#d7b580"/>
    <path d="M0-71h${w}M0-8h${w}" stroke-width="7"/>
    ${repeat(n,i=>at((i+.5)*w/n,-14,'<use href="#ink-arch"/>'))}`);
  return `<defs><pattern id="slates" patternUnits="userSpaceOnUse" width="24" height="21">
    <path d="M0 1H24M0 11H24M6 1V11M18 11V21" stroke="#344b54" opacity=".54" stroke-width="2"/>
    </pattern>
    <linearGradient id="ink-wall"><stop stop-color="#b08b64"/><stop offset=".3" stop-color="#f8e1ae"/>
      <stop offset=".58" stop-color="#e7c893"/><stop offset="1" stop-color="#936848"/></linearGradient>
    <g id="ink-spire" stroke-width="4" stroke-linejoin="round">
      <path d="M-50 0Q-29-23 0-100Q29-23 50 0Q0 33-50 0Z" fill="currentColor"/>
      <path d="M0-96Q-24-24-44-1L-17 9Z" fill="#efe6c2" opacity=".33" stroke="none"/>
      <path d="M0-96L12 11L44-1Q26-29 0-96" fill="#132734" opacity=".46" stroke="none"/>
      <path d="M-28-32Q0-17 28-32M-39-13Q0 7 39-13M0-96L-14 9" stroke="#26373c" stroke-width="2.5"/>
      <circle cy="-99" r="5" fill="#ffcf66"/>
    </g>
    <path id="ink-light" d="M-5 0v-13l5-6 5 6V0Z" fill="#384653" stroke-width="3"/>
    <path id="ink-arch" d="M-12 0V-30L0-44 12-30V0ZM0-40V0" fill="#687c7a" stroke-width="4"/>
    <g id="ink-loft" fill="#efd6a3"><path d="M-51 0V-38H51V0Q0 34-51 0Z"/>
      ${repeat(4,i=>`<use href="#ink-arch" transform="translate(${i*23-34} 6) scale(.7 .82)"/>`)}
    </g></defs>
    <path d="${outline}" transform="translate(20 26)" fill="#523919" opacity=".27" stroke="none"/>
    <path d="${outline}" fill="#ead9b3" stroke="#57391f" stroke-width="15"/>
    ${quad(261,298,269,314)}
    <path d="${rect(890,415,215,86)}" fill="#c2cda3" stroke="#798162" stroke-width="3"/>
    <g fill="none" stroke="#553d2c" stroke-width="5" stroke-linejoin="round">
      <g transform="translate(0 -63)">
      ${ridge(574,73,302,114,0,1,46)}${ridge(169,122,282,69,0,1,24)}
      ${roofs.map(args=>ridge(...args)).join('')}
      <path d="M637 185L726 294 815 185ZM637 735L704 641 775 735Z" fill="#778f97"/>
      <path d="M726 185V294M704 641V735" stroke="#e3bd72"/>
      ${oriels.map(([x,y,,,r])=>small(x,y,r)).join('')}
      ${small(1050,730,26)}
      </g>
      ${frontage(255,298,282,7)}${frontage(118,843,339,7)}
      ${frontage(1105,303,216,5)}${frontage(882,407,223,5)}
      ${frontage(1215,750,106,2)}${frontage(830,840,385,7)}
      ${frontage(530,735,352,8)}
      ${repeat(5,i=>at(954+54*i,837,'<path d="M-6-63H6V16H-6Z" fill="#f1d69b"/>'))}
      <path d="M646 735V662L708 598 770 662V735Z" fill="#e7c993"/>
      <path d="M676 735V692Q678 672 708 659Q739 672 740 692V735ZM708 663V735" fill="#6a412e"/>
      <circle cx="708" cy="637" r="14" fill="#48747e"/>
      <path d="M708 625V649M696 637H720" stroke="#e1b152" stroke-width="4"/>
      ${towers.slice().sort((a,b)=>a[1]-b[1]).map(args=>cone(...args)).join('')}
      ${outsideStairs()}
    </g>`;
}
