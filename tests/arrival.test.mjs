// The exterior, route overlays and floor sketches have different scales.
// Check their common anchors and the sight lines in the real mesh.
import assert from 'node:assert/strict';
import { arrivals } from '../js/arrival.js';
import { castle, film, grounds, storey, towers, trace, windowView } from '../js/castle-model.js';
import { castlePlan, doors, outlineAt, roofs } from '../js/castle-plan.js';
import { byKey } from '../js/destinations.js';
import { approaches, course, forecourt, forecourtLevel, harbour, lakeLevel, steps, surface } from '../js/relief.js';
import { campus, shore, shoreSteps, sites, standing } from '../js/survey.js';

const close=(a,b,tolerance=.001)=>assert.ok(Math.abs(a-b)<=tolerance,a+' should equal '+b);
const inside=(loop,px,py)=>loop.reduce((odd,[x,y],i)=>{
  const [tx,ty]=loop[(i+1)%loop.length];
  return (y>py)!==(ty>py) && px<x+(tx-x)*(py-y)/(ty-y) ? !odd : odd;
},false);

const {r1,r2}=arrivals;
assert.deepEqual(r1.map(s=>s.key),['hogsmeade-station','black-lake-landing','lake','cove','cove','cove','doors','doors','entrance','waiting-chamber','hall']);
assert.deepEqual(r2.map(s=>s.key),['hogsmeade-station','carriage-road','carriage-road','main-gates','great-lawn','doors','doors','entrance','hall']);
assert.deepEqual(r1[0].position,r2[0].position);
assert.deepEqual(r1[6].position,r2[5].position);
assert.deepEqual(r1[7].position,r2[6].position);
const [lake]=course(shore);
const survey=standing();
for (const line of ['drive','street','road','wall','landing']) {
  assert.ok(survey.road.some(([d])=>d.includes(approaches[line])),line+' must use the drawn road');
}
for (const list of [r1,r2]) for (const [i,leg] of list.entries()) {
  assert.ok(byKey.has(leg.key) && leg.path.flat().every(Number.isFinite));
  if (i) leg.path[0].forEach((v,k)=>close(v,list[i-1].position[k]));
  if (leg.kind==='water') for (const [x,y,z] of leg.path) {
    assert.ok(inside(lake,x,y),'Boat off the lake at '+[x,y]);
    assert.equal(z,lakeLevel);
    close(z,surface(x,y),.5);
  }
  if (leg.kind==='coach') for (const [x,y,z] of leg.path) {
    assert.ok(!inside(lake,x,y),'Carriage in the lake at '+[x,y]);
    close(z,surface(x,y));
  }
}
for (const leg of [r1[5],r2[4]]) {
  assert.ok(leg.path.every((p,i)=>!i || p[2]>=leg.path[i-1][2]-.001),'The ascent is interrupted at '+leg.title);
}
assert.deepEqual(r1[3].position,[...harbour.mouth,lakeLevel]);
assert.deepEqual(r1[4].position,[...harbour.beach,lakeLevel]);
assert.ok(surface(...harbour.beach)>lakeLevel+40);
assert.ok(inside(forecourt,...r2[4].position));
close(r2[4].position[2],forecourtLevel,.01);
assert.deepEqual(r1[7].position,[campus.x+doors[0]*campus.scale,campus.y+doors[1]*campus.scale,0]);
assert.deepEqual(r1[6].position.slice(0,2),[steps.x,steps.foot]);
close((steps.foot-campus.y)/campus.scale,797);

// Sample every two plan units. A crossing only counts as a doorway when
// the floor's masonry builder itself cuts a gap there.
const ground=castlePlan('1f');
const segments=ground.solid.walls.flatMap(([d,width])=>trace(d).flatMap(line=>
  line.flatMap((a,i)=>{
    const b=line[i+1] ?? (line.closed && line[0]);
    return b ? [[a,b,width]] : [];
  })));
for (const leg of new Set([...r1,...r2].filter(s=>s.inside))) {
  const pts=leg.path.map(([x,y])=>[(x-campus.x)/campus.scale,(y-campus.y)/campus.scale]);
  for (let i=1;i<pts.length;i++) {
    const [x,y]=pts[i-1], [tx,ty]=pts[i], n=Math.ceil(Math.hypot(tx-x,ty-y)/2);
    for (let j=0;j<=n;j++) {
      const u=x+(tx-x)*j/n,v=y+(ty-y)*j/n;
      for (const [[ax,ay],[bx,by],w] of segments) {
        const nearWall=(a,b,t)=>t>=Math.min(a,b)-w/2 && t<=Math.max(a,b)+w/2;
        if (!nearWall(ax,bx,u) || !nearWall(ay,by,v)) continue;
        assert.ok(ground.solid.doors.some(([cx,cy,half])=>Math.hypot(cx-u,cy-v)<half),
          'Footsteps cross a wall at '+[u,v]);
      }
      if (u>=904 && u<=1146) assert.ok([662,704,756,798].every(t=>Math.abs(t-v)>20),'Footsteps cross a table');
    }
  }
}
const pin=(floor,key)=>castlePlan(floor).pins.find(p=>p.key===key);
for (const [a,b] of [[pin('1f','hall'),pin('dungeon','kitchen')],[pin('3f','headmaster-entrance'),pin('8f','headmaster-office')]]) {
  assert.deepEqual([a.x,a.y],[b.x,b.y]);
}
for (let i=1;i<=8;i++) {
  const floor=castlePlan(i+'f'), [shell]=trace(outlineAt(i));
  assert.equal(floor.drawing.includes('data-void="entrance"'),i===2);
  assert.equal(floor.drawing.includes('data-void="hall"'),i===2 || i===3);
  assert.equal(floor.drawing.includes('data-void="library"'),i===5);
  for (const p of floor.pins) {
    if (p.key==='doors') continue;
    assert.ok(inside(shell,p.x,p.y),i+'F '+p.key+' outside its storey');
    for (const [x,y,w,h,turn,last] of roofs) {
      const [dx,dy]=turn ? [p.y-y,x-p.x] : [p.x-x,p.y-y];
      if (dx>0 && dx<w && dy>0 && dy<h) assert.ok(i<=last,p.key+' is above its roof');
    }
  }
}

const walls=castle().faces, land=grounds().faces;
// Compare silhouette ratios rather than pixels from different camera angles.
// Disregard the hidden part of the foundations below the threshold.
const low=[Infinity,Infinity], high=[-Infinity,-Infinity,0];
for (let i=0;i<walls.length;i+=9) {
  if (walls[i+2]<0) continue;
  for (const k of [0,1]) {
    low[k]=Math.min(low[k],walls[i+k]);
    high[k]=Math.max(high[k],walls[i+k]);
  }
  high[2]=Math.max(high[2],walls[i+2]);
}
const span=high[0]-low[0], depth=high[1]-low[1];
close(depth/span,140/220,.04);
close(8*storey/span,55/220,.025);
close(high[2]/span,120/220,.04);
console.log('  OK: castle span, depth, eaves and spire',span,depth,8*storey,high[2]);
const toPlan=([x,y],z=0)=>[(x-campus.x)/campus.scale,(y-campus.y)/campus.scale,z+surface(x,y)/campus.scale];
const [wx,wy,wz]=toPlan(sites['whomping-willow']);
const hut=toPlan(sites['hagrids-hut'],32+57*.46*1.15/campus.scale);
const pitch=toPlan(sites['quidditch-pitch'],2);
const leaves=[];
for (let i=0;i<land.length;i+=27) {
  if (Math.floor(land[i+6])!==16) continue;
  const p=[0,1,2].map(j=>(land[i+j]+land[i+9+j]+land[i+18+j])/3);
  if (Math.hypot(p[0]-wx,p[1]-wy)<99 && p[2]>wz+55) leaves.push(p);
}
assert.equal(leaves.length,60);

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// Two-sided ray against a triangle, clipped to the open segment. Treat
// foliage as solid in the two point checks, a conservative visibility test.
function clear(a,b,mesh=walls) {
  const ray=sub(b,a);
  for (let i=0;i<mesh.length;i+=27) {
    if (Math.max(mesh[i+2],mesh[i+11],mesh[i+20])<Math.min(a[2],b[2])) continue;
    const origin=mesh.slice(i,i+3), e=sub(mesh.slice(i+9,i+12),origin), f=sub(mesh.slice(i+18,i+21),origin);
    const p=cross(ray,f), det=dot(e,p);
    if (Math.abs(det)<1e-8) continue;
    const offset=sub(a,origin), u=dot(offset,p)/det;
    if (u<0 || u>1) continue;
    const q=cross(offset,e), v=dot(ray,q)/det;
    if (v<0 || v+u>1) continue;
    const t=dot(f,q)/det;
    if (t>1e-5 && t<.99999) return false;
  }
  return true;
}
const [gx,gy,r,top]=towers.find(t=>t[4]==='gryffindor-tower');
const samples=[67.5,112.5,157.5,202.5].map(deg=>{
  const a=deg*Math.PI/180;
  const eye=[gx+(r+1)*Math.cos(a),gy+(r+1)*Math.sin(a),top-storey/2];
  return leaves.filter(p=>clear(eye,p)).length;
});
assert.deepEqual(samples,[60,60,60,60]);
for (const [key,target] of [['dormitory',hut],['office',pitch]]) {
  const {eye}=windowView(key);
  assert.ok(clear(eye,target),key+' blocked by the castle');
  assert.ok(clear(eye,target,land),key+' blocked beyond the castle');
}
assert.ok(!clear([918,841,storey*2.5],pitch),'Control ray should hit the neighbouring tower');
console.log('  OK: arrival paths, doorways, floor setbacks, willow samples',samples,'and both window rays');

// Trace across a real viaduct bay. The vault is open below its roadway
// and the neighbouring pier reaches the ground, even from the back.
const stage=film().faces;
const [x0,y0,,x1,y1]=standing(true).span.find(v=>v[6]==='viaduct');
const angle=Math.atan2(y1-y0,x1-x0), cs=Math.cos(angle), sn=Math.sin(angle);
function openSpan(along,z) {
  const x=(x0-campus.x)/campus.scale+cs*along,y=(y0-campus.y)/campus.scale+sn*along;
  return clear([x-46*sn,y+46*cs,z],[x+46*sn,y-46*cs,z],stage);
}
assert.ok(openSpan(350,10),'the viaduct vault must be open');
assert.ok(!openSpan(350,90),'the viaduct must carry a deck');
assert.ok(!openSpan(313,10),'the viaduct needs its piers');

// A boat can enter the arch but not pass through the quay. Every stair
// landing on the film sheet should have a floor at the surveyed height.
const modelPoint=(x,y,z)=>[(x-campus.x)/campus.scale,(y-campus.y)/campus.scale,z/campus.scale];
const filmSurvey=standing(true);
const [dockX,dockY,,dockW,dockH]=filmSurvey.house.find(h=>h[5]==='boathouse');
const throughDock=(dx,h)=>clear(modelPoint(dockX+dx,dockY-dockH*.72,lakeLevel+h),
  modelPoint(dockX+dx,dockY,lakeLevel+h),stage);
assert.ok(throughDock(0,8),'boat slip is blocked');
assert.ok(!throughDock(dockW*.38,2),'no wood quay beside the boat slip');
for (const [x,y,z] of shoreSteps) {
  assert.ok(!clear(modelPoint(x,y,z+1),modelPoint(x,y,z-1),stage),'missing landing at '+[x,y,z]);
}
const [ax,ay,,bx,by]=filmSurvey.span.find(s=>s[6]==='suspension');
const deck=(t,z)=>modelPoint(ax+(bx-ax)*t,ay+(by-ay)*t,z);
for (const t of [.2,.5,.8]) {
  const h=(231-144*t*(1-t))*campus.scale;
  assert.ok(!clear(deck(t,h+4),deck(t,h-4),stage),'wooden bridge has no deck');
  assert.ok(clear(deck(t,12),deck(t,h-7),stage),'suspended deck rests on a pier');
}
console.log('  OK: open viaduct, boathouse slip, cliff stair and suspension bridge');
