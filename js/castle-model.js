import { outline, roofs, spires, towerSites } from './castle-plan.js';
import { bank, campus, crops, fence, lawns, river, shore, standing, track } from './survey.js';

// Lengths are in the units of the castle plan, with z rising from the lawn.
export const storey = 72;
const eaves = 8*storey, sill = .4*storey, bay = 46;
// What a face is made of. A wall of a house adds its shade as a fraction up
// to .4, and paint and cloth add .04 for each colour.
const [STONE, PLAIN, SLATE, CUT, EARTH, LAWN, DOOR, CATCH, PARAPET] = [0,1,2,3,4,5,6,7,8];
const [TIMBERED, RUBBLE, BRICK, BOARD, RENDER, ROOF, OPENING, LEAF, ROCK] = [9,10,11,12,13,14,15,16,17];
const [TRUNK, GLASS, ROAD, LAND, WATER, PATCH, CLOTH, PAINT] = [18,19,20,21,22,23,24,25];
const [SCARLET, BLACK, GILT, SKY, STEEL, PUMPKIN, POT, LEAD, MAROON, CREAM, REED, SLEEPER] =
  Array.from({ length: 12 }, (_, i) => PAINT+.04*i);
// The photographs in assets/textures that the surfaces are cut from, one to a layer.
// The last two are cut-outs: a fir bough and a spray of leaves.
const SKINS = ['ashlar','slate','rubble','plaster','brick','planks','tiles','shingle','thatch','bark',
  'grass','lawn','litter','gravel','cobble','rock','soil','pebble','bough','spray'];
// Towards an afternoon sun in the west-south-west, so shadows fall where the reader can see them.
const sun = [-.72,.36,.6];
// The garth inside the cloister stays open to the sky.
const court = [[340,346],[536,346],[536,526],[340,526]];
// The opening over the cellars. map.css clips the same rectangle out of the terrain.
const pit = [[-120,-120],[1560,-120],[1560,1020],[-120,1020]];
// The survey with its margins, as the page lays it under the model.
const sheet = [-440,-440,3640,2440].map((v, i) => (v-(i%2 ? campus.y : campus.x))/campus.scale);
const circle = (x, y, r, n = 24, turn = 0) => Array.from({ length: n }, (_, i) =>
  [x+r*Math.cos(i*2*Math.PI/n+turn), y+r*Math.sin(i*2*Math.PI/n+turn)]);
const near = ([ax,ay], [bx,by]) => Math.hypot(ax-bx,ay-by) < 5;
// The same number between 0 and 1 for the same n, so no two trees or houses
// are alike and every visit finds them as they were.
const chance = n => { const v = Math.sin(n*127.1)*43758.5453; return v-Math.floor(v); };
const unit = v => v.map(c => c/Math.hypot(...v));
const dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// Where a point of a thing set down at x, y and turned lies on the plan.
const frame = (x, y, turn) => {
  const c = Math.cos(turn*Math.PI/180), s = Math.sin(turn*Math.PI/180);
  return (lx, ly) => [x+lx*c-ly*s, y+lx*s+ly*c];
};
const oblong = (x, y, w, h, turn) => [[-w,-h],[w,-h],[w,h],[-w,h]].map(([lx,ly]) => frame(x,y,turn)(lx/2,ly/2));
// Whether a point lies within a loop: an odd number of its edges pass to the right.
const within = (loop, x, y) => loop.reduce((odd, a, i) => {
  const b = loop[(i+1)%loop.length];
  return (a[1] > y) !== (b[1] > y) && x < a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]) ? !odd : odd;
},false);
// Points a step apart along a line, each with the way the line runs there.
function paces(line, step) {
  const out = [];
  let left = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax,ay] = line[i-1], [bx,by] = line[i], l = Math.hypot(bx-ax,by-ay);
    if (!l) continue;
    for (; left <= l; left += step) out.push([ax+(bx-ax)*left/l, ay+(by-ay)*left/l, Math.atan2(by-ay,bx-ax)*180/Math.PI]);
    left -= l;
  }
  return out;
}

// x, y, radius and height of every tower in whole storeys, so no window is
// cut short. The wider a tower is drawn on the tower plan, the higher it
// stands. Turrets by the doors stop at the first floor, and the stair tower
// ends beneath the level of the tower rooms.
const sites = [...spires, ...towerSites.map(([,x,y]) => [x,y,55]).filter(a => !spires.some(b => near(a,b)))]
  .map(([x,y,r]) => {
    const named = towerSites.find(([,tx,ty]) => near([x,y],[tx,ty]));
    return [x, y, r, named ? eaves+(3+Math.round((named[3]-93)/10))*storey :
      r<48 ? storey : r>100 ? eaves+.2*storey : eaves, Boolean(named)];
  });

// Plan walls are written with absolute M, H, V, L and Z commands.
export function trace(d) {
  const runs = [];
  let run, x, y;
  for (const [, command, text] of d.matchAll(/([MHVLZ])([^MHVLZ]*)/g)) {
    const n = text.trim().split(/[ ,]+/).map(Number);
    if (command === 'Z') { run.closed = true; continue; }
    if (command === 'M') runs.push(run = []);
    if (command === 'H') x = n[0]; else if (command === 'V') y = n[0]; else [x,y] = n;
    run.push([x,y]);
  }
  return runs;
}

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

// Each vertex is a point, a normal, a material and two numbers the material
// reads: window bays and the width of one for the castle, the distance along
// a wall and its length for a house, a kind or a colour for the rest.
export function shapes() {
  const faces = [], up = [0,0,1];
  let walled = 0, slant = p => p;
  // A convex face. Its normal may point either way: the shader turns it to the eye.
  // A rounded surface gives a normal for each corner instead, and the two
  // numbers may likewise be given for each corner.
  function face(m, points, n, tone = 0, span = 0) {
    for (let i = 2; i < points.length; i++) for (const j of [0,i-1,i]) {
      faces.push(...slant(points[j]),...(n[0].length ? n[j] : n),m,tone[j] ?? tone,span[j] ?? span);
    }
  }
  const lean = ([a,b,c]) => {
    const u = [b[0]-a[0],b[1]-a[1],b[2]-a[2]], v = [c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    return [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
  };
  // Windows are counted in whole bays, so a corner never cuts one in half.
  function wall(a, b, z0, z1, m, bays, from = 16*walled++) {
    const length = Math.hypot(b[0]-a[0],b[1]-a[1]);
    bays ??= Math.floor(length/bay);
    face(m, [[...a,z0],[...b,z0],[...b,z1],[...a,z1]], [a[1]-b[1],b[0]-a[0],0],
      [from,from+bays,from+bays,from], bays && length/bays);
  }
  // A wall without windows of its own knows how far along itself each point lies.
  function side(a, b, z0, z1, m) {
    const length = Math.hypot(b[0]-a[0],b[1]-a[1]);
    face(m, [[...a,z0],[...b,z0],[...b,z1],[...a,z1]], [a[1]-b[1],b[0]-a[0],0], [0,length,length,0], length);
  }
  function ring(loop, z0, z1, m, plain) {
    loop.forEach((a, i) => (plain ? side : wall)(a,loop[(i+1)%loop.length],z0,z1,m));
  }
  function drum(x, y, r, z0, z1) {
    const loop = circle(x,y,r), bays = Math.round(2*Math.PI*r/bay)/loop.length, from = 16*walled++;
    loop.forEach((a, i) => wall(a,loop[(i+1)%loop.length],z0,z1,STONE,bays,from+i*bays));
  }
  function cone(x, y, r, z, height, m = SLATE, tone = 0, loop = circle(x,y,r)) {
    const tip = [x,y,z+height];
    loop.forEach((a, i) => {
      const points = [[...a,z],[...loop[(i+1)%loop.length],z],tip];
      face(m,points,lean(points),tone);
    });
  }
  // Even-odd fill in horizontal bands. Between two neighbouring corners no
  // edge crosses another, so each band is a row of trapezia.
  function fill(loops, z, m, tone = 0) {
    const rows = [...new Set(loops.flat().map(p => p[1]))].sort((a,b) => a-b);
    for (let i = 1; i < rows.length; i++) {
      const top = rows[i-1], bottom = rows[i], middle = (top+bottom)/2, cuts = [];
      for (const loop of loops) loop.forEach((a, j) => {
        const b = loop[(j+1)%loop.length];
        if ((a[1] < middle) === (b[1] < middle)) return;
        const at = y => a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);
        cuts.push([at(top),at(bottom)]);
      });
      cuts.sort((p,q) => p[0]+p[1]-q[0]-q[1]);
      for (let k = 1; k < cuts.length; k += 2) {
        face(m, [[cuts[k-1][0],top,z],[cuts[k][0],top,z],[cuts[k][1],bottom,z],[cuts[k-1][1],bottom,z]], up, tone);
      }
    }
  }
  // A roof over an oblong from its corner. Each end is hipped back by `hips`: with none, the ends are left for gables.
  function hip(x, y, w, h, turn = 0, z0 = eaves, ridge = Math.min(h*.55,150), m = SLATE, tone = 0, hips = Math.min(h/2,w/3)) {
    const put = frame(x,y,turn), at = (lx, ly, z = 0) => [...put(lx,ly),z0+z];
    const A = at(0,0), B = at(w,0), C = at(w,h), D = at(0,h), R = at(hips,h/2,ridge), T = at(w-hips,h/2,ridge);
    for (const points of [[A,B,T,R],[C,D,R,T],...(hips ? [[D,A,R],[B,C,T]] : [])]) face(m,points,lean(points),tone);
  }
  // Four walls about a middle under a hipped roof, the ridge along the longer side.
  function shed(x, y, w, h, turn, tall, m, top) {
    if (h > w) [w,h,turn] = [h,w,turn+90];
    ring(oblong(x,y,w,h,turn),0,tall,m);
    hip(...oblong(x,y,w+8,h+8,turn)[0],w+8,h+8,turn,tall,h*.45,top);
  }
  // Rings of [radius, height] turned about an upright axis and shaded smooth.
  // warp moves each corner in or out, for crowns and crags.
  function lathe(x, y, rings, sides, m, tone = 0, span = 0, warp = () => 1) {
    const corner = (i, k) => {
      const a = i%sides*2*Math.PI/sides, [r,z] = rings[k], reach = r*warp(i%sides,k);
      const [r0,z0] = rings[Math.max(k-1,0)], [r1,z1] = rings[Math.min(k+1,rings.length-1)];
      return [[x+reach*Math.cos(a), y+reach*Math.sin(a), z], [(z1-z0)*Math.cos(a), (z1-z0)*Math.sin(a), r0-r1]];
    };
    for (let k = 1; k < rings.length; k++) for (let i = 0; i < sides; i++) {
      const quad = [corner(i,k-1),corner(i+1,k-1),corner(i+1,k),corner(i,k)];
      face(m,quad.map(q => q[0]),quad.map(q => q[1]),tone,span);
    }
  }
  // A round bar from a to b with closed ends, shaded smooth: a mast, a boiler or a wheel.
  function tube(a, b, r, m, sides = 8) {
    const d = unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]), u = unit(Math.abs(d[2]) < .9 ? [-d[1],d[0],0] : [1,0,0]);
    const v = [d[1]*u[2]-d[2]*u[1], d[2]*u[0]-d[0]*u[2], d[0]*u[1]-d[1]*u[0]];
    const out = i => u.map((c, j) => c*Math.cos(i*2*Math.PI/sides)+v[j]*Math.sin(i*2*Math.PI/sides));
    const rim = (p, n) => p.map((c, j) => c+n[j]*r);
    for (let i = 0; i < sides; i++) {
      const n0 = out(i), n1 = out(i+1);
      face(m,[rim(a,n0),rim(a,n1),rim(b,n1),rim(b,n0)],[n0,n1,n1,n0]);
      face(m,[a,rim(a,n0),rim(a,n1)],d);
      face(m,[b,rim(b,n0),rim(b,n1)],d);
    }
  }
  // A photograph of foliage cut out on a card. The first number of each corner runs along it
  // and the second across. A spray of leaves counts from 2 and a fir bough from 0.
  function card(corners, tone, broad) {
    face(LEAF+.4*tone,corners,lean(corners),[0,1,1,0].map(u => u+2*broad),[0,0,1,1]);
  }
  // A fir: a bare bole, then whorls of boughs that droop at the foot and lift towards the leader.
  // Or a broad-leaved tree: a trunk under a crown of leafy sprays, set round it by the golden angle.
  // r is half the spread and t the height. Each tree has a green of its own.
  function tree(x, y, r, t, fir, seed) {
    const tone = .98*chance(seed), lot = n => chance(seed*3.7+n);
    if (fir) {
      lathe(x,y,[[.035*t,0],[.008*t,.96*t]],5,TRUNK);
      for (let j = 0; j < 11; j++) {
        const high = j/10, z = t*(.16+.76*high), reach = r*(1-.82*high)*(.85+.3*lot(j)), dip = reach*(.5*high-.32), boughs = high < .6 ? 6 : 5;
        for (let b = 0; b < boughs; b++) {
          const a = (b+lot(j+20))*2*Math.PI/boughs, c = Math.cos(a), sn = Math.sin(a), wide = .8*reach, roll = (lot(j*5+b+40)-.5)*.5*wide;
          const at = (u, v) => [x+c*reach*u-sn*wide*v, y+sn*reach*u+c*wide*v, z+dip*u+roll*v];
          card([at(0,-1),at(1.15,-1),at(1.15,1),at(0,1)],tone,0);
        }
      }
      for (const a of [0,Math.PI/2]) {
        const c = Math.cos(a)*.22*r, sn = Math.sin(a)*.22*r;
        card([[x-c,y-sn,.8*t],[x-c,y-sn,1.02*t],[x+c,y+sn,1.02*t],[x+c,y+sn,.8*t]],tone,0);
      }
    } else {
      lathe(x,y,[[.13*r,0],[.07*r,.55*t]],5,TRUNK);
      const sprays = r > 60 ? 30 : r > 34 ? 18 : 13;
      for (let j = 0; j < sprays; j++) {
        const lift = (j+.5)/sprays, level = Math.sqrt(1-lift*lift), a = j*2.4+lot(j), half = (r > 60 ? .36 : .5)*r*(.8+.4*lot(j+50));
        const n = unit([level*Math.cos(a),level*Math.sin(a),.35+lift]), u = unit(n[2] > .99 ? [1,0,0] : [n[1],-n[0],0]);
        const v = [n[1]*u[2]-n[2]*u[1], n[2]*u[0]-n[0]*u[2], n[0]*u[1]-n[1]*u[0]];
        const middle = [x+.62*r*level*Math.cos(a), y+.62*r*level*Math.sin(a), t*(.52+.4*lift)];
        card([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,k]) => middle.map((c, axis) => c+half*(i*u[axis]+k*v[axis]))),tone,1);
      }
    }
  }
  // A peak. One with a cave keeps a face smooth, and a dark mouth is set against its foot.
  function crag(x, y, r, t, seed, cave) {
    const rings = [[r,0],[.84*r,.15*t],[.63*r,.36*t],[.42*r,.58*t],[.2*r,.82*t],[0,t]];
    lathe(x,y,rings,12,ROCK,9*chance(seed),t,(i, k) => cave && k < 3 && (i === 3 || i === 4) ? 1 : .7+.6*chance(seed*31+i*7+k*13));
    if (!cave) return;
    const rim = (i, k) => [x+(rings[k][0]+1.5)*Math.cos(i*Math.PI/6), y+(rings[k][0]+1.5)*Math.sin(i*Math.PI/6), rings[k][1]];
    const mouth = [rim(3,0),rim(4,0),rim(4,2),rim(3,2)];
    face(OPENING,mouth,lean(mouth),[28.002,28.998,28.998,28.002],[.002,.002,.998,.998]);
  }
  // A strip along a line between two offsets to its left, laid at height z.
  // The second number of each vertex runs across it between the two values
  // of `across`. A kerb closes its sides down to the ground.
  function ribbon(line, from, to, z, m, tone = 0, across = [-1,1], kerb) {
    const edges = line.map((p, i) => {
      const a = line[Math.max(i-1,0)], b = line[Math.min(i+1,line.length-1)], l = Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;
      return [from,to].map(off => [p[0]+(a[1]-b[1])/l*off, p[1]+(b[0]-a[0])/l*off]);
    });
    for (let i = 1; i < edges.length; i++) {
      const [a,b] = edges[i-1], [c,d] = edges[i];
      face(m,[[...a,z],[...b,z],[...d,z],[...c,z]],up,tone,[across[0],across[1],across[1],across[0]]);
      if (kerb) { side(a,c,0,z,m); side(b,d,0,z,m); }
    }
  }
  // A window, a door or a shop front set just proud of a wall from a to b,
  // its middle `along` the wall and its foot at z. Walls run with the
  // building on their left. The shader reads the kind and the paint in fours,
  // and where the point lies in the opening from what is left over.
  function opening(a, b, along, z, w, h, kind, paint = 0) {
    const l = Math.hypot(b[0]-a[0],b[1]-a[1]), ux = (b[0]-a[0])/l, uy = (b[1]-a[1])/l;
    const at = t => [a[0]+ux*t+uy*.5, a[1]+uy*t-ux*.5];
    const p = at(along-w/2), q = at(along+w/2), k = kind*4, c = paint*4;
    face(OPENING,[[...p,z],[...q,z],[...q,z+h],[...p,z+h]],[uy,-ux,0],[k+.002,k+.998,k+.998,k+.002],[c+.002,c+.002,c+.998,c+.998]);
  }
  // A length of wall standing on the plan, open wherever a door is drawn on it.
  function bar(a, b, w, z0, z1, doors) {
    const length = Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (!length) return;
    const ux = (b[0]-a[0])/length, uy = (b[1]-a[1])/length;
    const at = (t, side) => [a[0]+ux*t-uy*side*w/2, a[1]+uy*t+ux*side*w/2];
    const gaps = doors.map(([px,py,half]) => [(px-a[0])*ux+(py-a[1])*uy, Math.abs((px-a[0])*uy-(py-a[1])*ux), half])
      .filter(([t,off]) => off<4 && t>0 && t<length).map(([t,,half]) => [t-half,t+half]).sort((p,q) => p[0]-q[0]);
    let from = -w/2;
    for (const [to,next] of [...gaps,[length+w/2]]) {
      if (to > from) {
        const loop = [at(from,-1),at(to,-1),at(to,1),at(from,1)];
        ring(loop,z0,z1,PLAIN);
        face(CUT,loop.map(p => [...p,z1]),up);
      }
      from = Math.max(from,next);
    }
  }
  return { faces, face, lean, ring, drum, cone, fill, hip, bar, shed, lathe, tube, card, tree, crag, ribbon, opening,
    // Whatever is laid until the next call leans over by this much for each unit of height.
    tip(kx = 0, ky = 0) { slant = ([x,y,z]) => [x+kx*z, y+ky*z, z]; } };
}

export function castle() {
  const s = shapes(), [shell] = trace(outline), jetty = .3*storey;
  for (const loop of [shell,court]) {
    s.ring(loop,0,eaves,STONE);
    s.ring(loop,eaves,eaves+16,PARAPET);
  }
  s.fill([shell,court],eaves,PLAIN);
  s.fill([court],1,LAWN);
  // The oak doors, with x across the arch in the bay count.
  s.face(DOOR,[[692,739.5,0],[760,739.5,0],[760,739.5,92],[692,739.5,92]],[0,1,0],[-1,1,1,-1],34);
  for (const roof of roofs) s.hip(...roof);
  for (const [x,y,r,top,named] of sites) {
    s.drum(x,y,r,0,top);
    // The lower cap closes the shaft when a floor is laid open at this height.
    s.fill([circle(x,y,r)],top,PLAIN);
    s.ring(circle(x,y,r*1.08),top,top+jetty,PLAIN);
    s.fill([circle(x,y,r*1.08)],top+jetty,PLAIN);
    s.cone(x,y,r*1.2,top+jetty,named ? r*(3.4-r/60) : Math.min(r*(3.4-r/60),1.8*storey));
  }
  return s;
}

// One range of a building, set out in the frame `put` with its ridge along x.
// Floors are 30 high. Above the ground floor the walls may be of another
// stuff and oversail by `jetty`. Returns the foot of the wall that faces south.
function range(s, put, turn, { w, h, x = 0, y = 0, floors = 1, attic = 0, wall, upper = wall, jetty = 0,
  roof = 0, pitch = 1, hipped, age = 0, shop, door = 0, glazing = 0, trim = 0, lit = .4, seed = 0, dormers = 0, flues = [], bare }) {
  const tall = floors*30+attic, over = 4, out = floors > 1 ? jetty : 0, reach = h/2+out, top = floors > 1 ? upper : wall;
  const box = grow => [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j]) => put(x+i*(w/2+grow),y+j*(h/2+grow)));
  // The reader stands to the south, so that is where the door goes.
  const south = put(0,1)[1] > put(0,0)[1] ? 1 : -1, front = south > 0 ? 2 : 0;
  let count = 0;
  const lamp = paint => paint+(chance(seed+.37*count++) < lit ? 16 : 0);
  for (let f = 0; f < floors; f++) {
    const loop = box(f && jetty), z0 = f*30;
    s.ring(loop,z0,f === floors-1 ? tall : z0+30,f ? upper : wall,true);
    if (!bare) loop.forEach((a, i) => {
      const b = loop[(i+1)%4], length = Math.hypot(b[0]-a[0],b[1]-a[1]), bays = Math.max(+(i === front),Math.round(length/19));
      if (!f && i === front && shop !== undefined) return s.opening(a,b,length/2,0,Math.min(length-8,58),24,2,shop+16);
      const entry = !f && i === front ? Math.floor(bays*chance(seed+5)) : -1;
      for (let j = 0; j < bays; j++) {
        if (j === entry) s.opening(a,b,(j+.5)*length/bays,0,9,19,1,door);
        else s.opening(a,b,(j+.5)*length/bays,z0+9,7.5,11.5,glazing,lamp(trim));
      }
    });
  }
  // The roof meets the head of the wall and runs on over the eaves.
  const span = reach+over, length = w+2*(out+over), tiles = ROOF+.4*age;
  s.hip(...put(x-length/2,y-span),length,2*span,turn,tall-pitch*over,pitch*span,tiles,roof,hipped ? Math.min(span,length/3) : 0);
  if (!hipped) for (const i of [1,3]) {
    const loop = box(out), a = loop[i], b = loop[(i+1)%4];
    s.face(top,[[...a,tall],[...b,tall],[(a[0]+b[0])/2,(a[1]+b[1])/2,tall+pitch*reach]],[a[1]-b[1],b[0]-a[0],0],[0,2*reach,reach],2*reach);
    if (!bare && pitch*reach > 22) s.opening(a,b,reach,tall+3,6.5,9.5,glazing,lamp(trim));
  }
  // A dormer stands on the wall head and runs back into the slope.
  if (pitch*span > 24) for (let d = 0; d < dormers; d++) {
    const lx = x+(d+.5)*w/dormers-w/2;
    const P = (dx, back, z) => [...put(lx+dx*south,y+south*(reach-back)),tall+z];
    const outward = [put(0,south)[0]-put(0,0)[0],put(0,south)[1]-put(0,0)[1],0];
    s.face(top,[P(5,0,0),P(-5,0,0),P(-5,0,13),P(5,0,13)],outward,[0,10,10,0],10);
    s.face(top,[P(5,0,13),P(-5,0,13),P(0,0,18)],outward,[0,10,5],10);
    for (const sign of [-1,1]) {
      const cheek = [P(5*sign,0,0),P(5*sign,0,13),P(5*sign,13/pitch,13)];
      s.face(top,cheek,s.lean(cheek),[0,0,13/pitch],13/pitch);
      const slope = [P(6.5*sign,-1.5,11.5),P(0,-1.5,18),P(0,18/pitch,18),P(6.5*sign,11.5/pitch,11.5)];
      s.face(tiles,slope,s.lean(slope),roof);
    }
    s.opening(P(5,0,0),P(-5,0,0),5,tall+3,6,8.5,glazing,lamp(trim));
  }
  for (const [fx,fy,size = 8,m = BRICK] of flues) {
    const [cx,cy] = put(x+fx,y+fy), stack = oblong(cx,cy,size,size*.8,turn), high = tall+pitch*reach+9;
    s.ring(stack,0,high,m,true);
    s.fill([stack],high,m);
    s.tube([cx,cy,high],[cx,cy,high+5],size/4,POT,6);
  }
  const foot = box(0);
  return [foot[front],foot[(front+1)%4]];
}

// The school train on its rails: an engine, or a carriage behind it.
function rolling(s, put, turn, w, h, engine) {
  const foot = 4, box = (cx, length, width) => oblong(...put(cx,0),length,width,turn);
  const wheel = (lx, r, m = BLACK) => {
    for (const side of [-1,1]) s.tube([...put(lx,side*(h/2-9)),foot+r],[...put(lx,side*(h/2-6)),foot+r],r,m,10);
  };
  if (!engine) {
    const body = box(0,w-6,h-10);
    s.ring(box(0,w-8,h-14),foot+3,foot+8,BLACK,true);
    s.ring(body,foot+8,foot+31,SCARLET,true);
    s.hip(...box(0,w-4,h-8)[0],w-4,h-8,turn,foot+31,5,LEAD,0,0);
    body.forEach((a, i) => {
      const b = body[(i+1)%4];
      if (i%2) s.face(SCARLET,[[...a,foot+31],[...b,foot+31],[(a[0]+b[0])/2,(a[1]+b[1])/2,foot+36]],[a[1]-b[1],b[0]-a[0],0]);
      else s.opening(a,b,(w-6)/2,foot+17,w-22,10,5,7+16);
    });
    for (const lx of [-w/2+16,-w/2+28,w/2-28,w/2-16]) wheel(lx,5);
    return;
  }
  const plate = box(0,w-6,h-12), cab = box(w/2-20,30,h-8), axis = lx => [...put(lx,0),foot+23];
  s.ring(plate,foot+5,foot+10,BLACK,true);
  s.fill([plate],foot+10,BLACK);
  s.tube(axis(-w/2+14),axis(w/2-34),12.5,SCARLET,12);
  s.tube(axis(-w/2+4),axis(-w/2+14),13.2,BLACK,12);
  s.tube([...put(-w/2+10,0),foot+34],[...put(-w/2+10,0),foot+46],3.4,BLACK,8);
  s.tube([...put(-6,0),foot+34],[...put(-6,0),foot+40],4.5,GILT,8);
  s.ring(cab,foot+10,foot+42,SCARLET,true);
  s.fill([box(w/2-20,34,h-4)],foot+42,BLACK);
  for (const i of [0,2]) s.opening(cab[i],cab[(i+1)%4],15,foot+26,13,11,0,9);
  for (const lx of [-14,8,30]) wheel(lx,10,MAROON);
  for (const lx of [-42,-30]) wheel(lx,5);
}

// A powder-blue coach on four gilt wheels.
function coach(s, put, turn, w, h) {
  const box = (length, width) => oblong(...put(0,0),length,width,turn), body = box(w*.78,h*.7);
  s.ring(box(w*.7,h*.5),14,20,GILT,true);
  s.ring(body,20,52,SKY,true);
  s.ring(box(w*.78+2,h*.7+2),50,54,GILT,true);
  s.hip(...box(w*.78+6,h*.7+6)[0],w*.78+6,h*.7+6,turn,54,14,SKY,0,h*.35+3);
  body.forEach((a, i) => {
    const b = body[(i+1)%4], length = Math.hypot(b[0]-a[0],b[1]-a[1]), bays = i%2 ? 1 : 3;
    for (let j = 0; j < bays; j++) s.opening(a,b,(j+.5)*length/bays,26,10,18,+(j === 1),j === 1 ? 4 : 9+16);
  });
  for (const lx of [-1,1]) for (const side of [-1,1]) {
    s.tube([...put(lx*w*.3,side*h*.36),15],[...put(lx*w*.3,side*h*.42),15],15,GILT,12);
  }
}

// A round stone hut under a cone of thatch.
function hut(s, x, y, r, turn, seed) {
  const tall = r > 40 ? 36 : 26, loop = circle(x,y,r,8,turn*Math.PI/180);
  const middle = i => loop[i][1]+loop[(i+1)%8][1], entry = loop.reduce((best, _, i) => middle(i) > middle(best) ? i : best,0);
  s.ring(loop,0,tall,RUBBLE+.14,true);
  s.cone(x,y,0,tall-4,r*1.15,ROOF+.2,2,circle(x,y,r*1.13,8,turn*Math.PI/180));
  loop.forEach((a, i) => {
    const b = loop[(i+1)%8], length = Math.hypot(b[0]-a[0],b[1]-a[1]);
    if (i === entry) s.opening(a,b,length/2,0,11,21,1,0);
    else if (i%2) s.opening(a,b,length/2,10,8,11,0,chance(seed+i) < .5 ? 16 : 0);
  });
  const stack = oblong(x-r*.45,y-r*.3,9,8,turn);
  s.ring(stack,0,tall+r*.95,RUBBLE+.3,true);
  s.fill([stack],tall+r*.95,RUBBLE+.3);
}

// What sells behind each shop front: the paint of the front and the build of the house.
const shops = {
  honeydukes: { shop: 2, wall: RENDER+.24, floors: 2, roof: 1, pitch: 1, wing: 1, trim: 1 },
  zonkos: { shop: 6, wall: RUBBLE, upper: TIMBERED+.1, jetty: 3, floors: 3, roof: 0, pitch: 1.2 },
  'three-broomsticks': { shop: 0, wall: RUBBLE+.1, upper: TIMBERED, jetty: 4, floors: 2, attic: 6, roof: 0, pitch: 1.15, dormers: 3, wing: -1, chimneys: 2 },
  'madam-puddifoots': { shop: 5, wall: RENDER+.24, floors: 2, roof: 2, pitch: 1.1, hipped: true, trim: 1 },
  scrivenshafts: { shop: 4, wall: TIMBERED+.2, floors: 2, jetty: 3, roof: 1, pitch: 1.1 },
  gladrags: { shop: 7, wall: RENDER+.14, floors: 2, roof: 3, pitch: .9, trim: 1, dormers: 2 },
  'hogsmeade-post-office': { shop: 4, wall: RUBBLE+.04, floors: 2, roof: 3, pitch: .9, hipped: true, wing: 1, trim: 1 },
  'hogs-head': { wall: RUBBLE+.36, floors: 2, roof: 1, pitch: 1, age: 1, lit: .15, chimneys: 2 },
  'dervish-banges': { shop: 3, wall: RENDER+.04, upper: TIMBERED+.3, jetty: 3, floors: 2, roof: 0, pitch: 1.1 },
};

// A building of the survey, by its kind. One that has none is a village
// house: its number chooses among five ways of building, and a lean.
export function dwelling(s, x, y, w, h, turn, kind, i) {
  if (h > w) [w,h,turn] = [h,w,turn+90];
  const lot = n => chance(i*9.7+n*1.3+.2), put = frame(x,y,turn), seed = i*31;
  const build = (o, at = put, way = turn) => range(s,at,way,{ seed, ...o });
  const stack = (m = BRICK, size = 8) => [(lot(9) < .5 ? -1 : 1)*(w/2-8),lot(10) < .5 ? 0 : h/4,size,m];
  const doors = [0,2,3,4];
  if (kind === 'hut') return hut(s,x,y,h*.46,turn,i);
  if (kind === 'coach') return coach(s,put,turn,w,h);
  if (kind === 'pier') {
    const deck = oblong(x,y,w,h,turn);
    s.ring(deck,4,6,BOARD+.1,true);
    s.fill([deck],6,BOARD+.1);
    for (const [px,py] of deck) s.tube([px,py,0],[px,py,10],1.8,BOARD+.3,5);
  } else if (kind === 'boathouse') {
    const [a,b] = build({ w, h, attic: 8, wall: BOARD+.14, roof: 1, pitch: 1, age: .6, bare: true });
    s.opening(a,b,w/2,0,26,24,4);
  } else if (kind === 'stable') {
    const [a,b] = build({ w, h, attic: 6, wall: RUBBLE+.2, roof: 2, pitch: .95, hipped: true, age: .5, bare: true });
    for (let j = 0; j < 4; j++) s.opening(a,b,(j+.5)*w/4,0,18,21,4);
  } else if (kind === 'lodge') {
    build({ w, h, floors: 2, wall: RUBBLE+.08, roof: 3, pitch: 1, hipped: true, trim: 1, flues: [stack(RUBBLE+.08)] });
  } else if (kind === 'gate') {
    build({ w, h, floors: 2, attic: 26, wall: RUBBLE+.04, roof: 3, pitch: 1.5, hipped: true, door: 8 });
  } else if (kind === 'station') {
    const main = w > 200;
    const [a,b] = build({ w, h, floors: main ? 1 : 2, attic: main ? 16 : 0, wall: BRICK+.08, roof: 3, pitch: main ? .75 : .85, hipped: main,
      trim: 1, door: 2, lit: .7, flues: main ? [[-w/4,0],[w/4,0]] : [[0,h/4]] });
    if (!main) return;
    // A canopy over the platform, on iron posts.
    const l = Math.hypot(b[0]-a[0],b[1]-a[1]), out = [(b[1]-a[1])/l*26,(a[0]-b[0])/l*26];
    const edge = [a,b].map(p => [p[0]+out[0],p[1]+out[1]]), shelter = [[...a,40],[...b,40],[...edge[1],32],[...edge[0],32]];
    s.face(ROOF,shelter,s.lean(shelter),3);
    for (const [px,py] of paces(edge,42)) s.tube([px,py,0],[px,py,32],1.3,BLACK,5);
  } else if (kind === 'shack') {
    // The wing of the Shrieking Shack, boarded like the rest of it.
    s.tip(.13,.06);
    build({ w, h, floors: 2, attic: 6, wall: BOARD+.34, roof: 1, age: 1, pitch: 1.2, glazing: 3, lit: 0, door: 8 });
  } else if (kind === 'shrieking-shack') {
    // Tall, boarded up and leaning, with an outshut at one end.
    s.tip(.13,.06);
    build({ w: w*.74, x: w*.13, h, floors: 3, attic: 4, wall: BOARD+.34, roof: 1, age: 1, pitch: 1.25, glazing: 3, lit: 0, dormers: 2,
      door: 8, flues: [[-w*.2,0,9,RUBBLE+.3],[w*.2,h/4,8,RUBBLE+.3]] });
    build({ w: w*.3, x: -w*.35, h: h*.74, attic: 14, wall: BOARD+.34, roof: 1, age: 1, pitch: .9, glazing: 3, lit: 0, door: 8 });
  } else if (shops[kind]) {
    const { wing, chimneys = 1, ...o } = shops[kind];
    s.tip((lot(2)-.5)*.06,(lot(3)-.5)*.04);
    build({ w, h, door: 0, lit: .8, ...o, flues: [stack(),[-w/5,0]].slice(0,chimneys) });
    // A cross wing at one end, its gable to the street.
    if (wing) build({ ...o, w: h+10, h: h*.62, shop: undefined, dormers: 0, lit: .8 },frame(...put(wing*(w/2-h*.31),0),turn+90),turn+90);
  } else {
    const way = Math.floor(lot(1)*5), tint = .4*lot(5), common = { door: doors[Math.floor(lot(6)*4)], age: lot(8), seed };
    s.tip((lot(2)-.5)*.1,(lot(3)-.5)*.06);
    if (way === 0) build({ ...common, w, h, attic: 6+8*lot(4), wall: RUBBLE+tint, roof: 2, pitch: 1.05+.3*lot(7), hipped: lot(11) < .5, flues: [stack(RUBBLE+tint,9)] });
    else if (way === 1) build({ ...common, w, h, floors: 2, wall: RUBBLE+tint, upper: TIMBERED+tint, jetty: 3, roof: 0, pitch: .95+.3*lot(7), flues: [stack()] });
    else if (way === 2) build({ ...common, w, h, floors: 2, wall: RENDER+tint, roof: 1, pitch: .8+.25*lot(7), hipped: lot(11) < .3, trim: 1, flues: [stack()] });
    else if (way === 3) build({ ...common, w, h, attic: 10, wall: TIMBERED+tint, roof: 0, pitch: 1.2, dormers: 1+(w > 66), flues: [stack()] });
    // A tall narrow house with its gable to the street.
    else build({ ...common, w: h, h: w, floors: 2, attic: 8, wall: RENDER+.04, upper: TIMBERED+tint, jetty: 2.5, roof: lot(11) < .5 ? 0 : 1, pitch: .9, flues: [[0,w/2-7]] },
      frame(x,y,turn+90),turn+90);
  }
  s.tip();
}

// Posts and two rails along a line.
function railing(s, line) {
  const posts = paces(line,20);
  posts.forEach(([x,y], i) => {
    s.tube([x,y,0],[x,y,12],1.2,BOARD+.1,4);
    const next = posts[i+1];
    if (next) for (const z of [4.5,8.5]) s.face(BOARD+.1,[[x,y,z],[next[0],next[1],z],[next[0],next[1],z+1.8],[x,y,z+1.8]],[y-next[1],next[0]-x,0]);
  });
}

// The land itself and everything the survey draws on it: water, roads and
// rails, woods and peaks, the village, the pitch, the beds, the cave and the boats.
export function grounds() {
  const s = shapes(), k = 1/campus.scale, all = standing();
  const at = (x, y) => [(x-campus.x)*k,(y-campus.y)*k], lines = d => course(d).map(line => line.map(([x,y]) => at(x,y)));
  const each = (kind, draw) => all[kind].forEach(([x,y,...rest], i) => draw(...at(x,y),i,...rest));
  const [x0,y0,x1,y1] = sheet, [coast] = lines(shore), lake = coast.slice(0,-1);
  // A dry-stone wall along the terrace, and fences below it.
  for (const line of lines(bank)) s.ribbon(line,-3,3,9,RUBBLE+.2,0,[-1,1],true);
  for (const line of lines(fence)) railing(s,line);

  // Firs stand tall and narrow over the broad-leaved trees.
  each('pine',(x, y, i, turn, size) => s.tree(x,y,12.5*k*size,62*k*size,1,i));
  each('oak',(x, y, i, turn, size) => s.tree(x,y,17*k*size,39*k*size,0,i+.5));
  // The cave opens in the foot of the peak nearest to where the survey draws it.
  const far = ([x,y]) => Math.hypot(x-all.cave[0][0],y-all.cave[0][1]);
  const den = all.peak.reduce((best, peak, i) => far(peak) < far(all.peak[best]) ? i : best,0);
  each('peak',(x, y, i, turn, size) => s.crag(x,y+8*k*size,50*k*size,62*k*size,i+1,i === den));
  // Reeds and tussocks: a few blades from one root.
  each('reed',(x, y, i, turn, size) => {
    // None grow where the castle stands, or out in the lake beyond its shallows.
    if (x > 0 && x < 1440 && y > 0 && y < 900 || within(lake,x,y) && !lake.some(p => Math.hypot(p[0]-x,p[1]-y) < 45)) return;
    for (let j = 0; j < 4; j++) {
      const a = chance(i+j*.31)*7, high = (9+9*chance(i*3.1+j))*size*1.4, bx = x+(j-1.5)*3*size, by = y+(chance(i*1.7+j)-.5)*5;
      s.face(REED,[[bx-1.1,by,0],[bx+1.1,by,0],[bx+Math.cos(a)*high*.35,by+Math.sin(a)*high*.2,high]],[0,.6,.8]);
    }
  });

  let cars = 0;
  each('house',(x, y, i, turn, w, h, kind) => kind === 'train'
    ? rolling(s,frame(x,y,turn),turn,w*k,h*k,!cars++) : dwelling(s,x,y,w*k,h*k,turn,kind,i));
  // Wrought-iron gates between the two gate towers.
  const posts = all.house.filter(house => house[5] === 'gate').map(([x,y]) => at(x,y));
  if (posts.length === 2) s.opening(...posts,Math.hypot(posts[1][0]-posts[0][0],posts[1][1]-posts[0][1])/2,0,72,46,6);
  // A brick plinth and a ridge of glass.
  each('glass',(x, y, i, turn, w, h) => {
    const loop = oblong(x,y,w*k,h*k,turn);
    s.ring(loop,0,7,BRICK,true);
    s.ring(loop,7,30,GLASS);
    s.hip(...loop[0],w*k,h*k,turn,30,h*k*.42,GLASS,0,0);
    for (const j of [1,3]) {
      const a = loop[j], b = loop[(j+1)%4];
      s.face(GLASS,[[...a,30],[...b,30],[(a[0]+b[0])/2,(a[1]+b[1])/2,30+h*k*.42]],[a[1]-b[1],b[0]-a[0],0]);
    }
  });

  // The pitch: sand under the stands, mown turf, and its lines in white.
  each('pitch',(x, y, i, turn) => {
    const put = frame(x,y,turn), oval = (rx, ry, n = 48) => Array.from({ length: n }, (_, j) =>
      put(rx*k*Math.cos(j*2*Math.PI/n),ry*k*Math.sin(j*2*Math.PI/n)));
    const line = points => s.ribbon(points,-4,4,.9,PATCH,4);
    s.fill([oval(263,155)],.3,PATCH,2);
    s.fill([oval(198,103)],.6,PATCH,6);
    for (const loop of [oval(187,93),oval(41,41,24)]) line([...loop,loop[0]]);
    line([put(0,-92*k),put(0,92*k)]);
    for (const end of [-1,1]) line([[164,-27],[126,-27],[126,27],[164,27]].map(([lx,ly]) => put(end*lx*k,ly*k)));
  });
  // Each stand is a timber tower hung with the colours of one of the four houses, under a pennant.
  each('stand',(x, y, i, turn, w, h) => {
    const box = grow => oblong(x,y,w*k+grow,h*k+grow,turn), cloth = CLOTH+.04*(1+i%4);
    s.ring(box(-8),0,64,BOARD+.1,true);
    s.ring(box(0),58,150,cloth,true);
    s.hip(...box(10)[0],w*k+10,h*k+10,turn,150,46,cloth,0,h*k/2+5);
    s.tube([x,y,190],[x,y,228],1,GILT,4);
    s.face(cloth,[[x,y,228],[x+24,y+5,221],[x,y,214]],[0,1,0]);
  });
  each('hoop',(x, y, i, turn, high) => {
    const c = Math.cos(turn*Math.PI/180), sn = Math.sin(turn*Math.PI/180), top = high*k;
    s.tube([x,y,0],[x,y,top-13],2.4,GILT,6);
    // The ring faces down the length of the pitch.
    const rim = (j, r) => [x-sn*r*Math.cos(j*Math.PI/6), y+c*r*Math.cos(j*Math.PI/6), top+r*Math.sin(j*Math.PI/6)];
    for (let j = 0; j < 12; j++) s.face(GILT,[rim(j,10),rim(j+1,10),rim(j+1,14),rim(j,14)],[c,sn,0]);
  });

  // The kitchen garden: tilled earth, a fence, and pumpkins the size of a boulder.
  each('patch',(x, y, i, turn, w, h) => {
    const bed = oblong(x,y,w*k,h*k,turn);
    s.fill([bed],.3,PATCH,5);
    railing(s,[...bed,bed[0]]);
  });
  each('pumpkin',(x, y, i, turn, size) => {
    const r = size*k*.7;
    s.lathe(x,y,[[.5*r,0],[r,.4*r],[.85*r,.85*r],[0,r]],8,PUMPKIN);
    s.tube([x,y,.9*r],[x+.2*r,y,1.25*r],.09*r,REED,4);
  });
  each('paddock',(x, y, i, turn, w, h) => {
    const yard = oblong(x,y,w*k,h*k,turn), put = frame(x,y,turn);
    s.fill([yard],.3,PATCH,8);
    railing(s,[...yard,yard[0]]);
    railing(s,[put(-w*k/2,h*k/4),put(w*k/2,h*k/4)]);
  });
  // The pavilion by the forest: an eight-sided tent in stripes.
  each('arena',(x, y, i, turn, r) => {
    const round = grow => circle(x,y,r*k+grow,8,(turn+22.5)*Math.PI/180);
    s.ring(round(0),0,30,CLOTH+.24,true);
    s.cone(x,y,0,28,58,CLOTH+.24,0,round(5));
    s.tube([x,y,86],[x,y,100],1,GILT,4);
  });
  // The village bridge: a stone deck between two parapets.
  each('bridge',(x, y, i, turn, w, h) => {
    const deck = oblong(x,y,w*k,h*k,turn), put = frame(x,y,turn);
    s.ring(deck,0,2.4,RUBBLE+.1,true);
    s.fill([deck],2.4,PATCH,7);
    for (const edge of [-1,1]) {
      const parapet = oblong(...put(0,edge*(h*k/2-3)),w*k,6,turn);
      s.ring(parapet,2.4,11,RUBBLE+.1,true);
      s.fill([parapet],11,RUBBLE+.1);
    }
  });

  // The ship from Durmstrang: a dark hull drawn bow first with a raised stern, three masts and a square sail on each.
  each('ship',(x, y, i, turn) => {
    const put = ([lx,ly]) => frame(x,y,turn)(lx*k,ly*k), tar = BOARD+.38;
    const flank = [[0,-73],[17,-62],[27,-40],[30,-10],[28,25],[23,62]];
    const hull = [...flank,...flank.slice(1).reverse().map(([lx,ly]) => [-lx,ly])].map(put);
    const poop = [[-27,30],[27,30],[23,62],[-23,62]].map(put);
    s.ring(hull,0,26,tar,true);
    s.fill([hull],26,BOARD+.1);
    s.ring(poop,26,40,tar,true);
    s.fill([poop],40,BOARD+.1);
    s.tube([...put([0,-66]),27],[...put([0,-96]),44],1.8,tar,5);
    for (const [ly,high,yard] of [[-34,150,43],[3,190,52],[38,140,39]]) {
      const [mx,my] = put([0,ly]), a = put([-yard,ly]), b = put([yard,ly]);
      s.tube([mx,my,0],[mx,my,high],2.6,tar,6);
      s.tube([...a,high*.92],[...b,high*.92],1.3,tar,5);
      s.face(CLOTH+.2,[[...a,high*.4],[...b,high*.4],[...b,high*.92],[...a,high*.92]],[b[1]-a[1],a[0]-b[0],0]);
    }
  });
  // The rowing boats: an open hull with two thwarts, drawn bow first.
  each('boat',(x, y, i, turn) => {
    const put = ([lx,ly]) => frame(x,y,turn)(lx*k,ly*k), wood = BOARD+.24;
    const flank = [[0,-25],[6.9,-15.9],[10.8,-5.5],[11.4,6.1],[9,19]];
    const hull = [...flank,...flank.slice(1).reverse().map(([lx,ly]) => [-lx,ly])];
    const inner = hull.map(([lx,ly]) => [lx*.8,ly*.86-.4]);
    s.ring(hull.map(put),0,9,wood,true);
    s.ring(inner.map(put),3,9,wood,true);
    s.fill([inner.map(put)],3,wood);
    s.fill([hull.map(put),inner.map(put)],9,wood);
    for (const ly of [-4,5]) s.face(wood,[[-10,ly-1.5],[10,ly-1.5],[10,ly+1.5],[-10,ly+1.5]].map(p => [...put(p),7.5]),[0,0,1]);
  });
  // What lies flat is laid last, the highest first, so that each pixel is painted once.
  // The railway: ballast, sleepers and two rails, with the platform beside it.
  const [rails] = lines(track);
  s.ribbon(rails,-30,30,1.7,ROAD,3);
  for (const [x,y,turn] of paces(rails,22)) s.fill([oblong(x,y,7,50,turn)],2.5,SLEEPER);
  for (const side of [-1,1]) s.ribbon(rails,side*11-1.5,side*11+1.5,4,STEEL,0,[-1,1],true);
  each('platform',(x, y, i, turn, w, h) => {
    const slab = oblong(x,y,w*k,h*k,turn);
    s.ring(slab,0,6,RUBBLE+.1,true);
    s.fill([slab],6,PATCH,7);
  });
  // A road is a bed of gravel, or of cobbles in the village, on a verge worn to earth.
  // The beds share one height, so they run together where roads meet.
  all.road.forEach(([d,size,paved], i) => {
    for (const line of lines(d)) {
      s.ribbon(line,-size-8,size+8,1+.04*i,ROAD);
      s.ribbon(line,-size,size,1.5,ROAD,paved ? 2 : 1);
    }
  });
  // The lake, shelving from a shingle beach, and the two rivers between their banks.
  const inward = Math.sign(lake.reduce((sum, [x,y], i) => sum+x*lake[(i+1)%lake.length][1]-lake[(i+1)%lake.length][0]*y,0));
  s.fill([lake],.5,WATER);
  s.ribbon(coast,0,40*inward,.56,WATER,0,[-1,0]);
  s.ribbon(coast,-22*inward,7*inward,.8,PATCH,3);
  for (const line of lines(river)) {
    s.ribbon(line,-28,28,.45,WATER);
    s.ribbon(line,-40,-24,.8,PATCH,3);
    s.ribbon(line,24,40,.8,PATCH,3,[1,-1]);
  }
  for (const loop of lines(crops)) s.fill([loop],.25,PATCH,1);
  for (const loop of lines(lawns)) s.fill([loop],.2,PATCH);
  // The land lies a little under the foot of everything, so nothing shares its plane.
  s.face(LAND,[[x0,y0,-.6],[x1,y0,-.6],[x1,y1,-.6],[x0,y1,-.6]],[0,0,1]);
  return s;
}

// The castle as the films build it: ranges under slate between round towers,
// the broader the tower the taller, joined by stone bridges over paved
// courts. The covered bridge keeps to one floor.
export function film() {
  const s = shapes(), k = 1/campus.scale, all = standing(true);
  const at = (x, y) => [(x-campus.x)*k,(y-campus.y)*k];
  for (const [x,y,turn,w,h] of all.house) s.shed(...at(x,y),w*k,h*k,turn,(Math.min(w,h)<40 ? 1 : 3)*storey,STONE,SLATE);
  for (const [x,y,,r] of all.tower) {
    const top = (3+Math.round(r/15))*storey;
    s.drum(...at(x,y),r*k,0,top);
    s.cone(...at(x,y),r*k*1.15,top,r*k*2.2);
  }
  for (const [x,y,,tx,ty,wide] of all.span) {
    const a = at(x,y), b = at(tx,ty), turn = Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
    const length = Math.hypot(b[0]-a[0],b[1]-a[1]), put = frame((a[0]+b[0])/2,(a[1]+b[1])/2,turn);
    const deck = oblong(...put(0,0),length,wide*k,turn);
    s.ring(deck,0,26,RUBBLE+.1,true);
    s.fill([deck],26,PATCH,7);
    for (const edge of [-1,1]) {
      const parapet = oblong(...put(0,edge*(wide*k/2-3)),length,6,turn);
      s.ring(parapet,26,36,RUBBLE+.1,true);
      s.fill([parapet],36,RUBBLE+.1);
    }
  }
  // A paved court within a low wall, about a basin of water.
  for (const [x,y,,w,h] of all.court) {
    const [left,top] = at(x,y), yard = [[left,top],[left+w*k,top],[left+w*k,top+h*k],[left,top+h*k]];
    const basin = r => circle(left+w*k/2,top+h*k/2,r,16);
    s.fill([yard],.4,PATCH,7);
    s.ribbon([...yard,yard[0]],-5,5,16,RUBBLE+.1,0,[-1,1],true);
    s.ring(basin(44),0,9,RUBBLE+.1,true);
    s.fill([basin(44),basin(37)],9,RUBBLE+.1);
    s.fill([basin(37)],6,WATER);
  }
  // The standing stones. Their tone tells the shader to leave them bare of turf and snow.
  all.stone.forEach(([x,y], i) => s.lathe(...at(x,y),[[9,0],[8,26],[5,38],[0,41]],5,ROCK,100+i,41,(j, ring) => .8+.4*chance(i*7+j+ring*3)));
  return s;
}

// One floor laid open at height z. The first `hidden` vertices are drawn
// clear: they screen what lies beneath the plan, which the page draws under
// the model, and take the shadows that fall on it.
export function level({ z, walls, turrets, doors }) {
  const s = shapes(), top = z+sill;
  const outer = walls.filter(([,w]) => w>10).flatMap(([d]) => trace(d));
  // The screens lie just over the plan, clear of the turf laid around the castle.
  turrets.forEach(([x,y,r], i) => s.fill([circle(x,y,r+8)],z+1.6+i*.05,CATCH));
  // Above the eaves there is no floor between the towers, only the roofs below.
  if (z < 0) s.fill(outer,z,CATCH);
  else if (z <= eaves) s.fill(trace(outline),z+1.2,CATCH);
  const hidden = s.faces.length/9;
  if (z < 0) {
    s.ring(pit,z,0,EARTH);
    s.fill([pit,...outer],z,EARTH);
  }
  // A tower rising through the floor shows its masonry where the plan has no room.
  for (const [x,y,r,height] of sites) if (z > 0 && height > z) s.fill([circle(x,y,r)],z-1,CUT);
  for (const [d,w] of walls) for (const run of trace(d)) run.forEach((a, i) => {
    const b = run[i+1] ?? (run.closed && run[0]);
    if (b) s.bar(a,b,w,z,top,doors);
  });
  for (const [x,y,r] of turrets) {
    s.ring(circle(x,y,r+7),z,top,PLAIN);
    s.ring(circle(x,y,r-7),z,top,PLAIN);
    s.fill([circle(x,y,r+7),circle(x,y,r-7)],top,CUT);
  }
  return { faces: s.faces, hidden };
}

// The sun stands still, so one map of what it sees serves until the floor changes.
const SIZE = 2048, WIDE = 4096, GRAIN = 512;
// Plan units within a box to a shadow map: across, up and depth each run from 0 to 1.
const sunView = (xs, ys, zs) => {
  const L = unit(sun), R = unit([L[1],-L[0],0]);
  const U = [L[1]*R[2]-L[2]*R[1], L[2]*R[0]-L[0]*R[2], L[0]*R[1]-L[1]*R[0]];
  const corners = xs.flatMap(x => ys.flatMap(y => zs.map(z => [x,y,z])));
  const [[x0,x1],[y0,y1],[z0,z1]] = [R,U,L].map(axis => {
    const reach = corners.map(corner => dot(axis,corner));
    return [Math.min(...reach),Math.max(...reach)];
  });
  const w = x1-x0, h = y1-y0, d = z1-z0;
  return new Float32Array([R[0]/w,U[0]/h,-L[0]/d,0, R[1]/w,U[1]/h,-L[1]/d,0, R[2]/w,U[2]/h,-L[2]/d,0, -x0/w,-y0/h,z1/d,1]);
};
// The castle has a close map to itself. A coarser one takes in the whole
// sheet, margins and all, for the grounds and the long shadows of the towers.
const light = sunView([-150,1590],[-150,1050],[-170,1180]);
const wide = sunView([-3300,4950],[-1950,3900],[-10,1250]);
// The woods, for the leaf litter under them: middle and half spans in plan units.
const woods = standing().wood.map(([x,y,w,h]) =>
  `vec4(${[(x-campus.x)/campus.scale,(y-campus.y)/campus.scale,w/campus.scale,h/campus.scale].map(v => v.toFixed(1))})`);

// Nothing of the grounds hangs over the cutting, or shades it, when the cellars are laid open.
const overPit = (m, xy) => `sunk > .5 && ${m} > 8.5 && all(greaterThan(${xy},vec2(${pit[0]}))) && all(lessThan(${xy},vec2(${pit[2]})))`;
const inputs = `#version 300 es
layout(location=0) in vec3 point; layout(location=1) in vec3 normal; layout(location=2) in vec3 kind;`;
const caster = [`${inputs}
uniform mat4 light; out vec4 spot; out vec2 lie;
void main() { spot = vec4(point,kind.x); lie = kind.yz; gl_Position = vec4((light*vec4(point,1.)).xyz*2.-1.,1.); }`,
`#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform float cut, sunk; uniform sampler2DArray skin; in vec4 spot; in vec2 lie;
void main() {
  if (spot.z > cut+.01 || ${overPit('spot.w','spot.xy')}) discard;
  // A bough or a spray casts the shadow of its cut-out, not of its card.
  float broad = step(1.5,lie.x);
  if (spot.w > 15.5 && spot.w < 16.5 && textureLod(skin,vec3(lie.x-2.*broad,lie.y,${SKINS.indexOf('bough')}.+broad),2.).a < .3) discard;
}`];

const painter = [`${inputs}
uniform mat4 view;
out vec3 at, facing, stuff;
void main() { at = point; facing = normal; stuff = kind; gl_Position = view*vec4(point,1.); }`,
`#version 300 es
precision highp float;
precision highp sampler2DShadow;
precision highp sampler2DArray;
uniform vec3 eye;
uniform float cut, base, indoors, sunk;
uniform mat4 light, wide;
uniform sampler2DShadow shade, range;
uniform sampler2DArray skin;
in vec3 at, facing, stuff;
out vec4 colour;
const vec3 SUN = normalize(vec3(${sun}));
const float STOREY = ${storey}., EAVES = ${eaves}.;
${SKINS.map((name, i) => `const float ${name.toUpperCase()} = ${i}.;`).join(' ')}
const vec4 woods[${woods.length}] = vec4[${woods.length}](${woods});

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx)*.1031);
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float fbm(vec2 p) {
  float sum = 0., gain = .5;
  for (int i = 0; i < 4; i++) { sum += gain*noise(p); p = p*2.03+17.; gain *= .5; }
  return sum;
}
// Noise through space, from two sheets of the flat kind.
float cloud(vec3 p) {
  float z = floor(p.z), f = fract(p.z);
  f = f*f*(3.-2.*f);
  return mix(noise(p.xy+z*37.),noise(p.xy+z*37.+37.),f);
}
// How much of the sun reaches a point, softened over nine neighbours.
float shadow(sampler2DShadow map, vec3 q, float texel) {
  float sum = 0.;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++)
    sum += textureLod(map,vec3(q.xy+vec2(i,j)*texel,q.z-.0007),0.);
  return sum/9.;
}
bool within(vec3 q) { return all(greaterThan(q,vec3(0))) && all(lessThan(q,vec3(1))); }
float sunlight(vec3 p, vec3 n) {
  vec3 q = (light*vec4(p+n*2.5,1.)).xyz;
  if (within(q)) return shadow(shade,q,${(1.4/SIZE).toFixed(6)});
  q = (wide*vec4(p+n*5.,1.)).xyz;
  return within(q) ? shadow(range,q,${(1.4/WIDE).toFixed(6)}) : 1.;
}
// Coordinates on the face, and how far they and the point itself move from one pixel to the next.
// Every photograph is read with these given, so that no branch below has to
// be run for a pixel it does not paint only to find them out.
vec2 q, qx, qy;
vec3 ax, ay;
vec3 skinned(float layer, vec2 p, vec2 dx, vec2 dy) { return textureGrad(skin,vec3(p,layer),dx,dy).rgb; }
// A photograph on the face, or laid flat on the ground, one repeat to so many units.
vec3 faced(float layer, vec2 size) { return skinned(layer,q/size,qx/size,qy/size); }
vec3 laid(float layer, float size) { return skinned(layer,at.xy/size,ax.xy/size,ay.xy/size); }
// A rounded thing has no up or along: the photograph is laid on it from three sides.
vec3 wrapped(float layer, float size, vec3 n) {
  vec3 w = n*n, p = at/size, dx = ax/size, dy = ay/size;
  return skinned(layer,p.yz,dx.yz,dy.yz)*w.x+skinned(layer,p.xz,dx.xz,dy.xz)*w.y+skinned(layer,p.xy,dx.xy,dy.xy)*w.z;
}
// The open ground: meadow, shorter turf in drifts, and leaf litter under the woods.
vec3 turf() {
  vec2 p = at.xy;
  vec3 g = mix(laid(GRASS,90.),laid(LAWN,70.)*vec3(.82,.9,.7),.4*smoothstep(.3,.8,noise(p/420.)));
  g *= mix(.82,1.1,noise(p/110.+7.));
  float wood = 0., ragged = .3*noise(p/70.)-.15;
  for (int i = 0; i < ${woods.length}; i++) wood = max(wood,1.-smoothstep(.75,1.1,length((p-woods[i].xy)/woods[i].zw)+ragged));
  return mix(g,laid(LITTER,130.)*vec3(.75,.8,.62),.85*wood);
}
// Paint for doors, window frames and shop fronts.
vec3 dye(float hue) {
  return hue < .5 ? vec3(.22,.14,.09) : hue < 1.5 ? vec3(.88,.86,.8) : hue < 2.5 ? vec3(.16,.32,.25) :
    hue < 3.5 ? vec3(.52,.12,.1) : hue < 4.5 ? vec3(.16,.24,.4) : hue < 5.5 ? vec3(.82,.5,.58) :
    hue < 6.5 ? vec3(.85,.48,.12) : hue < 7.5 ? vec3(.36,.2,.44) : hue < 8.5 ? vec3(.1,.09,.09) : vec3(.8,.62,.24);
}

void main() {
  if (at.z > cut+.01) discard;
  float m = floor(stuff.x+.05), part = stuff.x-m, tint = clamp(part*2.5,0.,1.), index = floor(part*25.+.5);
  if (${overPit('m','at.xy')}) discard;
  vec3 flat_ = normalize(facing);
  if (m > 6.5 && m < 7.5) {
    float dark = (1.-sunlight(at,vec3(0,0,1)))*.36;
    colour = vec4(vec3(.05,.05,.13)*dark,dark);
    return;
  }
  // The model thins out towards the margin of the sheet, where the drawn map shows through.
  float edge = 1.;
  if (m > 8.5) {
    vec2 rim = min(at.xy-vec2(${sheet.slice(0,2)}),vec2(${sheet.slice(2)})-at.xy);
    float margin = min(rim.x,rim.y);
    if (margin < 500.) edge = smoothstep(0.,1.,(margin-120.+240.*(fbm(at.xy/160.)-.5))/260.);
    if (edge < .004) discard;
  }
  // Coordinates on the face: u runs level, v runs up the wall or the slope.
  bool level = abs(flat_.z) > .999;
  vec3 along = level ? vec3(1,0,0) : normalize(vec3(-flat_.y,flat_.x,0));
  vec3 rise = level ? vec3(0,1,0) : normalize(cross(along,flat_))*sign(cross(along,flat_).z+1e-6);
  float u = dot(at.xy,along.xy), v = level ? at.y : at.z/max(.2,sqrt(1.-flat_.z*flat_.z));
  float grain = max(fwidth(u),fwidth(v)), soft = grain*.7+.01;
  q = vec2(u,v); qx = dFdx(q); qy = dFdy(q); ax = dFdx(at); ay = dFdy(at);
  // The same for the two numbers a face carries.
  vec2 sx = dFdx(stuff.yz), sy = dFdy(stuff.yz);
  // Crags are closed and rounded: their normals already point out.
  vec3 face = m > 16.5 && m < 17.5 || dot(flat_,eye) > 0. ? flat_ : -flat_;
  vec3 n = face, c, glow = vec3(0);
  float gloss = 0., occlusion = 1., height = at.z-base;

  if (m < 1.5 || m > 5.5 && m < 8.5) {
    if (m > 7.5 && at.z > EAVES+8. && fract(u/26.) > .56) discard;
    c = faced(ASHLAR,vec2(112,96))*vec3(.95,.93,.89);
    c *= mix(.78,1.06,fbm(q/110.));
    if (!level) {
      c *= .9+.1*noise(vec2(u/6.,v/170.));
      // Moss gathers at the foot of the outer walls. Rooms are limewashed.
      float damp = smoothstep(60.,0.,height)*smoothstep(.3,.65,fbm(q/37.+9.))*(1.-indoors);
      c = mix(c,vec3(.38,.42,.28),damp*.5);
      c = mix(c,vec3(.9,.86,.76),.55*indoors);
      occlusion = mix(.5,1.,smoothstep(0.,mix(46.,30.,indoors),height));
    }
    if (m < .5) {
      // A plinth, a string course at every floor and the shadow beneath it.
      float line = abs(fract(at.z/STOREY+.5)-.5)*STOREY, under = step(.5,fract(at.z/STOREY));
      c *= 1.-.2*step(height,13.);
      c = mix(c,vec3(.85,.79,.67),(1.-smoothstep(1.6,2.4+grain,line))*step(13.,height));
      c *= 1.-.26*under*(1.-smoothstep(2.4,7.,line));
      if (stuff.z > 0.) {
        // A lancet set back in a dressed surround, with a sill.
        float x = (fract(stuff.y)-.5)*stuff.z, y = (fract(at.z/STOREY)-.5)*STOREY;
        float arch = 6.*(1.-pow(clamp((y-8.)/11.,0.,1.),1.7)), jamb = 8.8*(1.-pow(clamp((y-8.)/13.6,0.,1.),1.7));
        float pane = (1.-smoothstep(-soft,soft,abs(x)-arch))*smoothstep(-14.-soft,-14.+soft,y);
        float frame = max((1.-smoothstep(-soft,soft,abs(x)-jamb))*smoothstep(-14.-soft,-14.+soft,y),
          (1.-smoothstep(-soft,soft,abs(x)-10.5))*(1.-smoothstep(-soft,soft,abs(y+15.8)-1.8)));
        c *= 1.-.28*(1.-smoothstep(-soft,soft,abs(x)-10.5))*(1.-smoothstep(0.,4.5,-17.6-y))*step(y,-17.6);
        c = mix(c,vec3(.86,.81,.7)*(.94+.12*noise(q)),frame);
        // The reveal shades the glass along the top and on the side towards the sun.
        float side = dot(SUN.xy,along.xy) > 0. ? arch-x : arch+x;
        float recess = smoothstep(0.,3.2,side)*smoothstep(0.,3.4,arch-abs(x)+max(0.,8.-y)*9.);
        float lead = min(1.,step(.4,abs(fract((x+y)/3.4)-.5))+step(.4,abs(fract((x-y)/3.4)-.5)))*clamp(1.5-grain*2.,0.,1.);
        vec3 glass = mix(vec3(.04,.055,.08),vec3(.36,.48,.64),.1+.55*pow(1.-max(dot(face,eye),0.),2.));
        glass *= (1.-.55*lead)*(.3+.7*recess);
        float lamp = step(.87,hash(floor(vec2(stuff.y,at.z/STOREY))));
        glass = mix(glass,c*.9,(1.-smoothstep(.5,.9+soft,abs(x)))*step(grain,1.2));
        c = mix(c,glass,pane);
        glow = pane*lamp*vec3(1.,.66,.3)*(.9-.5*lead)*(.45+.55*recess);
        gloss = pane*.5;
        occlusion = mix(occlusion,1.,pane);
      }
    }
    if (m > 5.5 && m < 6.5) {
      // Oak planks under a pointed arch, strapped with iron.
      float x = stuff.y*stuff.z, y = at.z;
      float arch = 21.*(1.-pow(clamp((y-46.)/30.,0.,1.),1.7)), jamb = 28.*(1.-pow(clamp((y-46.)/39.,0.,1.),1.7));
      float leaf = 1.-smoothstep(-soft,soft,abs(x)-arch), frame = 1.-smoothstep(-soft,soft,abs(x)-jamb);
      vec3 oak = skinned(PLANKS,vec2(x/26.,y/60.),vec2(sx.x*stuff.z/26.,ax.z/60.),vec2(sy.x*stuff.z/26.,ay.z/60.))*vec3(1.05,.8,.6);
      oak = mix(oak,vec3(.07,.07,.08),step(abs(fract(y/26.-.2)-.5),.045));
      oak *= (1.-.7*step(abs(x),.5))*(.45+.55*smoothstep(0.,6.,arch-abs(x)+max(0.,46.-y)*9.));
      c = mix(c,vec3(.86,.81,.7)*(.94+.12*noise(q)),frame);
      c = mix(c,oak,leaf);
    }
  } else if (m < 2.5) {
    // Slate, with lichen where the damp lingers.
    c = faced(SLATE,vec2(84,96));
    c = mix(c,vec3(.44,.47,.36),.2*smoothstep(.55,.75,fbm(q/46.)));
    c *= mix(.8,1.08,fbm(q/120.+3.));
    gloss = .22;
  } else if (m < 3.5) {
    c = vec3(.19,.13,.09)*(.8+.4*noise(at.xy*.9));
  } else if (m < 4.5) {
    // Bedrock on the sides of the cutting, packed earth on its floor.
    c = level ? laid(GRAVEL,150.)*vec3(.95,.9,.85) : faced(ROCK,vec2(150))*vec3(1.1,1.,.86);
    if (!level) occlusion = mix(.55,1.,smoothstep(0.,60.,height));
  } else if (m < 5.5) {
    c = laid(LAWN,70.)*vec3(.9,.98,.8);
  } else if (m < 13.5) {
    if (m < 9.5) {
      // Limewash between oak posts, with a rail at every floor and a brace in each end bay.
      float d = stuff.y, bays = max(1.,floor(stuff.z/15.+.5)), span = stuff.z/bays, y = mod(at.z,30.);
      float post = min(min(d,stuff.z-d),abs(fract(d/span+.5)-.5)*span+.3);
      float rail = min(min(y,30.-y),abs(y-16.)+.4);
      float brace = d < span || d > stuff.z-span ? abs(min(d,stuff.z-d)/span-y/30.)*span*30./length(vec2(span,30.))+.4 : 9.;
      float beam = 1.-smoothstep(1.5-soft,1.5+soft,min(min(post,rail),brace));
      c = mix(vec3(.9,.86,.76),faced(PLASTER,vec2(64)),.55)*mix(vec3(1.04,1.02,.96),vec3(1.,.86,.64),tint);
      c = mix(c,skinned(PLANKS,vec2(d+at.z,d-at.z)/50.,vec2(sx.x+ax.z,sx.x-ax.z)/50.,vec2(sy.x+ay.z,sy.x-ay.z)/50.)*vec3(.66,.52,.43),beam*clamp(2.-grain*.5,0.,1.));
    } else if (m < 10.5) c = faced(RUBBLE,vec2(72))*mix(vec3(1.06,1.03,.98),vec3(.72,.7,.68),tint);
    else if (m < 11.5) c = faced(BRICK,vec2(48))*mix(vec3(1.),vec3(.8,.75,.7),tint);
    // Boards set upright, or darker ones lapped along the wall.
    else if (m < 12.5) c = tint > .5 ? skinned(PLANKS,q.yx/vec2(30,90),qx.yx/vec2(30,90),qy.yx/vec2(30,90))*mix(vec3(1.6,1.35,1.1),vec3(.85,.76,.7),tint*2.-1.)
      : faced(PLANKS,vec2(34,80))*mix(vec3(1.9,1.65,1.4),vec3(1.2,1.05,.9),tint*2.);
    // Render in white, cream, rose or sage.
    else c = mix(vec3(.9,.86,.76),faced(PLASTER,vec2(80)),.55)*(tint < .25 ? vec3(1.02,1.,.95) : tint < .5 ? vec3(1.,.9,.7) : tint < .75 ? vec3(.98,.8,.76) : vec3(.84,.9,.82));
    c *= mix(.86,1.06,fbm(q/40.+tint*20.));
    if (!level) {
      c = mix(c,c*vec3(.62,.7,.5),.6*smoothstep(9.,0.,at.z)*smoothstep(.3,.7,fbm(q/14.)));
      occlusion = mix(.6,1.,smoothstep(0.,14.,at.z));
    }
  } else if (m < 14.5) {
    // Clay tiles, stone slates, thatch or blue slate, mossier with age.
    c = stuff.y < .5 ? faced(TILES,vec2(40)) : stuff.y < 1.5 ? faced(SHINGLE,vec2(56))*vec3(.92,.9,.86) :
      stuff.y < 2.5 ? faced(THATCH,vec2(50,60))*vec3(1.5,1.3,.95) : faced(SLATE,vec2(52));
    c *= mix(.82,1.1,fbm(q/40.+tint*30.));
    c = mix(c,vec3(.36,.42,.2)*(.7+.6*noise(q/3.)),.5*tint*smoothstep(.45,.7,fbm(q/17.+tint*9.)));
    gloss = stuff.y > 2.5 ? .2 : 0.;
  } else if (m < 15.5) {
    // An opening in a wall. x runs across it and y up it, each from 0 to 1.
    float style = floor(stuff.y/4.), x = stuff.y-style*4., code = floor(stuff.z/4.), y = stuff.z-code*4.;
    float lamp = step(16.,code), hue = code-16.*lamp, fx = min(x,1.-x), fy = min(y,1.-y);
    vec3 paint = dye(hue), warm = vec3(1.,.68,.3);
    vec3 pane = mix(vec3(.05,.07,.1),vec3(.34,.44,.56),.12+.5*pow(1.-max(dot(face,eye),0.),2.));
    vec3 boards = paint*(.55+1.6*dot(skinned(PLANKS,vec2(x*.3,y*.5),sx*vec2(.3,.5),sy*vec2(.3,.5)),vec3(.33)));
    float glass = 0.;
    if (style < .5) {
      // A casement: a frame, a mullion and two transoms over a stone sill.
      glass = step(.12,fx)*step(.09,fy)*step(.035,min(abs(x-.5),min(abs(y-.36),abs(y-.66))));
      c = mix(paint,vec3(.7,.66,.58),step(y,.07));
    } else if (style < 1.5) {
      // A boarded door in its frame, with a brass handle.
      c = mix(boards,vec3(.25,.18,.12),1.-step(.11,fx)*step(y,.9));
      c = mix(c,vec3(.75,.6,.25),step(length(vec2(x-.78,(y-.47)*2.)),.05));
    } else if (style < 2.5) {
      // A shop front: a fascia with gilt lettering, pilasters, a stall riser and a glazed door between two windows.
      float door = step(abs(x-.5),.1)*step(y,.76);
      glass = step(.05,fx)*step(.17,y)*step(y,.72)*(1.-step(abs(x-.5),.13))*step(.07,abs(fract(x*7.)-.5))*step(.012,abs(y-.52));
      glass = max(glass,step(abs(x-.5),.07)*step(.38,y)*step(y,.7));
      c = paint*(.85+.3*noise(vec2(x*40.,y*3.)));
      c = mix(c,paint*.62,door);
      c = mix(c,paint*1.3+.06,step(abs(y-.78),.015));
      c = mix(c,vec3(.83,.66,.28),step(abs(y-.89),.045)*step(.16,fx)*step(.45,noise(vec2(x*46.,7.)))*step(grain,1.4));
    } else if (style < 3.5) {
      // A window nailed up with boards.
      c = mix(vec3(.03,.04,.05),skinned(PLANKS,vec2(y*.4,x*.3),sx.yx*vec2(.4,.3),sy.yx*vec2(.4,.3))*1.3,step(abs(fract(y*3.+x*.5)-.5),.33));
    } else if (style < 4.5) {
      // Double doors under an arch, strapped with iron.
      if (y > .6+.4*sqrt(max(0.,1.-4.*(x-.5)*(x-.5)))) discard;
      c = boards*(1.-.7*step(abs(x-.5),.012));
      c = mix(c,vec3(.07,.07,.08),step(abs(fract(y*2.5+.2)-.5),.04));
    } else if (style < 5.5) {
      // The windows of a railway carriage in a row: hue counts them.
      float w = fract(x*hue);
      glass = step(.12,min(w,1.-w))*step(.1,fy);
      c = vec3(.86,.8,.62);
    } else if (style < 6.5) {
      // A wrought-iron gate: upright bars between rails, rising to the middle.
      if (y > .72+.28*sin(x*3.1416) || step(abs(fract(x*18.)-.5),.13)+step(abs(y-.1),.025)+step(abs(y-.66),.025) < .5) discard;
      c = vec3(.07,.07,.08);
      gloss = .4;
    } else {
      // The mouth of a cave, darker the further in.
      if (y > .25+.75*sqrt(max(0.,1.-4.*(x-.5)*(x-.5)))) discard;
      c = vec3(.035,.03,.028)*(1.+y);
    }
    c = mix(c,pane,glass);
    glow = glass*lamp*warm*(.45+.4*y);
    gloss = max(gloss,glass*.5);
  } else if (m < 16.5) {
    // A fir bough or a spray of leaves, cut out of its photograph. Along a bough the
    // first number runs from the bole to the tip. Every tree has a green of its own,
    // darker towards the bole, and a few broad-leaved trees have turned early.
    float broad = step(1.5,stuff.y);
    vec2 p = vec2(stuff.y-2.*broad,stuff.z);
    vec4 leaf = textureGrad(skin,vec3(p,mix(BOUGH,SPRAY,broad)),sx,sy);
    // Far off a bough thins to a haze of needles. Less of it is then asked to be solid, so the tree keeps its body.
    if (leaf.a < mix(.5,.16,clamp(max(length(sx),length(sy))*60.,0.,1.))) discard;
    c = leaf.rgb*mix(mix(vec3(.62,.78,.8),vec3(.95,1.05,.9),tint),mix(vec3(.78,.9,1.1),vec3(1.15,1.15,1.3),tint),broad);
    c = mix(c,vec3(.66,.42,.17)*(.4+1.6*leaf.g),broad*step(.95,tint)*.75);
    occlusion = mix(.4,1.,broad > .5 ? smoothstep(-.2,.9,abs(flat_.z)) : smoothstep(0.,.8,p.x));
    n = normalize(face+vec3(0,0,.8));
  } else if (m < 17.5) {
    // Rock, with turf on the lower slopes and snow lying where it is high and not too steep.
    float high = at.z/stuff.z, rough = fbm(at.xy/31.+stuff.y), wild = step(stuff.y,50.);
    c = wrapped(ROCK,170.,flat_)*(.78+.44*cloud(at/9.));
    c = mix(c,turf()*.9,wild*smoothstep(.34,.08,high+rough*.22));
    float snow = wild*smoothstep(.5,.6,high+rough*.34-.3*(1.-n.z));
    c = mix(c,vec3(.93,.95,.98),snow);
    n = normalize(n+(vec3(cloud(at/7.),cloud(at.yzx/7.),.5)-.5)*(1.1-.8*snow));
    occlusion = mix(.6,1.,smoothstep(0.,.3,high));
  } else if (m < 18.5) {
    c = skinned(BARK,vec2(atan(flat_.y,flat_.x)*.5,at.z/44.),vec2(length(ax.xy)*.03,ax.z/44.),vec2(length(ay.xy)*.03,ay.z/44.))*vec3(.9,.8,.7);
  } else if (m < 19.5) {
    // Panes in white glazing bars, with the green of the beds showing through.
    float bars = min(1.,step(.44,abs(fract(u/14.)-.5))+step(.44,abs(fract(v/14.)-.5)))*clamp(1.5-grain*.5,0.,1.);
    c = mix(vec3(.5,.6,.55),vec3(.3,.5,.26),smoothstep(.35,.7,fbm(at.xy/9.)));
    c = mix(c,vec3(.62,.74,.86),.22+.5*pow(1.-max(dot(face,eye),0.),2.));
    c = mix(c,vec3(.92,.93,.9),bars);
    gloss = .7*(1.-bars);
  } else if (m < 20.5) {
    // A verge worn to earth beside the road, then gravel, cobbles, or the ballast of the railway.
    c = stuff.y < .5 ? mix(laid(GRAVEL,90.)*vec3(.7,.63,.52),turf(),smoothstep(.45,.95,abs(stuff.z)+.5*(noise(at.xy/11.)-.5))) :
      stuff.y < 1.5 ? laid(GRAVEL,70.)*vec3(1.02,.98,.9)*(.9+.2*fbm(at.xy/30.)) :
      stuff.y < 2.5 ? laid(COBBLE,44.)*vec3(1.,.96,.88) : laid(PEBBLE,60.)*vec3(.7,.66,.62);
  } else if (m < 21.5) {
    c = turf();
  } else if (m < 22.5) {
    // Dark water that shows the pebbles where it shelves, the sky where it is seen aslant and the sun on its ripples.
    float depth = 1.-abs(stuff.z);
    vec2 p = at.xy+18.*vec2(noise(at.xy/60.),noise(at.xy/60.+31.));
    n = normalize(vec3(noise(p/7.)-noise(p/7.+vec2(1.3,0)),noise(p/7.)-noise(p/7.+vec2(0,1.3)),2.));
    c = mix(laid(PEBBLE,64.)*vec3(.7,.85,.8),mix(vec3(.13,.3,.33),vec3(.05,.14,.19),depth),smoothstep(0.,.55,depth));
    c = mix(c,vec3(.62,.74,.86),.18+.7*pow(1.-max(dot(n,eye),0.),3.));
    gloss = 1.;
  } else if (m < 23.5) {
    // Ground that is tended: mown lawn, a crop in rows, sand, a shingle beach,
    // a painted line, tilled earth, the turf of the pitch, paving and trodden earth.
    vec2 p = at.xy;
    float row = dot(p,vec2(.454,.891));
    c = stuff.y < .5 ? laid(LAWN,70.)*vec3(.9,.98,.8)*(.97+.05*step(.5,fract(row/44.))) :
      stuff.y < 1.5 ? mix(laid(SOIL,80.)*1.3,laid(LAWN,40.)*vec3(1.15,1.05,.6),smoothstep(.2,.6,abs(fract(row/9.)-.5)*2.)) :
      stuff.y < 2.5 ? laid(GRAVEL,90.)*vec3(1.08,1.04,.95) :
      stuff.y < 3.5 ? mix(turf(),laid(PEBBLE,64.),smoothstep(-.6,.1,stuff.z+.6*(noise(p/13.)-.5))) :
      stuff.y < 4.5 ? vec3(.93,.93,.88) :
      stuff.y < 5.5 ? laid(SOIL,80.)*vec3(1.35,1.25,1.1)*(.85+.3*step(.5,fract(row/12.))) :
      stuff.y < 6.5 ? laid(LAWN,70.)*(.95+.08*step(.5,fract(row/50.))) :
      stuff.y < 7.5 ? laid(COBBLE,50.) : laid(SOIL,80.)*vec3(1.5,1.42,1.28);
  } else if (m < 24.5) {
    // Cloth: the chequers of the four houses, sailcloth sewn in panels, and the stripes of the pavilion.
    vec3 field = index < 1.5 ? vec3(.55,.09,.08) : index < 2.5 ? vec3(.1,.33,.18) : index < 3.5 ? vec3(.1,.2,.45) : vec3(.85,.66,.13);
    vec3 trim = index < 1.5 ? vec3(.83,.62,.2) : index < 2.5 ? vec3(.72,.74,.76) : index < 3.5 ? vec3(.6,.42,.2) : vec3(.1,.1,.1);
    c = index < 4.5 ? mix(field,trim,mod(floor(u/22.)+floor(at.z/22.),2.)) :
      index < 5.5 ? vec3(.5,.2,.15)*(.75+.25*smoothstep(0.,1.5,abs(fract(u/22.)-.5)*22.)) :
      mix(vec3(.55,.1,.08),vec3(.85,.66,.2),step(.8,fract(u/15.)));
    c *= (.84+.16*sin(u*.9+at.z*.1))*(.85+.3*noise(q*.3));
  } else {
    // Paint and metal: scarlet, black, gilt, sky blue, steel, pumpkin, terracotta, lead, maroon, cream, reed and tarred timber.
    c = index < .5 ? vec3(.62,.07,.07) : index < 1.5 ? vec3(.07,.07,.08) : index < 2.5 ? vec3(.83,.62,.2) :
      index < 3.5 ? vec3(.6,.74,.88) : index < 4.5 ? vec3(.5,.52,.55) : index < 5.5 ? vec3(.88,.48,.12)*(.8+.2*abs(sin(atan(flat_.y,flat_.x)*6.))) :
      index < 6.5 ? vec3(.7,.4,.28) : index < 7.5 ? vec3(.3,.31,.33) : index < 8.5 ? vec3(.4,.06,.06) :
      index < 9.5 ? vec3(.9,.85,.7) : index < 10.5 ? vec3(.5,.56,.26) : vec3(.2,.15,.11);
    gloss = index < 4.5 ? .5 : 0.;
  }

  float sunny = max(dot(n,SUN),0.)*sunlight(at,face);
  vec3 sky = mix(vec3(.3,.25,.2),vec3(.5,.62,.8),n.z*.5+.5)*occlusion;
  vec3 lit = pow(c,vec3(2.2))*(vec3(1.55,1.4,1.14)*sunny+sky*.8);
  lit += gloss*sunny*pow(max(dot(n,normalize(SUN+eye)),0.),40.)*vec3(1.,.95,.85);
  // What lies flat stops a shade short of solid, so the page can tell it from what stands.
  float solid = (m > 19.5 && m < 23.5 ? .98 : 1.)*edge;
  colour = vec4(pow(lit+glow,vec3(.4545))*solid,solid);
}`];

// Resolves to null where there is no WebGL 2 or a photograph is missing: the page then only tips the map.
// shortcut: a lost WebGL context is not restored, reload the page if the model disappears.
export async function createModel(canvas) {
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true });
  if (!gl) return null;
  const build = ([vertex, fragment]) => {
    const program = gl.createProgram();
    for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    const at = {};
    return { program, set: name => at[name] ??= gl.getUniformLocation(program,name) };
  };
  const cast = build(caster), paint = build(painter);
  if (!gl.getProgramParameter(paint.program,gl.LINK_STATUS) || !gl.getProgramParameter(cast.program,gl.LINK_STATUS)) return null;
  const load = list => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(list),gl.STATIC_DRAW);
    return { buffer, count: list.length/9 };
  };
  const send = ({ buffer }, first, count) => {
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for (let i = 0; i < 3; i++) gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12);
    gl.drawArrays(gl.TRIANGLES,first,count);
  };
  for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
  const body = load(castle().faces), scene = load(grounds().faces), stage = load(film().faces);

  // A depth map for the sun to look into, left bound to its own texture unit.
  const sundial = (slot, size, matrix) => {
    const frame = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE0+slot);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,size,size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
    for (const [name,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],
      [gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D,name,value);
    gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,gl.getParameter(gl.TEXTURE_BINDING_2D),0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    return { frame, size, matrix };
  };
  const maps = [sundial(0,SIZE,light),sundial(1,Math.min(WIDE,gl.getParameter(gl.MAX_TEXTURE_SIZE)),wide)];

  // The photographs go one to a layer of a third texture, which repeats and is smoothed with distance.
  const skins = await Promise.all(SKINS.map(name => {
    const image = new Image();
    image.src = new URL(`../assets/textures/${name}.webp`,import.meta.url);
    return image.decode().then(() => image);
  })).catch(() => null);
  if (!skins) return null;
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY,gl.createTexture());
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.log2(GRAIN)+1,gl.RGBA8,GRAIN,GRAIN,skins.length);
  skins.forEach((image, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,GRAIN,GRAIN,1,gl.RGBA,gl.UNSIGNED_BYTE,image));
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  // Ground seen aslant stays sharp where the card can afford it.
  const keen = gl.getExtension('EXT_texture_filter_anisotropic');
  if (keen) gl.texParameterf(gl.TEXTURE_2D_ARRAY,keen.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(keen.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));

  let floor, shaded = 0, ratio = 1;
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  // Each face that wins a pixel leaves its own solidity there.
  gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ZERO);
  gl.clearColor(0,0,0,0);

  // What the sun sees of the castle below the cut, of the floor laid open and of the grounds.
  function cast_(cut) {
    gl.useProgram(cast.program);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(2,2);
    const z = cut ? cut.z : 1e9;
    gl.uniform1f(cast.set('sunk'),z < 0 ? 1 : 0);
    gl.uniform1i(cast.set('skin'),2);
    for (const { frame, size, matrix } of maps) {
      gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
      gl.viewport(0,0,size,size);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(cast.set('light'),false,matrix);
      gl.uniform1f(cast.set('cut'),z);
      if (z > 0 && cut !== null) send(body,0,body.count);
      gl.uniform1f(cast.set('cut'),1e9);
      if (cut) send(floor,floor.hidden,floor.count-floor.hidden);
      if (cut === null) send(stage,0,stage.count);
      send(scene,0,scene.count);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }

  return {
    // matrix takes plan units to pixels of the canvas box, as the page's own
    // 3D transform does. cut is the floor laid open, or null for the castle of the films.
    draw(matrix, width, height, reach, cut) {
      ratio = Math.min(devicePixelRatio,2);
      if (canvas.width !== Math.round(width*ratio) || canvas.height !== Math.round(height*ratio)) {
        canvas.width = Math.round(width*ratio);
        canvas.height = Math.round(height*ratio);
      }
      if (cut && floor?.id !== cut.id) {
        gl.deleteBuffer(floor?.buffer);
        const { faces, hidden } = level(cut);
        floor = { ...load(faces), hidden, id: cut.id };
      }
      if (shaded !== (cut ? cut.id : cut)) {
        shaded = cut ? cut.id : cut;
        cast_(cut);
      }
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // Pixels to clip space. Depth runs from six tenths of the way to the eye.
      const view = new DOMMatrix([2/width,0,0,0, 0,-2/height,0,0, 0,0,-.8/reach,0, -1,1,.2,1]).multiply(matrix);
      const look = Math.hypot(matrix.m13,matrix.m23,matrix.m33), z = cut ? cut.z : 1e9;
      gl.useProgram(paint.program);
      gl.uniform3f(paint.set('eye'),matrix.m13/look,matrix.m23/look,matrix.m33/look);
      gl.uniformMatrix4fv(paint.set('view'),false,view.toFloat32Array());
      gl.uniformMatrix4fv(paint.set('light'),false,light);
      gl.uniformMatrix4fv(paint.set('wide'),false,wide);
      gl.uniform1i(paint.set('range'),1);
      gl.uniform1i(paint.set('skin'),2);
      gl.uniform1f(paint.set('cut'),1e9);
      gl.uniform1f(paint.set('sunk'),z < 0 ? 1 : 0);
      gl.uniform1f(paint.set('base'),cut ? z : 0);
      gl.uniform1f(paint.set('indoors'),1);
      if (cut) send(floor,0,floor.hidden);
      gl.uniform1f(paint.set('base'),0);
      gl.uniform1f(paint.set('indoors'),0);
      if (z > 0 && cut !== null) {
        // Where a cap of the castle lies in the plane of the open floor, the floor wins.
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(1,1);
        gl.uniform1f(paint.set('cut'),z);
        send(body,0,body.count);
        gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.uniform1f(paint.set('cut'),1e9);
      }
      if (cut === null) send(stage,0,stage.count);
      send(scene,0,scene.count);
      gl.uniform1f(paint.set('base'),cut ? z : 0);
      gl.uniform1f(paint.set('indoors'),1);
      if (cut) send(floor,floor.hidden,floor.count-floor.hidden);
    },
    // Whether something standing, and not only the ground or a shadow, covers a point of the canvas box.
    hit(x, y) {
      const pixel = new Uint8Array(4);
      gl.readPixels(Math.round(x*ratio),canvas.height-1-Math.round(y*ratio),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
      return pixel[3] === 255;
    },
  };
}
