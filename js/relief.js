import { approaches, cliff, forecourt, harbour, paths, ridges, river, shore, standing, track, villageBridge } from './survey.js';
export { approaches, cliff, forecourt, harbour };

// All distances here are survey units. The castle threshold is zero. These
// are illustrative levels, not real-world altitudes. Only the model converts
// to the half-scale plan grid. The same bank guides the ink and the rock.
export const lakeLevel = -132;
export const forecourtLevel = -14;
export const stationLevel = lakeLevel+34;
// Each approach and its destination must agree on their end elevations.
// These are the illustrative site levels tabulated in docs/terrain.md.
const levels = {
  gate:-82, pitch:-64, beds:-24, hut:-79, arena:-95, shack:-53, cave:-29,
  bridge:-111, shops:-104, square:-99, upperVillage:-87, villageEnd:-76,
};
export const steps = { x:1544, top:880.5, foot:908.5, width:63, count:8 };

// The lines of a road drawn with absolute M, L, C, S, Q and T, its curves in short chords.
export function course(d) {
  const lines = [];
  let line, x, y, hx, hy, bent;
  for (const [, command, text] of d.matchAll(/([MLCSQT])([^MLCSQT]*)/g)) {
    const n = (text.match(/-?[\d.]+/g) ?? []).map(Number), step = { M: 2, L: 2, T: 2, Q: 4, S: 4, C: 6 }[command];
    for (let i = 0; i+step <= n.length; i += step) {
      const ex = n[i+step-2], ey = n[i+step-1];
      if (command === 'M') lines.push(line = []);
      if (command === 'M' || command === 'L') {
        line.push([x,y] = [ex,ey]);
        bent = '';
        continue;
      }
      // Every curve is walked as a cubic from here by a and b. S and T carry
      // on from the last control point of their own kind, turned about.
      let a, b;
      if (command === 'C' || command === 'S') {
        a = command === 'C' ? [n[i],n[i+1]] : bent === 'C' ? [2*x-hx,2*y-hy] : [x,y];
        [hx,hy] = b = [n[i+step-4],n[i+step-3]];
        bent = 'C';
      } else {
        [hx,hy] = command === 'Q' ? [n[i],n[i+1]] : bent === 'Q' ? [2*x-hx,2*y-hy] : [x,y];
        a = [x+(hx-x)*2/3,y+(hy-y)*2/3];
        b = [ex+(hx-ex)*2/3,ey+(hy-ey)*2/3];
        bent = 'Q';
      }
      const chords = Math.ceil((Math.hypot(a[0]-x,a[1]-y)+Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(ex-b[0],ey-b[1]))/12);
      for (let j = 1; j <= chords; j++) {
        const t = j/chords, u = 1-t;
        line.push([u*u*u*x+3*u*u*t*a[0]+3*u*t*t*b[0]+t*t*t*ex, u*u*u*y+3*u*u*t*a[1]+3*u*t*t*b[1]+t*t*t*ey]);
      }
      [x,y] = [ex,ey];
    }
  }
  return lines;
}

const uphill=course(approaches.drive)[0].reverse();

function along(line, u, axis) {
  const across = 1-axis;
  if (u<=line[0][axis]) return line[0][across];
  for (let i=1;i<line.length;i++) {
    const p=line[i-1], q=line[i];
    if (u<=q[axis]) return p[across]+(q[across]-p[across])*(u-p[axis])/(q[axis]-p[axis]);
  }
  return line.at(-1)[across];
}
const mix = (a,b,t) => a+(b-a)*t;
function slope(start,end,t) {
  const k = Math.max(0,Math.min(1,(t-start)/(end-start)));
  return k*k*(3-2*k);
}

// Detail is concentrated along the shore, the approaches and the village.
// The extra margin is visible when looking down the valley at a low angle.
function axis(start,...ranges) {
  const points=[start];
  for (const [end,step] of ranges) {
    const a=points.at(-1), n=Math.ceil((end-a)/step);
    for (let i=1;i<=n;i++) points.push(a+(end-a)*i/n);
  }
  return points;
}
export const columns = axis(-440,[0,42],[750,24],[1140,15],[1960,13],[2920,11],[3240,19],[3640,40]);
export const rows = axis(-440,[0,38],[172,20],[343,10],[442,18],[554,8],[940,16],[1720,12],[2040,19],[2440,38]);

export function interval(points,u) {
  let a=0, b=points.length-1;
  while (b-a>1) {
    const mid = (a+b)>>1;
    if (points[mid]<=u) a=mid;
    else b=mid;
  }
  return a;
}

// Deterministic value noise. Broad folds set the skyline, finer folds cut
// across them but die out towards the sheltered floor of the glen.
function hash(i,j) {
  let n=Math.imul(i,1795913)^Math.imul(j,886399);
  n=Math.imul(n^(n>>>16),0x45d9f3b);
  return (n^(n>>>16))/2147483648;
}
function noise(x,y) {
  const i=Math.floor(x), j=Math.floor(y);
  const u=slope(0,1,x-i), v=slope(0,1,y-j);
  return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);
}
const ranges=ridges.map(([x,y,w,a,h,r])=>({x,y,w,h,r,c:Math.cos(a*Math.PI/180),s:Math.sin(a*Math.PI/180)}));
function highlands(x,y) {
  const broad=noise(x/210,y/180), fold=noise((x+.45*y)/86,(y-.45*x)/120);
  const grit=noise(x/43,y/39);
  let rise=0;
  for (const {x:ox,y:oy,c,s,w,h,r} of ranges) {
    const dx=x-ox,dy=y-oy;
    const u=dx*c+dy*s, v=dy*c-dx*s;
    if (u < -2*r || u > w+2*r || Math.abs(v)>2.6*r) continue;
    const crest=r*(.22*Math.sin(u/88)+.13*Math.sin(u/39+oy)+.21*fold+.07*grit);
    const distance=Math.hypot(Math.max(0,-u,u-w),v-crest)/r;
    const summit=1.83+.37*broad+.34*Math.cos(u/86)+.21*fold+.15*grit;
    // A sharp divide, branching spurs and a much longer apron of scree.
    const flank=Math.max(0,1-distance*.51);
    rise=Math.max(rise,h*summit*flank*flank);
  }
  const pass=1-.52*slope(192,16,y)*slope(1250,1590,x)*slope(3010,2690,x);
  return Math.max(5,38+25*broad+11*fold+4*grit)+rise*pass;
}

const bump=(x,y,rx,ry)=>slope(1,0,Math.hypot(x/rx,y/ry));
const highStreet=[[2460,levels.bridge],[2550,levels.shops],[2650,levels.square],
  [2780,levels.upperVillage],[2942,levels.villageEnd]];
const villageGrade=x=>along(highStreet,x,0);
export const streamLevel=x=>lakeLevel+53*slope(1080,-370,x);
const [bridgeX,bridgeY,angle,span,width]=villageBridge;
const cos=Math.cos(angle*Math.PI/180),sin=Math.sin(angle*Math.PI/180);
function onBridge(x,y) {
  const dx=x-bridgeX,dy=y-bridgeY;
  return Math.abs(dx*cos+dy*sin)<=span/2+.001 && Math.abs(dy*cos-dx*sin)<=width/2+.001;
}

function pitchRadius(x,y) {
  const dx=x-1760,dy=y-1340;
  return Math.hypot((dx*.966-dy*.259)/263,(dx*.259+dy*.966)/155);
}

// Large-scale relief, in survey coordinates. The fields sit part way down
// the hill. Only the playing surface and individual foundations stay level.
function hillside(x,y) {
  let z=lakeLevel+highlands(x,y);
  // A wooded valley, the knoll above the village and the mountain with
  // Sirius's cave. The outer ranges are deliberately higher than the pass.
  z+=116*bump(x-318,y-950,462,635)+75*bump(x-646,y-530,344,310);
  z+=69*bump(x-2166,y-1160,191,245)+57*bump(x-2610,y-1015,336,242);
  z+=37*bump(x-2970,y-592,212,376)+52*bump(x-1020,y-1704,435,190);
  const village=slope(2060,2260,x)*slope(3130,2880,x)*slope(1190,1370,y)*slope(1830,1630,y);
  z=mix(z,villageGrade(x)+11*noise(x/111,y/98)+6*noise(x/50,y/66),village);
  if (x>2110 || y>1730 || y<410) return z;

  const roll=12*noise(x/100,y/100)+5*noise(x/47,y/54);
  const drive=mix(forecourtLevel,levels.gate,slope(958,1505,y));
  let school=drive+roll+17*bump(x-1774,y-1056,192,142)-13*bump(x-1660,y-1118,102,98);
  // Leave a low ridge between the hut and the willow, below the tower view.
  school-=35*bump(x-843,y-1246,306,257)+14*bump(x-1092,y-1176,170,125);
  school+=29*bump(x-968,y-1194,87,148)+15*bump(x-1290,y-1332,222,136);
  const castle=slope(946,1170,x)*slope(1984,1840,x)*slope(1006,915,y);
  school=mix(school,forecourtLevel*slope(792,895,y),castle);
  const apron=slope(122,77,Math.abs(x-1544))*slope(1010,953,y);
  const road=slope(76,25,Math.abs(x-along(uphill,y,1)))*slope(1585,1518,y);
  school=mix(school,drive,Math.max(road,apron)*slope(875,894,y));
  const limits=slope(558,821,x)*slope(2100,2031,x)*slope(1730,1510,y)*slope(410,521,y);
  return mix(z,school,limits);
}

// Distances to the actual curved shoreline, streams and railbed. Only visit
// grid points in the neighbourhood of each chord, even on the longest paths.
function distances(lines,radius) {
  const field=rows.map(()=>new Float32Array(columns.length).fill(radius*radius));
  for (const line of lines) for (let i=1;i<line.length;i++) {
    const [x,y]=line[i-1], [u,v]=line[i], dx=u-x, dy=v-y, len=dx*dx+dy*dy;
    if (!len) continue;
    const left=interval(columns,Math.min(x,u)-radius),right=Math.max(x,u)+radius;
    for (let j=interval(rows,Math.min(y,v)-radius);rows[j]<=Math.max(y,v)+radius;j++) {
      for (let k=left;columns[k]<=right;k++) {
        const a=columns[k]-x, b=rows[j]-y, t=Math.max(0,Math.min(1,(a*dx+b*dy)/len));
        field[j][k]=Math.min(field[j][k],(a-t*dx)**2+(b-t*dy)**2);
      }
    }
  }
  return field.map(row=>row.map(Math.sqrt));
}

function basin() {
  const [lake]=course(shore), bank=distances([lake],165);
  const streams=distances(course(river),126), rails=distances(course(track),80);
  const [landing,drive,street,wall]=['landing','road','street','wall'].map(name=>distances(course(approaches[name]),80));
  const grid=rows.map((y,j)=>{
    const cuts=[];
    for (let n=1;n<lake.length;n++) {
      const [a,b]=lake[n-1], [c,d]=lake[n];
      if ((b>y)!==(d>y)) cuts.push(a+(c-a)*(y-b)/(d-b));
    }
    cuts.sort((a,b)=>a-b);
    let cut=0;
    return columns.map((x,i)=>{
      while (x>cuts[cut]) cut++;
      if (cut%2) return lakeLevel;
      const distance=bank[j][i];
      const steep=slope(1112,1250,x)*slope(2060,1900,x)*slope(354,465,y);
      const width=mix(146,57,steep)+noise(x/70,y/85)*12;
      let z=mix(lakeLevel,hillside(x,y),slope(12-7*steep,width,distance));
      // Ease the carriage road around the lake, then let it dip to the
      // village bridge. The last leg is a continuous climb up the drive.
      const road=stationLevel+17*slope(320,600,y)-12*slope(604,922,y)+17*slope(968,1270,y);
      z=mix(z,road,slope(78,22,drive[j][i]));
      z=mix(z,villageGrade(x),slope(75,22,street[j][i]));
      z=mix(z,mix(levels.gate,levels.bridge,slope(1460,2015,x)),slope(62,20,wall[j][i]));
      z=mix(z,stationLevel,slope(78,19,rails[j][i]));
      z=mix(z,mix(lakeLevel,stationLevel,slope(2608,2720,x)),slope(23,9,landing[j][i]));
      const ford=slope(87,39,Math.abs(y-bridgeY))*slope(126,49,Math.abs(x-bridgeX));
      z=mix(z,villageGrade(x),ford);
      return mix(z,levels.pitch,slope(1.25,1.13,pitchRadius(x,y)));
    });
  });
  // Cut a narrow bench into steep slopes where a track climbs to a
  // landmark. Keep the rolling ground between bends and beside the road.
  const fades={
    forest:(x,y)=>slope(895,1010,y),
    hut:x=>slope(1510,1365,x),
    gallery:(x,y)=>slope(904,856,y),
    lanes:x=>.77*slope(2170,2210,x),
  };
  const grades={
    pitch:x=>mix(levels.beds,levels.pitch,slope(1550,1755,x)),
    hut:x=>mix(mix(levels.beds,-63,slope(1240,1055,x)),levels.hut,slope(1055,883,x)),
    forest:(x,y)=>mix(levels.hut,-39,slope(1160,1020,y)),
    arena:(x,y)=>mix(levels.hut,levels.arena,slope(1290,1500,y)),
    shack:(x,y)=>mix(levels.bridge,levels.shack,slope(1430,1226,y)),
    cave:x=>mix(levels.villageEnd,levels.cave,slope(2930,2615,x)),
    village:x=>levels.villageEnd+10*slope(3000,3410,x),
    gallery:(x,y)=>levels.beds*slope(695,826,y),
    lanes:villageGrade,
  };
  for (const [key,grade] of Object.entries(grades)) {
    const distance=distances(course(paths[key]),51);
    for (let j=0;j<rows.length;j++) for (let i=0;i<columns.length;i++) {
      const d=distance[j][i],x=columns[i],y=rows[j];
      if (d>=51) continue;
      const amount=slope(51,15,d)*(fades[key]?.(x,y) ?? 1);
      grid[j][i]=mix(grid[j][i],grade(x,y),amount);
    }
  }
  foundations(grid);
  // The stream continues under the bridge, not over the knoll or the deck.
  // Keep it horizontal across its width, falling gently towards the lake.
  for (let j=0;j<rows.length;j++) for (let i=0;i<columns.length;i++) {
    const x=columns[i],y=rows[j], d=streams[j][i];
    if (d>=126) continue;
    const upstream=x<1200;
    const constriction=slope(1940,2020,x)*slope(1040,1090,y)*slope(1880,1780,y);
    const bank=upstream?120:mix(87,34,constriction);
    const u=Math.abs((x-bridgeX)*cos+(y-bridgeY)*sin);
    const v=Math.abs((y-bridgeY)*cos-(x-bridgeX)*sin);
    const underpass=slope(57,24,v)*slope(69,44,u);
    const land=mix(slope(upstream?36:21,bank,d),slope(15,29,u),underpass);
    grid[j][i]=mix(streamLevel(x),grid[j][i],land);
  }
  return grid;
}

// Set out level sites on the same footprints the survey actually draws.
// The banks run out smoothly beyond each foundation. Adjoining houses share
// a terrace; the two halves of a village need not share a single elevation.
function foundations(grid) {
  const all=standing();
  const levelled=rows.map(()=>new Float32Array(columns.length));
  function pad([x,y,turn,w,h],z,margin=16,bank=40) {
    const a=turn*Math.PI/180, c=Math.cos(a), s=Math.sin(a);
    const r=Math.hypot(w,h)/2+margin+bank;
    for (let j=interval(rows,y-r);rows[j]<=y+r;j++) {
      for (let i=interval(columns,x-r);columns[i]<=x+r;i++) {
        const u=columns[i]-x, v=rows[j]-y;
        const d=Math.hypot(Math.max(0,Math.abs(u*c+v*s)-w/2),Math.max(0,Math.abs(v*c-u*s)-h/2));
        const amount=slope(margin+bank,margin,d);
        if (amount>levelled[j][i]) {
          grid[j][i]=mix(grid[j][i],z,amount);
          levelled[j][i]=amount;
        }
      }
    }
  }
  for (const group of ['house','platform','glass','patch','paddock']) {
    for (const lot of all[group]) {
      const [x,,,,,kind]=lot;
      if (group==='platform'||kind==='train'||kind==='station') pad(lot,stationLevel,12,7);
      else if (kind==='boathouse'||kind==='pier') pad(lot,lakeLevel,13,12);
      else if (group==='glass'||group==='patch') pad(lot,levels.beds,21,38);
      else if (group==='paddock'||kind==='stable') pad(lot,-76,19,31);
      else if (kind==='hut') pad(lot,levels.hut,20,44);
      else if (kind==='coach') pad(lot,-69,18,32);
      else if (kind==='lodge') pad(lot,-108,18,29);
      else if (kind==='gate') pad(lot,levels.gate,19,28);
      else if (kind==='shack'||kind==='shrieking-shack') pad(lot,levels.shack,16,37);
      else {
        const z=x<2520 ? levels.bridge : x<2600 ? levels.shops :
          x<2730 ? levels.square : levels.upperVillage;
        pad(lot,z,10,31);
      }
    }
  }
  pad([640,1560,0,106,106],levels.arena,27,40);
  pad([2610,1010,0,60,56],levels.cave,10,43);
}

// Build the mesh only for the model or a path that needs the slope.
let heights;
export function reliefGrid() {
  return heights ??= basin();
}

export function groundHeight(x,y) {
  const grid=reliefGrid(), i=interval(columns,x), j=interval(rows,y);
  const u=(x-columns[i])/(columns[i+1]-columns[i]), v=(y-rows[j])/(rows[j+1]-rows[j]);
  const a=grid[j][i], b=grid[j][i+1], c=grid[j+1][i+1], d=grid[j+1][i];
  return u>v ? a+(b-a)*u+(c-b)*v : a+(c-d)*u+(d-a)*v;
}

// A walker or carriage follows the deck. The stream and its banks use
// the triangles of the channel beneath it.
export function surface(x,y) {
  return onBridge(x,y) ? levels.bridge : groundHeight(x,y);
}
