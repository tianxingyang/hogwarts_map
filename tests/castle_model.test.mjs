#!/usr/bin/env node
// Self-check for the geometry of the castle in relief: node tests/castle_model.test.mjs
import assert from 'node:assert/strict';
import { castlePlan, towers, towerTops } from '../js/castle-plan.js';
import { fieldSize, lightField } from '../js/castle-light.js';
import { CLOCK, LAMP, ROSE, TIMBER, TRACERY } from '../js/masonry.js';
import { castle, course, dwelling, film, grounds, level, shapes, storey, trace } from '../js/castle-model.js';
import { campus, renderSurvey, standing } from '../js/survey.js';
import { lakeLevel, surface } from '../js/relief.js';

const area = faces => {
  let sum = 0;
  for (let i = 0; i < faces.length; i += 27) {
    const [ax,ay,,,,,,,, bx,by,,,,,,,, cx,cy] = faces.slice(i,i+27);
    sum += Math.abs((bx-ax)*(cy-ay)-(cx-ax)*(by-ay))/2;
  }
  return sum;
};

const runs = trace('M0 0H10V10L5 15H0ZM20 0V5');
assert.deepEqual(runs.map(run => [...run]), [[[0,0],[10,0],[10,10],[5,15],[0,15]],[[20,0],[20,5]]]);
assert.equal(runs[0].closed, true);
assert.equal(runs[1].closed, undefined);

// A road curves through its control points: T carries on from Q, and S from C, turned about.
const bends = course('M0 0Q120 120 240 0T480 0L500 0M0 0C0 120 120 120 120 0S240 -120 240 0');
const passes = (line, px, py) => line.some(([x,y]) => Math.hypot(x-px,y-py) < 1e-6);
assert.deepEqual(bends[0].at(-1), [500,0]);
assert.ok(passes(bends[0],120,60), 'Q rises to 60');
assert.ok(passes(bends[0],360,-60), 'T falls to -60');
assert.ok(passes(bends[1],180,-90), 'S falls to -90');
// A strip 10 long and 4 wide has a top of area 40.
const strip = shapes();
strip.ribbon([[0,0],[5,0],[10,0]],-2,2,3,20,1,[-1,1],true);
const lid = [];
for (let i = 0; i < strip.faces.length; i += 9) if (strip.faces[i+5] === 1) lid.push(...strip.faces.slice(i,i+9));
assert.equal(area(lid), 40);

// A pentagon of area 137.5 with a 2 by 3 hole.
const s = shapes();
s.fill([runs[0],[[2,2],[4,2],[4,5],[2,5]]],0,1);
assert.equal(area(s.faces), 137.5-6);

// A wall 100 long and 10 thick with one 30 wide door leaves 80 of wall top, counting the square ends.
const b = shapes();
b.bar([0,0],[100,0],10,0,5,[[50,0,15]]);
const tops = [];
for (let i = 0; i < b.faces.length; i += 9) if (b.faces[i+6] === 3) tops.push(...b.faces.slice(i,i+9));
assert.equal(area(tops), 800);

for (const id of ['deep','dungeon','1f','2f','5f','8f','towers']) {
  const { solid } = castlePlan(id);
  assert.ok(solid.walls.length || id === 'towers', id+' has walls');
  const { faces, hidden } = level({ z: storey, ...solid });
  assert.ok(hidden > 0 && hidden < faces.length/9, id+' has both screens and walls');
  assert.ok(faces.every(Number.isFinite), id+' is finite');
}
const whole = castle();
assert.ok(whole.faces.every(Number.isFinite));
assert.equal(whole.faces.length % 27, 0);

// Listing what the survey draws leaves its drawing as it was.
const drawn = renderSurvey(), all = standing();
assert.equal(renderSurvey(), drawn);
for (const kind of ['oak','pine','peak','reed']) assert.equal(drawn.match(RegExp(`#land-${kind}"`,'g')).length, all[kind].length, kind);
assert.deepEqual(['house','stand','hoop','glass','ship','boat','road','wood','pumpkin'].map(kind => all[kind].length), [57,12,6,4,1,3,8,15,30]);
for (const kind of ['pitch','patch','paddock','arena','platform','bridge','cave']) assert.equal(all[kind].length, 1, kind);
// Every shop, hut, lodge and carriage is told apart from the plain houses of the village.
assert.equal(all.house.filter(house => house[5]).length, 27);
for (const part of ['boathouse','pier']) {
  const landings = all.house.filter(house=>house[5]===part);
  assert.equal(landings.length,1);
  assert.ok(landings[0][0]>2500,'Only the station has a '+part);
}
assert.deepEqual(all.road.map(road => Boolean(road[2])), [false,false,false,false,false,true,true,false]);
// A house set out about a turned group stands where the group puts it.
assert.ok(all.house.some(([x,y,turn]) => Math.abs(x-1370.16)<.01 && Math.abs(y-1501.86)<.01 && turn===6));
// The pumpkins lie inside their bed, which is turned 6 degrees about 1310, 1090.
for (const [x,y] of all.pumpkin) {
  const c = Math.cos(6*Math.PI/180), sn = Math.sin(6*Math.PI/180), lx = (x-1310)*c+(y-1090)*sn, ly = (y-1090)*c-(x-1310)*sn;
  assert.ok(Math.abs(lx) < 114 && Math.abs(ly) < 68, 'pumpkin in the patch');
}
const onFilm = standing(true);
assert.deepEqual(['house','tower','span','court','stone'].map(kind => onFilm[kind].length), [13,9,5,4,9]);
assert.equal(onFilm.house.filter(house=>house[5]==='boathouse').length,1);
for (const [x,y,turn,w,h,kind] of onFilm.house.filter(h=>h[5])) {
  const c=Math.cos(turn*Math.PI/180), s=Math.sin(turn*Math.PI/180);
  for (const u of [-w/2,w/2]) for (const v of [-h/2,h/2]) {
    assert.equal(surface(x+u*c-v*s,y+u*s+v*c),lakeLevel,kind+' runs into the cliff');
  }
}
// Sample each drum at its 24 actual wall corners. The lowest masonry there
// must meet the ground, including on the steep side of the inlet.
function checkFootings(mesh,drums) {
  const low=new Map(), key=(x,y)=>x.toFixed(3)+','+y.toFixed(3);
  for (let i=0;i<mesh.length;i+=9) {
    if (mesh[i+2]>0) continue;
    const k=key(mesh[i],mesh[i+1]);
    low.set(k,Math.min(low.get(k)??Infinity,mesh[i+2]));
  }
  for (const [x,y,r] of drums) for (let n=0;n<24;n++) {
    const a=n*Math.PI/12, u=x+r*Math.cos(a), v=y+r*Math.sin(a);
    const ground=surface(campus.x+u*campus.scale,campus.y+v*campus.scale);
    assert.ok(low.get(key(u,v))*campus.scale<=ground+.01,'Unsupported tower at '+key(u,v));
  }
}
const stage=film();
// Tower labels must follow the apex, not a shared estimate for every
// crown. The telescope stair is deliberately off the drum's centre.
for (const {key,x,y,altitude} of towerTops) {
  let top=-Infinity;
  for (let j=0;j<whole.faces.length;j+=9) {
    const dx=campus.x+whole.faces[j]*campus.scale-x, dy=campus.y+whole.faces[j+1]*campus.scale-y;
    if (Math.hypot(dx,dy)<4) top=Math.max(top,whole.faces[j+2]*campus.scale);
  }
  assert.ok(Math.abs(top-altitude)<.01,key+' marker should meet tip, got '+top+' vs '+altitude);
}
for (const [name,mesh] of [['book',whole],['film',stage]]) {
  const materials=new Set();
  for (let j=0;j<mesh.faces.length;j+=27) {
    materials.add(mesh.faces[j+6].toFixed(2));
    assert.ok(Math.hypot(mesh.faces[j+3],mesh.faces[j+4],mesh.faces[j+5])>0,name+' face has no normal');
  }
  for (const m of [ROSE,CLOCK,LAMP,TRACERY+.04,TRACERY+.08]) {
    assert.ok(materials.has(m.toFixed(2)),name+' missing architectural finish '+m);
  }
  if (mesh===stage) assert.ok(materials.has(TIMBER.toFixed(2)),'timber truss missing');
  assert.ok(mesh.lights.length && mesh.lights.length%9===0 && mesh.lights.every(Number.isFinite));
  assert.ok(mesh.pools.every(p=>p.length===5 && p.every(Number.isFinite) && p[3]>0));
  const light=lightField(mesh.pools);
  assert.equal(light.length,fieldSize[0]*fieldSize[1]*fieldSize[2]);
  assert.ok(light.some(n=>n>128) && light[0]===0,'isolated pools of warm light');
}
checkFootings(whole.faces,towers);
checkFootings(stage.faces,onFilm.tower.map(([x,y,,r])=>[
  (x-campus.x)/campus.scale,(y-campus.y)/campus.scale,r/campus.scale,
]));
for (const kind of ['house','stand','glass','platform','patch','paddock','bridge']) {
  for (const [x,y,turn,w,h] of all[kind]) {
    const c=Math.cos(turn*Math.PI/180), s=Math.sin(turn*Math.PI/180);
    for (const u of [-w/2,w/2]) for (const v of [-h/2,h/2]) {
      const dz=surface(x+u*c-v*s,y+u*s+v*c)-surface(x,y);
      assert.ok(Math.abs(dz)<.5,`${kind} foundation at ${x},${y} out by ${dz}`);
    }
  }
}

// A window set in a wall lies in its plane, half a unit proud, and spans what it was given.
const pane = shapes();
pane.opening([0,0],[40,0],20,5,8,10,0,3);
const corners = [];
for (let i = 0; i < pane.faces.length; i += 9) corners.push(pane.faces.slice(i,i+3));
assert.deepEqual([Math.min(...corners.map(p => p[0])),Math.max(...corners.map(p => p[0]))], [16,24]);
assert.ok(corners.every(p => p[1] === -.5 && p[2] >= 5 && p[2] <= 15));
// A bar 10 long of radius 2 with 16 sides has close to the area of a cylinder and its two ends.
const rod = shapes();
rod.tube([0,0,0],[0,0,10],2,25,16);
let skin = 0;
for (let i = 0; i < rod.faces.length; i += 27) {
  const [a,b,c] = [0,9,18].map(j => rod.faces.slice(i+j,i+j+3)), u = b.map((v, j) => v-a[j]), w = c.map((v, j) => v-a[j]);
  skin += Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])/2;
}
assert.ok(Math.abs(skin-(2*Math.PI*2*10+2*Math.PI*4)) < 3, 'tube area '+skin);
// A fir carries boughs numbered from 0 and a broad-leaved tree sprays numbered from 2: each card shows a whole photograph.
for (const [fir,from] of [[1,0],[0,2]]) {
  const one = shapes(), along = [], across = [];
  one.tree(0,0,30,120,fir,3);
  for (let i = 0; i < one.faces.length; i += 9) if (Math.floor(one.faces[i+6]+.05) === 16) { along.push(one.faces[i+7]); across.push(one.faces[i+8]); }
  assert.deepEqual([Math.min(...along),Math.max(...along),Math.min(...across),Math.max(...across)], [from,from+1,0,1]);
  assert.ok(one.faces.every(Number.isFinite) && Math.max(...one.faces.filter((_, i) => i%9 === 2)) < 125, 'a tree keeps to its height');
}
// A leaning building moves over by the lean for each unit of height, and stands straight again afterwards.
const tower = shapes();
tower.tip(.1,0);
tower.face(1,[[0,0,0],[1,0,0],[1,0,20]],[0,1,0]);
tower.tip();
tower.face(1,[[0,0,0],[1,0,0],[1,0,20]],[0,1,0]);
assert.deepEqual([tower.faces[18],tower.faces[45]], [3,1]);

const landscape=grounds();
assert.equal(landscape.boatLamps.length,all.boat.length*2);
for (const [i,[x,y]] of all.boat.entries()) {
  const dx=landscape.boatLamps[2*i]*campus.scale+campus.x-x;
  const dy=landscape.boatLamps[2*i+1]*campus.scale+campus.y-y;
  assert.ok(Math.abs(Math.hypot(dx,dy)-15)<.01,'light must stay on the bow of boat '+i);
}
for (const [name,built] of [['grounds',landscape],['film',stage]]) {
  assert.ok(built.faces.every(Number.isFinite), name+' is finite');
  assert.equal(built.faces.length % 27, 0);
  // Include the rock footings below the water, all inside the shadow map.
  for (let i = 0; i < built.faces.length; i += 9) {
    const [x,y,z] = built.faces.slice(i,i+3);
    assert.ok(x>-3300 && x<4950 && y>-1950 && y<3900 && z>=lakeLevel/campus.scale-12 && z<1250, name+' stays within the shadow map');
  }
}
// The plain houses of the village are not built alike: each differs in height, in its walling and its shade, or in its roofing.
const looks = new Set(all.house.filter(house => !house[5]).map(([,,turn,w,h], i) => {
  const one = shapes(), stuffs = new Set();
  dwelling(one,0,0,w*2,h*2,turn,undefined,i);
  let top = 0;
  for (let j = 0; j < one.faces.length; j += 9) {
    top = Math.max(top,one.faces[j+2]);
    stuffs.add(one.faces[j+6].toFixed(2)+(Math.floor(one.faces[j+6]) === 14 ? '/'+one.faces[j+7] : ''));
  }
  return Math.round(top)+' '+[...stuffs].sort();
}));
assert.equal(looks.size, 30, 'only '+looks.size+' kinds of house among 30');
console.log('castle model geometry OK:', whole.faces.length/27, 'triangles, grounds', landscape.faces.length/27);
