import { floors, voids } from './interiors.js';
import { arcade, arch, bartizan, block, buttress, chimney, circle, cornice, frame, ivy, lancet, lantern,
  oblong, roundel, slateRoof, steeple, STONE, PLAIN, SLATE, DOOR, RUBBLE, BOARD, WATER, PATCH, CLOCK,
  SCARLET, BLACK, GILT, SKY, STEEL, PUMPKIN, POT, LEAD, MAROON, CREAM, REED, TIMBER } from './masonry.js';
import { filmArchitecture } from './film-castle.js';
import { stonework, glazing, skyLight, exposure, contactShade, fieldSize, lightField } from './castle-light.js';
import { interiorMaterials } from './interior-materials.js';
import { lightWidth, lightHeight } from './interior-kit.js';
import { drape, plantingMask } from './terrain-mesh.js';
import { terrainMaterials, terrainSkins } from './terrain-materials.js';
import { court, doors, outline, outlineAt, oriels, roofs, storey, towers } from './castle-plan.js';
import { bank, campus, crops, fence, river, shore, standing, track } from './survey.js';
import { cliff, columns, course, forecourt, forecourtLevel, groundHeight, harbour, lakeLevel, reliefGrid, rows, steps, streamLevel, surface } from './relief.js';

export { course, storey, towers };
export { windowView } from './castle-plan.js';

// Lengths are in the units of the castle plan, with z rising from the lawn.
const eaves = 8*storey, bay = 46;
// Unbroken masonry from the waterline to the sill. The terrain hides the
// buried part, including where a tower straddles the lip of the cliff.
const footing = lakeLevel/campus.scale;
// What a face is made of. A wall of a house adds its shade as a fraction up
// to .4, and paint and cloth add .04 for each colour.
const CUT=3, EARTH=4, LAWN=5, PARAPET=8;
const [TIMBERED, BRICK, RENDER, ROOF, OPENING, LEAF, ROCK] = [9,11,13,14,15,16,17];
const [TRUNK, GLASS, ROAD, LAND, CLOTH] = [18,19,20,21,24];
const CLIFF = 26, HERB = 29;
// The photographs in assets/textures that the surfaces are cut from, one to a layer.
// The last two are cut-outs: a fir bough and a spray of leaves.
const SKINS = ['ashlar','slate','rubble','plaster','brick','planks','tiles','shingle','thatch','bark',
  'grass','lawn','litter','gravel','cobble','rock','soil','pebble',...terrainSkins,'bough','spray'];
// Towards an evening sun in the north-west, off the bottom left of the sheet, so shadows fall where the reader can see them.
const sun = [-.72,.36,.6];
// The opening over the cellars. map.css clips the same rectangle out of the terrain.
const pit = [[-120,-120],[1560,-120],[1560,1020],[-120,1020]];
// The survey with its margins, as the page lays it under the model.
const sheet = [-440,-440,3640,2440].map((v, i) => (v-(i%2 ? campus.y : campus.x))/campus.scale);
// The same number between 0 and 1 for the same n, so no two trees or houses
// are alike and every visit finds them as they were.
const chance = n => { const v = Math.sin(n*127.1)*43758.5453; return v-Math.floor(v); };
const unit = v => v.map(c => c/Math.hypot(...v));
const dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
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

// Each vertex is a point, a normal, a material and two numbers the material
// reads: window bays and the width of one for the castle, the distance along
// a wall and its length for a house, a kind or a colour for the rest.
export function shapes(capacity=0) {
  const up = [0,0,1], lights=[], pools=[];
  // Large meshes go straight into their WebGL representation. Avoid
  // expanding millions of JS numbers and then making a second full copy.
  let faces = capacity ? new Float32Array(capacity*27) : [], length=0;
  let walled = 0, slant = p => p, base = 0, followTerrain = false;
  // A convex face. Its normal may point either way: the shader turns it to the eye.
  // A rounded surface gives a normal for each corner instead, and the two
  // numbers may likewise be given for each corner.
  function face(m, points, n, tone = 0, span = 0) {
    const end = length+(points.length-2)*27;
    if (capacity && end>faces.length) {
      const next = new Float32Array(Math.max(end,faces.length*1.5));
      next.set(faces);
      faces=next;
    }
    for (let i = 2; i < points.length; i++) for (const j of [0,i-1,i]) {
      const p = slant(points[j]);
      const dz = typeof base === 'number' ? base : base(p[0],p[1]);
      const normal = n[0].length ? n[j] : n;
      faces[length++]=p[0]; faces[length++]=p[1]; faces[length++]=p[2]+dz;
      faces[length++]=normal[0]; faces[length++]=normal[1]; faces[length++]=normal[2];
      faces[length++]=m; faces[length++]=tone[j] ?? tone; faces[length++]=span[j] ?? span;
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
  function drum(x, y, r, z0, z1, m=STONE+.04, count=Math.round(2*Math.PI*r/bay)) {
    const loop = circle(x,y,r), bays = count/loop.length, from = 16*walled++;
    loop.forEach((a, i) => wall(a,loop[(i+1)%loop.length],z0,z1,m,bays,from+i*bays));
  }
  function cone(x, y, r, z, height, m = SLATE, tone = 0, loop = circle(x,y,r)) {
    const tip = [x,y,z+height];
    loop.forEach((a, i) => {
      const points = [[...a,z],[...loop[(i+1)%loop.length],z],tip];
      face(m,points,lean(points),tone);
    });
  }
  function cover(m,xy,z,tone,span=0) {
    if (!followTerrain) return face(m,xy.map(p=>[...p,z]),up,tone,span);
    drape(xy.map(([x,y],i)=>[x,y,span[i] ?? span]),(poly,normal)=>{
      face(m,poly.map(([x,y])=>[x,y,z]),normal,tone,poly.map(p=>p[2]));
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
        // The two cellars share an edge: there is no strip of earth between them.
        if (cuts[k-1][0]===cuts[k][0] && cuts[k-1][1]===cuts[k][1]) continue;
        cover(m,[[cuts[k-1][0],top],[cuts[k][0],top],[cuts[k][1],bottom],[cuts[k-1][1],bottom]],z,tone);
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
    // A slate course follows the circumference of the steeple. Finish
    // on a whole texture repeat so the last face meets the first.
    const slate=m>=SLATE && m<SLATE+.5;
    const repeat=slate ? Math.max(1,Math.round(2*Math.PI*rings[1][0]/70))*70/sides : 0;
    const corner = (i, k) => {
      const a = i%sides*2*Math.PI/sides, [r,z] = rings[k], reach = r*warp(i%sides,k);
      const [r0,z0] = rings[Math.max(k-1,0)], [r1,z1] = rings[Math.min(k+1,rings.length-1)];
      return [[x+reach*Math.cos(a), y+reach*Math.sin(a), z], [(z1-z0)*Math.cos(a), (z1-z0)*Math.sin(a), r0-r1],i*repeat,z-rings[0][1]+1];
    };
    for (let k = 1; k < rings.length; k++) for (let i = 0; i < sides; i++) {
      const quad = [corner(i,k-1),corner(i+1,k-1),corner(i+1,k),corner(i,k)];
      // A lathe meeting the axis ends in a fan, not a strip of folded quads.
      if (rings[k-1][0]===0) quad.shift();
      if (rings[k][0]===0) quad.pop();
      face(m,quad.map(q => q[0]),quad.map(q => q[1]),slate ? quad.map(q=>q[2]) : tone,slate ? quad.map(q=>q[3]) : span);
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
  function tree(x, y, r, t, fir, seed, distant=false) {
    const tone = .98*chance(seed), lot = n => chance(seed*3.7+n);
    if (fir) {
      lathe(x,y,[[.032*t,-3],[.008*t,.96*t]],5,TRUNK);
      const tiers = distant ? 5 : 11;
      for (let j = 0; j < tiers; j++) {
        const high = j/(tiers-1), z = t*(.16+.76*high), reach = r*(1-.82*high)*(.85+.3*lot(j)), dip = reach*(.5*high-.32), boughs = distant ? 4 : high < .6 ? 6 : 5;
        for (let b = 0; b < boughs; b++) {
          const a = (b+lot(j+20))*2*Math.PI/boughs, c = Math.cos(a), sn = Math.sin(a), wide = (distant?1.13:.87)*reach, roll = (lot(j*5+b+40)-.5)*.5*wide;
          const at = (u, v) => [x+c*reach*u-sn*wide*v, y+sn*reach*u+c*wide*v, z+dip*u+roll*v];
          card([at(0,-1),at(1.15,-1),at(1.15,1),at(0,1)],tone,0);
        }
      }
      for (const a of [0,Math.PI/2]) {
        const c = Math.cos(a)*.22*r, sn = Math.sin(a)*.22*r;
        card([[x-c,y-sn,.8*t],[x-c,y-sn,1.02*t],[x+c,y+sn,1.02*t],[x+c,y+sn,.8*t]],tone,0);
      }
    } else {
      lathe(x,y,[[.13*r,-3],[.07*r,.55*t]],5,TRUNK);
      const sprays = r > 60 ? 30 : distant ? 9 : r > 34 ? 18 : 13;
      for (let j = 0; j < sprays; j++) {
        const lift = (j+.5)/sprays, level = Math.sqrt(1-lift*lift), a = j*2.4+lot(j), half = (r > 60 ? .36 : .5)*r*(.8+.4*lot(j+50));
        const n = unit([level*Math.cos(a),level*Math.sin(a),.35+lift]), u = unit(n[2] > .99 ? [1,0,0] : [n[1],-n[0],0]);
        const v = [n[1]*u[2]-n[2]*u[1], n[2]*u[0]-n[0]*u[2], n[0]*u[1]-n[1]*u[0]];
        const middle = [x+.62*r*level*Math.cos(a), y+.62*r*level*Math.sin(a), t*(.52+.4*lift)];
        card([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,k]) => middle.map((c, axis) => c+half*(i*u[axis]+k*v[axis]))),tone,1);
      }
    }
  }
  // The lone willow has an old, twisted bole. The fine sprays at its
  // crown remain separate from the trailing whips and exposed roots.
  function willow(x,y,r,t,seed) {
    const point=(a,d,h)=>[x+r*d*Math.cos(a),y+r*d*Math.sin(a),t*h];
    lathe(x,y,[[.32*r,-5],[.21*r,t*.09],[.15*r,t*.28],[.23*r,t*.46],[.1*r,t*.53]],12,TRUNK,0,0,
      (j,k)=>.77+.44*chance(j+5*k));
    for (let j=0;j<8;j++) {
      const a=2.4*j, b=a+.27, lift=.47+.16*chance(j+.1);
      const limb=[point(a,.09,.31),point(b,.42,lift),point(a,.8,lift+.02),point(b,.95,lift+.18)];
      for (let n=1;n<4;n++) tube(limb[n-1],limb[n],r*[0,.087,.05,.024][n],TRUNK,6);
      tube(point(a,.12,.075),point(b,.54,-.02),.062*r,TRUNK,5);
      tube(limb[2],point(a-.15,.98,lift+.15),r*.021,TRUNK,5);
      // Short drooping fronds follow each branch, in uneven bunches.
      for (let k=0;k<4;k++) {
        const dir=a+k*.062, d=.81+.13*chance(j*8+k), end=lift-.23*chance(j*13+k+.1);
        const top=point(dir,d-.13,lift+.14), elbow=point(dir+.05,d,lift+.04), tip=point(dir,d+.025,end);
        tube(top,elbow,1.5,TRUNK,4);
        tube(elbow,tip,.85,REED,4);
        for (let leaf=0;leaf<7;leaf++) {
          const h=(lift+.04)*(1-leaf/7)+end*leaf/7;
          const p=[point(dir,d,h),point(dir+.032*(leaf%2?1:-1),d+.016,h-.018),point(dir+.016,d+.025,h-.034)];
          face(REED,p,lean(p));
        }
      }
    }
    tree(x,y,r,t,0,seed);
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
      cover(m,[a,b,d,c],z,tone,[across[0],across[1],across[1],across[0]]);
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
  return { get faces() { return capacity ? faces.subarray(0,length) : faces; },
    lights, pools,
    warm(x,y,z,r,strength) { pools.push([x,y,z,r,strength]); },
    light(x,y,z,size,strength) {
      const dz=typeof base==='number'?base:base(x,y);
      lights.push(x,y,z+dz,size,strength,0,1,.52,.16);
      pools.push([x,y,z+dz,size*1.16,strength*.87]);
    },
    face, lean, wall, ring, drum, cone, fill, hip, bar, shed, lathe, tube, card, tree, willow, crag, ribbon, opening,
    // A rigid object has a single base, a strip of road follows the ground.
    place(height = 0, conform = false) { base = height; followTerrain = conform; },
    // Whatever is laid until the next call leans over by this much for each unit of height.
    tip(kx = 0, ky = 0) { slant = ([x,y,z]) => [x+kx*z, y+ky*z, z]; } };
}

function tower(s,x,y,r,top,key) {
  const band = (z,rx,depth) => s.lathe(x,y,[[r,z-3],[rx,z],[rx,z+depth],[r,z+depth+1]],24,PLAIN);
  const disk = (z,rx) => s.face(PLAIN,circle(x,y,rx).map(p=>[...p,z]),[0,0,1]);
  const rail = (z,rx,count) => {
    s.ring(circle(x,y,rx),z,z+8,PLAIN);
    disk(z+8,rx);
    circle(x,y,rx-4,count).forEach(([a,b],i)=>block(s,a,b,9,Math.PI*rx/count,z+8,z+19,PLAIN,i*360/count));
  };
  s.ring(circle(x,y,r),footing,0,PLAIN);
  // Leave the upper gallery below the dormitory and its four sightlines
  // clear. The hood and little stair turrets start above the windows.
  const onRoof=key==='gryffindor-tower';
  const number=key==='tower' ? 12 : onRoof ? 8 : key==='owlery' ? 6 : Math.round(r*.145);
  s.drum(x,y,r,onRoof ? eaves : 0,top,key==='tower' ? STONE+.08 : STONE+.04,number);
  disk(top,r);
  if (!onRoof) band(5,r+5,5);
  if (key && !onRoof) band(top-2*storey,r+3,4);
  if (!onRoof) cornice(s,x,y,r,top+3,key ? 10 : 6,key ? 22 : 14);
  else band(top,r+8,6);

  if (key==='tower') {
    // A tall, open observing platform with an offset octagonal stair,
    // a pair of bartizans and a brass telescope trained over the lawn.
    rail(top+4,r+10,18);
    const [a,b]=[x-17,y-14];
    s.drum(a,b,34,top+12,top+64,STONE+.12,7);
    cornice(s,a,b,34,top+64,5,12);
    steeple(s,a,b,43,top+65,98,1);
    for (const [dx,dy,h] of [[-49,31,33],[29,-48,47]]) bartizan(s,x+dx,y+dy,16,top-119,top+h,65);
    for (const dx of [-11,11]) s.tube([x+34+dx,y+22,top+12],[x+32,y+19,top+40],2.5,BLACK);
    s.tube([x+12,y+15,top+34],[x+62,y+25,top+55],5,GILT);
    s.tube([x+51,y+23,top+50],[x+63,y+25,top+55],7,GILT);
    s.tube([x+63,y+25,top+55],[x+64,y+25,top+55.4],5,BLACK);
  } else if (key==='owlery') {
    // Leave the roost open all the way through, with the arches set
    // on chords of the circle and small perches on the outer wall.
    const loop=circle(x,y,r-1,10);
    disk(top+4,r+9);
    loop.forEach(([a,b],i)=>{
      const [u,v]=loop[(i+1)%loop.length];
      s.lathe(a,b,[[8,top+4],[6,top+12],[5,top+41],[8,top+44]],8,PLAIN);
      arch(s,(a+u)/2,(b+v)/2,Math.hypot(u-a,v-b),11,top+43,16,top+64,Math.atan2(v-b,u-a)*180/Math.PI);
      if (i%2) s.tube([a,b,top+7],[a+(a-x)*.35,b+(b-y)*.35,top+7],2.7,LEAD,5);
    });
    rail(top+64,r+6,16);
    s.cone(x,y,r-5,top+72,25,SLATE+.04);
  } else if (x===1321 && y===750) {
    block(s,x,y,94,94,top,top+11);
    block(s,x,y,86,86,top+11,top+86);
    block(s,x,y,94,94,top+86,top+92);
    for (const a of [0,-90,180]) roundel(s,...frame(x,y,a)(0,44),top+49,30,a,CLOCK);
    s.cone(x,y,0,top+92,104,SLATE+.04,0,oblong(x,y,103,103));
    for (const [a,b] of oblong(x,y,83,83)) bartizan(s,a,b,10,top+29,top+96,45);
  } else if (key==='ravenclaw-tower') {
    rail(top+4,r+9,16);
    s.drum(x,y,r*.76,top+12,top+storey,STONE+.04,9);
    steeple(s,x,y,r*.96,top+storey,107,1);
    for (const a of [12,132,252]) bartizan(s,...frame(x,y,a)(0,r-6),13,top-62,top+29,58,1);
  } else if (key==='north-tower-divination') {
    s.drum(x,y,r+7,top+3,top+storey,STONE+.12,10);
    steeple(s,x,y,r+16,top+storey,158);
    bartizan(s,x+50,y-12,19,top+14,top+83,81);
  } else if (onRoof) {
    steeple(s,x,y,79,top+6,237);
    for (const [dx,dy,h] of [[-49,-21,74],[41,26,114],[44,-39,55]]) {
      bartizan(s,x+dx,y+dy,18,top+37,top+h,84);
    }
  } else if (x===1000) {
    // The headmaster's round stair emerges from the high east roof.
    steeple(s,x,y,63,top+5,182,2);
    for (const dx of [-39,36]) bartizan(s,x+dx,y-25,18,top-41,top+52+dx*.54,74,2);
  } else if (x===457) {
    rail(top+4,r+5,13);
    steeple(s,x,y,r*.79,top+12,59);
  } else {
    steeple(s,x,y,r*1.17,top+4,y===123 ? 105 : 152,y===123 ? 2 : 0);
  }
}

// A deep projecting gable with a fan of lancets. The face on the lake and
// the one over the doors keep their original floors and window positions.
function frontispiece(s,x,y,turn,base,width,rise,glass) {
  const put=frame(x,y,turn), half=width/2, foot=eaves+6;
  const corners=oblong(...put(0,-5),width,26,turn);
  s.ring(corners,base,foot,PLAIN);
  s.face(PLAIN,corners.map(p=>[...p,base]),[0,0,-1]);
  block(s,...put(0,4),width+14,19,base-7,base+3,PLAIN,turn);
  const apex=[...put(0,8),foot+rise], a=[...put(-half,8),foot], b=[...put(half,8),foot];
  s.face(PLAIN,[a,b,apex],s.lean([a,b,apex]));
  s.hip(...put(-half-5,12),width*.86,width+10,turn-90,foot-2,rise+5,SLATE,0,0);
  for (const side of [-1,1]) {
    s.tube([...put(side*(half+3),12),foot],[...put(0,12),foot+rise+4],4,PLAIN,5);
    buttress(s,...put(side*half,7),base-5,foot+19,turn,.88);
    for (const sign of [1,2]) {
      const q=sign*.33;
      s.cone(...put(side*half*q,12),5,foot+rise*(1-q),17,PLAIN,0,circle(...put(side*half*q,12),5,5));
    }
  }
  const sill=base+16, head=foot-7;
  for (const i of [-1,0,1]) lancet(s,...put(i*width*.274,9),sill,width*.23,head-sill-Math.abs(i)*24,turn,glass);
  roundel(s,...put(0,9),foot+rise*.26,width*.145,turn);
  s.tube([...put(0,12),foot+rise-2],[...put(0,12),foot+rise+30],2,GILT,5);
  s.lathe(...put(0,12),[[0,foot+rise+5],[5,foot+rise+12],[0,foot+rise+19]],6,GILT);
}

function greatHall(s) {
  const height=3*storey;
  // The end bay is occupied by small rooms on the second and third
  // storeys. Keep the Defence office window clear of the buttresses.
  for (let i=0;i<3;i++) lancet(s,940,841,i*storey+8,14,28);
  for (let i=0;i<4;i++) {
    const x=977+i*54;
    lancet(s,x,841,13,41,105,0,1);
    lancet(s,x,841,147,36,90,0,2);
  }
  for (let i=0;i<=4;i++) {
    buttress(s,i ? 950+i*54 : 955,840,-33,259,0,i===0 ? .65 : i%2 ? .86 : 1.02);
    if (i>0 && i%2===0) lantern(s,950+i*54,856,107,4);
  }
  block(s,1050,842,250,9,height-3,height+3);
  const course = [[924,841,height+14],[1176,841,height+14],[1176,859,height+2],[924,859,height+2]];
  s.face(SLATE,course,s.lean(course));
  // A tall louvred fleche over the hall, on the ridge between dormers.
  const ridge=6*storey+143;
  s.lathe(1050,730,[[27,ridge-38],[22,ridge+5],[22,ridge+45],[26,ridge+47]],8,LEAD);
  for (const [a,b] of circle(1050,730,22,8)) s.tube([a,b,ridge],[a,b,ridge+45],2.6,PLAIN,4);
  steeple(s,1050,730,31,ridge+48,98,1);
}

function westFront(s) {
  frontispiece(s,704,735,0,184,145,96,1);
  // The recessed porch lives below the high windows. Blue and red
  // gonfalons hang from rods, clear of the oak doors and the steps.
  for (const side of [-1,1]) {
    const x=708+side*90, y=745, cloth=side>0 ? MAROON : SKY;
    s.tube([x-19,y,173],[x+19,y,173],2,GILT,5);
    s.face(cloth,[[x-15,y,173],[x+15,y,173],[x+15,y,111],[x,y+5,94],[x-15,y,111]],[0,1,0]);
    s.face(GILT,[[x-10,y+3,139],[x,y+3,156],[x+10,y+3,139],[x,y+3,122]],[0,1,0]);
    for (const dz of [0,6]) s.tube([x-14,y+2,165-dz],[x+14,y+2,165-dz],1,GILT,4);
    lantern(s,708+side*53,757,58,5);
  }
  // The long west classroom wing has its own narrow paired lights,
  // masonry offsets and two crow-stepped stacks.
  for (let i=0;i<4;i++) {
    const x=210+i*58;
    lancet(s,x,844,89,37,101,0,2);
    buttress(s,x-29,843,-11,222,0,.81);
  }
  buttress(s,413,843,-11,222,0,.81);
  for (const [x,y,z,h,a] of [[218,738,283,365,0],[245,738,283,351,0],[483,258,360,448,0],
    [606,527,341,477,90],[816,322,348,464,90],[974,154,360,493,90],
    [1181,535,265,356,0],[1199,204,192,304,0],[159,426,362,435,90]]) chimney(s,x,y,z,h,a);
  for (const [x,y,z,l] of [[183,854,86,112],[409,854,150,172],[526,738,82,108],[1161,854,130,150]]) ivy(s,x,y,z,l);
}

function porch(s) {
  const [x,y]=doors;
  // A deep, stepped arch surrounds the oak doors. The inner reveal stays
  // behind the stonework when seen from the carriage approach.
  s.face(DOOR,[[-33,0],[33,0],[33,86],[-33,86]].map(([dx,z])=>[x+dx,y+.8,z]),[0,1,0],[-1,1,1,-1],33);
  for (const side of [-1,1]) {
    for (let i=0;i<3;i++) {
      const half=29+i*5, front=y+4+6*i;
      const foot=[x+side*half,front,0];
      s.tube(foot,[...foot.slice(0,2),48],3.5,PLAIN);
      let last = [foot[0],front,48];
      for (let j=1;j<=8;j++) {
        const t=j/8, p=[x+side*half*(1-t*t),front,48+(33+4*i)*t];
        s.tube(last,p,3.6,PLAIN,5);
        last=p;
      }
    }
    block(s,x+side*53,y+6,18,17,-2,93);
    block(s,x+side*53,y+6,22,21,90,96);
    s.cone(x+side*53,y+6,14,96,36);
    lancet(s,x+side*92,y+1,18,32,57);
  }
  const gable=[[x-51,y+16,78],[x+51,y+16,78],[x,y+16,124]];
  s.face(PLAIN,gable,[0,1,0]);
  s.hip(x-54,y+20,23,108,-90,78,48,SLATE,0,0);
  s.face(GILT,[[x-8,y+17,100],[x+8,y+17,100],[x+6,y+17,91],[x,y+17,86],[x-6,y+17,91]],[0,1,0]);
  // The walking tunnel emerges in the bank just left of the steps.
  const [u,v]=[(harbour.exit[0]-campus.x)/campus.scale,(harbour.exit[1]-campus.y)/campus.scale];
  block(s,u,(v+y)/2,68,v-y,-31,12,RUBBLE+.14);
  s.opening([u+34,v],[u-34,v],34,forecourtLevel/campus.scale,41,33,7);
  s.hip(u-36,y,72,v-y+2,0,12,16);
}

function cloister(s) {
  s.fill([court],1,LAWN);
  for (const x of [324,467]) for (const y of [372,538]) {
    const grass=oblong(x,y,120,142,0);
    s.ribbon([...grass,grass[0]],-3,3,2.3,PLAIN);
  }
  // Roofed walks on all four sides of the garth.
  for (const [x,y,a,length] of [[395,325,0,215],[395,585,180,215],[288,455,-90,260],[503,455,90,260]]) {
    const put=frame(x,y,a);
    arcade(s,x,y,length,5,2,44,a,9);
    const tile=[[-length/2-5,6,51],[length/2+5,6,51],[length/2+29,-28,73],[-length/2-29,-28,73]]
      .map(([u,v,z])=>[...put(u,v),z]);
    s.face(SLATE,tile,s.lean(tile));
  }
  s.lathe(395,455,[[28,1],[28,10],[23,10],[23,4]],20,PLAIN);
  s.fill([circle(395,455,23)],7,WATER);
  s.lathe(395,455,[[5,7],[3,21],[11,24],[9,26],[0,26]],12,PLAIN);
}

// Six piers carry the lakeside walk. On the floors above, the central
// gable projects beyond the bays and is visible between the little towers.
function waterGallery(s) {
  block(s,726,131,296,108,-10,3);
  arcade(s,725.5,80,255,5,3,81);
  for (let j=0;j<6;j++) {
    const x=598+j*51;
    block(s,x,80,15,17,3,12);
    if (j!==5) block(s,x+25.5,80,51,6,2,12);
    if (!(j%2)) lantern(s,x,69,45,4);
  }
  block(s,725,130,302,114,84,89);
  s.hip(574,73,302,114,0,89,46);
  for (const x of [608,721,833]) s.warm(x,108,38,131,.51);
  frontispiece(s,726,185,180,154,178,115,0);
  for (const [x,y,base,top,r,rise] of oriels) {
    bartizan(s,x,y,r,base,top,rise);
  }
  // The east stair projects over the cliff. Deep jambs, narrow lights and
  // high stained glass give each wing its own horizontal rhythm.
  for (let i=0;i<3;i++) {
    const x=941+i*52;
    lancet(s,x,71,31,31,80,180,2);
    lancet(s,x,71,169,38,142,180,1);
  }
  for (let i=0;i<4;i++) buttress(s,915+i*52,72,-12,341,180,.95);
  block(s,993,70,208,14,127,135);
  for (let i=0;i<5;i++) {
    const x=192+i*57;
    buttress(s,x,185,-17,238,180,.85);
    if (i<4) lancet(s,x+28.5,184,56,34,151,180,2);
  }
  block(s,307,182,263,12,219,227);
  // A lower walk below the north wing and heavy abutments at its ends.
  block(s,311,157,278,59,-18,4);
  arcade(s,309,132,252,6,4,55);
  s.hip(169,122,282,69,0,64,24,SLATE+.04);
  for (const [x,y,r,top] of [[183,129,20,80],[434,130,19,89]]) bartizan(s,x,y,r,0,top,46);
  for (const [x,y,w,h] of [[500,72,100,158],[1184,123,136,167]]) {
    block(s,x,y-2,w,13,h-18,h-10);
    for (const side of [-1,1]) buttress(s,x+w*.43*side,y,-14,h+6,180,.76);
  }
  for (const [x,y,z,l] of [[241,173,148,173],[516,68,144,146],[879,51,207,195],[1110,55,110,124]]) ivy(s,x,y,z,l,180);
  // An arcaded retaining wall follows the lip of the bluff. Its vaults
  // are sunk into the rock, well to the east of the ivy-covered inlet.
  const piers=[484,561,638,715,792,869,946,1023,1100,1177];
  for (const [i,x] of piers.entries()) {
    block(s,x,-4,19,39,footing,-58);
    block(s,x,-4,24,44,-65,-58);
    if (i) arch(s,x-38.5,-4,77,36,-60,37,-13);
    block(s,x,0,22,38,-14,-5);
    if (i%3===0) {
      ivy(s,x,-21,-17,90,180,17);
      lantern(s,x,25,9,4.5);
      block(s,x,25,17,17,-19,9);
    }
  }
  block(s,830,-1,716,43,-14,-7);
  block(s,830,23,716,13,-10,5);
  for (const x of [483,1177]) {
    s.ring(circle(x,0,29),footing,-12,RUBBLE+.09,true);
    s.lathe(x,0,[[29,-16],[34,-9],[34,-5],[0,-5]],16,PLAIN);
  }
}

export function castle() {
  const s=shapes(44000);
  s.ring(trace(outline)[0],footing,0,PLAIN);
  // Only draw windows where the storey really exists. Contiguous ranges
  // are built in bands, with a closed terrace wherever the next recedes.
  for (const [low,high] of [[0,2],[2,3],[3,4],[4,5],[5,6],[6,8]]) {
    const [loop]=trace(outlineAt(high));
    loop.forEach((a,i)=>{
      const b=loop[(i+1)%loop.length];
      const y=a[1]===b[1] ? a[1] : null;
      const blank=y===840 || y===735 && high<=4 || y===843 && low>=2 ||
        y===72 && a[0]===882 || y===185 && a[0]===118 && high<=4;
      const style=low>=6 ? 3 : low<2 ? 2 : y===843 || y===123 ? 0 : 4;
      const span=Math.hypot(b[0]-a[0],b[1]-a[1]);
      s.wall(a,b,low*storey,high*storey,blank ? PLAIN : STONE+.04*style,Math.floor(span/(style===4 ? 58 : 48)));
    });
    s.fill([loop,court,...voids((high+1)+'f')],high*storey,PLAIN);
  }
  s.ring(court,0,eaves,STONE);
  s.ring(court,eaves,eaves+16,PARAPET);
  cloister(s);
  waterGallery(s);
  for (const [x,y,w,h,turn,last,rise,hips] of roofs) {
    slateRoof(s,x,y,w,h,turn,last,rise,hips,last===4 ? 2 : 0);
  }
  for (const site of towers) {
    tower(s,...site);
    const [x,y,r,z,key]=site;
    if (key) {
      for (const [a,b] of circle(x,y,r+4,5)) s.warm(a,b,z-17,r*.85,.24);
    }
  }
  frontSteps(s);
  porch(s);
  greatHall(s);
  westFront(s);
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

// The same diagonal (top left to bottom right) is used by groundHeight().
// Merge flat runs under the lake. Keep only two rows of vertices live.
function landscape(s,at,k,woods) {
  const grid=reliefGrid();
  const point=(i,j)=>[...at(columns[i],rows[j]),grid[j][i]*k-.6];
  // Smooth rolling ground across the grid diagonals. Keep the exposed
  // stone courses angular, with a separate normal for each fracture.
  const vertices=(row,j)=>row.map((z,i)=>{
    const x=columns[i],y=rows[j];
    const l=Math.max(0,i-1),r=Math.min(row.length-1,i+1),t=Math.max(0,j-1),b=Math.min(grid.length-1,j+1);
    const normal=unit([(row[l]-row[r])/(columns[r]-columns[l]),(grid[t][i]-grid[b][i])/(rows[b]-rows[t]),1]);
    // The woods do not move. Interpolate their cover instead of checking
    // every tree stand at every pixel. Steep banks also shelter their feet.
    let cover=0;
    for (const [cx,cy,w,h] of woods) {
      const d=((x-cx)/w)**2+((y-cy)/h)**2;
      cover=Math.max(cover,Math.min(1,(1.28-d)*1.45));
    }
    const hollow=(row[l]+row[r]-2*z)/(columns[r]-columns[l])+(grid[t][i]+grid[b][i]-2*z)/(rows[b]-rows[t]);
    return {pos:point(i,j),normal,cover,hollow:Math.min(1,Math.max(0,hollow))};
  });
  let upper=vertices(grid[0],0);
  for (let j=0;j<rows.length-1;j++) {
    const lower=vertices(grid[j+1],j+1);
    for (let i=0;i<columns.length-1;) {
      let end=i+1;
      if (grid[j][i]===lakeLevel && grid[j+1][i]===lakeLevel) {
        while (end+1<columns.length && grid[j][end]===lakeLevel && grid[j+1][end]===lakeLevel &&
               grid[j][end+1]===lakeLevel && grid[j+1][end+1]===lakeLevel) end++;
      }
      const quad=[upper[i],upper[end],lower[end],lower[i]];
      s.face(LAND,quad.map(v=>v.pos),quad.map(v=>v.normal),quad.map(v=>v.cover),quad.map(v=>v.hollow));
      i=end;
    }
    upper=lower;
  }
}

// The cliff is built in receding courses. Tie every course to the same
// waterline and leave a break for the roofed passage into the rock.
function lakeside(s,at,k) {
  const [mx,my] = harbour.mouth, water=lakeLevel*k;
  const toe=cliff.slice(0,cliff.findIndex(([x])=>x>1950)+1);
  const bank=toe.map(([x,y],i)=> {
    const a=toe[Math.max(0,i-1)], b=toe[Math.min(i+1,toe.length-1)];
    const distance=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const nx=(a[1]-b[1])/distance, ny=(b[0]-a[0])/distance;
    const height=Math.min(1,i/4,(toe.length-i-1)/5);
    const point=(inset,fraction)=>[...at(x+inset*nx,y+inset*ny),water*(1-height*fraction)];
    return [
      point(-4*chance(i),0), point(4+6*chance(i+17),.205+.136*chance(i+51)),
      point(2+6*chance(i+2),.386+.114*chance(i)),point(9+8*chance(i+8),.625+.08*chance(i+20)),
      point(17+8*chance(i+40),.841+.102*chance(i+7)),point(57,.83),
    ];
  });
  for (let i=1;i<bank.length;i++) {
    const gap = Math.abs((toe[i-1][0]+toe[i][0])/2-mx)<32;
    for (let j=gap?3:0;j<bank[i].length-1;j++) {
      const [a,b,c,d]=[bank[i-1][j],bank[i][j],bank[i][j+1],bank[i-1][j+1]];
      for (const p of [[a,b,c],[a,c,d]]) s.face(CLIFF,p,s.lean(p));
    }
    if (!gap) for (let j=0;j<4;j++) {
      const [x,y]=bank[i][0], [bx,by]=bank[i-1][0];
      const f=chance(i*51+j*7), r=5+16*chance(i+j*7.92);
      s.lathe(x+(bx-x)*f-3,y+(by-y)*f-7,[[r,water-2],[.79*r,water+r*.48],[.28*r,water+r*.71],[0,water+r*.74]],6,ROCK,120+i,1,
        t=>.78+.45*chance(i+j*35+t));
    }
  }
  // Broken spurs descend obliquely into the lake. Keep the open water
  // immediately in front of the underground landing free of scree.
  for (const [u,v,r,h] of [[1217,494,52,132],[1278,487,38,109],[1453,471,61,158],
    [1498,468,31,74],[1604,472,43,115],[1716,477,66,190],[1790,478,53,103],[1861,512,51,142]]) {
    const [a,b]=at(u,v);
    for (let j=0;j<5;j++) {
      const offset=j-2, size=r*(.77+.36*chance(u+j)), top=h/(1+.31*Math.abs(offset));
      const x=a+offset*r*.57, y=b+r*(chance(u+11*j)-.5)*.72;
      s.lathe(x,y,[[size,water-4],[size*.91,water+top*.26],[size*.54,water+top*.79],
        [size*.36,water+top],[0,water+top*1.05]],7,CLIFF,0,0,
        (i,k)=>.72+.43*chance(u+i*3+j*7+k*19));
    }
  }
  // An arch of fractured stone with real depth and a dark back wall.
  const p=(x,y,z)=>[...at(mx+x,my+y),water+z*k];
  const inner=[[-32,0],[-31,15],[-26,30],[-15,40],[-4,43],[10,41],[23,35],[30,21],[32,0]];
  const mouth=inner.map(([x,z],i)=>p(x,-5+3*chance(i),z));
  const inside=inner.map(([x,z])=>p(x*.81,8,z*.87));
  const outer=inner.map(([x,z],i)=>p(x*1.44,6+7*chance(i+3),z*1.24));
  const brow=inner.map(([x,z])=>p(x*1.44,33,Math.max(z*1.28,-.69*lakeLevel)));
  const face=(m,points)=>s.face(m,points,s.lean(points));
  face(BLACK,inside);
  for (let i=1;i<inner.length;i++) {
    face(BLACK,[mouth[i-1],inside[i-1],inside[i],mouth[i]]);
    face(CLIFF,[outer[i-1],mouth[i-1],mouth[i],outer[i]]);
    face(CLIFF,[brow[i-1],outer[i-1],outer[i],brow[i]]);
  }
  face(WATER,[p(-33,-6,.62),p(33,-6,.62),p(33,8,.62),p(-33,8,.62)]);
  // Trailing ivy. Long sprays frame the sides and leave space for boats.
  for (let i=0;i<29;i++) {
    const x=i*2.72-38, start=53-13*(x/38)**2+chance(i+184)*7;
    const length=7+11*chance(i*5+9)+24*(x/38)**2;
    const root=p(x,9,start), end=p(x+3*chance(i)-1,-1,start-length);
    s.tube(root,end,.95,REED,4);
    for (let j=0;j<3;j++) {
      const spread=4+chance(i*5+j)*3, z=start-j*length/3, y=5-j*3;
      s.card([p(x-spread,y,z+4),p(x-spread,y-2,z-length/2),p(x+spread,y-3,z-length/2),p(x+spread,y-1,z+4)],chance(i),1);
    }
  }
}

// The threshold is the datum. Eight broad treads, low stone cheeks and
// paired lamps descend to the same apron as the carriage road.
function frontSteps(s) {
  const k=1/campus.scale, x=(steps.x-campus.x)*k, y=(steps.top-campus.y)*k;
  const half=steps.width*k/2, base=forecourtLevel*k, tread=(steps.foot-steps.top)*k/steps.count;
  const slab=(cx,cy,w,h,z0,z1,top=PLAIN)=>{
    const loop=oblong(cx,cy,w,h,0);
    s.ring(loop,z0,z1,PLAIN);
    s.fill([loop],z1,top);
  };
  slab(x,y-3.5,half*2,8,base,0);
  for (let i=0;i<steps.count;i++) {
    const high=i*base/steps.count;
    slab(x,y+(i+.5)*tread,half*2,tread,base,high);
    for (const side of [-1,1]) slab(x+side*(half+6),y+(i+.5)*tread,12,tread,base,high+9);
  }
  for (const side of [-1,1]) {
    const px=x+side*(half+7), py=y+tread*(steps.count-.5);
    slab(px,py,18,17,base,base+20);
    slab(px,py,22,20,base+20,base+24);
    s.tube([px,py,base+24],[px,py,base+40],1.5,BLACK,6);
    lantern(s,px,py,base+40,5);
  }
}

// A few stones in the turf, low gorse and blades of grass give the banks a
// silhouette at close range. Plant in colonies, on the actual ground mesh.
function wildEdges(s,all,at,k) {
  const roads=all.road.flatMap(([d,w])=>course(d).map(line=>[line,w/2+5]));
  const open=plantingMask(all,[...roads,...course(track).map(line=>[line,20]),
    ...course(river).map(line=>[line,16]),...course(bank+fence).map(line=>[line,4])]);
  const [water]=course(shore);
  function rock(x,y,r,seed) {
    const z=groundHeight(x,y), [a,b]=at(x,y);
    s.place(z*k);
    const t=r*(.48+.62*chance(seed+8));
    s.lathe(a,b,[[r,-Math.min(9,r*.82)],[.81*r,.51*t],[.36*r,t],[0,t*1.03]],
      5,ROCK,100+seed,t,(i,j)=>.6+.65*chance(seed+i*27+j*7));
  }
  function clump(x,y,h,seed,bush) {
    const [a,b]=at(x,y), tint=chance(seed+13);
    s.place(groundHeight(x,y)*k);
    if (bush) {
      for (let j=0;j<4;j++) {
        const dir=j*2.4+seed, u=Math.cos(dir)*h, v=Math.sin(dir)*h;
        const top=h*(.65+.44*chance(seed+j));
        s.card([[a+v,b-u,-3],[a+v+u*.63,b-u+v*.63,top],
          [a-v+u*.63,b+u+v*.63,top],[a-v,b+u,-3]],tint,1);
      }
      return;
    }
    for (let j=0;j<5;j++) {
      const dir=2.4*j+seed, u=Math.cos(dir)*h, v=Math.sin(dir)*h;
      const reach=.24+.63*chance(seed+j*7);
      s.face(HERB,[[a+.16*v,b-.16*u,-1.5],[a-.16*v,b+.16*u,-1.5],
        [a+u*reach,b+v*reach,h*(1.17-.65*reach)]],[u,v,h*.6],tint,[0,0,1]);
    }
  }
  // Groups of firs and rowans on the exposed edges, with smaller rocks
  // under them. Leave the two approaches, side paths and plots clear.
  for (const [x,y,reach,count] of [[1910,769,49,13],[1881,978,68,16],[1803,1006,49,12],
    [1392,996,43,9],[1142,665,64,14],[1240,516,42,9],[1978,831,72,17]]) {
    for (let i=0;i<count;i++) {
      const a=x+reach*Math.sin(2.4*i)*Math.sqrt(i/count), b=y+reach*Math.cos(2.4*i)*Math.sqrt(i/count);
      if (!open(a,b) || groundHeight(a,b)<lakeLevel+22 || within(water,a,b)) continue;
      const seed=3.7*x+y+i, high=47+105*chance(seed);
      s.place(groundHeight(a,b)*k);
      s.tree(...at(a,b),high*(i%3 ? .29 : .4),high,i%3,seed);
      rock(a,b,9+16*chance(seed+2),seed);
      clump(a+5,b,15+13*chance(seed+4),seed,true);
    }
  }
  for (let i=1;i<=2900;i++) {
    const x=3200*chance(i), y=2000*chance(-i*1.7);
    if (!open(x,y)) continue;
    const z=groundHeight(x,y);
    if (z<=lakeLevel+.3 || z>158) continue;
    const grade=Math.hypot(groundHeight(x+5,y)-groundHeight(x-5,y),groundHeight(x,y+5)-groundHeight(x,y-5))/10;
    const stones=grade>.55 && chance(i+3.3)<.55;
    const bush=!stones && chance(i+2.7)<.22;
    if (!stones && (grade>.86 || z>91)) continue;
    const scale=(stones?14:bush?13:6)*(.75+.55*chance(i+.63));
    for (let j=0;j<3;j++) {
      const seed=i*8+j, px=x+j*(chance(seed+.4)-.5)*25,py=y+j*(chance(seed+.7)-.5)*16;
      if (j && (!open(px,py)||groundHeight(px,py)<=lakeLevel+.3)) continue;
      const size=scale*(1-j*.24);
      if (stones) rock(px,py,size,seed);
      else clump(px,py,size,seed,bush);
    }
  }
  // Broken strands of shingle follow the quieter shore of the lake.
  for (const [i,[x,y]] of water.entries()) {
    if ((y>=455 && x>=1140 && x<1950) || !open(x,y) || chance(i*3.73)>.33) continue;
    for (let j=0;j<3;j++) {
      const seed=7*i+j, u=x+17*chance(seed)-8,v=y+14*chance(-seed*.6)-7;
      if (open(u,v)) rock(u,v,3+10*chance(seed+.8),seed);
    }
  }
  s.place();
}

// The land itself and everything the survey draws on it: water, roads and
// rails, woods and peaks, the village, the pitch, the beds, the cave and the boats.
export function grounds() {
  const s = shapes(311000), k = 1/campus.scale, all = standing();
  const at = (x, y) => [(x-campus.x)*k,(y-campus.y)*k], lines = d => course(d).map(line => line.map(([x,y]) => at(x,y)));
  const height = (x,y) => surface(campus.x+x/k,campus.y+y/k)*k;
  const each = (kind, draw) => {
    all[kind].forEach(([x,y,...rest], i) => {
      s.place((kind==='ship'||kind==='boat'?lakeLevel:surface(x,y))*k);
      draw(...at(x,y),i,...rest);
    });
    s.place();
  };
  const [coast] = lines(shore), lake = coast.slice(0,-1);
  // Subdivide long straight sections too, particularly the gravel path
  // along the lip of the cliff and the sloping road through the gates.
  const follow = line => line.flatMap(([x,y],i) => {
    if (!i) return [[x,y]];
    const [a,b]=line[i-1], n=Math.ceil(Math.hypot(x-a,y-b)/18);
    return Array.from({length:n},(_,j)=>[a+(x-a)*(j+1)/n,b+(y-b)*(j+1)/n]);
  });
  // A dry-stone wall along the terrace, and fences below it.
  s.place(height);
  for (const line of lines(bank)) s.ribbon(follow(line),-3,3,9,RUBBLE+.2,0,[-1,1],true);
  for (const line of lines(fence)) railing(s,line);

  // Firs stand tall and narrow over the broad-leaved trees.
  const tree = fir => (x,y,i,turn,size) => {
    if (within(lake,x,y)) return;
    if (!fir && size>2) return s.willow(x,y,17*k*size,39*k*size,i+.5);
    const far = x < -960 || x > 2100 || y < -320 || y > 2110;
    s.tree(x,y,(fir?12.5:17)*k*size,(fir?62:39)*k*size,fir,i+(fir?0:.5),far);
  };
  each('pine',tree(1));
  each('oak',tree(0));
  each('cave',(x,y)=>s.crag(x+20,y-49,79,104,17,true));
  // Reeds and tussocks: a few blades from one root.
  each('reed',(x, y, i, turn, size) => {
    // None grow where the castle stands, or out in the lake beyond its shallows.
    if (x > 0 && x < 1440 && y > 0 && y < 900 || within(lake,x,y) && !lake.some(p => Math.hypot(p[0]-x,p[1]-y) < 45)) return;
    if (Math.hypot((x-1140)/550,(y-1660)/346)<1) return;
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
  s.place(height(...at(1400,1505)));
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
    // The tiers follow the plan oval, with radial stairs between the
    // stands. Keep their lip below the office window's line of sight.
    for (let row=0;row<6;row++) {
      const r=206+row*4, z=3.5+row*4;
      const ledge=oval(r,108+row*3);
      s.ribbon([...ledge,ledge[0]],-3.7,3.7,z,BOARD+.13);
      s.ring(ledge,z-4,z,BOARD+.28,true);
    }
    for (let j=0;j<12;j++) {
      const a=j*Math.PI/6,c=Math.cos(a),sn=Math.sin(a);
      const pts=[[-5,201,104,1],[5,201,104,1],[5,229,127,25],[-5,229,127,25]]
        .map(([off,rx,ry,z])=>[...put(k*(rx*c-off*sn),k*(ry*sn+off*c)),z]);
      s.face(BOARD+.07,pts,s.lean(pts));
    }
    for (const loop of [oval(187,93),oval(41,41,24)]) line([...loop,loop[0]]);
    line([put(0,-92*k),put(0,92*k)]);
    for (const end of [-1,1]) line([[164,-27],[126,-27],[126,27],[164,27]].map(([lx,ly]) => put(end*lx*k,ly*k)));
  });
  // Each stand is a timber tower hung with the colours of one of the four houses, under a pennant.
  each('stand',(x, y, i, turn, w, h) => {
    const box = grow => oblong(x,y,w*k+grow,h*k+grow,turn), cloth = CLOTH+.04*(1+i%4);
    s.ring(box(-8),0,64,BOARD+.1,true);
    for (const z of [15,35,56,140]) s.ring(box(z>100?3:-4),z,z+4,BOARD+.24,true);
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
    s.ring(deck,-5,2.4,RUBBLE+.1,true);
    // Recessed abutments and a stone arch span the running water below.
    const depth=(lakeLevel-surface(campus.x+x/k,campus.y+y/k))*k-2;
    const vault=Array.from({length:15},(_,i)=>{
      const a=Math.PI*i/14;
      return [w*k*.39*Math.cos(a),depth+(-depth-7)*Math.sin(a)];
    });
    for (const side of [-1,1]) {
      const pier=oblong(...put(side*w*k*.445,0),w*k*.11,h*k-1,turn);
      s.ring(pier,depth,-5,RUBBLE+.12,true);
      const at=([u,z])=>[...put(u,side*(h*k/2-.5)),z];
      for (let j=1;j<vault.length;j++) {
        const a=vault[j-1],b=vault[j];
        const span=[at(a),at(b),at([b[0],-5]),at([a[0],-5])];
        s.face(RUBBLE+.12,span,s.lean(span));
      }
    }
    for (let j=1;j<vault.length;j++) {
      const span=[vault[j-1],vault[j],vault[j],vault[j-1]].map(([u,z],i)=>[...put(u,(i<2?-1:1)*(h*k/2-.5)),z]);
      s.face(RUBBLE+.27,span,s.lean(span));
    }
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
  s.boatLamps=[];
  each('boat',(x, y, i, turn) => {
    const put = ([lx,ly]) => frame(x,y,turn)(lx*k,ly*k), wood = BOARD+.24;
    const flank = [[0,-25],[6.9,-15.9],[10.8,-5.5],[11.4,6.1],[9,19]];
    const hull = [...flank,...flank.slice(1).reverse().map(([lx,ly]) => [-lx,ly])];
    const inner = hull.map(([lx,ly]) => [lx*.8,ly*.86-.4]);
    s.ring(hull.map(put),0,9,wood,true);
    s.ring(inner.map(put),3,9,wood,true);
    s.fill([inner.map(put)],3,wood);
    s.fill([hull.map(put),inner.map(put)],9,wood);
    const bow=put([0,-15]);
    s.boatLamps.push(...bow);
    s.tube([...bow,5],[...bow,26],1.2,BLACK,5);
    lantern(s,...bow,26,4.2);
    for (const ly of [-4,5]) s.face(wood,[[-10,ly-1.5],[10,ly-1.5],[10,ly+1.5],[-10,ly+1.5]].map(p => [...put(p),7.5]),[0,0,1]);
  });
  wildEdges(s,all,at,k);
  // What lies flat is laid last, the highest first, so that each pixel is painted once.
  // The railway: ballast, sleepers and two rails, with the platform beside it.
  const rails = follow(lines(track)[0]);
  s.place(height,true);
  s.ribbon(rails,-30,30,1.7,ROAD,3);
  for (const [x,y,turn] of paces(rails,22)) s.fill([oblong(x,y,7,50,turn)],2.5,TIMBER);
  for (const side of [-1,1]) s.ribbon(rails,side*11-1.5,side*11+1.5,4,STEEL,0,[-1,1],true);
  each('platform',(x, y, i, turn, w, h) => {
    const slab = oblong(x,y,w*k,h*k,turn);
    s.ring(slab,0,6,RUBBLE+.1,true);
    s.fill([slab],6,PATCH,7);
  });
  // A road is a bed of gravel, or of cobbles in the village, on a verge worn to earth.
  // The beds share one height, so they run together where roads meet.
  s.place(height,true);
  all.road.forEach(([d,size,paved], i) => {
    for (const line of lines(d).map(follow)) {
      s.ribbon(line,-size-8,-size,.68+.04*i,ROAD,0,[-1,-.25]);
      s.ribbon(line,size,size+8,.68+.04*i,ROAD,0,[.25,1]);
      s.ribbon(line,-size,size,1.5,ROAD,paved ? 2 : size<=9 ? 1.25 : 1);
    }
  });
  s.fill([forecourt.map(p=>at(...p))],1.8,ROAD,1);
  // The lake, shelving from a shingle beach, and the two rivers between their banks.
  const inward = Math.sign(lake.reduce((sum, [x,y], i) => sum+x*lake[(i+1)%lake.length][1]-lake[(i+1)%lake.length][0]*y,0));
  s.place(lakeLevel*k);
  s.fill([lake],.5,WATER);
  s.ribbon(coast,0,40*inward,.56,WATER,0,[-1,0]);
  s.place(height,true);
  s.ribbon(coast,-22*inward,7*inward,.8,PATCH,3);
  const streams=lines(river).map(follow);
  s.place(x=>streamLevel(campus.x+x/k)*k);
  for (const line of streams) s.ribbon(line,-28,28,.45,WATER);
  s.place((x,y)=>groundHeight(campus.x+x/k,campus.y+y/k)*k,true);
  for (const line of streams) {
    s.ribbon(line,-40,-24,.8,PATCH,3);
    s.ribbon(line,24,40,.8,PATCH,3,[1,-1]);
  }
  for (const loop of lines(crops)) s.fill([follow(loop)],.25,PATCH,1);
  s.place();
  landscape(s,at,k,all.wood);
  lakeside(s,at,k);
  return s;
}

// Alternate exterior with its own shoreside landing, kept out of the
// book's underground arrival route and cutaway geometry.
export function film() {
  const s=shapes(68000), k=1/campus.scale, all=standing(true);
  const at=(x,y)=>[(x-campus.x)*k,(y-campus.y)*k];
  filmArchitecture(s,all);
  s.place(lakeLevel*k);
  for (const [x,y,turn,w,h,kind] of all.house) {
    if (kind==='pier') dwelling(s,...at(x,y),w*k,h*k,turn,kind,0);
  }
  s.place();
  // The standing stones. Their tone tells the shader to leave them bare of turf and snow.
  all.stone.forEach(([x,y], i) => {
    s.place(surface(x,y)*k);
    s.lathe(...at(x,y),[[9,-4],[8,26],[5,38],[0,41]],5,ROCK,100+i,41,(j, ring) => .8+.4*chance(i*7+j+ring*3));
  });
  return s;
}

// Keep only the active floor on the GPU. The cut has its own stone, timber
// and tiled floors, with the illustrated plan left in place for hit testing.
export function level(cut) {
  const {z,walls}=cut;
  const s=shapes(48000);
  const outer=walls.filter(([,w])=>w>10).flatMap(([d])=>trace(d));
  const {hidden,lighting,flames}=floors(s,{...cut,trace},outer,circle);
  const indoorCount=s.faces.length/9;
  if (z===0) frontSteps(s);
  if (z<0) {
    s.ring(pit,z,0,EARTH);
    s.fill([pit,...outer],z,EARTH);
  }
  for (const [x,y,r,height,key] of towers) {
    const low=key==='gryffindor-tower' ? eaves : 0;
    if (z>low && height>z) s.face(CUT,circle(x,y,r).map(p=>[...p,z-1]),[0,0,1]);
  }
  return {faces:s.faces,hidden,indoorCount,lighting,flames};
}

// Cut the exterior mesh once on a floor change. At room scale, discarding
// the concealed roofs per pixel can shade the same screen dozens of times.
function sliceBody(mesh,height) {
  const structure=[],details=[];
  for (let i=0;i<mesh.length;i+=27) {
    const out=mesh[i+6]<2.5 ? structure : details;
    const a=mesh[i+2], b=mesh[i+11], c=mesh[i+20];
    if (Math.max(a,b,c)<=height) {
      for (let j=i;j<i+27;j++) out.push(mesh[j]);
    } else if (Math.min(a,b,c)<height) {
      const strip=[];
      for(let j=0;j<3;j++) {
        const u=i+j*9,v=i+((j+1)%3)*9;
        const low=mesh[u+2]-height,high=mesh[v+2]-height;
        if(low<=0) strip.push(mesh.slice(u,u+9));
        if(low*high<0) {
          const t=low/(low-high), mid=[];
          for(let d=0;d<9;d++) mid.push(mesh[u+d]*(1-t)+mesh[v+d]*t);
          strip.push(mid);
        }
      }
      for(let j=2;j<strip.length;j++) out.push(...strip[0],...strip[j-1],...strip[j]);
    }
  }
  return {structure: new Float32Array(structure),details: new Float32Array(details)};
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
const light = sunView([-150,1590],[-240,1050],[footing-20,1180]);
const wide = sunView([-3300,4950],[-1950,3900],[footing-20,1250]);
// Nothing of the grounds hangs over the cutting, or shades it, when the cellars are laid open.
const overPit = (m, xy) => `sunk > .5 && ${m} > 8.5 && ${m} < 29.5 && all(greaterThan(${xy},vec2(${pit[0]}))) && all(lessThan(${xy},vec2(${pit[2]})))`;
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

const projection = `${inputs}
uniform mat4 view;
out vec3 at, facing, stuff;
void main() { at = point; facing = normal; stuff = kind; gl_Position = view*vec4(point,1.); }`;
const noiseFunctions=`float hash(vec2 p) {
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
`;
const surfaces = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
precision highp sampler2DArray;
uniform vec3 eye;
uniform float cut, base, indoors, sunk, night, snow, airScale;
uniform highp sampler3D hearths;
uniform mat4 light, wide;
uniform sampler2DShadow shade, range;
uniform sampler2DArray skin;
in vec3 at, facing, stuff;
out vec4 colour;
const vec3 SUN = normalize(vec3(${sun}));
const float STOREY = ${storey}., EAVES = ${eaves}.;
const float WATERLINE = ${lakeLevel/campus.scale}.;
${SKINS.map((name, i) => `const float ${name.toUpperCase()} = ${i}.;`).join(' ')}


${noiseFunctions}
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
`;

// Interior fragments are opaque. Their smaller shader can use early depth
// testing, even when a whole wing and the terrain lie behind the camera ray.
const interiors = [projection,`${surfaces}
${interiorMaterials}
void main() {
  float m=floor(stuff.x+.05);
  vec3 n=normalize(facing);
  if (abs(n.z)>.999) q=at.xy;
  else {
    vec2 axis=normalize(vec2(-n.y,n.x));
    q=vec2(dot(at.xy,axis),at.z/max(.2,sqrt(1.-n.z*n.z)));
  }
  qx=dFdx(q); qy=dFdy(q); ax=dFdx(at); ay=dFdy(at);
  float grain=max(abs(qx.x)+abs(qy.x),abs(qx.y)+abs(qy.y));
  float footprint=max(length(dFdx(stuff.yz)),length(dFdy(stuff.yz)));
  if (dot(n,eye)<0.) n=-n;
  colour=vec4(roomSurface(int(m),int((stuff.x-m)*25.+.5),n,grain,footprint),1.);
}`];

const coordinates=`
  // Coordinates on the face: u runs level, v runs up the wall or the slope.
  bool level = abs(flat_.z) > .999;
  vec3 along = level ? vec3(1,0,0) : normalize(vec3(-flat_.y,flat_.x,0));
  vec3 rise = level ? vec3(0,1,0) : normalize(cross(along,flat_))*sign(cross(along,flat_).z+1e-6);
  float u = dot(at.xy,along.xy), v = level ? at.y : at.z/max(.2,sqrt(1.-flat_.z*flat_.z));
  float grain = max(fwidth(u),fwidth(v)), soft = grain*.7+.01;
  q = vec2(u,v); qx = dFdx(q); qy = dFdy(q); ax = dFdx(at); ay = dFdy(at);
  // The same for the two numbers a face carries.
  vec2 sx = dFdx(stuff.yz), sy = dFdy(stuff.yz);
  // Ground normals point up even at a grazing angle. Flipping them
  // against the camera axis draws dark bands across the near slopes.
  bool outside = m == 17. || (m >= 20. && m <= 23.);
  vec3 face = outside || dot(flat_,eye) > 0. ? flat_ : -flat_;
  vec3 n = face, c, glow = vec3(0);
  float gloss = 0., occlusion = 1., height = at.z-base;`;
// Opaque walls and roofs go first. A pass without discards lets the GPU
// reject hidden fragments before shading the many layers of stone.
const backdrop = [projection,`${surfaces}
void main() {
  float m=floor(stuff.x+.05), edge=1.;
  vec3 flat_=normalize(facing);
${coordinates}
${stonework}
${exposure}
}`];

const painter = [projection,`${surfaces}
uniform vec2 boatLamps[3];
${terrainMaterials}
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
  // The model thins out towards the margin of the sheet, where the drawn map shows through.
  float edge = 1.;
  if (m > 8.5) {
    vec2 rim = min(at.xy-vec2(${sheet.slice(0,2)}),vec2(${sheet.slice(2)})-at.xy);
    float margin = min(rim.x,rim.y);
    if (margin < 500.) edge = smoothstep(0.,1.,(margin-120.+240.*(fbm(at.xy/160.)-.5))/260.);
    if (edge < .004) discard;
  }
${coordinates}
  if (m < 2.5 || m > 5.5 && m < 8.5) {
    if (m > 7.5 && at.z > EAVES+8. && fract(u/26.) > .56) discard;
${stonework}
  } else if (m < 3.5) {
    c = vec3(.19,.13,.09)*(.8+.4*noise(at.xy*.9));
  } else if (m < 4.5) {
    // Bedrock on the sides of the cutting, packed earth on its floor.
    c = level ? mix(laid(ROCK,260.),laid(GRAVEL,160.),.12+.23*noise(at.xy/89.))*
      (base < -60. ? vec3(.43,.53,.57) : vec3(.67,.62,.55)) : bedrock(n);
    if (!level) occlusion = mix(.68,1.,smoothstep(0.,65.,height+(indoors>.5 ? 0. : -WATERLINE)));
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
      c = mix(c,c*vec3(.62,.7,.5),.6*(1.-smoothstep(0.,9.,at.z-WATERLINE))*smoothstep(.3,.7,fbm(q/14.)));
      occlusion = mix(.6,1.,smoothstep(0.,14.,at.z-WATERLINE));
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
    glow=glass*lamp*warm*(.37+.36*y+night*.22);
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
    // Scattered boulders, the standing stones and the cave above the village.
    float high = (at.z-WATERLINE)/stuff.z, rough = fbm(at.xy/31.+stuff.y), wild = step(stuff.y,50.);
    c = wrapped(ROCK,170.,flat_)*(.78+.44*cloud(at/9.));
    c = mix(c,laid(GRASS,119.)*.9,wild*(1.-smoothstep(.08,.34,high+rough*.22)));
    n = normalize(n+(vec3(cloud(at/7.),cloud(at.yzx/7.),.5)-.5)*.72);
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
    c = roadbed(n,max(abs(sx.y),abs(sy.y)));
  } else if (m < 21.5) {
    c = terrain(n,occlusion,gloss);
  } else if (m < 22.5) {
    c = water(n,gloss);
    if (night>.5 && abs(at.z-WATERLINE)<2.) {
      // The glint below each bow lantern stretches towards the eye.
      vec2 dir=eye.xy/(length(eye.xy)+.0001);
      float wave=noise(at.xy*.57)+noise(at.xy*.18)-1.;
      float reflection=0.;
      for (int i=0;i<3;i++) {
        vec2 d=at.xy-boatLamps[i];
        float side=dot(d,vec2(-dir.y,dir.x));
        float along=dot(d,dir);
        float spread=11.+.06*max(along,0.);
        float ray=exp(-abs(side+16.*wave)/spread-abs(along-42.)*.012);
        reflection+=ray*smoothstep(-5.,11.,along)*smoothstep(-.08,.54,wave);
      }
      glow+=vec3(1.,.464,.085)*reflection;
      glow+=vec3(.114,.237,.33)*smoothstep(.48,.78,wave)*.35;
    }
  } else if (m < 23.5) {
    // Ground that is tended: mown lawn, a crop in rows, sand, a shingle beach,
    // a painted line, tilled earth, the turf of the pitch, paving and trodden earth.
    vec2 p = at.xy;
    vec2 furrows=vec2(.454,.891);
    float row = dot(p,furrows);
    float footprint=max(abs(dot(ax.xy,furrows)),abs(dot(ay.xy,furrows)));
    c = stuff.y < .5 ? laid(LAWN,70.)*vec3(.9,.98,.8)*(.97+.05*step(.5,fract(row/44.))) :
      stuff.y < 1.5 ? cultivated(p,row,footprint,true,n) :
      stuff.y < 2.5 ? laid(GRAVEL,90.)*vec3(1.08,1.04,.95) :
      stuff.y < 3.5 ? mix(laid(SHORE_MOSS,122.)*1.11,laid(PEBBLE,64.),smoothstep(-.93,.1,stuff.z+.63*(noise(p/13.)-.5))) :
      stuff.y < 4.5 ? vec3(.93,.93,.88) :
      stuff.y < 5.5 ? cultivated(p,row,footprint,false,n) :
      stuff.y < 6.5 ? laid(LAWN,70.)*(.94+.08*step(.5,fract(row/50.))+.08*noise(p/88.)) :
      stuff.y < 7.5 ? laid(COBBLE,50.) : mix(laid(SOIL,80.)*vec3(1.4,1.36,1.23),laid(TRACK,115.)*.92,.17+.45*noise(p/69.));
    if (stuff.y>2.5 && stuff.y<3.5) {
      // A beach becomes the foot of the cliff on a steep bank.
      if (flat_.z<.92) {
        vec3 rock=bedrock(n);
        c=mix(rock,c,smoothstep(.68,.92,flat_.z));
      }
      c*=mix(.72,1.,smoothstep(.0,12.,at.z-WATERLINE));
      gloss=.14;
    }
  } else if (m < 24.5) {
    // Cloth: the chequers of the four houses, sailcloth sewn in panels, and the stripes of the pavilion.
    vec3 field = index < 1.5 ? vec3(.55,.09,.08) : index < 2.5 ? vec3(.1,.33,.18) : index < 3.5 ? vec3(.1,.2,.45) : vec3(.85,.66,.13);
    vec3 trim = index < 1.5 ? vec3(.83,.62,.2) : index < 2.5 ? vec3(.72,.74,.76) : index < 3.5 ? vec3(.6,.42,.2) : vec3(.1,.1,.1);
    c = index < 4.5 ? mix(field,trim,mod(floor(u/22.)+floor(at.z/22.),2.)) :
      index < 5.5 ? vec3(.5,.2,.15)*(.75+.25*smoothstep(0.,1.5,abs(fract(u/22.)-.5)*22.)) :
      mix(vec3(.55,.1,.08),vec3(.85,.66,.2),step(.8,fract(u/15.)));
    c = mix(c,vec3(.48,.409,.31),.17);
    c *= (.91+.09*sin(u*.9+at.z*.1))*(.85+.3*noise(q*.3));
  } else if (m > 28.5) {
    vec3 stem=mix(vec3(.18,.25,.09),vec3(.54,.53,.21),stuff.y);
    vec3 tip=stuff.y>.96 ? vec3(.93,.69,.24) : stuff.y<.12 ? vec3(.63,.33,.47) : vec3(.73,.75,.35);
    c=mix(stem*.64,stem*1.21,stuff.z);
    c=mix(c,tip,smoothstep(.67,1.,stuff.z));
    n=normalize(face+vec3(0,0,.72));
  } else if (m > 27.5) {
${glazing}
  } else if (m > 25.5) {
    c = bedrock(n);
  } else {
    // Paint and metal: scarlet, black, gilt, sky blue, steel, pumpkin, terracotta, lead, maroon, cream, reed and tarred timber.
    c = index < .5 ? vec3(.62,.07,.07) : index < 1.5 ? vec3(.07,.07,.08) : index < 2.5 ? vec3(.83,.62,.2) :
      index < 3.5 ? vec3(.6,.74,.88) : index < 4.5 ? vec3(.5,.52,.55) : index < 5.5 ? vec3(.88,.48,.12)*(.8+.2*abs(sin(atan(flat_.y,flat_.x)*6.))) :
      index < 6.5 ? vec3(.7,.4,.28) : index < 7.5 ? vec3(.3,.31,.33) : index < 8.5 ? vec3(.4,.06,.06) :
      index < 9.5 ? vec3(.9,.85,.7) : index < 10.5 ? vec3(.5,.56,.26) : vec3(.2,.15,.11);
    gloss = index < 4.5 ? .5 : 0.;
    if (index>11.5) glow=vec3(1.78,.8,.19);
  }

${exposure}
}`];

// Warm haloes share the depth of their source. A flame behind a wall
// cannot shine through it. Keep the alpha mask for picking unchanged.
const candlelight=[`${inputs}
uniform mat4 view;
uniform float scale, power;
out vec3 radiance;
void main() {
  gl_Position=view*vec4(point,1.);
  gl_PointSize=normal.x*scale/max(.1,gl_Position.w);
  radiance=power*kind*normal.y*smoothstep(2.,10.,gl_PointSize);
}`,`#version 300 es
precision highp float;
in vec3 radiance;
out vec4 colour;
void main() {
  vec2 p=gl_PointCoord*2.-1.;
  float t=max(0.,1.-length(p));
  colour=vec4(radiance*t*t*t,0.);
}`];

// Smooth thin outlines after the material pass. Resolving colour once is
// cheaper than multisampling the entire landscape. Alpha is also the hit
// mask, so it must always come from the original centre pixel.
const smoothEdges = [`#version 300 es
void main() {
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(p*2.-1.,0.,1.);
}`,`#version 300 es
precision highp float;
uniform sampler2D picture;
${contactShade}
out vec4 colour;
${noiseFunctions}
${skyLight}
float luma(vec3 c) { return dot(c,vec3(.25,.62,.13)); }
void main() {
  vec2 texel=1./vec2(textureSize(picture,0));
  vec2 p=gl_FragCoord.xy*texel;
  vec4 mid=texture(picture,p);
  colour=mid;
  if (mid.a<.96) {
    float show=max(max(snow,night),1.-smoothstep(.36,.56,eye.z));
    if (show>0.) {
      float a=show*(1.-mid.a)*.992;
      colour+=vec4(skyAt(p)*a,a);
      colour.a=min(colour.a,254./255.);
    }
    return;
  }
  if (scale>0. && mid.a>.994) colour.rgb*=contact(p,texel);
  if (night>.5) {
    vec3 small=textureLod(picture,p,3.).rgb;
    vec3 halo=textureLod(picture,p,5.).rgb;
    float shine=max(0.,small.r-small.b-.08)+max(0.,halo.r-halo.b-.045);
    colour.rgb+=vec3(.39,.206,.071)*shine;
  }
  float nw=luma(textureOffset(picture,p,ivec2(-1,1)).rgb);
  float ne=luma(textureOffset(picture,p,ivec2(1,1)).rgb);
  float sw=luma(textureOffset(picture,p,ivec2(-1,-1)).rgb);
  float se=luma(textureOffset(picture,p,ivec2(1,-1)).rgb);
  float low=min(min(nw,ne),min(sw,se)), high=max(max(nw,ne),max(sw,se));
  if (high-low<max(.08,.18*high)) return;
  vec2 axis=vec2(nw+ne-sw-se, nw+sw-ne-se);
  vec2 stepUV=texel*clamp(axis/(min(abs(axis.x),abs(axis.y))+.09),vec2(-4.),vec2(4.));
  vec4 a=textureLod(picture,p+stepUV*.17,0.)+textureLod(picture,p-stepUV*.17,0.);
  vec4 b=textureLod(picture,p+stepUV*.5,0.)+textureLod(picture,p-stepUV*.5,0.);
  vec3 soft=(a.rgb+b.rgb)/max(a.a+b.a,.01);
  if (luma(soft)<low || luma(soft)>high) soft=a.rgb/max(a.a,.01);
  colour.rgb+=.82*(soft*mid.a-mid.rgb);
}`];

// Resolves to null where there is no WebGL 2 or a photograph is missing: the page then only tips the map.
export async function createModel(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, preserveDrawingBuffer: true });
  // A route can restore a 3D view while the browser still owns a lost
  // context. Wait for webglcontextrestored before compiling any shaders.
  if (!gl || gl.isContextLost()) return null;
  // Start the local requests before compiling and tessellating the scene.
  const pictures = Promise.all(SKINS.map(name => {
    const image = new Image();
    image.src = new URL(`../assets/textures/${name}.webp`,import.meta.url);
    return image.decode().then(() => image);
  })).catch(() => null);
  const build = ([vertex, fragment]) => {
    const program = gl.createProgram();
    for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    const at=Object.create(null);
    return {program,set:name=>name in at ? at[name] : at[name]=gl.getUniformLocation(program,name)};
  };
  const cast=build(caster), paint=build(painter), under=build(backdrop);
  const rooms=build(interiors), lamps=build(candlelight), finish=build(smoothEdges);
  for (const {program} of [under,paint,rooms,lamps,cast,finish]) {
    if (gl.getProgramParameter(program,gl.LINK_STATUS)) continue;
    for (const shader of gl.getAttachedShaders(program) ?? []) {
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    }
    return null;
  }
  const load = list => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,list instanceof Float32Array ? list : new Float32Array(list),gl.STATIC_DRAW);
    return { buffer, count: list.length/9 };
  };
  const send = ({ buffer }, first, count, mode=gl.TRIANGLES) => {
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for (let i = 0; i < 3; i++) gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12);
    gl.drawArrays(mode,first,count);
  };
  for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
  const architecture=mesh=>{
    const sorted=new Float32Array(mesh.length);
    let front=0, back=mesh.length;
    for (let i=0;i<mesh.length;i+=27) {
      const opaque=mesh[i+6]<2.5;
      if (!opaque) back-=27;
      sorted.set(mesh.subarray(i,i+27),opaque ? front : back);
      if (opaque) front+=27;
    }
    return {...load(sorted),opaque:front/9};
  };
  const {faces:outside, lights:mainLamps, pools:mainPools}=castle(), body=architecture(outside);
  const {faces:ground, lights:lampsByLake, pools:lakePools, boatLamps}=grounds(), scene=load(ground);
  const {faces:screen, lights:filmLamps, pools:filmPools}=film(), stage=architecture(screen);
  const glowMain=load([...mainLamps,...lampsByLake]), glowFilm=load([...filmLamps,...lampsByLake]);
  gl.useProgram(paint.program);
  gl.uniform2fv(paint.set('boatLamps[0]'),boatLamps);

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
  const skins = await pictures;
  if (!skins || gl.isContextLost() || !gl.isProgram(paint.program)) return null;
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY,gl.createTexture());
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.log2(GRAIN)+1,gl.RGBA8,GRAIN,GRAIN,skins.length);
  skins.forEach((image, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,GRAIN,GRAIN,1,gl.RGBA,gl.UNSIGNED_BYTE,image));
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  // Ground seen aslant stays sharp where the card can afford it.
  const keen = gl.getExtension('EXT_texture_filter_anisotropic');
  if (keen) gl.texParameterf(gl.TEXTURE_2D_ARRAY,keen.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(keen.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));

  // The two-channel contact shade and warm lighting of the current floor.
  gl.activeTexture(gl.TEXTURE4);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.RG8,lightWidth,lightHeight);
  for (const [key,value] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D,key,value);

  // The two exteriors share one small lighting volume. Refill it only
  // when the reader switches castles in winter or after dark.
  gl.activeTexture(gl.TEXTURE5);
  gl.bindTexture(gl.TEXTURE_3D,gl.createTexture());
  gl.texStorage3D(gl.TEXTURE_3D,1,gl.R8,...fieldSize);
  for (const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D,key,gl.LINEAR);
  let lastPools;
  // Keep depth beside colour until the final pass. The browser surface
  // needs no second depth buffer and retains the original picking alpha.
  const frame=gl.createFramebuffer(), depth=gl.createTexture();
  gl.activeTexture(gl.TEXTURE6);
  gl.bindTexture(gl.TEXTURE_2D,depth);
  for (const [key,value] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D,key,value);
  const picture=gl.createTexture();
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D,picture);
  for (const [key,value] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D,key,value);
  let previousWidth=0,previousHeight=0;
  function target() {
    gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
    if (canvas.width!==previousWidth || canvas.height!==previousHeight) {
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,canvas.width,canvas.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,picture,0);
      gl.activeTexture(gl.TEXTURE6);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,canvas.width,canvas.height,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
      gl.activeTexture(gl.TEXTURE3);
      previousWidth=canvas.width;
      previousHeight=canvas.height;
    }
  }
  function resolve(eye,night,snow,width,height,reach,scale) {
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,night ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (night) gl.generateMipmap(gl.TEXTURE_2D);
    gl.useProgram(finish.program);
    gl.uniform1i(finish.set('picture'),3);
    gl.uniform1i(finish.set('depths'),6);
    gl.uniform1f(finish.set('focal'),reach*ratio);
    gl.uniform1f(finish.set('scale'),scale*ratio);
    gl.uniform1f(finish.set('night'),night);
    gl.uniform1f(finish.set('snow'),snow);
    gl.uniform3fv(finish.set('eye'),eye);
    gl.uniform2f(finish.set('field'),width/reach,height/reach);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
  }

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
    draw(matrix, width, height, reach, cut, scenery='day') {
      const night=Number(scenery==='night'), snow=Number(scenery==='snow');
      const pools=cut===null ? filmPools : mainPools;
      if ((night || snow) && lastPools!==pools) {
        gl.activeTexture(gl.TEXTURE5);
        gl.texSubImage3D(gl.TEXTURE_3D,0,0,0,0,...fieldSize,gl.RED,gl.UNSIGNED_BYTE,lightField([...pools,...lakePools]));
        gl.activeTexture(gl.TEXTURE3);
        lastPools=pools;
      }
      ratio = Math.min(devicePixelRatio,2);
      if (canvas.width !== Math.round(width*ratio) || canvas.height !== Math.round(height*ratio)) {
        canvas.width = Math.round(width*ratio);
        canvas.height = Math.round(height*ratio);
      }
      if (cut && floor?.id !== cut.id) {
        gl.deleteBuffer(floor?.buffer);
        gl.deleteBuffer(floor?.lights.buffer);
        gl.deleteBuffer(floor?.mass?.buffer);
        gl.deleteBuffer(floor?.details?.buffer);
        const { faces, hidden, indoorCount, lighting, flames } = level(cut);
        gl.activeTexture(gl.TEXTURE4);
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,lightWidth,lightHeight,gl.RG,gl.UNSIGNED_BYTE,lighting);
        gl.activeTexture(gl.TEXTURE3);
        floor = { ...load(faces), hidden, indoorCount, id: cut.id, lights:load(flames) };
        if (cut.z>0) {
          const {structure,details}=sliceBody(outside,cut.z);
          floor.mass=load(structure);
          floor.details=load(details);
        }
      }
      if (shaded !== (cut ? cut.id : cut)) {
        shaded = cut ? cut.id : cut;
        cast_(cut);
      }
      target();
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // Leave enough depth in front of the camera to see the near lawn
      // from a low office window on a tall, narrow screen.
      const view = new DOMMatrix([2/width,0,0,0, 0,-2/height,0,0, 0,0,-.32/reach,0, -1,1,.68,1]).multiply(matrix);
      const look = Math.hypot(matrix.m13,matrix.m23,matrix.m33), z = cut ? cut.z : 1e9;
      const eye=[matrix.m13/look,matrix.m23/look,matrix.m33/look];
      const camera=pass=>{
        gl.useProgram(pass.program);
        gl.uniform3fv(pass.set('eye'),eye);
        gl.uniform1f(pass.set('night'),night);
        gl.uniform1f(pass.set('snow'),snow);
        gl.uniform1i(pass.set('hearths'),5);
        gl.uniform1f(pass.set('airScale'),Math.min(1,reach/(look*4100)));
        gl.uniformMatrix4fv(pass.set('view'),false,view.toFloat32Array());
        gl.uniformMatrix4fv(pass.set('light'),false,light);
        gl.uniformMatrix4fv(pass.set('wide'),false,wide);
        gl.uniform1i(pass.set('range'),1);
        gl.uniform1i(pass.set('skin'),2);
      };
      if (cut) {
        camera(rooms);
        gl.uniform1i(rooms.set('illumination'),4);
        gl.uniform1f(rooms.set('base'),z);
        gl.disable(gl.BLEND);
        send(floor,0,floor.indoorCount);
        gl.enable(gl.BLEND);
      }
      camera(paint);
      gl.uniform1f(paint.set('cut'),1e9);
      gl.uniform1f(paint.set('sunk'),z < 0 ? 1 : 0);
      gl.uniform1f(paint.set('base'),0);
      gl.uniform1f(paint.set('indoors'),0);
      if (z > 0) {
        // Where a cap of the castle lies in the plane of the open floor, the floor wins.
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(1,1);
        gl.uniform1f(paint.set('cut'),z);
        if (cut) {
          camera(under);
          send(floor.mass,0,floor.mass.count);
          camera(paint);
          send(floor.details,0,floor.details.count);
        } else {
          const castle=cut===null ? stage : body;
          camera(under);
          gl.disable(gl.BLEND);
          send(castle,0,castle.opaque);
          gl.enable(gl.BLEND);
          camera(paint);
          send(castle,castle.opaque,castle.count-castle.opaque);
        }
        gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.uniform1f(paint.set('cut'),1e9);
      }
      send(scene,0,scene.count);
      gl.uniform1f(paint.set('base'),cut ? z : 0);
      gl.uniform1f(paint.set('indoors'),1);
      if (cut) send(floor,floor.indoorCount,floor.count-floor.indoorCount);
      const lights=cut ? floor.lights : cut===null ? glowFilm : glowMain;
      if (lights.count) {
        gl.useProgram(lamps.program);
        gl.uniformMatrix4fv(lamps.set('view'),false,view.toFloat32Array());
        gl.uniform1f(lamps.set('scale'),look*ratio);
        gl.uniform1f(lamps.set('power'),cut ? 1 : night ? .96 : .27);
        gl.depthMask(false);
        gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE);
        send(lights,0,lights.count,gl.POINTS);
        gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ZERO);
        gl.depthMask(true);
      }
      resolve(eye,night,snow,width,height,reach,cut ? 0 : look);
    },
    // Whether something standing, and not only the ground or a shadow, covers a point of the canvas box.
    hit(x, y) {
      const pixel = new Uint8Array(4);
      gl.readPixels(Math.round(x*ratio),canvas.height-1-Math.round(y*ratio),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
      return pixel[3] === 255;
    },
  };
}
