// All distances here are survey units. The castle threshold is zero. These
// are illustrative levels, not real-world altitudes. Only the model converts
// to the half-scale plan grid. The same bank guides the ink and the rock.
export const lakeLevel = -88;
export const forecourtLevel = -14;
export const harbour = {
  mouth: [1355,461], beach: [1366,546], exit: [1463,898],
};
export const steps = { x:1544, top:880.5, foot:908.5, width:63, count:8 };
export const forecourt = [[1460,917],[1497,911],[1509,906],[1580,906],[1603,917],
  [1599,931],[1576,939],[1553,957],[1532,957],[1514,939],[1474,935]];

// Shared junctions of the two approaches. A route follows the bends of
// the drive and the high street, not the names floating over the buildings.
export const approaches = {
  landing: 'M2804 305Q2748 302 2714 282T2606 250L2582 259L2576 291',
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

// The steep side of the inlet. Its two halves are monotone in x and y
// respectively, so a cross-section need only look up one stretch of shore.
const back = [[1160,512],[1191,505],[1224,493],[1260,482],[1300,472],[1322,470],
  [1355,468],[1385,466],[1420,468],[1470,465],[1518,466],[1580,463],[1650,464],
  [1700,468],[1750,470],[1784,474],[1820,480],[1846,492],[1862,507],[1880,530]];
const side = [[1880,530],[1897,560],[1910,590],[1925,620],[1954,666],[1990,720],
  [2018,766],[2060,840],[2088,907],[2120,960]];
export const cliff = [...back,...side.slice(1)];
export const cliffPath = cliff.slice(0,-1).reverse().map(p=>'L'+p.join(' ')).join('');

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

// Long overlapping ridges, with a pass behind the station and a gap for
// the river. The SVG draws hachures along these same spines.
export const ridges = [
  [-200,68,950,-12,124,206], [650,-86,980,6,93,159],
  [1460,-64,1170,-4,125,168], [2170,-207,670,12,110,138],
  [-175,1920,1120,-3,132,188], [580,2070,1300,3,103,181],
  [2310,2170,1280,-15,127,163], [3300,295,865,88,92,156],
  [2370,1060,520,-5,41,78],
];
const ranges = ridges.map(([x,y,w,a,h,r])=>({x,y,w,h,r,c:Math.cos(a*Math.PI/180),s:Math.sin(a*Math.PI/180)}));
function highlands(x,y) {
  let rise = 0;
  for (const ridge of ranges) {
    const {x:ox,y:oy,c,s,w,h,r}=ridge;
    const dx=x-ox,dy=y-oy;
    const u=dx*c+dy*s, v=dy*c-dx*s;
    if (u < -r || u > w+r || Math.abs(v)>r*1.6) continue;
    const line = .22*r*Math.sin(u/88)+.13*r*Math.sin(u/39+oy);
    const distance = Math.hypot(Math.max(0,-u,u-w),v-line)/r;
    const summit = .78+.16*Math.cos(u/71)+.085*Math.sin(u/37)+.06*Math.cos(u/16+v/34);
    rise = Math.max(rise,h*summit*slope(1.23,0,distance));
  }
  return rise;
}

// The drive climbs from the gates to the gravel apron. Keep the terraces
// under the greenhouses, beds, pitch and village level.
export function groundHeight(x,y) {
  const low = lakeLevel + highlands(x,y);
  if (x>2160 || y>1780 || y<400) return low;
  const across = along(back,x,0), edge = along(side,y,1);
  const west = slope(490,762,x) * slope(490,650,y);
  const bank = y-across, east = edge-x;
  const rough = 3.2*Math.sin(x*.083+y*.067)+2.7*Math.cos(x*.174-y*.1);
  const lip = slope(0,52,bank+rough) * slope(0,54+110*slope(610,930,y)*slope(1140,955,y),east+rough);
  const shelf = mix(west,lip,slope(1110,1210,x));
  const lawn = forecourtLevel*slope(792,903,y);
  const below = slope(1545,1760,y);
  const drive = -48*slope(945,1505,y);
  const dx=x-1760, dy=y-1340;
  const pitch = slope(1.28,1.14,Math.hypot((dx*.966-dy*.259)/263,(dx*.259+dy*.966)/155));
  const fields = mix(drive,-32,pitch);
  const garden = mix(fields,-9,slope(1510,1440,x)*slope(955,985,y)*slope(1280,1210,y));
  const yards = mix(garden,-37,slope(1185,1150,x)*slope(1090,1150,y)*slope(1510,1490,y));
  const glass = mix(lawn+yards,-14,slope(1198,1185,x)*slope(780,826,y)*slope(1090,1070,y));
  const coach = mix(glass,-56,slope(82,56,Math.abs(x-1330))*slope(70,44,Math.abs(y-1390)));
  const lodges = slope(141,100,Math.abs(x-1924))*slope(102,67,Math.abs(y-1666));
  // The bank between the gardens and stands follows the *actual* bend
  // in the road. Neither terrace should push up through its gravel.
  const camber = slope(43,19,Math.abs(x-along(uphill,y,1)))*slope(895,945,y)*slope(1545,1505,y);
  const terrace = mix(coach,lawn+drive,camber);
  return mix(mix(low,terrace,shelf*(1-below)*slope(2080,2030,x)),-77,lodges);
}

// Sample closer together where a cliff meets the water. A tree, marker or
// cobblestone uses the same two triangles per cell as the renderer. This is
// built lazily, so reading the flat sheet never builds a height mesh.
function axis(start,...ranges) {
  const points=[start];
  for (const [end,step] of ranges) {
    for (let u=points.at(-1)+step;u<end;u+=step) points.push(u);
    points.push(end);
  }
  return points;
}
export const columns = axis(-440,[800,45],[1140,25],[1890,15],[2100,14],[3110,38],[3640,40]);
export const rows = axis(-440,[410,30],[550,10],[790,20],[930,14],[1540,20],[2440,36]);
let heights;
export function reliefGrid() {
  return heights ??= rows.map(y=>columns.map(x=>groundHeight(x,y)));
}

function interval(points,u) {
  let a=0, b=points.length-1;
  while (b-a>1) {
    const mid = (a+b)>>1;
    if (points[mid]<=u) a=mid;
    else b=mid;
  }
  return a;
}
export function surface(x,y) {
  const grid=reliefGrid(), i=interval(columns,x), j=interval(rows,y);
  const u=(x-columns[i])/(columns[i+1]-columns[i]), v=(y-rows[j])/(rows[j+1]-rows[j]);
  const a=grid[j][i], b=grid[j][i+1], c=grid[j+1][i+1], d=grid[j+1][i];
  return u>v ? a+(b-a)*u+(c-b)*v : a+(c-d)*u+(d-a)*v;
}
